# MediFácil — Documentación técnica

Versión 1.1.0 · React Native 0.88, Expo SDK 58, TypeScript 6

## 1. Arquitectura

```mermaid
flowchart TD
  UI["Presentación · App.tsx, src/ui"] --> D["Dominio puro · src/domain"]
  UI --> T["Textos · src/i18n"]
  UI --> R["Contrato Repository · src/storage/types.ts"]
  UI --> N["Notificaciones · src/notifications"]
  R --> S["SQLite · celular"]
  R --> L["localStorage · navegador"]
  N --> D
```

| Decisión | Motivo | Característica de calidad |
|---|---|---|
| El dominio no importa React ni almacenamiento | Se prueba completo en Node.js, sin emulador | Mantenibilidad |
| Un contrato `Repository` con dos implementaciones | El mismo código de pantalla en celular y navegador | Flexibilidad |
| Sin servidor; todo queda en el dispositivo | Son datos de salud. Además, 52,4 % de las personas de 60 años a más usa Internet y 83,3 % usa celular (INEI, IV trimestre 2025): la app funciona sin conexión | Seguridad, fiabilidad |
| "Perdida" se calcula, no se guarda | Depende de la hora actual; guardarla exigiría un proceso en segundo plano | Fiabilidad |
| Los textos son un tipo de TypeScript | Si falta una traducción, la app no compila | Capacidad de interacción |

## 2. Reglas de negocio

| Regla | Valor | Código |
|---|---|---|
| Dosis de un tratamiento | ⌈días × 24 / frecuencia⌉, a intervalos exactos | `scheduler.ts` `buildSchedule` |
| Estado de una dosis | pendiente, tomada, omitida; perdida si pasan más de 60 min | `tracking.ts` `viewStatus` |
| Adherencia | tomadas / (tomadas + omitidas + perdidas), en % entero | `tracking.ts` `adherenceAt` |
| Posponer | 10 min, hasta 3 veces, nunca al pasado | `scheduler.ts` `snoozeDose` |
| Recordatorios programados | las 40 dosis pendientes más próximas | `reminders.ts` `upcomingReminders` |
| Reporte | últimos 7 días, ambos extremos incluidos | `report.ts` `buildDoctorReport` |
| Límites del formulario | nombre 2-60, unidad ≤ 20, dosis ≤ 1000, frecuencia 1-24 h, duración 1-365 días | `medication.ts` `LIMITS` |

## 3. Datos

SQLite `medifacil.db`; la versión del esquema está en `PRAGMA user_version` y cada actualización conserva los datos (TC-110).

| Versión | Cambio |
|---|---|
| 1 | Tablas `medications` y `doses` |
| 2 | `doses.snoozes` e índice por medicina |
| 3 | Tabla `settings`: idioma, modo e introducción vista |

En el navegador los mismos datos se guardan en `localStorage` (`medifacil-data-v1` y `medifacil-preferences-v1`).

## 4. Inicio de la app

Pantalla de carga (1,2 s; un toque la omite) → introducción, solo la primera vez → pestañas Hoy, Agregar e Historial.
El idioma inicial es el del dispositivo. Idioma y modo se cambian con un toque en la cabecera.

## 5. Instalar, ejecutar y comprobar

```bash
npm install
npm run web          # desarrollo en el navegador
npm start            # celular con Expo Go
npm run build:web    # compilación de producción en dist/
npm run quality      # puerta de calidad completa
```

## 6. Agregar un idioma

1. Agregar el código a `LANGS` en `src/i18n/texts.ts` y su bloque de textos; TypeScript señala cada texto que falte.
2. Agregar las unidades comunes a `localizeUnit`.
3. Ejecutar `npm test`: TC-88 y TC-89 comparan las claves y los textos.
