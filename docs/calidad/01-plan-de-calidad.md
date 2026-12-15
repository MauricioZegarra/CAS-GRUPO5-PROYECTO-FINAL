# Plan de aseguramiento de la calidad

MediFácil 2.0.0. Estructura según IEEE 730-2014; procesos según NTP-ISO/IEC 12207.

## 1. Propósito y alcance

MediFácil recuerda medicinas y registra tomas. Un defecto puede hacer que una persona omita o repita una dosis, o que un médico lea una adherencia falsa. Este plan define cómo se evita, cómo se comprueba y quién decide que una versión se publica.

Cubre la aplicación (teléfono, web e instalable), el catálogo de medicinas, el modelo de estimación y los documentos. No cubre el uso como dispositivo médico: MediFácil no está certificado como tal.

## 2. Por qué ISO/IEC 25010 y no solo CMMI

| Modelo | Qué evalúa | Cómo se usa aquí |
|---|---|---|
| ISO/IEC 25010:2023 | El **producto**: nueve características medibles | Modelo principal. Cada característica tiene medidas con meta en [02](02-modelo-de-calidad.md) |
| ISO/IEC 25040 | El **proceso de evaluación** del producto | Pasos de la puerta de calidad: metas, medición, decisión |
| CMMI V3.0 | El **proceso** de la organización | Autoevaluación de prácticas en [09](09-madurez-del-proceso.md). No hay evaluación oficial |
| ISO 14971 | El **riesgo** para la persona | Ciclo de análisis en [08](08-riesgos.md) |

El producto es único, el equipo es pequeño y el daño posible viene del producto. Por eso la decisión de publicar se toma con 25010, y CMMI queda como guía para ordenar el trabajo.

## 3. Documentos

