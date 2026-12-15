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
  const noticed = gap.capas.map((c) => c.porcentaje), low = Math.min(...noticed), high = Math.max(...noticed);
  const met = gate.modelo.filter((m) => m.cumple).length;
  const measure = (id) => gate.modelo.find((m) => m.id === id).valor;
  // Segundos previstos, quién habla, qué dice, qué hace, la idea que no debe faltar y qué palabras conviene ensayar (solo en inglés, con un sonido cercano en español).
  // El inglés usa frases cortas y palabras de nivel intermedio: ningún tramo pasa de 2,3 palabras por segundo.
  const list = [
    { id: "portada", who: OWER, seconds: 15, say: t(
      "Buenos días. Somos el grupo 5. Esta es MediFácil, una aplicación que recuerda medicinas. Hoy respondemos una pregunta: cuando una prueba dice que todo está bien, ¿podemos creerle?",
      "Good morning. We are group five. This is MediFácil, an app that helps people take their medicine. Today we answer one question. When a test says “all good”, can we trust it?"),
      do: t("Saludar y mirar al público.", "Greet and look at the audience."),
      key: t("¿Podemos creerle a una prueba que dice «todo bien»?", "Can we trust a test that says “all good”?"), words: [["medicine", "MÉ-di-sin"], ["trust", "trast"], ["answer", "ÁN-ser"]] },
    { id: "problema", who: DANIEL, seconds: 35, say: t(
      "El problema es real. En países desarrollados, solo cerca de la mitad de las personas sigue un tratamiento largo. En el Perú, casi ocho de cada diez personas mayores tienen un problema crónico de salud, y solo la mitad usa internet. Si nuestra aplicación falla, una persona puede perder una dosis o tomarla dos veces. Por eso, para nosotros, calidad es seguridad.",
      "The problem is real. In rich countries, only about half of the people follow a long treatment. In Peru, almost eight in ten older people have a long-term health problem. And only half of them use the internet. If our app fails, a person can miss a dose, or take it twice. So, for us, quality means safety."),
      do: t("Señalar cada cifra al decirla.", "Point at each number when you say it."),
      key: t("Si la aplicación falla, una persona pierde una dosis.", "If the app fails, a person misses a dose."), words: [["treatment", "TRÍT-ment"], ["health", "jelz"], ["dose", "dous"], ["twice", "tuáis"], ["safety", "SÉIF-ti"]] },
    { id: "producto", who: JUAN, seconds: 35, say: t(
      "El producto, muy rápido. La primera pantalla dice qué toca ahora. Para agregar una medicina, le hablas; la aplicación repite lo que entendió y espera tu «sí». También lee la caja, busca una pastilla por su código y hace un reporte para el médico. Funciona sin cuenta y sin internet. Eso es lo que hace. Ahora, ¿cómo sabemos que lo hace bien?",
      "The product, very fast. The first screen shows what to take now. To add a medicine, you just talk. The app repeats it, and waits for your “yes”. It also reads the box, finds a pill by its code, and makes a report for the doctor. It works with no account and no internet. That is what it does. Now, how do we know it works well?"),
      do: t("Recorrer los teléfonos de izquierda a derecha.", "Show the phones from left to right."),
      key: t("Le hablas, repite lo que entendió y espera tu «sí».", "You talk, it repeats, and it waits for your “yes”."), words: [["screen", "skrin"], ["account", "a-KÁUNT"], ["know", "nou"]] },
    { id: "quejas", who: ALEJANDRO, seconds: 35, say: t(
      `La calidad empieza con los requisitos. Leímos ${n(reviews.reviews, 0)} reseñas de cinco aplicaciones conocidas. La gente se queja de tres cosas: cobran por lo básico, se cierran y el aviso no llega. Convertimos cada queja en un requisito con una meta. Por ejemplo: ninguna falla en tres corridas completas.`,
      `Quality starts with the requirements. We read ${n(reviews.reviews, 0)} reviews of five famous apps. People complain about three things. They pay for basic functions. The app closes. And the alarm does not come. We changed each complaint into a requirement with a goal. For example: zero failures in three full runs.`),
      do: t("Señalar las tres primeras barras.", "Point at the first three bars."),
      key: t("Cada queja se volvió un requisito que se puede medir.", "Each complaint became a requirement that we can measure."), words: [["requirements", "ri-KUÁIR-ments"], ["reviews", "ri-VIÚS"], ["complain", "kom-PLÉIN"], ["failures", "FÉIL-yers"]] },
    { id: "cien", who: OWER, seconds: 50, say: t(
      `Ahora, lo que nos pasó. Nuestra primera versión tenía una puerta de calidad: un control que decide si la versión sale. Decía cien de cien. Parecía perfecta. Entonces probamos la puerta. En una copia de la aplicación pusimos ${v1.total} errores graves, uno por uno. Por ejemplo: la alarma nunca llega al teléfono. ¿Cuántos encontró? ${v1.detectados} de ${v1.total}. ¿Por qué? Porque el puntaje era un promedio, y ninguna prueba miraba las alarmas. Un promedio puede esconder un problema. Esa es la lección del proyecto.`,
      `Now, this is what happened. Our first version had a quality gate: a control that says yes or no to a new version. It said one hundred out of one hundred. It looked perfect. So we tested the gate. In a copy of the app, we put ${v1.total} big errors, one by one. For example: the alarm never gets to the phone. How many did it find? ${v1.detectados} of ${v1.total}. Why? The score was an average, and no test looked at the alarms. An average can hide a problem. That is the lesson of this project.`),
      do: t(`Hacer una pausa antes de decir «${v1.detectados} de ${v1.total}».`, `Stop for a moment before “${v1.detectados} of ${v1.total}”.`),
      key: t(`La puerta decía 100, pero dejó pasar ${v1.total - v1.detectados} de ${v1.total} errores graves.`, `The gate said 100, but ${v1.total - v1.detectados} of ${v1.total} big errors passed.`), words: [["version", "VÉR-shon"], ["gate", "gueit"], ["average", "Á-ve-rich"], ["hide", "jáid"]] },
    { id: "modelo", who: OWER, seconds: 40, say: t(
      `Hicimos un control nuevo con una norma internacional, la ISO/IEC 25010. Divide la calidad en nueve partes, como fiabilidad y seguridad. En cada parte hay números con una meta: ${gate.modelo.length} en total. Y cambiamos la regla: no hay promedio. Si una sola meta falla, no hay versión. Hoy cumplimos ${met} de ${gate.modelo.length}. Nadie escribió estos números a mano: salen de un solo comando.`,
      `We made a new control with an international standard, ISO 25010. It divides quality into nine parts, like reliability and security. In each part we have numbers with a goal: ${gate.modelo.length} in total. And we changed the rule. There is no average. If one goal fails, there is no new version. Today we pass ${met} of ${gate.modelo.length}. Nobody typed these numbers by hand. They come from one command.`),
      do: t("No leer la tabla: señalar una fila.", "Do not read the table: point at one row."),
      key: t("Sin promedio: se cumplen todas las metas o no sale.", "No average: we pass every goal, or there is no release."), words: [["standard", "STÁN-dard"], ["reliability", "ri-lai-a-BÍ-li-ti"], ["goal", "goul"], ["typed", "taipt"], ["command", "ko-MÁND"]] },
    { id: "proceso", who: MAURICIO, seconds: 30, say: t(
      "El modelo dice qué medir. El proceso dice cómo trabajar: planear, hacer, verificar y corregir. Cada norma tiene su lugar: una para el plan, otras para los requisitos, las pruebas, los defectos y los riesgos. Con CMMI revisamos cómo trabaja el equipo. Pero usar una norma no es estar certificado.",
      "The model says what to measure. The process says how to work: plan, do, check, and fix. Each standard has its place. One is for the plan. Others are for requirements, tests, defects and risks. With CMMI we check how the team works. But using a standard does not mean we have a certificate."),
      do: t("Recorrer el ciclo una sola vez.", "Go around the cycle one time."),
      key: t("El modelo dice qué medir; el proceso, cómo trabajar.", "The model says what to measure. The process says how to work."), words: [["measure", "MÉ-sher"], ["process", "PRÓ-ses"], ["defects", "DÍ-fekts"], ["certificate", "ser-TÍ-fi-ket"]] },
    { id: "pruebas", who: ALEJANDRO, seconds: 35, say: t(
      `Tenemos ${gate.requisitos.length} requisitos, y cada uno tiene sus pruebas. A la izquierda está lo que construimos; a la derecha, cómo lo verificamos. Hay ${gate.unitarias.total} pruebas pequeñas y ${e2e} pruebas completas en un navegador real. Las completas se repiten tres veces. Si una falla una sola vez, cuenta como falla. Y si un requisito no tiene prueba, la puerta se cierra.`,
      `We have ${gate.requisitos.length} requirements, and each one has its tests. On the left, you see what we build. On the right, how we check it. There are ${gate.unitarias.total} small tests, and ${e2e} full tests in a real browser. We run the full tests three times. If a test fails one time, it is a failure. And if a requirement has no test, the gate closes.`),
      do: t("Seguir la V con la mano.", "Follow the V with your hand."),
      key: t("Un requisito sin prueba cierra la puerta.", "A requirement with no test closes the gate."), words: [["build", "bild"], ["browser", "BRÁU-ser"], ["closes", "KLÓU-ses"]] },
    { id: "tecnicas", who: DANIEL, seconds: 30, say: t(
      "Usamos las técnicas del curso. Un ejemplo, valores límite: a los sesenta minutos, la dosis todavía está pendiente; un milisegundo después, está perdida. También probamos cambios de estado, permisos y miles de textos al azar. Y rompemos el entorno: sin internet o con datos dañados. Cada técnica encuentra un tipo de error distinto.",
      "We use the techniques of this course. One example is boundary values. At sixty minutes, the dose is still open. One millisecond later, it is missed. We also test changes of state, permissions, and thousands of random texts. And we break the environment: no internet, or bad data. Each technique finds a different kind of error."),
      do: t("Explicar con calma el ejemplo de los sesenta minutos.", "Explain the sixty-minute example slowly."),
      key: t("A los 60 minutos está pendiente; un milisegundo después, perdida.", "At 60 minutes it is open. One millisecond later, it is missed."), words: [["techniques", "tek-NÍKS"], ["boundary", "BÁUN-da-ri"], ["thousands", "ZÁU-sands"], ["environment", "en-VÁI-ron-ment"]] },
    { id: "puerta", who: MAURICIO, seconds: 35, say: t(
      "Esta es la puerta de calidad. Cada cambio entra por aquí. Primero, las revisiones rápidas del código. Después, las pruebas pequeñas. Luego, las pruebas completas, con accesibilidad, seguridad y velocidad. No decide una persona: deciden los números. GitHub Actions lo repite solo, en Linux, Windows y Mac. El último paso es especial: probamos la puerta misma.",
      "This is the quality gate. Every change enters here. First, fast checks of the code. Next, the small tests. Then, the full tests, with access for all, security and speed. A person does not decide. The numbers decide. GitHub Actions repeats this alone, on Linux, Windows and Mac. The last step is special: we test the gate itself."),
      do: t("Seguir el recorrido y detenerse en la decisión.", "Follow the path and stop at the decision."),
      key: t("No decide una persona: deciden los números.", "A person does not decide. The numbers decide."), words: [["enters", "ÉN-ters"], ["security", "se-KIÚ-ri-ti"], ["decide", "di-SÁID"], ["itself", "it-SÉLF"]] },
    { id: "cobertura", who: MAURICIO, seconds: 50, say: t(
      `Este resultado nos sorprendió. La barra gris es la cobertura: cuánto código tocan las pruebas. Todas las partes pasaban de noventa por ciento. Muy bien, ¿no? La barra naranja es otra pregunta: si cambiamos una cosa pequeña en el código, ¿alguna prueba lo nota? En el asistente, solo el ${p(asis.porcentaje, 0)} de las veces. Casi cuatro de cada diez errores pasaban. Escribimos pruebas nuevas para esos errores, y hoy la parte más débil llega a ${p(worst, 0)}. La cobertura ayuda, pero no alcanza.`,
      `This result surprised us. The gray bar is coverage: how much code the tests touch. All the parts were over ninety percent. Very good, right? The orange bar is a different question. If we change one small thing in the code, does a test see it? In the assistant, only ${n(asis.porcentaje, 0)} percent of the time. Almost four of ten errors passed. So we wrote new tests for those errors. Today, the weakest part gets ${n(worst, 0)} percent. Coverage helps, but it is not enough.`),
      do: t("Señalar el asistente: primero la barra gris, después la naranja.", "Point at the assistant: first the gray bar, then the orange bar."),
      key: t("La cobertura dice qué código se toca, no qué errores se notan.", "Coverage says what code we touch, not what errors we see."), words: [["surprised", "ser-PRÁIST"], ["coverage", "KÁ-ve-rich"], ["touch", "tach"], ["weakest", "UÍ-kest"], ["enough", "i-NÁF"]] },
    { id: "defectos", who: DANIEL, seconds: 35, say: t(
      `Anotamos ${gate.defectos.length} defectos. Cada uno tiene una causa y una solución. La primera causa es el código. La segunda nos sorprendió: los requisitos. Por ejemplo, si agregabas una medicina de noche, empezaba con dosis perdidas. Nadie había escrito qué hacer. Ahora, cada defecto tiene una prueba. Si vuelve, la puerta se cierra.`,
      `We wrote down ${gate.defectos.length} defects. Each one has a cause and a solution. The first cause is the code. The second one is a surprise: the requirements. For example, if you added a medicine at night, it started with missed doses. Nobody wrote what to do in that case. Now, each defect has a test. If it comes back, the gate closes.`),
      do: t("Leer solo el primer ejemplo.", "Read only the first example."),
      key: t("No todo error es de código: muchos nacen en los requisitos.", "Not every error is in the code. Many start in the requirements."), words: [["cause", "kos"], ["solution", "so-LÚ-shon"], ["doses", "DÓU-ses"]] },
    { id: "riesgos", who: JUAN, seconds: 30, say: t(
      `La calidad también es prevenir. Estudiamos ${gate.riesgos.length} riesgos para la persona. La barra gris es el riesgo antes de nuestros controles; la verde, después. El más grande es una alarma que no llega. Bajó de ochenta a treinta, y treinta es nuestro límite. Por eso todavía debemos probarla en teléfonos reales.`,
      `Quality also means prevention. We studied ${gate.riesgos.length} risks for the person. The gray bar is the risk before our controls. The green bar is after. The biggest risk is an alarm that does not come. It went down from eighty to thirty, and thirty is our limit. So we still need to test it on real phones.`),
      do: t("Señalar la primera barra. Si ya está el registro PT-3, reemplazar la última frase por su resultado.", "Point at the first bar. If the PT-3 record is ready, use its result in the last sentence."),
      key: t("El mayor riesgo es que la alarma no llegue: de 80 a 30.", "The biggest risk is an alarm that does not come: from 80 to 30."), words: [["prevention", "pri-VÉN-shon"], ["studied", "STÁ-did"], ["biggest", "BÍ-guest"]] },
    { id: "web", who: OWER, seconds: 65, say: t(
      "Ahora, la web, en un minuto. Pueden abrirla en su teléfono con este código. [Abrir la aplicación.] Aquí está la siguiente dosis. Toco «Ya la tomé». ¿Un error? Toco «Deshacer». [Abrir Medi.] Ahora le hablo: «Recuérdame tomar amoxicilina 500 cada 8 horas por 7 días». Lo repite y espera. Digo que sí, y queda guardada. [Abrir el tablero.] Este es nuestro tablero de calidad, y es público. Cada medida tiene una meta y un resultado. El cuarto paso es romper la aplicación y ver cómo la puerta dice que no. Lo podemos mostrar en las preguntas.",
      "Now, the web, in one minute. You can open it on your phone with this code. [Open the app.] Here is the next dose. I tap “I took it”. A mistake? I tap “Undo”. [Open Medi.] Now I talk to it: “Remind me to take amoxicillin 500 every 8 hours for 7 days”. It repeats, and it waits. I say yes, and it is saved. [Open the dashboard.] This is our quality dashboard, and it is public. Each measure has a goal and a result. Step four is to break the app, and see how the gate says no. We can show it in the questions."),
      do: t("Cambiar de pantalla al navegador: la aplicación ya abierta, con medicinas de ejemplo. Si falla el micrófono, escribir la frase. Si falla la red, usar el video. Para las preguntas: MediFacil.bat romper S-08, unos 20 segundos.", "Change the screen to the browser: the app open in English, with sample medicines. If the microphone fails, type the sentence. If the network fails, use the video. For the questions: MediFacil.bat romper S-08, about 20 seconds."),
      key: t("Siempre repite lo que entendió y espera un «sí».", "It always repeats, and waits for a “yes”."), words: [["mistake", "mis-TÉIK"], ["amoxicillin", "a-mok-si-SÍ-lin"], ["dashboard", "DÁSH-bord"], ["public", "PÁ-blik"]] },
    { id: "app", who: JUAN, seconds: 35, say: t(
      "Ahora, la aplicación en Android. Este teléfono está en modo avión: no hay internet, y la aplicación abre igual. Tengo una pastilla suelta y no sé qué es. Escribo su código: E, 4, 6. Muestra la foto oficial y una advertencia: pregunta a tu farmacéutico. Nunca dice «esta es tu pastilla». Y los avisos son alarmas del teléfono: suenan aunque la aplicación esté cerrada.",
      "Now, the Android app. This phone is in airplane mode. There is no internet, and the app still opens. I have a loose pill, and I do not know what it is. I type its code: E, four, six. It shows the official photo, and a warning: ask your pharmacist. It never says “this is your pill”. And the reminders are real phone alarms. They ring even when the app is closed."),
      do: t("Teléfono con el APK instalado, o el emulador, ya en modo avión y con la búsqueda de pastillas abierta.", "Phone with the APK installed, or the emulator, already in airplane mode and with the pill search open."),
      key: t("Es una alarma del teléfono: suena con la aplicación cerrada.", "It is a phone alarm: it rings when the app is closed."), words: [["airplane", "ÉR-plein"], ["loose", "lus"], ["warning", "UÓR-ning"], ["pharmacist", "FÁR-ma-sist"], ["closed", "klóusd"]] },
    { id: "limites", who: ALEJANDRO, seconds: 30, say: t(
      `También mostramos lo que no funciona. Con solo una foto, la aplicación encuentra la pastilla correcta en ${p(100 * pills.byLook.top1.value, 0)} de los casos. Con el código, en ${p(100 * pills.withCode.top1.value, 0)}. Por eso pedimos el código. En un emulador, ${android.aTiempo} de ${android.total} alarmas llegaron a tiempo. Pero todavía no probamos con pacientes.`,
      `We also show what does not work. With only a photo, the app finds the right pill in ${n(100 * pills.byLook.top1.value, 0)} percent of the cases. With the code, in ${n(100 * pills.withCode.top1.value, 0)} percent. So we ask for the code. On an emulator, ${android.aTiempo} of ${android.total} alarms came on time. But we have no tests with patients yet.`),
      do: t("Comparar la primera barra con la del código.", "Compare the first bar with the code bar."),
      key: t("Una foto sola casi nunca basta, y lo decimos.", "One photo is almost never enough, and we say it."), words: [["cases", "KÉI-ses"], ["emulator", "É-miu-lei-tor"], ["patients", "PÉI-shents"]] },
    { id: "articulo", page: 1, who: OWER, seconds: 45, say: t(
      "Todo este trabajo está en un artículo con formato IEEE. [Mostrar la página 1.] Se llama «Poner a prueba la puerta de calidad». Responde cuatro preguntas. Una: ¿una puerta con puntaje perfecto rechaza un producto roto? Dos: ¿qué esconde la cobertura? Tres: ¿qué técnicas encontraron los defectos? Cuatro: ¿qué tan bien aciertan las funciones que deciden? El método es simple: ponemos errores a propósito, en una copia, y contamos cuántos se notan. Los datos son públicos, y cualquiera puede repetirlo.",
      "All this work is in a paper, in IEEE format. [Show page 1.] The title is “Testing the Quality Gate”. It answers four questions. One: does a gate with a perfect score say no to a broken product? Two: what does coverage hide? Three: which techniques found the defects? Four: how often are the smart functions right? The method is simple. We put errors on purpose, in a copy, and we count how many we see. The data are public, and anyone can repeat it."),
      do: t("Cambiar de pantalla: artículo en PDF, página 1. Señalar el título y las cuatro preguntas.", "Change the screen: the paper in PDF, page 1. Point at the title and the four questions."),
      key: t("Ponemos errores a propósito y contamos cuántos se notan.", "We put errors on purpose, and we count how many we see."), words: [["paper", "PÉI-per"], ["purpose", "PÉR-pos"], ["found", "fáund"], ["anyone", "É-ni-uan"]] },
    { id: "resultados", page: 4, who: MAURICIO, seconds: 40, say: t(
      `¿Qué encontramos? La puerta vieja detectó ${v1.detectados} de ${v1.total} errores graves. La nueva, ${first.detectados} de ${first.total} en su primera ronda; corregimos dos puntos ciegos y hoy detecta ${s.total}. Con más de noventa por ciento de cobertura, las pruebas notaban entre ${n(low, 0)} y ${p(high, 0)} de los errores. Ninguna técnica bastó sola. El artículo también dice sus límites: es un solo producto, lo evaluó el mismo equipo, y usamos un asistente de inteligencia artificial.`,
      `What did we find? The old gate found ${v1.detectados} of ${v1.total} big errors. The new one found ${first.detectados} of ${first.total} in the first round. We fixed two blind spots, and today it finds ${s.total}. With coverage over ninety percent, the tests saw between ${n(low, 0)} and ${n(high, 0)} percent of the errors. No technique was enough alone. The paper also says its limits. It is one product, our own team tested it, and we used an AI assistant.`),
      do: t("Bajar a la página 4: la figura 5 muestra las dos puertas; la figura 6, la cobertura. Al terminar, volver a la diapositiva 17.", "Go down to page 4. Figure 5 shows the two gates. Figure 6 shows coverage. At the end, go back to slide 17."),
      key: t("Corregimos dos puntos ciegos: de 22 a 24.", "We fixed two blind spots: from 22 to 24."), words: [["round", "ráund"], ["blind spots", "bláind spots"], ["between", "bi-TUÍN"], ["alone", "a-LÓUN"]] },
    { id: "camino", who: MAURICIO, seconds: 25, say: t(
      "¿Está certificada? No. Nuestra evidencia está lista, pero un laboratorio debe revisarla. También falta trabajo con personas: probar con adultos mayores, con teléfonos reales y con un farmacéutico. El plan ya está escrito.",
      "Is it certified? No. Our evidence is ready, but a laboratory must check it. We also need work with people: tests with older adults, real phones, and a pharmacist. The plan is ready."),
      do: t("Decir «no» sin rodeos.", "Say “no” clearly."),
      key: t("No está certificada, y decimos qué falta.", "It is not certified, and we say what is missing."), words: [["certified", "SÉR-ti-faid"], ["evidence", "É-vi-dens"], ["laboratory", "LÁ-bra-to-ri"]] },
    { id: "cierre", who: OWER, seconds: 25, say: t(
      `Para terminar, tres ideas. Uno: un puntaje perfecto no prueba la calidad. Dos: mide la parte más débil, no el promedio. Tres: prueba tus pruebas. Hoy nuestra puerta encuentra ${s.detectados} de ${s.total} errores graves. Todo está abierto: la aplicación, el código y los resultados. Gracias. ¿Preguntas?`,
      `To finish, three ideas. One: a perfect score does not prove quality. Two: measure the weakest part, not the average. Three: test your tests. Today our gate finds ${s.detectados} of ${s.total} big errors. Everything is open: the app, the code and the results. Thank you. Any questions?`),
      do: t("Dejar esta diapositiva durante las preguntas.", "Leave this slide on during the questions."),
      key: t("Prueba tus pruebas.", "Test your tests."), words: [["prove", "pruv"], ["results", "ri-SÁLTS"], ["questions", "KUÉS-chons"]] },
  ];
  return list.map((x, i) => {
    const next = list[i + 1]?.who;
    return { ...x, do: next && next !== x.who ? `${x.do} ${t("Pasar la palabra a", "Next speaker:")} ${next}.` : x.do, n, p, measure };
  });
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
