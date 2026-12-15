# Técnicas de calidad aplicadas y su evidencia

Cada fila dice qué técnica se usó, dónde se ve y cómo comprobarlo. La última columna separa lo hecho de lo que todavía necesita personas o equipos.

## Modelos y planificación

| Técnica | Cómo se aplicó | Evidencia | Estado |
|---|---|---|---|
| Modelo de calidad del producto, ISO/IEC 25010:2023 | Nueve características con medida, fórmula, meta y fuente | [02](02-modelo-de-calidad.md) | Hecho |
| Evaluación del producto, ISO/IEC 25040 | Definir metas, medir y decidir, sin promedios | `scripts/quality-gate.mjs` | Hecho |
| Plan de aseguramiento, IEEE 730 | Procesos, controles, configuración y auditorías | [01](01-plan-de-calidad.md) | Hecho |
| Madurez del proceso, CMMI V3.0 | Autoevaluación de 14 áreas de práctica | [09](09-madurez-del-proceso.md) | Autoevaluación, no oficial |
| Ciclo PDCA | Planear la meta, medir, analizar la causa y corregir | Defecto DEF-18: cada ciclo cambió la propia puerta | Hecho |
| Roles y responsabilidades | Matriz RACI | [Equipo](../equipo/README.md) | Hecho |
| Costo de la calidad | Prevención, evaluación y fallo, medidos en defectos y no en dinero | Sección 5 de esta página | Parcial: no se registraron horas |

## Requisitos

| Técnica | Cómo se aplicó | Evidencia | Estado |
|---|---|---|---|
| Especificación con criterios de aceptación, ISO/IEC/IEEE 29148 | Cada requisito tiene prioridad, origen y criterios que una prueba decide | [03](03-requisitos-y-criterios.md) | Hecho |
| Priorización MoSCoW | Debe, debería, podría | [03](03-requisitos-y-criterios.md) | Hecho |
| Trazabilidad en los dos sentidos | La puerta falla con un requisito sin prueba o una prueba sin dueño | [04](04-matriz-de-trazabilidad.md) | Hecho |
| Voz del usuario | 3 928 reseñas públicas clasificadas | [Caso](../caso-e-impacto.md) | Hecho; falta la segunda lectura |

## Verificación estática

| Técnica | Herramienta | Evidencia | Estado |
|---|---|---|---|
| Análisis de tipos | TypeScript estricto | `npm run typecheck` | Hecho |
| Análisis estático | ESLint con reglas de tipos, cero avisos permitidos | `npm run lint` | Hecho |
| Métricas de código | Complejidad de McCabe, anidamiento, líneas | `npm run metrics` | Hecho |
| Análisis de dependencias | `npm audit` | SE-2 en [02](02-modelo-de-calidad.md) | Hecho |
| Inspección entre pares | Lista de revisión y comentarios en el cambio | [PT-2](../equipo/paquetes-de-trabajo.md) | Pendiente del equipo |
| Modelado de amenazas | STRIDE y OWASP MASVS | [11](11-seguridad-y-privacidad.md) | Hecho |

## Pruebas

