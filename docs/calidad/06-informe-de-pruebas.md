# Informe de pruebas

Generado por `npm run quality:docs` con los resultados del 15 de diciembre de 2026, 12:21 p. m. (versión 2.0.0, Node v22.14.0). No editar a mano. Estructura según ISO/IEC/IEEE 29119-3.

## Resumen

| Nivel | Pruebas | Aprobadas | Detalle |
|---|---|---|---|
| Unitarias, de contrato y de propiedades | 377 | 377 | node:test y fast-check, sin dependencias simuladas en el dominio |
| Punta a punta, corrida 1 | 80 | 80 | 170 s sobre la compilación de producción, sin reintentos |
| Punta a punta, corrida 2 | 80 | 80 | 172 s sobre la compilación de producción, sin reintentos |
| Punta a punta, corrida 3 | 80 | 80 | 173 s sobre la compilación de producción, sin reintentos |
| Defectos inyectados | 2563 | 2358 | 92 % detectados |
| Fallos graves sembrados | 24 | 24 | ¿La puerta rechaza un producto roto? |

**Veredicto:** todos los criterios de salida del plan se cumplen.

## Fuerza de las pruebas por capa

La cobertura dice qué código se ejecuta; la inyección de defectos dice si alguna prueba se daría cuenta de un cambio.

| Capa | Líneas | Ramas | Defectos inyectados | Detectados |
|---|---|---|---|---|
| ai | 100 % | 100 % | 107 | 105 (98.1 %) |
| application | 100 % | 98 % | 114 | 110 (96.5 %) |
| assistant | 100 % | 98 % | 534 | 505 (94.6 %) |
| domain | 100 % | 98.7 % | 633 | 577 (91.2 %) |
| interop | 100 % | 99.5 % | 222 | 206 (92.8 %) |
| knowledge | 100 % | 100 % | 180 | 170 (94.4 %) |
| notifications | 100 % | 100 % | 68 | 66 (97.1 %) |
| storage | 100 % | 97.4 % | 57 | 55 (96.5 %) |
| vision | 100 % | 98.4 % | 648 | 564 (87 %) |

| Tipo de defecto | Inyectados | Detectados |
|---|---|---|
| Operación aritmética | 550 | 531 (96.5 %) |
| Verdadero por falso | 59 | 58 (98.3 %) |
| Instrucción eliminada | 178 | 176 (98.9 %) |
| Número cambiado | 962 | 856 (89 %) |
| Igualdad invertida | 287 | 282 (98.3 %) |
| Y por O | 221 | 203 (91.9 %) |
| Negación eliminada | 114 | 114 (100 %) |
| Límite corrido | 192 | 138 (71.9 %) |

Los defectos no detectados están uno por uno en [mutacion.json](../../quality/resultados/mutacion.json).

## La puerta de calidad puesta a prueba

Se sembró un fallo grave a la vez en una copia del proyecto y se ejecutaron las mismas comprobaciones.

