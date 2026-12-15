# MediFácil — Modelo de calidad del producto

Versión 1.1.0 · ISO/IEC 25010:2023, evaluado según ISO/IEC 25040 · medición del 2026-12-14

**Resultado: 100 / 100 · 23 de 23 metas alcanzadas.**

## 1. Características, objetivo y peso

El peso depende del daño que causaría una falla en una app de salud.

| Característica | Peso | Objetivo | Motivo del peso |
|---|---|---|---|
| Adecuación funcional | 20 | La app hace lo que pide cada requisito, sin errores | Una hora o una adherencia equivocada afecta el tratamiento |
| Fiabilidad | 20 | Cada recordatorio sale a su hora y los datos no se pierden | El paciente depende del aviso para no olvidar la dosis |
| Capacidad de interacción | 15 | Un adulto mayor la usa sin ayuda y corrige sus errores | Es el usuario principal |
| Seguridad | 15 | Los datos de salud no salen del dispositivo | Son datos personales sensibles |
| Mantenibilidad | 10 | Un cambio no rompe lo que ya funciona | Permite corregir rápido y con seguridad |
| Protección (Safety) | 10 | La app no induce a una decisión riesgosa | Es una app de salud que no diagnostica ni receta |
| Eficiencia de desempeño | 5 | La app responde sin esperas | Afecta la comodidad, no el tratamiento |
| Flexibilidad | 3 | El mismo código funciona en celular y navegador | Reduce el costo de llegar a más equipos |
| Compatibilidad | 2 | El reporte se abre en cualquier app de mensajes | El médico lo recibe sin instalar nada |

## 2. Métricas

| ID | Característica | Métrica | Fórmula | Meta | Valor | Cumple |
|---|---|---|---|---|---|---|
| FS-1 | Adecuación funcional | Requisitos implementados | RF aceptados / RF definidos | ≥ 100 % | 100 % | Sí |
| FS-2 | Adecuación funcional | Corrección funcional | pruebas aprobadas / pruebas ejecutadas | ≥ 100 % | 100 % | Sí |
| RE-1 | Fiabilidad | Exactitud del calendario | recordatorios correctos / recordatorios generados | ≥ 99 % | 100 % | Sí |
| RE-2 | Fiabilidad | Repetibilidad de las pruebas E2E | ejecuciones aprobadas / ejecuciones (3 corridas, 0 reintentos) | ≥ 100 % | 100 % | Sí |
| RE-3 | Fiabilidad | Recuperación de datos | escenarios con datos conservados / escenarios (cerrar, actualizar) | ≥ 100 % | 100 % | Sí |
| IC-1 | Capacidad de interacción | Toques para registrar una medicina | toques contados en E2E-01 | ≤ 3 | 3 | Sí |
| IC-2 | Capacidad de interacción | Protección ante errores del usuario | acciones riesgosas protegidas / acciones riesgosas | ≥ 100 % | 100 % | Sí |
| IC-3 | Capacidad de interacción | Botones accesibles | botones con nombre y ≥ 44 px / botones | ≥ 100 % | 100 % | Sí |
| IC-4 | Capacidad de interacción | Contraste de texto | modos con todo texto ≥ 4,5:1 / modos | ≥ 100 % | 100 % | Sí |
| SE-1 | Seguridad | Datos enviados fuera del dispositivo | peticiones a otros servidores | ≤ 0 | 0 | Sí |
| SE-2 | Seguridad | Vulnerabilidades conocidas | hallazgos de npm audit | ≤ 0 | 0 | Sí |
| MA-1 | Mantenibilidad | Cobertura de líneas | líneas ejecutadas / líneas | ≥ 80 % | 100 % | Sí |
| MA-2 | Mantenibilidad | Cobertura de ramas | ramas ejecutadas / ramas | ≥ 80 % | 100 % | Sí |
| MA-3 | Mantenibilidad | Complejidad ciclomática máxima | mayor valor de McCabe por función | ≤ 10 | 9 | Sí |
| MA-4 | Mantenibilidad | Anidamiento máximo | mayor anidamiento por función | ≤ 5 | 2 | Sí |
| MA-5 | Mantenibilidad | Densidad de comentarios del dominio | CLOC / LOC | ≥ 10 % | 17,2 % | Sí |
| MA-6 | Mantenibilidad | Errores de tipo | errores de tsc --noEmit | ≤ 0 | 0 | Sí |
| MA-7 | Mantenibilidad | Defectos inyectados detectados | defectos detectados / defectos inyectados | ≥ 90 % | 99,3 % | Sí |
| SA-1 | Protección (Safety) | Controles de riesgo verificados | controles verificados / controles | ≥ 100 % | 100 % | Sí |
| PE-1 | Eficiencia de desempeño | Respuesta más lenta | mayor tiempo del toque a la pantalla lista | ≤ 2000 ms | 1484 ms | Sí |
| PE-2 | Eficiencia de desempeño | Tamaño del paquete web | tamaño del archivo JavaScript | ≤ 1024 KB | 587 KB | Sí |
| FL-1 | Flexibilidad | Código dependiente de plataforma | NCLOC de adaptadores / NCLOC | ≤ 25 % | 9,1 % | Sí |
| CO-1 | Compatibilidad | Reporte interoperable | reportes entregados como texto plano UTF-8 / reportes | ≥ 100 % | 100 % | Sí |

## 3. Cómo se calcula el puntaje

1. Una métrica que alcanza su meta vale 1; si no la alcanza, vale la proporción lograda.
2. La característica puntúa el promedio de sus métricas.
3. El total es el promedio de las características, ponderado por su peso: Excelente ≥ 90, Bueno ≥ 75, Aceptable ≥ 50.

Las metas y los pesos están en `scripts/quality-gate.mjs`. Se repite con `npm run quality`.
