// Medi, word by word and limit by limit (RF-32). These tests were written from the injected defects that the first ones did not see:
// each case here is a value that could change without anybody noticing, and that a person would notice.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createSession } from "../src/application/session.ts";
import { apply, bestHeard, reply } from "../src/assistant/answers.ts";
import type { Command } from "../src/assistant/commands.ts";
import { complete, medicineIn, understand } from "../src/assistant/commands.ts";
import { BUCKETS, features, FLOOR, guess, probabilities } from "../src/assistant/intents.ts";
import { clocksIn, clockText, dayIn, daysUntil, digits, momentIn, readable, usualHour, weekdaysIn } from "../src/assistant/language.ts";
import type { Medication } from "../src/domain/medication.ts";
import { texts } from "../src/i18n/texts.ts";
import { createLocalRepository } from "../src/storage/localStore.ts";
import { neat } from "../src/ui/neat.ts";

const NOW = new Date(2026, 10, 18, 10, 0); // Wednesday
const at = (day: number, h = 0, m = 0) => new Date(2026, 10, day, h, m);
const med = (id: string, name: string, part: Partial<Medication> = {}): Medication => ({ id, name, doseAmount: 1, doseUnit: "tableta", firstDoseTime: "08:00", everyHours: 24, times: ["08:00", "20:00"], durationDays: 30, ...part });
const LOSARTAN = med("a", "Losartán 50 mg", { stock: 20 }), METFORMIN = med("b", "Metformina 850 mg");
const MEDS = [LOSARTAN, METFORMIN];
const hear = (text: string, meds = MEDS, now = NOW) => understand(text, meds, now);
const es = texts("es");

function open(meds = MEDS, now = NOW) {
  const map = new Map<string, string>(), time = { now };
  const session = createSession({ repository: createLocalRepository({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); } }), clock: () => time.now, locale: "es", reminders: { budget: 60, access: async () => "granted", replace: async () => true } });
  for (const m of meds) session.addMedication(m);
  const talk = (text: string) => reply(understand(text, session.state().data.medications, time.now), session.state(), session.state().data.medications);
  const says = (text: string) => neat(talk(text).text).replaceAll(" ", " ");
  return { session, talk, says, time };
}

test("TC-339 every number said in words, in both languages", () => {
  const upTo29 = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve".split(" ");
  const upTo20 = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
  for (const [value, word] of [...upTo29.entries(), ...upTo20.entries()]) assert.equal(digits(`${word} mg`), value === 1 ? `${word} mg` : `${value} mg`, word);
  const tens = ["treinta cuarenta cincuenta sesenta setenta ochenta noventa", "thirty forty fifty sixty seventy eighty ninety"].flatMap((line) => line.split(" ").map((word, i) => [word, 10 * (i + 3)] as const));
  for (const [word, value] of tens) assert.equal(digits(word), String(value), word);
  for (const [i, word] of "cien doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos".split(" ").entries()) assert.equal(digits(word), String(100 * (i + 1)), word);
  const joined: [string, string][] = [
    ["treinta y un", "31"], ["treinta y uno", "31"], ["treinta y una", "31"], ["veintiun", "21"], ["veintiuna", "21"], ["twenty five", "25"], ["thirty one", "31"], ["ciento", "100"], ["nine hundred", "900"],
    ["quinientos cinco", "505"], ["ciento cinco dias", "105 dias"], ["treinta y cinco dias", "35 dias"], ["una pastilla", "una pastilla"], ["ten hundred", "10 100"],
    // Two numbers one after the other are not one number.
    ["treinta diez", "30 10"], ["cien cien", "100 100"], ["cien y cinco", "100 y 5"], ["quince cinco", "15 5"], ["treinta cero", "30 0"], ["treinta y cinco cinco", "35 5"],
  ];
  for (const [said, written] of joined) assert.equal(digits(said), written, said);
});

test("TC-340 a word with one wrong letter is read as the right one, and a right word is never changed", () => {
  const wrong: [string, string][] = [["recordatori", "recordatorio"], ["pastilas", "pastillas"], ["lunez", "lunes"], ["domngo", "domingo"], ["cuarnta", "40"], ["cincuanta", "50"], ["proxma", "proxima"], ["preson", "presion"], ["pressre", "pressure"], ["tomorow", "tomorrow"], ["mareaado", "mareado"]];
  for (const [heard, meant] of wrong) assert.equal(readable(heard), meant, heard);
  for (const right of ["tabletas", "tableta", "noches", "tardes", "proximo", "proxima", "acabo", "cuarto", "lun3s", "tos", "tomo"]) assert.equal(readable(right), right);
});