| Fallo | Capa | Resultado | Qué lo detectó |
|---|---|---|---|
| S-01 Ningún aviso llega al teléfono | Avisos | Rechazado | Unitarias: TC-165 each reminder reaches the phone with its time, its texts and the delivery of an alarm clock |
| S-02 Los avisos viejos no se quitan: suenan dosis ya tomadas | Avisos | Rechazado | Unitarias: TC-165 each reminder reaches the phone with its time, its texts and the delivery of an alarm clock |
| S-03 Falta el canal de Android: el sistema no muestra los avisos | Avisos | Rechazado | Unitarias: TC-163 Android: exact reminders need the alarm permission, and without it the app says so |
| S-04 Un permiso negado se informa como concedido | Avisos | Rechazado | Unitarias: TC-163 Android: exact reminders need the alarm permission, and without it the app says so |
| S-05 SQLite no guarda la dosis registrada | Almacenamiento | Rechazado | Unitarias: TC-140 SQLite: logging and undoing a dose is saved, together with the stock |
| S-06 SQLite deja las dosis de una medicina eliminada | Almacenamiento | Rechazado | Unitarias: TC-142 SQLite: removing a medicine removes its doses and nothing else |
| S-07 El navegador no guarda la dosis registrada | Almacenamiento | Rechazado | Unitarias: TC-251 what is saved is the dose that was logged, and not another one |
| S-08 Una dosis se declara perdida a los 90 minutos y no a los 60 | Dominio | Rechazado | Unitarias: TC-61 a postponed dose is not missed while its new grace time runs |
| S-09 El botón Omitir registra la dosis como tomada | Pantallas | Rechazado | Punta a punta: E2E-34 a dose skipped on purpose is not counted as taken |
| S-10 La app envía datos a otro servidor al abrir | Pantallas | Rechazado | Punta a punta: E2E-58 one sentence registers a medicine in 3 taps, and only after the yes |
| S-11 Los botones pierden el nombre que lee el lector de pantalla | Pantallas | Rechazado | Análisis estático: 35:43  error  'label' is defined but never used. Allowed unused args must match /^_/u  @typescript-eslint/no-unused-vars |
| S-12 Texto ilegible en modo noche | Pantallas | Rechazado | Unitarias: TC-99 every text and outline of the dark mode has enough contrast |
| S-13 Registrar una dosis congela la pantalla unos segundos | Pantallas | Rechazado | Punta a punta: E2E-52 the app opens and every action answers in 2 seconds or less |
| S-14 Falta un texto en español | Textos | Rechazado | Tipos: src/i18n/es.ts(253,3): error TS2741: Property 'disclaimer' is missing in type '{ sample: string; title: string; period: (from: string, to: string, days: number) |
| S-15 Se publica sin política de contenido | Despliegue | Rechazado | Punta a punta: E2E-49 the answer has the security headers of the real deployment |
| S-16 Sin internet la app no abre | Despliegue | Rechazado | Punta a punta: E2E-31 with permission, the reminder sounds at the time of the dose and not before |
| S-17 Con un año de historial la app tarda más de 2 segundos | Dominio | Rechazado | Punta a punta: E2E-53 one year of history with eight medicines still answers in 2 seconds |
| S-18 La lectura de la caja inventa un nombre que no está en el catálogo | Lectura | Rechazado | Unitarias: TC-216 an unknown text gives no name: the user types it |
| S-19 Medi guarda el cambio sin esperar el «sí» | Pantallas | Rechazado | Punta a punta: E2E-58 one sentence registers a medicine in 3 taps, and only after the yes |
| S-20 Se permite otra toma sin esperar las horas indicadas | Dominio | Rechazado | Unitarias: TC-309 every change of the assistant can be saved by the session |
| S-21 Una emergencia dicha a Medi se trata como una frase cualquiera | Asistente | Rechazado | Análisis estático: 33:7  error  'DANGER' is assigned a value but never used. Allowed unused vars must match /^(_\|React$)/u  @typescript-eslint/no-unused-vars |
| S-22 El enlace de la familia envía el día al servidor | Formatos | Rechazado | Unitarias: TC-297 the link of the family carries the day exactly, after the \# that is never sent to a server |
| S-23 La voz se envía al servicio del navegador sin pedir permiso | Pantallas | Rechazado | Punta a punta: E2E-60 the service of the browser is used only after accepting it; typing is always possible |
| S-24 El buscador de pastillas pierde la advertencia | Pantallas | Rechazado | Punta a punta: E2E-81 the code of a loose pill finds it in the official list, with the warning |

## Tiempos

| Acción | Última corrida |
|---|---|
| Primera apertura | 240 ms |
| Cargar la muestra | 97 ms |
| Ir a Hoy | 45 ms |
| Ir a Medicinas | 60 ms |
| health | 77 ms |
| more | 51 ms |
| Registrar una dosis | 50 ms |
| Abrir con un año de historial | 323 ms |
| Registrar con un año de historial | 113 ms |

Medidos en Chromium con perfil Pixel 7 sobre una computadora de escritorio; un teléfono económico será más lento.

## Pruebas de punta a punta

