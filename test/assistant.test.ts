// Medi, the voice assistant (RF-32). The main risk is to save something that the person did not say (R-12).
import { test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { createSession } from "../src/application/session.ts";
import type { Change } from "../src/assistant/answers.ts";
import { apply, bestHeard, EMERGENCY_NUMBERS, reply } from "../src/assistant/answers.ts";
import type { Command } from "../src/assistant/commands.ts";
import { complete, medicineIn, understand } from "../src/assistant/commands.ts";
import { guess, INTENTS } from "../src/assistant/intents.ts";
import { clocksIn, clockText, dayIn, digits, momentIn, readable, weekdaysIn } from "../src/assistant/language.ts";
import type { Medication } from "../src/domain/medication.ts";
import { texts } from "../src/i18n/texts.ts";
import { createLocalRepository } from "../src/storage/localStore.ts";
import { neat } from "../src/ui/neat.ts";

const NOW = new Date(2026, 10, 18, 10, 0); // Wednesday
const at = (day: number, h: number, m = 0) => new Date(2026, 10, day, h, m);
const med = (id: string, name: string, part: Partial<Medication> = {}): Medication => ({ id, name, doseAmount: 1, doseUnit: "tableta", firstDoseTime: "08:00", everyHours: 24, times: ["08:00", "20:00"], durationDays: 30, ...part });
const MEDS = [med("a", "Losartán 50 mg", { stock: 20 }), med("b", "Metformina 850 mg")];
const hear = (text: string, meds = MEDS) => understand(text, meds, NOW);
const kind = (text: string) => hear(text).kind;

function open(meds = MEDS, now = NOW) {
  const map = new Map<string, string>(), time = { now };
  const session = createSession({ repository: createLocalRepository({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); } }), clock: () => time.now, locale: "es", reminders: { budget: 60, access: async () => "granted", replace: async () => true } });
  for (const m of meds) session.addMedication(m);
  const talk = (text: string) => reply(understand(text, session.state().data.medications, time.now), session.state(), session.state().data.medications);
  return { session, talk, time };
}

test("TC-301 numbers said with words become figures", () => {
  const cases: [string, string][] = [["ciento treinta y cinco", "135"], ["ochenta y cinco", "85"], ["veintiuno", "21"], ["doscientos", "200"], ["one hundred twenty", "120"], ["two hundred and five", "205"], ["a hundred thirty", "a 130"], ["cien y sesenta", "100 y 60"], ["setenta y uno coma cinco", "71.5"], ["cada ocho horas", "cada 8 horas"]];
  for (const [said, written] of cases) assert.equal(readable(said), written, said);
  assert.equal(digits("sin numeros"), "sin numeros");
});

test("TC-302 hours: the part of the day decides, and 1 to 6 without it is the afternoon", () => {
  const cases: [string, string][] = [["a las 8", "08:00"], ["a las 3", "15:00"], ["a las 3 de la manana", "03:00"], ["a las 9 de la noche", "21:00"], ["a las 8 y media", "08:30"], ["al mediodia", "12:00"], ["a las 12 de la noche", "00:00"], ["at 5 pm", "17:00"], ["at 7 am", "07:00"], ["a las 16:45", "16:45"]];
  for (const [said, hour] of cases) assert.deepEqual(clocksIn(said).map(clockText), [hour], said);
  assert.deepEqual(clocksIn("sin hora"), []);
});

test("TC-303 days: names, tomorrow and dates; a date that passed is of the next year", () => {
  const day = (text: string) => dayIn(text, NOW)?.toDateString();
  assert.equal(day("manana"), at(19, 0).toDateString());
  assert.equal(day("pasado manana"), at(20, 0).toDateString());
  assert.equal(day("el viernes"), at(20, 0).toDateString());
  assert.equal(day("el 2 de diciembre"), new Date(2026, 11, 2).toDateString());
  assert.equal(day("el 5 de enero"), new Date(2027, 0, 5).toDateString());
  assert.equal(day("sin dia"), undefined);
  assert.deepEqual(weekdaysIn("los lunes y jueves"), [1, 4]);
  assert.deepEqual(momentIn("en media hora", NOW), { at: at(18, 10, 30) });
  assert.equal(momentIn("el viernes", NOW).missing, "hour");
});

