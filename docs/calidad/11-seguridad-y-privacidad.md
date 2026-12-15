# Seguridad y privacidad

## 1. Postura

**El tratamiento de la persona se queda en su dispositivo.** No hay cuenta, analítica ni inteligencia artificial en la nube. Un estudio de 24 aplicaciones de medicinas muy usadas encontró que 19 (79 %) compartían datos de usuarios ([Grundy y otros, BMJ 2019](https://doi.org/10.1136/bmj.l920)). Aquí no es solo una promesa: en la web el navegador bloquea cualquier petición a otro servidor (`connect-src 'self'`), y cada prueba de punta a punta falla si ocurre una.

Hay **tres salidas**, y las tres las inicia la persona:

1. Comparte un archivo: reporte, copia, calendario, historial clínico o el día para su familia.
2. Toca «Buscar ahora» en una medicina: viaja **el nombre de esa medicina** a una función propia, que pregunta a RxNav y DailyMed y no guarda nada.
3. Acepta el servicio de voz del fabricante, si su dispositivo no convierte la voz por sí solo: viaja el audio. Antes se le explica y siempre puede escribir.

## 2. Datos

| Dato | Dónde está | Cuándo sale |
|---|---|---|
| Medicinas, dosis y registros | SQLite en el teléfono; almacenamiento local en el navegador | Al compartir el reporte, la copia, el calendario o el archivo FHIR |
| Medidas, citas y ficha de emergencia | El mismo almacenamiento | Al compartir la copia o el reporte, o al mostrar el código QR de la ficha |
| Nombre (opcional) | Preferencias | Nunca: no está en el reporte ni en el archivo FHIR |
| Foto de la caja o de búsqueda | Memoria, mientras se lee | Nunca; no se guarda |
| Foto de la propia pastilla | El mismo almacenamiento, reducida | Solo dentro de la copia |
| Voz | No se guarda audio | Solo con el permiso del punto 3 |
| Nombre de una medicina consultada | No se guarda | Al tocar «Buscar ahora» |
| Estimación de olvidos | Se calcula al abrir; no se guarda | Nunca |

## 3. Amenazas (STRIDE)

| Amenaza | Ejemplo | Control | Evidencia |
|---|---|---|---|
| Suplantación | Otra página muestra la app dentro de un marco | `frame-ancestors 'none'` | E2E-49 |
| Alteración | Archivo de copia manipulado | Se valida cada campo; con uno malo se rechaza todo | TC-241, TC-266 |
| Alteración | Código en el nombre de una medicina | Se muestra como texto; política sin código en línea | E2E-51 |
| Alteración | Salto de línea en un nombre para añadir eventos al calendario | Se escapan los caracteres especiales | TC-236 |
| Alteración | Pedir a la función propia una dirección cualquiera | Solo acepta códigos con la forma exacta de DailyMed; sin redirecciones, con límite de tiempo y tamaño | Pruebas de `server/medicine.mjs` |
| Repudio | No aplica: un solo usuario y ningún tercero confía en el registro | | |
| Divulgación | Una dependencia intenta enviar datos | Bloqueado por el navegador | E2E-50 |
| Divulgación | Otra persona abre el teléfono | Depende del bloqueo del teléfono | **Riesgo aceptado** |
| Denegación | Copia gigante que bloquea la app | Límite de 100 000 dosis y 200 caracteres por texto | TC-241 |
| Elevación | Dependencia con una vulnerabilidad conocida | `npm audit` sin hallazgos en cada versión | SE-2 |

## 4. OWASP MASVS

| Grupo | Estado |
|---|---|
| Almacenamiento | Datos en el espacio privado de la app. **Sin cifrado propio**: los protege el cifrado del sistema. Una base cifrada (SQLCipher) es la mejora siguiente si se publica en tiendas |
| Criptografía | No usa claves ni algoritmos propios |
| Autenticación | No aplica: no hay cuenta. Un bloqueo con huella es una mejora posible |
| Red | Solo habla con su propio origen, por HTTPS con HSTS |
| Plataforma | Permisos mínimos: avisos, alarma exacta, cámara y micrófono, pedidos al usarlos. La compilación falla si el paquete pide otro |
| Código | Dependencias fijas y sin vulnerabilidades conocidas; entradas validadas |
| Resistencia a la manipulación | No aplica: no hay secretos que proteger dentro de la app |
| Privacidad | Sin identificadores, sin rastreo |

## 5. Ley 29733 (Perú)

Los datos de salud son sensibles. El reglamento vigente es el [Decreto Supremo 016-2024-JUS](https://www.gob.pe/institucion/anpd/normas-legales/6554453-16-2024-jus), en vigor desde marzo de 2025.

Con el diseño actual el equipo no guarda datos personales: quedan en el dispositivo de la persona. La consulta de una medicina pasa por la función propia sin quedar registrada por el código; el alojamiento conserva sus registros técnicos habituales. Eso reduce las obligaciones, pero no reemplaza una revisión legal. **Cambiaría por completo** si se agregara una cuenta, sincronización, analítica o una IA en la nube; entonces harían falta consentimiento expreso, registro del banco de datos, medidas de seguridad documentadas y, según el caso, un oficial de datos personales.

El estudio con personas sí recoge datos: necesita consentimiento escrito y, si se publica, la aprobación de un comité de ética.

## 6. Por qué no se usa una IA en la nube

Se ofreció una clave de Gemini. No se usa por tres motivos:

1. Enviaría a un tercero qué toma cada persona, justo lo que la app promete no hacer.
2. Una clave dentro de una app se puede extraer; protegerla exige un servidor propio.
3. Un texto generado puede inventar una dosis o una interacción. Aquí cada aviso cita la frase exacta de una etiqueta oficial.

## 7. Cómo informar una vulnerabilidad

En la pestaña Security del repositorio, con un aviso privado. No abrir un issue público.
