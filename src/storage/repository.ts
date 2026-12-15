// Phone storage: SQLite database saved only on the device (RNF-04)
import * as SQLite from "expo-sqlite";
import { createSqliteRepository } from "./sqlite.ts";

export const repository = createSqliteRepository(SQLite.openDatabaseSync("medifacil.db"));
