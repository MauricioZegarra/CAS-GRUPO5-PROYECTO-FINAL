// MediFácil - Every text of the app in English and Spanish (RF-09)
// `es` has the type of `en`, so a missing or extra text is a compile error.

export type Lang = "en" | "es";
export const LANGS: Lang[] = ["en", "es"];

const en = {
  locale: "en-US",
  tagline: "Your medicines, always on time",
  loading: "Preparing your schedule…",
  intro: {
    remind: "Reminders at each dose time",
    log: "Log every dose with one tap",
    report: "Adherence report for your doctor",
    language: "Language",
    appearance: "Appearance",
    day: "Day",
    night: "Night",
    explore: "Explore the app",
    again: "View introduction",
  },
  header: {
    toDay: "Change to day mode",
    toNight: "Change to night mode",
    toOtherLanguage: "Cambiar a español",
  },
  tabs: { today: "Today", add: "Add", history: "History" },
  status: { pending: "Pending", taken: "Taken", skipped: "Skipped", missed: "Missed" },
  disclaimer: "MediFácil only organizes the data you enter. It does not diagnose or prescribe.",
  loadSamples: "Load sample medicines",
  today: {
    welcome: "Welcome to MediFácil",
    welcomeText: "Add your first medicine and we will remind you at each dose time.",
    add: "ADD A MEDICINE",
    undo: "UNDO",
    undoHint: "Returns the dose to pending",
    marked: (name: string, status: "taken" | "skipped") => `${name} marked as ${status}.`,
    due: "Time for your medicine",
    next: "Next dose",
    postponed: (n: number, max: number) => `Postponed ${n} of ${max} times`,
    take: "I TOOK IT",
    snooze: (min: number) => `Remind me in ${min} min`,
    skip: "Skip this dose",
    allDone: "All doses are logged. Well done!",
    title: "Today",
    none: "No doses scheduled today.",
  },
  add: {
    title: "Add a medicine",
    save: "SAVE MEDICINE",
    fields: {
      name: { label: "Medicine name", hint: "e.g. Amoxicillin" },
      doseAmount: { label: "Dose amount", hint: "e.g. 1" },
      doseUnit: { label: "Unit", hint: "tablet, capsule, ml" },
      firstDoseTime: { label: "First dose time (HH:mm)", hint: "08:00" },
      everyHours: { label: "Every how many hours", hint: "1 to 24" },
      durationDays: { label: "For how many days", hint: "1 to 365" },
    },
  },
  errors: {
    nameShort: "Name must have at least 2 characters",
    nameLong: "Name must have at most 60 characters",
    doseZero: "Dose amount must be greater than 0",
    doseHigh: "Dose amount must be 1000 or less",
    unitLong: "Unit must have at most 20 characters",
    time: "First dose time must use HH:mm",
    hours: "Frequency must be between 1 and 24 hours",
    days: "Duration must be between 1 and 365 days",
  },
  history: {
    adherence: "Adherence",
    formula: "taken doses / doses that were due",
    medicines: "My medicines",
    noMedicines: "No medicines yet.",
    plan: (hours: number, days: number, from: string) => `every ${hours} h • ${days} days • from ${from}`,
    barLabel: (name: string, rate: number) => `${name} adherence ${rate} percent`,
    removeQuestion: (name: string) => `Remove ${name} and all its doses?`,
    cancel: "Cancel",
    confirm: "Yes, remove",
    remove: "Remove",
    removeHint: "Asks for confirmation first",
    reportTitle: "Report for my doctor",
    reportText: (days: number) => `Adherence of the last ${days} days, ready to send by any messaging app.`,
    viewReport: "View report",
    hideReport: "Hide report",
    share: "SHARE REPORT",
    shared: "Report ready to send.",
    copied: "Report copied. Paste it in a message to your doctor.",
    manual: "Select the report text and copy it.",
    doses: "Dose history",
    noDoses: "Your logged doses will appear here.",
    local: "data stored only on this device",
  },
  report: {
    title: "MediFácil - Medication adherence report",
    period: (from: string, to: string, days: number) => `Period: ${from} to ${to} (${days} days)`,
    overall: (rate: number, taken: number, skipped: number, missed: number) =>
      `Overall adherence: ${rate}% (taken ${taken}, skipped ${skipped}, missed ${missed})`,
    byMedicine: "By medicine:",
    noDoses: "- No doses were due in this period.",
    medicine: (name: string, rate: number, taken: number, due: number) => `- ${name}: ${rate}% (${taken} of ${due} doses)`,
    notTaken: "Doses not taken:",
    none: "- None. Every due dose was taken.",
    unknown: "Unknown medicine",
    status: { skipped: "skipped", missed: "missed" },
    disclaimer: "Data entered by the patient. MediFácil does not diagnose or prescribe.",
  },
  reminder: { title: "Time for your medicine", channel: "Medication reminders" },
};

export type Texts = typeof en;