test("TC-304 the usual sentences become the exact change", () => {
  assert.deepEqual(hear("ya tomé mi losartán"), { kind: "logDose", med: MEDS[0] });
  assert.deepEqual(hear("mi presión es ciento treinta con ochenta y cinco"), { kind: "reading", reading: { kind: "pressure", value: 130, lower: 85 } });
  assert.deepEqual(hear("cita con el cardiólogo el viernes a las 3"), { kind: "visit", at: at(20, 15), doctor: (hear("cita con el cardiólogo el viernes a las 3") as { doctor: string }).doctor });
  const note = hear("recuérdame llamar a mi hija a las 5");
  assert.ok(note.kind === "note" && note.at.getTime() === at(18, 17).getTime() && /llamar a mi hija/i.test(note.text) && !note.daily);
  const added = hear("recuérdame tomar ibuprofeno cada 8 horas por 5 días");
  assert.ok(added.kind === "addMedicine" && /ibuprofeno/i.test(added.draft.name!) && added.draft.everyHours === "8" && added.draft.durationDays === "5");
});

test("TC-305 what is said about another person, denied or not understood never becomes a change", () => {
  const writes = new Set(["logDose", "addMedicine", "reading", "feeling", "visit", "note"]);
  for (const text of ["mi vecina ya tomó su losartán", "ya tomó su pastilla", "mi papá ya tomo la metformina", "no tomé mi losartán", "todavía no tomo la metformina", "qué clima hace hoy", "cuéntame un chiste", "", "   ", "asdf qwer"]) assert.ok(!writes.has(kind(text)), `${text}: ${kind(text)}`);
});

test("TC-306 words of an emergency win over everything else and show who to call", () => {
  for (const text of ["me duele mucho el pecho", "no puedo respirar", "tomé demasiadas pastillas", "I have chest pain"]) assert.equal(kind(text), "emergency", text);
  const { talk } = open();
  const answer = talk("me duele mucho el pecho");
  assert.deepEqual(answer.call, EMERGENCY_NUMBERS);
  assert.equal(answer.change, undefined);
});

test("TC-307 when a piece is missing it asks, and the answer completes what was said", () => {
  const asked = hear("cita con el cardiólogo el viernes");
  assert.ok(asked.kind === "ask" && asked.slot === "hour");
  const done = complete(asked, "a las tres", MEDS, NOW);
  assert.ok(done.kind === "visit" && done.at.getTime() === at(20, 15).getTime());
  const half = hear("mi presión es 130");
  assert.ok(half.kind === "ask" && half.slot === "lower");
  assert.deepEqual(complete(half, "85", MEDS, NOW), { kind: "reading", reading: { kind: "pressure", value: 130, lower: 85 } });
});

test("TC-308 nothing is saved until the person says yes, and then exactly what was read aloud", () => {
  const { session, talk } = open();
  const before = JSON.stringify([session.state().data, session.state().journal]);
  const answer = talk("mi presión es 130 con 85");
  assert.equal(answer.text, "¿Anoto Presión 130/85 mmHg?");
  assert.equal(JSON.stringify([session.state().data, session.state().journal]), before, "only a question");
  assert.equal(apply(answer.change!, session), true);
  const [saved] = session.state().journal.readings;
  assert.deepEqual([saved.kind, saved.value, saved.lower], ["pressure", 130, 85]);
});

test("TC-309 every change of the assistant can be saved by the session", () => {
  const { session, talk } = open([...MEDS, med("c", "Paracetamol 500 mg", { times: undefined, asNeeded: { minHours: 6, maxPerDay: 3 } })]);
  const said: [string, Change["do"]][] = [
    ["ya tomé mi losartán", "dose"], ["ya tomé el paracetamol", "need"], ["recuérdame tomar ibuprofeno cada 8 horas por 5 días", "medicine"], ["peso 70 kilos", "reading"],
    ["me siento un poco mareado", "feeling"], ["cita con el cardiólogo el viernes a las 3", "visit"], ["recuérdame regar las plantas todos los días a las 5", "note"],
  ];
  for (const [text, what] of said) {
    const { change } = talk(text);
    assert.equal(change?.do, what, text);
    assert.equal(apply(change, session), true, text);
  }
  const { data, journal } = session.state();
  assert.equal(data.medications.length, 4);
  assert.equal(data.doses.filter((d) => d.status === "taken").length, 2);
  assert.deepEqual([journal.readings.length, journal.feelings.length, journal.visits.length, journal.notes[0].daily], [1, 1, 1, true]);
  assert.match(talk("ya tomé el paracetamol").text, /Es muy pronto/);
});

