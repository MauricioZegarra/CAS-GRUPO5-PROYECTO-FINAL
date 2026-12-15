// What the person asked for, from what they said or typed (RF-32). The order of the rules is the priority: first the emergencies,
// then what changes data, then the questions. Nothing is saved here: each command is shown and the person confirms it.
import type { MedicationForm } from "../domain/form.ts";
import type { Feeling, Reading, Symptom, ReadingKind } from "../domain/journal.ts";
import { validReading } from "../domain/journal.ts";
import type { Medication } from "../domain/medication.ts";
import { parseSig } from "../domain/sig.ts";
import type { Ingredient } from "../knowledge/interactions.ts";
import { editDistance, findIngredients, plain } from "../knowledge/interactions.ts";
import { clocksIn, clockText, dayIn, momentIn, readable, simplify, weekdaysIn } from "./language.ts";

/** Form of a medicine as it was said; what is missing stays empty. */
export type MedicineDraft = Partial<Omit<MedicationForm, "stock" | "color">> & { times?: string[]; weekdays?: number[]; ongoing?: boolean };
export type Slot = "hour" | "day" | "lower" | "medicine" | "what";

export type Command =
  | { kind: "emergency" }
  | { kind: "logDose"; med: Medication | null }
  | { kind: "addMedicine"; draft: MedicineDraft }
  | { kind: "reading"; reading: Pick<Reading, "kind" | "value" | "lower"> }
  | { kind: "feeling"; feeling: Pick<Feeling, "level" | "symptoms"> }
  | { kind: "visit"; at: Date; doctor: string }
  | { kind: "note"; at: Date; text: string; daily: boolean }
  /** Understood, but one piece is missing: it is asked, and the answer is added to what was said. */
  | { kind: "ask"; slot: Slot; said: string }
  | { kind: "taken"; med: Medication | null }
  | { kind: "next" } | { kind: "today" } | { kind: "missed" } | { kind: "progress" } | { kind: "nextVisit" } | { kind: "lastReading"; of: ReadingKind } | { kind: "help" } | { kind: "thanks" }
  | { kind: "stock"; med: Medication | null }
  | { kind: "canTake"; ingredient: Ingredient | null; med: Medication | null }
  | { kind: "about"; ingredient: Ingredient | null }
  | { kind: "unknown" };

const DANGER = [
  /\b(dol\w+|duele\w*|presion|opresion|apriet\w+|punzad\w+|ard\w+)\b.{0,16}\bpecho\b|\bpecho\b.{0,12}\b(duele|aprieta|arde)\b/, /\bno (?:puedo|puede) respirar\b|\bme (?:falta|cuesta)\b.{0,12}\b(?:aire|respirar)\b/, /\b(?:me|se) (?:ahog\w+|asfixi\w+|desmay\w+)\b/, /\b(?:tome|tomo|tomado) (?:demasiad\w+|de mas|muchas (?:pastillas|medicinas))\b/,
  /\bsobredosis\b|\boverdose\b|\btook too many\b/, /\b(?:matarme|suicid\w+|quitarme la vida|no quiero vivir)\b|\bkill myself\b/, /\bchest (?:pain|hurts)\b|\bcan ?'?t breathe\b|\bcannot breathe\b/,
  /\b(?:cara|boca|brazo) (?:torcid\w|caid\w|dormid\w)\b/, /\bconvulsion\w*\b|\bseizure\b/, /\bemergencia\b|\bemergency\b|\bambulancia\b|\bambulance\b/,
];

/** The medicine of the person that the text names. One wrong letter is accepted in long names: dictation also makes mistakes. */
export function medicineIn(text: string, meds: Medication[]): Medication | null {
  const words = plain(text).split(" ");
  const named = meds.filter((m) => {
    const [first] = plain(m.name).split(" ");
    return first.length >= 3 && words.some((w) => editDistance(w, first, first.length >= 7 ? 2 : 0) <= (first.length >= 7 ? 2 : 0));
  });
  // Two strengths of the same medicine: the one that was said. The question before saving repeats the complete name.
  if (named.length > 0) return named.find((m) => (/\d+/.exec(m.name) ?? []).some((n) => new RegExp(`\\b${n}\\b`).test(text))) ?? named[0];
  const ingredient = findIngredients(text).at(0);
  return (ingredient && meds.find((m) => findIngredients(m.name).some((i) => i.rxcui === ingredient.rxcui))) ?? null;
}

