# Camino a la certificación

**MediFácil no está certificado.** Un certificado lo emite un organismo acreditado después de evaluar el producto. Este documento muestra cuál corresponde, qué evidencia ya existe y qué falta.

## 1. Qué certificado corresponde

| Opción | Qué certifica | Quién lo emite | ¿Corresponde? |
|---|---|---|---|
| **ISO/IEC 25000** | El producto, por característica | [AENOR](https://www.aenor.com/en/certificacion/empresas/tecnologias-de-la-informacion/producto-software), con la evaluación de un laboratorio acreditado como AQCLab | **Sí.** Es la primera meta |
| ISO/IEC 33000 (SPICE) o CMMI | El proceso de una organización | Evaluadores autorizados | Después, cuando exista una empresa |
| ISO 13485, IEC 62304 | Software como dispositivo médico | Organismos notificados y la autoridad sanitaria | Solo si DIGEMID lo clasifica así |
| ISO/IEC 27001 | La gestión de la seguridad de una organización | Organismos de certificación | No por ahora: no hay servidor con datos |

Hay un precedente universitario: la Universidad de Cádiz certificó la **mantenibilidad** de su producto EvalCOMIX-FLOASS en 2024 ([certificado](https://evalcomix-floass.uca.es/wp-content/uploads/2025/01/CertificadoPS-2024-0008_ES_2024-12-27.pdf)).

## 2. Cómo es el proceso

1. El laboratorio y el equipo acuerdan el alcance: qué producto, qué versión y qué características.
2. El equipo entrega el código, los requisitos y la documentación.
3. El laboratorio mide según ISO/IEC 25040 y entrega un informe con un nivel por característica.
4. Si el nivel alcanza, el organismo audita y emite el certificado. Si no, se corrige y se vuelve a medir.

El precio y el plazo se piden al laboratorio; no se encontraron publicados.

## 3. Autoevaluación previa

### Mantenibilidad

| Subcaracterística | Evidencia que se entregaría | Preparado |
|---|---|---|
| Modularidad | Capas sin dependencias circulares; [arquitectura](../arquitectura.md) | Sí |
| Reusabilidad | Las mismas reglas en teléfono y web | Sí |
| Analizabilidad | Métricas, análisis estático, documentación | Sí |
| Modificabilidad | Complejidad máxima de la lógica: 10 | Sí |
| Capacidad de ser probado | Cobertura y mutación de la peor capa | Sí |

### Adecuación funcional

| Subcaracterística | Evidencia que se entregaría | Preparado |
|---|---|---|
| Completitud | Requisitos con criterio de aceptación y prueba | Sí |
| Corrección | Resultados de las pruebas y exactitud del calendario | Sí |
| Pertinencia | Tareas completadas por personas reales | **No.** Falta [PT-4](../equipo/paquetes-de-trabajo.md) |

### Lo que un evaluador objetaría hoy

| Observación probable | Respuesta |
|---|---|
| Quien desarrolla también evalúa | Auditoría cruzada: PT-1 y PT-2 |
| No hay registros de revisión entre pares | La versión 2.0.0 llegó a `main` sin esa revisión. PT-2 la hace sobre la comparación publicada |
| Las herramientas de medición son propias | La puerta se prueba con fallos sembrados; un laboratorio usará las suyas |
| No hay pruebas con usuarios | Protocolo listo, sin ejecutar |

## 4. Hoja de ruta

| Paso | Responsable | Depende de |
|---|---|---|
| Completar los cinco paquetes de trabajo | Equipo | Nada |
| Revisar la versión 2.0.0, ya marcada en `main`, y corregir lo que se encuentre | Mauricio | PT-2 |
| Pedir cotización para mantenibilidad | Ower | Versión marcada |
| Evaluar adecuación funcional | Equipo | PT-3 y PT-4 |
| Consultar a DIGEMID | Equipo, con asesoría farmacéutica | Texto final de la aplicación |

## 5. Normas usadas como guía

Usar una norma como guía no equivale a cumplirla: ISO/IEC 25010, 25023, 25040, ISO/IEC/IEEE 29119 y 29148, IEEE 730 y 1044, ISO 14971, WCAG 2.2, OWASP MASVS y la Ley 29733.
