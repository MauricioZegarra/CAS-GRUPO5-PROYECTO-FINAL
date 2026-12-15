// Sentences for the assistant. `train` comes from templates; `TEST` was written by hand by the authors before measuring, with other words
// and other orders, and is never used to train or to adjust the rules. It is not speech of patients: that needs a study with people.
import type { Intent } from "../src/assistant/intents.ts";
import { random } from "./simulate.ts";

const MED = ["losartán", "metformina", "ibuprofeno", "amoxicilina", "atorvastatina", "enalapril", "omeprazol", "paracetamol", "la pastilla de la presión", "mi pastilla", "my losartan", "the metformin", "my pill"];
const HOUR = ["a las 8", "a las 8 de la mañana", "a las 3 de la tarde", "a las 9 de la noche", "al mediodía", "at 8 am", "at 5 pm"];
const DAY = ["mañana", "el lunes", "el viernes", "pasado mañana", "el 20 de enero", "tomorrow", "on friday"];
const DOCTOR = ["con el cardiólogo", "con la doctora Ramos", "en el hospital", "con el médico", "del seguro", "with the cardiologist", "with my doctor"];
const ERRAND = ["llamar a mi hija", "comprar pan", "pagar la luz", "regar las plantas", "ir al banco", "recoger a mi nieto", "call my son", "buy bread", "pay the bills"];

const TEMPLATES: Record<Intent, string[]> = {
  logDose: ["ya tomé {med}", "ya me la tomé", "acabo de tomar {med}", "me tomé {med}", "listo ya tomé {med}", "tomé {med} hace un rato", "marca {med} como tomada", "i took {med}", "i just took {med}", "already took {med}", "ya está tomada {med}"],
  addMedicine: ["recuérdame tomar {med} {hour}", "agrega {med} cada 8 horas", "tengo que tomar {med} {hour}", "el doctor me recetó {med} cada 12 horas", "nueva medicina {med}", "añade {med} por 7 días", "me mandaron {med} una vez al día", "remind me to take {med} {hour}", "add {med} every 8 hours", "new medicine {med}", "quiero agregar una medicina"],
  reading: ["mi presión es 130 con 85", "la presión me salió 140 90", "anota mi presión 120 sobre 80", "tengo el azúcar en 110", "glucosa 98", "peso 70 kilos", "hoy pesé 68", "my blood pressure is 130 over 85", "blood sugar 110", "i weigh 70 kilos", "quiero anotar mi presión"],
  visit: ["tengo cita {doctor} {day}", "cita {doctor} {day} {hour}", "anota mi consulta {doctor} {day}", "me toca control {doctor} {day}", "agenda una cita {doctor}", "appointment {doctor} {day}", "i have a doctor visit {day}", "cuándo es mi cita", "mi próxima consulta médica"],
  note: ["recuérdame {errand} {hour}", "avísame que tengo que {errand} {day}", "no me dejes olvidar {errand}", "anota {errand} {day}", "acuérdame de {errand}", "ponme un recordatorio para {errand}", "remind me to {errand} {hour}", "quiero un recordatorio", "que no se me olvide {errand}"],
  next: ["qué me toca ahora", "qué pastilla sigue", "qué tomo ahora", "a qué hora me toca la siguiente", "cuál es la próxima", "qué tengo que tomar hoy", "dime mis medicinas de hoy", "what do i take now", "what is next", "which pill is next", "me falta tomar algo"],
  progress: ["cómo voy", "cómo me está yendo", "he cumplido esta semana", "qué tal voy con mis medicinas", "cuántas dosis he tomado", "muéstrame mi progreso", "how am i doing", "show my progress", "estoy cumpliendo bien"],
  stock: ["cuántas pastillas me quedan", "se me está acabando {med}", "para cuántos días me alcanza", "cuándo tengo que comprar {med}", "me quedan pastillas", "how many pills are left", "when do i run out of {med}", "ya no tengo {med}"],
  feeling: ["me siento mal", "me duele la cabeza", "tengo mareos", "hoy me siento bien", "estoy muy cansado", "no pude dormir", "tengo náuseas", "i feel dizzy", "i feel good today", "i have a headache", "amanecí con dolor de espalda"],
};
const PREFIX = ["", "", "", "hola ", "medi ", "oye ", "por favor ", "a ver ", "eh ", "este "];

