// Defect injector: every version of a source file with ONE small change.
// "call" removes a whole statement that calls or assigns something. Only that operator finds code whose effect
// nobody checks, such as a reminder that is computed and never sent to the phone.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";


const SWAP = {
  "<": ["<="], "<=": ["<"], ">": [">="], ">=": [">"], "===": ["!=="], "!==": ["==="],
  "&&": ["||"], "||": ["&&"], "+": ["-"], "-": ["+"], "*": ["/"], "/": ["*"],
};
const KIND = { "<": "relational", "<=": "relational", ">": "relational", ">=": "relational", "===": "equality", "!==": "equality",
  "&&": "logical", "||": "logical", "+": "arithmetic", "-": "arithmetic", "*": "arithmetic", "/": "arithmetic" };

/** Every single-change mutant of one file. */
export function mutantsOf(root, file) {
  const text = fs.readFileSync(path.join(root, file), "utf8");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const out = [];
  const add = (node, replacement, kind) => {
    const start = node.getStart(sf);
    out.push({ file, line: sf.getLineAndCharacterOfPosition(start).line + 1, kind, from: node.getText(sf), to: replacement,
      code: text.slice(0, start) + replacement + text.slice(node.getEnd()) });
  };
  const visit = (n) => {
    if (ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isImportDeclaration(n)) return;
    if (ts.isBinaryExpression(n)) {
      const op = n.operatorToken.getText(sf);
      for (const to of SWAP[op] ?? []) add(n.operatorToken, to, KIND[op]);
    }
    if (ts.isNumericLiteral(n)) add(n, String(Number(n.text.replaceAll("_", "")) + 1), "constant");
    if (n.kind === ts.SyntaxKind.TrueKeyword) add(n, "false", "boolean");
    if (n.kind === ts.SyntaxKind.FalseKeyword) add(n, "true", "boolean");
    if (ts.isExpressionStatement(n) && !ts.isStringLiteral(n.expression)) add(n, ";", "call");
    if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.ExclamationToken) add(n, n.operand.getText(sf), "negation");
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}
