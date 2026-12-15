# MediFácil — Informe de cierre de pruebas

Versión 1.1.0 · 2026-12-14 · generado por `npm run quality` · estructura según ISO/IEC/IEEE 29119-3

**Veredicto:** se cumplen todos los criterios de salida (100/100).

## Resultados

| Nivel | Ejecutadas | Aprobadas | Evidencia |
|---|---|---|---|
| Unitarias | 110 | 110 | quality/unit/results.xml |
| E2E (3 corridas) | 42 | 42 | quality/e2e/corrida-0N/ |
| Exactitud del calendario | 36547 recordatorios | 36547 | scripts/quality-gate.mjs |
| Mutation testing | 140 defectos inyectados | 139 detectados (99.3 %) | quality/mutation.json |

## Cobertura

Líneas 100 %, ramas 100 %, funciones 100 % en 11 archivos (quality/coverage/lcov.info).

## Evolución de la capacidad de detección (dominio 1.1.0)

| Suite | Defectos detectados |
|---|---|
| TC-01 a TC-50 | 45.7 % |
| TC-01 a TC-87 | 84.3 % |
| TC-01 a TC-99 | 90.7 % |
| TC-01 a TC-110 | 99.3 % |

Mutantes no detectados:

- `src/domain/tracking.ts:51` 101 → 102. Mutante equivalente: cualquier valor mayor que 100 ordena igual las medicinas sin dosis vencidas

## Corridas E2E

| Corrida | Inicio (UTC) | Aprobadas | Inestables | Duración |
|---|---|---|---|---|
| corrida-01 | 2026-12-14 05:38:20 | 14/14 | 0 | 36.4 s |
| corrida-02 | 2026-12-14 05:38:58 | 14/14 | 0 | 36.0 s |
| corrida-03 | 2026-12-14 05:39:35 | 14/14 | 0 | 36.7 s |

Pantalla más lenta: 1484 ms (inicio completo, incluida la pantalla de carga).

## Defectos

9 de 9 cerrados; 5.5 por KNCLOC.

| ID | Origen | Severidad | Verificado por | Estado |
|---|---|---|---|---|
| DEF-01 | Code review | High | TC-67, TC-68, TC-69, TC-70, E2E-05 | Cerrado |
| DEF-02 | Usability inspection | Medium | E2E-06 | Cerrado |
| DEF-03 | Usability inspection | Medium | TC-63, TC-64, TC-65, TC-66, E2E-03 | Cerrado |
| DEF-04 | Boundary value analysis | Low | TC-53, TC-54 | Cerrado |
| DEF-05 | Boundary value analysis | Low | TC-51, TC-52, TC-55, TC-56 | Cerrado |
| DEF-06 | Static metrics (quality gate) | Low | metrics:maxCC, E2E-01, E2E-03, E2E-04 | Cerrado |
| DEF-07 | Dependency audit (npm audit) | High | audit:total | Cerrado |
| DEF-08 | Usability inspection | Medium | TC-98, TC-99 | Cerrado |
| DEF-09 | Mutation testing | Medium | TC-100, TC-109, metrics:MA-7 | Cerrado |