| Documento | Norma de referencia | Cómo se mantiene |
|---|---|---|
| [02 Modelo de calidad](02-modelo-de-calidad.md) | ISO/IEC 25010, 25023, 25040 | Generado |
| [03 Requisitos y criterios de aceptación](03-requisitos-y-criterios.md) | ISO/IEC/IEEE 29148 | Generado de `quality/requisitos.json` |
| [04 Matriz de trazabilidad](04-matriz-de-trazabilidad.md) | ISO/IEC/IEEE 29148 | Generado |
| [05 Plan de pruebas](05-plan-de-pruebas.md) | ISO/IEC/IEEE 29119-3 | A mano |
| [06 Informe de pruebas](06-informe-de-pruebas.md) | ISO/IEC/IEEE 29119-3 | Generado |
| [07 Registro de defectos](07-registro-de-defectos.md) | IEEE 1044 | Generado de `quality/defectos.json` |
| [08 Riesgos](08-riesgos.md) | ISO 14971 | Generado de `quality/riesgos.json` |
| [09 Madurez del proceso](09-madurez-del-proceso.md) | CMMI V3.0 | A mano |
| [10 Accesibilidad](10-accesibilidad.md) | WCAG 2.2 | A mano |
| [11 Seguridad y privacidad](11-seguridad-y-privacidad.md) | STRIDE, OWASP MASVS, Ley 29733 | A mano |
| [12 Técnicas del curso](12-tecnicas-del-curso.md) | Contenido del curso | A mano |
| [13 Camino a la certificación](13-certificacion.md) | ISO/IEC 25040 | A mano |
| [Tablero](https://medifacil-teal.vercel.app/calidad/) | ISO/IEC 25010 | Generado |

Ninguna cifra de un documento generado se escribe a mano. `npm run quality:docs -- --check` falla si un documento no corresponde a la última medición.

## 4. Roles

Detalle y matriz RACI en [equipo](../equipo/README.md).

| Rol | Responde por | Persona |
|---|---|---|
| Responsable de calidad | Este plan, la puerta y la decisión de publicar | Ower Lopez |
| Desarrollo | Código, pruebas unitarias y análisis estático | Ower Lopez |
| Pruebas en teléfonos | Protocolo de avisos | Juan Manuel Cari |
| Usabilidad y accesibilidad | Prueba con personas y lista manual | Daniel Chura |
| Datos y requisitos | Segunda lectura y revisión de requisitos | Alejandro Phocco |
| Configuración | Ramas, versiones y aprobación de cambios | Mauricio Zegarra |
| Asesoría farmacéutica (externa) | Anotación de los avisos entre medicinas | Por conseguir |

Quien escribe un cambio no lo aprueba.

## 5. Ciclo de un cambio

1. **Requisito.** Se escribe en `quality/requisitos.json` con su criterio de aceptación.
2. **Prueba.** Se escribe antes o junto con el código y se cita en el requisito. La puerta falla con una prueba sin dueño.
3. **Código.** Tipos estrictos y ESLint sin hallazgos.
4. **Revisión.** Corrección, claridad, arquitectura, seguridad y rendimiento.
5. **Puerta rápida** en cada envío (GitHub Actions): `npm run quality:fast`. Los demás flujos están en [15](15-automatizacion.md).
6. **Puerta completa** antes de publicar: `npm run quality`.
7. **Despliegue y comprobación** de la dirección publicada.

### Definición de terminado

- [ ] El requisito tiene criterio de aceptación y todas sus pruebas pasan.
- [ ] Cada defecto corregido tiene una prueba que falla sin la corrección.
- [ ] La puerta termina con `GATE PASSED`.
- [ ] Los riesgos afectados se revisaron.
- [ ] Los textos están en los dos idiomas y la pantalla pasa la revisión de accesibilidad.

## 6. Puerta de calidad

Una versión se publica solo si **todas** las metas se cumplen. No hay promedio: en la versión 1.1.0 un puntaje ponderado de 100/100 ocultó que ninguna prueba revisaba los avisos ni el almacenamiento (DEF-18).

| Comprobación | Herramienta | Detiene la publicación si |
|---|---|---|
| Tipos | `tsc` estricto | hay un error |
| Análisis estático | ESLint con reglas de tipos | hay un hallazgo |
| Pruebas unitarias | `node:test`, `fast-check` | una falla |
| Cobertura | V8 | la *peor* capa tiene menos de 90 % de ramas |
| Defectos inyectados | `scripts/mutation.mjs` | la *peor* capa detecta menos de 85 % |
| Fallos sembrados | `scripts/gate-sensitivity.mjs` | la propia puerta deja pasar uno |
| Punta a punta | Playwright, tres corridas sin reintentos | una falla en cualquiera |
| Accesibilidad | axe-core dentro de las pruebas | hay un hallazgo |
| Dependencias | `npm audit` | hay una vulnerabilidad, de cualquier nivel |
| Trazabilidad | la propia puerta | falta o sobra una prueba |

La puerta decide con códigos de salida y resultados contados, nunca con el texto que imprime una herramienta.

## 7. Gestión de la configuración

| Elemento | Control |
|---|---|
| Código, pruebas, documentos y datos de calidad | Git; un commit por cambio con su motivo |
| Dependencias | Versiones exactas en `package-lock.json`; se instalan con `npm ci` |
| Catálogo de medicinas | `npm run data:build` lo genera de fuentes oficiales; su huella SHA-256 se comprueba en TC-223 |
| Modelo de estimación | Generado con semilla fija: `npm run research:prior` |
| Versiones | Versionado semántico y [CHANGELOG](../../CHANGELOG.md) |
| Líneas base de calidad | `quality/history/`: 0.2.0, 1.0.0 y 1.1.0 |
| Base de datos del teléfono | Migraciones numeradas, probadas desde las versiones anteriores |

## 8. Auditorías y mejora

- **En cada versión:** análisis de causas de los defectos ([07](07-registro-de-defectos.md)) y revisión de riesgos ([08](08-riesgos.md)).
- **Cada defecto que llega a un usuario** abre dos preguntas: qué prueba faltó y por qué la puerta no lo vio.
- **Cada tres meses:** regenerar el catálogo de medicinas y revisar sus cambios antes de publicarlo.

## 9. Lo que queda fuera de la medición automática

La entrega de avisos en teléfonos reales, la facilidad de uso con personas mayores y la exactitud clínica necesitan teléfonos, personas y un farmacéutico. Están planificadas en [05](05-plan-de-pruebas.md), secciones 7 a 9, y el informe las muestra siempre como pendientes.
