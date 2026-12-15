// Tests written because an injected defect went unnoticed (DEF-18). Each one names the change it catches.
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyJournal } from "../src/domain/journal.ts";
import { PRIOR } from "../src/ai/prior.ts";
import { FEATURES, trainRisk } from "../src/ai/risk.ts";
import { createSession } from "../src/application/session.ts";
import type { Medication } from "../src/domain/medication.ts";
import { parsePreferences } from "../src/domain/preferences.ts";
import { planReminders } from "../src/domain/reminders.ts";
import { buildDoctorReport } from "../src/domain/report.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { buildSchedule, rebuildSchedule } from "../src/domain/scheduler.ts";
import { parseSig } from "../src/domain/sig.ts";
import { currentStreak, dailyAdherence, dosesForDay } from "../src/domain/tracking.ts";
import { buildBackup, readBackup } from "../src/interop/backup.ts";
import { buildCalendar } from "../src/interop/calendar.ts";
import { checkInteractions, editDistance, findIngredients } from "../src/knowledge/interactions.ts";
import type { ExpoNotifications } from "../src/notifications/expoCenter.ts";
import { createExpoCenter } from "../src/notifications/expoCenter.ts";
import { createReminderScheduler } from "../src/notifications/scheduler.ts";
import { createLocalRepository } from "../src/storage/localStore.ts";
import { findStrength, readLabel } from "../src/vision/label.ts";
import { resize, stretch, toGray } from "../src/vision/preprocess.ts";

const at = (day: number, h: number, m = 0) => new Date(2026, 10, day, h, m);
const med = (part: Partial<Medication> = {}): Medication =>
  ({ id: "m", name: "Losartan 50 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 12, durationDays: 7, ...part });
const dose = (id: string, time: Date, status: Dose["status"] = "pending"): Dose => ({ id, medicationId: "m", time, status });

// ---- Use cases ----
function setup(stock?: number) {
  const map = new Map<string, string>();
  const repository = createLocalRepository({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); } });
  const session = createSession({ repository, clock: () => at(16, 7, 30), locale: "es", reminders: { budget: 60, access: async () => "granted", replace: async () => true } });
  session.addMedication(med(stock === undefined ? {} : { stock }));
  return { session, saved: () => repository.load() };
}

test("TC-251 what is saved is the dose that was logged, and not another one", () => {
  const { session, saved } = setup(10);
  const second = session.state().data.doses[1];
  session.log(second.id, "taken", true);
  assert.deepEqual(saved().doses.filter((d) => d.status === "taken").map((d) => d.id), [second.id]);
  assert.equal(saved().medications[0].stock, 9);
});

test("TC-252 to postpone does not change the units at home, with or without a count", () => {
  for (const stock of [10, undefined]) {
    const { session, saved } = setup(stock);
    session.snooze(session.state().data.doses[0].id);
    assert.equal(saved().doses[0].snoozes, 1);
    assert.equal(saved().medications[0].stock, stock);
    assert.equal(session.state().data.medications[0].stock, stock);
  }
});

test("TC-253 the app does not start with a storage warning", () => {
  assert.equal(setup().session.state().saveFailed, false);
});

// ---- Estimate ----
test("TC-254 the estimate learns: a habit that the starting model does not know changes its weights", () => {
  // A patient who misses only the weekends, for ten weeks. 1 November 2026 is a Sunday.
  const doses = Array.from({ length: 70 }, (_, i) => new Date(2026, 10, 1 + i, 9)).map((t, i) => dose(`d${i}`, t, t.getDay() % 6 === 0 ? "skipped" : "taken"));
  const { belief } = trainRisk(doses, new Date(2027, 1, 1));
  const weekend = FEATURES.indexOf("weekend");
  assert.ok(belief.mean[weekend] > PRIOR.mean[weekend] + 0.3, `${PRIOR.mean[weekend]} -> ${belief.mean[weekend]}`);
});

test("TC-255 doses of the same 4 hours share their history, and the next period does not (boundary at 12:00)", () => {
  const past = Array.from({ length: 20 }, (_, i) => dose(`a${i}`, at(1 + i, 11, 59), "skipped"));
  const slot = (h: number) => trainRisk([...past, dose("x", at(22, h), "taken")], at(23, 0)).observations.at(-1)!.x[FEATURES.indexOf("slotMisses")];
  assert.ok(slot(8) > 0.5, "8:00 is in the period of 11:59");
  assert.equal(slot(12), 0, "12:00 starts another period");
});