test("TC-310 the questions answer with the data of the person", () => {
  const { session, talk } = open(MEDS, at(18, 7, 30));
  assert.match(talk("qué me toca ahora").text, /Losartán 50 mg|Metformina 850 mg/);
  assert.match(talk("cuántas pastillas de losartán me quedan").text, /Losartán 50 mg para 10 días/);
  assert.equal(talk("cuándo es mi próxima cita").text, texts("es").medi.say.noVisit);
  assert.match(talk("puedo tomar ibuprofeno").text, /Losartán/, "the official label of losartan names the group of ibuprofen");
  assert.equal(talk("olvidé mi pastilla de anoche").text, texts("es").medi.say.missed);
  const empty = reply(understand("qué me toca ahora", [], NOW), { ...session.state(), data: { medications: [], doses: [] } }, []);
  assert.equal(empty.text, texts("es").medi.say.noMeds);
  const lost = talk("cuéntame un chiste");
  assert.deepEqual([lost.lost, lost.change], [true, undefined]);
});

test("TC-311 of several versions of what was heard, the one that makes sense is used", () => {
  const read = (text: string): Command => hear(text);
  assert.equal(bestHeard(["ya tomé mi la sartén", "ya tomé mi losartán"], read), "ya tomé mi losartán");
  assert.equal(bestHeard(["hola", "mi presión es 130 con 85"], read), "mi presión es 130 con 85");
  assert.equal(bestHeard(["algo raro"], read), "algo raro");
});

test("TC-312 a medicine is found with one letter wrong, and the strength decides between two", () => {
  assert.equal(medicineIn("ya tome losartan", MEDS)?.id, "a");
  assert.equal(medicineIn("ya tome metformna", MEDS)?.id, "b");
  assert.equal(medicineIn("ya tome aspirina", MEDS), null);
  const two = [med("x", "Losartán 50 mg"), med("y", "Losartán 100 mg")];
  assert.equal(medicineIn("ya tome losartan 100", two)?.id, "y", "the strength decides");
  assert.equal(medicineIn("ya tome losartan", two)?.id, "x", "the question repeats the complete name");
});

test("TC-313 the classifier suggests at most three intentions and cannot write anything", () => {
  const options = guess("quiero ver la presion que tuve");
  assert.ok(options.length <= 3 && options.every((o) => INTENTS.includes(o)));
  assert.equal(guess("ya me tome la pastilla")[0], "logDose");
});

test("TC-314 property: any text gets an answer without errors, and a change always repeats its data in the question", () => {
  const { session, talk } = open();
  const words = fc.constantFrom("ya", "tomé", "losartán", "presión", "130", "con", "85", "cita", "viernes", "a", "las", "3", "recuérdame", "cada", "8", "horas", "no", "mi", "mañana", "peso", "dolor", "todos", "los", "días", "99999", "¿", "remind", "me", "pill");
  fc.assert(fc.property(fc.oneof(fc.string(), fc.array(words, { maxLength: 12 }).map((w) => w.join(" "))), (text) => {
    const { text: answer, change } = talk(text);
    assert.ok(answer.length > 0);
    if (change?.do === "reading") assert.ok(answer.includes(String(change.reading.value)));
    if (change?.do === "medicine") assert.ok(answer.includes(change.med.name));
  }), { numRuns: 400 });
  assert.equal(session.state().journal.readings.length, 0);
});

test("TC-328 before the yes, Medi says the medicine with the name that was used and until when it is taken", () => {
  const { talk } = open();
  assert.match(talk("remind me to take amoxicillin 500 mg every 8 hours for 7 days").text, /Amoxicillin 500 mg/);
  const short = talk("recuérdame tomar amoxicilina 500 mg cada 8 horas por siete días").text, long = talk("recuérdame tomar amoxicilina 500 mg cada 8 horas por diez días").text;
  assert.match(short, /Amoxicilina 500 mg/);
  assert.notEqual(short, long, "seven heard as ten must sound different");
  assert.match(short, /25 de noviembre/);
  assert.match(long, /28 de noviembre/);
});

test("TC-329 amounts and hours stay in one line and the point of \"a. m.\" is not repeated", () => {
  assert.equal(neat("Losartán 50 mg a las 8:00 a. m.."), "Losartán 50\u00A0mg a las 8:00\u00A0a.\u00A0m.");
  assert.equal(neat("850 mgs, 12 % y 8:00 PM"), "850 mgs, 12\u00A0% y 8:00\u00A0PM");
});

