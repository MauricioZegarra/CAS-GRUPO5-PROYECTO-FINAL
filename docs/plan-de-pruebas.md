# MediFácil — Plan de pruebas

Versión 1.1.0 · estructura según ISO/IEC/IEEE 29119-3 · proceso según ISO/IEC/IEEE 29119-2

## 1. Alcance

| Elemento | Nivel | Herramienta |
|---|---|---|
| Dominio (`src/domain`), textos (`src/i18n`), datos de ejemplo y paletas | Unitario | node:test |
| Aplicación completa, compilación web de producción | Extremo a extremo (E2E) | Playwright, Chromium con perfil Pixel 7 |
| Capacidad de detección de las pruebas unitarias | Mutation testing | `scripts/mutation.mjs` |
| Tipos, complejidad, dependencias | Análisis estático | tsc, `scripts/metrics.mjs`, npm audit |

Los requisitos y su criterio de aceptación están en [criterios-de-aceptacion.md](criterios-de-aceptacion.md).

## 2. Riesgos del producto y respuesta

Nivel = probabilidad (1-3) × impacto (1-3).

| Riesgo | Nivel | Respuesta en las pruebas |
|---|---|---|
| Recordatorio a una hora equivocada | 2 × 3 = 6 | 36 547 recordatorios comparados con su hora teórica; TC-06 a TC-08, TC-21 a TC-29 |
| Adherencia mal calculada: el médico decide con un dato falso | 2 × 3 = 6 | TC-67 a TC-72, TC-104 a TC-108, E2E-05 |
| Dosis registrada por error | 3 × 2 = 6 | Deshacer (TC-63 a TC-66, E2E-03) |
| Posponer sin límite oculta una dosis perdida | 2 × 3 = 6 | Máximo 3 (TC-57 a TC-62, E2E-04) |
| Salida de datos de salud | 1 × 3 = 3 | E2E-08 registra cada petición de red |
| Pérdida de datos al cerrar o actualizar | 1 × 3 = 3 | E2E-10; actualización de la base de datos en TC-110 |
| Texto ilegible de noche o sin traducir | 2 × 2 = 4 | TC-88, TC-89, TC-98, TC-99, E2E-12, E2E-13 |

## 3. Técnicas de diseño (ISO/IEC/IEEE 29119-4)

| Técnica | Dónde se aplica | Ejemplo |
|---|---|---|
| Partición de equivalencia | Formulario | Hora válida / con formato incorrecto / fuera de rango |
| Valores límite | Frecuencia, duración, nombre, dosis, gracia, período del reporte | Gracia de 60 min: 60 min exactos = pendiente; 1 ms más = perdida (TC-108) |
| Transición de estados | Dosis | pendiente → tomada → (deshacer) → pendiente |
| Pruebas de escenario | E2E | Primer uso: introducción → agregar → guardar en 3 toques (E2E-01) |
| Análisis de mutantes | Dominio | `>` cambiado por `>=` en el límite del período (TC-104, TC-105) |

## 4. Entorno reproducible

- Node.js ≥ 23.6; dependencias fijadas en `package-lock.json`.
- E2E: reloj fijo (16/11/2026 07:30, Lima), idioma en-US, 1 worker, 0 reintentos, 3 corridas archivadas.
- `npm install` y `npm run quality` repiten todo el plan.

## 5. Criterios

| Entrada | Salida |
|---|---|
| `tsc --noEmit` sin errores | 100 % de pruebas unitarias y E2E aprobadas en las 3 corridas |
| Compilación web generada | Cobertura del dominio ≥ 80 % en líneas y ramas |
| Requisito con criterio de aceptación escrito | Mutation score ≥ 90 % |
| | 0 vulnerabilidades conocidas y 0 hallazgos abiertos |
| | Las 23 métricas del modelo de calidad alcanzan su meta |

## 6. Gestión de defectos

1. Se registra en `quality/defects.json`: origen, característica de calidad, severidad y descripción.
2. Se corrige y se agrega la prueba que falla sin la corrección.
3. Se cierra cuando esa prueba pasa en la puerta de calidad.

Severidad alta: afecta la salud, los datos o la seguridad. Media: dificulta una tarea. Baja: no afecta una tarea.

## 7. Productos

Informe de cierre: [informe-de-pruebas.md](informe-de-pruebas.md) · modelo y métricas: [modelo-de-calidad.md](modelo-de-calidad.md) · defectos: [registro-de-defectos.md](registro-de-defectos.md) · tablero: `quality/dashboard.html` · trazabilidad: `quality/traceability.md`.
