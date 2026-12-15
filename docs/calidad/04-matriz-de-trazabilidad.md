# Matriz de trazabilidad

Generado por `npm run quality:docs` con los resultados del 15 de diciembre de 2026, 12:21 p. m. (versión 2.0.0, Node v22.14.0). No editar a mano.

Va en los dos sentidos. La puerta de calidad falla si un requisito cita una prueba que no existe, o si una prueba no responde a ningún requisito ni defecto.

## De requisito a riesgo, defecto y prueba

| Requisito | Unitarias | Punta a punta | Defectos que lo tocaron | Riesgos que controla | Resultado |
|---|---|---|---|---|---|
| RF-01 Registrar un medicamento con datos validados | TC-01 a TC-05, TC-08, TC-11 a TC-20, TC-46 a TC-56, TC-90, TC-169, TC-256 | E2E-01 a E2E-02, E2E-08, E2E-84 | DEF-04, DEF-05, DEF-15, DEF-27 | RI-02 | Aceptado |
| RF-02 Generar el calendario de todo el tratamiento | TC-06 a TC-07, TC-21 a TC-29, TC-122 a TC-125 | E2E-01, E2E-06 | DEF-10, DEF-27 | RI-03 | Aceptado |
| RF-03 Recordar cada dosis con una notificación local | TC-83 a TC-86, TC-92, TC-101 a TC-102, TC-116, TC-118 a TC-121, TC-158 a TC-168, TC-170, TC-183, TC-185, TC-273 a TC-274, TC-336 a TC-337 | E2E-31 a E2E-32 | DEF-09, DEF-14, DEF-15, DEF-17, DEF-18, DEF-47, DEF-49 | RI-01 | Aceptado |
| RF-04 Registrar cada dosis como tomada u omitida | TC-09, TC-30, TC-34 a TC-42, TC-44 a TC-45, TC-103, TC-109, TC-111, TC-123, TC-126 a TC-127, TC-173 a TC-174, TC-251, TC-261 | E2E-03, E2E-05, E2E-07, E2E-34 | DEF-01, DEF-03, DEF-09, DEF-10, DEF-11, DEF-12 | RI-02, RI-03 | Aceptado |
| RF-05 Mostrar historial, dosis perdidas y adherencia | TC-10, TC-31 a TC-33, TC-43, TC-67 a TC-72, TC-81, TC-87, TC-108 | E2E-05 | DEF-01, DEF-09, DEF-10, DEF-12 | RI-03 | Aceptado |
| RF-06 Posponer un recordatorio 10 minutos, hasta 3 veces | TC-57 a TC-62, TC-85, TC-175, TC-252 | E2E-04 | Ninguno | Ninguno | Aceptado |
| RF-07 Corregir errores: deshacer y confirmar lo que borra | TC-63 a TC-66, TC-127, TC-171 a TC-172, TC-179, TC-184 | E2E-03, E2E-13 | DEF-02, DEF-03 | Ninguno | Aceptado |
| RF-08 Compartir un reporte de adherencia con el médico | TC-73 a TC-78, TC-82, TC-91, TC-104 a TC-107, TC-113 a TC-115, TC-259, TC-364 | E2E-17 | DEF-09, DEF-10, DEF-12, DEF-13, DEF-53 | RI-03 | Aceptado |
| RF-09 Usar la app en español o inglés | TC-88 a TC-94, TC-97, TC-181 | E2E-23 | DEF-27 | Ninguno | Aceptado |
| RF-10 Cambiar entre día y noche, y agrandar el texto | TC-95 a TC-99 | E2E-24 | DEF-08 | RI-10 | Aceptado |
| RF-11 Introducción en el primer uso | TC-95 | E2E-25 | DEF-26 | Ninguno | Aceptado |
| RF-12 Llenar el formulario con la foto de la caja o el texto de la receta | TC-201 a TC-222, TC-264 a TC-265, TC-268, TC-270 a TC-272, TC-275 | E2E-09 a E2E-11 | DEF-19 | RI-04 | Aceptado |
| RF-13 Estimar qué dosis puede olvidarse y reforzar su aviso | TC-117, TC-182, TC-186 a TC-200, TC-254 a TC-255, TC-258 | E2E-19 a E2E-20 | Ninguno | RI-09 | Aceptado |
| RF-14 Avisar cuando la etiqueta oficial de una medicina menciona otra | TC-223 a TC-233, TC-268 a TC-269, TC-367 | E2E-14 a E2E-15 | DEF-53 | RI-04, RI-05, RI-06 | Aceptado |
| RF-15 Ver la evolución de la adherencia | TC-133 a TC-135, TC-247, TC-262 a TC-263 | E2E-18 | Ninguno | Ninguno | Aceptado |
| RF-16 Editar un medicamento sin perder su historial | TC-128 a TC-132, TC-178, TC-257 | E2E-12 | Ninguno | Ninguno | Aceptado |
| RF-17 Llevar la cuenta de las unidades que quedan | TC-136 a TC-138, TC-171 a TC-172 | E2E-12 | Ninguno | Ninguno | Aceptado |
| RF-18 Llevar los avisos al calendario del teléfono | TC-234 a TC-236, TC-267 | E2E-21 | DEF-20 | RI-08 | Aceptado |
| RF-19 Entregar el historial en el estándar clínico HL7 FHIR R4 | TC-237 a TC-239 | E2E-21 | Ninguno | Ninguno | Aceptado |
| RF-20 Guardar, recuperar y borrar los datos propios | TC-180, TC-240 a TC-242, TC-266, TC-356, TC-361 | E2E-22 | DEF-53 | RI-07 | Aceptado |
| RF-21 Reconocer cada medicina por su color y su forma | TC-243 a TC-245, TC-248 a TC-249 | E2E-12 | Ninguno | Ninguno | Aceptado |
| RF-22 Acompañar: saludo, voz, sonidos, planta y video de ayuda | TC-246 a TC-247, TC-250, TC-260, TC-329 | E2E-26 a E2E-30 | DEF-36, DEF-51 | RI-08, RI-10 | Aceptado |
| RF-23 Conocer la app con datos de muestra | TC-79 a TC-80, TC-112, TC-176 | E2E-16 | DEF-13 | Ninguno | Aceptado |
| RF-24 Ver la foto oficial de cada pastilla y la etiqueta vigente de la caja | TC-320, TC-323 a TC-327, TC-366, TC-368 | E2E-80, E2E-83 | DEF-29, DEF-53 | Ninguno | Aceptado |
| RF-25 Reconocer una pastilla suelta por su foto o su código | TC-315 a TC-319, TC-321 a TC-322, TC-365, TC-369 a TC-376 | E2E-81 a E2E-82 | DEF-34, DEF-48, DEF-53 | RI-13 | Aceptado |
| RF-26 Horarios como los de la receta: horas fijas, días de la semana, con comida y sin fecha de fin | TC-276 a TC-279, TC-283 a TC-286, TC-338, TC-355, TC-360 | E2E-12, E2E-70 | DEF-51, DEF-53 | Ninguno | Aceptado |
| RF-27 Medicinas de «solo cuando la necesito» con espera y límite diario | TC-280 a TC-282 | E2E-71 | Ninguno | Ninguno | Aceptado |
| RF-28 Anotar presión, glucosa, peso y cómo se siente | TC-289 a TC-291, TC-295 a TC-296 | E2E-72, E2E-75 | DEF-37 | Ninguno | Aceptado |
| RF-29 Citas médicas con sus preguntas | TC-294, TC-300, TC-358 | E2E-73 | DEF-53 | Ninguno | Aceptado |
| RF-30 Ficha de emergencia que cualquier cámara lee sin internet | TC-299, TC-362 | E2E-76 | DEF-53 | Ninguno | Aceptado |
| RF-31 Recordatorios propios | TC-293, TC-357 | E2E-74 | DEF-53 | Ninguno | Aceptado |
| RF-32 Hablar o escribir a Medi y que guarde lo que se dijo | TC-301 a TC-314, TC-328, TC-330 a TC-335, TC-339 a TC-352 | E2E-58 a E2E-69 | DEF-30, DEF-31, DEF-32, DEF-33, DEF-38, DEF-39, DEF-42, DEF-43, DEF-44, DEF-46, DEF-53 | RI-12 | Aceptado |
| RF-33 Llenar el pastillero de la semana sin contar de memoria | TC-287 a TC-288, TC-359 | E2E-79 | DEF-53 | Ninguno | Aceptado |
| RF-34 Enviar el día a un familiar sin cuenta ni servidor | TC-297 a TC-298, TC-363 | E2E-77 a E2E-78 | DEF-53 | Ninguno | Aceptado |
| RNF-01 Tarea principal corta y sin cargar la memoria | No aplica | E2E-01, E2E-03, E2E-58 | DEF-03, DEF-27, DEF-38, DEF-39 | RI-12 | Aceptado |
| RNF-02 Aviso a la hora de la dosis | TC-84, TC-163 a TC-165, TC-167, TC-336 | E2E-31 | DEF-17, DEF-18, DEF-47 | RI-01 | Aceptado |
| RNF-03 Cada respuesta en 2 segundos o menos | No aplica | E2E-52 a E2E-53, E2E-56 | DEF-22, DEF-45 | Ninguno | Aceptado |
| RNF-04 Los datos de salud no salen del dispositivo | TC-236, TC-297, TC-325 | E2E-10, E2E-28, E2E-49 a E2E-50, E2E-60, E2E-77, E2E-83 | DEF-20, DEF-27 | RI-04, RI-08 | Aceptado |
| RNF-05 Accesibilidad WCAG 2.2 nivel AA | TC-98 a TC-99 | E2E-40 a E2E-45, E2E-54, E2E-85 | DEF-08, DEF-23, DEF-24, DEF-25, DEF-26, DEF-35, DEF-40, DEF-41, DEF-50, DEF-52 | RI-10 | Aceptado |
| RNF-06 Ningún registro se pierde en silencio | TC-110, TC-139 a TC-157, TC-177, TC-251, TC-253, TC-292, TC-353 a TC-354 | E2E-33, E2E-46 a E2E-48 | DEF-16, DEF-18, DEF-27, DEF-53 | RI-07 | Aceptado |
| RNF-07 Resistir contenido malicioso | TC-236, TC-241 a TC-242, TC-298, TC-300, TC-324, TC-326 a TC-327 | E2E-49, E2E-51, E2E-78 | DEF-20, DEF-27 | RI-08 | Aceptado |
| RNF-08 El mismo producto en teléfono, tableta, computadora e instalado | TC-157, TC-163 a TC-164, TC-166 | E2E-45 a E2E-46, E2E-54 a E2E-55 | DEF-17, DEF-18, DEF-23, DEF-25, DEF-26, DEF-27, DEF-35, DEF-40, DEF-41, DEF-52 | RI-01, RI-07, RI-10 | Aceptado |
| RNF-09 Cambiar sin romper | No aplica | No aplica | Ninguno | Ninguno | Aceptado |

