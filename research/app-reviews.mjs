// What bothers the people who already use a medication reminder? Reads the public reviews of five known apps in the App Store
// of four countries and counts the subjects of those with 1 to 3 stars. The rules below were written after reading a first page
// of reviews; they were corrected with a sample and their precision was measured on another one. Only counts are saved: no text and no author.
// Usage: npm run research:reviews            writes research/out/reviews.json
import fs from "node:fs";
import path from "node:path";

const APPS = { 573916946: "Medisafe", 662170995: "MyTherapy", 816347839: "Pill Reminder All in One", 863327251: "Pill Reminder Medication Alarm", 1502063556: "Max" };
const COUNTRIES = ["us", "es", "mx", "pe"];
const CACHE = path.join(import.meta.dirname, "cache", "reviews.json"), OUT = path.join(import.meta.dirname, "out", "reviews.json");

/** A review can have several subjects. Spanish and English. */
const SUBJECTS = {
  "El aviso no llega o no suena": /(?:\b(?:not|never|stopp?ed|stop|quit|fail\w*|no longer|without|don['’]?t|didn['’]?t|doesn['’]?t|isn['’]?t|aren['’]?t|won['’]?t|can['’]?t)\b) (?:\w+ ){0,3}?(?:remind(?:ing|ed)? me|get(?:ting)? (?:\w+ ){0,2}(?:remind\w*|notif\w*|alerts?)|give\w* (?:\w+ )?(?:notif\w*|remind\w*|alerts?)|receiv\w* (?:\w+ ){0,2}(?:remind\w*|notif\w*|alerts?)|notify(?:ing)?|alert(?:ing)? me|send\w* (?:\w+ )?(?:notif\w*|remind\w*|alerts?)|rings?|ringing|sounds?|go(?:ing)? off)\b|\b(?:remind\w*|notif\w*|alarms?|alerts?|sounds?)\b (?:\w+ ){0,3}?(?:(?:not|never|don['’]?t|didn['’]?t|doesn['’]?t|won['’]?t|stopp?(?:ed)?|fail\w*|aren['’]?t|isn['’]?t|inconsistent|unreliable|delayed|late)\b)(?! (?:until|unless i|stop))|\bno (?:sound|notifications|reminders|alarm|alerts)\b|\b(?:no|nunca|ni|dej[oóa]\w* de|tampoco) (?:me |te |las? |los? |siempre |\w+ ){0,2}(?:suenan?|sonar\w*|avisan?|avisar\w*|notifican?|alertan?|recuerdan?|lleg\w+ (?:\w+ ){0,2}(?:notific\w*|avisos?|alert\w*))\b|\b(?:alarmas?|notificaciones|alertas?|avisos|recordatorios) (?:ya |que |\w+ )?(?:no|dejan|fallan)\b|\bfallan? (?:\w+ ){0,2}(?:alarmas?|notificaciones|alertas?|avisos|recordatorios)\b|\bno (?:funcionan?|sirven?) (?:\w+ ){0,2}(?:alarmas?|notificaciones|alertas?|avisos|recordatorios)\b/i,
  "Publicidad o cobro por lo básico": /\b(?:ads?|advert\w*|subscri\w*|paywall|premium|pay|paid|paying|\$\d|price|money|expensive|free version|upgrade)\b|\b(?:anuncios?|publicidad|suscri\w*|pagar|pago|cobr\w*|caro|gratis|gratuit\w*|dinero)\b/i,
  "Pantallas difíciles o recargadas": /\b(?:(?:too|overly|very|so|unnecessarily) (?:confusing|complicated|complex)|confusing to|clutter\w*|not (?:very )?(?:user[- ]?friendly|intuitive|easy to)|unintuitive|too many (?:steps|clicks|taps|screens)|(?:hard|difficult) to (?:use|figure|find|navigate|read|set|understand)|cumbersome|clunky|user[- ]?unfriendly|neither quick)\b|\b(?:(?:muy|poco|demasiado|m[aá]s) (?:complicad\w*|confus\w*|dif[ií]cil\w*|enredad\w*|intuitiv\w*)|complicad[ao] (?:de|para)|no es (?:nada )?(?:intuitiv\w*|sencill\w*|f[aá]cil))\b/i,
  "Horarios que no se adaptan": /\b(?:as[- ]needed|prn|every other day|alternat\w+ (?:days?|doses?)|taper\w*|every \d+ (?:hours|days|weeks)|different (?:dose|dosage)s?|custom\w* (?:schedule|time)s?|time ?zones?|time[- ]zone|once a (?:week|month))\b|\b(?:cada \d+ (?:horas|d[ií]as)|d[ií]as alternos|zona horaria|un d[ií]a s[ií])\b/i,
  "Datos perdidos o cuenta obligada": /\b(?:lost (?:all|my|everything|years)|delet\w+ (?:all (?:of )?)?my (?:data|meds|medications|history|info\w*)|(?:wip|eras)\w+ (?:out )?(?:all|my|everything)|(?:meds|medications|data|history|information|everything) (?:\w+ )?(?:disappear\w*|(?:is|was|were|are) gone|(?:got|was|were) (?:wiped|erased|deleted|lost))|(?:creat|mak|requir|need|force|want)\w* (?:\w+ ){0,3}(?:an )?(?:account|sign ?up|log ?in|registration)|data harvest\w*|sell\w* (?:my|your|our) (?:data|info\w*)|privacy)\b|\b(?:(?:perd[ií]\w*|borr[oó]\w*|desapareci\w*) (?:\w+ ){0,2}(?:todo|todos|datos|informaci[oó]n|medicamentos|medicinas|historial)|crear (?:una )?cuenta|obliga\w* a registr\w*|privacidad)\b/i,
  "Se cierra o falla": /\b(?:crash\w*|freez\w*|frozen|glitch\w*|bug\w*|won['’]?t (?:open|load)|not (?:open|load)\w*|broken|doesn['’]?t work)\b|\b(?:se cierra|se traba|falla\w*|error\w*|no (?:abre|carga|funciona|sirve))\b/i,
};

/**
 * First reading of the second sample, assisted by AI: the positions that really are about the subject. A person of the team still has to
 * repeat it without seeing this list (docs/equipo/paquetes-de-trabajo.md); --agreement=file.csv compares both with Cohen's kappa.
 */
const all20 = (...wrong) => Array.from({ length: 20 }, (_, i) => i + 1).filter((i) => !wrong.includes(i));
const FIRST_READING = {
  "El aviso no llega o no suena": all20(1, 2, 6, 9, 10, 12), "Publicidad o cobro por lo básico": all20(1, 3, 11, 15, 16), "Se cierra o falla": all20(19),
  "Pantallas difíciles o recargadas": all20(6, 9), "Horarios que no se adaptan": all20(12, 17), "Datos perdidos o cuenta obligada": [1, 2, 3, 4, 6, 7, 10, 11, 15, 16, 17],
};

async function download() {
  const all = [];
  for (const app of Object.keys(APPS)) for (const country of COUNTRIES) for (let page = 1; page <= 10; page++) {
    const r = await fetch(`https://itunes.apple.com/${country}/rss/customerreviews/page=${page}/id=${app}/sortby=mostrecent/json`);
    const list = [(await r.json().catch(() => ({}))).feed?.entry ?? []].flat();
    for (const e of list) if (e["im:rating"]) all.push({ app, country, date: e.updated.label.slice(0, 10), stars: Number(e["im:rating"].label), text: `${e.title.label}. ${e.content.label}` });
    if (list.length < 50) break;
    await new Promise((ok) => { setTimeout(ok, 250); });
  }
  fs.mkdirSync(path.dirname(CACHE), { recursive: true });
  fs.writeFileSync(CACHE, JSON.stringify(all));
  return all;
}
const all = fs.existsSync(CACHE) && !process.argv.includes("--again") ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : await download();

/** Wilson 95 % interval. */
function share(k, n) {
  const z = 1.96, p = k / n, d = 1 + z ** 2 / n, c = (p + z ** 2 / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + z ** 2 / (4 * n ** 2))) / d;
  return { reviews: k, percent: +(100 * p).toFixed(1), low: +(100 * (c - h)).toFixed(1), high: +(100 * (c + h)).toFixed(1) };
}
const low = all.filter((r) => r.stars <= 3);
const subjects = Object.entries(SUBJECTS).map(([subject, re]) => ({ subject, ...share(low.filter((r) => re.test(r.text)).length, low.length) })).sort((a, b) => b.reviews - a.reviews);

/** --sample=1 takes other reviews than --sample=0: the rules were corrected with the first sample and measured with the second. */
const SAMPLE = process.argv.find((a) => a.startsWith("--sample")), OFFSET = Number(SAMPLE?.split("=")[1] ?? 0);
/** Twenty reviews of each subject, at regular steps. */
const sampled = () => Object.entries(SUBJECTS).map(([subject, re]) => {
  const found = low.filter((r) => re.test(r.text)), step = Math.max(1, Math.floor(found.length / 20));
  return { subject, list: found.filter((_, i) => i % step === OFFSET % step).slice(0, 20) };
});
if (SAMPLE) {
  const lines = ["tema;numero;resena;es_del_tema (1 o 0)"];
  for (const { subject, list } of sampled()) list.forEach((r, i) => lines.push(`${subject};${i + 1};"${r.text.replace(/\s+/g, " ").replaceAll('"', "'")}";`));
  const file = path.join(import.meta.dirname, "cache", `lectura-${OFFSET}.csv`);
  fs.writeFileSync(file, `\uFEFF${lines.join("\n")}\n`);
  console.log(`${lines.length - 1} reviews to read in ${file}. The file stays out of the repository: it has texts of other people.`);
  process.exit(0);
}
const AGREEMENT = process.argv.find((a) => a.startsWith("--agreement="))?.slice(12);
if (AGREEMENT) {
  const rows = fs.readFileSync(AGREEMENT, "utf8").split(/\r?\n/).slice(1).filter(Boolean).map((l) => /^(.+?);(\d+);.*;\s*([01])\s*$/.exec(l)).filter(Boolean);
  const pairs = rows.map(([, subject, number, mark]) => [FIRST_READING[subject].includes(Number(number)), mark === "1"]), n = pairs.length;
  const same = pairs.filter(([a, b]) => a === b).length / n, yes = (k) => pairs.filter((p) => p[k]).length / n, chance = yes(0) * yes(1) + (1 - yes(0)) * (1 - yes(1));
  console.log(`${n} reviews read twice. Same answer: ${(100 * same).toFixed(1)} %. Cohen's kappa: ${((same - chance) / (1 - chance)).toFixed(2)}`);
  process.exit(0);
}
const dates = all.map((r) => r.date).sort();
const out = {
  source: "https://itunes.apple.com/<country>/rss/customerreviews/", read: new Date(fs.statSync(CACHE).mtime).toISOString().slice(0, 10), from: dates[0], to: dates.at(-1), reviews: all.length, lowRated: low.length,
  byApp: Object.entries(APPS).map(([id, name]) => ({ name, reviews: all.filter((r) => r.app === id).length, lowRated: low.filter((r) => r.app === id).length })),
  byCountry: COUNTRIES.map((c) => ({ country: c, reviews: all.filter((r) => r.country === c).length, lowRated: low.filter((r) => r.country === c).length })),
  subjects, withoutSubject: share(low.filter((r) => !Object.values(SUBJECTS).some((re) => re.test(r.text))).length, low.length),
  precision: Object.fromEntries(subjects.map((x) => [x.subject, { right: FIRST_READING[x.subject].length, read: Math.min(20, x.reviews) }])),
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.table(subjects);
console.log(`${out.reviews} reviews, ${out.lowRated} with 1 to 3 stars, ${out.from} to ${out.to}; without subject ${out.withoutSubject.percent} %`);
