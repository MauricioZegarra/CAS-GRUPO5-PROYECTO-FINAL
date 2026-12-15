// Limits that the first tests did not watch, found by injecting defects: files that leave the device, storage, pillbox and catalogue.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import type { SessionPorts } from "../src/application/session.ts";
import { createSession } from "../src/application/session.ts";
import { momentText, untilText } from "../src/domain/describe.ts";
import type { Journal } from "../src/domain/journal.ts";
import { EMPTY_CARD, emptyJournal } from "../src/domain/journal.ts";
import type { Medication } from "../src/domain/medication.ts";
import { weekBox } from "../src/domain/pillbox.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { logDose } from "../src/domain/scheduler.ts";
import { texts } from "../src/i18n/texts.ts";
import { buildBackup, readBackup } from "../src/interop/backup.ts";
import { CARD_MAX, cardText } from "../src/interop/card.ts";
import { FAMILY_HASH, familyDay, readFamilyLink } from "../src/interop/family.ts";
import { reportPage } from "../src/interop/reportPage.ts";
import { editDistance, findIngredients } from "../src/knowledge/interactions.ts";
import { readLabels } from "../src/knowledge/liveMedicine.ts";
import { look8, lookDistance, lookOf, matchPills, PILLS, pillsOf } from "../src/knowledge/pills.ts";
import { createLocalRepository } from "../src/storage/localStore.ts";
import type { SqliteDb } from "../src/storage/sqlite.ts";
import { createSqliteRepository } from "../src/storage/sqlite.ts";
import type { Repository } from "../src/storage/types.ts";

const es = texts("es");
const at = (day: number, h = 0, m = 0) => new Date(2026, 10, day, h, m);
const med = (id: string, part: Partial<Medication> = {}): Medication => ({ id, name: `Medicina ${id}`, doseAmount: 1, doseUnit: "tableta", firstDoseTime: "08:00", everyHours: 24, durationDays: 7, ...part });
const dose = (id: string, medicationId: string, time: Date, part: Partial<Dose> = {}): Dose => ({ id, medicationId, time, status: "pending", snoozes: 0, ...part });
const near = (seen: number, right: number, what = "") => { assert.ok(Math.abs(seen - right) < 1e-9, `${what} ${seen} / ${right}`); };

// ---- Storage ----
const sql: string[] = [];
function openDb(): SqliteDb {
  const db = new DatabaseSync(":memory:");
  return {
    execSync: (s) => { sql.push(s); db.exec(s); }, runSync: (s, ...p) => db.prepare(s).run(...p),
    getAllSync: <T>(s: string, ...p: (string | number | null)[]) => db.prepare(s).all(...p) as T[], getFirstSync: <T>(s: string, ...p: (string | number | null)[]) => (db.prepare(s).get(...p) ?? null) as T | null,
    withTransactionSync(task) { db.exec("BEGIN"); try { task(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; } },
  };
}
const browser = () => { const map = new Map<string, string>(); return createLocalRepository({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); } }); };
const STORAGES: [string, () => Repository][] = [["SQLite", () => createSqliteRepository(openDb())], ["browser", browser]];

test("TC-353 both storages: doses added and removed later, with and without the stock of the medicine", () => {
  for (const [name, create] of STORAGES) {
    const repo = create(), a = med("a", { stock: 10 }), b = med("b");
    repo.addMedication(a, [dose("a-1", "a", at(16, 8))]);
    repo.addMedication(b, [dose("b-1", "b", at(16, 9))]);
    const ids = () => repo.load().doses.map((d) => d.id).sort(), stock = () => repo.load().medications.find((m) => m.id === "a")?.stock;
    const extra = dose("a-2", "a", at(16, 10), { status: "taken", extra: true, loggedAt: at(16, 10) });
    repo.addDoses([extra], { ...a, stock: 9 });
    assert.deepEqual([ids(), stock()], [["a-1", "a-2", "b-1"], 9], name);
    assert.deepEqual(repo.load().doses.find((d) => d.id === "a-2"), extra, name);
    repo.addDoses([dose("b-2", "b", at(17, 9))]);
    assert.deepEqual([ids(), stock()], [["a-1", "a-2", "b-1", "b-2"], 9], name);
    repo.removeDose("a-2", a);
    assert.deepEqual([ids(), stock()], [["a-1", "b-1", "b-2"], 10], name);
    repo.removeDose("b-2");
    assert.deepEqual([ids(), repo.load().medications], [["a-1", "b-1"], [a, b]], `${name}: the rest stays the same`);
  }
});