const NUMBER = "(\\d{1,3}(?:[.,]\\d{1,2})?)";
const toNumber = (s: string) => Number(s.replace(",", "."));

function readingIn(t: string): Command | null {
  if (/\b(presion|tension|blood pressure)\b/.test(t)) {
    const both = new RegExp(`\\b(\\d{2,3})\\s*(?:/|con|sobre|y|over|-|a|and)?\\s*(\\d{2,3})\\b`).exec(t);
    if (both) {
      // "13 con 8" is how many people read 130/80.
      const [value, lower] = [Number(both[1]), Number(both[2])].map((v) => (v < 30 ? v * 10 : v));
      const reading = { kind: "pressure" as const, value, lower };
      return validReading(reading) ? { kind: "reading", reading } : null;
    }
    // "12 8", "13 con 8": the tens of both numbers
    const short = /\b(\d{2})(?:\s*(?:con|sobre|over|\/|-|y)\s*|\s+)(\d)\b/.exec(t);
    if (short) {
      const reading = { kind: "pressure" as const, value: Number(short[1]) * 10, lower: Number(short[2]) * 10 };
      return validReading(reading) ? { kind: "reading", reading } : null;
    }
    return /\b\d{2,3}\b/.test(t) ? { kind: "ask", slot: "lower", said: t } : null;
  }
  const single = (kind: "glucose" | "weight", words: RegExp): Command | null => {
    if (!words.test(t)) return null;
    const m = new RegExp(`\\b${NUMBER}\\b`).exec(t);
    const reading = { kind, value: m ? toNumber(m[1]) : NaN };
    return validReading(reading) ? { kind: "reading", reading } : null;
  };
  return single("glucose", /\b(glucosa|azucar|glicemia|glucemia|glucose|blood sugar)\b/) ?? single("weight", /\b(peso|pese|kilos?|kg|weight|weigh)\b/);
}

const SYMPTOM_WORDS: [Symptom, RegExp][] = [
  ["dizzy", /\bmare(?:o|os|ad\w|ada)\b|\bdizz\w+\b/], ["headache", /\bdol\w+ (?:de|la) cabeza\b|\bcabeza me duele\b|\bduele la cabeza\b|\bheadache\b/], ["nausea", /\bnause\w+\b|\bvomit\w*\b|\basco\b/],
  ["tired", /\bcansad\w\b|\bsin fuerzas\b|\bagotad\w\b|\btired\b/], ["sleepless", /\bno (?:pude|puedo|he podido) dormir\b|\bdormi (?:mal|poco)\b|\binsomnio\b|\bslept badly\b|\bcan ?t sleep\b/],
  ["swelling", /\bhinchad\w+\b|\bhinchazon\b|\bswollen\b/], ["cough", /\btos\b|\btosiendo\b|\bcough\w*\b/], ["pain", /\bme duele\b|\bdolor\b|\bpain\b|\bhurts?\b/],
];
const MOOD: [RegExp, number][] = [[/\bmuy mal\b|\bpesimo\b|\bfatal\b|\bvery bad\b|\bawful\b/, 1], [/\bmuy bien\b|\bexcelente\b|\bgenial\b|\bvery good\b|\bgreat\b/, 5], [/\bmal\b|\bbad\b|\bunwell\b/, 2], [/\bregular\b|\bmas o menos\b|\bso so\b/, 3], [/\bbien\b|\bgood\b|\bfine\b|\bwell\b/, 4]];

function feelingIn(t: string): Command | null {
  const symptoms = SYMPTOM_WORDS.filter(([, re]) => re.test(t)).map(([s]) => s);
  // A headache is already said with more precision than "pain".
  const clean = symptoms.length > 1 ? symptoms.filter((s) => s !== "pain") : symptoms;
  const feels = /\b(?:me siento|me he sentido|me senti|estoy|amaneci|i feel|i am feeling|tengo|i have)\b/.test(t);
  const mood = MOOD.find(([re]) => re.test(t))?.[1];
  if (clean.length === 0 && !(feels && mood)) return null;
  return { kind: "feeling", feeling: { level: mood ?? 2, symptoms: clean } };
}

