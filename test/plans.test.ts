// Schedules of version 2: fixed hours, days of the week, only when needed and without an end (RF-26, RF-27), and the weekly box (RF-33)
import { test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { createSession } from "../src/application/session.ts";
import { clockOf, daysText, momentText, planText, readingText, timesText } from "../src/domain/describe.ts";
import { EMPTY_FORM, formOf, parseMedicationForm } from "../src/domain/form.ts";
import type { Medication } from "../src/domain/medication.ts";
import { dosesPerDay, LIMITS, validateMedication } from "../src/domain/medication.ts";
import { fitsInBox, weekBox } from "../src/domain/pillbox.ts";
import { AHEAD_DAYS, buildSchedule, checkNeed, DAY_MS, extendSchedule, HOUR_MS, logDose, needDose, sameSchedule, unitsFor } from "../src/domain/scheduler.ts";
import { adherenceAt, daysOfStock } from "../src/domain/tracking.ts";
import { texts } from "../src/i18n/texts.ts";
import { createLocalRepository } from "../src/storage/localStore.ts";

const at = (day: number, h: number, m = 0) => new Date(2026, 10, day, h, m); // 16 November 2026 is a Monday
const med = (part: Partial<Medication> = {}): Medication =>
  ({ id: "a", name: "Losartan 50 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 24, durationDays: 7, ...part });
const es = texts("es");

test("TC-276 fixed hours: every chosen hour of every day, and the hour that already passed today is left out", () => {
  const doses = buildSchedule(med({ times: ["08:00", "13:30", "22:00"], durationDays: 2 }), at(16, 10));
  assert.deepEqual(doses.map((d) => d.time), [at(16, 13, 30), at(16, 22), at(17, 8), at(17, 13, 30), at(17, 22)]);
  assert.equal(new Set(doses.map((d) => d.id)).size, 5);
  // Boundary of the hour of grace: at 9:00 the dose of 8:00 is still open; at 9:01 it is not.
  assert.equal(buildSchedule(med({ times: ["08:00"], durationDays: 1 }), at(16, 9)).length, 1);
  assert.equal(buildSchedule(med({ times: ["08:00"], durationDays: 1 }), at(16, 9, 1)).length, 0);
});

test("TC-277 days of the week: only the chosen ones have doses", () => {
  const doses = buildSchedule(med({ times: ["08:00"], weekdays: [1, 4], durationDays: 14 }), at(16, 7));
  assert.deepEqual(doses.map((d) => d.time.getDate()), [16, 19, 23, 26]);
  assert.equal(dosesPerDay(med({ times: ["08:00", "20:00"], weekdays: [1, 4] })), 4 / 7);
  assert.equal(dosesPerDay(med({ times: ["08:00", "20:00"] })), 2);
  assert.equal(dosesPerDay(med({ everyHours: 8 })), 3);
  assert.equal(unitsFor(med({ doseAmount: 2, times: ["08:00"], weekdays: [1] }), 7), 2);
});

test("TC-278 property: a schedule of fixed hours has only the chosen hours and days, in order", () => {
  const hour = fc.tuple(fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 })).map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  fc.assert(fc.property(fc.uniqueArray(hour, { minLength: 1, maxLength: 8 }), fc.uniqueArray(fc.integer({ min: 0, max: 6 }), { minLength: 1, maxLength: 7 }), fc.integer({ min: 1, max: 40 }), fc.integer({ min: 0, max: 1439 }), (hours, days, durationDays, minute) => {
    const times = [...hours].sort(), weekdays = [...days].sort();
    const doses = buildSchedule(med({ times, weekdays, durationDays }), at(16, 0, minute));
    for (const [i, d] of doses.entries()) {
      assert.ok(times.includes(`${String(d.time.getHours()).padStart(2, "0")}:${String(d.time.getMinutes()).padStart(2, "0")}`));
      assert.ok(weekdays.includes(d.time.getDay()));
      assert.ok(i === 0 || doses[i - 1].time < d.time);
    }
    assert.ok(doses.length <= times.length * durationDays);
  }));
});

test("TC-279 the optional parts of a medicine have limits", () => {
  const bad: [string, Partial<Medication>][] = [
    ["no hours", { times: [] }], ["9 hours", { times: Array.from({ length: 9 }, (_, i) => `0${i}:00`) }], ["an hour that does not exist", { times: ["24:00"] }],
    ["hours out of order", { times: ["20:00", "08:00"] }], ["the same hour twice", { times: ["08:00", "08:00"] }],
    ["days without hours", { weekdays: [1] }], ["no days", { times: ["08:00"], weekdays: [] }], ["day 7", { times: ["08:00"], weekdays: [7] }], ["days out of order", { times: ["08:00"], weekdays: [4, 1] }],
    ["a wait of 0 hours", { asNeeded: { minHours: 0, maxPerDay: 3 } }], ["a wait of 25 hours", { asNeeded: { minHours: 25, maxPerDay: 3 } }], ["0 a day", { asNeeded: { minHours: 6, maxPerDay: 0 } }], ["13 a day", { asNeeded: { minHours: 1, maxPerDay: 13 } }],
    ["a photo of the internet", { photo: "https://example.com/a.jpg" }], ["a drawing with code", { photo: "data:image/svg+xml;base64,AAAA" }], ["a short code", { photo: "pill:123" }], ["a heavy photo", { photo: `data:image/jpeg;base64,${"A".repeat(LIMITS.photoMax)}` }],
    ["a look of 7 numbers", { look: [1, 2, 3, 4, 5, 6, 7] }], ["a look with NaN", { look: [1, 2, 3, 4, 5, 6, 7, NaN] }],
  ];
  for (const [name, part] of bad) assert.equal(validateMedication(med(part)).length, 1, name);
  const good: Partial<Medication>[] = [{ times: Array.from({ length: 8 }, (_, i) => `0${i}:00`), weekdays: [0, 6] }, { asNeeded: { minHours: 1, maxPerDay: 12 } }, { asNeeded: { minHours: 24, maxPerDay: 1 } }, { photo: "pill:00093736556" }, { photo: "data:image/jpeg;base64,AAAA=", look: [1, 2, 3, 4, 5, 6, 7, 8] }];
  for (const part of good) assert.deepEqual(validateMedication(med(part)), []);
});

test("TC-280 as needed: the wait between two doses and the limit of a day (boundaries)", () => {
  const painkiller = med({ asNeeded: { minHours: 6, maxPerDay: 3 } });
  assert.deepEqual(buildSchedule(painkiller, at(16, 8)), [], "it has no schedule");
  const dose = (d: Date) => needDose(painkiller, d);
  assert.deepEqual(checkNeed(painkiller, [], at(16, 8)), { ok: true, left: 3 });
  assert.deepEqual(checkNeed(painkiller, [dose(at(16, 8))], at(16, 13, 59)), { ok: false, reason: "tooSoon", next: at(16, 14) });
  assert.deepEqual(checkNeed(painkiller, [dose(at(16, 8))], at(16, 14)), { ok: true, left: 2 });
  const three = [dose(at(16, 20)), dose(at(16, 8)), dose(at(16, 14))];
  assert.deepEqual(checkNeed(painkiller, three, at(17, 2)), { ok: false, reason: "dayLimit", next: at(17, 8) });
  assert.deepEqual(checkNeed(painkiller, three, at(17, 8)), { ok: true, left: 1 });
  assert.deepEqual(checkNeed(painkiller, [{ ...dose(at(16, 8)), medicationId: "other" }, { ...dose(at(16, 8)), status: "skipped" }], at(16, 9)), { ok: true, left: 3 }, "other medicines do not count");
});

test("TC-281 property: following the app, nobody passes the limit of any 24 hours nor breaks the wait", () => {
  fc.assert(fc.property(fc.integer({ min: 1, max: 24 }), fc.integer({ min: 1, max: 12 }), fc.array(fc.integer({ min: 1, max: 600 }), { maxLength: 60 }), (minHours, maxPerDay, gaps) => {
    const m = med({ asNeeded: { minHours, maxPerDay } });
    const taken = [];
    let now = at(16, 0).getTime();
    for (const g of gaps) { now += g * 60_000; if (checkNeed(m, taken, new Date(now)).ok) taken.push(needDose(m, new Date(now))); }
    const times = taken.map((d) => d.time.getTime());
    for (const [i, time] of times.entries()) {
      assert.ok(i === 0 || time - times[i - 1] >= minHours * HOUR_MS);
      assert.ok(times.filter((x) => x > time - DAY_MS && x <= time).length <= maxPerDay);
    }
  }));
});

test("TC-282 a dose taken when needed does not change the adherence, moves the stock, and disappears when undone", () => {
  const map = new Map<string, string>();
  const time = { now: at(16, 8) };
  const session = createSession({ repository: createLocalRepository({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); } }), clock: () => time.now, locale: "es", reminders: { budget: 60, access: async () => "granted", replace: async () => true } });
  assert.equal(session.addMedication(med({ asNeeded: { minHours: 8, maxPerDay: 2 }, stock: 5 })), true);
  assert.equal(session.takeNeeded("missing"), false);
  assert.equal(session.takeNeeded("a"), true);
  assert.equal(session.takeNeeded("a"), false, "a second tap is too soon");
  const { data, lastAction, risk } = session.state();
  assert.equal(data.doses.length, 1);
  assert.equal(data.medications[0].stock, 4);
  assert.equal(adherenceAt(data.doses, at(16, 12)), null);
  assert.equal(risk.learnedFrom, 0);
  assert.equal(session.undo(lastAction!.doseId), true);
  assert.deepEqual([session.state().data.doses.length, session.state().data.medications[0].stock], [0, 5]);
  session.addMedication(med({ id: "b" }));
  assert.equal(session.takeNeeded("b"), false, "a medicine with a schedule is not taken this way");
});