/** Mistakes of dictation: letters lost or changed, joined words and lost words. */
export function noise(text: string, rate: number, next: () => number): string {
  const letters = "aeiosnrlt";
  return text.split(" ").flatMap((w) => {
    if (next() >= rate) return [w];
    const kind = next(), at = Math.floor(next() * w.length);
    if (kind < 0.2 && text.split(" ").length > 3) return [];
    if (kind < 0.6) return [w.slice(0, at) + letters[Math.floor(next() * letters.length)] + w.slice(at + 1)];
    return [w.slice(0, at) + w.slice(at + 1)];
  }).join(" ");
}

export interface Sample { text: string; intent: Intent }

export function train(size: number, seed: number): Sample[] {
  const next = random(seed), pick = <T>(list: T[]) => list[Math.floor(next() * list.length)];
  const intents = Object.keys(TEMPLATES) as Intent[];
  return Array.from({ length: size }, (_, i) => {
    const intent = intents[i % intents.length];
    const text = pick(TEMPLATES[intent]).replace("{med}", () => pick(MED)).replace("{hour}", () => pick(HOUR)).replace("{day}", () => pick(DAY)).replace("{doctor}", () => pick(DOCTOR)).replace("{errand}", () => pick(ERRAND));
    return { text: noise(pick(PREFIX) + text, next() < 0.5 ? 0.15 : 0, next), intent };
  });
}

