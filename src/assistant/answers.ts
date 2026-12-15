// What Medi answers and what it would save (RF-32). It never saves: it returns a question with the exact change, and only the
// "yes" of the person runs it. The answers repeat data of the person or of the official labels; they are never medical advice.
import type { createSession, SessionState } from "../application/session.ts";
import { momentText, planText, untilText, readingText } from "../domain/describe.ts";
import { EMPTY_FORM, parseMedicationForm } from "../domain/form.ts";
import type { Feeling, Reading, ReadingKind } from "../domain/journal.ts";
import { nextVisits, readingsOf } from "../domain/journal.ts";
import type { Medication } from "../domain/medication.ts";
import { freeColor } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { checkNeed, DAY_MS, logTiming } from "../domain/scheduler.ts";
import { adherenceAt, daysOfStock, dosesForDay, nextDose, summarize } from "../domain/tracking.ts";
import type { Texts } from "../i18n/texts.ts";
import { formatAmount, localizeUnit, texts } from "../i18n/texts.ts";
import type { Ingredient } from "../knowledge/interactions.ts";
import { checkInteractions, ingredientName } from "../knowledge/interactions.ts";
import type { Command, MedicineDraft } from "./commands.ts";

/** A change that waits for the "yes" of the person. */
export type Change =
  | { do: "dose"; id: string } | { do: "need"; medId: string } | { do: "medicine"; med: Medication } | { do: "reading"; reading: Pick<Reading, "kind" | "value" | "lower"> }
  | { do: "feeling"; feeling: Pick<Feeling, "level" | "symptoms"> } | { do: "visit"; at: Date; doctor: string } | { do: "note"; at: Date; text: string; daily: boolean };

export interface Reply {
  text: string;
  change?: Change;
  /** The medicine can be reviewed in the form before saving it. */
  draft?: MedicineDraft;
  /** Question that Medi needs answered to go on. */
  ask?: Extract<Command, { kind: "ask" }>;
  /** Numbers to call now. */
  call?: string[];
  /** Nothing was understood: the screen shows examples. */
  lost?: boolean;
}

/** Emergency numbers of Peru: SAMU (Ministry of Health) and the volunteer firefighters. */
export const EMERGENCY_NUMBERS = ["106", "116"];

interface Context { state: SessionState; medications: Medication[]; t: Texts }

/** The dose that the person most likely means: not logged, not closed, and the closest to this moment. */
function doseToLog({ state: { data, now }, medications }: Context, med: Medication | null): Dose | undefined {
  const ids = new Set(medications.map((m) => m.id));
  return data.doses.filter((d) => d.status === "pending" && ids.has(d.medicationId) && (!med || d.medicationId === med.id) && logTiming(d, now) !== "closed" && d.time.getTime() - now.getTime() < DAY_MS / 2)
    .sort((a, b) => Math.abs(a.time.getTime() - now.getTime()) - Math.abs(b.time.getTime() - now.getTime()))[0];
}

function logDose(c: Context, med: Medication | null): Reply {
  const { state: { data, now }, medications, t } = c;
  if (medications.length === 0) return { text: t.medi.say.noMeds };
  if (med?.asNeeded) {
    const check = checkNeed(med, data.doses, now);
    return check.ok ? { text: t.medi.confirm.need(med.name), change: { do: "need", medId: med.id } } : { text: t.medi.say.tooSoon(med.name, t.clock(check.next)) };
  }
  const dose = doseToLog(c, med);
  if (!dose) return { text: t.medi.say.noDose };
  const name = medications.find((m) => m.id === dose.medicationId)!.name;
  return { text: t.medi.confirm.dose(name, t.clock(dose.time)), change: { do: "dose", id: dose.id } };
}

