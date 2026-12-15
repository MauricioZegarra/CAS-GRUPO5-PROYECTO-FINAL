# MediFácil 1.1.0

App móvil de recordatorios y seguimiento de medicamentos (React Native + Expo SDK 58, TypeScript),
desarrollada con un sistema de calidad basado en ISO/IEC 25010:2023, ISO/IEC/IEEE 29119, IEEE 730
y NTP-ISO/IEC 12207.

## Funciones

| ID | Requisito |
|---|---|
| RF-01 | Registrar un medicamento con datos validados (nombre, dosis, hora, frecuencia, duración) |
| RF-02 | Generar el calendario de recordatorios de todo el tratamiento |
| RF-03 | Recordar en cada hora de dosis (notificación local en el celular) |
| RF-04 | Registrar cada dosis como tomada u omitida (un toque) |
| RF-05 | Historial, dosis perdidas y adherencia general y por medicamento |
| RF-06 | Posponer un recordatorio 10 min, hasta 3 veces |
| RF-07 | Corregir errores: deshacer un registro y confirmar la eliminación |
| RF-08 | Compartir con el médico un reporte de adherencia de 7 días |
| RF-09 | Usar la app en español o inglés |
| RF-10 | Cambiar entre modo día y modo noche |
| RF-11 | Pantalla de carga e introducción en el primer uso |

## Requisitos

- Node.js 23.6 o superior
- Para verla en el celular: la app **Expo Go** (Android o iPhone), en la misma red Wi-Fi que la PC

## Instalar y ejecutar

```bash
npm install
npm run web        # navegador: http://localhost:8081
npm start          # celular: escanear el código QR con Expo Go
```

En el celular los datos se guardan en SQLite (con migraciones de esquema) y llegan notificaciones a la hora de cada dosis.
En el navegador los datos se guardan en el almacenamiento local. **Cargar medicinas de ejemplo** carga 6 medicamentos con historial.

### Mostrarla con aspecto de celular en la PC

Doble clic en `demo/presentar.cmd`: abre una ventana con la app dentro de un celular, lista para compartir en una videollamada. Necesita la compilación web (`npm run build:web`).

## Calidad

| Comando | Qué hace |
|---|---|
| `npm test` | 110 pruebas unitarias (TC-01 a TC-110) |
| `npm run coverage` | pruebas + cobertura de líneas, ramas y funciones |
| `npm run typecheck` | revisión de tipos de TypeScript |
| `npm run mutation` | inyecta 140 defectos en el dominio, uno por uno, y mide cuántos detectan las pruebas |
| `npm run metrics` | LOC, NCLOC, CLOC, densidad de comentarios, complejidad ciclomática y profundidad de anidamiento |
| `npm run build:web` | compilación web de producción en `dist/` |
| `npm run e2e` | 14 pruebas E2E con Playwright (Chromium, Pixel 7) sobre la compilación de producción |
| `npm run evidencia` | asistente: cada integrante ejecuta una verificación y guarda su resultado |
| `npm run quality` | **puerta de calidad**: ejecuta todo lo anterior, 3 corridas E2E, `npm audit`, evalúa el modelo ISO/IEC 25010 y genera el tablero |

Resultados en `quality/`:

```
quality/dashboard.html        tablero de control de calidad
quality/quality-report.json   valores medidos, puntajes y veredicto
quality/traceability.md       matriz requisito → prueba → resultado
quality/defects.json          registro de hallazgos de control de calidad
quality/evidencias/           verificaciones de cada integrante (npm run evidencia)
quality/unit/results.xml      resultados unitarios (JUnit)
quality/coverage/lcov.info    cobertura (LCOV)
quality/e2e/corrida-0N/       reporte HTML, JUnit, JSON y trazas de cada corrida E2E
quality/mutation.json         defectos inyectados y detectados
quality/history/              líneas base de las versiones 0.2.0 y 1.0.0
```

Documentación en `docs/`: modelo de calidad, registro de defectos, criterios de aceptación, plan de pruebas, informe de pruebas y documentación técnica.

## Estructura

```
App.tsx                 inicio (carga, introducción), navegación entre pestañas y estado
src/ui/                 pantallas, tema de día y de noche, íconos y preferencias activas
src/i18n/               textos en español e inglés
src/domain/             reglas de negocio: validación, calendario, seguimiento, recordatorios, reporte, preferencias
src/storage/            repository.ts (SQLite, celular) y repository.web.ts (navegador)
src/notifications.ts    recordatorios locales (celular)
test/                   pruebas unitarias (node:test)
e2e/                    pruebas end-to-end (Playwright)
scripts/                métricas, mutation testing, servidor de la compilación web y puerta de calidad
```
