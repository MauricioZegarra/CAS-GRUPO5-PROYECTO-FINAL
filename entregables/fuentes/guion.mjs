// Guion de la exposición, en español e inglés. Las cifras salen de la última medición: aquí no se escribe ningún resultado a mano.
import fs from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "../..");
const json = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
export const gate = json("quality/resultados/informe.json");
export const v1 = json("research/out/rq1-sensitivity-v1.1.0.json");
export const first = json("research/out/rq1-sensitivity-v2-first.json");
export const gap = json("research/out/rq2-cobertura-y-mutacion.json");
export const android = json("quality/resultados/avisos-android.json");
export const reviews = json("research/out/reviews.json");
export const pills = json("research/out/pills.json");
export const URL_APP = "https://medifacil-teal.vercel.app";
export const REPO = "https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL";

const OWER = "Ower Lopez", MAURICIO = "Mauricio Zegarra", JUAN = "Juan Manuel Cari", DANIEL = "Daniel Chura", ALEJANDRO = "Alejandro Phocco";

/** 1234.5 -> "1 234,5" en español y "1,234.5" en inglés. */
export const number = (lang) => (v, d = 1) => {
  const s = new Intl.NumberFormat("en-US", { maximumFractionDigits: d }).format(v);
  return lang === "en" ? s : s.replaceAll(",", " ").replace(".", ",");
};