// ---- Rules ----
test("TC-256 one wrong field is enough to refuse a schedule", () => {
  assert.throws(() => buildSchedule(med({ name: "" }), at(16, 7)), /name/i);
});

test("TC-257 editing at the very moment of a dose keeps that dose", () => {
  const doses = buildSchedule(med(), at(16, 7));
  const edited = rebuildSchedule(med({ everyHours: 24 }), doses, doses[0].time);
  assert.equal(edited.filter((d) => d.time.getTime() === doses[0].time.getTime()).length, 1);
  assert.ok(edited.some((d) => d.id === doses[0].id));
});

test("TC-258 a second reminder goes in its place, also when another medicine comes between", () => {
  const plan = planReminders([med()], [dose("a", at(16, 8)), dose("b", at(16, 8, 10))], at(16, 7), { followUp: new Set(["a"]) });
  assert.deepEqual(plan.map((r) => [r.kind, r.date.getMinutes()]), [["dose", 0], ["dose", 10], ["followUp", 20]]);
});

test("TC-259 the report lists a single dose not taken", () => {
  const report = buildDoctorReport([med()], [dose("a", at(16, 8), "skipped"), dose("b", at(16, 20), "taken")], at(16, 21));
  assert.match(report, /- 16\/11\/2026 08:00 Losartan 50 mg \(skipped\)/);
  assert.doesNotMatch(report, /None/i);
});

test("TC-260 a name of 24 letters is kept and one of 25 is not (boundary)", () => {
  const name = (n: number) => parsePreferences(JSON.stringify({ name: "a".repeat(n) }), "es").name.length;
  assert.equal(name(24), 24);
  assert.ok(name(25) <= 24);
});

test("TC-261 a dose of midnight belongs to the day that starts", () => {
  const doses = [dose("a", at(16, 0)), dose("b", at(16, 23, 59)), dose("c", at(17, 0))];
  assert.deepEqual(dosesForDay(doses, at(16, 12)).map((d) => d.id), ["a", "b"]);
});

test("TC-262 a day with one dose taken, one skipped and one missed has three due doses", () => {
  const [day] = dailyAdherence([dose("a", at(16, 8), "taken"), dose("b", at(16, 12), "skipped"), dose("c", at(16, 16))], at(16, 22), 1);
  assert.deepEqual([day.taken, day.due, day.rate], [1, 3, 33]);
});

test("TC-263 the streak is cut by the last failure, ignores the future and does not depend on the order", () => {
  const doses = [dose("5", at(5, 8), "taken"), dose("1", at(1, 8), "taken"), dose("2", at(2, 8), "skipped"), dose("3", at(3, 8), "taken"), dose("3b", at(3, 20), "taken"), dose("6", at(6, 8), "taken"), dose("7", at(7, 8))];
  assert.equal(currentStreak(doses, at(5, 22)), 2, "days 3 and 5; day 4 has no doses and day 6 was logged in advance");
  assert.equal(currentStreak(doses, at(8, 22)), 0, "the dose of day 7 was missed");
  assert.equal(currentStreak([dose("a", at(1, 8), "skipped"), dose("b", at(1, 20), "taken")], at(1, 22)), 0, "a day with one failure is not complete");
});

// ---- Prescription ----
test("TC-264 every number written with letters is understood, in both languages", () => {
  const numbers: [string, number][] = [["un", 1], ["una", 1], ["uno", 1], ["one", 1], ["a", 1], ["dos", 2], ["two", 2], ["tres", 3], ["three", 3], ["cuatro", 4], ["four", 4],
    ["cinco", 5], ["five", 5], ["seis", 6], ["six", 6], ["siete", 7], ["seven", 7], ["ocho", 8], ["eight", 8], ["diez", 10], ["ten", 10], ["doce", 12], ["twelve", 12], ["media", 0.5], ["medio", 0.5], ["half", 0.5]];
  for (const [word, value] of numbers) assert.equal(parseSig(`Ibuprofeno 400 mg ${word} tableta`).doseAmount, String(value), word);
  for (const [text, hours] of [["tid", "8"], ["three times daily", "8"], ["bid", "12"], ["qid", "6"], ["qd", "24"]]) assert.equal(parseSig(`Ibuprofen 400 mg 1 tablet ${text}`).everyHours, hours, text);
  for (const [text, days] of [["for 2 weeks", "14"], ["por 2 semanas", "14"], ["for 2 months", "60"], ["x 5 dias", "5"]]) assert.equal(parseSig(`Ibuprofen 400 mg ${text}`).durationDays, days, text);
  assert.equal(parseSig("Losartan 50 mg a las 24:00").firstDoseTime, "00:00");
});