test("TC-283 without an end: new doses appear when half of the planned days are gone, with no gap and no repeated dose", () => {
  const forever = med({ ongoing: true, durationDays: AHEAD_DAYS, times: ["08:00", "20:00"] });
  const doses = buildSchedule(forever, at(1, 7));
  assert.equal(extendSchedule(forever, doses, at(1, 9)), null, "nothing is missing yet");
  const later = new Date(2026, 11, 2, 9);
  const added = extendSchedule(forever, doses, later)!;
  assert.ok(added.length > 0);
  const all = [...doses, ...added].map((d) => d.time.getTime());
  for (let i = 1; i < all.length; i++) assert.equal(all[i] - all[i - 1], 12 * HOUR_MS);
  assert.ok(all.at(-1)! < later.getTime() + AHEAD_DAYS * DAY_MS);
  assert.equal(new Set([...doses, ...added].map((d) => d.id)).size, all.length);
  assert.equal(extendSchedule(forever, [...doses, ...added], later), null, "a second start adds nothing");
  assert.equal(extendSchedule(med(), [], later), null, "a treatment with an end is never extended");
  // The app was closed for three months: the plan starts again from now and the empty time is not filled with missed doses.
  const back = extendSchedule(forever, doses, new Date(2027, 2, 1, 9))!;
  assert.ok(back[0].time > new Date(2027, 2, 1, 9));
});

