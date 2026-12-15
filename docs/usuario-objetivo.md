# Para quién es MediFácil

**Los perfiles de esta página son hipótesis, no resultados.** Salen de literatura y del análisis del problema; no se entrevistó a nadie. La prueba con personas del [plan de pruebas](calidad/05-plan-de-pruebas.md), sección 8, sirve para confirmarlos o cambiarlos.

## Usuario principal

Persona de 45 a 80 años con un tratamiento largo y dos o más medicinas al día.

- En los países desarrollados, la adherencia a tratamientos crónicos ronda el 50 % ([OMS, 2003](https://iris.who.int/handle/10665/42682)).
- En el Perú, las personas de 60 años a más usan bastante más el celular que internet: cerca de 8 de cada 10 frente a 5 de cada 10, según notas de prensa con datos del INEI de 2025. Conviene citar la tabla del [informe del INEI](https://www.inei.gob.pe/media/MenuRecursivo/boletines/tic-iii-trimestre_2025_1.pdf). Por eso la app funciona sin conexión.

| Necesita | Qué hace la app |
|---|---|
| Saber qué toca ahora, sin buscar | La primera pantalla es la dosis de ahora, con un botón grande |
| Leer sin esfuerzo | Letra Atkinson Hyperlegible, texto grande, contraste 4,5:1 |
| No confundir pastillas | Color y forma por medicina, siempre con su nombre |
| No escribir en el celular | Hablarle a Medi, foto de la caja o receta pegada; siempre se revisa |
| No tener miedo a equivocarse | Deshacer, confirmar lo que borra, explicar cada error |
| Oír en vez de leer | Lectura en voz alta con voces del propio teléfono |

## Usuarios secundarios

| Quién | Qué busca | Qué usa |
|---|---|---|
| Familiar que ayuda | Dejar todo preparado y ver si se cumple | Registro, progreso, reporte |
| Médico | Adherencia real en un minuto | Reporte de 7 días, archivo FHIR R4 |

## Para quién no es

- Quien necesita que un familiar reciba una alerta automática: la app envía el día con un enlace, pero solo cuando la persona lo comparte.
- Tratamientos que cambian de dosis según un análisis, como insulina o warfarina ajustada.
- Urgencias.

## Recorrido y decisiones de diseño

| Momento | Riesgo | Decisión |
|---|---|---|
| Primera vez | Abandonar ante un formulario largo | Tres pantallas breves y dos caminos: agregar una medicina o explorar con datos de muestra |
| Registrar | Escribir mal el nombre | Voz, foto o texto; valores propuestos; 3 toques con Medi |
| Cada día | No encontrar la dosis | Una sola acción principal; el cielo del encabezado sigue la hora |
| Olvidar | Culpa y abandono | Se dice qué pasó sin reproche y se puede anotar después |
| Mantenerse | Perder el interés | Planta que crece con los días completos; las rachas no castigan un día sin dosis |
| Consulta médica | No recordar | Reporte listo para compartir |

## Comparación con otras aplicaciones

Según sus páginas públicas. No se instalaron ni probaron todas; antes de citar esta tabla hay que comprobarla.

| | MediFácil | Aplicaciones comerciales conocidas (Medisafe, MyTherapy, Dosecast) |
|---|---|---|
| Datos | Solo en el dispositivo, comprobado en cada prueba | Cuenta o nube opcional o necesaria, según la app |
| Interacciones | Frase de la etiqueta oficial, con enlace | Cuando existen, aviso sin la fuente a la vista |
| Estimación de olvidos | En el dispositivo y con sus motivos | No se encontró descrita |
| Código y calidad | Abiertos, con tablero público | Cerrados |
| Familiar a distancia | Enlace que la persona comparte; **sin alerta automática** | Con alerta, en algunas |
| Años en el mercado y usuarios | **Ninguno** | Muchos |

La ventaja no es tener más funciones. Es que cada afirmación de la app se puede comprobar.
