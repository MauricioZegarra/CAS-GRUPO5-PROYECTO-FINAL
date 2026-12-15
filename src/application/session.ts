// Use cases of the app. Screens read `state()` and call these functions; nothing else changes the data.
// Every device service arrives as a port, so each use case is tested without a phone or a browser.
import { assessRisk, highRiskDoses } from "../ai/risk.ts";
import type { RiskReport } from "../ai/risk.ts";
import { buildSampleData, isSample, localizeMedications } from "../data/sampleData.ts";
import type { Journal } from "../domain/journal.ts";
import { emptyJournal, parseJournal } from "../domain/journal.ts";
import type { Medication } from "../domain/medication.ts";
import type { Preferences } from "../domain/preferences.ts";
import { parsePreferences } from "../domain/preferences.ts";
import { planReminders } from "../domain/reminders.ts";
import type { Dose } from "../domain/scheduler.ts";
import { buildSchedule, canSnooze, checkNeed, extendSchedule, HOUR_MS, logTiming, needDose, rebuildSchedule, sameSchedule } from "../domain/scheduler.ts";
import { logDoseById, moveStock, snoozeDoseById, undoDoseById } from "../domain/tracking.ts";
import { readBackup } from "../interop/backup.ts";
import type { ReminderAccess, ReminderScheduler } from "../notifications/scheduler.ts";
import type { AppData, Repository } from "../storage/types.ts";
import { createDiary, diaryReminders } from "./diary.ts";

export interface SessionPorts {
  repository: Repository;
  reminders: ReminderScheduler;
  clock: () => Date;
  locale: string;
}

export interface LastAction { doseId: string; status: "taken" | "skipped" }

interface Core {
  data: AppData;
  journal: Journal;
  preferences: Preferences;
  /** Last logged dose, while it can be undone from the banner (RF-07). */
  lastAction: LastAction | null;
  access: ReminderAccess;
  /** The last change could not be saved. The screen still shows what is really stored. */
  saveFailed: boolean;
}

export interface SessionState extends Core {
  now: Date;
  risk: RiskReport;
  /** The medicines on screen are the demonstration ones. */
  sample: boolean;
}

/** "confirm": the dose is for much later and the user must confirm. "closed": too old, or already logged. */
export type LogResult = "done" | "confirm" | "closed" | "failed";

/** The plan is renewed while the app stays open, because the system keeps a limited number of reminders. */
const RENEW_PLAN_MS = HOUR_MS;

export type Session = ReturnType<typeof createSession>;