test("TC-341 the twelve, the dawn and the last minute of the day", () => {
  const hour = (text: string) => clocksIn(text).map(clockText);
  const cases: [string, string[]][] = [
    ["a las 12", ["12:00"]], ["a las 12 de la tarde", ["12:00"]], ["a las 12 de la manana", ["00:00"]], ["at 12 at night", ["00:00"]], ["at 12 pm", ["12:00"]], ["at 12 am", ["00:00"]], ["at 11 at night", ["23:00"]],
    ["a las 23", ["23:00"]], ["a las 24", []], ["a las 8:59", ["08:59"]], ["a las 8:60", []], ["a las 13 de la tarde", ["13:00"]], ["a las 1 menos cuarto de la tarde", ["12:45"]], ["a las 9 menos 1", ["08:59"]],
  ];
  for (const [said, hours] of cases) assert.deepEqual(hour(said), hours, said);
  const sure = (text: string) => clocksIn(text).map((c) => c.sure);
  assert.deepEqual([sure("a las 12"), sure("a las 13"), sure("a las 8 de la noche"), sure("al mediodia"), sure("a medianoche")], [[false], [true], [true], [true], [true]]);
  // Without its part of the day, from 1 to 6 is the afternoon; 0 and 7 stay.
  assert.deepEqual([0, 1, 6, 7, 12].map((h) => usualHour({ hour: h, minute: 0, sure: false })), [0, 13, 18, 7, 12]);
  assert.equal(usualHour({ hour: 3, minute: 0, sure: true }), 3);
});

test("TC-342 the seven days in both languages, in order, and the dates next to today", () => {
  for (const names of ["domingo lunes martes miercoles jueves viernes sabado", "sunday monday tuesday wednesday thursday friday saturday"]) for (const [i, name] of names.split(" ").entries()) assert.deepEqual(weekdaysIn(name), [i], name);
  assert.deepEqual(weekdaysIn("jueves y lunes"), [1, 4]);
  const day = (text: string) => dayIn(text, NOW);
  assert.deepEqual(["el 18 de noviembre", "el 19 de noviembre", "el 17 de noviembre"].map(day), [at(18), at(19), new Date(2027, 10, 17)], "today is still today; yesterday is next year");
  assert.deepEqual([daysUntil(at(18, 23), NOW), daysUntil(at(20, 1), NOW), daysUntil(at(17), NOW)], [0, 2, -1]);
});

test("TC-343 an hour without its part of the day is the next one that the clock shows, from six in the morning", () => {
  assert.deepEqual(momentIn("a las 10", NOW), { at: at(18, 22) }, "ten o'clock already started");
  assert.deepEqual(momentIn("a las 6", at(18, 20)), { at: at(19, 6) });
  assert.deepEqual(momentIn("a las 5", at(18, 20)), { at: at(19, 17) }, "never at five in the morning if it was not said");
  assert.deepEqual(momentIn("a las 12", at(18, 13)), { at: at(19, 12) });
  assert.deepEqual(momentIn("a las 11", NOW), { at: at(18, 11) });
});

test("TC-344 the classifier: its pieces of words and its probabilities, against values calculated apart", () => {
  // Calculated with another program (FNV-1a of 32 bits, modulo 1024) over "=word" and the pieces of 3 and 4 letters of "<word>".
  const expected = [19, 118, 124, 272, 394, 423, 433, 457, 462, 470, 493, 524, 541, 587, 641, 643, 726, 729, 731, 743, 747, 851, 855, 900, 904, 974, 1019];
  assert.deepEqual(features("¡Tomé 12 pastillas!").sort((a, b) => a - b), expected);
  const row = (weights: Record<number, number>, constant: number) => Array.from({ length: BUCKETS + 1 }, (_, i) => (i === BUCKETS ? constant : weights[i] ?? 0));
  const [a, b, c] = probabilities([row({ 3: 2, 5: 1 }, 0.5), row({ 3: -1 }, 1), row({}, 0)], [3, 5, 7, 9]);
  // The sums are divided by the root of the 4 pieces: 0.5 + 3/2, 1 - 1/2 and 0.
  const total = Math.exp(2) + Math.exp(0.5) + 1;
  for (const [seen, right] of [[a, Math.exp(2) / total], [b, Math.exp(0.5) / total], [c, 1 / total]]) assert.ok(Math.abs(seen - right) < 1e-12, `${seen} / ${right}`);
  assert.deepEqual(probabilities([row({}, 0), row({}, 0)], []), [0.5, 0.5]);
  assert.equal(FLOOR, 0.18);
});

test("TC-345 the classifier with the sentences that the rules do not know", () => {
  const cases: [string, string][] = [["la pastillita ya esta tomadita", "logDose"], ["quisiera incluir un remedio nuevo", "addMedicine"], ["el medico me vera pronto", "visit"], ["cuantas tabletas sobran en la caja", "stock"], ["hoy amaneci decaida y adolorida", "feeling"]];
  const first = cases.map(([text]) => guess(text)[0]);
  assert.ok(first.filter((intent, i) => intent === cases[i][1]).length >= 4, first.join());
  assert.ok(cases.some(([text]) => guess(text).length >= 2) || guess("pastilla").length >= 2, "a doubtful sentence gives several options");
});