## De prueba a requisito

| Prueba | Qué comprueba | Responde a | Resultado |
|---|---|---|---|
| TC-57 | a dose postponed before its time moves 10 minutes after the dose time | RF-06 | Aprobada |
| TC-58 | a late dose is postponed from now, never into the past | RF-06 | Aprobada |
| TC-59 | a dose can be postponed 3 times and not a 4th time (boundary) | RF-06 | Aprobada |
| TC-60 | a logged dose cannot be postponed | RF-06 | Aprobada |
| TC-61 | a postponed dose is not missed while its new grace time runs | RF-06 | Aprobada |
| TC-62 | data saved by v0.2 without a postpone count is read as 0 | RF-06 | Aprobada |
| TC-63 | undo returns a taken dose to pending | RF-07, DEF-03 | Aprobada |
| TC-64 | undo of a pending dose is rejected | RF-07, DEF-03 | Aprobada |
| TC-65 | a dose can be logged again after undo | RF-07, DEF-03 | Aprobada |
| TC-66 | undo and postpone by id change only the chosen dose | RF-07, DEF-03 | Aprobada |
| TC-67 | a missed dose lowers adherence (WHO definition) | RF-05, DEF-01, RI-03 | Aprobada |
| TC-68 | doses not yet due do not change adherence | RF-05, DEF-01, RI-03 | Aprobada |
| TC-69 | there is no adherence when no dose was due yet (DEF-10) | RF-05, DEF-01, DEF-10, RI-03 | Aprobada |
| TC-70 | skipped and missed doses both count as not taken | RF-05, DEF-01, RI-03 | Aprobada |
| TC-71 | adherence per medicine lists the lowest rate first | RF-05 | Aprobada |
| TC-72 | a medicine with no due doses has no rate and due 0 | RF-05 | Aprobada |
| TC-81 | medicines with the same rate are listed by name | RF-05 | Aprobada |
| TC-87 | a medicine with no due dose is listed after medicines with a rate | RF-05 | Aprobada |
| TC-339 | every number said in words, in both languages | RF-32, DEF-53 | Aprobada |
| TC-340 | a word with one wrong letter is read as the right one, and a right word is never changed | RF-32, DEF-53 | Aprobada |
| TC-341 | the twelve, the dawn and the last minute of the day | RF-32, DEF-53 | Aprobada |
| TC-342 | the seven days in both languages, in order, and the dates next to today | RF-32, DEF-53 | Aprobada |
| TC-343 | an hour without its part of the day is the next one that the clock shows, from six in the morning | RF-32, DEF-53 | Aprobada |
| TC-344 | the classifier: its pieces of words and its probabilities, against values calculated apart | RF-32, DEF-53 | Aprobada |
| TC-345 | the classifier with the sentences that the rules do not know | RF-32, DEF-53 | Aprobada |
| TC-346 | which medicine was said: short names exactly, long ones with two wrong letters, and by its other name | RF-32, DEF-53 | Aprobada |
| TC-347 | pressures, feelings and errands at their limits | RF-32, DEF-53 | Aprobada |
| TC-348 | a medicine is added with only what was said | RF-32, DEF-53 | Aprobada |
| TC-349 | the answer to a question of Medi is joined in the way it was asked | RF-32, DEF-53 | Aprobada |
| TC-350 | &quot;I took it&quot; logs the open dose that is closest, never one already logged nor one of tomorrow | RF-32, DEF-53 | Aprobada |
| TC-351 | the next dose, the week and the words of each level | RF-32, DEF-53 | Aprobada |
| TC-352 | of several versions heard: an emergency first, then a known medicine, a complete sentence and the first one | RF-32, DEF-53 | Aprobada |
| TC-378 | the number of the strength is kept even when its unit was not said (DEF-56) | DEF-56 | Aprobada |
| TC-301 | numbers said with words become figures | RF-32, DEF-30 | Aprobada |
| TC-302 | hours: the part of the day decides, and 1 to 6 without it is the afternoon | RF-32 | Aprobada |
| TC-303 | days: names, tomorrow and dates; a date that passed is of the next year | RF-32 | Aprobada |
| TC-304 | the usual sentences become the exact change | RF-32, DEF-30 | Aprobada |
| TC-305 | what is said about another person, denied or not understood never becomes a change | RF-32, DEF-31, RI-12 | Aprobada |
| TC-306 | words of an emergency win over everything else and show who to call | RF-32 | Aprobada |
| TC-307 | when a piece is missing it asks, and the answer completes what was said | RF-32, RI-12 | Aprobada |
| TC-308 | nothing is saved until the person says yes, and then exactly what was read aloud | RF-32, RI-12 | Aprobada |
| TC-309 | every change of the assistant can be saved by the session | RF-32 | Aprobada |
| TC-310 | the questions answer with the data of the person | RF-32 | Aprobada |
| TC-311 | of several versions of what was heard, the one that makes sense is used | RF-32, RI-12 | Aprobada |
| TC-312 | a medicine is found with one letter wrong, and the strength decides between two | RF-32, DEF-32 | Aprobada |
| TC-313 | the classifier suggests at most three intentions and cannot write anything | RF-32 | Aprobada |
| TC-314 | property: any text gets an answer without errors, and a change always repeats its data in the question | RF-32, RI-12 | Aprobada |
| TC-328 | before the yes, Medi says the medicine with the name that was used and until when it is taken | RF-32, DEF-38, DEF-39, RI-12 | Aprobada |
| TC-329 | amounts and hours stay in one line and the point of &quot;a. m.&quot; is not repeated | RF-22, DEF-36, DEF-51 | Aprobada |
| TC-330 | every question about the own data is answered with that data, before and after having it | RF-32, DEF-46 | Aprobada |
| TC-331 | what Medi cannot know is said, never invented | RF-32 | Aprobada |
| TC-332 | pressure said in a few words, and one that is not possible | RF-32, DEF-43 | Aprobada |
| TC-333 | days and hours in every usual way of saying them | RF-32, DEF-44 | Aprobada |
| TC-334 | Medi asks for each missing piece and joins every kind of answer | RF-32, DEF-44 | Aprobada |
| TC-335 | feelings: the level that was said, several symptoms, and a headache is not counted twice | RF-32 | Aprobada |
| TC-201 | prescription: &quot;Amoxicilina 500 mg, 1 cápsula cada 8 horas por 7 días&quot; | RF-12 | Aprobada |
| TC-202 | prescription: &quot;Amoxicillin 500 mg, take one capsule every 8 hours for 7 days&quot; | RF-12 | Aprobada |
| TC-203 | prescription: &quot;Tomar 2 tabletas de paracetamol 500 mg c/6h x 3 dias&quot; | RF-12 | Aprobada |
| TC-204 | prescription: &quot;Rx: Losartán 50 mg. Una tableta una vez al día durante 1 mes a las 8 am&quot; | RF-12 | Aprobada |
| TC-205 | prescription: &quot;Ibuprofeno jarabe 5 ml tres veces al día por dos semanas&quot; | RF-12 | Aprobada |
| TC-206 | prescription: &quot;Metformin 850 mg 1 tablet twice daily at 7:30 pm&quot; | RF-12 | Aprobada |
| TC-207 | prescription: &quot;Levotiroxina 50 mcg media tableta cada día desde las 06:15&quot; | RF-12 | Aprobada |
| TC-208 | prescription: &quot;Salbutamol 2 puffs qid&quot; | RF-12 | Aprobada |
| TC-209 | prescription: &quot;Atorvastatin 20 mg 1/2 tablet at bedtime&quot; | RF-12 | Aprobada |
| TC-210 | prescription: &quot;Amoxicilina 250 mg/5 ml, 7,5 ml 3 veces al dia&quot; | RF-12, DEF-19 | Aprobada |
| TC-211 | prescription: &quot;Omeprazol 20 mg 1 cap cada 24 h a las 12 am&quot; | RF-12 | Aprobada |
| TC-212 | nothing is invented: what is not written stays empty | RF-12 | Aprobada |
| TC-213 | property: any text is read without errors and never skips the validation of the form | RF-12 | Aprobada |
| TC-214 | the name comes from the official catalogue, with the strength next to it | RF-12, RI-04 | Aprobada |
| TC-215 | one letter read wrong does not hide the medicine, and two medicines are both named | RF-12, RI-04 | Aprobada |
| TC-216 | an unknown text gives no name: the user types it | RF-12, RI-04 | Aprobada |
| TC-217 | the strength is the one closest to the name | RF-12, RI-04 | Aprobada |
| TC-218 | brightness follows the eye, and transparent pixels are white | RF-12 | Aprobada |
| TC-219 | a pale picture recovers its full contrast; an empty one is left as it is | RF-12 | Aprobada |
| TC-220 | the picture is enlarged up to 3 times, and a big photo is reduced to 1800 pixels | RF-12 | Aprobada |
| TC-221 | resizing interpolates between neighbours and keeps flat areas flat | RF-12 | Aprobada |
| TC-222 | the prepared picture is gray, opaque and has the new size | RF-12 | Aprobada |
| TC-251 | what is saved is the dose that was logged, and not another one | RF-04, RNF-06 | Aprobada |
| TC-252 | to postpone does not change the units at home, with or without a count | RF-06 | Aprobada |
| TC-253 | the app does not start with a storage warning | RNF-06 | Aprobada |
| TC-254 | the estimate learns: a habit that the starting model does not know changes its weights | RF-13 | Aprobada |
| TC-255 | doses of the same 4 hours share their history, and the next period does not (boundary at 12:00) | RF-13 | Aprobada |
| TC-256 | one wrong field is enough to refuse a schedule | RF-01 | Aprobada |
| TC-257 | editing at the very moment of a dose keeps that dose | RF-16 | Aprobada |
| TC-258 | a second reminder goes in its place, also when another medicine comes between | RF-13 | Aprobada |
| TC-259 | the report lists a single dose not taken | RF-08 | Aprobada |
| TC-260 | a name of 24 letters is kept and one of 25 is not (boundary) | RF-22 | Aprobada |
| TC-261 | a dose of midnight belongs to the day that starts | RF-04 | Aprobada |
| TC-262 | a day with one dose taken, one skipped and one missed has three due doses | RF-15 | Aprobada |
| TC-263 | the streak is cut by the last failure, ignores the future and does not depend on the order | RF-15 | Aprobada |
| TC-264 | every number written with letters is understood, in both languages | RF-12 | Aprobada |
| TC-265 | a name of 60 letters is accepted, and one of 61 or without words is not | RF-12 | Aprobada |
| TC-266 | a backup with one field out of place is refused | RF-20 | Aprobada |
| TC-267 | a daily medicine is one event of the calendar, in any order, and its long lines are cut at 75 bytes | RF-18 | Aprobada |
| TC-268 | errors are accepted from 7 letters (one) and from 11 (two), and not before | RF-12, RF-14 | Aprobada |
| TC-269 | the date of the label is written as year, month and day | RF-14 | Aprobada |
| TC-270 | the strength after the name wins unless it is more than 80 letters away | RF-12 | Aprobada |
| TC-271 | the name says two ingredients at most, and the strength is the one of the first | RF-12 | Aprobada |
| TC-272 | a picture of two by two is enlarged with the exact mean of its neighbours | RF-12 | Aprobada |
| TC-273 | a plan that arrives while the device is failing is still delivered | RF-03 | Aprobada |
| TC-274 | with the app open a reminder is also shown and sounds, and the icon has no counter | RF-03 | Aprobada |
| TC-275 | one pixel in a hundred does not set the contrast, and two do (boundary) | RF-12 | Aprobada |
| TC-353 | both storages: doses added and removed later, with and without the stock of the medicine | RNF-06, DEF-53 | Aprobada |
| TC-354 | SQLite: every optional part of a medicine comes back, and nothing appears that was not saved | RNF-06, DEF-53 | Aprobada |
| TC-355 | a treatment without an end receives its next weeks when the app opens and while it stays open | RF-26, DEF-53 | Aprobada |
| TC-356 | when the data of a backup cannot be saved, the diary that was there stays | RF-20, DEF-53 | Aprobada |
| TC-357 | own reminders: done once, done today, and a daily one is planned for seven days | RF-31, DEF-53 | Aprobada |
| TC-358 | the reminder of an appointment says if it is today or tomorrow | RF-29, DEF-53 | Aprobada |
| TC-359 | the pillbox: from one hour ago until the end of the last day, with the units of each compartment | RF-33, DEF-53 | Aprobada |
| TC-360 | the last day of a treatment and the days that are missing, in words | RF-26, DEF-53 | Aprobada |
| TC-361 | a backup keeps each optional part of a medicine and refuses a wrong one | RF-20, DEF-53 | Aprobada |
| TC-362 | the emergency card: only the list of medicines is cut, at the exact size of the code | RF-30, DEF-53 | Aprobada |
| TC-363 | the link of the family: its limits and the exact minute | RF-34, DEF-53 | Aprobada |
| TC-364 | the chart of the page for the doctor has one bar for each day, at its place and with its height | RF-08, DEF-53 | Aprobada |
| TC-365 | the likeness of two pills, against a value calculated apart | RF-25, DEF-53 | Aprobada |
| TC-366 | the photos of a medicine go by strength, also when it was written in grams | RF-24, DEF-53 | Aprobada |
| TC-367 | names with errors: how many letters can change, and the closest name wins | RF-14, DEF-53 | Aprobada |
| TC-368 | the text of an outside label is cut before it reaches the screen | RF-24, DEF-53 | Aprobada |
| TC-46 | a valid form becomes a Medication with clean values | RF-01 | Aprobada |
| TC-47 | a decimal comma is accepted (0,5 ml) | RF-01 | Aprobada |
| TC-48 | an empty number field is reported as an error | RF-01 | Aprobada |
| TC-49 | a short time like 8:5 is normalized to 08:05 and shown back the same way | RF-01 | Aprobada |
| TC-50 | an invalid form returns the errors and no medication | RF-01 | Aprobada |
| TC-88 | both languages have the same texts and none is empty | RF-09 | Aprobada |
| TC-89 | no text is left untranslated, except values that are equal in both languages | RF-09 | Aprobada |
| TC-90 | validation messages come in the chosen language | RF-01, RF-09 | Aprobada |
| TC-91 | the doctor report is written in Spanish with the same figures | RF-08, RF-09 | Aprobada |
| TC-92 | reminders and the undo message use the chosen language | RF-03, RF-09 | Aprobada |
| TC-93 | common units change language in both directions; other units stay as typed | RF-09 | Aprobada |
| TC-111 | an amount has its unit in singular or plural | RF-04 | Aprobada |
| TC-94 | sample medicines change language; names typed by the user never change | RF-09 | Aprobada |
| TC-223 | the catalogue is the one that was generated: its content matches its hash | RF-14 | Aprobada |
| TC-224 | every record of the catalogue is complete and refers to known ingredients | RF-14 | Aprobada |
| TC-225 | a medicine is found by its name in English or Spanish, with or without accents | RF-14 | Aprobada |
| TC-226 | typing errors are accepted only in long names: similar short names are other medicines | RF-14, RI-04 | Aprobada |
| TC-227 | prednisolone, which is not in the catalogue, is never taken for prednisone | RF-14, RI-04 | Aprobada |
| TC-228 | every ingredient of the catalogue is found by its own name, alone | RF-14 | Aprobada |
| TC-229 | distance between words | RF-14 | Aprobada |
| TC-230 | the same medicine twice comes first, and the same group last | RF-14 | Aprobada |
| TC-231 | the quoted sentence is the shortest of both labels and does not depend on the order | RF-14 | Aprobada |
| TC-232 | creams, eye drops and similar forms do not make two medicines equal in group | RF-14 | Aprobada |
| TC-233 | a medicine outside the catalogue is reported as not checked, never as safe | RF-14, RI-05 | Aprobada |
| TC-234 | the calendar has one alarm per future dose, grouped by time of the day | RF-18 | Aprobada |
| TC-235 | logged and past doses are not in the calendar | RF-18 | Aprobada |
| TC-236 | property: any name gives a valid file, with lines of at most 75 bytes and no injected content | RF-18, RNF-04, RNF-07, DEF-20, RI-08 | Aprobada |
| TC-237 | the clinical file follows the official HL7 FHIR R4 schema | RF-19 | Aprobada |
| TC-238 | the clinical file says what was taken, skipped and missed, with the official code of the medicine | RF-19 | Aprobada |
| TC-239 | a medicine without doses or outside the catalogue is still a valid record, and nobody is identified | RF-19 | Aprobada |
| TC-240 | a backup returns exactly the same data | RF-20, RI-07 | Aprobada |
| TC-241 | a damaged or foreign file is refused as a whole | RF-20, RNF-07 | Aprobada |
| TC-242 | property: no text can make the restore fail with an error | RF-20, RNF-07 | Aprobada |
| TC-289 | a measurement outside what a home device can show is a typing mistake (boundaries) | RF-28 | Aprobada |
| TC-290 | each level starts exactly at its published limit | RF-28 | Aprobada |
| TC-291 | the diary is saved, comes back when the app opens again, and an impossible value is refused | RF-28, DEF-37 | Aprobada |
| TC-292 | with a full storage nothing of the diary changes on screen and the person is told | RNF-06 | Aprobada |
| TC-293 | a daily reminder starts again the next day; one of a single day ends when it is done | RF-31 | Aprobada |
| TC-294 | an appointment is reminded the day before and two hours before; one that passed is not | RF-29 | Aprobada |
| TC-295 | property: any saved text opens as a valid diary, and a valid diary does not change | RF-28 | Aprobada |
| TC-296 | the pressure is compared only with five days in each group, and it uses the average of each day | RF-28 | Aprobada |
| TC-297 | the link of the family carries the day exactly, after the # that is never sent to a server | RF-34, RNF-04 | Aprobada |
| TC-298 | a damaged or invented link opens the app as always | RF-34, RNF-07 | Aprobada |
| TC-299 | the text of the emergency card has only what was written, and fits in a code that a camera can read | RF-30 | Aprobada |
| TC-300 | the page for the doctor has the same figures, and a name can never become part of the page | RF-29, RNF-07 | Aprobada |
| TC-377 | the menu of Windows calls only commands that exist, and both files keep the form that Windows needs (DEF-54) | DEF-54, DEF-55 | Aprobada |
| TC-51 | a name of exactly 60 characters is valid (upper boundary) | RF-01, DEF-05 | Aprobada |
| TC-52 | a name of 61 characters is rejected | RF-01, DEF-05 | Aprobada |
| TC-53 | a dose of exactly 1000 is valid (upper boundary) | RF-01, DEF-04 | Aprobada |
| TC-54 | a dose over 1000 is rejected | RF-01, DEF-04 | Aprobada |
| TC-55 | a unit longer than 20 characters is rejected | RF-01, DEF-05 | Aprobada |
| TC-56 | spaces around the name do not count for its length | RF-01, DEF-05 | Aprobada |
| TC-01 | valid medication has no errors | RF-01 | Aprobada |
| TC-02 | empty name is rejected | RF-01 | Aprobada |
| TC-03 | wrong time format is rejected | RF-01 | Aprobada |
| TC-04 | frequency boundaries | RF-01 | Aprobada |
| TC-05 | dose amount and duration limits | RF-01 | Aprobada |
| TC-11 | a one-character name is rejected | RF-01 | Aprobada |
| TC-12 | a two-character name is accepted | RF-01 | Aprobada |
| TC-13 | midnight 00:00 is a valid time | RF-01 | Aprobada |
| TC-14 | 23:59 is a valid time | RF-01 | Aprobada |
| TC-15 | 24:00 is rejected | RF-01 | Aprobada |
| TC-16 | a one-digit hour like 8:00 is rejected by the model | RF-01 | Aprobada |
| TC-17 | minute 60 is rejected | RF-01 | Aprobada |
| TC-18 | duration boundaries 1 and 365 days are accepted | RF-01 | Aprobada |
| TC-19 | a decimal frequency like 1.5 hours is rejected | RF-01 | Aprobada |
| TC-20 | every wrong field is reported at the same time | RF-01 | Aprobada |
| TC-101 | a dose due at this very moment is not scheduled again | RF-03, DEF-09 | Aprobada |
| TC-102 | reminders are in time order even when the doses are not | RF-03, DEF-09 | Aprobada |
| TC-103 | the next dose is the earliest one even when the doses are not in order | RF-04, DEF-09 | Aprobada |
| TC-104 | the report includes a dose taken exactly at each end of the period | RF-08, DEF-09 | Aprobada |
| TC-105 | the report leaves out a dose 1 ms before the period and 1 ms after now | RF-08, DEF-09 | Aprobada |
| TC-106 | a medicine with exactly one due dose appears in the report | RF-08, DEF-09 | Aprobada |
| TC-107 | the doses not taken are listed from the oldest to the newest | RF-08, DEF-09 | Aprobada |
| TC-108 | the grace time ends exactly 60 minutes after the dose | RF-05, DEF-09 | Aprobada |
| TC-109 | the first dose of the list can also be logged by its id | RF-04, DEF-09 | Aprobada |
| TC-158 | quick changes never leave duplicated or old reminders: the last plan wins (DEF-15) | RF-03, DEF-15, DEF-18 | Aprobada |
| TC-159 | a change that arrives in the middle of a plan stops it and starts the new one | RF-03, DEF-15, DEF-18 | Aprobada |
| TC-160 | two plans one after the other are both delivered | RF-03, DEF-15, DEF-18 | Aprobada |
| TC-161 | a device that refuses a reminder is reported, and the next plan is tried again | RF-03, DEF-18 | Aprobada |
| TC-162 | an error while asking for permission means that reminders are not available | RF-03, DEF-18 | Aprobada |
| TC-163 | Android: exact reminders need the alarm permission, and without it the app says so (DEF-17) | RF-03, RNF-02, RNF-08, DEF-17, DEF-18, RI-01 | Aprobada |
| TC-164 | iOS: there is no channel and no alarm permission | RF-03, RNF-02, RNF-08, DEF-18 | Aprobada |
| TC-165 | each reminder reaches the phone with its time, its texts and the delivery of an alarm clock (DEF-17) | RF-03, RNF-02, DEF-17, DEF-18, RI-01 | Aprobada |
| TC-166 | browser: the permission is asked only when the user wants, and once | RF-03, RNF-08, DEF-18 | Aprobada |
| TC-167 | browser: a reminder of the next 24 hours is shown at its time; later ones wait for the next plan | RF-03, RNF-02, DEF-18 | Aprobada |
| TC-168 | browser: a new plan removes the timers of the old one, and without permission nothing is shown | RF-03, DEF-18 | Aprobada |
| TC-336 | Today says it when the reminders will not ring or can ring late | RF-03, RNF-02, DEF-47 | Aprobada |
| TC-337 | the Android package has a white icon for the reminders and asks for what they need | RF-03, DEF-49 | Aprobada |
| TC-243 | colour boundaries: none, first and last are valid; below, above and fractions are not | RF-21 | Aprobada |
| TC-244 | a new medicine gets the first free colour; with all taken, the least used one | RF-21 | Aprobada |
| TC-245 | the colour goes through the form and the backup, and stays absent when it was never chosen | RF-21 | Aprobada |
| TC-246 | parts of the day change at 5:00, 12:00 and 19:00 | RF-22 | Aprobada |
| TC-247 | the plant grows exactly at its days and never goes past the last drawing | RF-15, RF-22 | Aprobada |
| TC-248 | the drawing follows the unit in both languages; an unknown unit is a tablet | RF-21 | Aprobada |
| TC-249 | each medicine colour is different, in both modes, and a wrong number never breaks the screen | RF-21 | Aprobada |
| TC-250 | name and sounds are optional: sounds on, no name, and a long or damaged name never breaks the greeting | RF-22 | Aprobada |
| TC-369 | the measurement of fourteen photos is exactly the one that the experiment evaluated | RF-25, DEF-53 | Aprobada |
| TC-370 | what is measured is what was drawn: sides, outline, colours and place | RF-25, DEF-53 | Aprobada |
| TC-371 | colours against values calculated apart with the formulas of the standard | RF-25, DEF-53 | Aprobada |
| TC-372 | a large photo is made small with the average of each block, and no pixel is left out | RF-25, DEF-53 | Aprobada |
| TC-373 | official photos: every object apart, with its holes filled and without the dust | RF-25, DEF-53 | Aprobada |
| TC-374 | touching the edge, half turn and diagonal: the small geometry | RF-25, DEF-53 | Aprobada |
| TC-375 | a shadow is the table with less light; a darker object of another colour is not | RF-25, DEF-53 | Aprobada |
| TC-376 | two objects at opposite edges are two, even if their pixels are consecutive in memory | RF-25, DEF-53 | Aprobada |
| TC-315 | colour is measured as a person sees it: known values of CIELAB | RF-25 | Aprobada |
| TC-316 | one pill is found and its shape does not depend on how it was turned | RF-25 | Aprobada |
| TC-317 | a capsule of two colours keeps both, the lighter one first | RF-25 | Aprobada |
| TC-318 | a photo that cannot be measured says why, and never guesses | RF-25, RI-13 | Aprobada |
| TC-319 | the photo that is kept is a square inside the picture, around the pill | RF-25 | Aprobada |
| TC-320 | data contract of the official list: complete, unique and inside its ranges | RF-24, DEF-29 | Aprobada |
| TC-321 | every official pill is the most alike to itself | RF-25 | Aprobada |
| TC-322 | the code of a pill is accepted as people type it | RF-25, DEF-48, RI-13 | Aprobada |
| TC-323 | photos offered for a medicine: its ingredient, its strength first, and none for a combination | RF-24 | Aprobada |
| TC-324 | an answer with another form is left out: no address of another site reaches the screen | RF-24, RNF-07 | Aprobada |
| TC-325 | the app sends only the name of the medicine, in the body and never in the address | RF-24, RNF-04 | Aprobada |
| TC-326 | the server asks the official sources and returns only pictures with a safe name | RF-24, RNF-07 | Aprobada |
| TC-327 | the server is not a door to other addresses, and a source that fails is said clearly | RF-24, RNF-07 | Aprobada |
| TC-276 | fixed hours: every chosen hour of every day, and the hour that already passed today is left out | RF-26 | Aprobada |
| TC-277 | days of the week: only the chosen ones have doses | RF-26 | Aprobada |
| TC-278 | property: a schedule of fixed hours has only the chosen hours and days, in order | RF-26 | Aprobada |
| TC-279 | the optional parts of a medicine have limits | RF-26 | Aprobada |
| TC-280 | as needed: the wait between two doses and the limit of a day (boundaries) | RF-27 | Aprobada |
| TC-281 | property: following the app, nobody passes the limit of any 24 hours nor breaks the wait | RF-27 | Aprobada |
| TC-282 | a dose taken when needed does not change the adherence, moves the stock, and disappears when undone | RF-27 | Aprobada |
| TC-283 | without an end: new doses appear when half of the planned days are gone, with no gap and no repeated dose | RF-26 | Aprobada |
| TC-284 | the form keeps every part of a schedule when a medicine is edited | RF-26 | Aprobada |
| TC-285 | only a change of the hours or of the days rebuilds the schedule | RF-26 | Aprobada |
| TC-286 | the plan is written with the words and the clock that people use | RF-26 | Aprobada |
| TC-287 | weekly box: the right units in each compartment, what is missing, and no liquids | RF-33 | Aprobada |
| TC-288 | days of stock follow the real plan, and a medicine taken when needed has no forecast | RF-33 | Aprobada |
| TC-338 | the plan is written as people say it, also every hour | RF-26, DEF-51 | Aprobada |
| TC-95 | first use: language of the device, day mode, introduction not seen | RF-10, RF-11 | Aprobada |
| TC-96 | saved preferences are read back and win over the device language | RF-10 | Aprobada |
| TC-97 | damaged or unknown preferences fall back to the default values | RF-09, RF-10 | Aprobada |
| TC-98 | every text and outline of the light mode has enough contrast (WCAG 2.2 AA) | RF-10, RNF-05, DEF-08 | Aprobada |
| TC-99 | every text and outline of the dark mode has enough contrast (WCAG 2.2 AA) | RF-10, RNF-05, DEF-08 | Aprobada |
| TC-83 | only future pending doses get a reminder, earliest first | RF-03 | Aprobada |
| TC-84 | each reminder is planned for the exact dose time, with name and amount (RNF-02) | RF-03, RNF-02 | Aprobada |
| TC-85 | a postponed dose is reminded at its new time | RF-03, RF-06 | Aprobada |
| TC-86 | doses of a removed medicine get no reminder | RF-03 | Aprobada |
| TC-116 | medicines of the same minute share one reminder | RF-03 | Aprobada |
| TC-117 | a dose with a high risk gets a second reminder 20 minutes later, and only that dose | RF-13 | Aprobada |
| TC-118 | a plan longer than the limit ends with a reminder to open the app, 1 minute after the last dose (DEF-14) | RF-03, DEF-14, RI-01 | Aprobada |
| TC-119 | a plan of exactly the limit is complete and needs no renewal (boundary) | RF-03, DEF-14, RI-01 | Aprobada |
| TC-120 | the plan never reaches the limit of 64 notifications of iOS, which would drop the rest in silence | RF-03, DEF-14, RI-01 | Aprobada |
| TC-121 | every reminder has its own id, so scheduling it again replaces it | RF-03 | Aprobada |
| TC-73 | the report shows the period and the overall adherence | RF-08 | Aprobada |
| TC-74 | the report lists each medicine with taken and due doses | RF-08 | Aprobada |
| TC-75 | the report lists each dose not taken with date, time and reason | RF-08 | Aprobada |
| TC-76 | with every dose taken the report says so | RF-08 | Aprobada |
| TC-77 | future doses and doses older than 7 days are left out | RF-08 | Aprobada |
| TC-78 | the report carries the health disclaimer | RF-08 | Aprobada |
| TC-113 | the report marks sample data, so it is never read as a real patient (DEF-13) | RF-08, DEF-13, RI-03 | Aprobada |
| TC-114 | the report says how many doses were logged from memory (DEF-12) | RF-08, DEF-12, RI-03 | Aprobada |
| TC-115 | without due doses the report says so instead of 0 % (DEF-10) | RF-08, DEF-10, RI-03 | Aprobada |
| TC-82 | a dose whose medicine was removed is reported as unknown medicine | RF-08 | Aprobada |
| TC-186 | one step of learning equals the closed form with one weight | RF-13 | Aprobada |
| TC-187 | the covariance equals the inverse of the updated precision (independent 2x2 computation) | RF-13 | Aprobada |
| TC-188 | uncertainty pulls the estimate towards 50 % | RF-13 | Aprobada |
| TC-189 | property: every estimate is a probability and the belief stays valid with any history | RF-13 | Aprobada |
| TC-190 | each input of the model has the value of its definition | RF-13 | Aprobada |
| TC-191 | only the last 10 doses, and the last 8 of the same period, count as recent | RF-13 | Aprobada |
| TC-192 | many doses in one day count at most as 12 | RF-13 | Aprobada |
| TC-193 | the estimate of a dose uses only what happened before it | RF-13 | Aprobada |
| TC-194 | no estimate is shown with less than 14 due doses (boundary) | RF-13, RI-09 | Aprobada |
| TC-195 | the estimate finds the forgotten time of the day and explains why | RF-13 | Aprobada |
| TC-196 | only pending doses from 1 hour ago to 7 days ahead are assessed (boundaries) | RF-13 | Aprobada |
| TC-197 | the score of past estimates is their mean squared error | RF-13, RI-09 | Aprobada |
| TC-198 | the reasons are the inputs that raise the risk, strongest first | RF-13 | Aprobada |
| TC-199 | undoing a dose undoes what it taught, and the same history gives the same estimate | RF-13 | Aprobada |
| TC-200 | the estimate follows a patient whose habits change | RF-13 | Aprobada |
| TC-79 | sample data has 4 valid medicines with taken, skipped and missed history | RF-23 | Aprobada |
| TC-80 | sample medicines are recognised, and own medicines are not | RF-23 | Aprobada |
| TC-112 | the sample shows every function: risk estimate, stock and a label that mentions another medicine | RF-23 | Aprobada |
| TC-122 | registering at 22:34 with the default 08:00 creates no missed dose (DEF-10) | RF-02, DEF-10, RI-03 | Aprobada |
| TC-123 | the dose of this moment is still offered up to 60 minutes late (boundary) | RF-02, RF-04, DEF-10, RI-03 | Aprobada |
| TC-124 | property: a new treatment never starts with a missed dose, and keeps its rhythm and its length | RF-02, DEF-10, RI-03 | Aprobada |
| TC-125 | the dose of 08:00 stays at 08:00 after the clock changes to winter time | RF-02 | Aprobada |
| TC-126 | a log is early, on time, late or closed, with exact limits (DEF-11, DEF-12) | RF-04, DEF-11, DEF-12 | Aprobada |
| TC-127 | a log keeps its moment, and undo removes it | RF-04, RF-07 | Aprobada |
| TC-128 | editing the times keeps the history and replaces only the future doses (RF-16) | RF-16 | Aprobada |
| TC-129 | a dose taken in advance is not asked again after editing | RF-16 | Aprobada |
| TC-130 | editing a treatment without doses starts it now, and its length is respected | RF-16 | Aprobada |
| TC-131 | an edited treatment that already ended gets no new dose | RF-16 | Aprobada |
| TC-132 | the form opens with the saved values and saves them back unchanged | RF-16 | Aprobada |
| TC-133 | daily adherence covers the last days, oldest first, and a day without doses has no rate (RF-15) | RF-15 | Aprobada |
| TC-134 | the streak counts complete days, skips days without doses and stops at the first failure | RF-15 | Aprobada |
| TC-135 | the streak reaches the first day even when it started late at night | RF-15 | Aprobada |
| TC-136 | days covered by the units at home (RF-17) | RF-17 | Aprobada |
| TC-137 | taking a dose uses units and never goes below zero | RF-17 | Aprobada |
| TC-138 | units at home accept 0 to 10000 (boundaries) | RF-17 | Aprobada |
| TC-06 | every 8 hours for 7 days creates 21 reminders | RF-02 | Aprobada |
| TC-07 | first reminder uses the registered time | RF-02 | Aprobada |
| TC-08 | invalid medication does not create a schedule | RF-01 | Aprobada |
| TC-09 | a logged dose cannot be logged again | RF-04 | Aprobada |
| TC-10 | a dose that is not due yet does not count, and without due doses there is no adherence (DEF-10) | RF-05 | Aprobada |
| TC-21 | every 24 hours for 1 day creates 1 reminder | RF-02 | Aprobada |
| TC-22 | every hour for 1 day creates 24 reminders | RF-02 | Aprobada |
| TC-23 | every 12 hours for 365 days creates 730 reminders | RF-02 | Aprobada |
| TC-24 | every 5 hours for 1 day creates 5 reminders (0, 5, 10, 15, 20 h) | RF-02 | Aprobada |
| TC-25 | every reminder has a unique id | RF-02 | Aprobada |
| TC-26 | every new reminder starts as pending | RF-02 | Aprobada |
| TC-27 | reminders are spaced by the same interval | RF-02 | Aprobada |
| TC-28 | a medicine registered in the afternoon starts with the next dose, not with a missed one (DEF-10) | RF-02, DEF-10 | Aprobada |
| TC-29 | a schedule that starts at 22:00 continues the next day at 06:00 | RF-02 | Aprobada |
| TC-30 | logging a dose returns a new object and keeps the original | RF-04 | Aprobada |
| TC-31 | adherence is 100% when every logged dose was taken | RF-05 | Aprobada |
| TC-32 | adherence is 0% when every logged dose was skipped | RF-05 | Aprobada |
| TC-33 | adherence is rounded to a whole number (1 of 3 = 33%) | RF-05 | Aprobada |
| TC-110 | data saved by the first version is kept after every database upgrade | RNF-06 | Aprobada |
| TC-169 | a registered medicine is on screen, saved and reminded | RF-01 | Aprobada |
| TC-170 | starting the app plans the reminders without asking for permission; the button asks | RF-03 | Aprobada |
| TC-171 | logging a dose uses one unit, and undo returns it | RF-07, RF-17 | Aprobada |
| TC-172 | a skipped dose keeps the units at home, also after undo | RF-07, RF-17 | Aprobada |
| TC-173 | five quick taps log one dose, not five (DEF-11) | RF-04, DEF-11, RI-02 | Aprobada |
| TC-174 | a forgotten log can be corrected for 48 hours, and not later (DEF-12) | RF-04, DEF-12 | Aprobada |
| TC-175 | a dose is postponed 3 times at most, and its reminder moves | RF-06 | Aprobada |
| TC-176 | sample and own medicines never coexist (DEF-13) | RF-23, DEF-13 | Aprobada |
| TC-177 | when the storage fails, the screen keeps the saved data and says so (DEF-16) | RNF-06, DEF-16, RI-07 | Aprobada |
| TC-178 | changing only the name or the stock keeps every dose; changing the times plans again (RF-16) | RF-16 | Aprobada |
| TC-179 | removing a medicine removes its doses and its reminders | RF-07 | Aprobada |
| TC-180 | a backup is restored complete; another file changes nothing (RF-20) | RF-20 | Aprobada |
| TC-181 | preferences are kept, and a new language renews the texts of the reminders | RF-09 | Aprobada |
| TC-182 | the second reminder of the doses at risk can be turned off (RF-13) | RF-13, RI-09 | Aprobada |
| TC-183 | the clock moves the screen, and the plan is renewed each hour | RF-03, DEF-14 | Aprobada |
| TC-184 | the undo banner goes away, and only tells the screen when there was one | RF-07 | Aprobada |
| TC-185 | when the device refuses the reminders, the user is told | RF-03 | Aprobada |
| TC-139 | SQLite: a medicine and its doses are read back identical | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-140 | SQLite: logging and undoing a dose is saved, together with the stock | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-141 | SQLite: an edited medicine is saved, and its doses only when they are given | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-142 | SQLite: removing a medicine removes its doses and nothing else | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-143 | SQLite: a backup replaces everything | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-144 | SQLite: preferences are saved and replaced | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-145 | browser: a medicine and its doses are read back identical | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-146 | browser: logging and undoing a dose is saved, together with the stock | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-147 | browser: an edited medicine is saved, and its doses only when they are given | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-148 | browser: removing a medicine removes its doses and nothing else | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-149 | browser: a backup replaces everything | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-150 | browser: preferences are saved and replaced | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-151 | a write that fails in the middle changes nothing (atomic) | RNF-06, DEF-16, DEF-18, RI-07 | Aprobada |
| TC-152 | a database of v1.1.0 is upgraded without losing doses, only once | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-153 | medicines are read by name and doses by time | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-154 | a full or missing browser storage raises an error: a dose is never lost in silence (DEF-16) | RNF-06, DEF-16, DEF-18, RI-07 | Aprobada |
| TC-155 | damaged data or a blocked storage does not stop the app from opening | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-156 | data saved by v1.1.0 in the browser is still read | RNF-06, DEF-18, RI-07 | Aprobada |
| TC-157 | the browser storage is used only when the browser allows it | RNF-06, RNF-08, DEF-18, RI-07 | Aprobada |
| TC-34 | a dose before its time is pending | RF-04 | Aprobada |
| TC-35 | a dose 30 minutes late is still pending | RF-04 | Aprobada |
| TC-36 | a dose 61 minutes late is missed | RF-04 | Aprobada |
| TC-37 | exactly 60 minutes late is the last pending moment (boundary) | RF-04 | Aprobada |
| TC-38 | a taken dose stays taken after the grace time | RF-04 | Aprobada |
| TC-39 | a custom grace of 0 minutes marks the dose missed 1 minute later | RF-04 | Aprobada |
| TC-40 | next dose is the earliest one the user can still take | RF-04 | Aprobada |
| TC-41 | there is no next dose when every dose is logged | RF-04 | Aprobada |
| TC-42 | doses of one day are filtered and sorted by time | RF-04 | Aprobada |
| TC-43 | summary counts taken, skipped, missed and pending doses | RF-05 | Aprobada |
| TC-44 | logging by id changes only that dose and returns a new list | RF-04 | Aprobada |
| TC-45 | logging an unknown id is rejected | RF-04 | Aprobada |
| E2E-58 | one sentence registers a medicine in 3 taps, and only after the yes | RF-32, RNF-01, DEF-38, DEF-39, RI-12 | Aprobada |
| E2E-59 | the voice is recognised on the device and, of several versions, the one that makes sense is used | RF-32, DEF-42 | Aprobada |
| E2E-60 | the service of the browser is used only after accepting it; typing is always possible | RF-32, RNF-04 | Aprobada |
| E2E-61 | a failure of the voice is explained and nothing is lost: not-allowed | RF-32 | Aprobada |
| E2E-62 | a failure of the voice is explained and nothing is lost: no-speech | RF-32 | Aprobada |
| E2E-63 | a failure of the voice is explained and nothing is lost: network | RF-32 | Aprobada |
| E2E-64 | Medi opens also where the engine of the browser is broken (DEF-33) | RF-32, DEF-33 | Aprobada |
| E2E-65 | an emergency is answered with the numbers to call, never with a form | RF-32 | Aprobada |
| E2E-66 | a sentence that is not understood changes nothing and offers what it could be | RF-32 | Aprobada |
| E2E-67 | what another person took is not logged as a dose of the user (DEF-31) | RF-32, DEF-31, RI-12 | Aprobada |
| E2E-68 | a missing datum is asked, and "no" saves nothing | RF-32, RI-12 | Aprobada |
| E2E-69 | the same in Spanish | RF-32 | Aprobada |
| E2E-70 | a medicine of some days of the week appears only on those days | RF-26 | Aprobada |
| E2E-71 | a medicine of when it is needed respects the hours between doses and the limit of the day | RF-27 | Aprobada |
| E2E-72 | a measurement is compared with published limits and an impossible one is refused | RF-28 | Aprobada |
| E2E-73 | an appointment keeps its questions, and both go to the report for the doctor | RF-29 | Aprobada |
| E2E-74 | an own reminder appears in Today until it is done | RF-31 | Aprobada |
| E2E-75 | how the person feels is saved with its symptoms | RF-28 | Aprobada |
| E2E-76 | the emergency card is read by any camera, without internet and without the app | RF-30 | Aprobada |
| E2E-77 | the family opens the link and sees the day; no server receives it | RF-34, RNF-04 | Aprobada |
| E2E-78 | a damaged link opens the app, without errors | RF-34, RNF-07 | Aprobada |
| E2E-79 | the pillbox counts the week and is filled one compartment at a time | RF-33 | Aprobada |
| E2E-80 | the official photo chosen for a medicine is the one seen at the time of the dose | RF-24 | Aprobada |
| E2E-81 | the code of a loose pill finds it in the official list, with the warning | RF-25, RI-13 | Aprobada |
| E2E-82 | the photo of a pill is measured on the device and compared with the medicines of the person | RF-25, DEF-34, RI-13 | Aprobada |
| E2E-83 | the box and its current label are asked only on a tap, and only the name is sent | RF-24, RNF-04 | Aprobada |
| E2E-84 | a second medicine gets another colour, to tell them apart | RF-01 | Aprobada |
| E2E-33 | everything is still there after the app is closed and opened again (RF-07) | RNF-06 | Aprobada |
| E2E-01 | a first-time user registers a medicine answering one question per screen, with the usual plan ready | RF-01, RF-02, RNF-01, DEF-27 | Aprobada |
| E2E-02 | a question with a wrong answer is explained, does not let go on and saves nothing | RF-01 | Aprobada |
| E2E-03 | one tap logs the dose and undo returns it to pending | RF-04, RF-07, RNF-01, DEF-03 | Aprobada |
| E2E-34 | a dose skipped on purpose is not counted as taken | RF-04 | Aprobada |
| E2E-04 | a reminder can be postponed 10 minutes up to 3 times | RF-06 | Aprobada |
| E2E-05 | a dose not logged in 60 minutes is missed, and can still be corrected (DEF-12) | RF-04, RF-05, DEF-01, DEF-12 | Aprobada |
| E2E-06 | a medicine registered in the afternoon does not create missed doses (DEF-10) | RF-02, DEF-10 | Aprobada |
| E2E-07 | a dose of later asks before it is logged: no accidental double dose (DEF-11) | RF-04, DEF-11, RI-02 | Aprobada |
| E2E-08 | a quick double tap on save creates only one medicine (DEF-15) | RF-01, DEF-15, RI-02 | Aprobada |
| E2E-09 | the text of a prescription fills the form | RF-12 | Aprobada |
| E2E-10 | the photo of a box is read on the device, under the real content policy | RF-12, RNF-04, RI-04 | Aprobada |
| E2E-11 | a photo without medicine changes nothing and says it | RF-12, RI-04 | Aprobada |
| E2E-12 | a medicine is edited, its past is kept and its stock goes down with each dose | RF-16, RF-17, RF-21, RF-26 | Aprobada |
| E2E-13 | removing a medicine asks first | RF-07, DEF-02 | Aprobada |
| E2E-14 | two medicines whose label warns about each other are flagged with the sentence and its source | RF-14, RI-06 | Aprobada |
| E2E-15 | a name outside the catalogue is never shown as safe | RF-14, RI-05 | Aprobada |
| E2E-16 | the first own medicine replaces the samples (DEF-13) | RF-23, DEF-13 | Aprobada |
| E2E-17 | the report has the figures of the period and is copied where there is no share sheet | RF-08, RI-03 | Aprobada |
| E2E-18 | the calendar shows each day and its doses, and the curve gives the same average as text | RF-15 | Aprobada |
| E2E-19 | the app estimates the dose at risk from the history and explains why | RF-13, RI-09 | Aprobada |
| E2E-20 | the app does not estimate anything without enough history | RF-13, RI-09 | Aprobada |
| E2E-21 | the calendar file and the clinical file have the doses of the user | RF-18, RF-19 | Aprobada |
| E2E-22 | a backup brings everything back after deleting the data; another file changes nothing | RF-20, RI-07 | Aprobada |
| E2E-23 | Spanish on every screen, also for data already saved, and the choice is kept | RF-09, DEF-27 | Aprobada |
| E2E-24 | night mode and large text are kept after closing | RF-10, RI-10 | Aprobada |
| E2E-25 | the introduction is shown only the first time and can be seen again | RF-11, DEF-26 | Aprobada |
| E2E-26 | the greeting follows the hour and the name, and the name is not in the report | RF-22 | Aprobada |
| E2E-27 | sounds play when a dose is logged, and not after turning them off | RF-22 | Aprobada |
| E2E-28 | the dose is read aloud only with a voice of the device | RF-22, RNF-04, RI-08 | Aprobada |
| E2E-29 | finishing the day is celebrated, and with reduced motion there is no confetti | RF-22 | Aprobada |
| E2E-30 | the help video of each language can be played | RF-22, RI-10 | Aprobada |
| E2E-31 | with permission, the reminder sounds at the time of the dose and not before | RF-03, RNF-02, RI-01 | Aprobada |
| E2E-32 | a user who blocked the reminders is told, instead of trusting an alarm that will not sound | RF-03, RI-01 | Aprobada |
| E2E-85 | nothing moves by itself for more than five seconds (WCAG 2.2.2) | RNF-05, DEF-50 | Aprobada |
| E2E-40 | no accessibility problem on any screen: day | RNF-05, DEF-40, RI-10 | Aprobada |
| E2E-41 | no accessibility problem on any screen: night | RNF-05, DEF-40, RI-10 | Aprobada |
| E2E-42 | no accessibility problem on any screen: large text | RNF-05, DEF-25, DEF-40, RI-10 | Aprobada |
| E2E-43 | every control has a name and is at least 44 px high | RNF-05, DEF-24, RI-10 | Aprobada |
| E2E-44 | the main task is done with the keyboard alone, and the focus is always visible | RNF-05, RI-10 | Aprobada |
| E2E-45 | no side scrolling on a 320 px screen with large text (WCAG 1.4.10) | RNF-05, RNF-08, DEF-25, DEF-35, DEF-41, DEF-52, RI-10 | Aprobada |
| E2E-46 | without internet the app opens, logs a dose and keeps it | RNF-06, RNF-08, DEF-27 | Aprobada |
| E2E-47 | when the storage is full the user is told and the dose is not shown as logged (DEF-16) | RNF-06, DEF-16, RI-07 | Aprobada |
| E2E-48 | damaged data does not stop the app from opening | RNF-06 | Aprobada |
| E2E-49 | the answer has the security headers of the real deployment | RNF-04, RNF-07, DEF-27, RI-08 | Aprobada |
| E2E-50 | the browser refuses to send the data to another server, even if the code tried (RNF-04) | RNF-04, RI-08 | Aprobada |
| E2E-51 | a name with code is shown as text | RNF-07, RI-08 | Aprobada |
| E2E-52 | the app opens and every action answers in 2 seconds or less | RNF-03, DEF-45 | Aprobada |
| E2E-53 | one year of history with eight medicines still answers in 2 seconds | RNF-03, DEF-22, DEF-45 | Aprobada |
| E2E-54 | the same app on a desktop: side navigation, two columns and the same tasks | RNF-05, RNF-08, DEF-23, DEF-26, DEF-40 | Aprobada |
| E2E-55 | it can be installed: complete manifest and icons | RNF-08 | Aprobada |
| E2E-56 | the first visit downloads less than 1 MB | RNF-03 | Aprobada |
| E2E-57 | the quality dashboard opens beside the installed app, readable and without findings (DEF-28) | DEF-28, DEF-57 | Aprobada |