test("TC-284 the form keeps every part of a schedule when a medicine is edited", () => {
  const options: Partial<Medication>[] = [
    { times: ["08:00", "20:00"] }, { times: ["08:00"], weekdays: [1, 3], meal: "before" }, { asNeeded: { minHours: 6, maxPerDay: 4 }, firstDoseTime: "08:00", everyHours: 24, durationDays: 365 },
    { ongoing: true, durationDays: AHEAD_DAYS, photo: "pill:00093736556" }, { everyHours: 8, durationDays: 10, stock: 3, look: [1, 2, 3, 4, 5, 6, 7, 8] },
  ];
  for (const part of options) assert.deepEqual(parseMedicationForm(formOf(med(part)), "a"), { ok: true, medication: med(part) });
  const seven = parseMedicationForm({ ...EMPTY_FORM, name: "Zinc", mode: "times", times: ["9:5", "08:00", "08:00"], weekdays: [0, 1, 2, 3, 4, 5, 6] }, "z");
  assert.ok(seven.ok);
  assert.deepEqual([seven.medication.times, seven.medication.weekdays], [["08:00", "09:05"], undefined], "all the days is the same as none chosen");
  assert.equal(parseMedicationForm({ ...EMPTY_FORM, name: "Zinc", mode: "needed", perDay: "" }, "z").ok, false);
  assert.equal(parseMedicationForm({ ...EMPTY_FORM, name: "Zinc", mode: "times" }, "z").ok, false);
});

test("TC-285 only a change of the hours or of the days rebuilds the schedule", () => {
  const base = med({ times: ["08:00"] });
  for (const part of [{ name: "Other" }, { meal: "with" as const }, { stock: 3 }, { photo: "pill:00093736556" }]) assert.equal(sameSchedule(base, { ...base, ...part }), true);
  for (const part of [{ times: ["09:00"] }, { weekdays: [1] }, { ongoing: true }, { durationDays: 8 }, { asNeeded: { minHours: 1, maxPerDay: 1 } }]) assert.equal(sameSchedule(base, { ...base, ...part }), false);
});

