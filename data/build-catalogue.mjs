// Data pipeline of the drug catalogue: official sources -> checks -> src/knowledge/catalogue.json
//   extract    RxNorm (RxCUI, ATC class) from the RxNav API of the U.S. National Library of Medicine
//              drug labels from the openFDA API of the U.S. Food and Drug Administration
//   transform  sentences of the interaction sections that name another ingredient of the catalogue, or its class
//   check      data contract; any violation stops the build and the previous catalogue stays in place
//   load       one JSON file shipped inside the app, with the source label of every sentence
// Raw answers are cached in data/raw. Usage: npm run data:build [-- --refresh]
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DIR = import.meta.dirname;
const RAW = path.join(DIR, "raw");
const OUT = path.join(DIR, "..", "src", "knowledge", "catalogue.json");
const REFRESH = process.argv.includes("--refresh");
fs.mkdirSync(RAW, { recursive: true });

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(key, url) {
  const file = path.join(RAW, `${key}.json`);
  if (!REFRESH && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url);
    if (res.ok || res.status === 404) {
      const body = res.ok ? await res.json() : {};
      fs.writeFileSync(file, JSON.stringify(body));
      await pause(260); // both services ask for a moderate rate
      return body;
    }
    if (attempt === 5) throw new Error(`${res.status} ${url}`);
    await pause(1500 * attempt);
  }
}

