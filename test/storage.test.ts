// One contract, two storages: the SQL of the phone runs here on a real SQLite engine, and the browser storage on a fake localStorage.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import type { Medication } from "../src/domain/medication.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { browserStorage, createLocalRepository, DATA_KEY, PREFERENCES_KEY } from "../src/storage/localStore.ts";
import { MIGRATIONS, SCHEMA_VERSION } from "../src/storage/schema.ts";
import type { SqliteDb } from "../src/storage/sqlite.ts";
import { createSqliteRepository, migrate } from "../src/storage/sqlite.ts";
import type { Repository } from "../src/storage/types.ts";

/** The methods of expo-sqlite used by the app, on the SQLite engine of Node.js. */
export function openDb(db = new DatabaseSync(":memory:")): SqliteDb {
  return {
    execSync: (sql) => db.exec(sql),
    runSync: (sql, ...p) => db.prepare(sql).run(...p),
    getAllSync: <T>(sql: string, ...p: (string | number | null)[]) => db.prepare(sql).all(...p) as T[],
    getFirstSync: <T>(sql: string, ...p: (string | number | null)[]) => (db.prepare(sql).get(...p) ?? null) as T | null,
    withTransactionSync(task) {
      db.exec("BEGIN");
      try { task(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; }
    },
  };
}
const fakeStore = () => {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); } };
};

const med = (id: string, part: Partial<Medication> = {}): Medication =>
  ({ id, name: `Medicine ${id}`, doseAmount: 1.5, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 12, durationDays: 7, ...part });
const dose = (id: string, medicationId: string, part: Partial<Dose> = {}): Dose =>
  ({ id, medicationId, time: new Date(2026, 10, 16, 8), status: "pending", snoozes: 0, ...part });
const byId = <T extends { id: string }>(list: T[]) => [...list].sort((a, b) => a.id.localeCompare(b.id));

const STORAGES: [string, () => Repository][] = [
  ["SQLite", () => createSqliteRepository(openDb())],
  ["browser", () => createLocalRepository(fakeStore())],
];

for (const [name, create] of STORAGES) {
  const n = name === "SQLite" ? 0 : 1;
  const id = (first: number) => `TC-${first + n * 6}`;

  test(`${id(139)} ${name}: a medicine and its doses are read back identical`, () => {
    const repo = create();
    assert.deepEqual(repo.load(), { medications: [], doses: [] });
    const a = med("a", { stock: 12, color: 2 }), b = med("b");
    const d1 = dose("a-1", "a", { status: "taken", loggedAt: new Date(2026, 10, 16, 8, 3), snoozes: 2 }), d2 = dose("a-2", "a"), d3 = dose("b-1", "b");
    repo.addMedication(a, [d1, d2]);
    repo.addMedication(b, [d3]);
    const data = repo.load();
    assert.deepEqual(byId(data.medications), [a, b]);
    assert.deepEqual(byId(data.doses), [d1, d2, d3]);
  });

  test(`${id(140)} ${name}: logging and undoing a dose is saved, together with the stock`, () => {
    const repo = create();
    repo.addMedication(med("a", { stock: 12 }), [dose("a-1", "a"), dose("a-2", "a")]);
    const logged = dose("a-1", "a", { status: "taken", loggedAt: new Date(2026, 10, 16, 8, 3), time: new Date(2026, 10, 16, 8, 10), snoozes: 1 });
    repo.updateDose(logged, med("a", { stock: 10.5 }));
    assert.deepEqual(byId(repo.load().doses), [logged, dose("a-2", "a")]);
    assert.equal(repo.load().medications[0].stock, 10.5);
    repo.updateDose(dose("a-1", "a"));
    assert.deepEqual(byId(repo.load().doses)[0], dose("a-1", "a"));
    assert.equal(repo.load().medications[0].stock, 10.5);
  });

  test(`${id(141)} ${name}: an edited medicine is saved, and its doses only when they are given`, () => {
    const repo = create();
    repo.addMedication(med("a", { stock: 3 }), [dose("a-1", "a")]);
    repo.addMedication(med("b"), [dose("b-1", "b")]);
    const edited = med("a", { name: "Other", doseAmount: 2, doseUnit: "ml", firstDoseTime: "09:30", everyHours: 8, durationDays: 10, color: 5 });
    repo.updateMedication(edited);
    assert.deepEqual(byId(repo.load().medications), [edited, med("b")]);
    assert.deepEqual(byId(repo.load().doses).map((d) => d.id), ["a-1", "b-1"]);
    repo.updateMedication(edited, [dose("a-9", "a")]);
    assert.deepEqual(byId(repo.load().doses).map((d) => d.id), ["a-9", "b-1"]);
  });

  test(`${id(142)} ${name}: removing a medicine removes its doses and nothing else`, () => {
    const repo = create();
    repo.addMedication(med("a"), [dose("a-1", "a")]);
    repo.addMedication(med("b"), [dose("b-1", "b")]);
    repo.removeMedication("a");
    assert.deepEqual(repo.load(), { medications: [med("b")], doses: [dose("b-1", "b")] });
  });

  test(`${id(143)} ${name}: a backup replaces everything`, () => {
    const repo = create();
    repo.addMedication(med("a"), [dose("a-1", "a")]);
    repo.replaceAll({ medications: [med("c")], doses: [dose("c-1", "c")] });
    assert.deepEqual(repo.load(), { medications: [med("c")], doses: [dose("c-1", "c")] });
    repo.replaceAll({ medications: [], doses: [] });
    assert.deepEqual(repo.load(), { medications: [], doses: [] });
  });

  test(`${id(144)} ${name}: preferences are saved and replaced`, () => {
    const repo = create();
    assert.equal(repo.loadPreferences(), null);
    repo.savePreferences('{"lang":"es"}');
    repo.savePreferences('{"lang":"en"}');
    assert.equal(repo.loadPreferences(), '{"lang":"en"}');
  });
}