test("TC-346 which medicine was said: short names exactly, long ones with two wrong letters, and by its other name", () => {
  const aas = med("x", "AAS 100 mg"), own = med("y", "Vitacerol 5 mg"), zinc = med("z", "Zinc 20 mg"), aspirin = med("w", "Aspirin 100 mg"), para = med("p", "Paracetamol 500 mg");
  assert.equal(medicineIn("ya tome aas", [aas])?.id, "x");
  assert.equal(medicineIn("ya tome vitacerol", [own])?.id, "y", "a medicine that is not in the catalogue");
  assert.equal(medicineIn("ya tome vitaserl", [own])?.id, "y");
  assert.equal(medicineIn("ya tome bitaserl", [own]), null, "three wrong letters are another word");
  assert.equal(medicineIn("ya tome cinc", [zinc]), null, "in a short name, one letter makes another word");
  assert.equal(medicineIn("i took my aspirn", [aspirin])?.id, "w", "seven letters are a long name");
  assert.equal(medicineIn("i took my acetaminophen", [para])?.id, "p");
});

test("TC-347 pressures, feelings and errands at their limits", () => {
  const reading = (text: string) => { const c = hear(text); return c.kind === "reading" ? [c.reading.value, c.reading.lower ?? null] : c.kind; };
  assert.deepEqual(reading("mi presión es 22 con 11"), [220, 110]);
  assert.deepEqual(reading("mi presión es 100 con 30"), [100, 30], "30 is already the complete number");
  const feeling = (text: string) => { const c = hear(text); return c.kind === "feeling" ? [c.feeling.level, ...c.feeling.symptoms] : c.kind; };
  assert.deepEqual([feeling("me siento mal"), feeling("me siento bien"), feeling("me duele la cabeza"), feeling("tengo tos")], [[2], [4], [2, "headache"], [2, "cough"]]);
  assert.deepEqual([feeling("estoy en casa"), feeling("todo bien")], ["unknown", "unknown"], "neither a place nor a word alone is how the person feels");
  const note = (text: string) => { const c = hear(text); return c.kind === "note" ? c.text : c.kind === "ask" ? c.slot : c.kind; };
  assert.deepEqual([note("recuérdame llamar a mi hija a las 5"), note("recuérdame pan a las 5"), note("recuérdame ir a las 5")], ["Llamar a mi hija", "Pan", "what"]);
  const visit = hear("cita con el cardiólogo el viernes a las 3");
  assert.equal(visit.kind === "visit" && visit.doctor, "Cardiólogo");
});

test("TC-348 a medicine is added with only what was said", () => {
  const draft = (text: string) => { const c = hear(text); return c.kind === "addMedicine" ? c.draft : c.kind; };
  const daily = draft("recuérdame tomar amoxicilina 500 mg a las 8");
  assert.ok(typeof daily === "object" && !("weekdays" in daily) && daily.ongoing === true, "no days: every day, without an end");
  const some = draft("tomar amoxicilina 500 mg los lunes a las 8 por 7 días");
  assert.ok(typeof some === "object" && !("ongoing" in some));
  assert.deepEqual([some.weekdays, some.times, some.name], [[1], ["08:00"], "Amoxicilina 500 mg"]);
  const every = draft("amoxicilina 500 mg cada 8 horas");
  assert.ok(typeof every === "object" && every.everyHours === "8" && !("times" in every));
  assert.equal(draft("pastilla de amoxicilina"), "unknown", "only a name: nothing to add");
});

test("TC-349 the answer to a question of Medi is joined in the way it was asked", () => {
  const ask = (text: string) => { const c = hear(text); assert.equal(c.kind, "ask", text); return c; };
  const when = (c: Command) => (c.kind === "visit" || c.kind === "note" ? c.at : c.kind);
  const visit = ask("cita con el cardiólogo el viernes");
  for (const answer of ["3", "a las 3", "las 3", "a 3", "tres", "3 de la tarde"]) assert.deepEqual(when(complete(visit, answer, MEDS, NOW)), at(20, 15), answer);
  assert.deepEqual(when(complete(visit, "al mediodia", MEDS, NOW)), at(20, 12));
  const day = ask("tengo cita a las 3");
  assert.equal(day.slot, "day");
  assert.deepEqual(when(complete(day, "el viernes", MEDS, NOW)), at(20, 15));
  const what = ask("recuérdame a las 5");
  assert.equal(what.slot, "what");
  const note = complete(what, "regar las plantas", MEDS, NOW);
  assert.deepEqual([when(note), note.kind === "note" && note.text], [at(18, 17), "Regar las plantas"]);
});