// ---------------------------------------------------------------- extract
const rows = fs.readFileSync(path.join(DIR, "ingredients.csv"), "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
const slug = (s) => s.replace(/\W+/g, "-");
const SECTIONS = ["drug_interactions", "ask_doctor_or_pharmacist", "ask_doctor", "do_not_use", "warnings"];
const drugs = [];
for (const [en, es] of rows) {
  const id = await get(`rxcui-${slug(en)}`, `https://rxnav.nlm.nih.gov/REST/rxcui.json?name=${encodeURIComponent(en)}&search=2`);
  const rxcui = id.idGroup?.rxnormId?.[0];
  const cls = await get(`atc-${slug(en)}`, `https://rxnav.nlm.nih.gov/REST/rxclass/class/byRxcui.json?rxcui=${rxcui}&relaSource=ATC`);
  const atc = [...new Set((cls.rxclassDrugInfoList?.rxclassDrugInfo ?? [])
    // IN is the ingredient and PIN its salt (losartan potassium); MIN, a combination, belongs to other classes
    .filter((c) => ["IN", "PIN"].includes(c.minConcept.tty)).map((c) => c.rxclassMinConceptItem.classId))].sort();
  const q = encodeURIComponent(`openfda.generic_name:"${en}" AND _exists_:drug_interactions`);
  const found = (await get(`label-${slug(en)}`, `https://api.fda.gov/drug/label.json?search=${q}&limit=25`)).results ?? [];
  // Only labels of the ingredient alone: a combination would mix the interactions of two medicines.
  const alone = (l) => l.openfda?.substance_name?.length === 1 && l.openfda.substance_name[0].toLowerCase().includes(en.split(" ")[0].slice(0, 6));
  let single = found.filter(alone);
  if (single.length === 0) {
    // Medicines sold without prescription have no interaction section; their warnings are written for the patient.
    const otc = encodeURIComponent(`openfda.substance_name.exact:"${en.toUpperCase()}"`);
    single = ((await get(`label-otc-${slug(en)}`, `https://api.fda.gov/drug/label.json?search=${otc}&limit=25`)).results ?? []).filter(alone);
  }
  const oral = single.filter((l) => l.openfda.route?.includes("ORAL"));
  if (oral.length > 0) single = oral;
  drugs.push({ en, es, rxcui, atc, labels: single.sort((a, b) => b.effective_time.localeCompare(a.effective_time)).slice(0, 6) });
  process.stdout.write(".");
}

// ---------------------------------------------------------------- transform
/** Names the labels use for a whole class, by ATC prefix. */
const CLASSES = [
  ["M01A", /\b(NSAIDs?|non-?steroidal anti-?inflammatory)\b/i], ["C09A", /\b(ACE[- ]inhibitors?|angiotensin[- ]converting[- ]enzyme inhibitors?)\b/i],
  ["C09C", /\b(angiotensin (II )?receptor (blockers?|antagonists?)|ARBs)\b/i], ["C03", /\bdiuretics?\b/i], ["C03D", /\bpotassium[- ]sparing\b/i],
  ["B01AA", /\b(anticoagulants?|coumarins?|blood thinn)/i], ["B01AF", /\b(anticoagulants?|blood thinn)/i], ["B01AC", /\b(antiplatelet|platelet aggregation inhibitors?)/i], ["N06AB", /\b(SSRIs?|selective serotonin reuptake inhibitors?)\b/i],
  ["N05BA", /\bbenzodiazepines?\b/i], ["N02A", /\bopioids?\b/i], ["H02AB", /\bcorticosteroids?\b/i], ["C10AA", /\b(statins?|HMG[- ]CoA reductase inhibitors?)\b/i],
  ["A02BC", /\b(proton[- ]pump inhibitors?|PPIs?)\b/i], ["C07A", /\b(beta[- ]?(adrenergic )?block(ers?|ing agents?))\b/i], ["J01FA", /\bmacrolides?\b/i],
  ["J01MA", /\b(fluoro)?quinolones?\b/i], ["A10B", /\b(oral hypoglycemics?|antidiabetic|oral antidiabetic)/i], ["N06AA", /\btricyclic antidepressants?\b/i],
];
/** The sentence says there is NO interaction, or lists a study without effect. */
const NEGATED = /\b(no (clinically |significant|relevant|effect|interaction|dose adjustment|pharmacokinetic|important|evidence)|not (significantly |clinically |appear|affect|alter|change|influence|have (an|any)|been (observed|reported)|require)|did not|does not|do not (alter|affect)|without (affecting|significant)|unlikely|neither|unaffected|unchanged)\b/i;
/** The sentence states a consequence or an instruction. */
const SIGNAL = /\b(increas|decreas|reduc|risk|avoid|monitor|toxic|bleed|contraindicat|caution|elevat|potentiat|enhanc|diminish|prolong|hypotens|hypoglyc|hyperkal|serotonin|sedation|respiratory|concentration|exposure|adjust|not recommended|ask a doctor|separate|inhibit|induc)/i;

const tidy = (s) => s.replace(/\s+/g, " ").replace(/\[\s*see[^\]]*\]|\(\s*see[^)]*\)|\(\s*\d+(\.\d+)*\s*(,\s*\d+(\.\d+)*\s*)*\)/gi, "").replace(/\s+([.,;])/g, "$1").trim();
const sentencesOf = (label) => SECTIONS.flatMap((section) => (label[section] ?? []).flatMap((text) => tidy(text).split(/(?<=[a-z)\]][.;])\s+(?=[A-Z•])/)
  .map((sentence) => ({ section, sentence: sentence.trim() }))));
const nameOf = (d) => new RegExp(`\\b${d.en === "valproate" ? "valpro(ate|ic acid)" : d.en}\\b`, "i");
const clip = (s, at) => {
  if (s.length <= 240) return s;
  const from = Math.max(0, Math.min(at - 90, s.length - 236));
  return `${from > 0 ? "…" : ""}${s.slice(from, from + 236).replace(/^\S*\s/, from > 0 ? "" : "$&").replace(/\s\S*$/, "")}…`;
};