function addMedicine({ state, medications, t }: Context, draft: MedicineDraft): Reply {
  const { lang } = state.preferences;
  const form = { ...EMPTY_FORM, ...draft, doseUnit: localizeUnit(draft.doseUnit ?? EMPTY_FORM.doseUnit, lang), mode: draft.times ? "times" as const : "hours" as const, color: state.sample ? 0 : freeColor(medications) };
  const result = parseMedicationForm(form, `med-${state.now.getTime()}`, lang);
  if (!result.ok) return { text: result.errors.join(". "), draft };
  // The end is said too: a wrong number of days must be heard before the "yes".
  const plan = `${planText(result.medication, t, lang)}. ${untilText(result.medication, state.now, t)}`;
  return { text: t.medi.confirm.medicine(result.medication.name, plan), change: { do: "medicine", med: result.medication }, draft };
}

function next({ state: { data, now, preferences: { lang } }, medications, t }: Context): Reply {
  if (medications.length === 0) return { text: t.medi.say.noMeds };
  const dose = nextDose(data.doses, now), med = medications.find((m) => m.id === dose?.medicationId);
  if (!dose || !med || dose.time.getTime() - now.getTime() > DAY_MS) return { text: t.medi.say.nothing };
  const when = dose.time <= now ? t.medi.say.now : momentText(dose.time, now, t);
  return { text: t.medi.say.nextIs(med.name, formatAmount(med.doseAmount, med.doseUnit, lang), when) };
}

function today({ state: { data, now }, medications, t }: Context): Reply {
  const names = new Map(medications.map((m) => [m.id, m.name]));
  const doses = dosesForDay(data.doses, now).filter((d) => !d.extra);
  if (doses.length === 0) return { text: t.today.none };
  return { text: t.medi.say.today(doses.length, doses.map((d) => `${names.get(d.medicationId)} ${t.medi.say.at(t.clock(d.time))}`).join("; ")) };
}

function taken({ state: { data, now }, medications, t }: Context, med: Medication | null): Reply {
  const doses = dosesForDay(data.doses, now);
  if (!med) return { text: t.medi.say.takenAll(summarize(doses, now).taken, doses.filter((d) => !d.extra).length) };
  const last = doses.filter((d) => d.medicationId === med.id && d.status === "taken").at(-1);
  const name = medications.find((m) => m.id === med.id)!.name;
  return { text: last ? t.medi.say.taken(name, t.clock(last.loggedAt ?? last.time)) : t.medi.say.notTaken(name) };
}

function canTake({ state: { preferences: { lang } }, medications, t }: Context, ingredient: Ingredient | null): Reply {
  if (!ingredient) return { text: t.medi.say.canTakeUnknown };
  const name = ingredientName(ingredient, lang);
  const asked: Medication = { id: "asked", name: ingredient.es, doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 24, durationDays: 1 };
  const { findings } = checkInteractions([...medications, asked]);
  const others = [...new Set(findings.filter((f) => f.meds.includes("asked")).map((f) => medications.find((m) => f.meds.includes(m.id))?.name).filter((n) => n !== undefined))];
  return { text: others.length > 0 ? t.medi.say.canTake(name, others.join(", ")) : t.medi.say.canTakeNone(name) };
}

function lastReading({ state: { journal, now }, t }: Context, kind: ReadingKind): Reply {
  const last = readingsOf(journal, kind).at(-1);
  return { text: last ? t.medi.say.reading(readingText(last, t), momentText(new Date(last.at), now, t)) : t.medi.say.noReading };
}

function progress({ state: { data, now }, t }: Context): Reply {
  const rate = adherenceAt(data.doses.filter((d) => now.getTime() - d.time.getTime() < 7 * DAY_MS), now);
  return { text: rate === null ? t.medi.say.noProgress : t.medi.say.progress(rate) };
}

function nextVisit({ state: { journal, now }, t }: Context): Reply {
  const visit = nextVisits(journal, now).at(0);
  return { text: visit ? t.medi.say.visit(visit.doctor || t.visits.noName, momentText(new Date(visit.at), now, t)) : t.medi.say.noVisit };
}

function stock({ medications, t }: Context, med: Medication | null): Reply {
  const lines = medications.filter((m) => !med || m.id === med.id).flatMap((m) => { const days = daysOfStock(m); return days === null ? [] : [t.medi.say.stock(m.name, days)]; });
  return { text: lines.length > 0 ? lines.join(" ") : t.medi.say.noStock };
}

