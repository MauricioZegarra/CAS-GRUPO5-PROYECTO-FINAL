// Health diary: measurements, feelings, appointments, own reminders and emergency card (RF-28 to RF-31), and what is shared (RF-08, RF-30, RF-34)
import { test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { diaryReminders } from "../src/application/diary.ts";
import { createSession } from "../src/application/session.ts";
import type { Journal, Reading } from "../src/domain/journal.ts";
import { comparePressure, EMPTY_CARD, emptyJournal, MIN_DAYS, nextVisits, noteTime, openNotes, parseJournal, readingLevel, readingsOf, TEXT_MAX, validReading } from "../src/domain/journal.ts";
import type { Medication } from "../src/domain/medication.ts";
import { buildSchedule, DAY_MS, logDose } from "../src/domain/scheduler.ts";
import { texts } from "../src/i18n/texts.ts";
import { CARD_MAX, cardText } from "../src/interop/card.ts";
import { FAMILY_HASH, familyDay, familyLink, readFamilyLink } from "../src/interop/family.ts";
import { reportPage } from "../src/interop/reportPage.ts";
import { createLocalRepository } from "../src/storage/localStore.ts";

const at = (day: number, h: number, m = 0) => new Date(2026, 10, day, h, m);
const es = texts("es");
const med: Medication = { id: "a", name: "Losartán 50 mg", doseAmount: 1, doseUnit: "tableta", firstDoseTime: "08:00", everyHours: 24, times: ["08:00", "20:00"], durationDays: 30 };
const pressure = (value: number, lower: number): Reading => ({ id: "r", kind: "pressure", at: 1, value, lower });
const glucose = (value: number): Reading => ({ id: "r", kind: "glucose", at: 1, value });

function open(now = at(16, 9)) {
  const map = new Map<string, string>(), disk = { broken: false }, time = { now };
  const plans: { title: string; body: string; at: Date }[][] = [];
  const start = () => createSession({
    repository: createLocalRepository({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { if (disk.broken) throw new Error("full"); map.set(k, v); } }), clock: () => time.now, locale: "es",
    reminders: { budget: 60, access: async () => "granted", replace: async (plan) => { plans.push(plan as never); return true; } },
  });
  return { session: start(), reopen: start, disk, time, plans };
}

test("TC-289 a measurement outside what a home device can show is a typing mistake (boundaries)", () => {
  const ok: [Reading["kind"], number, number?][] = [["pressure", 60, 30], ["pressure", 280, 180], ["glucose", 20], ["glucose", 700], ["weight", 20], ["weight", 350]];
  for (const [kind, value, lower] of ok) assert.equal(validReading({ kind, value, lower }), true, `${kind} ${value}`);
  const bad: [Reading["kind"], number, number?][] = [["pressure", 59, 40], ["pressure", 281, 90], ["pressure", 120], ["pressure", 120, 29], ["pressure", 200, 181], ["pressure", 80, 80], ["pressure", 80, 120], ["glucose", 19], ["glucose", 701], ["glucose", 100, 50], ["weight", 19.9], ["weight", NaN]];
  for (const [kind, value, lower] of bad) assert.equal(validReading({ kind, value, lower }), false, `${kind} ${value}/${lower}`);
});

test("TC-290 each level starts exactly at its published limit", () => {
  const cases: [Reading, string][] = [
    [pressure(139, 89), "usual"], [pressure(140, 80), "high"], [pressure(120, 90), "high"], [pressure(180, 120), "high"], [pressure(181, 80), "urgent"], [pressure(150, 121), "urgent"],
    [glucose(53), "urgent"], [glucose(54), "low"], [glucose(69), "low"], [glucose(70), "usual"], [glucose(179), "usual"], [glucose(180), "high"], [{ id: "r", kind: "weight", at: 1, value: 300 }, "usual"],
  ];
  for (const [r, level] of cases) assert.equal(readingLevel(r), level, `${r.value}/${r.lower}`);
});

test("TC-291 the diary is saved, comes back when the app opens again, and an impossible value is refused", () => {
  const { session, reopen } = open();
  assert.equal(session.addReading({ kind: "pressure", value: 130, lower: 85 }), true);
  assert.equal(session.addReading({ kind: "pressure", value: 13, lower: 8 }), false);
  assert.equal(session.addFeeling({ level: 4, symptoms: ["tired"] }), true);
  assert.equal(session.addFeeling({ level: 6, symptoms: [] }), false);
  assert.equal(session.addVisit({ at: at(20, 15), doctor: "Cardiología", place: "Posta", questions: [] }), true);
  assert.equal(session.addNote({ text: "Llamar", at: at(16, 17), daily: false }), true);
  assert.equal(session.addNote({ text: "", at: at(16, 17), daily: false }), false);
  assert.equal(session.saveCard({ ...EMPTY_CARD, name: "Rosa", blood: "X+", phone: "+51 999-abc" }), true);
  const { journal } = session.state();
  assert.deepEqual([journal.readings.length, journal.feelings.length, journal.visits.length, journal.notes.length], [1, 1, 1, 1]);
  assert.deepEqual(journal.card, { ...EMPTY_CARD, name: "Rosa", phone: "+51 999" }, "an unknown blood type and the letters of a phone are left out");
  assert.deepEqual(reopen().state().journal, journal);
  const [visit] = journal.visits;
  assert.equal(session.changeVisit({ ...visit, questions: ["¿Puedo hacer ejercicio?"] }), true);
  assert.deepEqual(session.state().journal.visits[0].questions, ["¿Puedo hacer ejercicio?"]);
  for (const key of ["readings", "feelings", "visits", "notes"] as const) assert.equal(session.removeEntry(key, session.state().journal[key][0].id), true);
  assert.equal(Object.values(session.state().journal).filter(Array.isArray).flat().length, 0);
});

test("TC-292 with a full storage nothing of the diary changes on screen and the person is told", () => {
  const { session, disk } = open();
  session.addReading({ kind: "weight", value: 70 });
  disk.broken = true;
  assert.equal(session.addReading({ kind: "weight", value: 71 }), false);
  assert.equal(session.state().journal.readings.length, 1);
  assert.equal(session.state().saveFailed, true);
});

test("TC-293 a daily reminder starts again the next day; one of a single day ends when it is done", () => {
  const { session, time } = open(at(16, 18));
  session.addNote({ text: "Regar", at: at(16, 17), daily: true });
  session.addNote({ text: "Pagar", at: at(16, 19), daily: false });
  const [water, pay] = session.state().journal.notes;
  session.toggleNote(water.id);
  session.toggleNote(pay.id);
  const now = session.state().journal;
  assert.equal(noteTime(now.notes[0], time.now), at(17, 17).getTime(), "done today: it waits for tomorrow");
  assert.deepEqual(openNotes(now, time.now).map((n) => n.text), ["Regar"]);
  session.toggleNote(pay.id);
  assert.deepEqual(openNotes(session.state().journal, time.now).map((n) => n.text), ["Pagar", "Regar"]);
  time.now = at(18, 9);
  assert.equal(noteTime(session.state().journal.notes[0], time.now), at(18, 17).getTime());
});

test("TC-294 an appointment is reminded the day before and two hours before; one that passed is not", () => {
  const journal: Journal = { ...emptyJournal(), visits: [{ id: "v", at: at(20, 15).getTime(), doctor: "Dra. Ramos", place: "Piso 2", questions: [] }, { id: "old", at: at(10, 9).getTime(), doctor: "", place: "", questions: [] }], notes: [{ id: "n", at: at(16, 17).getTime(), text: "Regar", daily: true }] };
  const plan = diaryReminders(journal, at(16, 9), "es");
  assert.deepEqual(plan.filter((r) => r.id.startsWith("visit")).map((r) => new Date(r.at)), [at(19, 15), at(20, 13)]);
  assert.equal(plan[0].body, "Dra. Ramos, 3:00 p. m., Piso 2");
  assert.notEqual(plan[0].title, plan[1].title, "one says tomorrow and the other says today");
  assert.equal(plan.filter((r) => r.id.startsWith("note")).length, 7);
  assert.deepEqual(diaryReminders(journal, at(20, 14), "es").filter((r) => r.id.startsWith("visit")), []);
  assert.deepEqual(nextVisits(journal, at(16, 9)).map((v) => v.id), ["v"]);
  assert.deepEqual(nextVisits(journal, new Date(at(20, 16).getTime() - 1)).map((v) => v.id), ["v"], "during its first hour it is still shown");
  assert.deepEqual(nextVisits(journal, at(20, 16)), []);
});

test("TC-295 property: any saved text opens as a valid diary, and a valid diary does not change", () => {
  fc.assert(fc.property(fc.oneof(fc.json(), fc.string(), fc.constant(null)), (raw) => {
    const journal = parseJournal(raw);
    assert.deepEqual(parseJournal(JSON.stringify(journal)), journal);
  }));
  const damaged = parseJournal({ readings: [{ id: "1", kind: "pressure", at: 5, value: 120, lower: 80 }, { id: "2", kind: "x", at: 5, value: 1 }, null, { id: "", kind: "weight", at: 5, value: 70 }], visits: [{ id: "v", at: 5, doctor: "x".repeat(500), questions: ["a", 3, ""] }], notes: "no", feelings: [{ id: "f", at: 5, level: 3, symptoms: ["dizzy", "other"] }] });
  assert.deepEqual([damaged.readings.length, damaged.visits[0].doctor.length, damaged.visits[0].questions, damaged.notes.length, damaged.feelings[0].symptoms], [1, TEXT_MAX, ["a"], 0, ["dizzy"]]);
});

test("TC-296 the pressure is compared only with five days in each group, and it uses the average of each day", () => {
  const now = at(30, 23), full = buildSchedule({ ...med, times: ["08:00"], durationDays: 12 }, at(10, 7));
  const doses = full.map((d, i) => (i % 2 === 0 ? logDose(d, "taken", d.time) : logDose(d, "skipped", d.time)));
  const readings = full.flatMap((d, i): Reading[] => [0, 20].map((more) => ({ id: `${i}-${more}`, kind: "pressure", at: d.time.getTime() + 3_600_000, value: (i % 2 === 0 ? 120 : 140) + more, lower: 80 })));
  const journal = { ...emptyJournal(), readings };
  assert.deepEqual(comparePressure(journal, doses, now), { complete: 130, incomplete: 150, completeDays: 6, incompleteDays: 6 });
  assert.equal(comparePressure({ ...journal, readings: readings.slice(0, (MIN_DAYS * 2 - 1) * 2) }, doses, now), null, "with 5 and 4 days it stays silent");
  assert.equal(comparePressure(emptyJournal(), doses, now), null);
  assert.deepEqual(readingsOf({ ...journal, readings: [readings[4], readings[0]] }, "pressure").map((r) => r.id), [readings[0].id, readings[4].id]);
});

// ---- What is shared ----
test("TC-297 the link of the family carries the day exactly, after the # that is never sent to a server", () => {
  const now = at(16, 12), [d1, d2] = buildSchedule({ ...med, durationDays: 1 }, at(16, 7));
  const day = familyDay(" Rosa Ñahui ", [med], [logDose(d1, "taken", at(16, 8)), d2], now);
  const link = familyLink(day, "https://example.org");
  assert.ok(link.startsWith(`https://example.org/${FAMILY_HASH}`));
  assert.match(link.slice(link.indexOf("=") + 1), /^[\w-]+$/);
  assert.deepEqual(readFamilyLink(new URL(link).hash), { name: "Rosa Ñahui", at: now, week: 100, doses: [{ name: med.name, minute: 480, status: "taken" }, { name: med.name, minute: 1200, status: "pending" }] });
});

test("TC-298 a damaged or invented link opens the app as always", () => {
  const code = (v: unknown) => FAMILY_HASH + btoa(JSON.stringify(v));
  const good = [1, "Ana", 29_000_000, null, ["Zinc"], [[0, 480, 1]]];
  assert.ok(readFamilyLink(code(good)));
  const bad = ["", "#x", FAMILY_HASH, `${FAMILY_HASH}***`, code({}), code([2, ...good.slice(1)]), code([...good, 1]), code([1, "x".repeat(61), ...good.slice(2)]), code([1, "Ana", -1, null, ["Zinc"], []]), code([1, "Ana", 1, 101, ["Zinc"], []]),
    code([1, "Ana", 1, null, [5], []]), code([1, "Ana", 1, null, ["Zinc"], [[1, 480, 1]]]), code([1, "Ana", 1, null, ["Zinc"], [[0, 1440, 1]]]), code([1, "Ana", 1, null, ["Zinc"], [[0, 480, 4]]]), code([1, "Ana", 1, null, ["Zinc"], Array(25).fill([0, 1, 1])]), FAMILY_HASH + "A".repeat(6000)];
  for (const hash of bad) assert.equal(readFamilyLink(hash), null, hash.slice(0, 60));
  fc.assert(fc.property(fc.string(), (s) => { readFamilyLink(FAMILY_HASH + s); }));
});

test("TC-299 the text of the emergency card has only what was written, and fits in a code that a camera can read", () => {
  const card = { ...EMPTY_CARD, name: "Rosa Quispe", allergies: "Penicilina", contact: "Luis", phone: "+51 999 111 222" };
  assert.equal(cardText(card, [med], es), "EMERGENCIA\nMi nombre completo: Rosa Quispe\nAlergias: Penicilina\nMedicinas que tomo: Losartán 50 mg\nA quién llamar: Luis +51 999 111 222");
  const long = { name: "n".repeat(120), blood: "O+", allergies: "a".repeat(120), conditions: "c".repeat(120), contact: "x".repeat(120), phone: "9".repeat(20) };
  const text = cardText(long, Array.from({ length: 30 }, (_, i) => ({ name: `Medicina número ${i}` })), es);
  assert.ok(text.length <= CARD_MAX, String(text.length));
  assert.ok(text.endsWith(long.phone), "the phone is never cut");
});

test("TC-300 the page for the doctor has the same figures, and a name can never become part of the page", () => {
  const now = at(18, 12), doses = buildSchedule(med, at(16, 7)).map((d, i) => (i < 3 ? logDose(d, "taken", d.time) : d));
  const evil = { ...med, name: '<img src=x onerror="alert(1)">' };
  const journal: Journal = { ...emptyJournal(), readings: [130, 120, 141].map((value, i) => ({ id: String(i), kind: "pressure" as const, at: at(17, 8 + i).getTime(), value, lower: 80 })), visits: [{ id: "v", at: at(20, 9).getTime(), doctor: "", place: "", questions: ["<b>¿Sigo igual?</b>"] }] };
  const html = reportPage({ medications: [evil], doses, journal, now, sample: false, lang: "es" });
  assert.ok(!html.includes("<img") && !html.includes("<b>"));
  assert.ok(html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"));
  assert.ok(html.includes("3 medidas, de 120/80 mmHg a 141/80 mmHg"));
  assert.match(html, /60 % \(3 de 5\)/);
  assert.ok(!html.includes(es.report.sample));
  assert.ok(reportPage({ medications: [], doses: [], journal: emptyJournal(), now, sample: true, lang: "en" }).includes(texts("en").report.sample), "sample data is always marked");
  assert.ok(now.getTime() - DAY_MS > 0);
});