test("TC-354 SQLite: every optional part of a medicine comes back, and nothing appears that was not saved", () => {
  const db = openDb(), repo = createSqliteRepository(db);
  const full = med("a", { times: ["08:00", "20:00"], weekdays: [1, 3], ongoing: true, meal: "with", photo: "pill:00000000001", look: [1, 2, 3, 4, 5, 6, 7, 8] }), need = med("b", { asNeeded: { minHours: 6, maxPerDay: 3 } }), plain = med("c");
  const { snoozes: _, ...bare } = dose("c-1", "c", at(16, 8));
  repo.addMedication(full, []); repo.addMedication(need, []); repo.addMedication(plain, [bare]);
  assert.deepEqual(repo.load(), { medications: [full, need, plain], doses: [{ ...bare, snoozes: 0 }] });
  assert.equal(db.getFirstSync<{ options: string | null }>("SELECT options FROM medications WHERE id = ?", "c")?.options, null);
  assert.ok(sql.some((s) => /journal_mode = WAL/.test(s)), "a write that is cut by the battery does not damage the file");
  repo.updateDose({ ...bare, status: "taken" });
  assert.equal(repo.load().doses[0].snoozes, 0);
});

// ---- Session ----
function open(part: Partial<Repository> = {}, replace: SessionPorts["reminders"]["replace"] = async () => true, now = at(18, 10)) {
  const time = { now }, repository = { ...browser(), ...part };
  return { time, repository, session: createSession({ repository, clock: () => time.now, locale: "es", reminders: { budget: 60, access: async () => "granted", replace } }) };
}

test("TC-355 a treatment without an end receives its next weeks when the app opens and while it stays open", async () => {
  const { session, time, repository } = open();
  session.addMedication(med("a", { times: ["08:00"], ongoing: true }));
  const last = () => Math.max(...repository.load().doses.map((d) => d.time.getTime()));
  const first = last();
  time.now = new Date(first - 86_400_000);
  session.tick();
  const second = last();
  assert.ok(second > first, "while it stays open");
  time.now = new Date(second - 86_400_000);
  await session.start();
  assert.ok(last() > second, "when it opens");
  assert.equal(new Set(repository.load().doses.map((d) => d.id)).size, repository.load().doses.length);
});

test("TC-356 when the data of a backup cannot be saved, the diary that was there stays", () => {
  const base = browser(), saved: string[] = [];
  const { session } = open({ ...base, saveJournal: (json) => { saved.push(json); base.saveJournal(json); }, replaceAll: () => { throw new Error("full"); } });
  assert.equal(session.state().saveFailed, false);
  session.addReading({ kind: "weight", value: 70 });
  const before = base.loadJournal();
  const file = buildBackup({ medications: [med("z")], doses: [], journal: { ...emptyJournal(), feelings: [{ id: "f", at: 1, level: 3, symptoms: [] }] } }, at(18));
  assert.equal(session.restore(file), false);
  assert.deepEqual([base.loadJournal(), session.state().saveFailed, session.state().data.medications], [before, true, []]);
  assert.equal(saved.length, 3, "the new one was written and the old one was written back");
});

test("TC-357 own reminders: done once, done today, and a daily one is planned for seven days", async () => {
  const plans: { title: string; at: number }[][] = [];
  const { session, time } = open({}, async (plan) => { plans.push(plan.map((p) => ({ title: p.title, at: p.date.getTime() }))); return true; });
  session.addNote({ at: at(18, 12), text: "Una vez", daily: false });
  session.addNote({ at: at(18, 13), text: "Cada día", daily: true });
  await session.start();
  const hours = (title: string) => plans.at(-1)!.filter((p) => p.title === title).map((p) => p.at);
  assert.deepEqual(hours("Una vez"), [at(18, 12).getTime()]);
  assert.deepEqual(hours("Cada día"), Array.from({ length: 7 }, (_, i) => at(18 + i, 13).getTime()));
  const note = (text: string) => session.state().journal.notes.find((n) => n.text === text)!, done = (text: string) => note(text).doneAt !== undefined;
  for (const text of ["Una vez", "Cada día"]) {
    session.toggleNote(note(text).id);
    assert.ok(done(text), text);
    session.toggleNote(note(text).id);
    assert.ok(!done(text), `${text}: undone`);
    session.toggleNote(note(text).id);
  }
  time.now = at(19, 10);
  session.toggleNote(note("Cada día").id);
  assert.equal(note("Cada día").doneAt, at(19, 10).getTime(), "done yesterday: today it is marked again");
  session.toggleNote(note("Una vez").id);
  assert.ok(!done("Una vez"), "the one that is not daily goes back to not done");
});