| Técnica | Ejemplo | Evidencia | Estado |
|---|---|---|---|
| Partición de equivalencia | Hora válida, mal escrita y fuera de rango | TC-01 a TC-05 | Hecho |
| Valores límite | 60 minutos exactos es pendiente; un milisegundo más es perdida | TC-108 | Hecho |
| Tabla de decisión | Permiso, alarma exacta y preguntar | TC-163 | Hecho |
| Transición de estados | Pendiente, tomada, deshecha, pendiente | TC-63 a TC-66 | Hecho |
| Pruebas basadas en propiedades | Guardar y recuperar devuelve lo mismo con miles de casos | `fast-check` | Hecho |
| Pruebas de contrato | El mismo conjunto para SQLite y el navegador; FHIR contra el esquema oficial | TC-139 a TC-157, TC-237 | Hecho |
| Pruebas de punta a punta | Recorridos completos en un navegador real | `e2e/` | Hecho |
| Regresión automatizada | Todo se repite en cada envío, en Linux, Windows y macOS | [15](15-automatizacion.md) | Hecho |
| Accesibilidad | axe-core en día, noche, texto grande y escritorio | E2E-40 a E2E-45 | Automática hecha; con personas, pendiente |
| Rendimiento y volumen | Un año de historial: 8 760 dosis | E2E-52, E2E-53 | Hecho |
| Seguridad | Código en un nombre, archivo ajeno, petición no permitida | E2E-49 a E2E-51 | Hecho |
| Inyección de fallos del entorno | Sin red, almacenamiento lleno, datos dañados | E2E-46 a E2E-48 | Hecho |
| Pruebas de mutación | El código cambia en un punto; alguna prueba debe fallar | [06](06-informe-de-pruebas.md) | Hecho |
| Siembra de errores | 24 fallos graves contra la puerta completa | [06](06-informe-de-pruebas.md) | Hecho |
| Pruebas de humo | Cuatro recorridos sobre la dirección publicada | `E2E_URL=... npm run e2e` | Hecho |
| Pruebas de aceptación con personas | Tareas con personas mayores y cuestionario SUS | [PT-4](../equipo/paquetes-de-trabajo.md) | Pendiente del equipo |
| Pruebas en dispositivo | Hora real del aviso en tres teléfonos | [PT-3](../equipo/paquetes-de-trabajo.md) | Emulador hecho; teléfonos, pendiente |

## Defectos, riesgos y mejora

| Técnica | Cómo se aplicó | Evidencia | Estado |
|---|---|---|---|
| Clasificación de defectos, IEEE 1044 | Origen, causa, severidad, característica y prueba que lo vigila | [07](07-registro-de-defectos.md) | Hecho |
| Diagrama de Pareto | Defectos por causa | [Tablero](https://medifacil-teal.vercel.app/calidad/) | Hecho |
| Análisis de causa raíz, cinco porqués | Sección 4 de esta página | DEF-18 | Hecho |
| AMFE, con el ciclo de ISO 14971 | Severidad, ocurrencia y detección, antes y después del control | [08](08-riesgos.md) | Hecho; valores de juicio |
| Gestión de la configuración | Ramas, versiones, líneas base y migraciones | [01](01-plan-de-calidad.md), sección 7 | Hecho |
| Integración y entrega continuas | Puerta en cada envío; despliegue con comprobación | [Despliegue](../despliegue.md) | Hecho |
| Auditoría | Interna, sobre la puerta | [PT-1](../equipo/paquetes-de-trabajo.md) | Pendiente del equipo |

## 4. Un ejemplo completo: cinco porqués de DEF-18

**Hecho:** la versión 1.1.0 obtuvo 100 de 100 en su puerta de calidad y, aun así, una medicina registrada por la noche nacía con dosis perdidas.

1. ¿Por qué no se detectó? Porque ninguna prueba registraba una medicina después de su primera hora.
2. ¿Por qué no había esa prueba? Porque el requisito no decía qué pasa en ese caso.
3. ¿Por qué nadie notó el vacío? Porque la cobertura marcaba 100 % y parecía suficiente.
4. ¿Por qué la cobertura engañó? Porque solo medía la carpeta de reglas; el almacenamiento y los avisos quedaban fuera.
5. ¿Por qué se aceptó ese alcance? Porque el veredicto era un promedio ponderado, que tapa lo que falta.

**Corrección del proceso, no solo del código:** la puerta mide la *peor* capa, no usa promedios, y se prueba a sí misma con fallos sembrados.

## 5. Dónde se encontró cada defecto

Encontrar un defecto antes cuesta menos. El registro guarda cómo se halló cada uno y el [tablero](https://medifacil-teal.vercel.app/calidad/) los cuenta. No se registraron horas de trabajo, así que no se calcula el costo en dinero: sería una cifra inventada.