const es: Texts = {
  locale: "es-PE",
  tagline: "Tus medicinas, siempre a tiempo",
  loading: "Preparando tu calendario…",
  intro: {
    remind: "Recordatorios en cada hora de dosis",
    log: "Registra cada dosis con un toque",
    report: "Reporte de adherencia para tu médico",
    language: "Idioma",
    appearance: "Apariencia",
    day: "Día",
    night: "Noche",
    explore: "Explorar la app",
    again: "Ver introducción",
  },
  header: {
    toDay: "Cambiar a modo día",
    toNight: "Cambiar a modo noche",
    toOtherLanguage: "Change to English",
  },
  tabs: { today: "Hoy", add: "Agregar", history: "Historial" },
  status: { pending: "Pendiente", taken: "Tomada", skipped: "Omitida", missed: "Perdida" },
  disclaimer: "MediFácil solo organiza los datos que ingresas. No diagnostica ni receta.",
  loadSamples: "Cargar medicinas de ejemplo",
  today: {
    welcome: "Te damos la bienvenida",
    welcomeText: "Agrega tu primera medicina y te avisaremos en cada hora de dosis.",
    add: "AGREGAR MEDICINA",
    undo: "DESHACER",
    undoHint: "Devuelve la dosis a pendiente",
    marked: (name, status) => `${name}: dosis ${status === "taken" ? "tomada" : "omitida"}.`,
    due: "Hora de tu medicina",
    next: "Próxima dosis",
    postponed: (n, max) => `Pospuesta ${n} de ${max} veces`,
    take: "YA LA TOMÉ",
    snooze: (min) => `Recordarme en ${min} min`,
    skip: "Omitir esta dosis",
    allDone: "Registraste todas tus dosis. ¡Muy bien!",
    title: "Hoy",
    none: "No hay dosis programadas para hoy.",
  },
  add: {
    title: "Agregar una medicina",
    save: "GUARDAR MEDICINA",
    fields: {
      name: { label: "Nombre de la medicina", hint: "ej. Amoxicilina" },
      doseAmount: { label: "Cantidad por dosis", hint: "ej. 1" },
      doseUnit: { label: "Unidad", hint: "tableta, cápsula, ml" },
      firstDoseTime: { label: "Hora de la primera dosis (HH:mm)", hint: "08:00" },
      everyHours: { label: "Cada cuántas horas", hint: "1 a 24" },
      durationDays: { label: "Durante cuántos días", hint: "1 a 365" },
    },
  },
  errors: {
    nameShort: "El nombre debe tener al menos 2 caracteres",
    nameLong: "El nombre debe tener como máximo 60 caracteres",
    doseZero: "La cantidad debe ser mayor que 0",
    doseHigh: "La cantidad debe ser 1000 o menos",
    unitLong: "La unidad debe tener como máximo 20 caracteres",
    time: "La hora de la primera dosis debe usar HH:mm",
    hours: "La frecuencia debe estar entre 1 y 24 horas",
    days: "La duración debe estar entre 1 y 365 días",
  },
  history: {
    adherence: "Adherencia",
    formula: "dosis tomadas / dosis que correspondían",
    medicines: "Mis medicinas",
    noMedicines: "Aún no hay medicinas.",
    plan: (hours, days, from) => `cada ${hours} h • ${days} días • desde ${from}`,
    barLabel: (name, rate) => `Adherencia de ${name}: ${rate} por ciento`,
    removeQuestion: (name) => `¿Eliminar ${name} y todas sus dosis?`,
    cancel: "Cancelar",
    confirm: "Sí, eliminar",
    remove: "Eliminar",
    removeHint: "Pide confirmación antes de eliminar",
    reportTitle: "Reporte para mi médico",
    reportText: (days) => `Adherencia de los últimos ${days} días, lista para enviar por cualquier app de mensajes.`,
    viewReport: "Ver reporte",
    hideReport: "Ocultar reporte",
    share: "COMPARTIR REPORTE",
    shared: "Reporte listo para enviar.",
    copied: "Reporte copiado. Pégalo en un mensaje para tu médico.",
    manual: "Selecciona el texto del reporte y cópialo.",
    doses: "Historial de dosis",
    noDoses: "Aquí aparecerán las dosis que registres.",
    local: "datos guardados solo en este dispositivo",
  },
  report: {
    title: "MediFácil - Reporte de adherencia a la medicación",
    period: (from, to, days) => `Periodo: ${from} al ${to} (${days} días)`,
    overall: (rate, taken, skipped, missed) =>
      `Adherencia general: ${rate}% (tomadas ${taken}, omitidas ${skipped}, perdidas ${missed})`,
    byMedicine: "Por medicina:",
    noDoses: "- No correspondía ninguna dosis en este periodo.",
    medicine: (name, rate, taken, due) => `- ${name}: ${rate}% (${taken} de ${due} dosis)`,
    notTaken: "Dosis no tomadas:",
    none: "- Ninguna. Se tomaron todas las dosis que correspondían.",
    unknown: "Medicina desconocida",
    status: { skipped: "omitida", missed: "perdida" },
    disclaimer: "Datos ingresados por el paciente. MediFácil no diagnostica ni receta.",
  },
  reminder: { title: "Hora de tu medicina", channel: "Recordatorios de medicinas" },
};

const ALL: Record<Lang, Texts> = { en, es };

/** The texts of one language. */
export const texts = (lang: Lang): Texts => ALL[lang];

/** Common units in both languages. A unit that is not here is shown as the user typed it. */
const UNITS: [en: string, es: string][] = [
  ["tablet", "tableta"], ["capsule", "cápsula"], ["drops", "gotas"], ["drop", "gota"],
  ["spoon", "cucharada"], ["puff", "inhalación"], ["sachet", "sobre"],
];

/** Shows a common unit in the chosen language: "tablet" <-> "tableta". */
export function localizeUnit(unit: string, lang: Lang): string {
  const pair = UNITS.find((p) => p.includes(unit.trim().toLowerCase()));
  if (!pair) return unit;
  return lang === "es" ? pair[1] : pair[0];
}
