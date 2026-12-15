# Demostración en vivo

Cinco minutos. Cada paso dice qué tocar, qué decir y qué calidad demuestra.

## Antes de empezar

- [ ] Abrir [medifacil-teal.vercel.app](https://medifacil-teal.vercel.app) una vez con internet: después funciona sin conexión.
- [ ] En **Más, Mis datos**, borrar todo y volver a la bienvenida.
- [ ] Permitir el micrófono y los avisos.
- [ ] Tener abiertas otras dos pestañas: el [tablero](https://medifacil-teal.vercel.app/calidad/) y el repositorio.
- [ ] Tener el video de un minuto a mano por si falla la red o el proyector.

En una computadora, `demo/presentar.cmd` muestra la aplicación dentro de un teléfono.

## Recorrido

| Minuto | Qué se hace | Qué se dice | Qué demuestra |
|---|---|---|---|
| 0:00 | Elegir **Mirar con medicinas de ejemplo** | «Rosa toma cuatro medicinas. Esto es lo que ve al despertar» | Una sola pregunta por pantalla |
| 0:30 | Tocar **Ya la tomé** y luego **Deshacer** | «Equivocarse no cuesta nada» | Protección contra errores |
| 1:00 | Abrir **Medi** y decir: «Recuérdame tomar amoxicilina 500 cada 8 horas por siete días» | «Repite lo que entendió y espera un sí» | Adecuación funcional, RF-32 |
| 1:45 | Decir: «Mi presión fue 130 sobre 85» | «También guarda medidas y citas» | RF-28 |
| 2:15 | En **Más**, buscar una pastilla por su código: `E46` (losartán de 50 mg) | «Las fotos son de la Biblioteca Nacional de Medicina de Estados Unidos» | RF-25 |
| 3:00 | Abrir **Progreso** y el reporte para el médico | «Esto se entrega en la consulta, también en el estándar HL7 FHIR» | Interoperabilidad |
| 3:30 | Desconectar la red y recargar | «Sigue funcionando: los datos nunca salieron» | Fiabilidad y seguridad |
| 4:00 | Abrir el tablero | «Cada número sale de una ejecución. Esto es lo que todavía no medimos» | Modelo ISO/IEC 25010 |
| 4:30 | Ejecutar `MediFacil.bat romper S-08` (en otro sistema, `npm run demo:defecto -- S-08`) | «Metemos un defecto a propósito y la puerta lo rechaza» | Aseguramiento de la calidad |

## Si algo falla

| Problema | Qué hacer |
|---|---|
| El micrófono no funciona | Escribir la misma frase: es el mismo camino |
| No hay internet | La aplicación ya abierta sigue; para el tablero, usar las diapositivas |
| El código de la pastilla no aparece | Buscar por color y forma |

## Preguntas probables

| Pregunta | Respuesta corta |
|---|---|
| ¿Usa inteligencia artificial? | Sí, pequeña y en el teléfono: estima olvidos y ordena sugerencias. Entender las frases lo hacen reglas propias, porque se pueden comprobar. No hay modelo en la nube |
| ¿Está certificada? | No. Está preparada para la evaluación ISO/IEC 25000 de mantenibilidad; el camino está escrito |
| ¿La probaron con pacientes? | No todavía. El protocolo está listo, y la estimación de olvidos se evaluó con datos simulados |
| ¿Reconoce cualquier pastilla? | No. Con el código impreso acierta mucho más que por apariencia, y son pastillas del mercado de Estados Unidos |
| ¿Cómo saben que las pruebas sirven? | Cambiamos el código en miles de puntos y sembramos fallos graves: medimos cuántos se detectan |