test("TC-265 a name of 60 letters is accepted, and one of 61 or without words is not", () => {
  const name = (n: number) => `${"a".repeat(n - 6)} 50 mg`;
  assert.equal(parseSig(name(60)).name?.length, 60);
  assert.equal(parseSig(name(61)).name, undefined);
  assert.equal(parseSig("ab").name, undefined);
});

// ---- Files ----
test("TC-266 a backup with one field out of place is refused", () => {
  const good = { medications: [med()], doses: [dose("d", at(16, 8))], journal: emptyJournal() };
  const file = JSON.parse(buildBackup(good, at(16, 9))) as { medications: unknown[]; doses: Record<string, unknown>[] };
  assert.ok(readBackup(JSON.stringify(file)));
  const withMed = (part: object) => JSON.stringify({ ...file, medications: [{ ...med(), ...part }] });
  const withDose = (part: object) => JSON.stringify({ ...file, doses: [{ ...file.doses[0], ...part }] });
  const bad = {
    "a medicine that is nothing": JSON.stringify({ ...file, medications: [null] }), "a medicine that is a list": JSON.stringify({ ...file, medications: [[]] }),
    "a medicine that is a text": JSON.stringify({ ...file, medications: ["x"] }), "a dose that is nothing": JSON.stringify({ ...file, doses: [null] }),
    "no list of medicines": JSON.stringify({ ...file, medications: {}, doses: [] }), "no list of doses": JSON.stringify({ ...file, doses: {} }),
    "an empty id": withMed({ id: "" }), "an infinite amount": withMed({ doseAmount: 0 }).replace('"doseAmount":0', '"doseAmount":1e999'),
    "an amount as text": withMed({ doseAmount: "1" }), "an empty id of a dose": withDose({ id: "" }), "a very long id": withDose({ id: "x".repeat(201) }),
    "a dose without owner": withDose({ medicationId: "other" }), "a date that does not exist": withDose({ time: "yesterday" }),
  };
  for (const [what, text] of Object.entries(bad)) assert.equal(readBackup(text), null, what);
  assert.ok(readBackup(withDose({ id: "x".repeat(200) })), "200 letters is the limit");
});

test("TC-267 a daily medicine is one event of the calendar, in any order, and its long lines are cut at 75 bytes", () => {
  const doses = buildSchedule(med({ everyHours: 24, durationDays: 5 }), at(16, 7));
  const file = buildCalendar([med({ name: "x".repeat(300) })], doses, at(16, 7), "en");
  assert.equal(file.match(/BEGIN:VEVENT/g)?.length, 1);
  assert.match(file, /RRULE:FREQ=DAILY;COUNT=5\r\n/);
  assert.equal(buildCalendar([med()], doses.toReversed(), at(16, 7), "en"), buildCalendar([med()], doses, at(16, 7), "en"));
  const lines = file.split("\r\n");
  const cut = lines.filter((line, i) => line.includes("xxx") && lines[i + 1]?.startsWith(" xxx"));
  assert.ok(cut.length > 3);
  for (const line of cut) assert.equal(Buffer.byteLength(line), 75);
});

// ---- Names ----
test("TC-268 errors are accepted from 7 letters (one) and from 11 (two), and not before", () => {
  const found = (text: string) => findIngredients(text).map((i) => i.en);
  assert.deepEqual(found("codeyne"), ["codeine"], "7 letters, one error");
  assert.deepEqual(found("codxyne"), [], "7 letters, two errors");
  assert.deepEqual(found("omeprxzxle"), [], "10 letters, two errors");
  assert.deepEqual(found("amoxixillxn"), ["amoxicillin"], "11 letters, two errors");
  assert.deepEqual(found("take folic acid"), ["folic acid"], "a name of two words at the end");
  assert.equal(editDistance("abc", "abc", 1), 0);
  assert.equal(editDistance("abc", "abd", 1), 1);
  assert.equal(editDistance("abcdef", "xyzdef", 1), 2, "above the limit it only says limit + 1");
  assert.equal(editDistance("a", "abcd", 1), 2);
});