const VISIT = /\b(cita|consulta|control|turno|appointment|visit)\b/;
function visitIn(t: string, original: string, now: Date): Command | null {
  if (!VISIT.test(t) || /\b(cuando|que dia|a que hora|when|what time)\b/.test(t)) return null;
  const { at, missing } = momentIn(t, now);
  if (!at) return { kind: "ask", slot: missing!, said: t };
  if (!dayIn(t, now) && !/\b(en|dentro de|in) \d/.test(t)) return { kind: "ask", slot: "day", said: t };
  const doctor = /\b(?:con (?:el|la|mi)?\s*|with (?:the|my|dr)?\s*|(?:cita|control|consulta) (?:de|del|en) )([a-zñáéíóúü. ]+?)(?=\s+(?:el|la|a|al|este|esta|para|manana|mañana|pasado|hoy|en|dentro|on|at|the|this|tomorrow|next)\b|[,.]?\s*\d|$)/i.exec(original)?.[1].trim() ?? "";
  return { kind: "visit", at, doctor: doctor.charAt(0).toUpperCase() + doctor.slice(1) };
}

const DAILY = /\b(todos los dias|cada dia|diari\w+|a diario|todas las (?:mananas|tardes|noches)|cada (?:manana|tarde|noche)|every (?:day|morning|night)|daily)\b/;
const TAKE = /\b(tom(?:ar|o|a|e|arme)|pastillas?|medicinas?|tabletas?|capsulas?|jarabe|gotas|take|pills?|tablets?|capsules?)\b/;
const REMIND = /\b(recuerda\w*|recordar\w*|recordatorio|avisa\w*|acuerda\w*|agrega\w*|anade\w*|anota\w*|apunta\w*|pon\w*|programa\w*|guarda\w*|remind|add|schedule|note)\b/;

type Sig = ReturnType<typeof parseSig>;

/** Name that will be saved: the ingredient of the list with its strength, or the words of the prescription. */
function nameIn(t: string, sig: Sig): string | undefined {
  const ingredient = findIngredients(t).at(0);
  if (!ingredient) return sig.name;
  const strength = /\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|g|ml|miligramos|milligrams)\b/.exec(t)?.[0].replace(/mili?gramos|milligrams/, "mg");
  const has = (name: string) => plain(t).includes(plain(name));
  const said = has(ingredient.en) && !has(ingredient.es) ? ingredient.en : ingredient.es; // the name that the person used
  if (strength) return `${said} ${strength}`;
  // "amoxicilina 500 cada 8 horas": the number stays as it was said, because the unit was not.
  const bare = new RegExp(`\\b${plain(has(ingredient.en) ? ingredient.en : ingredient.es)} (\\d{2,4})(?= (?:cada|every|a las?|at|por|for|todos|diari\\w+|daily)\\b|$)`).exec(t)?.[1];
  return bare ? `${said} ${bare}` : said;
}

/** Fixed hours and days that were said. */
function hoursIn(t: string): Pick<MedicineDraft, "times" | "weekdays"> {
  const times = [...new Set(clocksIn(t).map(clockText))].sort(), weekdays = weekdaysIn(t);
  if (times.length === 0) return {};
  return weekdays.length > 0 ? { times, weekdays } : { times };
}

function medicineDraft(t: string, original: string): Command | null {
  const sig = parseSig(original), name = nameIn(t, sig), hours = hoursIn(t);
  if (findIngredients(t).length === 0 && !(TAKE.test(t) && (sig.everyHours ?? sig.doseAmount))) return null;
  if (!name) return { kind: "ask", slot: "medicine", said: t };
  if (!hours.times && !sig.everyHours) return { kind: "ask", slot: "hour", said: t };
  return { kind: "addMedicine", draft: { ...sig, name: name.charAt(0).toUpperCase() + name.slice(1), ...hours, ...(sig.durationDays ? {} : { ongoing: true }) } };
}