| Prueba | Qué comprueba | Resultado |
|---|---|---|
| E2E-58 | one sentence registers a medicine in 3 taps, and only after the yes | Aprobada |
| E2E-59 | the voice is recognised on the device and, of several versions, the one that makes sense is used | Aprobada |
| E2E-60 | the service of the browser is used only after accepting it; typing is always possible | Aprobada |
| E2E-61 | a failure of the voice is explained and nothing is lost: not-allowed | Aprobada |
| E2E-62 | a failure of the voice is explained and nothing is lost: no-speech | Aprobada |
| E2E-63 | a failure of the voice is explained and nothing is lost: network | Aprobada |
| E2E-64 | Medi opens also where the engine of the browser is broken (DEF-33) | Aprobada |
| E2E-65 | an emergency is answered with the numbers to call, never with a form | Aprobada |
| E2E-66 | a sentence that is not understood changes nothing and offers what it could be | Aprobada |
| E2E-67 | what another person took is not logged as a dose of the user (DEF-31) | Aprobada |
| E2E-68 | a missing datum is asked, and "no" saves nothing | Aprobada |
| E2E-69 | the same in Spanish | Aprobada |
| E2E-70 | a medicine of some days of the week appears only on those days | Aprobada |
| E2E-71 | a medicine of when it is needed respects the hours between doses and the limit of the day | Aprobada |
| E2E-72 | a measurement is compared with published limits and an impossible one is refused | Aprobada |
| E2E-73 | an appointment keeps its questions, and both go to the report for the doctor | Aprobada |
| E2E-74 | an own reminder appears in Today until it is done | Aprobada |
| E2E-75 | how the person feels is saved with its symptoms | Aprobada |
| E2E-76 | the emergency card is read by any camera, without internet and without the app | Aprobada |
| E2E-77 | the family opens the link and sees the day; no server receives it | Aprobada |
| E2E-78 | a damaged link opens the app, without errors | Aprobada |
| E2E-79 | the pillbox counts the week and is filled one compartment at a time | Aprobada |
| E2E-80 | the official photo chosen for a medicine is the one seen at the time of the dose | Aprobada |
| E2E-81 | the code of a loose pill finds it in the official list, with the warning | Aprobada |
| E2E-82 | the photo of a pill is measured on the device and compared with the medicines of the person | Aprobada |
| E2E-83 | the box and its current label are asked only on a tap, and only the name is sent | Aprobada |
| E2E-84 | a second medicine gets another colour, to tell them apart | Aprobada |
| E2E-33 | everything is still there after the app is closed and opened again (RF-07) | Aprobada |
| E2E-01 | a first-time user registers a medicine answering one question per screen, with the usual plan ready | Aprobada |
| E2E-02 | a question with a wrong answer is explained, does not let go on and saves nothing | Aprobada |
| E2E-03 | one tap logs the dose and undo returns it to pending | Aprobada |
| E2E-34 | a dose skipped on purpose is not counted as taken | Aprobada |
| E2E-04 | a reminder can be postponed 10 minutes up to 3 times | Aprobada |
| E2E-05 | a dose not logged in 60 minutes is missed, and can still be corrected (DEF-12) | Aprobada |
| E2E-06 | a medicine registered in the afternoon does not create missed doses (DEF-10) | Aprobada |
| E2E-07 | a dose of later asks before it is logged: no accidental double dose (DEF-11) | Aprobada |
| E2E-08 | a quick double tap on save creates only one medicine (DEF-15) | Aprobada |
| E2E-09 | the text of a prescription fills the form | Aprobada |
| E2E-10 | the photo of a box is read on the device, under the real content policy | Aprobada |
| E2E-11 | a photo without medicine changes nothing and says it | Aprobada |
| E2E-12 | a medicine is edited, its past is kept and its stock goes down with each dose | Aprobada |
| E2E-13 | removing a medicine asks first | Aprobada |
| E2E-14 | two medicines whose label warns about each other are flagged with the sentence and its source | Aprobada |
| E2E-15 | a name outside the catalogue is never shown as safe | Aprobada |
| E2E-16 | the first own medicine replaces the samples (DEF-13) | Aprobada |
| E2E-17 | the report has the figures of the period and is copied where there is no share sheet | Aprobada |
| E2E-18 | the calendar shows each day and its doses, and the curve gives the same average as text | Aprobada |
| E2E-19 | the app estimates the dose at risk from the history and explains why | Aprobada |
| E2E-20 | the app does not estimate anything without enough history | Aprobada |
| E2E-21 | the calendar file and the clinical file have the doses of the user | Aprobada |
| E2E-22 | a backup brings everything back after deleting the data; another file changes nothing | Aprobada |
| E2E-23 | Spanish on every screen, also for data already saved, and the choice is kept | Aprobada |
| E2E-24 | night mode and large text are kept after closing | Aprobada |
| E2E-25 | the introduction is shown only the first time and can be seen again | Aprobada |
| E2E-26 | the greeting follows the hour and the name, and the name is not in the report | Aprobada |
| E2E-27 | sounds play when a dose is logged, and not after turning them off | Aprobada |
| E2E-28 | the dose is read aloud only with a voice of the device | Aprobada |
| E2E-29 | finishing the day is celebrated, and with reduced motion there is no confetti | Aprobada |
| E2E-30 | the help video of each language can be played | Aprobada |
| E2E-31 | with permission, the reminder sounds at the time of the dose and not before | Aprobada |
| E2E-32 | a user who blocked the reminders is told, instead of trusting an alarm that will not sound | Aprobada |
| E2E-85 | nothing moves by itself for more than five seconds (WCAG 2.2.2) | Aprobada |
| E2E-40 | no accessibility problem on any screen: day | Aprobada |
| E2E-41 | no accessibility problem on any screen: night | Aprobada |
| E2E-42 | no accessibility problem on any screen: large text | Aprobada |
| E2E-43 | every control has a name and is at least 44 px high | Aprobada |
| E2E-44 | the main task is done with the keyboard alone, and the focus is always visible | Aprobada |
| E2E-45 | no side scrolling on a 320 px screen with large text (WCAG 1.4.10) | Aprobada |
| E2E-46 | without internet the app opens, logs a dose and keeps it | Aprobada |
| E2E-47 | when the storage is full the user is told and the dose is not shown as logged (DEF-16) | Aprobada |
| E2E-48 | damaged data does not stop the app from opening | Aprobada |
| E2E-49 | the answer has the security headers of the real deployment | Aprobada |
| E2E-50 | the browser refuses to send the data to another server, even if the code tried (RNF-04) | Aprobada |
| E2E-51 | a name with code is shown as text | Aprobada |
| E2E-52 | the app opens and every action answers in 2 seconds or less | Aprobada |
| E2E-53 | one year of history with eight medicines still answers in 2 seconds | Aprobada |
| E2E-54 | the same app on a desktop: side navigation, two columns and the same tasks | Aprobada |
| E2E-55 | it can be installed: complete manifest and icons | Aprobada |
| E2E-56 | the first visit downloads less than 1 MB | Aprobada |
| E2E-57 | the quality dashboard opens beside the installed app, readable and without findings (DEF-28) | Aprobada |

Las unitarias están en la [matriz de trazabilidad](04-matriz-de-trazabilidad.md).