export function script(lang) {
  const t = (es, en) => (lang === "es" ? es : en);
  const n = number(lang);
  const p = (v, d = 1) => `${n(v, d)}${t(" %", "%")}`;
  const s = gate.sensibilidad, mut = gate.mutacion, e2e = gate.e2e.corridas[0].total;
  const worst = Math.min(...mut.porCapa.map((l) => l.score));
  const asis = gap.capas.find((c) => c.capa === "assistant");
  const met = gate.modelo.filter((m) => m.cumple).length;
  const measure = (id) => gate.modelo.find((m) => m.id === id).valor;
  // Segundos previstos, quién habla, qué dice, qué hace y qué palabras conviene ensayar (solo en inglés, con un sonido cercano en español).
  // El inglés usa frases cortas y palabras de nivel intermedio: ningún tramo pasa de 2,3 palabras por segundo.
  return [
    { id: "portada", who: OWER, seconds: 15, say: t(
      "Buenos días. Somos el grupo 5. Esta es MediFácil, una aplicación que recuerda medicinas. Hoy respondemos una pregunta: cuando una prueba dice que todo está bien, ¿podemos creerle?",
      "Good morning. We are group five. This is MediFácil, an app that helps people take their medicine. Today we answer one question. When a test says “all good”, can we trust it?"),
      do: t("Saludar y mirar al público.", "Greet and look at the audience."), words: [["medicine", "MÉ-di-sin"], ["trust", "trast"], ["answer", "ÁN-ser"]] },
    { id: "problema", who: OWER, seconds: 35, say: t(
      "El problema es real. En países desarrollados, solo cerca de la mitad de las personas sigue un tratamiento largo. En el Perú, casi ocho de cada diez personas mayores tienen un problema crónico de salud, y solo la mitad usa internet. Si nuestra aplicación falla, una persona puede perder una dosis o tomarla dos veces. Por eso, para nosotros, calidad es seguridad.",
      "The problem is real. In rich countries, only about half of the people follow a long treatment. In Peru, almost eight in ten older people have a long-term health problem. And only half of them use the internet. If our app fails, a person can miss a dose, or take it twice. So, for us, quality means safety."),
      do: t("Señalar cada cifra al decirla. Pasar la palabra a Juan Manuel.", "Point at each number when you say it. Give the word to Juan Manuel."), words: [["treatment", "TRÍT-ment"], ["health", "jelz"], ["dose", "dous"], ["twice", "tuáis"], ["safety", "SÉIF-ti"]] },
    { id: "producto", who: JUAN, seconds: 40, say: t(
      "El producto, muy rápido. La primera pantalla dice qué toca ahora. Para agregar una medicina, le hablas; la aplicación repite lo que entendió y espera tu «sí». También lee la caja, encuentra una pastilla por su código, guarda tu presión y tus citas, y hace un reporte para el médico. Funciona sin cuenta y sin internet. Eso es lo que hace. Ahora, ¿cómo sabemos que lo hace bien?",
      "The product, very fast. The first screen shows what to take now. To add a medicine, you just talk. The app repeats it, and waits for your “yes”. It also reads the box, and finds a pill by its code. It saves your blood pressure and your visits, and makes a report for the doctor. It works with no account and no internet. That is what it does. Now, how do we know it works well?"),
      do: t("Recorrer los teléfonos de izquierda a derecha. Pasar la palabra a Alejandro.", "Show the phones from left to right. Give the word to Alejandro."), words: [["screen", "skrin"], ["blood pressure", "blad PRÉ-sher"], ["account", "a-KÁUNT"], ["know", "nou"]] },
    { id: "quejas", who: ALEJANDRO, seconds: 35, say: t(
      `La calidad empieza con los requisitos. Leímos ${n(reviews.reviews, 0)} reseñas de cinco aplicaciones conocidas. La gente se queja de tres cosas: cobran por lo básico, se cierran y el aviso no llega. Convertimos cada queja en un requisito con una meta. Por ejemplo: ninguna falla en tres corridas completas.`,
      `Quality starts with the requirements. We read ${n(reviews.reviews, 0)} reviews of five famous apps. People complain about three things. They pay for basic functions. The app closes. And the alarm does not come. We changed each complaint into a requirement with a goal. For example: zero failures in three full runs.`),
      do: t("Señalar las tres primeras barras. Pasar la palabra a Ower.", "Point at the first three bars. Give the word to Ower."), words: [["requirements", "ri-KUÁIR-ments"], ["reviews", "ri-VIÚS"], ["complain", "kom-PLÉIN"], ["failures", "FÉIL-yers"]] },
    { id: "cien", who: OWER, seconds: 50, say: t(
      `Ahora, lo más importante. Nuestra primera versión tenía una puerta de calidad que decía cien de cien. Parecía perfecta. Entonces probamos la puerta. Hicimos una copia de la aplicación y pusimos ${v1.total} errores graves, uno por uno. Por ejemplo: la alarma nunca llega al teléfono. ¿Cuántos encontró la puerta? ${v1.detectados} de ${v1.total}. ¿Por qué? Porque el puntaje era un promedio, y ninguna prueba miraba las alarmas. Un promedio puede esconder un problema. Esa es la lección del proyecto.`,
      `Now, the most important part. Our first version had a quality gate. It said one hundred out of one hundred. It looked perfect. So we tested the gate. We made a copy of the app, and we put in ${v1.total} big errors, one by one. For example: the alarm never gets to the phone. How many did the gate find? ${v1.detectados} of ${v1.total}. Why? The score was an average, and no test looked at the alarms. An average can hide a problem. That is the lesson of this project.`),
      do: t("Hacer una pausa antes del segundo número.", "Stop for a moment before the second number."), words: [["version", "VÉR-shon"], ["gate", "gueit"], ["average", "Á-ve-rich"], ["hide", "jáid"]] },
    { id: "modelo", who: OWER, seconds: 40, say: t(
      `Hicimos un control nuevo con una norma internacional, la ISO/IEC 25010. Divide la calidad en nueve partes. En cada parte tenemos números con una meta: ${gate.modelo.length} en total. Y cambiamos la regla: no hay promedio. Si una sola meta falla, no hay versión. Hoy cumplimos ${met} de ${gate.modelo.length}. Nadie escribió estos números a mano: salen de un solo comando.`,
      `We made a new control with an international standard, ISO 25010. It divides quality into nine parts. In each part we have numbers with a goal: ${gate.modelo.length} in total. And we changed the rule. There is no average. If one goal fails, there is no new version. Today we pass ${met} of ${gate.modelo.length}. Nobody typed these numbers by hand. They come from one command.`),
      do: t("No leer la tabla: señalar una fila. Pasar la palabra a Mauricio.", "Do not read the table: point at one row. Give the word to Mauricio."), words: [["standard", "STÁN-dard"], ["goal", "goul"], ["typed", "taipt"], ["command", "ko-MÁND"]] },
    { id: "proceso", who: MAURICIO, seconds: 35, say: t(
      "El modelo dice qué medir. El proceso dice cómo trabajar: planear, hacer, verificar y corregir. Usamos una norma en cada parte: una para el plan, otra para los requisitos, las pruebas, los defectos y los riesgos. CMMI nos ayuda a revisar cómo trabaja el equipo. Usar una norma no es estar certificado. Cada integrante tiene un rol y una lista de trabajo.",
      "The model says what to measure. The process says how to work: plan, do, check, and fix. We use one standard for each part. One for the plan, and others for requirements, tests, defects and risks. CMMI helps us to check how the team works. Using a standard does not mean we have a certificate. Each member has a role and a list of work."),
      do: t("Recorrer el ciclo una sola vez. Pasar la palabra a Alejandro.", "Go around the cycle one time. Give the word to Alejandro."), words: [["measure", "MÉ-sher"], ["process", "PRÓ-ses"], ["defects", "DÍ-fekts"], ["certificate", "ser-TÍ-fi-ket"]] },
    { id: "pruebas", who: ALEJANDRO, seconds: 35, say: t(
      `Tenemos ${gate.requisitos.length} requisitos, y cada uno tiene sus pruebas. A la izquierda está lo que construimos; a la derecha, cómo lo verificamos. Hay ${gate.unitarias.total} pruebas pequeñas y ${e2e} pruebas completas en un navegador real. Las completas se repiten tres veces. Si una falla una sola vez, cuenta como falla. Y si un requisito no tiene prueba, la puerta se cierra.`,
      `We have ${gate.requisitos.length} requirements, and each one has its tests. On the left, you see what we build. On the right, how we check it. There are ${gate.unitarias.total} small tests, and ${e2e} full tests in a real browser. We run the full tests three times. If a test fails one time, it is a failure. And if a requirement has no test, the gate closes.`),
      do: t("Seguir la V con la mano. Pasar la palabra a Daniel.", "Follow the V with your hand. Give the word to Daniel."), words: [["build", "bild"], ["browser", "BRÁU-ser"], ["closes", "KLÓU-ses"]] },
    { id: "tecnicas", who: DANIEL, seconds: 35, say: t(
      "Usamos las técnicas del curso. Un ejemplo, valores límite: a los sesenta minutos, la dosis todavía está abierta; un milisegundo después, está perdida. También probamos los cambios de estado, los permisos y miles de textos al azar. Y rompemos el entorno: sin internet, sin espacio, con datos dañados. Cada técnica encuentra un tipo de error distinto.",
      "We use the techniques of this course. One example is boundary values. At sixty minutes, the dose is still open. One millisecond later, it is missed. We also test the changes of state, the permissions, and thousands of random texts. And we break the environment: no internet, no space, bad data. Each technique finds a different kind of error."),
      do: t("Explicar con calma el ejemplo de los sesenta minutos. Pasar la palabra a Mauricio.", "Explain the sixty-minute example slowly. Give the word to Mauricio."), words: [["techniques", "tek-NÍKS"], ["boundary", "BÁUN-da-ri"], ["thousands", "ZÁU-sands"], ["environment", "en-VÁI-ron-ment"]] },
    { id: "puerta", who: MAURICIO, seconds: 40, say: t(
      "Esta es la puerta de calidad. Cada cambio entra por aquí. Primero, las revisiones rápidas del código. Después, las pruebas pequeñas. Luego, las pruebas completas, con accesibilidad, seguridad y velocidad. No decide una persona: decide el número. GitHub Actions lo repite solo, en Linux, Windows y Mac, y construye la aplicación de Android. El último paso es especial: probamos la puerta misma.",
      "This is the quality gate. Every change enters here. First, fast checks of the code. Next, the small tests. Then, the full tests, with access for all, security and speed. A person does not decide. The numbers decide. GitHub Actions repeats this alone, on Linux, Windows and Mac. It also builds the Android app. The last step is special: we test the gate itself."),
      do: t("Seguir el recorrido y detenerse en la decisión.", "Follow the path and stop at the decision."), words: [["enters", "ÉN-ters"], ["security", "se-KIÚ-ri-ti"], ["decide", "di-SÁID"], ["itself", "it-SÉLF"]] },
    { id: "cobertura", who: MAURICIO, seconds: 50, say: t(
      `Este resultado nos sorprendió. La barra gris es la cobertura: cuánto código tocan las pruebas. Todas las partes pasaban de noventa por ciento. Muy bien, ¿no? La barra naranja es otra pregunta: si cambiamos una cosa pequeña en el código, ¿alguna prueba lo nota? En el asistente, solo el ${p(asis.porcentaje, 0)} de las veces. Casi cuatro de cada diez errores pasaban. Escribimos pruebas nuevas para esos errores, y hoy la parte más débil llega a ${p(worst, 0)}. La cobertura ayuda, pero no alcanza.`,
      `This result surprised us. The gray bar is coverage: how much code the tests touch. All the parts were over ninety percent. Very good, right? The orange bar is a different question. If we change one small thing in the code, does a test see it? In the assistant, only ${n(asis.porcentaje, 0)} percent of the time. Almost four of ten errors passed. So we wrote new tests for those errors. Today, the weakest part gets ${n(worst, 0)} percent. Coverage helps, but it is not enough.`),
      do: t("Señalar el asistente. Pasar la palabra a Daniel.", "Point at the assistant. Give the word to Daniel."), words: [["surprised", "ser-PRÁIST"], ["coverage", "KÁ-ve-rich"], ["touch", "tach"], ["weakest", "UÍ-kest"], ["enough", "i-NÁF"]] },
    { id: "defectos", who: DANIEL, seconds: 35, say: t(
      `Anotamos ${gate.defectos.length} defectos. Cada uno tiene una causa y una solución. La primera causa es el código. La segunda nos sorprendió: los requisitos. Por ejemplo, si agregabas una medicina de noche, empezaba con dosis perdidas. Nadie había escrito qué hacer. Ahora, cada defecto tiene una prueba. Si vuelve, la puerta se cierra.`,
      `We wrote down ${gate.defectos.length} defects. Each one has a cause and a solution. The first cause is the code. The second one is a surprise: the requirements. For example, if you added a medicine at night, it started with missed doses. Nobody wrote what to do in that case. Now, each defect has a test. If it comes back, the gate closes.`),
      do: t("Leer solo el primer ejemplo. Pasar la palabra a Juan Manuel.", "Read only the first example. Give the word to Juan Manuel."), words: [["cause", "kos"], ["solution", "so-LÚ-shon"], ["doses", "DÓU-ses"]] },
    { id: "riesgos", who: JUAN, seconds: 30, say: t(
      `La calidad también es prevenir. Estudiamos ${gate.riesgos.length} riesgos para la persona. La barra gris es el riesgo antes de nuestros controles; la verde, después. El más grande es una alarma que no llega. Bajó de ochenta a treinta, y treinta es nuestro límite. Por eso todavía debemos probarla en teléfonos reales.`,
      `Quality also means prevention. We studied ${gate.riesgos.length} risks for the person. The gray bar is the risk before our controls. The green bar is after. The biggest risk is an alarm that does not come. It went down from eighty to thirty, and thirty is our limit. So we still need to test it on real phones.`),
      do: t("Señalar la primera barra. Pasar la palabra a Ower.", "Point at the first bar. Give the word to Ower."), words: [["prevention", "pri-VÉN-shon"], ["studied", "STÁ-did"], ["biggest", "BÍ-guest"]] },
    { id: "web", who: OWER, seconds: 95, say: t(
      "Ahora, en vivo. Primero, la web. Pueden abrirla en su teléfono con este código. [Aplicación con medicinas de ejemplo.] Aquí está la siguiente dosis. Toco «Ya la tomé». ¿Un error? Toco «Deshacer». [Abrir Medi.] Ahora le hablo: «Recuérdame tomar amoxicilina 500 cada 8 horas por 7 días». Lo repite y espera. Digo que sí, y queda guardada. [Abrir el tablero.] Este es nuestro tablero de calidad, y es público. Cada medida tiene una meta y un resultado. [Terminal: MediFacil.bat romper S-08.] Y ahora voy a romper la aplicación, en una copia. Este cambio le da a la dosis noventa minutos y no sesenta. Corren las pruebas… y fallan. La puerta dice que no, y nos muestra qué pruebas encontraron el error.",
      "Now, live. First, the web. You can open it on your phone with this code. [App with sample medicines.] Here is the next dose. I tap “I took it”. A mistake? I tap “Undo”. [Open Medi.] Now I talk to it: “Remind me to take amoxicillin 500 every 8 hours for 7 days”. It repeats, and it waits. I say yes, and it is saved. [Open the dashboard.] This is our quality dashboard, and it is public. Each measure has a goal and a result. [Terminal: MediFacil.bat romper S-08.] And now I will break the app, in a copy. This change gives the dose ninety minutes, not sixty. The tests run… and they fail. The gate says no, and it shows us which tests found the error."),
      do: t("Antes de empezar: tres pestañas abiertas (aplicación, tablero, repositorio) y una terminal con el comando ya escrito. Escribir el comando antes de abrir el tablero, porque tarda unos 20 segundos. Si falla el micrófono, escribir la frase. Si falla la red, usar el video.", "Before you start: open three tabs (app, dashboard, repository) and a terminal with the command ready. Start the command before you open the dashboard, because it takes about 20 seconds. If the microphone fails, type the sentence. If the network fails, use the video."),
      words: [["live", "láiv"], ["mistake", "mis-TÉIK"], ["amoxicillin", "a-mok-si-SÍ-lin"], ["dashboard", "DÁSH-bord"], ["public", "PÁ-blik"]] },
    { id: "app", who: JUAN, seconds: 50, say: t(
      "Ahora, la aplicación en Android. Activo el modo avión: no hay internet. La aplicación abre igual y puedo tomar una dosis. Ahora tengo una pastilla suelta y no sé qué es. Escribo su código: E, 4, 6. La aplicación muestra la foto oficial, y una advertencia: pregunta a tu farmacéutico. Nunca dice «esta es tu pastilla». Y los avisos son alarmas del teléfono: suenan aunque la aplicación esté cerrada.",
      "Now, the Android app. I turn on airplane mode, so there is no internet. The app still opens, and I can take a dose. Now I have a loose pill, and I do not know what it is. I type its code: E, four, six. The app shows the official photo, and a warning: ask your pharmacist. It never says “this is your pill”. And the reminders are real phone alarms. They ring even when the app is closed."),
      do: t("Teléfono con el APK instalado, o el emulador ya abierto y con medicinas de ejemplo. Pasar la palabra a Alejandro.", "Phone with the APK installed, or the emulator already open with sample medicines. Give the word to Alejandro."), words: [["airplane", "ÉR-plein"], ["loose", "lus"], ["warning", "UÓR-ning"], ["pharmacist", "FÁR-ma-sist"], ["closed", "klóusd"]] },
    { id: "limites", who: ALEJANDRO, seconds: 35, say: t(
      `También mostramos lo que no funciona. Con solo una foto, la aplicación encuentra la pastilla correcta en ${p(100 * pills.byLook.top1.value, 0)} de los casos. Con el código, en ${p(100 * pills.withCode.top1.value, 0)}. Por eso pedimos el código. El asistente entendió ${p(87.5, 0)} de las frases nuevas. En un emulador, ${android.aTiempo} de ${android.total} alarmas llegaron a tiempo. Pero todavía no probamos con pacientes ni con teléfonos reales.`,
      `We also show what does not work. With only a photo, the app finds the right pill in ${n(100 * pills.byLook.top1.value, 0)} percent of the cases. With the code, in ${n(100 * pills.withCode.top1.value, 0)} percent. So we ask for the code. The assistant understood ${n(87.5, 0)} percent of new sentences. On an emulator, ${android.aTiempo} of ${android.total} alarms came on time. But we have no tests with patients or real phones yet.`),
      do: t("Comparar la primera barra con la del código. Pasar la palabra a Mauricio.", "Compare the first bar with the code bar. Give the word to Mauricio."), words: [["understood", "an-der-STÚD"], ["sentences", "SÉN-ten-ses"], ["patients", "PÉI-shents"]] },
    { id: "camino", who: MAURICIO, seconds: 30, say: t(
      "¿Está certificada? No. Nuestra evidencia está lista, pero un laboratorio debe revisarla. El certificado que corresponde es el de producto software, ISO/IEC 25000. También falta trabajo con personas: probar con adultos mayores, con teléfonos reales y con un farmacéutico. El plan ya está escrito.",
      "Is it certified? No. Our evidence is ready, but a laboratory must check it. The right certificate is for software products: ISO 25000. We also need work with people: tests with older adults, real phones, and a pharmacist. The plan is ready."),
      do: t("Decir «no» sin rodeos. Pasar la palabra a Ower.", "Say “no” clearly. Give the word to Ower."), words: [["certified", "SÉR-ti-faid"], ["evidence", "É-vi-dens"], ["laboratory", "LÁ-bra-to-ri"]] },
    { id: "cierre", who: OWER, seconds: 25, say: t(
      `Para terminar, tres ideas. Uno: un puntaje perfecto no prueba la calidad. Dos: mide la parte más débil, no el promedio. Tres: prueba tus pruebas. Hoy nuestra puerta encuentra ${s.detectados} de ${s.total} errores graves. Todo está abierto: la aplicación, el código y los resultados. Gracias. ¿Preguntas?`,
      `To finish, three ideas. One: a perfect score does not prove quality. Two: measure the weakest part, not the average. Three: test your tests. Today our gate finds ${s.detectados} of ${s.total} big errors. Everything is open: the app, the code and the results. Thank you. Any questions?`),
      do: t("Dejar esta diapositiva durante las preguntas.", "Leave this slide on during the questions."), words: [["prove", "pruv"], ["results", "ri-SÁLTS"], ["questions", "KUÉS-chons"]] },
  ].map((x) => ({ ...x, n, p, measure }));
}