const interactions = [];
let mentions = 0, negated = 0;
for (const a of drugs) {
  for (const b of drugs) {
    if (a === b) continue;
    const own = nameOf(b);
    const inClass = (d, prefix) => d.atc.some((c) => c.startsWith(prefix));
    const groups = CLASSES.filter(([prefix]) => inClass(b, prefix));
    let best = null;
    for (const label of a.labels) {
      for (const { section, sentence } of sentencesOf(label)) {
        const direct = own.exec(sentence);
        // When A is of the same class, the sentence usually speaks about A itself, unless it says "other NSAIDs".
        const viaClass = direct ? null : groups.filter(([prefix]) => !inClass(a, prefix) || /\bother\b/i.test(sentence))
          .map(([, re]) => re.exec(sentence)).find(Boolean);
        const hit = direct ?? viaClass;
        if (!hit) continue;
        mentions++;
        if (NEGATED.test(sentence)) { negated++; continue; }
        if (!SIGNAL.test(sentence)) continue;
        // A direct mention is better evidence than a class; then the interaction section; then the shortest sentence.
        const rank = (direct ? 0 : 1000) + (section === "drug_interactions" ? 0 : 300) + Math.min(sentence.length, 299);
        if (!best || rank < best.rank) best = { rank, match: direct ? "name" : "class", text: clip(sentence, hit.index), label: label.set_id, date: label.effective_time };
      }
    }
    if (best) interactions.push({ of: a.rxcui, with: b.rxcui, match: best.match, text: best.text, label: best.label, date: best.date });
  }
}

const catalogue = {
  meta: {
    version: new Date().toISOString().slice(0, 10),
    sources: [
      { name: "RxNorm (RxNav API), U.S. National Library of Medicine", url: "https://lhncbc.nlm.nih.gov/RxNav/", use: "RxCUI, ATC" },
      { name: "openFDA drug labels, U.S. Food and Drug Administration", url: "https://open.fda.gov/apis/drug/label/", use: "interaction sentences" },
    ],
    stats: { ingredients: drugs.length, withLabel: drugs.filter((d) => d.labels.length).length, labelsRead: drugs.reduce((n, d) => n + d.labels.length, 0), mentions, negated, interactions: interactions.length },
  },
  ingredients: drugs.map(({ en, es, rxcui, atc, labels }) => ({ rxcui, en, es, atc, label: labels.length > 0 })),
  interactions,
};

// ---------------------------------------------------------------- check (data contract)
const errors = [];
const expect = (ok, message) => { if (!ok) errors.push(message); };
const ids = new Set(catalogue.ingredients.map((d) => d.rxcui));
expect(ids.size === rows.length, "every ingredient has its own RxCUI");
for (const d of catalogue.ingredients) {
  expect(/^\d+$/.test(d.rxcui ?? ""), `${d.en}: RxCUI is missing`);
  expect(d.atc.length > 0, `${d.en}: ATC class is missing`);
  expect(d.es.length > 2, `${d.en}: Spanish name is missing`);
}
expect(catalogue.meta.stats.withLabel / rows.length >= 0.9, "at least 90 % of the ingredients have a label");
for (const i of interactions) {
  expect(ids.has(i.of) && ids.has(i.with) && i.of !== i.with, `bad pair ${i.of}-${i.with}`);
  expect(i.text.length >= 15 && i.text.length <= 242, `bad text length ${i.text.length} in ${i.of}-${i.with}`);
  expect(/^[0-9a-f-]{36}$/.test(i.label) && /^\d{8}$/.test(i.date), `no provenance in ${i.of}-${i.with}`);
}
console.log("\n", catalogue.meta.stats);
console.log("without label:", drugs.filter((d) => !d.labels.length).map((d) => d.en).join(", ") || "none");
if (errors.length) { console.error(`DATA CONTRACT FAILED (${errors.length}):\n  ${errors.slice(0, 20).join("\n  ")}`); process.exit(1); }
catalogue.meta.sha256 = crypto.createHash("sha256").update(JSON.stringify([catalogue.ingredients, catalogue.interactions])).digest("hex");
fs.writeFileSync(OUT, JSON.stringify(catalogue, null, 1) + "\n");
console.log(`saved src/knowledge/catalogue.json (${Math.round(fs.statSync(OUT).size / 1024)} KB)`);
