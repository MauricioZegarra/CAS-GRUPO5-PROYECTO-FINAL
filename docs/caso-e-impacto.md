# Caso e impacto

Qué problema resuelve MediFácil, para quién, qué valor da y con qué evidencia podría convertirse en un emprendimiento. Cada cifra lleva su fuente. Lo que es un supuesto está marcado como supuesto.

## 1. El problema

Una persona con un tratamiento largo tiene que recordar qué tomar, cuánto y a qué hora, todos los días.

| Evidencia | Fuente |
|---|---|
| En países desarrollados, solo cerca de la mitad de las personas con enfermedades crónicas sigue su tratamiento | [OMS, 2003](https://iris.who.int/handle/10665/42682) |
| En el Perú, el 79,3 % de las personas de 60 años a más tiene un problema crónico de salud (76,2 % en 2012) | [INEI, informe técnico de 2025](https://www.inei.gob.pe/media/MenuRecursivo/boletines/informetecnico_situacionpoblacionadultamayor_iit25.pdf) |
| Las personas de 60 años a más son el 14,3 % de la población peruana en 2025 | El mismo informe del INEI |
| El 51,2 % de ellas usa internet y el 82,7 % usa celular | [INEI, tercer trimestre de 2025](https://www.inei.gob.pe/media/MenuRecursivo/boletines/tic-iii-trimestre_2025_1.pdf) |

De ahí salen tres condiciones del producto: funcionar sin internet, no pedir escritura y entenderse sin ayuda.

## 2. Lo que falla en las aplicaciones actuales

Se leyeron las reseñas públicas de cinco aplicaciones conocidas en la App Store de Estados Unidos, España, México y Perú: **3 928 reseñas, 1 057 de ellas con 1 a 3 estrellas**, de 2013 a diciembre de 2026.

| Motivo de queja | Reseñas | Parte de las de 1 a 3 estrellas (IC 95 %) | Aciertos de la regla al releer |
|---|---|---|---|
| Publicidad o cobro por lo básico | 274 | 25,9 % (23,4 a 28,6) | 15 de 20 |
| Se cierra o falla | 186 | 17,6 % (15,4 a 20,0) | 19 de 20 |
| El aviso no llega o no suena | 141 | 13,3 % (11,4 a 15,5) | 14 de 20 |
| Horarios que no se adaptan | 44 | 4,2 % (3,1 a 5,5) | 18 de 20 |
| Pantallas difíciles o recargadas | 37 | 3,5 % (2,6 a 4,8) | 18 de 20 |
| Datos perdidos o cuenta obligada | 18 | 1,7 % (1,1 a 2,7) | 11 de 18 |

**Cómo leerlo.** Una reseña puede tener varios motivos. Quien escribe una reseña no representa a todos los usuarios. Las reglas se corrigieron con una muestra y su acierto se midió con otra, en una primera lectura asistida por IA; la segunda lectura, de una persona, está en los [paquetes de trabajo](equipo/paquetes-de-trabajo.md). Se repite con `npm run research:reviews`. Solo se guardan conteos, nunca el texto ni el autor.

El momento importa: la ficha de Medisafe en [Google Play](https://play.google.com/store/apps/details?id=com.medisafe.android.client) indica que fuera de Estados Unidos la aplicación exige una suscripción después de 14 días de prueba.

## 3. Cómo responde MediFácil

| Queja | Respuesta | Evidencia |
|---|---|---|
| Cobro por lo básico | Todas las funciones de la persona son gratuitas, sin anuncios ni límite de medicinas | Código abierto a revisión |
| Se cierra o falla | Puerta de calidad que detiene la versión ante un solo fallo | [Informe de pruebas](calidad/06-informe-de-pruebas.md) |
| El aviso no llega | Entrega como despertador en Android, segundo aviso y archivo de calendario en la web | RF-03, riesgo RI-01, [protocolo en teléfonos](calidad/05-plan-de-pruebas.md) |
| Horarios rígidos | Horas propias, días alternos, días de la semana, cuando haga falta, dosis que cambian | RF-24 a RF-26 |
| Pantallas difíciles | Una pregunta por pantalla, o una sola frase dicha a Medi | RNF-01: 3 toques con una frase |
| Cuenta obligada | Sin cuenta ni servidor: los datos se quedan en el teléfono | E2E-50 falla si sale una sola petición |

## 4. Usuarios

El detalle está en [usuario objetivo](usuario-objetivo.md). Los perfiles son hipótesis hasta probar la aplicación con personas.

| Usuario | Necesidad | Valor práctico |
|---|---|---|
| Persona con tratamiento largo | Saber qué toca ahora sin pensar | La primera pantalla responde eso, con la foto de su pastilla |
| Familiar o cuidador | Dejar todo listo y ver cómo va | Perfiles por persona y enlace del día que no pasa por un servidor |
| Médico o farmacéutico | Saber qué tomó de verdad | Reporte con adherencia por medicina y archivo FHIR R4 |

## 5. Qué la hace distinta

1. **Hablarle.** «Recuérdame tomar amoxicilina cada 8 horas por siete días» crea el tratamiento después de un sí. No hay modelo en la nube: un analizador propio entiende la frase y nunca guarda sin confirmar.
2. **Reconocer la pastilla** por su código, color y forma, con fotos oficiales. Solo con la apariencia acierta poco, y la aplicación lo dice ([experimento](../research/README.md)).
3. **Aprender los olvidos** de cada persona en su teléfono y explicar por qué avisa dos veces.
4. **Citar, no opinar.** Las menciones entre medicinas muestran la frase de la etiqueta oficial con su enlace.
5. **Calidad a la vista.** El [tablero](https://medifacil-teal.vercel.app/calidad/) es público y dice también lo que no se ha medido.

## 6. Viabilidad como emprendimiento

### Modelo propuesto

La persona no paga nunca. Paga la institución que ya gana cuando el paciente cumple su tratamiento: clínica, aseguradora, cadena de farmacias o programa de salud de una empresa. Recibe acompañamiento, material impreso con códigos QR y reportes que **el paciente decide entregar**.

### Punto de equilibrio

Todo lo de esta tabla es un **supuesto para discutir**, no un dato.

| Costo del primer año (supuesto) | Soles |
|---|---|
| Alojamiento web, plan de pago | 900 |
| Cuenta de Google Play (pago único de 25 dólares) | 93 |
| Cuenta de Apple (99 dólares al año) | 366 |
| Revisión de un químico farmacéutico | 6 000 |
| Prueba con personas: movilidad y compensación | 2 000 |
| Mantenimiento, dos personas a tiempo parcial | 48 000 |
| **Total** | **57 359** |

| Precio por paciente al mes (supuesto) | Pacientes activos para cubrir el costo |
|---|---|
| S/ 2 | 2 390 |
| S/ 3 | 1 594 |
| S/ 5 | 956 |

El costo casi no crece con cada usuario porque no hay servidor que guarde datos: es la ventaja económica de una decisión tomada por privacidad.

### Lo que ya está y lo que falta para vender

| Paso | Estado |
|---|---|
| Producto que funciona, publicado en la web | Hecho: [medifacil-teal.vercel.app](https://medifacil-teal.vercel.app) |
| Evidencia de calidad que un comprador pueda revisar | Hecho |
| Entrevistas a 10 posibles compradores | Falta |
| Prueba con 5 a 8 personas mayores | Falta; protocolo en el [plan de pruebas](calidad/05-plan-de-pruebas.md) |
| Revisión farmacéutica del catálogo | Falta; ficha en `research/out/` |
| Consulta a DIGEMID sobre si califica como dispositivo médico | Falta |
| Publicación en Google Play | Preparada: [guía](publicacion-android.md) |
| Capital semilla | [StartUp Perú](https://startup.proinnovate.gob.pe/) abre concursos por año; montos y plazos se confirman en las bases |

### Riesgos del negocio

| Riesgo | Respuesta |
|---|---|
| Las aplicaciones grandes ya tienen usuarios | Entrar por instituciones y por el idioma y los horarios locales, no por publicidad |
| La institución no ve retorno | Piloto corto que mida retiros de medicinas y consultas, no descargas |
| Una estimación equivocada daña la confianza | La aplicación avisa de más, nunca recomienda cambiar una dosis |
| Cambio de reglas para software médico | Consulta temprana y [riesgos](calidad/08-riesgos.md) con el ciclo de ISO 14971 |

## 7. Cómo se medirá el impacto

| Pregunta | Medida | Meta propuesta |
|---|---|---|
| ¿Una persona mayor puede usarla sola? | Éxito por tarea sin ayuda | 80 % o más |
| ¿Le resulta fácil? | Cuestionario SUS | 70 o más |
| ¿Sigue usándola? | Personas activas a los 30 días | 40 % o más |
| ¿Cumple mejor? | Adherencia con y sin la aplicación, con grupo de comparación y comité de ética | Por definir con un investigador clínico |

Ninguna de estas medidas existe todavía. No se afirma que MediFácil mejore la salud de nadie.
