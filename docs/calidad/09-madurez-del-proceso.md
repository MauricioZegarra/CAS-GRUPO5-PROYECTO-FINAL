# Madurez del proceso

**Es una autoevaluación, no una evaluación CMMI.** El nivel de madurez solo lo otorga un evaluador certificado, y se refiere a una organización, no a un proyecto. Esta tabla sirve para ver qué prácticas existen, con qué evidencia y qué falta.

Referencia: áreas de práctica de CMMI V3.0.

| Área de práctica | Qué se hace | Evidencia | Qué falta | Estado |
|---|---|---|---|---|
| Desarrollo y gestión de requisitos (RDM) | Requisitos con criterio, prioridad y origen; trazabilidad en los dos sentidos | [03](03-requisitos-y-criterios.md), [04](04-matriz-de-trazabilidad.md) | Validarlos con usuarios reales | Se cumple en parte |
| Planificación (PLAN) | Planes de calidad y de pruebas | [01](01-plan-de-calidad.md), [05](05-plan-de-pruebas.md) | Cronograma y responsables por nombre | Se cumple en parte |
| Estimación (EST) | No se registró esfuerzo | Ninguna | Registrar horas estimadas y reales | No se cumple |
| Seguimiento y control (MC) | La puerta mide cada versión | [02](02-modelo-de-calidad.md), tablero | Seguimiento de avance y costo | Se cumple en parte |
| Aseguramiento de la calidad (PQA) | Puerta objetiva, sin promedios, probada con fallos sembrados | [06](06-informe-de-pruebas.md) | Auditor distinto de quien desarrolla | Se cumple en parte |
| Gestión de la configuración (CM) | Ramas, commits con motivo, dependencias fijas, líneas base | Historial de Git, `quality/history/` | Revisión obligatoria antes de unir a `main` | Se cumple en parte |
| Solución técnica (TS) | Capas, contratos y decisiones registradas | [Arquitectura](../arquitectura.md) | | Se cumple |
| Integración del producto (PI) | Compilación y pruebas en cada envío | `.github/workflows/calidad.yml` | Compilación de teléfono automática | Se cumple en parte |
| Verificación y validación (VV) | Seis niveles de prueba | [05](05-plan-de-pruebas.md), [06](06-informe-de-pruebas.md) | Validación con personas y en teléfonos | Se cumple en parte |
| Revisión entre pares (PR) | Definida en el plan | [01](01-plan-de-calidad.md), sección 5 | Registros de revisión del equipo | No se cumple |
| Análisis de causas (CAR) | Cada defecto tiene causa y prueba que lo vigila | [07](07-registro-de-defectos.md) | | Se cumple |
| Gestión de riesgos (RSK) | Análisis de modos de falla con control verificado | [08](08-riesgos.md) | Revisar los valores con datos de campo | Se cumple en parte |
| Gestión del desempeño y la medición (MPM) | Medidas con meta, fórmula y fuente | [02](02-modelo-de-calidad.md) | Serie histórica de varias versiones comparables | Se cumple en parte |
| Análisis de decisiones (DAR) | Alternativas y motivo de cada decisión | [Arquitectura](../arquitectura.md), sección 5 | | Se cumple |

## Lectura

Lo técnico está más maduro que lo organizativo. Las dos prácticas ausentes, estimación y revisión entre pares, dependen del equipo y no se pueden reconstruir después: inventar horas o actas les quitaría todo valor.

## Siguientes pasos, en orden de beneficio

1. Proteger `main`: exigir la comprobación de GitHub Actions y la aprobación de otra persona.
2. Registrar en cada cambio las horas estimadas y reales.
3. Nombrar responsables en el [plan de calidad](01-plan-de-calidad.md), sección 4.
4. Ejecutar el protocolo en teléfonos y la prueba con personas.
