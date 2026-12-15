// Plan of reminders (RF-03, RF-13, RNF-02). The expected times are written by hand, not taken from the code under test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSchedule, logDose, snoozeDose } from "../src/domain/scheduler.ts";
import { FOLLOW_UP_MIN, planReminders, REMINDER_BUDGET } from "../src/domain/reminders.ts";
import type { Medication } from "../src/domain/medication.ts";

const med: Medication = { id: "p", name: "Paracetamol", doseAmount: 5, doseUnit: "ml", firstDoseTime: "10:00", everyHours: 6, durationDays: 30 };
const start = new Date(2026, 10, 16);
const at = (h: number, m = 0, day = 16) => new Date(2026, 10, day, h, m);

test("TC-83 only future pending doses get a reminder, earliest first", () => {
  const doses = buildSchedule({ ...med, durationDays: 2 }, start); // 10, 16, 22 | 4, 10, 16, 22 | 4
  doses[1] = logDose(doses[1], "taken"); // 16:00 taken
  const list = planReminders([med], doses, at(11));
  assert.deepEqual(list.map((r) => r.date), [at(22), at(4, 0, 17), at(10, 0, 17), at(16, 0, 17), at(22, 0, 17), at(4, 0, 18)]);
  assert.ok(list.every((r) => r.kind === "dose"));
});

test("TC-84 each reminder is planned for the exact dose time, with name and amount (RNF-02)", () => {
  const [first, second] = planReminders([med], buildSchedule(med, start), at(9));
  assert.deepEqual([first.date, second.date], [at(10), at(16)]);
  assert.equal(first.title, "Time for your medicine");
  assert.equal(first.body, "Paracetamol, 5 ml");
  assert.deepEqual(first.doseIds, ["p-0"]);
});

test("TC-85 a postponed dose is reminded at its new time", () => {
  const doses = buildSchedule(med, start);
  doses[0] = snoozeDose(doses[0], at(9, 55));
  assert.equal(planReminders([med], doses, at(9, 56))[0].date.getTime(), at(10, 10).getTime());
});

test("TC-86 doses of a removed medicine get no reminder", () => {
  assert.deepEqual(planReminders([], buildSchedule(med, start), at(9)), []);
});

test("TC-116 medicines of the same minute share one reminder", () => {
  const other = { ...med, id: "q", name: "Losartan", doseAmount: 2, doseUnit: "tablet", everyHours: 24 };
  const doses = [...buildSchedule(med, start), ...buildSchedule(other, start)];
  const [first, second] = planReminders([med, other], doses, at(9), { lang: "es" });
  assert.equal(first.title, "Hora de 2 medicinas");
  assert.equal(first.body, "Paracetamol, 5 ml\nLosartan, 2 tabletas");
  assert.deepEqual(first.doseIds, ["p-0", "q-0"]);
  assert.equal(second.title, "Hora de tu medicina");
});

test("TC-117 a dose with a high risk gets a second reminder 20 minutes later, and only that dose", () => {
  const doses = buildSchedule({ ...med, durationDays: 1 }, start);
  const list = planReminders([med], doses, at(9), { followUp: new Set(["p-1"]) });
  assert.equal(FOLLOW_UP_MIN, 20);
  assert.deepEqual(list.map((r) => [r.kind, r.date]), [["dose", at(10)], ["dose", at(16)], ["followUp", at(16, 20)], ["dose", at(22)], ["dose", at(4, 0, 17)]]);
  assert.equal(list[2].title, "Did you take it?");
  assert.deepEqual(list[2].doseIds, ["p-1"]);
  assert.equal(list[2].body, "Paracetamol, 5 ml");
});

test("TC-118 a plan longer than the limit ends with a reminder to open the app, 1 minute after the last dose (DEF-14)", () => {
  const doses = buildSchedule(med, start); // 120 doses
  const list = planReminders([med], doses, at(9), { max: 4 });
  assert.deepEqual(list.map((r) => [r.kind, r.date]), [["dose", at(10)], ["dose", at(16)], ["dose", at(22)], ["renew", at(22, 1)]]);
  assert.deepEqual([list[3].title, list[3].doseIds], ["Open MediFácil to keep your reminders", []]);
  assert.match(list[3].body, /schedules the next ones/);
});

test("TC-119 a plan of exactly the limit is complete and needs no renewal (boundary)", () => {
  const doses = buildSchedule({ ...med, durationDays: 1 }, start); // 4 doses
  assert.deepEqual(planReminders([med], doses, at(9), { max: 4 }).map((r) => r.kind), ["dose", "dose", "dose", "dose"]);
  assert.deepEqual(planReminders([med], doses, at(9), { max: 3 }).map((r) => r.kind), ["dose", "dose", "renew"]);
});

test("TC-120 the plan never reaches the limit of 64 notifications of iOS, which would drop the rest in silence", () => {
  assert.equal(planReminders([med], buildSchedule(med, start), at(9)).length, 60);
  assert.deepEqual(REMINDER_BUDGET, { ios: 60, android: 240 });
});

test("TC-121 every reminder has its own id, so scheduling it again replaces it", () => {
  const doses = buildSchedule(med, start);
  const list = planReminders([med], doses, at(9), { followUp: new Set(doses.map((d) => d.id)) });
  assert.equal(new Set(list.map((r) => r.id)).size, list.length);
});
