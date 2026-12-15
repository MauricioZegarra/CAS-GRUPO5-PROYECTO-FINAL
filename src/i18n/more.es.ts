// Spanish texts of the functions added in version 2. The type makes a missing or extra text a compile error.
import type { MoreTexts } from "./more.en.ts";

export const moreEs: MoreTexts = {
  clock: (date) => date.toLocaleTimeString("es-PE", { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s/g, " "),
  back: "Volver",
  next: "Siguiente",
  save: "Guardar",
  remove: "Borrar",
  days: { short: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], long: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"] },
  sections: {
    health: { title: "Mi salud", text: "Cómo vas y lo que anotas." },
    more: { title: "Más", text: "Herramientas, familia y ajustes." },
  },
  wizard: {
    step: (n, of) => `Paso ${n} de ${of}`,
    what: { title: "¿Qué medicina es?", hint: "Escribe su nombre", faster: "O hazlo más rápido", scan: "Foto de la caja", paste: "Copiar la receta", speak: "Decirlo en voz alta" },
    look: {
      title: "¿Cómo se ve?", text: "Así la reconocerás de un vistazo.", photos: "Fotos oficiales", none: "No hay fotos oficiales con ese nombre. Usa tu propia foto o un dibujo.",
      own: "Tomar foto de la mía", drawing: "Usar un dibujo", faces: (code) => `Código ${code}`, note: "Fotos de productos de Estados Unidos. La tuya puede verse distinta.", more: "Ver más fotos",
      saved: "Tu foto quedó guardada.", failed: "No se pudo usar esa foto. Prueba con otra.",
    },
    amount: { title: "¿Cuánto tomas cada vez?", less: "Menos", more: "Más", meal: "¿Con comida?", meals: { none: "No importa", before: "Antes de comer", with: "Al comer", after: "Después de comer" } },
    when: {
      title: "¿Cuándo la tomas?", modes: { times: "A horas fijas", hours: "Cada ciertas horas", needed: "Solo cuando la necesito" },
      moments: { "07:00": "Al despertar", "08:00": "Desayuno", "13:00": "Almuerzo", "19:00": "Cena", "22:00": "Al dormir" },
      other: "Otra hora", addTime: "Agregar esta hora", day: "¿Qué días?", every: "Todos los días", some: "Algunos días", gap: "Horas entre una dosis y otra", start: "Primera dosis del día", max: "Como máximo, ¿cuántas en un día?",
    },
    until: { title: "¿Por cuánto tiempo?", always: "Sin fecha de fin", some: "Unos días", how: "¿Cuántos días?", stock: "¿Cuántas tienes en casa?", stockText: "Opcional. Te avisamos antes de que se acaben." },
    summary: { title: "¿Está todo bien?", change: "Cambiar", changeName: (what) => `Cambiar ${what.toLowerCase()}`, rows: { what: "Medicina", look: "Imagen", amount: "Cantidad", when: "Horario", until: "Duración" }, photo: "Foto oficial", own: "Tu foto", drawing: "Dibujo" },
  },
  plan: {
    times: (times) => `A las ${times}`,
    hours: (h) => `Cada ${h} horas`,
    needed: (h, max) => `Solo si la necesitas: cada ${h} horas o más, hasta ${max} al día`,
    everyDay: "Todos los días",
    until: (date) => `Hasta el ${date}`,
    ongoing: "Sin fecha de fin",
    finished: "Tratamiento terminado",
    meals: { before: "Antes de comer", with: "Al comer", after: "Después de comer" },
  },
  need: {
    title: "Cuando las necesites", take: "Tomar una ahora", tooSoon: (time) => `Espera hasta las ${time}`, dayLimit: (time) => `Llegaste al máximo del día. La próxima, desde las ${time}.`,
    left: (n) => (n === 1 ? "Hoy puedes tomar 1 más" : `Hoy puedes tomar ${n} más`),
  },
  day: { also: "También hoy", visit: "Cita médica", done: "Hecho", undone: "Aún no" },
  medicine: {
    info: "Cómo la tomo", home: "En casa", refill: "Compré más", refillText: "¿Cuántas unidades agregaste?", together: "¿Puedo tomarlas juntas?", togetherText: "Compara tus medicinas con sus etiquetas oficiales",
    box: "Ver la caja y su etiqueta", boxText: "Consulta por internet la biblioteca oficial de Estados Unidos. Solo se envía el nombre de la medicina.", boxAsk: "Buscar ahora", boxLoading: "Buscando…",
    boxNone: "No hay fotos con ese nombre.", boxFailed: "No se pudo buscar. Revisa tu internet e inténtalo otra vez.", boxDate: (date) => `Etiqueta del ${date}`, boxOpen: "Leer la etiqueta completa",
  },
  health: {
    today: "¿Cómo te sientes hoy?", levels: ["Muy mal", "Mal", "Regular", "Bien", "Muy bien"], symptoms: "¿Alguna molestia?", felt: "Anotado. Gracias por contarme.",
    symptom: { dizzy: "Mareo", headache: "Dolor de cabeza", nausea: "Náuseas", tired: "Cansancio", sleepless: "Dormí mal", pain: "Dolor", swelling: "Hinchazón", cough: "Tos" },
    measures: "Mis medidas", add: "Anotar", none: "Aún no anotas nada", progress: "Mi progreso", progressText: "Dosis tomadas y olvidadas", visitsNone: "Ninguna cita anotada",
    kinds: { pressure: "Presión", glucose: "Glucosa", weight: "Peso" }, units: { pressure: "mmHg", glucose: "mg/dL", weight: "kg" },
    high: "Número alto", lowNumber: "Número bajo", value: "Valor", bad: "Revisa el número: ese valor no es posible.", saved: "Anotado",
    level: { usual: "En el rango habitual", high: "Por encima de lo habitual", low: "Por debajo de lo habitual", urgent: "Muy lejos de lo habitual" },
    urgent: "Si te sientes mal, busca atención médica ahora.", talk: "Cuéntaselo a tu médico si se repite.",
    sources: {
      pressure: "Límites: 140/90, Organización Mundial de la Salud; 180/120, American Heart Association. Son generales y no reemplazan lo que te dijo tu médico.",
      glucose: "Límites: 70 y 180 mg/dL, American Diabetes Association. Son generales y no reemplazan lo que te dijo tu médico.",
      weight: "Tu médico te dirá cuál es el peso adecuado para ti.",
    },
    chart: (name, n, last) => `${name}: ${n} medidas. La última, ${last}.`, history: "Todas", removeOne: (what) => `Borrar ${what}`,
    compare: (c, i) => `Los días que tomaste todo, tu número alto promedió ${c}. Los otros días, ${i}.`, compareNote: "Describe tus anotaciones; no prueba una causa.",
  },
  visits: {
    title: "Mis citas", text: "Te avisamos un día antes y dos horas antes.", add: "Agregar una cita", who: "¿Con quién?", whoHint: "Cardiología, Dra. Ramos", where: "¿Dónde?", whereHint: "Hospital, piso, consultorio",
    day: "¿Qué día?", hour: "¿A qué hora?", questions: "Lo que quiero preguntar", question: "Escribe una pregunta", addQuestion: "Agregar pregunta", past: "Pasadas", noName: "Cita médica", bad: "Elige un día y una hora que aún no pasen.",
  },
  notes: { title: "Otros recordatorios", text: "Cualquier cosa que no quieras olvidar.", add: "Agregar un recordatorio", what: "¿Qué te recuerdo?", whatHint: "Llamar a mi hija", daily: "Todos los días", none: "Nada anotado. Puedes decir: “recuérdame llamar a mi hija a las 5”." },
  card: {
    title: "Ficha de emergencia", text: "Lo que alguien debe saber si no puedes hablar.", edit: "Llenar mi ficha", name: "Mi nombre completo", blood: "Grupo sanguíneo", allergies: "Alergias", conditions: "Enfermedades", contact: "A quién llamar", phone: "Su teléfono", call: (name) => `Llamar a ${name}`,
    meds: "Medicinas que tomo", qr: "Cualquier cámara lee este código, incluso sin internet.", qrLabel: "Código con la ficha de emergencia", empty: "Sin anotar", heading: "EMERGENCIA",
  },
  family: {
    title: "Mi familia", text: "Envía cómo va tu día a quien te cuida.", send: "Enviar mi día", show: "Mostrar el código", hide: "Ocultar el código", qrLabel: "Código con tu día", private: "El día viaja dentro del enlace: ningún servidor lo guarda. Es una foto de este momento y no se actualiza sola.",
    message: (name) => `${name ? `${name}: así` : "Así"} van mis medicinas hoy:`, viewTitle: (name) => (name ? `Así va ${name}` : "Así va el día"), viewAt: (date) => `Al ${date}`, week: (n) => `${n} % de las dosis de los últimos 7 días`,
    viewNone: "Hoy no hay dosis.", viewOpen: "Usar MediFácil para mis medicinas", sent: "Listo para enviar.", copied: "Enlace copiado. Pégalo en un mensaje.", manual: "Copia este enlace:",
  },
  box: {
    title: "Llenar mi pastillero", text: "Llena la semana de una vez, sin contar de memoria.", take: "Primero saca", units: (n, name) => `${n} de ${name}`, missing: (n) => `Te faltan ${n}`, start: "Empezar a llenar", done: "Tu pastillero está listo", doneText: "Guárdalo lejos de los niños y de la humedad.",
    of: (n, all) => `${n} de ${all}`, put: "Pon aquí", ready: "Listo, la siguiente", none: "No hay tabletas ni cápsulas para esta semana.", part: { morning: "Mañana", afternoon: "Tarde", night: "Noche" },
  },
  finder: {
    title: "¿Qué pastilla es?", text: "Toma una foto de una pastilla suelta y mira a cuáles se parece.", photo: "Tomar la foto", again: "Otra foto", tips: ["Una sola pastilla", "Sobre papel liso", "Con buena luz"], code: "¿Tiene letras o números?", codeHint: "Por ejemplo: L484", codeText: "Es la forma más segura de distinguirlas.",
    reading: "Mirando la foto…", mine: "Entre tus medicinas", mineYes: "La más parecida", mineNo: "Compárala con tus fotos.", others: "Se parece a estas", none: "Ninguna pastilla de la lista coincide. Pregunta a tu farmacéutico.",
    warning: "Muchas pastillas se parecen. Nunca tomes una solo porque la app dice que se parece: confírmala con tu farmacéutico.", more: "Ver más",
    problem: {
      notFound: "No veo una pastilla. Ponla sobre un papel de otro color.", tooSmall: "Está muy lejos. Acerca la cámara.", cut: "Salió cortada. Deja espacio alrededor.", several: "Hay más de una cosa. Deja una sola pastilla.", unclear: "La foto no está clara. Usa más luz y un fondo liso.",
    }, use: "Fotos: Biblioteca Nacional de Medicina de EE. UU.",
  },
  medi: {
    title: "Habla con Medi", short: "Hablar", hello: "Presiona el botón y dime qué necesitas.", press: "Presiona para hablar", listening: "Te escucho…", stop: "Ya está", type: "O escríbelo aquí", send: "Enviar", heard: (text) => `«${text}»`,
    examples: "Puedes decir", samples: ["Ya tomé mi losartán", "Recuérdame tomar ibuprofeno cada 8 horas por 5 días", "Mi presión es 130 con 85", "Cita con el cardiólogo el viernes a las 3", "Recuérdame llamar a mi hija a las 5", "¿Qué me toca ahora?"],
    yes: "Sí, guárdalo", no: "No", change: "Revisar antes", done: "Listo, quedó guardado.", failed: "No se pudo guardar. Revisa el dato e inténtalo otra vez.", cancelled: "Está bien, no guardé nada.", didYouMean: "No te entendí bien. ¿Quisiste decir…?", unknown: "No te entendí. Prueba con una de estas frases.",
    voice: {
      none: "Este navegador no puede escucharte. Escribe lo que necesitas y te respondo igual.", ask: "Para convertir tu voz en texto, este dispositivo usa por internet el servicio de su fabricante. MediFácil no guarda el audio.", accept: "Acepto, usar mi voz", reject: "Prefiero escribir",
      denied: "El micrófono está bloqueado. Permítelo en los ajustes del navegador o del teléfono.", silence: "No escuché nada. Presiona y habla cerca del teléfono.", error: "No se pudo leer la voz. Inténtalo otra vez o escríbelo.", device: "Tu voz se convierte en texto en este dispositivo.",
    },
    ask: { hour: "¿A qué hora?", day: "¿Qué día?", lower: "¿Y el número bajo?", medicine: "¿Qué medicina?", what: "¿Qué te recuerdo?" },
    confirm: {
      dose: (name, time) => `¿Anoto que tomaste ${name}, la de las ${time}?`, need: (name) => `¿Anoto una dosis de ${name} ahora?`, medicine: (name, plan) => `¿Agrego ${name}? ${plan}.`,
      reading: (what) => `¿Anoto ${what}?`, feeling: (what) => `¿Anoto que te sientes así: ${what}?`, visit: (who, when) => `¿Anoto ${who}, ${when}?`, note: (what, when) => `¿Te recuerdo: ${what}, ${when}?`, daily: (time) => `todos los días a las ${time}`,
    },
    say: {
      emergency: "Esto puede ser una emergencia. Llama ahora al 106 (SAMU) o al 116 (bomberos), o ve al hospital más cercano.", call: (n) => `Llamar al ${n}`,
      nextIs: (name, amount, when) => `Te toca ${name}, ${amount}, ${when}.`, now: "ahora", at: (time) => `a las ${time}`, tomorrowAt: (time) => `mañana a las ${time}`, nothing: "Hoy ya no te queda nada por tomar.", noMeds: "Aún no tienes medicinas. Dime una y la agrego.",
      today: (n, list) => `Hoy tienes ${n} dosis: ${list}.`, taken: (name, time) => `Sí. Anotaste ${name} a las ${time}.`, notTaken: (name) => `Hoy no hay ninguna dosis de ${name} anotada.`, takenAll: (done, all) => `Hoy llevas ${done} de ${all} tomadas.`,
      missed: "No tomes doble dosis. Si pasó poco tiempo, aún puedes anotarla en Hoy. Si ya casi toca la siguiente, sigue el prospecto o pregunta a tu farmacéutico.", progress: (n) => `En los últimos 7 días tomaste el ${n} % de tus dosis.`, noProgress: "Todavía no hay dosis para contar.",
      visit: (who, when) => `Tu próxima cita es ${who}, ${when}.`, noVisit: "No tienes ninguna cita anotada.", reading: (what, when) => `La última fue ${what}, ${when}.`, noReading: "No tienes medidas anotadas.",
      stock: (name, days) => `Tienes ${name} para ${days} días.`, noStock: "No sé cuántas te quedan. Anótalo en la página de la medicina.", noDose: "No encontré una dosis para anotar ahora. Búscala en Hoy.",
      canTake: (name, list) => `Las etiquetas oficiales mencionan ${name} junto con ${list}. Pregunta a tu médico o farmacéutico antes de tomarla.`, canTakeNone: (name) => `No encontré ninguna mención entre ${name} y tus medicinas, pero eso no prueba que sea seguro. Pregunta a tu farmacéutico.`, canTakeUnknown: "Esa no está en mi lista, así que no puedo revisarla. Pregunta a tu farmacéutico.",
      about: (name) => `No puedo explicar tratamientos. Tu farmacéutico o la etiqueta oficial de ${name} pueden decirte para qué sirve.`, aboutUnknown: "No puedo explicar tratamientos. Pregunta a tu farmacéutico.", help: "Puedo anotar dosis, agregar medicinas, guardar tu presión, tus citas y recordatorios, y decirte qué sigue.", thanks: "Aquí estoy para lo que necesites.", tooSoon: (name, time) => `Es muy pronto para otra dosis de ${name}. Espera hasta las ${time}.`,
    },
    intents: { logDose: "Ya tomé mi medicina", addMedicine: "Agregar una medicina", reading: "Anotar una medida", visit: "Anotar una cita", note: "Poner un recordatorio", next: "¿Qué me toca ahora?", progress: "¿Cómo voy?", stock: "¿Cuántas me quedan?", feeling: "Decir cómo me siento" },
  },
  print: { button: "Imprimir o guardar en PDF", text: "Una página con tus últimas 4 semanas, tus medidas y tus preguntas.", questions: "Preguntas para la cita", readings: "Medidas", range: (n, min, max) => `${n} medidas, de ${min} a ${max}` },
  menu: {
    tools: "Herramientas", people: "Mi gente", app: "La app", pill: "Foto de una pastilla suelta", report: "Enviar mi progreso", reportText: "Texto, PDF o archivo clínico", reminders: "Avisos de las dosis", remindersText: "Segundo aviso y calendario", look: "Apariencia", lookText: "Tamaño de letra, colores e idioma", data: "Mis datos", dataText: "Copiar, restaurar o borrar", how: "Cómo funciona", howText: "Video corto", about: "Acerca de", aboutText: "Fuentes, límites y calidad", quality: "Ver el tablero de calidad",
  },
};
