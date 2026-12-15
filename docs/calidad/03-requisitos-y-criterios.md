# Requisitos y criterios de aceptación

Generado por `npm run quality:docs` con los resultados del 15 de diciembre de 2026, 12:21 p. m. (versión 2.0.0, Node v22.14.0). No editar a mano.

**43 de 43 requisitos aceptados.** Un requisito se acepta cuando pasan todas sus pruebas en todas las corridas. La fuente es [requisitos.json](../../quality/requisitos.json).

## RF-01. Registrar un medicamento con datos validados

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Adecuación funcional | Alcance inicial (v0.2) | TC-01 a TC-05, TC-08, TC-11 a TC-20, TC-46 a TC-56, TC-90, TC-169, TC-256, E2E-01 a E2E-02, E2E-08, E2E-84 | Aceptado |

- Dado un nombre, cuando se responde cada pregunta o se acepta lo propuesto, entonces la medicina aparece en Hoy con su próxima dosis.
- Dada una respuesta fuera de sus límites, entonces se explica el error en palabras, no se pasa a la siguiente pregunta y no se guarda nada.
- Dado un doble toque rápido en Guardar, entonces se crea una sola medicina.

## RF-02. Generar el calendario de todo el tratamiento

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Adecuación funcional | Alcance inicial (v0.2) | TC-06 a TC-07, TC-21 a TC-29, TC-122 a TC-125, E2E-01, E2E-06 | Aceptado |

- Dado un tratamiento válido, entonces el número de dosis es días × 24 / frecuencia, redondeado hacia arriba, y todas están al mismo intervalo.
- Dado un registro hecho después de la primera hora, entonces el calendario empieza en la próxima dosis y ninguna nace perdida.
- Dado un cambio de hora de verano, entonces la dosis de las 08:00 sigue a las 08:00.

## RF-03. Recordar cada dosis con una notificación local

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Fiabilidad | Alcance inicial (v0.2) | TC-83 a TC-86, TC-92, TC-101 a TC-102, TC-116, TC-118 a TC-121, TC-158 a TC-168, TC-170, TC-183, TC-185, TC-273 a TC-274, E2E-31 a E2E-32, TC-336 a TC-337 | Aceptado |

- Dadas dosis pendientes futuras, entonces el teléfono recibe un aviso por hora, con nombre y cantidad, sin pasar del límite del sistema.
- Dado un tratamiento más largo que el límite, entonces el último aviso pide abrir la app: los avisos nunca terminan en silencio.
- Dados varios cambios seguidos, entonces solo queda programado el último plan, sin avisos duplicados.
- Dado un permiso negado, entonces la app lo dice en vez de prometer una alarma que no sonará.
- Dado un teléfono que no permite alarmas exactas, entonces Hoy dice que el aviso puede llegar hasta una hora tarde y ofrece el permiso.

## RF-04. Registrar cada dosis como tomada u omitida

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Adecuación funcional | Alcance inicial (v0.2) | TC-09, TC-30, TC-34 a TC-42, TC-44 a TC-45, TC-103, TC-109, TC-111, TC-123, TC-126 a TC-127, TC-173 a TC-174, TC-251, TC-261, E2E-03, E2E-05, E2E-07, E2E-34 | Aceptado |

- Dada una dosis que toca ahora, cuando se pulsa Ya la tomé, entonces queda registrada con un toque y se muestra la siguiente.
- Dada una dosis de más tarde, entonces la app pregunta antes de registrarla.
- Dada una dosis olvidada de las últimas 48 horas, entonces se puede corregir y queda marcada como registrada tarde.

## RF-05. Mostrar historial, dosis perdidas y adherencia

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Adecuación funcional | Alcance inicial (v0.2) | TC-10, TC-31 a TC-33, TC-43, TC-67 a TC-72, TC-81, TC-87, TC-108, E2E-05 | Aceptado |