test("TC-358 the reminder of an appointment says if it is today or tomorrow", async () => {
  const titles: { title: string; date: Date }[] = [];
  const { session } = open({}, async (plan) => { titles.splice(0, titles.length, ...plan); return true; });
  session.addVisit({ at: at(20, 15), doctor: "Ana", place: "", questions: [] });
  await session.start();
  assert.ok(titles.length >= 2);
  for (const r of titles) assert.equal(r.title, es.reminder.visit(r.date.toDateString() === at(20).toDateString()));
});

// ---- Pillbox and words ----
test("TC-359 the pillbox: from one hour ago until the end of the last day, with the units of each compartment", () => {
  const a = med("a", { doseAmount: 2, stock: 30 }), b = med("b", { stock: 0 }), now = at(18, 9);
  const doses = [dose("5", "a", at(18, 11)), dose("1", "a", at(18, 7, 59)), dose("2", "a", at(18, 8)), dose("3", "a", at(18, 20)), dose("4", "a", at(19, 3)), dose("6", "a", at(19, 5)), dose("7", "a", at(24, 23, 59)), dose("8", "a", at(25)), dose("9", "b", at(18, 9, 30))];
  const { compartments, needs } = weekBox([a, b], doses, now);
  assert.deepEqual(compartments.map((c) => [c.day.getDate(), c.part, c.items.map((i) => `${i.med.id}${i.units}`).join()]), [
    [18, "morning", "a4,b1"], [18, "night", "a2"], [19, "night", "a2"], [19, "morning", "a2"], [24, "night", "a2"],
  ]);
  assert.deepEqual(needs.map((n) => [n.med.id, n.units, n.missing]), [["a", 12, 0], ["b", 1, 1]]);
  assert.equal(weekBox([med("c")], [dose("1", "c", at(18, 10))], now).needs[0].missing, null);
  assert.equal(weekBox([a], [dose("n", "a", at(19, 20)), dose("d", "a", at(19, 3))], now).compartments.length, 2, "the dawn and the night of the same day are two compartments");
});

test("TC-360 the last day of a treatment and the days that are missing, in words", () => {
  assert.equal(untilText(med("a", { durationDays: 3 }), at(18, 7), es), es.plan.until("viernes, 20 de noviembre"));
  assert.equal(momentText(at(19, 0, 5), at(18, 23, 55), es), es.medi.say.tomorrowAt(es.clock(at(19, 0, 5))));
  assert.match(momentText(at(20, 0, 5), at(18, 23, 55), es), /^viernes, 20 de noviembre/);
  assert.match(momentText(at(17, 23), at(18, 1), es), /^martes, 17 de noviembre/);
});

// ---- Files ----
test("TC-361 a backup keeps each optional part of a medicine and refuses a wrong one", () => {
  const full = med("a", { times: ["08:00", "20:00"], weekdays: [1, 3], ongoing: true, meal: "with", photo: "pill:00000000001", look: [80, 1, 2, 70, 3, 4, 1.5, 1], stock: 5, color: 2 }), need = med("b", { asNeeded: { minHours: 6, maxPerDay: 3 } });
  const extra = dose("a-1", "a", at(18, 8), { status: "taken", loggedAt: at(18, 8, 2), extra: true, snoozes: 3 });
  const data = { medications: [full, need], doses: [extra, dose("a-2", "a", at(18, 20))], journal: emptyJournal() };
  const file = buildBackup(data, at(18));
  assert.deepEqual(readBackup(file), data);
  type Raw = { medications: Record<string, unknown>[]; doses: Record<string, unknown>[] } & Record<string, unknown>;
  const change = (edit: (raw: Raw) => void) => { const raw = JSON.parse(file) as Raw; edit(raw); return readBackup(JSON.stringify(raw)); };
  const bad: [string, (raw: Raw) => void][] = [
    ["meal", (r) => { r.medications[0].meal = "never"; }], ["hours", (r) => { r.medications[0].times = "08:00"; }], ["hour that is not text", (r) => { r.medications[0].times = [8]; }], ["days", (r) => { r.medications[0].weekdays = 1; }],
    ["as needed", (r) => { r.medications[1].asNeeded = 6; }], ["as needed, list", (r) => { r.medications[1].asNeeded = []; }], ["photo", (r) => { r.medications[0].photo = 5; }], ["look", (r) => { r.medications[0].look = Array(21).fill(1); }],
    ["medicines", (r) => { r.medications = {} as never; }], ["doses", (r) => { r.doses = {} as never; }], ["a list", (r) => { r.medications[0] = [] as never; }], ["nothing", (r) => { r.doses[0] = null as never; }],
    ["too many snoozes", (r) => { r.doses[0].snoozes = 99; }], ["no date", (r) => { r.doses[0].time = "soon"; }], ["amount", (r) => { r.medications[0].doseAmount = "1"; }],
  ];
  for (const [what, edit] of bad) assert.equal(change(edit), null, what);
  assert.equal(change((r) => { delete r.doses[1].snoozes; })?.doses[1].snoozes, 0);
  for (const flag of [false, "yes", 1]) assert.equal("ongoing" in change((r) => { r.medications[0].ongoing = flag; })!.medications[0], false);
  assert.equal("extra" in change((r) => { r.doses[0].extra = false; })!.doses[0], false);
});

