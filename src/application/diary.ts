// Use cases of the health diary: measurements, feelings, appointments, own reminders and emergency card (RF-28 to RF-31).
import type { EmergencyCard, Feeling, Journal, Note, Reading, Visit } from "../domain/journal.ts";
import { noteTime, openNotes, parseJournal, validReading, visitReminders } from "../domain/journal.ts";
import type { Lang } from "../i18n/texts.ts";
import { texts } from "../i18n/texts.ts";

export interface DiaryHost {
  journal: () => Journal;
  now: () => Date;
  /** Saves first and shows after; false when it could not be saved. */
  save: (journal: Journal) => boolean;
}

type Lists = "readings" | "feelings" | "visits" | "notes";

export function createDiary({ journal, now, save }: DiaryHost) {
  let count = 0;
  /** Two entries of the same millisecond still have different names. */
  const id = (prefix: string) => `${prefix}-${now().getTime()}-${++count}`;
  /** Everything goes through the same reader that opens a backup, so nothing invalid is ever stored. */
  const put = (part: Partial<Journal>): boolean => save(parseJournal({ ...journal(), ...part }));
  const add = (key: Lists, entry: Journal[Lists][number]): boolean => {
    const before = journal()[key].length;
    const next = parseJournal({ ...journal(), [key]: [...journal()[key], entry] });
    return next[key].length > before && save(next);
  };

  return {
    /** False when the value is impossible, so the screen asks to check it. */
    addReading: (r: Pick<Reading, "kind" | "value" | "lower">, at = now()): boolean => validReading(r) && add("readings", { ...r, id: id("r"), at: at.getTime() }),
    addFeeling: (f: Pick<Feeling, "level" | "symptoms">): boolean => add("feelings", { ...f, id: id("f"), at: now().getTime() }),
    addVisit: (v: Omit<Visit, "id" | "at"> & { at: Date }): boolean => add("visits", { ...v, id: id("v"), at: v.at.getTime() }),
    addNote: (n: Pick<Note, "text" | "daily"> & { at: Date }): boolean => add("notes", { ...n, id: id("n"), at: n.at.getTime() }),
    changeVisit: (visit: Visit): boolean => put({ visits: journal().visits.map((v) => (v.id === visit.id ? visit : v)) }),
    /** Marks a reminder as done, or not done again. */
    toggleNote: (noteId: string): boolean => put({
      notes: journal().notes.map((n) => {
        if (n.id !== noteId) return n;
        const { doneAt, ...rest } = n;
        const done = doneAt !== undefined && (!n.daily || new Date(doneAt).toDateString() === now().toDateString());
        return done ? rest : { ...rest, doneAt: now().getTime() };
      }),
    }),
    removeEntry: (key: Lists, entryId: string): boolean => put({ [key]: (journal()[key] as { id: string }[]).filter((e) => e.id !== entryId) }),
    saveCard: (card: EmergencyCard): boolean => put({ card }),
  };
}

/** What the phone reminds besides the medicines. */
export function diaryReminders(journal: Journal, now: Date, lang: Lang) {
  const t = texts(lang);
  const clock = (at: number) => t.clock(new Date(at));
  const visits = journal.visits.flatMap((v) => visitReminders(v, now).map((at) => ({
    id: `visit-${v.id}-${at}`, at, title: t.reminder.visit(new Date(v.at).toDateString() === new Date(at).toDateString()), body: [v.doctor, clock(v.at), v.place].filter((x) => x !== "").join(", "),
  })));
  const notes = openNotes(journal, now).flatMap((n) => {
    const first = noteTime(n, now);
    // A daily reminder is planned for a week; the plan is renewed every time the app opens.
    return Array.from({ length: n.daily ? 7 : 1 }, (_, i) => { const d = new Date(first); d.setDate(d.getDate() + i); return d.getTime(); })
      .map((at) => ({ id: `note-${n.id}-${at}`, at, title: n.text, body: t.reminder.note }));
  });
  return [...visits, ...notes];
}