test("TC-330 every question about the own data is answered with that data, before and after having it", () => {
  const { session, talk, time } = open();
  const says = (text: string) => neat(talk(text).text).replaceAll("\u00A0", " ");
  const before: [string, string][] = [
    ["¿qué me toca ahora?", "Te toca Losartán 50 mg, 1 tableta, a las 8:00 p. m."],
    ["¿qué tomo hoy?", "Hoy tienes 2 dosis: Losartán 50 mg a las 8:00 p. m.; Metformina 850 mg a las 8:00 p. m."],
    ["¿cómo voy?", texts("es").medi.say.noProgress], ["¿cuántas pastillas me quedan?", "Tienes Losartán 50 mg para 10 días."], ["¿cuántas pastillas de metformina me quedan?", texts("es").medi.say.noStock],
    ["¿ya tomé la metformina?", "Hoy no hay ninguna dosis de Metformina 850 mg anotada."], ["¿ya tomé mis pastillas hoy?", "Hoy llevas 0 de 2 tomadas."], ["¿cuánto fue mi última presión?", texts("es").medi.say.noReading],
  ];
  for (const [question, answer] of before) assert.equal(says(question), answer, question);
  time.now = at(18, 20, 5);
  session.tick();
  assert.equal(says("¿qué me toca ahora?"), "Te toca Losartán 50 mg, 1 tableta, ahora.");
  session.log(session.state().data.doses.find((d) => d.medicationId === "a")!.id, "taken");
  session.addReading({ kind: "pressure", value: 130, lower: 85 });
  session.addReading({ kind: "weight", value: 70 });
  session.addVisit({ at: at(20, 15), doctor: "Doctor Pérez", place: "", questions: [] });
  time.now = at(18, 22);
  session.tick();
  const after: [string, string][] = [
    ["¿ya tomé el losartán?", "Sí. Anotaste Losartán 50 mg a las 8:05 p. m."], ["¿ya tomé mis pastillas hoy?", "Hoy llevas 1 de 2 tomadas."], ["¿cómo voy?", texts("es").medi.say.progress(50)],
  ];
  for (const [question, answer] of after) assert.equal(says(question), answer, question);
  assert.match(says("¿cuándo es mi próxima cita?"), /Doctor Pérez.*20 de noviembre a las 3:00 p. m./);
  assert.match(says("¿cuánto fue mi última presión?"), /130\/85/, "the pressure, although the weight was saved later");
  assert.match(says("¿cuál fue mi último peso?"), /70/);
  assert.equal(says("¿cuál fue mi última glucosa?"), texts("es").medi.say.noReading);
});

test("TC-331 what Medi cannot know is said, never invented", () => {
  const say = texts("es").medi.say, { talk } = open();
  assert.equal(talk("¿puedo tomar chocolate?").text, say.canTakeUnknown);
  assert.equal(talk("¿puedo tomar paracetamol?").text, say.canTakeNone("paracetamol"));
  assert.equal(talk("¿para qué sirve el losartán?").text, say.about("losartán"));
  assert.equal(talk("ayuda").text, say.help);
  assert.equal(talk("gracias").text, say.thanks);
  const empty = open([]);
  assert.deepEqual([empty.talk("ya la tomé").text, empty.talk("¿qué tomo hoy?").text], [say.noMeds, texts("es").today.none]);
  const late = open(MEDS, at(18, 10));
  for (const d of late.session.state().data.doses.slice(0, 1)) assert.ok(late.talk("ya tomé el losartán").change, d.id);
  const wrong = talk("recuérdame tomar amoxicilina 500 mg cada 8 horas por 900 días");
  assert.equal(wrong.change, undefined, "a treatment out of the limits is not offered");
});

test("TC-332 pressure said in a few words, and one that is not possible", () => {
  const pressure = (text: string) => { const c = hear(text); return c.kind === "reading" ? [c.reading.value, c.reading.lower] : c.kind; };
  for (const said of ["mi presión es 12 8", "mi presión fue 12 con 8", "presión doce ocho", "mi presión está en 12/8", "my blood pressure is 12 over 8"]) assert.deepEqual(pressure(said), [120, 80], said);
  assert.deepEqual(pressure("mi presión es 130 85"), [130, 85]);
  assert.deepEqual(pressure("mi presión es 13 con 85"), [130, 85]);
  for (const said of ["mi presión es 80 con 130", "mi presión es 45 con 3"]) assert.notDeepEqual(pressure(said).slice(0, 1), [80], said);
  assert.equal(pressure("mi presión es 130"), "ask");
});

