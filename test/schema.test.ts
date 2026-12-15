// Database upgrades with a real SQLite engine (reliability: recoverability)
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { MIGRATIONS, SCHEMA_VERSION } from "../src/storage/schema.ts";

test("TC-110 data saved by the first version is kept after every database upgrade", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(MIGRATIONS[1]);
  db.exec("INSERT INTO medications VALUES ('a', 'Losartan', 1, 'tablet', '08:00', 24, 30)");
  db.exec("INSERT INTO doses VALUES ('a-1', 'a', 1000, 'taken')");
  for (let v = 2; v <= SCHEMA_VERSION; v++) db.exec(MIGRATIONS[v]);

  assert.equal(db.prepare("SELECT name FROM medications WHERE id = 'a'").get()!.name, "Losartan");
  const dose = db.prepare("SELECT status, time, snoozes FROM doses WHERE id = 'a-1'").get()!;
  assert.deepEqual({ ...dose }, { status: "taken", time: 1000, snoozes: 0 });
  db.exec("INSERT INTO settings VALUES ('preferences', '{}')");
  assert.equal(db.prepare("SELECT count(*) AS n FROM settings").get()!.n, 1);
  db.close();
});