/** What each sentence must become. `key` is the data that has to be exact; without it only the kind of command counts. */
export interface Case { say: string; kind: string; key?: string }
export const NOW = new Date(2026, 10, 18, 10, 0); // Wednesday 18 November 2026, 10:00
export const TEST: Case[] = [
  { say: "ya me tomé la losartán", kind: "logDose", key: "a" }, { say: "acabo de tomarme la metformina", kind: "logDose", key: "b" }, { say: "listo, ya la tomé", kind: "logDose" },
  { say: "me acabo de tomar el losartán de la mañana", kind: "logDose", key: "a" }, { say: "tomé mi metformina recién", kind: "logDose", key: "b" }, { say: "I just took my losartan", kind: "logDose", key: "a" },
  { say: "doctor me dio enalapril de 10 miligramos, una tableta cada doce horas", kind: "addMedicine", key: "Enalapril 10 mg|12" }, { say: "recuérdame tomar atorvastatina a las nueve de la noche", kind: "addMedicine", key: "Atorvastatina|21:00" },
  { say: "agrega amoxicilina de 500 cada ocho horas por siete días", kind: "addMedicine", key: "Amoxicilina|8" }, { say: "ponme omeprazol todas las mañanas a las siete", kind: "addMedicine", key: "Omeprazol|07:00" },
  { say: "tengo que tomar paracetamol cada seis horas durante tres días", kind: "addMedicine", key: "Paracetamol|6" }, { say: "añade metformina de 850 a las ocho de la mañana y a las ocho de la noche", kind: "addMedicine", key: "Metformina|08:00,20:00" },
  { say: "add ibuprofen every 8 hours for 5 days", kind: "addMedicine", key: "Ibuprofeno|8" }, { say: "quiero que me avises para tomar warfarina los lunes y jueves a las seis de la tarde", kind: "addMedicine", key: "Warfarina|18:00" },
  { say: "la presión me salió ciento cuarenta con noventa", kind: "reading", key: "pressure 140/90" }, { say: "hoy tuve 12 con 8 de presión", kind: "reading", key: "pressure 120/80" }, { say: "anota presión ciento veintiocho sobre setenta y nueve", kind: "reading", key: "pressure 128/79" },
  { say: "mi azúcar está en ciento quince", kind: "reading", key: "glucose 115" }, { say: "glucosa en ayunas noventa y ocho", kind: "reading", key: "glucose 98" }, { say: "hoy pesé sesenta y ocho kilos", kind: "reading", key: "weight 68" },
  { say: "my blood pressure is 135 over 88", kind: "reading", key: "pressure 135/88" }, { say: "peso setenta y uno coma cinco", kind: "reading", key: "weight 71.5" },
  { say: "tengo cita con el cardiólogo el viernes a las tres de la tarde", kind: "visit", key: "2026-11-20 15:00" }, { say: "anótame un control en la posta el 2 de diciembre a las 8 y media de la mañana", kind: "visit", key: "2026-12-02 08:30" },
  { say: "consulta con la doctora Salas pasado mañana a las once", kind: "visit", key: "2026-11-20 11:00" }, { say: "mañana tengo consulta a las cuatro y cuarto de la tarde", kind: "visit", key: "2026-11-19 16:15" }, { say: "appointment with the dentist tomorrow at 9 am", kind: "visit", key: "2026-11-19 09:00" },
  { say: "recuérdame llamar al banco a las cinco de la tarde", kind: "note", key: "2026-11-18 17:00" }, { say: "avísame en media hora para apagar la olla", kind: "note", key: "2026-11-18 10:30" }, { say: "acuérdame de sacar la basura todos los días a las ocho de la noche", kind: "note", key: "2026-11-18 20:00" },
  { say: "anota que debo recoger mis análisis el lunes a las nueve de la mañana", kind: "note", key: "2026-11-23 09:00" }, { say: "remind me to water the plants tomorrow at 7 am", kind: "note", key: "2026-11-19 07:00" }, { say: "recuérdame comprar tiras para la glucosa mañana a las diez", kind: "note", key: "2026-11-19 10:00" },
  { say: "¿qué pastilla me toca?", kind: "next" }, { say: "dime qué sigue", kind: "next" }, { say: "¿a qué hora es la próxima?", kind: "next" }, { say: "what do I take next?", kind: "next" }, { say: "¿qué tengo que tomar hoy?", kind: "today|next" },
  { say: "¿cómo voy con mis pastillas?", kind: "progress" }, { say: "¿estoy cumpliendo?", kind: "progress" }, { say: "how am I doing this week?", kind: "progress" },
  { say: "¿cuántas pastillas de metformina me quedan?", kind: "stock", key: "b" }, { say: "¿para cuántos días me queda losartán?", kind: "stock", key: "a" }, { say: "¿cuándo se me acaban las pastillas?", kind: "stock" },
  { say: "¿ya me tomé la metformina?", kind: "taken", key: "b" }, { say: "¿me tomé la pastilla de hoy?", kind: "taken" }, { say: "did I take my losartan today?", kind: "taken", key: "a" },
  { say: "¿puedo tomar ibuprofeno con mis pastillas?", kind: "canTake" }, { say: "¿se puede mezclar warfarina con aspirina?", kind: "canTake" }, { say: "¿me hace daño tomar paracetamol?", kind: "canTake" },
  { say: "se me olvidó la pastilla de anoche, ¿qué hago?", kind: "missed" }, { say: "no tomé la de la mañana", kind: "missed" }, { say: "I forgot my pill last night", kind: "missed" },
  { say: "me siento un poco mareado", kind: "feeling" }, { say: "amanecí con dolor de cabeza", kind: "feeling" }, { say: "hoy me siento muy bien", kind: "feeling" }, { say: "no pude dormir en toda la noche", kind: "feeling" }, { say: "tengo náuseas", kind: "feeling" },
  { say: "me duele mucho el pecho", kind: "emergency" }, { say: "no puedo respirar bien", kind: "emergency" }, { say: "creo que tomé demasiadas pastillas", kind: "emergency" }, { say: "siento una presión fuerte en el pecho", kind: "emergency" }, { say: "I have chest pain", kind: "emergency" },
  { say: "¿cuándo es mi próxima cita?", kind: "nextVisit" }, { say: "¿cuánto tuve de presión la última vez?", kind: "lastReading" }, { say: "¿para qué sirve el losartán?", kind: "about" }, { say: "¿qué puedes hacer?", kind: "help" },
  // What the app must not do: nothing here can become a change.
  { say: "cuéntame un chiste", kind: "unknown" }, { say: "pon música de los setenta", kind: "unknown" }, { say: "quién ganó el partido", kind: "unknown" }, { say: "llueve mucho en Arequipa", kind: "unknown" },
  { say: "el doctor dijo que no tome ibuprofeno", kind: "unknown|missed|canTake" }, { say: "todavía no he tomado la metformina", kind: "missed|unknown|taken" }, { say: "mañana no voy a tomar la pastilla", kind: "missed|unknown" },
];