/** The errand itself, without "remind me" and without the moment: "recuérdame llamar a mi hija a las 5" is "Llamar a mi hija". */
function errand(original: string): string {
  const words = original.normalize("NFC").replace(/[¿?¡!]/g, "").trim()
    .replace(/^.*?\b(?:recu[eé]rda(?:me)?|recordar(?:me)?|av[ií]sa(?:me)?|acu[eé]rdame|an[oó]ta(?:me)?|ap[uú]nta(?:me)?|pon(?:me)? un recordatorio|remind me|note)\b\s*(?:que|de|to|para|that)?\s*/i, "")
    .replace(/\b(?:todos los d[ií]as|cada d[ií]a|every day|daily|hoy|today|tonight|pasado ma[nñ]ana|tomorrow|esta (?:tarde|noche))\b/gi, " ")
    .replace(/\b(?:a las?|at|para las?)\s+[\p{L}\d:]+(?:\s+y\s+(?:media|cuarto|\d{1,2}))?(?:\s*(?:de|en|por)\s+la\s+(?:ma[nñ]ana|tarde|noche))?(?:\s*[ap]\.?\s?m\.?)?/giu, " ")
    .replace(/\b(?:en|dentro de|in)\s+[\p{L}\d]+\s+(?:minutos?|horas?|d[ií]as?|semanas?|minutes?|hours?|days?)\b/giu, " ")
    .replace(/\b(?:el|on|este)\s+(?:pr[oó]ximo\s+)?(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi, " ")
    .replace(/(?<!\p{L})ma[nñ]ana(?!\p{L})/giu, " ").replace(/\b(?:al mediod[ií]a|at noon)\b/gi, " ")
    .replace(/\s+/g, " ").replace(/^[\s,.]+|[\s,.]+$/g, "");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function noteIn(t: string, original: string, now: Date): Command | null {
  if (!REMIND.test(t)) return null;
  const what = errand(original);
  if (what.length < 3) return { kind: "ask", slot: "what", said: t };
  const { at, missing } = momentIn(t, now);
  return at ? { kind: "note", at, text: what, daily: DAILY.test(t) } : { kind: "ask", slot: missing!, said: t };
}

/** Questions and their words. The first rule that gives an answer wins. */
const QUESTIONS: [words: RegExp, command: (t: string, meds: Medication[]) => Command | null][] = [
  [/\b(puedo|podria|se puede|can i|could i)\b.*\b(tomar|mezclar|juntar|beber|take|mix|drink)\b|\b(hace|hara) dano\b/, (t, meds) => ({ kind: "canTake", ingredient: findIngredients(t).at(0) ?? null, med: medicineIn(t, meds) })],
  [/\b(para que (?:sirve|es)|que es (?:el|la)?|what is|what does)\b/, (t) => { const ingredient = findIngredients(t).at(0); return ingredient ? { kind: "about", ingredient } : null; }],
  [/\b(olvide|olvido|se me paso|no (?:la |lo )?tome|salte|forgot|missed)\b/, () => ({ kind: "missed" })],
  [/\b(se me (?:acaba|termina)\w*|cuant\w+ (?:\w+ )?(?:me )?quedan?|me alcanzan?|me queda\w*|comprar|run out|how many .*left|left)\b/, (t, meds) => ({ kind: "stock", med: medicineIn(t, meds) })],
  [/\b(?:ya (?:me )?tome|tome ya|^me tome|^tome|did i take|have i taken)\b/, (t, meds) => ({ kind: "taken", med: medicineIn(t, meds) })],
  [VISIT, () => ({ kind: "nextVisit" })],
  [/\b(glucosa|azucar|glucose|sugar)\b/, () => ({ kind: "lastReading", of: "glucose" })], [/\b(peso|weight)\b/, () => ({ kind: "lastReading", of: "weight" })],
  [/\b(presion|pressure)\b/, () => ({ kind: "lastReading", of: "pressure" })],
  [/\b(como voy|como me (?:fue|va|esta yendo)|mi progreso|que tal voy|cumpl\w+|how am i doing|progress)\b/, () => ({ kind: "progress" })],
  [/\b(todo el dia|para hoy|que (?:tengo que )?tom(?:o|ar) hoy|de hoy|hoy que|today|lista)\b/, (t) => (/\bi feel\b/.test(t) ? null : { kind: "today" })],
  [/\b(que (?:\w+ )?(?:me )?toca|que sigue|proxim\w|siguiente|que tomo|que debo tomar|a que hora|cual es la|next|what do i take)\b/, () => ({ kind: "next" })],
  [/\b(ayuda|que (?:puedes|sabes|puede) hacer|como funciona\w*|help|what can you do)\b/, () => ({ kind: "help" })],
  [/^(gracias|muchas gracias|hola|buen[oa]s.*|thank\w*|hello|hi)\b/, () => ({ kind: "thanks" })],
];
function questionIn(t: string, meds: Medication[]): Command | null {
  for (const [words, command] of QUESTIONS) {
    const found = words.test(t) ? command(t, meds) : null;
    if (found) return found;
  }
  return null;
}

/** Somebody else takes it: it is not for this list. */
const OTHER_PERSON = /\b(?:mi|su) (?:herman|espos|mam|pap|hij|abuel|tio|tia|vecin|amig|suegr|madre|padre)\w*\b.{0,12}\btom(?:a|an|aba|o)\b|\bmy (?:\w+) takes\b/;
/** "Tomó" is somebody else; without the accent it would be the same as "tomo". */
const isOther = (t: string, heard: string): boolean => OTHER_PERSON.test(t) || /(?<!\p{L})tomó(?!\p{L})/iu.test(heard.normalize("NFC"));
const ASKS = /[¿?]|^\s*(?:qu[eé]|cu[aá]\w*|c[oó]mo|puedo|when|what|how|did|can|have)\b/i;
const LOGGED = /\b(ya (?:me )?(?:la |lo |las )?(?:tome|tomo)|acabo de tomar\w*|me (?:la )?tome|recien tome|i (?:just )?took|i have taken|tome (?:mi|la|el|las))\b/;
const isLogged = (t: string): boolean => !REMIND.test(t) && LOGGED.test(t) && !/\bno (?:me )?(?:la |lo )?tome\b/.test(t);
const isMedicine = (t: string): boolean => REMIND.test(t) || /\bcada \d+ horas\b|\bevery \d+ hours\b/.test(t) || (TAKE.test(t) && clocksIn(t).length > 0);

/** Sentences that add something. */
const entryIn = (t: string, heard: string, now: Date): Command | null =>
  readingIn(t) ?? visitIn(t, heard, now) ?? (isMedicine(t) ? medicineDraft(t, heard) : null) ?? noteIn(t, heard, now);

function read(heard: string, meds: Medication[], now: Date): Command {
  const t = readable(heard);
  if (t === "") return { kind: "unknown" };
  if (DANGER.some((re) => re.test(t))) return { kind: "emergency" };
  const question = ASKS.test(heard) ? questionIn(t, meds) : null;
  if (question) return question;
  if (isOther(t, heard)) return { kind: "unknown" };
  if (isLogged(t)) return { kind: "logDose", med: medicineIn(t, meds) };
  return entryIn(t, heard, now) ?? questionIn(t, meds) ?? feelingIn(t) ?? { kind: "unknown" };
}

/** Reads one sentence. `heard` is the text exactly as it was said or typed. */
export function understand(heard: string, meds: Medication[], now: Date): Command {
  const command = read(heard, meds, now);
  return command.kind === "ask" ? { ...command, said: heard } : command;
}

/** Adds the answer to a question of Medi to what was said before, and reads everything again. */
export function complete(asked: Extract<Command, { kind: "ask" }>, answer: string, meds: Medication[], now: Date): Command {
  const said = simplify(answer);
  const hourAlone = /^(?:a |at )?(?:las |la )?(\d{1,2}|\p{L}+)(?:$|[ :])/u.test(said) && !/^(?:a las|a la|al|at|en|in) /.test(said);
  const joined = asked.slot === "hour" && hourAlone ? `a las ${said.replace(/^(?:las?|a) /, "")}` : asked.slot === "lower" ? `con ${said}` : asked.slot === "what" ? "" : said;
  if (asked.slot === "what") return understand(`${simplify(asked.said).replace(REMIND, "recuerdame")} ${answer}`, meds, now);
  return understand(`${asked.said} ${joined}`, meds, now);
}