/** Commands that write something. */
function changes(c: Context, command: Command): Reply | null {
  const { state: { now }, t } = c;
  switch (command.kind) {
    case "logDose": return logDose(c, command.med);
    case "addMedicine": return addMedicine(c, command.draft);
    case "reading": return { text: t.medi.confirm.reading(`${t.health.kinds[command.reading.kind]} ${readingText(command.reading, t)}`), change: { do: "reading", reading: command.reading } };
    case "feeling": return {
      text: t.medi.confirm.feeling([t.health.levels[command.feeling.level - 1], ...command.feeling.symptoms.map((x) => t.health.symptom[x])].join(", ").toLowerCase()),
      change: { do: "feeling", feeling: command.feeling },
    };
    case "visit": return { text: t.medi.confirm.visit(command.doctor || t.visits.noName, momentText(command.at, now, t)), change: { do: "visit", at: command.at, doctor: command.doctor } };
    case "note": return {
      text: t.medi.confirm.note(command.text, command.daily ? t.medi.confirm.daily(t.clock(command.at)) : momentText(command.at, now, t)),
      change: { do: "note", at: command.at, text: command.text, daily: command.daily },
    };
    default: return null;
  }
}

/** Questions about the data of the person. */
function answers(c: Context, command: Command): Reply | null {
  switch (command.kind) {
    case "next": return next(c);
    case "today": return today(c);
    case "taken": return taken(c, command.med);
    case "stock": return stock(c, command.med);
    case "canTake": return canTake(c, command.ingredient);
    case "lastReading": return lastReading(c, command.of);
    case "progress": return progress(c);
    case "nextVisit": return nextVisit(c);
    default: return null;
  }
}

/** Answers that are always the same. */
function general({ state: { preferences: { lang } }, t }: Context, command: Command): Reply {
  switch (command.kind) {
    case "missed": return { text: t.medi.say.missed };
    case "about": return { text: command.ingredient ? t.medi.say.about(ingredientName(command.ingredient, lang)) : t.medi.say.aboutUnknown };
    case "help": return { text: t.medi.say.help };
    case "thanks": return { text: t.medi.say.thanks };
    default: return { text: t.medi.unknown, lost: true };
  }
}

export function reply(command: Command, state: SessionState, medications: Medication[]): Reply {
  const t = texts(state.preferences.lang);
  if (command.kind === "emergency") return { text: t.medi.say.emergency, call: EMERGENCY_NUMBERS };
  if (command.kind === "ask") return { text: t.medi.ask[command.slot], ask: command };
  const c = { state, medications, t };
  return changes(c, command) ?? answers(c, command) ?? general(c, command);
}

/** Runs the change after the "yes". False when it could not be saved. */
export function apply(change: Change, session: ReturnType<typeof createSession>): boolean {
  switch (change.do) {
    case "dose": return session.log(change.id, "taken", true) === "done";
    case "need": return session.takeNeeded(change.medId);
    case "medicine": return session.addMedication(change.med);
    case "reading": return session.addReading(change.reading);
    case "feeling": return session.addFeeling(change.feeling);
    case "visit": return session.addVisit({ at: change.at, doctor: change.doctor, place: "", questions: [] });
    case "note": return session.addNote({ at: change.at, text: change.text, daily: change.daily });
  }
}

/**
 * The engine of the device gives several versions of what it heard. The first one that is understood with a name of the list of
 * the person, or at least understood, wins; a version that the app does not understand never beats one that it does.
 */
export function bestHeard(versions: string[], read: (text: string) => Command): string {
  const score = (text: string) => {
    const c = read(text);
    if (c.kind === "unknown") return 0;
    if (c.kind === "emergency") return 4;
    return "med" in c && c.med ? 3 : c.kind === "ask" || c.kind === "thanks" ? 1 : 2;
  };
  let best = versions[0] ?? "", top = -1;
  for (const v of versions) { const n = score(v); if (n > top) { best = v; top = n; } }
  return best;
}
