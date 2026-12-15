// The launcher of Windows: what can be checked without Windows. The rest runs in .github/workflows/lanzador.yml.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (name: string) => fs.readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

test("TC-377 the menu of Windows calls only commands that exist, and both files keep the form that Windows needs (DEF-54)", () => {
  const bat = read("MediFacil.bat"), menu = read("scripts/menu.ps1");
  for (const [name, text] of [["MediFacil.bat", bat], ["menu.ps1", menu]]) assert.equal(text.replaceAll("\r\n", "").includes("\n"), false, `${name} needs CRLF in every line`);
  assert.equal(menu.codePointAt(0), 0xfeff, "without this mark, PowerShell 5.1 breaks the accents");
  assert.match(bat, /^[\x00-\x7f]*$/, "the console can still be in another code page when it reads this file");
  assert.doesNotMatch(bat + menu, /Expand-Archive/, "its limit of long paths was the defect");
  assert.match(bat, /set "PSModulePath="\r\npowershell /, "opened from PowerShell 7, PowerShell 5.1 would not find its own modules");
  const { scripts } = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
  const options = menu.slice(menu.indexOf("$Opciones = @("), menu.indexOf("$EnTodo"));
  const called = [...menu.matchAll(/npm (?:run (?:-s )?)([\w:-]+)/g)].map((m) => m[1]);
  assert.ok(called.length > 8);
  assert.deepEqual(called.filter((name) => !(name in scripts)), []);
  const ids = [...options.matchAll(/Id = "([\w-]+)"/g)].map((m) => m[1]), numbers = [...options.matchAll(/N = (\d+);/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(numbers).size, ids.length);
  const all = [...(/\$EnTodo = (.+)/.exec(menu)?.[1] ?? "").matchAll(/"([\w-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(all.filter((id) => !ids.includes(id)), [], "the option that runs everything names options that exist");
  const e2e = fs.readdirSync(new URL("../e2e", import.meta.url)).filter((f) => f.endsWith(".ts")).map((f) => read(`e2e/${f}`)).join("\n");
  for (const [, list] of options.matchAll(/\$E2E ["']([\d|]+)["']/g)) for (const id of list.split("|")) assert.match(e2e, new RegExp(`"E2E-${id}[ "]`), `E2E-${id}`);
});