test("TC-362 the emergency card: only the list of medicines is cut, at the exact size of the code", () => {
  const card = { ...EMPTY_CARD, name: "Rosa", contact: "Luis", phone: "999" };
  const rest = cardText(card, [{ name: "" }], es).length + `\n${es.card.meds}: `.length, free = CARD_MAX - rest - 5;
  const exact = cardText(card, [{ name: "m".repeat(free) }], es), cut = cardText(card, [{ name: "m".repeat(free + 1) }], es);
  assert.deepEqual([CARD_MAX, exact.includes("..."), exact.length], [700, false, rest + free]);
  assert.ok(cut.includes(`${"m".repeat(free)}...\n`) && cut.length <= CARD_MAX);
  const crowded = { ...card, conditions: "c".repeat(800) };
  assert.ok(cardText(crowded, [{ name: "Losartán" }], es).includes(`${es.card.meds}: ...\n`), "without room, it says that there are more");
});

test("TC-363 the link of the family: its limits and the exact minute", () => {
  const code = (text: string) => FAMILY_HASH + btoa(text), day = (name: string, rows: unknown[] = [[0, 1439, 3]], minutes = 1e9) => JSON.stringify([1, name, minutes, 100, ["m".repeat(60)], rows]);
  assert.ok(readFamilyLink(code(day("n".repeat(60), Array(24).fill([0, 0, 0])))), "everything at its largest");
  assert.deepEqual(readFamilyLink(code(day("Ana")))?.doses, [{ name: "m".repeat(60), minute: 1439, status: "missed" }]);
  assert.equal(readFamilyLink(code(day("Ana", [[0, 1, 1]], 1e9 + 1))), null);
  const padded = (length: number) => { const base = day("Ana"); return code(base + " ".repeat(((length - FAMILY_HASH.length) / 4) * 3 - base.length)); };
  const room = 6000 - ((6000 - FAMILY_HASH.length) % 4);
  assert.ok(readFamilyLink(padded(room)), "the longest link");
  assert.equal(readFamilyLink(`${FAMILY_HASH}${"A".repeat(6001)}`), null);
  assert.equal(readFamilyLink(code('[1,"\xff",1,null,[],[]]')), null, "bytes that are not text");
  const a = med("a"), now = at(18, 12);
  const seen = familyDay("Ana", [a], [dose("0", "a", at(11, 12), { status: "skipped" }), logDose(dose("1", "a", at(18, 8, 25)), "taken", at(18, 8, 30))], now);
  assert.deepEqual([seen.week, seen.doses.map((d) => d.minute)], [100, [505]], "exactly seven days ago is already another week");
});

test("TC-364 the chart of the page for the doctor has one bar for each day, at its place and with its height", () => {
  const now = at(28, 12), a = med("a", { durationDays: 30 });
  const day = (n: number, states: ("taken" | "skipped")[]) => states.map((s, i) => logDose(dose(`${n}-${i}`, "a", at(n, 8 + i)), s, at(n, 8 + i)));
  const doses = [...day(28, ["taken", "taken"]), ...day(27, ["taken", "skipped"]), ...day(26, ["skipped"]), ...day(1, ["taken"]), logDose(dose("old", "a", new Date(2026, 9, 31, 8)), "skipped", at(1))];
  const reading = (id: string, value: number, time: Date) => ({ id, kind: "weight" as const, at: time.getTime(), value });
  const journal: Journal = { ...emptyJournal(), readings: [reading("1", 72, at(20)), reading("2", 70, at(21)), reading("3", 99, new Date(2026, 9, 31, 12))] };
  const html = reportPage({ medications: [a, med("b")], doses, journal, now, sample: false, lang: "es" });
  const bars = [...html.matchAll(/<rect x="(\d+)" y="([\d.]+)" width="14" height="([\d.]+)" fill="(#\w+)"/g)].map((m) => [...m.slice(1, 4).map(Number), m[4]]);
  assert.equal(bars.length, 28);
  bars.forEach(([x], i) => { assert.equal(x, i * 20 + 2); });
  assert.deepEqual(bars.slice(-4), [[482, 98, 2, "#CFE2DF"], [502, 98, 2, "#00766F"], [522, 50, 50, "#00766F"], [542, 0, 100, "#00766F"]]);
  assert.equal(bars[0][2], 100, "the first day of the four weeks");
  const days = [...html.matchAll(/<text x="(\d+)" y="116"[^>]*>([\d/]+)</g)].map((m) => `${m[1]}:${m[2]}`);
  assert.deepEqual(days, ["2:1/11", "142:8/11", "282:15/11", "422:22/11"]);
  assert.ok(html.includes(es.print.range(2, "70 kg", "72 kg")), "in order, and without the one of 28 days ago");
  assert.ok(html.includes(es.report.period("31 de octubre de 2026", "28 de noviembre de 2026", 28)));
  assert.ok(html.includes(`67 % (${es.progress.medicine(4, 6)})`) && html.includes("<td>-</td>"), "a medicine without doses has no percentage");
  assert.ok(!html.includes(es.print.questions) && !html.includes(`<h2>${es.print.readings}</h2><table></table>`));
});