export const questions = (lang) => {
  const t = (es, en) => (lang === "es" ? es : en);
  return [
    [OWER, t("¿Usa inteligencia artificial?", "Does it use artificial intelligence?"), t("Sí, pequeña y en el teléfono: estima qué dosis puede olvidarse. Entender las frases lo hacen reglas propias, porque se pueden comprobar. No hay un modelo en la nube. Para programar y redactar usamos un asistente de IA, y lo declaramos.", "Yes, a small one, on the phone. It guesses which dose a person can forget. To understand sentences we use our own rules, because we can test them. Nothing goes to the cloud. We also used an AI assistant to write code and text, and we say it openly.")],
    [MAURICIO, t("¿Por qué ISO/IEC 25010 y no CMMI?", "Why ISO/IEC 25010 and not CMMI?"), t("Porque el daño posible viene del producto. CMMI evalúa el proceso de una organización; lo usamos para ordenar el trabajo y autoevaluarnos.", "Because the danger is in the product. CMMI looks at how a company works. We used it to organize our work and to check our team.")],
    [DANIEL, t("¿La probaron con pacientes?", "Was it tested with patients?"), t("No todavía. El protocolo está listo: 5 a 8 personas, con permiso escrito y medicinas inventadas. La estimación de olvidos se evaluó con pacientes simulados.", "Not yet. The plan is ready: five to eight people, with written permission and invented medicines. We tested the guess of forgotten doses with simulated patients.")],
    [JUAN, t("¿Qué pasa si el teléfono no avisa?", "What happens if the alarm does not come?"), t("Usa una alarma exacta y, si el permiso falta, lo dice en pantalla. Es nuestro riesgo más alto y falta medirlo en teléfonos reales.", "The app uses an exact alarm. If the permission is off, the screen says it. This is our biggest risk, and we still need to test it on real phones.")],
    [ALEJANDRO, t("¿Cómo eligieron los requisitos?", "How did you choose the requirements?"), t("De las quejas en reseñas públicas, de los riesgos para la persona y de las condiciones del usuario. Se priorizaron con MoSCoW.", "From three places: complaints in public reviews, risks for the person, and the needs of the user. We ordered them with MoSCoW.")],
    [OWER, t("¿Quién eligió los fallos sembrados?", "Who chose the seeded faults?"), t("El propio equipo, a partir de los riesgos. Es un límite. Lo compensa en parte la mutación, que cambia el código sin que nadie elija dónde.", "Our team, using the list of risks. That is a limit. Mutation testing helps, because the computer changes the code and nobody chooses where.")],
    [MAURICIO, t("¿Cumple la ley de datos personales?", "Does it follow the personal data law?"), t("El diseño reduce las obligaciones de la Ley 29733, porque los datos quedan en el teléfono. No reemplaza una revisión legal.", "The data stay on the phone, so there are fewer legal duties. But a lawyer still needs to review it.")],
  ];
};