test("TC-350 \"I took it\" logs the open dose that is closest, never one already logged nor one of tomorrow", () => {
  const id = (c: ReturnType<typeof open>, text: string) => { const { change } = c.talk(text); return change?.do === "dose" ? change.id : null; };
  // 8:00 of two medicines and 20:00: at 19:00 the closest is the one of 20:00.
  const evening = open([LOSARTAN], at(18, 7));
  const doses = () => evening.session.state().data.doses;
  evening.time.now = at(18, 8, 30);
  evening.session.tick();
  assert.equal(id(evening, "ya tomé el losartán"), doses()[0].id);
  evening.time.now = at(18, 19);
  evening.session.tick();
  assert.equal(id(evening, "ya tomé el losartán"), doses()[1].id);
  assert.equal(evening.session.log(doses()[1].id, "taken", true), "done");
  assert.equal(id(evening, "ya tomé el losartán"), doses()[0].id, "the one of the morning is still open");
  assert.equal(evening.session.log(doses()[0].id, "taken", true), "done");
  assert.equal(id(evening, "ya tomé el losartán"), null, "the next one is 13 hours away");
  // The medicine that was named, although the other one is closer.
  const two = open([med("a", "Losartán 50 mg", { times: ["12:00"] }), med("b", "Metformina 850 mg", { times: ["10:30"] })], at(18, 10));
  assert.equal(two.session.state().data.doses.find((d) => d.id === id(two, "ya tomé el losartán"))?.medicationId, "a");
  assert.equal(two.session.state().data.doses.find((d) => d.id === id(two, "ya la tomé"))?.medicationId, "b");
});

test("TC-351 the next dose, the week and the words of each level", () => {
  const far = open([med("a", "Losartán 50 mg", { times: ["09:00"], weekdays: [6] })], NOW);
  assert.equal(far.says("¿qué me toca ahora?"), es.medi.say.nothing, "three days away is not the next dose");
  const tomorrow = open([med("a", "Losartán 50 mg", { times: ["10:00"] })], at(18, 11, 30));
  assert.match(tomorrow.says("¿qué me toca ahora?"), /mañana a las 10:00 a\. m\./);
  const exact = open([med("a", "Losartán 50 mg", { times: ["10:00"] })], at(18, 9));
  exact.time.now = NOW;
  exact.session.tick();
  assert.match(exact.says("¿qué me toca ahora?"), /, ahora\.$/);
  for (const [i, words] of ["muy mal", "mal", "más o menos", "bien", "muy bien"].entries()) assert.ok(open().says(`me siento ${words}`).includes(es.health.levels[i].toLowerCase()), words);
  // Seven days: what was missed eight days ago no longer counts.
  const old = open([med("a", "Losartán 50 mg", { times: ["08:00"] })], at(10, 7));
  old.time.now = at(18, 7);
  old.session.tick();
  for (const d of old.session.state().data.doses.filter((x) => x.time > at(11, 7) && x.time < at(18, 7))) apply({ do: "dose", id: d.id }, old.session);
  const taken = old.session.state().data.doses.filter((d) => d.status === "taken").length;
  assert.equal(old.says("¿cómo voy?"), taken === 0 ? es.medi.say.progress(0) : es.medi.say.progress(Math.round((100 * taken) / 7)));
});

test("TC-352 of several versions heard: an emergency first, then a known medicine, a complete sentence and the first one", () => {
  const read = (text: string): Command => hear(text);
  const order = ["me duele mucho el pecho", "ya tomé mi losartán", "mi presión es 130 con 85", "gracias", "algo raro"];
  for (let i = 0; i + 1 < order.length; i++) {
    assert.equal(bestHeard([order[i + 1], order[i]], read), order[i]);
    assert.equal(bestHeard([order[i], order[i + 1]], read), order[i]);
  }
  assert.equal(bestHeard(["mi presión es 130", "peso 70 kilos"], read), "peso 70 kilos", "complete wins over one that must be asked");
  assert.equal(bestHeard(["peso 70 kilos", "peso 71 kilos"], read), "peso 70 kilos", "with a tie, the first one of the engine");
  assert.equal(bestHeard([], read), "");
});

test("TC-378 the number of the strength is kept even when its unit was not said (DEF-56)", () => {
  const name = (text: string) => { const c = hear(text); return c.kind === "addMedicine" ? c.draft.name : c.kind; };
  assert.equal(name("recuérdame tomar amoxicilina 500 cada 8 horas por 7 días"), "Amoxicilina 500");
  assert.equal(name("remind me to take amoxicillin 500 every 8 hours for 7 days"), "Amoxicillin 500");
  assert.equal(name("tomar amoxicilina a las 8"), "Amoxicilina", "an hour is not a strength");
});