- Dada una dosis sin registrar, cuando pasan más de 60 minutos, entonces se cuenta como perdida.
- La adherencia es tomadas / (tomadas + omitidas + perdidas); sin dosis vencidas no hay porcentaje, ni siquiera 0 %.

## RF-06. Posponer un recordatorio 10 minutos, hasta 3 veces

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Protección | Análisis de riesgos (v1.0) | TC-57 a TC-62, TC-85, TC-175, TC-252, E2E-04 | Aceptado |

- Cada posposición mueve la dosis 10 minutos desde ahora o desde su hora, la que sea más tarde; después de la tercera la opción desaparece.

## RF-07. Corregir errores: deshacer y confirmar lo que borra

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Capacidad de interacción | DEF-02 y DEF-03 (v1.0) | TC-63 a TC-66, TC-127, TC-171 a TC-172, TC-179, TC-184, E2E-03, E2E-13 | Aceptado |

- Deshacer devuelve la dosis a pendiente y la unidad al stock.
- Quitar una medicina pide confirmación y borra también sus dosis y avisos.

## RF-08. Compartir un reporte de adherencia con el médico

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Compatibilidad | v1.0 | TC-73 a TC-78, TC-82, TC-91, TC-104 a TC-107, TC-113 a TC-115, TC-259, E2E-17, TC-364 | Aceptado |

- El reporte de 7 días es texto plano con adherencia general y por medicina, dosis no tomadas, registros tardíos y aviso de salud.
- Si los datos son de muestra, la primera línea lo dice.

## RF-09. Usar la app en español o inglés

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Capacidad de interacción | v1.1 | TC-88 a TC-94, TC-97, TC-181, E2E-23 | Aceptado |

- Un toque cambia todas las pantallas, el reporte y los avisos; la elección se conserva al reabrir.

## RF-10. Cambiar entre día y noche, y agrandar el texto

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Capacidad de interacción | v1.1; texto grande en v2.0 | TC-95 a TC-99, E2E-24 | Aceptado |

- Un toque cambia todas las pantallas; el contraste se mantiene en ambos modos y la elección se conserva.

## RF-11. Introducción en el primer uso

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Capacidad de interacción | v1.1 | TC-95, E2E-25 | Aceptado |

- Aparece solo la primera vez y se puede volver a ver desde Ajustes.

## RF-12. Llenar el formulario con la foto de la caja o el texto de la receta

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Adecuación funcional | v2.0: escribir es la parte más difícil del registro | TC-201 a TC-222, TC-264 a TC-265, TC-268, TC-270 a TC-272, TC-275, E2E-09 a E2E-11 | Aceptado |

- Dada la foto de una caja con un principio activo del catálogo, entonces se llenan nombre y concentración, y la persona revisa antes de guardar.
- Dado un texto que no se entiende, entonces no se inventa ningún dato: el campo queda vacío y la app lo dice.
- La foto se lee en el dispositivo y no se guarda ni se envía.

## RF-13. Estimar qué dosis puede olvidarse y reforzar su aviso

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Adecuación funcional | v2.0 | TC-117, TC-182, TC-186 a TC-200, TC-254 a TC-255, TC-258, E2E-19 a E2E-20 | Aceptado |

- Con menos de 14 dosis vencidas no se muestra ninguna estimación.
- Dado un riesgo alto, entonces la app dice por qué y envía un segundo aviso a los 20 minutos, que se puede desactivar.
- La estimación de una dosis usa solo lo ocurrido antes de ella y se calcula en el dispositivo.

## RF-14. Avisar cuando la etiqueta oficial de una medicina menciona otra

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Protección | v2.0 | TC-223 a TC-233, TC-268 a TC-269, E2E-14 a E2E-15, TC-367 | Aceptado |

- El aviso cita la frase de la etiqueta de la FDA y su fuente, y pide consultar al médico; nunca ordena suspender.
- Una medicina fuera del catálogo se muestra como no revisada, nunca como segura.

