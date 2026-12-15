// Words, numbers and moments in Spanish and English, the way people say them (RF-32). Rules, not a language model: they run on the
// device, give the same answer every time, and what is not understood is asked, never invented.
import { DAY_MS, HOUR_MS, MINUTE_MS } from "../domain/scheduler.ts";
import { editDistance } from "../knowledge/interactions.ts";

/** Lower case, without accents and without the marks of a written sentence. Keeps ":" "/" "." and "," between digits. */
export const simplify = (text: string): string => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[¿?¡!"();]/g, " ").replace(/(?<!\d)[.,:/]|[.,:/](?!\d)/g, " ").replace(/\s+/g, " ").trim();

/** Words that decide what a sentence is about. A word of 5 letters or more with one wrong letter is read as the closest one. */
const KEYWORDS = new Set(("recuerdame recordar recordatorio avisame acuerdame agrega anade anota apunta programa tomar tomarme tome pastilla pastillas medicina medicinas tableta tabletas capsula jarabe gotas "
  + "presion tension glucosa azucar kilos consulta control manana tarde noche mediodia lunes martes miercoles jueves viernes sabado domingo horas minutos semana semanas todos "
  + "treinta cuarenta cincuenta sesenta setenta ochenta noventa ciento veinte quince cinco siete cuatro nueve cuantas quedan acaba puedo mezclar olvide proxima proximo siguiente "
  + "cabeza dolor mareado mareos nauseas cansado dormir siento pecho respirar pressure remind appointment tomorrow morning tablet every hours").split(" "));
/** Correct words that are one letter away from a keyword: they are never changed. */
const CORRECT = new Set("acabo acabe tomado tomados puede pueda puedes puedas dormi noches tardes manan coche saldo pasado pesado pesada cuando cuanto cuanta cuantos cuarto cuarta siente sienta tarda cansada mareada tomare doler dolio dolor miento siete ciento viento minuto semanal agrego anado anoto programo".split(" "));
function repair(word: string): string {
  if (word.length < 5 || KEYWORDS.has(word) || CORRECT.has(word) || /\d/.test(word)) return word;
  for (const k of KEYWORDS) if (k.length >= 5 && editDistance(word, k, 1) === 1) return k;
  return word;
}
/** Text ready for the rules: simple letters, repaired words and numbers as digits. "71 coma 5" is 71.5. */
export const readable = (text: string): string => digits(simplify(text).split(" ").map(repair).join(" ")).replace(/(\d+) (?:coma|punto|point) (\d+)/g, "$1.$2");

const ONES: Record<string, number | undefined> = {
  cero: 0, un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14,
  quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23,
  veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
};
const TENS: Record<string, number | undefined> = {
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const HUNDREDS: Record<string, number | undefined> = { cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900, hundred: 100 };

/** Value of one word inside a number, or null. */
const wordValue = (w: string): number | null => HUNDREDS[w] ?? TENS[w] ?? ONES[w] ?? null;

/** After 100 anything smaller fits; after 30, only 1 to 9, and in Spanish with "y". "Cien y sesenta" are two numbers: a pressure. */
const fits = (last: number, next: number, joiner: string): boolean =>
  next !== 0 && ((last >= 100 && next < 100 && joiner !== "y") || (last >= 20 && last < 100 && last % 10 === 0 && next < 10));

/** The next word of a number, with its "y" or "and": its value and how many words it uses. */
function following(words: string[], at: number): { value: number | null; joiner: string; length: number } {
  const word = words.at(at) ?? "", joiner = word === "y" || word === "and" ? word : "";
  return { value: wordValue(joiner ? words.at(at + 1) ?? "" : word), joiner, length: joiner ? 2 : 1 };
}

/** The number that starts at one word: its value and how many words it uses. */
function numberAt(words: string[], start: number): { value: number; length: number } | null {
  const first = wordValue(words[start]);
  if (first === null) return null;
  // "one hundred thirty": the figure before "hundred" counts hundreds.
  const english = first > 0 && first < 10 && words[start + 1] === "hundred";
  let value = english ? first * 100 : first, last = value, end = start + (english ? 2 : 1);
  for (let next = following(words, end); next.value !== null && fits(last, next.value, next.joiner); next = following(words, end)) {
    value += next.value; last = next.value; end += next.length;
  }
  return { value, length: end - start };
}

/** Alone they are articles most of the time, so they stay as words. */
const ARTICLES = new Set(["un", "una", "uno", "one"]);

/** Writes the numbers said in words as digits: "ciento treinta y cinco" is 135. */
export function digits(text: string): string {
  const words = text.split(" "), out: string[] = [];
  for (let i = 0; i < words.length;) {
    const n = numberAt(words, i);
    out.push(n && !(n.length === 1 && ARTICLES.has(words[i])) ? String(n.value) : words[i]);
    i += n?.length ?? 1;
  }
  return out.join(" ");
}

export interface Clock { hour: number; minute: number; /** The part of the day was said, so it cannot be another one. */ sure: boolean }

// "a las 3 mañana" is tomorrow at 3 and "a las 3 de la mañana" is the dawn: the word alone is never the part of the day.
const PART = "(?:\\s*(?:de|en|por|in|at)?\\s*(?:la|the)?\\s*((?<=\\b(?:de|en|por) la )manana|madrugada|tarde|noche|mediodia|morning|afternoon|evening|night|a\\.? ?m\\b|p\\.? ?m\\b))?";
const CLOCK = new RegExp(`\\b(?:a las?|las|la|at|desde las?|para las?|y las?|y a las?|and)\\s+(\\d{1,2}|una|one)(?:(?::|\\s+y\\s+|\\s+con\\s+|\\s+)(\\d{2}|media|cuarto|half|quarter|5|10)(?!\\s*(?:mg|ml|dias|days|horas|hours|veces|times)))?(\\s+menos\\s+(?:cuarto|\\d{1,2}))?${PART}`, "g");

const minutesOf = (said: string | undefined): number => (said === undefined ? 0 : said === "media" || said === "half" ? 30 : said === "cuarto" || said === "quarter" ? 15 : Number(said));

/** 24-hour value of an hour said with its part of the day. */
function hour24(hour: number, part: string | undefined): number {
  if (part === undefined || hour > 12) return hour;
  const base = hour % 12;
  if (/^(p|tarde|noche|afternoon|evening|night|mediodia)/.test(part)) return (part === "noche" || part === "night") && hour === 12 ? 0 : base + 12;
  return base;
}

function clockOf(match: RegExpExecArray): Clock | null {
  const [, said, past, less, part] = match as (string | undefined)[];
  const hour = said === "una" || said === "one" ? 1 : Number(said), minute = minutesOf(past);
  if (hour > 23 || minute > 59) return null;
  const h = hour24(hour, part), sure = part !== undefined || hour > 12;
  const minus = /menos\s+(cuarto|\d{1,2})/.exec(less ?? "");
  return minus ? { hour: (h + 23) % 24, minute: 60 - minutesOf(minus[1]), sure } : { hour: h, minute, sure };
}

/** Every hour named in the text, in order: "a las 8 de la mañana y a las 8 y media de la noche". */
export function clocksIn(text: string): Clock[] {
  const out = [...text.matchAll(CLOCK)].map(clockOf).filter((c) => c !== null);
  if (/\b(?:al|a) (?:mediodia|medio dia)\b|\bat noon\b/.test(text)) out.push({ hour: 12, minute: 0, sure: true });
  if (/\ba (?:la )?medianoche\b|\bat midnight\b/.test(text)) out.push({ hour: 0, minute: 0, sure: true });
  return out;
}

/** "8 de la mañana" said once for several hours, or an hour without its part of the day: from 1 to 6 alone is understood as the afternoon. */
export const usualHour = ({ hour, sure }: Clock): number => (!sure && hour >= 1 && hour <= 6 ? hour + 12 : hour);
export const clockText = (c: Clock): string => `${String(usualHour(c)).padStart(2, "0")}:${String(c.minute).padStart(2, "0")}`;

const DAYS: Record<string, number> = {
  domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
};
const MONTHS = ["enero|january", "febrero|february", "marzo|march", "abril|april", "mayo|may", "junio|june", "julio|july", "agosto|august", "septiembre|setiembre|september", "octubre|october", "noviembre|november", "diciembre|december"];

/** Days of the week named in the text, from Sunday (0) to Saturday (6), in order. "lunes a viernes" is five days. */
export function weekdaysIn(text: string): number[] {
  const names = Object.keys(DAYS).join("|");
  const range = new RegExp(`\\b(${names})s? (?:a|to) (${names})s?\\b`).exec(text);
  if (range) {
    const from = DAYS[range[1]], length = ((DAYS[range[2]] - from + 7) % 7) + 1;
    return Array.from({ length }, (_, i) => (from + i) % 7).sort((a, b) => a - b);
  }
  if (/\bfin(?:es)? de semana\b|\bweekends?\b/.test(text)) return [0, 6];
  return [...new Set([...text.matchAll(new RegExp(`\\b(${names})s?\\b`, "g"))].map((m) => DAYS[m[1]]))].sort((a, b) => a - b);
}

/** Midnight of a day some days after `now`. */
const dayAfter = (now: Date, days: number): Date => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);

/** Words for a near day. "Mañana" is also the morning: after "la", "de la" or "por la" it is not tomorrow. */
const NEAR: [RegExp, number][] = [
  [/\bpasado manana\b|\bday after tomorrow\b/, 2], [/(?<!\b(?:la|esta|cada) )\bmanana\b|\btomorrow\b/, 1], [/\bhoy\b|\btoday\b|\besta (?:tarde|noche|manana)\b|\btonight\b/, 0],
];

/** A date such as "20 de enero": undefined when none was said, null when it does not exist (31 de febrero). */
function dateIn(text: string, now: Date): Date | null | undefined {
  const found = MONTHS.map((names) => new RegExp(`\\b(\\d{1,2})(?: de)? (?:${names})\\b|\\b(?:${names}) (\\d{1,2})\\b`).exec(text));
  const month = found.findIndex((m) => m !== null);
  if (month < 0) return undefined;
  const [, before, after] = found[month]! as (string | undefined)[];
  const day = Number(before ?? after), date = new Date(now.getFullYear(), month, day);
  if (date.getMonth() !== month) return null;
  return date < dayAfter(now, 0) ? new Date(now.getFullYear() + 1, month, day) : date;
}

/** The calendar day named in the text, or null. */
export function dayIn(text: string, now: Date): Date | null {
  const near = NEAR.find(([words]) => words.test(text));
  if (near) return dayAfter(now, near[1]);
  const wait = /\b(?:en|dentro de|in) (\d{1,3}|una?|one) (dias?|semanas?|days?|weeks?)\b/.exec(text);
  if (wait) return dayAfter(now, (Number(wait[1]) || 1) * (/^(semana|week)/.test(wait[2]) ? 7 : 1));
  const date = dateIn(text, now);
  if (date !== undefined) return date;
  const weekday = weekdaysIn(text).at(0);
  return weekday === undefined ? null : dayAfter(now, ((weekday - now.getDay() + 7) % 7) || 7);
}

export interface Moment { at: Date | null; /** What is missing to have a complete moment. */ missing?: "day" | "hour" }

/** The moment named in the text. Without a day, the next time the clock shows that hour. */
export function momentIn(text: string, now: Date): Moment {
  const wait = /\b(?:en|dentro de|in) (\d{1,3}|una?|media|one|an?|half an?) (minutos?|horas?|minutes?|hours?)\b/.exec(text);
  if (wait) {
    const n = /media|half/.test(wait[1]) ? 0.5 : Number(wait[1]) || 1;
    return { at: new Date(now.getTime() + n * (wait[2].startsWith("h") ? HOUR_MS : MINUTE_MS)) };
  }
  const day = dayIn(text, now), clock = clocksIn(text).at(0);
  // "30 de febrero": a date was said but it does not exist.
  if (!day && dateIn(text, now) === null) return { at: null, missing: "day" };
  if (!clock) return { at: null, missing: "hour" };
  const at = (base: Date, hour: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour, clock.minute);
  if (day) return { at: at(day, usualHour(clock)) };
  const options = clock.sure ? [clock.hour] : [clock.hour, (clock.hour + 12) % 24];
  const times = options.flatMap((h) => [at(now, h), at(dayAfter(now, 1), h)]).filter((d) => d.getTime() > now.getTime() && (clock.sure || d.getHours() >= 6));
  return { at: times.sort((a, b) => a.getTime() - b.getTime())[0] };
}

/** Whole days from today to a date. */
export const daysUntil = (date: Date, now: Date): number => Math.round((dayAfter(date, 0).getTime() - dayAfter(now, 0).getTime()) / DAY_MS);