// ---- Catalogue ----
test("TC-365 the likeness of two pills, against a value calculated apart", () => {
  const photo = lookOf([60, 10, 20, 50, 4, -6, 2, 1]);
  assert.deepEqual(photo, { colors: [[60, 10, 20], [50, 4, -6]], elongation: 2, fullness: 1 });
  assert.deepEqual(look8(photo), [60, 10, 20, 50, 4, -6, 2, 1]);
  near(lookDistance(photo, lookOf([70, 13, 16, 44, 1, 2, 1.5, 0.95])), 5.495974561261618);
  near(lookDistance(photo, lookOf([70, 1, 2, 44, 13, 16, 1.5, 0.95])), 5.495974561261618, "with the halves in the other order");
  assert.deepEqual([...new Set(matchPills(null).map((m) => m.distance))], [0]);
});

test("TC-366 the photos of a medicine go by strength, also when it was written in grams", () => {
  const strengths = (name: string) => [...new Set(pillsOf(name).map((p) => p.strength))];
  assert.equal(strengths("Amoxicilina 0,5 g")[0], "500 mg");
  assert.equal(strengths("Metformina 1 g")[0], "1000 mg");
  const amounts = strengths("Losartán").map((s) => Number.parseFloat(s));
  assert.deepEqual(amounts, [...amounts].sort((x, y) => x - y), "without a strength, from the smallest");
  const [first, ...rest] = strengths("Losartán 100 mg").map((s) => Number.parseFloat(s));
  assert.deepEqual([first, rest], [100, amounts.filter((n) => n !== 100)]);
  assert.ok(PILLS.length > 1000);
});

test("TC-367 names with errors: how many letters can change, and the closest name wins", () => {
  assert.deepEqual([editDistance("abc", "abc", 2), editDistance("abc", "abd", 2), editDistance("abc", "xyz", 2), editDistance("a", "abcd", 2), editDistance("kitten", "sitting", 5), editDistance("", "ab", 3), editDistance("ab", "ba", 3)], [0, 1, 3, 3, 3, 2, 2]);
  const es1 = (text: string) => findIngredients(text).map((i) => i.es);
  assert.deepEqual(es1("ibuprofeno y losartan"), ["ibuprofeno", "losartán"], "in the order of the text");
  assert.deepEqual(es1("losartan e ibuprofeno"), ["losartán", "ibuprofeno"]);
  assert.deepEqual([es1("losartam"), es1("losarkam")], [["losartán"], []], "one wrong letter in a name of eight");
  assert.deepEqual([es1("hidroclorotiasida"), es1("hidroklorotiasida"), es1("hidroklorotiasidu")].map((x) => x.length), [1, 1, 0], "two in a long one");
});

test("TC-368 the text of an outside label is cut before it reaches the screen", () => {
  const SETID = "12345678-1234-1234-1234-123456789abc";
  const label = { title: "t".repeat(200), date: "d".repeat(60), url: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${SETID}`, pictures: [`/api/medicine?label=${SETID}&picture=a.jpg`] };
  const [read] = readLabels({ labels: [label] });
  assert.deepEqual([read.title.length, read.date.length], [160, 40]);
  for (const bad of [{ ...label, date: 5 }, { ...label, url: 5 }, { ...label, pictures: [] }, { ...label, pictures: "a" }]) assert.deepEqual(readLabels({ labels: [bad] }), []);
});
