// Files that leave or enter the app: calendar (RF-18), HL7 FHIR (RF-19) and backup (RF-20)
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyJournal } from "../src/domain/journal.ts";
import fs from "node:fs";
import Ajv from "ajv";
import fc from "fast-check";
import { buildSampleData } from "../src/data/sampleData.ts";
import type { Medication } from "../src/domain/medication.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { buildSchedule, logDose } from "../src/domain/scheduler.ts";
import { buildBackup, readBackup } from "../src/interop/backup.ts";
import { buildCalendar } from "../src/interop/calendar.ts";
import { buildFhirBundle } from "../src/interop/fhir.ts";

const med: Medication = { id: "med-1", name: "Losartán 50 mg", doseAmount: 1, doseUnit: "tableta", firstDoseTime: "08:00", everyHours: 12, durationDays: 3 };
const utc = (day: number, h: number, m = 0) => new Date(Date.UTC(2026, 10, day, h, m));
const dose = (id: string, time: Date, part: Partial<Dose> = {}): Dose => ({ id, medicationId: "med-1", time, status: "pending", ...part });

// ---- Calendar ----
/** Independent reader of iCalendar: joins folded lines and separates name and value. */
const readIcs = (ics: string) => ics.replace(/\r\n[ \t]/g, "").split("\r\n").filter(Boolean).map((l) => [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1)]);

test("TC-234 the calendar has one alarm per future dose, grouped by time of the day", () => {
  const doses = [dose("a", utc(16, 8)), dose("b", utc(16, 20)), dose("c", utc(17, 8)), dose("d", utc(17, 20)), dose("e", utc(18, 8)), dose("f", utc(20, 8))];
  const lines = readIcs(buildCalendar([med], doses, utc(16, 9), "es"));
  const all = (name: string) => lines.filter(([n]) => n === name).map(([, v]) => v);
  assert.deepEqual(all("DTSTART"), ["20261116T200000Z", "20261117T080000Z", "20261120T080000Z"]);
  assert.deepEqual(all("RRULE"), ["FREQ=DAILY;COUNT=2", "FREQ=DAILY;COUNT=2"], "20:00 twice, 08:00 twice, and the 20th apart");
  assert.deepEqual(all("UID"), ["b@medifacil", "c@medifacil", "f@medifacil"]);
  assert.deepEqual(all("DTSTAMP"), Array(3).fill("20261116T090000Z"));
  assert.deepEqual(all("TRIGGER"), ["PT0M", "PT0M", "PT0M"]);
  assert.equal(all("SUMMARY")[0], "Losartán 50 mg\\, 1 tableta");
  assert.deepEqual([lines[0], lines[1], lines.at(-1)], [["BEGIN", "VCALENDAR"], ["VERSION", "2.0"], ["END", "VCALENDAR"]]);
});

test("TC-235 logged and past doses are not in the calendar", () => {
  const doses = [dose("now", utc(16, 9)), dose("taken", utc(16, 20), { status: "taken" })];
  assert.doesNotMatch(buildCalendar([med], doses, utc(16, 9), "es"), /VEVENT/);
});