test("TC-286 the plan is written with the words and the clock that people use", () => {
  assert.equal(clockOf("13:05", es), "1:05 p. m.");
  assert.equal(clockOf("00:00", es), "12:00 a. m.");
  assert.equal(timesText(med(), es), "A las 8:00 a. m.");
  assert.equal(timesText(med({ everyHours: 8 }), es), "Cada 8 horas, 8:00 a. m.");
  assert.equal(timesText(med({ times: ["08:00", "20:00"], weekdays: [0, 1] }), es), "A las 8:00 a. m., 8:00 p. m. (Lun, Dom)");
  assert.equal(timesText(med({ asNeeded: { minHours: 6, maxPerDay: 3 } }), es), "Solo si la necesitas: cada 6 horas o más, hasta 3 al día");
  assert.equal(planText(med({ doseUnit: "tableta" }), es, "es"), "1 tableta. A las 8:00 a. m.");
  assert.equal(daysText([0, 3, 1], es), "Lun, Mié, Dom");
  assert.equal(momentText(at(16, 15), at(16, 9), es), "a las 3:00 p. m.");
  assert.equal(momentText(at(17, 8), at(16, 23), es), "mañana a las 8:00 a. m.");
  assert.equal(momentText(at(20, 8), at(16, 9), es), "viernes, 20 de noviembre a las 8:00 a. m.");
  assert.equal(readingText({ kind: "pressure", value: 130, lower: 85 }, es), "130/85 mmHg");
  assert.equal(readingText({ kind: "weight", value: 70.5 }, es), "70.5 kg");
});

test("TC-287 weekly box: the right units in each compartment, what is missing, and no liquids", () => {
  const losartan = med({ times: ["08:00", "20:00"], durationDays: 30, stock: 10 });
  const metformin = med({ id: "b", name: "Metformin", doseAmount: 2, times: ["08:00"], durationDays: 30 });
  const syrup = med({ id: "c", name: "Syrup", doseUnit: "ml", doseAmount: 5, times: ["08:00"] });
  const now = at(16, 7), meds = [losartan, metformin, syrup];
  const { compartments, needs } = weekBox(meds, meds.flatMap((m) => buildSchedule(m, now)), now);
  assert.equal(compartments.length, 14);
  assert.deepEqual(compartments[0].items.map((i) => [i.med.id, i.units]), [["a", 1], ["b", 2]]);
  assert.deepEqual([compartments[0].part, compartments[1].part], ["morning", "night"]);
  assert.deepEqual(needs.map((n) => [n.med.id, n.units, n.missing]), [["a", 14, 4], ["b", 14, null]]);
  assert.equal(compartments.flatMap((c) => c.items).reduce((s, i) => s + i.units, 0), needs.reduce((s, n) => s + n.units, 0));
  const [first, ...rest] = buildSchedule(losartan, now);
  assert.equal(weekBox([losartan], [logDose(first, "taken", now), ...rest], now).needs[0].units, 13, "a dose already taken is not put in the box");
  assert.deepEqual(weekBox([syrup], buildSchedule(syrup, now), now), { compartments: [], needs: [] });
  assert.deepEqual(["tableta", "Cápsulas", "pill", "ml", "gotas", "inhalador"].map((u) => fitsInBox(med({ doseUnit: u }))), [true, true, true, false, false, false]);
});

test("TC-288 days of stock follow the real plan, and a medicine taken when needed has no forecast", () => {
  assert.equal(daysOfStock(med({ stock: 10, times: ["08:00", "20:00"] })), 5);
  assert.equal(daysOfStock(med({ stock: 4, times: ["08:00"], weekdays: [1] })), 28);
  const needed = daysOfStock(med({ stock: 10, asNeeded: { minHours: 8, maxPerDay: 2 } }));
  assert.ok(needed === null || Number.isFinite(needed), "never Infinity on screen");
});

test("TC-338 the plan is written as people say it, also every hour", () => {
  const plan = (everyHours: number) => timesText(med({ times: undefined, firstDoseTime: "08:00", everyHours }), texts("es")).replaceAll(/\s/g, " ");
  assert.deepEqual([plan(1), plan(8), plan(24)], ["Cada hora, 8:00 a. m.", "Cada 8 horas, 8:00 a. m.", "A las 8:00 a. m."]);
  assert.match(timesText(med({ times: undefined, everyHours: 1 }), texts("en")), /^Every hour,/);
});
