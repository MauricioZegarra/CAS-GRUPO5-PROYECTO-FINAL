// MediFácil - Static product metrics (ISO/IEC 25023 internal measures, course chapter 4)
// Measures per file: LOC = NCLOC + CLOC (+ blank), comment density CLOC / LOC,
// and per function: cyclomatic complexity (McCabe) and nesting depth (ND).
// Usage: node scripts/metrics.mjs [output.json]
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = path.resolve(import.meta.dirname, "..");
const TARGETS = ["App.tsx", "src"];
const out = process.argv[2] ?? path.join(ROOT, "quality", "metrics.json");

function listFiles(p) {
  const full = path.join(ROOT, p);
  if (fs.statSync(full).isFile()) return [p];
  return fs.readdirSync(full).flatMap((f) => listFiles(`${p}/${f}`));
}

/** Counts physical lines: blank, comment-only (CLOC) and code (NCLOC). */
function countLines(text) {
  let blank = 0, cloc = 0, ncloc = 0, inBlock = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (inBlock) { cloc++; if (line.includes("*/")) inBlock = false; continue; }
    if (line === "") { blank++; continue; }
    if (line.startsWith("//")) { cloc++; continue; }
    if (line.startsWith("/*")) { cloc++; if (!line.includes("*/")) inBlock = true; continue; }
    ncloc++;
  }
  return { loc: blank + cloc + ncloc, blank, cloc, ncloc };
}

const DECISIONS = new Set([
  ts.SyntaxKind.IfStatement, ts.SyntaxKind.ConditionalExpression, ts.SyntaxKind.ForStatement,
  ts.SyntaxKind.ForInStatement, ts.SyntaxKind.ForOfStatement, ts.SyntaxKind.WhileStatement,
  ts.SyntaxKind.DoStatement, ts.SyntaxKind.CaseClause, ts.SyntaxKind.CatchClause,
]);
const LOGICAL = new Set([
  ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken,
]);
const NESTING = new Set([
  ts.SyntaxKind.IfStatement, ts.SyntaxKind.ForStatement, ts.SyntaxKind.ForInStatement, ts.SyntaxKind.ForOfStatement,
  ts.SyntaxKind.WhileStatement, ts.SyntaxKind.DoStatement, ts.SyntaxKind.SwitchStatement, ts.SyntaxKind.TryStatement,
]);
const isFunction = (n) => ts.isFunctionDeclaration(n) || ts.isArrowFunction(n) || ts.isFunctionExpression(n) || ts.isMethodDeclaration(n);

function functionName(node, sf) {
  if (node.name) return node.name.getText(sf);
  const p = node.parent;
  if (p && ts.isVariableDeclaration(p)) return p.name.getText(sf);
  if (p && ts.isPropertyAssignment(p)) return p.name.getText(sf);
  return `<anonymous:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1}>`;
}

/** McCabe complexity and maximum nesting depth of one function body (inner functions are measured apart). */
function measureFunction(fn) {
  let cc = 1, maxDepth = 0;
  const walk = (n, depth) => {
    if (n !== fn && isFunction(n)) return;
    if (DECISIONS.has(n.kind)) cc++;
    if (ts.isBinaryExpression(n) && LOGICAL.has(n.operatorToken.kind)) cc++;
    let d = depth;
    // "else if" continues the same level, it does not add depth
    if (NESTING.has(n.kind) && !(ts.isIfStatement(n) && n.parent && ts.isIfStatement(n.parent) && n.parent.elseStatement === n)) {
      d = depth + 1;
      maxDepth = Math.max(maxDepth, d);
    }
    ts.forEachChild(n, (c) => walk(c, d));
  };
  walk(fn, 0);
  return { cc, nd: maxDepth };
}

const files = TARGETS.flatMap(listFiles).filter((f) => /\.(ts|tsx)$/.test(f)).sort();
const report = { generatedAt: new Date().toISOString(), files: [], functions: [], totals: {} };

for (const file of files) {
  const text = fs.readFileSync(path.join(ROOT, file), "utf8");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const lines = countLines(text);
  const layer = file.startsWith("src/domain") ? "domain" : file.startsWith("src/ui") || file === "App.tsx" ? "ui" : file.startsWith("src/storage") ? "storage" : "support";
  const fns = [];
  const visit = (n) => {
    if (isFunction(n) && n.body) {
      const m = measureFunction(n);
      fns.push({ file, layer, name: functionName(n, sf), line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, ...m });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  report.files.push({ file, layer, ...lines, commentDensity: +(lines.cloc / lines.loc).toFixed(3), functions: fns.length });
  report.functions.push(...fns);
}

const sum = (k) => report.files.reduce((a, f) => a + f[k], 0);
const ccs = report.functions.map((f) => f.cc);
report.totals = {
  files: report.files.length,
  loc: sum("loc"), ncloc: sum("ncloc"), cloc: sum("cloc"), blank: sum("blank"),
  commentDensity: +(sum("cloc") / sum("loc")).toFixed(3),
  functions: report.functions.length,
  avgCC: +(ccs.reduce((a, b) => a + b, 0) / ccs.length).toFixed(2),
  maxCC: Math.max(...ccs),
  maxND: Math.max(...report.functions.map((f) => f.nd)),
  functionsOverCC10: report.functions.filter((f) => f.cc > 10).length,
  functionsOverND5: report.functions.filter((f) => f.nd > 5).length,
};

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(report, null, 2));

console.log("file                               LOC  NCLOC  CLOC  dens  fns");
for (const f of report.files) {
  console.log(`${f.file.padEnd(34)} ${String(f.loc).padStart(4)} ${String(f.ncloc).padStart(6)} ${String(f.cloc).padStart(5)} ${f.commentDensity.toFixed(2).padStart(5)} ${String(f.functions).padStart(4)}`);
}
const t = report.totals;
console.log(`TOTAL ${t.files} files | LOC ${t.loc} | NCLOC ${t.ncloc} | CLOC ${t.cloc} | density ${t.commentDensity}`);
console.log(`functions ${t.functions} | avg CC ${t.avgCC} | max CC ${t.maxCC} | max ND ${t.maxND} | CC>10: ${t.functionsOverCC10} | ND>5: ${t.functionsOverND5}`);
console.log(`saved ${path.relative(ROOT, out)}`);