test("TC-333 days and hours in every usual way of saying them", () => {
  const clock = (text: string) => clocksIn(text).map(clockText);
  const cases: [string, string[]][] = [["a las 9 menos cuarto", ["08:45"]], ["a las 10 menos 5", ["09:55"]], ["a las 8 y cuarto", ["08:15"]], ["a medianoche", ["00:00"]], ["at midnight", ["00:00"]], ["at noon", ["12:00"]], ["a la una", ["13:00"]], ["a las 25", []], ["a las 8:75", []]];
  for (const [said, hours] of cases) assert.deepEqual(clock(said), hours, said);
  assert.deepEqual(weekdaysIn("de lunes a viernes"), [1, 2, 3, 4, 5]);
  assert.deepEqual(weekdaysIn("de viernes a domingo"), [0, 5, 6]);
  assert.deepEqual(weekdaysIn("los fines de semana"), [0, 6]);
  const day = (text: string) => dayIn(text, NOW)?.getDate();
  assert.deepEqual(["en 3 dias", "en una semana", "dentro de 2 semanas", "hoy", "el miercoles"].map(day), [21, 25, 2, 18, 25], "Wednesday said on a Wednesday is the next one");
  assert.deepEqual(momentIn("el 31 de febrero a las 8", NOW), { at: null, missing: "day" });
  assert.deepEqual(momentIn("en 2 horas", NOW), { at: at(18, 12) });
  assert.deepEqual(momentIn("en una hora", NOW), { at: at(18, 11) });
  assert.deepEqual(momentIn("en 45 minutos", NOW), { at: at(18, 10, 45) });
  assert.deepEqual(momentIn("a las 9", NOW), { at: at(18, 21) }, "the next time that the clock shows it");
  assert.deepEqual(momentIn("a las 7 am", NOW), { at: at(19, 7) });
  assert.deepEqual(momentIn("a las 3 manana", NOW), { at: at(19, 15) }, "tomorrow, not the dawn");
  assert.deepEqual(momentIn("manana a las 3 de la manana", NOW), { at: at(19, 3) });
});

test("TC-334 Medi asks for each missing piece and joins every kind of answer", () => {
  const { session } = open();
  const after = (first: string, ...rest: string[]) => {
    let command = hear(first);
    for (const answer of rest) { assert.equal(command.kind, "ask", `${first}: ${answer}`); command = complete(command, answer, MEDS, NOW); }
    return command;
  };
  const visit = after("tengo cita con el cardiólogo", "el viernes", "a las 3");
  assert.deepEqual([visit.kind, visit.kind === "visit" && visit.at], ["visit", at(20, 15)]);
  const noDay = after("tengo cita a las 3", "mañana");
  assert.deepEqual(noDay.kind === "visit" && noDay.at, at(19, 15));
  const pressure = after("mi presión es 130", "85");
  assert.deepEqual(pressure.kind === "reading" && pressure.reading, { kind: "pressure", value: 130, lower: 85 });
  const medicine = after("recuérdame tomar amoxicilina 500 mg", "8");
  assert.deepEqual(medicine.kind === "addMedicine" && medicine.draft.times, ["08:00"]);
  const note = reply(hear("recuérdame caminar todos los días a las 6 de la tarde"), session.state(), MEDS);
  assert.ok(note.change?.do === "note" && note.change.daily);
  const unnamed = reply(hear("tengo cita el viernes a las 3"), session.state(), MEDS);
  assert.match(unnamed.text, new RegExp(texts("es").visits.noName));
});

test("TC-335 feelings: the level that was said, several symptoms, and a headache is not counted twice", () => {
  const feeling = (text: string) => { const c = hear(text); return c.kind === "feeling" ? [c.feeling.level, ...c.feeling.symptoms] : c.kind; };
  assert.deepEqual(feeling("me siento muy bien"), [5]);
  assert.deepEqual(feeling("me siento más o menos"), [3]);
  assert.deepEqual(feeling("estoy muy mal"), [1]);
  assert.deepEqual(feeling("me duele la cabeza y tengo náuseas"), [2, "headache", "nausea"]);
  assert.deepEqual(feeling("me duele la rodilla"), [2, "pain"]);
  assert.deepEqual(guess(""), []);
});