export function createSession({ repository, reminders, clock, locale }: SessionPorts) {
  const listeners = new Set<() => void>();
  let plannedAt = 0;

  const derive = (core: Core): SessionState => {
    const now = clock();
    return { ...core, now, risk: assessRisk(core.data.doses.filter((d) => !d.extra), now), sample: core.data.medications.some(isSample) };
  };
  let state = derive({
    data: repository.load(), journal: parseJournal(repository.loadJournal()), preferences: parsePreferences(repository.loadPreferences(), locale),
    lastAction: null, access: "unknown", saveFailed: false,
  });
  const set = (part: Partial<Core>) => {
    state = derive({ ...state, ...part });
    listeners.forEach((l) => l());
  };

  /** Sends the plan to the device. Demonstration medicines never make the phone sound. */
  async function syncReminders(): Promise<void> {
    const { data, journal, preferences: p, now, risk, sample } = state;
    plannedAt = now.getTime();
    const meds = sample ? [] : localizeMedications(data.medications, p.lang);
    const followUp = p.smartReminders ? highRiskDoses(risk) : new Set<string>();
    const accepted = await reminders.replace(planReminders(meds, data.doses, now, { max: reminders.budget, lang: p.lang, followUp, others: sample ? [] : diaryReminders(journal, now, p.lang) }));
    if (!accepted) set({ access: "unavailable" });
  }

  /** Saves first and shows after: when the storage fails, the screen keeps the data that is really saved. */
  function commit(save: () => void, data: AppData, lastAction: LastAction | null = null, journal = state.journal): boolean {
    try {
      save();
    } catch {
      set({ saveFailed: true });
      return false;
    }
    set({ data, journal, lastAction, saveFailed: false });
    void syncReminders();
    return true;
  }

  /** Replaces all the data together with the diary. If the second write fails, the diary goes back to what it was. */
  function replaceAll(data: AppData, journal: Journal): boolean {
    const before = JSON.stringify(state.journal);
    return commit(() => {
      repository.saveJournal(JSON.stringify(journal));
      try { repository.replaceAll(data); } catch (error) { repository.saveJournal(before); throw error; }
    }, data, null, journal);
  }

  /** A treatment without an end receives its next weeks before they run out (RF-26). */
  function extend(): void {
    for (const med of state.data.medications) {
      const added = extendSchedule(med, state.data.doses.filter((d) => d.medicationId === med.id), clock());
      if (added) commit(() => repository.addDoses(added), { ...state.data, doses: [...state.data.doses, ...added] }, state.lastAction);
    }
  }

  const findDose = (id: string) => state.data.doses.find((d) => d.id === id);
  const replaced = (med: Medication) => state.data.medications.map((m) => (m.id === med.id ? med : m));

  /** Saves a changed dose together with the units it takes from the stock, or returns to it. */
  function commitDose(doses: Dose[], id: string, stockMove: -1 | 0 | 1, lastAction: LastAction | null = null): boolean {
    const dose = doses.find((d) => d.id === id)!;
    const med = state.data.medications.find((m) => m.id === dose.medicationId)!;
    const moved = stockMove === 0 || med.stock === undefined ? undefined : moveStock(med, stockMove);
    const medications = moved ? replaced(moved) : state.data.medications;
    return commit(() => repository.updateDose(dose, moved), { medications, doses }, lastAction);
  }

  const diary = createDiary({
    journal: () => state.journal, now: clock,
    save: (journal) => commit(() => repository.saveJournal(JSON.stringify(journal)), state.data, state.lastAction, journal),
  });

  return {
    ...diary,
    state: () => state,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },

    /** Plans the reminders when the app opens. It does not ask for permission: that waits for the user. */
    async start(): Promise<void> {
      set({ access: await reminders.access(state.preferences.lang, false) });
      extend();
      await syncReminders();
    },
    async askForReminders(): Promise<void> {
      set({ access: await reminders.access(state.preferences.lang, true) });
      await syncReminders();
    },
    /** Called every half minute: a pending dose becomes missed on screen without touching anything. */
    tick(): void {
      set({});
      if (state.now.getTime() - plannedAt < RENEW_PLAN_MS) return;
      extend();
      void syncReminders();
    },

    /** RF-01, RF-02. The first own medicine replaces the demonstration ones (DEF-13). */
    addMedication(med: Medication): boolean {
      const doses = buildSchedule(med, clock());
      if (state.sample) {
        return replaceAll({ medications: [med], doses }, emptyJournal());
      }
      const data = { medications: [...state.data.medications, med], doses: [...state.data.doses, ...doses] };
      return commit(() => repository.addMedication(med, doses), data);
    },

    /** RF-16. The schedule is rebuilt only when the times changed; what was already logged is never touched. */
    editMedication(med: Medication): boolean {
      const before = state.data.medications.find((m) => m.id === med.id);
      if (!before) return false;
      if (sameSchedule(before, med)) return commit(() => repository.updateMedication(med), { medications: replaced(med), doses: state.data.doses });
      const own = rebuildSchedule(med, state.data.doses.filter((d) => d.medicationId === med.id), clock());
      const others = state.data.doses.filter((d) => d.medicationId !== med.id);
      return commit(() => repository.updateMedication(med, own), { medications: replaced(med), doses: [...others, ...own] });
    },

    removeMedication(id: string): boolean {
      const { medications, doses } = state.data;
      const data = { medications: medications.filter((m) => m.id !== id), doses: doses.filter((d) => d.medicationId !== id) };
      return commit(() => repository.removeMedication(id), data);
    },

    /** RF-04. A quick double tap arrives twice; the second one finds the dose already logged. */
    log(doseId: string, status: "taken" | "skipped", confirmed = false): LogResult {
      const now = clock();
      const dose = findDose(doseId);
      if (!dose || dose.status !== "pending") return "closed";
      const timing = logTiming(dose, now);
      if (timing === "closed") return "closed";
      if (timing === "early" && !confirmed) return "confirm";
      const doses = logDoseById(state.data.doses, doseId, status, now);
      return commitDose(doses, doseId, status === "taken" ? -1 : 0, { doseId, status }) ? "done" : "failed";
    },

    /** RF-27. One more dose of a medicine taken when needed, only inside the limits of the prescription. */
    takeNeeded(medId: string): boolean {
      const med = state.data.medications.find((m) => m.id === medId);
      if (!med?.asNeeded || !checkNeed(med, state.data.doses, clock()).ok) return false;
      const dose = needDose(med, clock());
      const moved = med.stock === undefined ? undefined : moveStock(med, -1);
      return commit(() => repository.addDoses([dose], moved), { medications: moved ? replaced(moved) : state.data.medications, doses: [...state.data.doses, dose] }, { doseId: dose.id, status: "taken" });
    },

    /** RF-07. A dose taken when needed disappears when it is undone: nothing was planned. */
    undo(doseId: string): boolean {
      const dose = findDose(doseId);
      if (!dose || dose.status === "pending") return false;
      if (dose.extra) {
        const med = state.data.medications.find((m) => m.id === dose.medicationId)!;
        const moved = med.stock === undefined ? undefined : moveStock(med, 1);
        return commit(() => repository.removeDose(doseId, moved), { medications: moved ? replaced(moved) : state.data.medications, doses: state.data.doses.filter((d) => d.id !== doseId) });
      }
      return commitDose(undoDoseById(state.data.doses, doseId), doseId, dose.status === "taken" ? 1 : 0);
    },

    /** RF-06. */
    snooze(doseId: string): boolean {
      const dose = findDose(doseId);
      if (!dose || !canSnooze(dose)) return false;
      return commitDose(snoozeDoseById(state.data.doses, doseId, clock()), doseId, 0);
    },

    /** The undo banner goes away. */
    forgetLastAction(): void { if (state.lastAction) set({ lastAction: null }); },

    /** Demonstration data, only while there are no own medicines: both never mix (DEF-13). */
    loadSamples(): boolean {
      if (state.data.medications.length > 0) return false;
      const { journal, ...data } = buildSampleData(clock());
      return replaceAll(data, journal);
    },

    /** RF-20. Replaces everything with the content of a backup file; an invalid file changes nothing. */
    restore(file: string): boolean {
      const backup = readBackup(file);
      if (backup === null) return false;
      const { journal, ...data } = backup;
      return replaceAll(data, journal);
    },
    clear(): boolean {
      return replaceAll({ medications: [], doses: [] }, emptyJournal());
    },

    /** RF-09, RF-10, RF-11, RF-13. */
    setPreferences(part: Partial<Preferences>): void {
      const preferences = { ...state.preferences, ...part };
      repository.savePreferences(JSON.stringify(preferences));
      set({ preferences });
      if (part.lang !== undefined || part.smartReminders !== undefined) void syncReminders();
    },
  };
}