## RF-15. Ver la evolución de la adherencia

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Adecuación funcional | v2.0 | TC-133 a TC-135, TC-247, TC-262 a TC-263, E2E-18 | Aceptado |

- Calendario y curva por día, racha de días completos y lo mismo en texto; un día sin dosis no cuenta como falla.

## RF-16. Editar un medicamento sin perder su historial

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Adecuación funcional | v2.0: antes había que borrar y perder todo | TC-128 a TC-132, TC-178, TC-257, E2E-12 | Aceptado |

- Lo ya registrado no cambia; solo se reemplazan las dosis futuras y una dosis adelantada no se pide otra vez.

## RF-17. Llevar la cuenta de las unidades que quedan

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Podría | Adecuación funcional | v2.0 | TC-136 a TC-138, TC-171 a TC-172, E2E-12 | Aceptado |

- Cada toma resta una unidad de dosis y deshacer la devuelve; la cuenta nunca baja de cero y avisa cuando quedan pocos días.

## RF-18. Llevar los avisos al calendario del teléfono

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Podría | Compatibilidad | v2.0 | TC-234 a TC-236, TC-267, E2E-21 | Aceptado |

- El archivo cumple RFC 5545, con una alarma por dosis futura, y lo abre cualquier calendario.

## RF-19. Entregar el historial en el estándar clínico HL7 FHIR R4

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Podría | Compatibilidad | v2.0 | TC-237 a TC-239, E2E-21 | Aceptado |

- El archivo valida contra el esquema oficial de HL7, usa códigos RxNorm y no identifica a la persona.

## RF-20. Guardar, recuperar y borrar los datos propios

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Seguridad | v2.0: los datos solo están en el teléfono | TC-180, TC-240 a TC-242, TC-266, E2E-22, TC-356, TC-361 | Aceptado |

- La copia recupera exactamente lo mismo.
- Un archivo dañado o ajeno se rechaza entero y no cambia nada.
- Borrar todo pide confirmación.

## RF-21. Reconocer cada medicina por su color y su forma

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Capacidad de interacción | v2.0: usuarios que no leen bien un nombre largo | TC-243 a TC-245, TC-248 a TC-249, E2E-12 | Aceptado |

- Cada medicina nueva recibe un color libre y el dibujo de su forma; el nombre siempre acompaña al color.

## RF-22. Acompañar: saludo, voz, sonidos, planta y video de ayuda

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Podría | Capacidad de interacción | v2.0 | TC-246 a TC-247, TC-250, TC-260, E2E-26 a E2E-30, TC-329 | Aceptado |

- El nombre es opcional y no sale en el reporte.
- Los sonidos se pueden apagar y con movimiento reducido no hay confeti.
- La voz solo usa voces instaladas en el dispositivo.

## RF-23. Conocer la app con datos de muestra

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Capacidad de interacción | v1.0; separado de los datos propios en v2.0 | TC-79 a TC-80, TC-112, TC-176, E2E-16 | Aceptado |

- La muestra está señalada, no hace sonar avisos y se retira sola con la primera medicina propia.

## RF-24. Ver la foto oficial de cada pastilla y la etiqueta vigente de la caja

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Adecuación funcional | Comparación con las apps del mercado y con la receta real (v2.0) | TC-320, TC-323 a TC-327, E2E-80, E2E-83, TC-366, TC-368 | Aceptado |

- Dado un nombre del catálogo, entonces se ofrecen fotos oficiales de ese principio activo, primero las de la misma concentración.
- Dada una foto elegida, entonces es la que se ve a la hora de la dosis.
- Dado un toque en «Buscar ahora», entonces se consulta la fuente oficial enviando solo el nombre; sin el toque no sale nada.

## RF-25. Reconocer una pastilla suelta por su foto o su código

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Adecuación funcional | Comparación con las apps del mercado y con la receta real (v2.0) | TC-315 a TC-319, TC-321 a TC-322, E2E-81 a E2E-82, TC-365, TC-369 a TC-376 | Aceptado |

