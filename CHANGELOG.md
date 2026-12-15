# Changelog

Líneas base del producto (gestión de configuración, CMMI CM / IEEE 730). Cada versión pasa la puerta de calidad antes de publicarse.

## 2.0.0

**Para la persona**

- Medi: se le habla o se le escribe, repite lo que entendió y guarda solo con un «sí».
- Pastillas con su foto oficial; búsqueda por código y comparación con la foto propia.
- Foto de la caja o texto de la receta para llenar el formulario.
- Horas fijas, días de la semana, con comida, sin fecha de fin y «solo cuando la necesito».
- Presión, glucosa, peso, síntomas, citas, recordatorios propios, existencias y pastillero semanal.
- Aviso cuando la etiqueta oficial de una medicina menciona otra.
- Estimación de olvidos que aprende en el teléfono.
- Ficha de emergencia con QR, enlace para la familia, historial FHIR R4, calendario y copia de los datos.
- Pantallas rediseñadas: una acción principal por pantalla y menos texto.

**Para quien la mantiene**

- Arquitectura por capas con contratos probados; migraciones desde 1.0.0 y 1.1.0.
- La puerta mide la peor capa, no el promedio, y se comprueba con fallos sembrados (DEF-18, DEF-45).
- Documentos y tablero generados de la última medición.
- Automatización en cada envío: puerta de calidad y paquete de Android.
- Experimentos repetibles de voz, pastillas, cajas, estimación y reseñas.

## 1.1.0

- RF-09: toda la app, el reporte y los recordatorios en español e inglés; toma el idioma del dispositivo en el primer uso.
- RF-10: modo día y modo noche, con contraste de texto ≥ 4,5:1 verificado en ambos.
- RF-11: pantalla de carga con la marca e introducción en el primer uso; ícono propio.
- SQLite: migración 3 (tabla `settings`); los datos de la versión 1.0.0 se conservan (TC-110).
- Mutation testing (`npm run mutation`): 140 defectos inyectados en el dominio; la detección subió de 90,7 % a 99,3 % con 10 pruebas nuevas (DEF-09).
- Contraste del botón DESHACER corregido (DEF-08).
- Pruebas: 110 unitarias (TC-01 a TC-110) y 14 E2E; 23 métricas en la puerta de calidad.

## 1.0.0

- RF-06: posponer un recordatorio 10 minutos, hasta 3 veces.
- RF-07: deshacer el registro de una dosis durante 10 s y confirmación antes de eliminar un medicamento.
- RF-08: reporte de adherencia de 7 días para el médico (compartir o copiar).
- RF-05: adherencia según la OMS (tomadas / vencidas, incluye perdidas) y adherencia por medicamento.
- RF-03: selección de recordatorios como función pura del dominio (`reminders.ts`), verificable con pruebas.
- Límites de entrada: nombre 60, unidad 20, dosis máxima 1000.
- SQLite con versión de esquema (`PRAGMA user_version`) y migración 2 (posposiciones e índice).
- Pruebas: 87 unitarias (TC-01 a TC-87) y 11 E2E con Playwright; puerta de calidad `npm run quality` y tablero de control.
- Dependencias: 0 vulnerabilidades conocidas (`npm audit`).

## 0.2.0

- Pantallas Today, Add e History; SQLite en el celular y almacenamiento local en el navegador.
- Notificaciones locales en cada hora de dosis; datos de ejemplo.
- 50 pruebas unitarias (TC-01 a TC-50), 100 % de cobertura del dominio.

## 0.1.0

- Dominio: validación del medicamento (RF-01), calendario (RF-02), registro de dosis (RF-04) y adherencia (RF-05).
- Primeras pruebas unitarias con particiones de equivalencia y valores límite.