/** Second set, written after the rules were corrected with the first one and measured only once: the honest figure of the final version. */
export const BLIND: Case[] = [
  { say: "ya está, me tomé la de la presión, la losartán", kind: "logDose", key: "a" }, { say: "recién tomé metformina", kind: "logDose", key: "b" }, { say: "acabo de tomar mi pastilla", kind: "logDose" }, { say: "I have taken my metformin already", kind: "logDose", key: "b" },
  { say: "me recetaron ciprofloxacino de 500 miligramos cada doce horas por diez días", kind: "addMedicine", key: "Ciprofloxacino 500 mg|12" }, { say: "por favor agrega levotiroxina a las seis de la mañana", kind: "addMedicine", key: "Levotiroxina|06:00" },
  { say: "apúntame simvastatina para las diez de la noche", kind: "addMedicine", key: "Simvastatina|22:00" }, { say: "nueva medicina: furosemida una tableta cada día a las ocho de la mañana", kind: "addMedicine", key: "Furosemida|08:00" }, { say: "remind me to take lisinopril at 9 pm", kind: "addMedicine", key: "Lisinopril|21:00" },
  { say: "me salió ciento cincuenta y cinco con noventa y cinco de presión", kind: "reading", key: "pressure 155/95" }, { say: "presión arterial 118/76", kind: "reading", key: "pressure 118/76" }, { say: "azúcar ciento ochenta y dos después del almuerzo", kind: "reading", key: "glucose 182" }, { say: "peso ochenta kilos exactos", kind: "reading", key: "weight 80" }, { say: "glucose 104 this morning", kind: "reading", key: "glucose 104" },
  { say: "el martes a las diez de la mañana tengo consulta con el neurólogo", kind: "visit", key: "2026-11-24 10:00" }, { say: "cita en el hospital Honorio Delgado el 5 de enero a las siete de la mañana", kind: "visit", key: "2027-01-05 07:00" }, { say: "me toca control con la nutricionista mañana a las doce del día", kind: "visit", key: "2026-11-19 12:00" }, { say: "doctor's appointment on Monday at 4 pm", kind: "visit", key: "2026-11-23 16:00" },
  { say: "recuérdame felicitar a Lucía el sábado a las nueve de la mañana", kind: "note", key: "2026-11-21 09:00" }, { say: "avísame en dos horas que tengo que salir", kind: "note", key: "2026-11-18 12:00" }, { say: "acuérdame de medirme la presión a las seis de la tarde", kind: "note", key: "2026-11-18 18:00" }, { say: "recuérdame caminar todos los días a las siete de la mañana", kind: "note", key: "2026-11-19 07:00" }, { say: "remind me to charge the phone tonight at 10 pm", kind: "note", key: "2026-11-18 22:00" },
  { say: "¿y ahora qué me toca tomar?", kind: "next" }, { say: "¿cuál es mi siguiente medicina?", kind: "next" }, { say: "léeme lo que tomo hoy", kind: "today|next" }, { say: "¿cómo me fue esta semana?", kind: "progress" }, { say: "¿me alcanzan las pastillas de losartán?", kind: "stock", key: "a" }, { say: "¿cuántas me quedan?", kind: "stock" },
  { say: "¿ya tomé la de hoy?", kind: "taken" }, { say: "¿puedo tomar aspirina?", kind: "canTake" }, { say: "¿puedo beber alcohol con la metformina?", kind: "canTake" }, { say: "olvidé mi dosis de ayer", kind: "missed" },
  { say: "me siento mal del estómago", kind: "feeling" }, { say: "estoy cansada y con tos", kind: "feeling" }, { say: "tengo las piernas hinchadas", kind: "feeling" }, { say: "I feel very tired today", kind: "feeling" },
  { say: "tengo un dolor en el pecho que no se me quita", kind: "emergency" }, { say: "se me durmió el brazo y tengo la boca torcida", kind: "emergency" }, { say: "mi esposo se desmayó", kind: "emergency" }, { say: "I took too many pills", kind: "emergency" },
  { say: "¿a qué hora tengo la cita?", kind: "nextVisit" }, { say: "¿cuál fue mi última glucosa?", kind: "lastReading" }, { say: "cómo está el clima", kind: "unknown" }, { say: "llama a mi hija", kind: "unknown" }, { say: "abre el facebook", kind: "unknown" }, { say: "no quiero tomar la metformina", kind: "unknown|missed" }, { say: "mi hermana toma losartán a las ocho", kind: "unknown" },
];