- Dada la foto de una sola pastilla, entonces se mide en el teléfono y se comparan las medicinas propias y la lista oficial.
- Dada una foto que no sirve, entonces se dice por qué y cómo repetirla.
- Siempre se dice «se parece», nunca «es» ni «no es la tuya», y se pide confirmar con el farmacéutico.

## RF-26. Horarios como los de la receta: horas fijas, días de la semana, con comida y sin fecha de fin

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Adecuación funcional | Comparación con las apps del mercado y con la receta real (v2.0) | TC-276 a TC-279, TC-283 a TC-286, E2E-12, E2E-70, TC-338, TC-355, TC-360 | Aceptado |

- Dadas horas y días elegidos, entonces solo hay dosis en ellos.
- Dado un tratamiento sin fin, entonces las dosis nunca se terminan ni se repiten.

## RF-27. Medicinas de «solo cuando la necesito» con espera y límite diario

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Protección | Comparación con las apps del mercado y con la receta real (v2.0) | TC-280 a TC-282, E2E-71 | Aceptado |

- Dada una toma, entonces la siguiente no se ofrece antes de las horas indicadas ni sobre el máximo de 24 horas.

## RF-28. Anotar presión, glucosa, peso y cómo se siente

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Adecuación funcional | Comparación con las apps del mercado y con la receta real (v2.0) | TC-289 a TC-291, TC-295 a TC-296, E2E-72, E2E-75 | Aceptado |

- Dado un valor imposible, entonces se rechaza y se explica.
- Dado un valor fuera de los límites publicados, entonces se dice con su fuente y qué hacer.

## RF-29. Citas médicas con sus preguntas

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Adecuación funcional | Comparación con las apps del mercado y con la receta real (v2.0) | TC-294, TC-300, E2E-73, TC-358 | Aceptado |

- Dada una cita, entonces se avisa un día y dos horas antes, y sus preguntas salen en el reporte.

## RF-30. Ficha de emergencia que cualquier cámara lee sin internet

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Adecuación funcional | Comparación con las apps del mercado y con la receta real (v2.0) | TC-299, E2E-76, TC-362 | Aceptado |

- Dada la ficha llena, entonces el código contiene lo escrito y las medicinas, y nada más.

## RF-31. Recordatorios propios

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Podría | Adecuación funcional | Comparación con las apps del mercado y con la receta real (v2.0) | TC-293, E2E-74, TC-357 | Aceptado |

- Dado un recordatorio diario, entonces vuelve al día siguiente; uno de un solo día termina al marcarlo.

## RF-32. Hablar o escribir a Medi y que guarde lo que se dijo

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Adecuación funcional | Comparación con las apps del mercado y con la receta real (v2.0) | TC-301 a TC-314, TC-328, E2E-58 a E2E-69, TC-330 a TC-335, TC-339 a TC-352 | Aceptado |

- Dada una frase, entonces se repite el cambio exacto y solo se guarda después del «sí».
- Dado un dato que falta, entonces se pregunta.
- Dada una emergencia, entonces se muestran los números para llamar antes que cualquier otra cosa.
- Dada una voz que no se entiende, un permiso negado o un motor dañado, entonces se explica y se puede escribir.
- La voz se convierte en texto en el dispositivo; el servicio del fabricante se usa solo después de aceptarlo.

## RF-33. Llenar el pastillero de la semana sin contar de memoria

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Podría | Adecuación funcional | Comparación con las apps del mercado y con la receta real (v2.0) | TC-287 a TC-288, E2E-79, TC-359 | Aceptado |

- Dada la semana, entonces cada compartimiento muestra las unidades exactas y se avisa cuántas faltan.

## RF-34. Enviar el día a un familiar sin cuenta ni servidor

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Adecuación funcional | Comparación con las apps del mercado y con la receta real (v2.0) | TC-297 a TC-298, E2E-77 a E2E-78, TC-363 | Aceptado |