test("TC-236 property: any name gives a valid file, with lines of at most 75 bytes and no injected content", () => {
  fc.assert(fc.property(fc.string({ unit: "binary", maxLength: 60 }), (name) => {
    const ics = buildCalendar([{ ...med, name: `${name}\\;,\nBEGIN:VEVENT` }], [dose("a", utc(17, 8))], utc(16, 9), "en");
    for (const line of ics.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
    const lines = readIcs(ics);
    assert.equal(lines.filter(([n, v]) => n === "BEGIN" && v === "VEVENT").length, 1);
    const summary = lines.find(([n]) => n === "SUMMARY")![1];
    const decoded = summary.replace(/\\([\\;,n])/g, (_, c: string) => (c === "n" ? "\n" : c));
    assert.ok(decoded.includes("\\;,\nBEGIN:VEVENT, 1 tablet"), summary);
  }));
});

// ---- FHIR ----
const schema = JSON.parse(fs.readFileSync(new URL("./fixtures/fhir-r4-subset.schema.json", import.meta.url), "utf8"));
delete schema.$schema; // draft-06; the keywords used are the same in draft-07
const check = new Ajv({ strict: false, allErrors: true }).compile(schema);
const errorsOf = (v: unknown) => (check(v) ? [] : check.errors!.slice(0, 3));

test("TC-237 the clinical file follows the official HL7 FHIR R4 schema", () => {
  const { medications, doses } = buildSampleData(new Date(2026, 10, 17, 12));
  const bundle = JSON.parse(JSON.stringify(buildFhirBundle(medications, doses, new Date(2026, 10, 17, 12))));
  assert.ok(bundle.entry.length > 80);
  assert.deepEqual(errorsOf(bundle), []);
  assert.ok(errorsOf({ ...bundle, entry: [{ resource: { ...bundle.entry[0].resource, status: 5 } }] }).length > 0, "the schema does reject a wrong file");
});

test("TC-238 the clinical file says what was taken, skipped and missed, with the official code of the medicine", () => {
  const doses = [
    dose("t", utc(16, 8), { status: "taken", loggedAt: utc(16, 8, 10) }), dose("s", utc(16, 20), { status: "skipped", loggedAt: utc(16, 20) }),
    dose("m", utc(17, 8)), dose("memory", utc(17, 20), { status: "taken", loggedAt: utc(18, 7) }), dose("next", utc(18, 20)),
  ];
  const { entry } = buildFhirBundle([med], doses, utc(18, 9));
  const [statement, ...given] = entry.map((e) => e.resource) as Record<string, any>[];
  assert.equal(statement.status, "active");
  assert.deepEqual(statement.medicationCodeableConcept, { coding: [{ system: "http://www.nlm.nih.gov/research/umls/rxnorm", code: "52175", display: "losartan" }], text: "Losartán 50 mg" });
  assert.equal(statement.note[0].text, "Adherence 50% (taken 2, skipped 1, missed 1). Data entered by the patient.");
  assert.deepEqual(statement.effectivePeriod, { start: utc(16, 8).toISOString(), end: utc(18, 20).toISOString() });
  assert.deepEqual(statement.dosage[0].timing.repeat, { frequency: 1, period: 12, periodUnit: "h" });
  assert.deepEqual(given.map((g) => [g.id, g.status, g.effectiveDateTime, g.statusReason?.[0].text, g.note?.[0].text]), [
    ["dose-t", "completed", utc(16, 8, 10).toISOString(), undefined, undefined],
    ["dose-s", "not-done", utc(16, 20).toISOString(), "Skipped by the patient", undefined],
    ["dose-m", "not-done", utc(17, 8).toISOString(), "Not logged by the patient", undefined],
    ["dose-memory", "completed", utc(17, 20).toISOString(), undefined, `Scheduled time. Logged by the patient at ${utc(18, 7).toISOString()}.`],
  ]);
});

test("TC-239 a medicine without doses or outside the catalogue is still a valid record, and nobody is identified", () => {
  const bundle = JSON.parse(JSON.stringify(buildFhirBundle([{ ...med, name: "Otra cosa" }], [], utc(16, 8))));
  assert.deepEqual(errorsOf(bundle), []);
  const [{ resource }] = bundle.entry;
  assert.deepEqual([resource.status, resource.medicationCodeableConcept, resource.effectivePeriod, resource.note[0].text], ["completed", { text: "Otra cosa" }, undefined, "No dose was due yet."]);
  assert.deepEqual(resource.subject, { display: "Not identified by MediFácil" });
});

// ---- Backup ----
const data = () => {
  const doses = buildSchedule(med, utc(16, 0)).map((d, i) => (i === 0 ? logDose({ ...d, snoozes: 3 }, "taken", utc(16, 8)) : d));
  return { medications: [{ ...med, stock: 4 }], doses, journal: emptyJournal() };
};

test("TC-240 a backup returns exactly the same data", () => {
  assert.deepEqual(readBackup(buildBackup(data(), utc(16, 9))), data());
  assert.deepEqual(readBackup(buildBackup({ medications: [], doses: [], journal: emptyJournal() }, utc(16, 9))), { medications: [], doses: [], journal: emptyJournal() });
});

test("TC-241 a damaged or foreign file is refused as a whole", () => {
  const good = () => JSON.parse(buildBackup(data(), utc(16, 9)));
  const change = (edit: (b: any) => void) => { const b = good(); edit(b); return JSON.stringify(b); };
  const bad: [string, string][] = [
    ["not JSON", "{"], ["a list", "[]"], ["null", "null"],
    ["another format", change((b) => { b.format = "x"; })], ["a newer version", change((b) => { b.version = 3; })],
    ["no medicines", change((b) => { delete b.medications; })], ["doses that are not a list", change((b) => { b.doses = {}; })],
    ["a medicine that is not valid", change((b) => { b.medications[0].everyHours = 0; })],
    ["a medicine that is a list", change((b) => { b.medications[0] = []; })],
    ["an amount as text", change((b) => { b.medications[0].doseAmount = "1"; })],
    ["stock that is not a number", change((b) => { b.medications[0].stock = null; })],
    ["an empty id", change((b) => { b.medications[0].id = ""; })],
    ["an id of 201 letters", change((b) => { b.doses[0].id = "x".repeat(201); })],
    ["a dose that is null", change((b) => { b.doses[0] = null; })],
    ["an unknown status", change((b) => { b.doses[0].status = "lost"; })],
    ["a date that does not exist", change((b) => { b.doses[0].time = "2026-99-99"; })],
    ["a dose of another medicine", change((b) => { b.doses[0].medicationId = "other"; })],
    ["a negative postpone count", change((b) => { b.doses[0].snoozes = -1; })], ["4 postpones", change((b) => { b.doses[0].snoozes = 4; })],
    ["two doses with one id", change((b) => { b.doses[1].id = b.doses[0].id; })],
    ["two medicines with one id", change((b) => { b.medications.push(b.medications[0]); })],
    ["too many doses", change((b) => { b.doses = Array(100_001).fill(b.doses[1]); })],
  ];
  for (const [name, file] of bad) assert.equal(readBackup(file), null, name);
  assert.ok(readBackup(change((b) => { b.doses[0].id = "x".repeat(200); })));
  assert.deepEqual(readBackup(change((b) => { b.version = 1; delete b.journal; })), data(), "a copy of version 1 is still read");
  assert.ok(readBackup(change((b) => { delete b.doses[0].snoozes; delete b.doses[0].loggedAt; })));
});

test("TC-242 property: no text can make the restore fail with an error", () => {
  fc.assert(fc.property(fc.oneof(fc.string(), fc.json()), (file) => { assert.equal(readBackup(file), null); }));
});