// ---- Only the phone ----
test("TC-151 a write that fails in the middle changes nothing (atomic)", () => {
  const repo = createSqliteRepository(openDb());
  repo.addMedication(med("a"), [dose("a-1", "a")]);
  assert.throws(() => repo.addMedication(med("b"), [dose("b-1", "b"), dose("a-1", "b")])); // repeated dose id
  assert.throws(() => repo.replaceAll({ medications: [med("c"), med("c")], doses: [] }));
  assert.deepEqual(repo.load(), { medications: [med("a")], doses: [dose("a-1", "a")] });
});

test("TC-152 a database of v1.1.0 is upgraded without losing doses, only once", () => {
  const raw = new DatabaseSync(":memory:");
  for (const v of [1, 2, 3]) raw.exec(MIGRATIONS[v]);
  raw.exec("PRAGMA user_version = 3");
  raw.exec("INSERT INTO medications VALUES ('a', 'Losartan', 1, 'tablet', '08:00', 24, 30)");
  raw.exec("INSERT INTO doses VALUES ('a-1', 'a', 1000, 'taken', 1), ('x-1', 'gone', 1000, 'taken', 0)");
  const db = openDb(raw);
  const { medications, doses } = createSqliteRepository(db).load();
  assert.deepEqual(medications, [{ id: "a", name: "Losartan", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 24, durationDays: 30 }]);
  assert.deepEqual(doses, [{ id: "a-1", medicationId: "a", time: new Date(1000), status: "taken", snoozes: 1 }], "a dose without medicine is cleaned");
  assert.equal(db.getFirstSync<{ user_version: number }>("PRAGMA user_version")!.user_version, SCHEMA_VERSION);
  migrate(db); // a second start does not repeat the upgrade
  assert.equal(SCHEMA_VERSION, 6);
});

test("TC-153 medicines are read by name and doses by time", () => {
  const repo = createSqliteRepository(openDb());
  repo.addMedication(med("a", { name: "Zinc" }), [dose("a-2", "a", { time: new Date(2000) }), dose("a-1", "a", { time: new Date(1000) })]);
  repo.addMedication(med("b", { name: "Aspirin" }), []);
  assert.deepEqual(repo.load().medications.map((m) => m.name), ["Aspirin", "Zinc"]);
  assert.deepEqual(repo.load().doses.map((d) => d.id), ["a-1", "a-2"]);
});

// ---- Only the browser ----
test("TC-154 a full or missing browser storage raises an error: a dose is never lost in silence (DEF-16)", () => {
  const full = createLocalRepository({ getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } });
  assert.throws(() => full.addMedication(med("a"), []), /Quota/);
  assert.throws(() => createLocalRepository(undefined).addMedication(med("a"), []), /not available/);
});

test("TC-155 damaged data or a blocked storage does not stop the app from opening", () => {
  const damaged = fakeStore();
  damaged.setItem(DATA_KEY, "{broken");
  assert.deepEqual(createLocalRepository(damaged).load(), { medications: [], doses: [] });
  const blocked = { getItem: () => { throw new Error("SecurityError"); }, setItem: () => { throw new Error("SecurityError"); } };
  const repo = createLocalRepository(blocked);
  assert.equal(repo.loadPreferences(), null);
  repo.savePreferences("{}"); // losing only the appearance is tolerated
  assert.equal(createLocalRepository(undefined).loadPreferences(), null);
  createLocalRepository(undefined).savePreferences("{}");
});

test("TC-156 data saved by v1.1.0 in the browser is still read", () => {
  const store = fakeStore();
  const old = { medications: [med("a")], doses: [{ id: "a-1", medicationId: "a", time: 1000, status: "taken", snoozes: 0 }] };
  store.setItem("medifacil-data-v1", JSON.stringify(old));
  assert.deepEqual(createLocalRepository(store).load().doses, [{ id: "a-1", medicationId: "a", time: new Date(1000), status: "taken", snoozes: 0 }]);
  assert.deepEqual([DATA_KEY, PREFERENCES_KEY], ["medifacil-data-v1", "medifacil-preferences-v1"]);
});

test("TC-157 the browser storage is used only when the browser allows it", () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  try {
    const store = fakeStore();
    Object.defineProperty(globalThis, "localStorage", { configurable: true, get: () => store });
    assert.equal(browserStorage(), store);
    Object.defineProperty(globalThis, "localStorage", { configurable: true, get: () => { throw new Error("SecurityError"); } });
    assert.equal(browserStorage(), undefined);
  } finally {
    if (before) Object.defineProperty(globalThis, "localStorage", before); else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});