- Dado el enlace, entonces el familiar ve las dosis del día y ningún servidor recibe los datos.

## RNF-01. Tarea principal corta y sin cargar la memoria

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Capacidad de interacción | Alcance inicial; cambió en 2.0: antes era un formulario de 3 toques con todo junto, que la revisión de la interfaz encontró confuso | E2E-01, E2E-03, E2E-58 | Aceptado |

- Registrar una medicina con una frase: 3 toques o menos.
- Registrarla paso a paso con lo propuesto: una pregunta por pantalla y 7 toques o menos.
- Registrar una dosis: 1 toque.

## RNF-02. Aviso a la hora de la dosis

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Fiabilidad | Alcance inicial | TC-84, TC-163 a TC-165, TC-167, E2E-31, TC-336 | Aceptado |

- El aviso se programa en el minuto exacto y en Android se entrega como despertador. La entrega real en un teléfono se mide aparte: ver el plan de pruebas, sección 7.

## RNF-03. Cada respuesta en 2 segundos o menos

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Eficiencia de desempeño | Alcance inicial | E2E-52 a E2E-53, E2E-56 | Aceptado |

- Abrir, cambiar de sección y registrar: 2 000 ms o menos, también con un año de historial y ocho medicinas.
- Primera visita menor que 1 MB.

## RNF-04. Los datos de salud no salen del dispositivo

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Seguridad | Alcance inicial | TC-236, E2E-10, E2E-28, E2E-49 a E2E-50, TC-297, TC-325, E2E-60, E2E-77, E2E-83 | Aceptado |

- Cero peticiones a otros servidores en todas las pruebas de punta a punta, y el navegador las bloquea aunque el código lo intentara.

## RNF-05. Accesibilidad WCAG 2.2 nivel AA

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Capacidad de interacción | v2.0: la persona usuaria es un adulto mayor | TC-98 a TC-99, E2E-40 a E2E-45, E2E-54, E2E-85 | Aceptado |

- Sin hallazgos automáticos de axe en cuatro aspectos, contraste de 4,5:1, controles de 44 px o más, uso completo con teclado y sin desplazamiento lateral a 320 px.

## RNF-06. Ningún registro se pierde en silencio

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Fiabilidad | DEF-16 (v2.0) | TC-110, TC-139 a TC-157, TC-177, TC-251, TC-253, E2E-33, E2E-46 a E2E-48, TC-292, TC-353 a TC-354 | Aceptado |

- Si el almacenamiento falla, la pantalla muestra lo que de verdad está guardado y lo avisa.
- Los datos se conservan al cerrar, sin internet y al actualizar desde versiones anteriores.

## RNF-07. Resistir contenido malicioso

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Seguridad | v2.0 | TC-236, TC-241 a TC-242, E2E-49, E2E-51, TC-298, TC-300, TC-324, TC-326 a TC-327, E2E-78 | Aceptado |

- Cabeceras de seguridad en la versión publicada; un nombre con código se muestra como texto; un archivo ajeno no se carga.

## RNF-08. El mismo producto en teléfono, tableta, computadora e instalado

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debería | Flexibilidad | v2.0 | TC-157, TC-163 a TC-164, TC-166, E2E-45 a E2E-46, E2E-54 a E2E-55 | Aceptado |

- Las mismas tareas en 320 px y en escritorio; se instala y abre sin internet.

## RNF-09. Cambiar sin romper

| Prioridad | Característica | Origen | Verificación | Resultado |
|---|---|---|---|---|
| Debe | Mantenibilidad | Era RNF-05 hasta v1.1, limitado al dominio | Medidas MA-1, MA-2, MA-3, MA-4 | Aceptado |

- Cobertura de ramas de 90 % o más y 85 % o más de defectos inyectados detectados en cada capa con lógica; cero hallazgos de análisis estático.