test("TC-269 the date of the label is written as year, month and day", () => {
  const { findings } = checkInteractions([med({ id: "a", name: "Ibuprofen" }), med({ id: "b", name: "Losartan" })]);
  assert.match(findings[0].quote!.date, /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
});

// ---- Reading of a box ----
test("TC-270 the strength after the name wins unless it is more than 80 letters away", () => {
  const box = (gap: number) => `5 mg Losartan${" ".repeat(gap)}50 mg`;
  assert.equal(findStrength(box(10), 5), "50 mg");
  assert.equal(findStrength(box(76), 5), "50 mg", "84 letters after, against 5 before the name");
  assert.equal(findStrength(box(77), 5), "5 mg", "85 letters after: the same distance, and the first one read wins");
  assert.equal(findStrength(box(78), 5), "5 mg", "86 letters after");
  assert.equal(findStrength("Digoxin 0.25 mg"), "0.25 mg");
  assert.equal(findStrength("10 mg 20 mg 30 mg", 9), "30 mg");
  assert.equal(findStrength("10 mg 20 mg 30 mg", 6), "20 mg", "right at the name");
  assert.equal(findStrength("10 mg 20 mg Losartan", 12), "20 mg", "of two before, the closest one");
  assert.equal(findStrength("0 mg"), undefined);
});

test("TC-271 the name says two ingredients at most, and the strength is the one of the first", () => {
  assert.equal(readLabel("25 mg tablets. LOSARTAN 50 mg and 12.5 mg hydrochlorothiazide, amlodipine", "en").fields.name, "Losartan + hydrochlorothiazide 50 mg");
  // The first five letters are enough to find the place of a name read with an error, in either language
  assert.equal(readLabel("1 mg. PARACXTAMOL 500 mg", "es").fields.name, "Paracetamol 500 mg");
  assert.equal(readLabel("1 mg. ACETAXINOPHEN 500 mg", "en").fields.name, "Acetaminophen 500 mg");
  assert.equal(readLabel("Keep dry 10 mg. PARACETAMOL 500 mg", "es").fields.name, "Paracetamol 500 mg");
});

test("TC-272 a picture of two by two is enlarged with the exact mean of its neighbours", () => {
  const { data, width, height } = resize(new Uint8ClampedArray([0, 100, 200, 40]), 2, 2, 2);
  assert.deepEqual([width, height], [4, 4]);
  // Computed by hand: the centres fall at 0, 0.25, 0.75 and 1 of each side
  const expected = [0, 25, 75, 100, 50, 58.75, 76.25, 85, 150, 126.25, 78.75, 55, 200, 160, 80, 40];
  expected.forEach((v, i) => assert.ok(Math.abs(data[i] - v) <= 0.5, `pixel ${i}: ${data[i]} is not ${v}`));
  assert.deepEqual([...toGray({ data: new Uint8ClampedArray([0, 0, 0, 51, 255, 0, 0, 255]), width: 2, height: 1 })], [204, 76], "a pixel with 20 % of black is light gray");
});

// ---- Reminders ----
test("TC-273 a plan that arrives while the device is failing is still delivered", async () => {
  const sent: string[] = [];
  const reminder = (id: string) => ({ id, kind: "dose" as const, doseIds: [], date: at(16, 8), title: "", body: "" });
  let fail: (e: Error) => void = () => undefined;
  const scheduler = createReminderScheduler({
    budget: 60, access: async () => "granted", cancelAll: async () => { sent.length = 0; },
    schedule: (r) => (r.id === "old" ? new Promise((_, reject) => { fail = reject; }) : Promise.resolve(void sent.push(r.id))),
  });
  const first = scheduler.replace([reminder("old")]);
  await new Promise((r) => setTimeout(r, 5));
  const second = scheduler.replace([reminder("new")]);
  fail(new Error("busy"));
  assert.deepEqual([await first, await second], [true, true]);
  assert.deepEqual(sent, ["new"]);
});

test("TC-274 with the app open a reminder is also shown and sounds, and the icon has no counter", async () => {
  let handler: { handleNotification: (n: never) => Promise<object> } | null = null;
  createExpoCenter({ setNotificationHandler: (h: typeof handler) => { handler = h; } } as unknown as ExpoNotifications, "android", 240);
  assert.deepEqual(await handler!.handleNotification(undefined as never), { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false });
});

test("TC-275 one pixel in a hundred does not set the contrast, and two do (boundary)", () => {
  const picture = (dark: number) => new Uint8ClampedArray(100).fill(100).fill(200, 50).fill(0, 0, dark).fill(199, 98, 99).fill(255, 99);
  const one = stretch(picture(1));
  assert.deepEqual([one[10], one[98], one[60]], [0, 252, 255]);
  assert.ok(stretch(picture(2))[10] > 50);
  assert.equal(toGray({ data: new Uint8ClampedArray(16), width: 2, height: 2 }).length, 4);
});
