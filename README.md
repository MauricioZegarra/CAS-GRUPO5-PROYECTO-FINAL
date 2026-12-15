# MediFácil 2.0

**Un recordatorio de medicinas para personas mayores, construido alrededor de una pregunta de calidad de software: cuando las pruebas dicen «todo bien», ¿se les puede creer?**

[Abrir la aplicación](https://medifacil-teal.vercel.app) · [Tablero de calidad](https://medifacil-teal.vercel.app/calidad/) · [Descargas](#descargas) · [Documentación](docs/README.md)

[![Calidad](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/calidad.yml/badge.svg?branch=main)](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/calidad.yml) [![Probar las pruebas](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/probar-las-pruebas.yml/badge.svg?branch=main)](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/probar-las-pruebas.yml) [![Android](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/android.yml/badge.svg?branch=main)](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/android.yml) [![Lanzador de Windows](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/lanzador.yml/badge.svg?branch=main)](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/lanzador.yml) [![CodeQL](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/codeql.yml)

![Pantallas de MediFácil](docs/img/pantallas.png)

Proyecto final del Grupo 5, curso de Calidad de Software, Universidad Nacional de San Agustín de Arequipa, 2026. Docente: Jesús Martín Silva Fernández.

<!-- medido:resumen -->
| Medido el 15 de diciembre de 2026 | Resultado |
|---|---|
| Metas de calidad cumplidas | **28 de 28** |
| Requisitos aceptados | **43 de 43** |
| Pruebas unitarias y de contrato | **377 de 377** |
| Pruebas de punta a punta, 3 corridas sin reintentos | **80 de 80** en cada corrida |
| Defectos inyectados que las pruebas notan | **92 %** de 2 563; la capa más baja, 87 % |
| Fallos graves que la puerta rechaza | **24 de 24**; la puerta anterior, 5 de 14 |
| Defectos registrados | **57**, todos cerrados y con su prueba |
<!-- /medido:resumen -->

## Contenido

| Calidad de software | El producto |
|---|---|
| [1. El hallazgo](#1-el-hallazgo-un-100-que-no-era-calidad) | [Qué hace](#qué-hace) |
| [2. Modelo ISO/IEC 25010](#2-modelo-de-calidad-isoiec-25010) | [Descargas](#descargas) |
| [3. Proceso y puerta de calidad](#3-proceso-y-puerta-de-calidad) | [Probarla](#probarla) |
| [4. Pruebas](#4-pruebas) | [Estructura](#estructura) |
| [5. ¿Las pruebas sirven?](#5-las-pruebas-sirven) | [Equipo](#equipo) |
| [6. Trazabilidad](#6-trazabilidad) | [Licencia](#licencia) |
| [7. Defectos](#7-defectos-y-causas) y [8. riesgos](#8-riesgos-para-la-persona) | |
| [9. Automatización](#9-automatización) y [10. normas](#10-normas-usadas-como-guía) | |
| [11. ¿Son buenas las cifras?](#11-son-buenas-las-cifras) | |
| [12. Lo que falta](#12-lo-que-falta) | |

# Calidad de software

## 1. El hallazgo: un 100 que no era calidad

La versión 1.1.0 tenía una puerta de calidad que marcaba **100 de 100**. Para comprobarla se pusieron 14 fallos graves, uno por uno, en una copia del producto; por ejemplo, que ningún aviso llegue al teléfono. **La puerta dejó pasar 9.**

```mermaid
flowchart LR
  A["Versión 1.1.0<br/>100 de 100"] --> B["Sembrar 14<br/>fallos graves"]
  B --> C["Rechaza 5<br/>deja pasar 9"]
  C --> D["Causa: era un promedio<br/>y medía una sola carpeta"]
  D --> E["Puerta nueva: metas<br/>obligatorias y peor capa"]
  E --> F["Sembrar 24<br/>rechaza 22"]
  F --> G["Corregir dos<br/>puntos ciegos"]
  G --> H["Rechaza<br/>24 de 24"]
```

![La puerta anterior frente a la actual](entregables/fuentes/figuras/es-versiones.png)

El análisis de los cinco porqués está en [técnicas del curso](docs/calidad/12-tecnicas-del-curso.md#4-un-ejemplo-completo-cinco-porqués-de-def-18).

## 2. Modelo de calidad ISO/IEC 25010

Cada una de las nueve características tiene medidas con fórmula, meta y fuente. **Basta una meta incumplida para no publicar**: un promedio deja que una parte excelente tape a otra insuficiente.

<!-- medido:modelo -->
| Característica | Medidas cumplidas | Una de ellas | Meta | Resultado |
|---|---|---|---|---|
| **Adecuación funcional** | 4 de 4 | Requisitos aceptados | ≥ 100 % | 100 % |
| **Fiabilidad** | 3 de 3 | Repetibilidad de las pruebas E2E | ≥ 100 % | 100 % |
| **Capacidad de interacción** | 5 de 5 | Pantallas sin hallazgos de accesibilidad | ≥ 100 % | 100 % |
| **Seguridad** | 3 de 3 | Datos enviados fuera del dispositivo | ≤ 0 peticiones | 0 peticiones |
| **Protección** | 3 de 3 | Mayor riesgo residual | ≤ 30 NPR | 30 NPR |
| **Eficiencia de desempeño** | 3 de 3 | Respuesta con un año de historial | ≤ 2 000 ms | 323 ms |
| **Mantenibilidad** | 5 de 5 | Defectos inyectados detectados en la peor capa | ≥ 85 % | 87 % |
| **Compatibilidad** | 1 de 1 | Formatos estándar válidos | ≥ 100 % | 100 % |
| **Flexibilidad** | 1 de 1 | Formatos de pantalla con las mismas tareas | ≥ 100 % | 100 % |
<!-- /medido:modelo -->

La tabla muestra una medida de cada característica. Todas, con su fórmula, están en el [modelo de calidad](docs/calidad/02-modelo-de-calidad.md).

## 3. Proceso y puerta de calidad

```mermaid
flowchart LR
  C(["Cambio"]) --> E["Estático<br/>tipos, ESLint,<br/>complejidad, dependencias"]
  E --> U["Unitarias<br/>reglas, contratos,<br/>propiedades"]
  U --> M["Mutación<br/>¿las pruebas notan<br/>un cambio?"]
  M --> X["Punta a punta<br/>tres corridas<br/>sin reintentos"]
  X --> T["Trazabilidad<br/>requisito, prueba,<br/>defecto, riesgo"]
  T --> G{"¿Se cumplen<br/>todas las metas?"}
  G -->|sí| P(["Se publica"])
  G -->|no| D["Defecto con causa<br/>y prueba que lo vigila"]
  D --> C
  S["Fallos sembrados<br/>a propósito"] -.->|prueban la puerta| G
```

| Momento | Qué se hace | Documento |
|---|---|---|
| Prevenir | Criterios de aceptación, análisis de riesgos, contratos entre capas, tipos estrictos | [Plan de aseguramiento](docs/calidad/01-plan-de-calidad.md) |
| Evaluar | Pruebas, mutación, siembra de fallos, accesibilidad, experimentos | [Plan](docs/calidad/05-plan-de-pruebas.md) e [informe de pruebas](docs/calidad/06-informe-de-pruebas.md) |
| Corregir | Defecto con causa, severidad y prueba que falla si vuelve | [Registro de defectos](docs/calidad/07-registro-de-defectos.md) |
| Mejorar | Si la puerta no vio el problema, también se corrige la puerta | [Madurez del proceso](docs/calidad/09-madurez-del-proceso.md) |

## 4. Pruebas

![Modelo en V: cada nivel de construcción tiene su verificación](entregables/fuentes/figuras/es-uve.png)

![Cantidad de comprobaciones por nivel](entregables/fuentes/figuras/es-niveles.png)

| Técnica (ISO/IEC/IEEE 29119-4) | Ejemplo en MediFácil | Prueba |
|---|---|---|
| Partición de equivalencia | Hora válida, mal escrita y fuera de rango | TC-01 a TC-05 |
| Valores límite | A los 60 minutos exactos está pendiente; un milisegundo después, perdida | TC-108 |
| Tabla de decisión | Permiso de avisos, alarma exacta y preguntar | TC-163 |
| Transición de estados | Pendiente, tomada, deshecha, pendiente | TC-63 a TC-66 |
| Basada en propiedades | Miles de textos al azar: nunca inventa un dato | TC-314 |
| Contrato | El mismo conjunto para SQLite y el navegador | TC-139 a TC-157 |
| Fallos del entorno | Sin red, almacenamiento lleno, datos dañados | E2E-46 a E2E-48 |
| Seguridad | Código dentro de un nombre, archivo ajeno, petición no permitida | E2E-49 a E2E-51 |
| Volumen | Un año de historial: 8 760 dosis | E2E-53 |

<!-- medido:tecnicas -->
De las **41 técnicas del curso** revisadas, 32 están completas, 6 en parte y 3 pendientes del equipo. [Todas, con su evidencia](docs/calidad/12-tecnicas-del-curso.md).
<!-- /medido:tecnicas -->

## 5. ¿Las pruebas sirven?

La cobertura dice qué código se ejecutó, no si una prueba notaría un error. Por eso se cambia el código en un punto, por ejemplo «menor» por «menor o igual», y alguna prueba debe fallar.

| Antes: cobertura alta, detección baja | Después de 38 pruebas de límites |
|---|---|
| ![Cobertura frente a detección, por capa](entregables/fuentes/figuras/es-brecha.png) | ![Detección final por capa](entregables/fuentes/figuras/es-mutacion-capas.png) |

El asistente tenía 95,5 % de ramas cubiertas y dejaba pasar casi cuatro de cada diez defectos. **Sin la mutación, esa cobertura habría parecido suficiente.**

## 6. Trazabilidad

La puerta falla si un requisito no tiene prueba o si una prueba no tiene dueño. Este es un rastro real:

```mermaid
flowchart LR
  R["RF-03<br/>Recordar cada dosis"] --> K["RI-01<br/>Un aviso no llega<br/>riesgo 80 → 30"]
  R --> T["TC-118 a TC-120<br/>TC-163, TC-165<br/>E2E-31, E2E-32"]
  K --> T
  F["DEF-14, crítico<br/>Los avisos terminaban<br/>en silencio"] --> T
  S["S-01, fallo sembrado<br/>Ningún aviso llega<br/>al teléfono"] -->|lo detecta TC-165| T
  T --> C["src/notifications"]
```

[43 requisitos con criterios](docs/calidad/03-requisitos-y-criterios.md) y [matriz completa](docs/calidad/04-matriz-de-trazabilidad.md).

## 7. Defectos y causas

<!-- medido:defectos -->
Se registraron **57 defectos**: 3 de severidad crítica, 24 de severidad alta, 22 de severidad media, 8 de severidad baja. Todos están cerrados y cada uno dejó una prueba.
<!-- /medido:defectos -->

| Por causa, con su acumulado (Pareto) | Por la técnica que los encontró |
|---|---|
| ![Defectos por causa](entregables/fuentes/figuras/es-pareto.png) | ![Defectos por técnica](entregables/fuentes/figuras/es-como-se-hallo.png) |

Las pruebas automáticas hallaron un tercio. **Ninguna técnica bastó sola.** Cada defecto, con causa y corrección, está en el [registro](docs/calidad/07-registro-de-defectos.md).

## 8. Riesgos para la persona

Aquí un error puede hacer que alguien omita o repita una dosis. Los riesgos siguen el ciclo de ISO 14971, y cada control tiene una prueba.

![Prioridad de cada riesgo antes y después de sus controles](entregables/fuentes/figuras/es-riesgos.png)

La severidad, la ocurrencia y la detección son valores de juicio del equipo, no estadísticas. El detalle está en [riesgos](docs/calidad/08-riesgos.md) y en [seguridad y privacidad](docs/calidad/11-seguridad-y-privacidad.md).

## 9. Automatización

```mermaid
flowchart TB
  P(["git push"]) --> Q & M & A & L & S & V
  Q["<b>Calidad</b><br/>estático, unitarias en Linux,<br/>Windows y macOS, cinco<br/>características y la puerta"]
  M["<b>Probar las pruebas</b><br/>mutación en 9 capas y<br/>24 fallos sembrados"]
  A["<b>Android</b><br/>APK, AAB y permisos"]
  L["<b>Lanzador</b><br/>menú en un Windows limpio"]
  S["<b>CodeQL</b><br/>análisis de seguridad"]
  V["<b>Versión publicada</b><br/>pruebas de humo en<br/>la dirección real"]
```

En una PC con Windows, sin instalar nada antes, doble clic en [`MediFacil.bat`](MediFacil.bat) abre un menú con todas las pruebas. En cualquier sistema:

```powershell
npm run quality
```

Ese comando lo mide todo otra vez y escribe los documentos, el tablero y las cifras de esta página. Para ver a la puerta rechazar un producto roto:

```powershell
.\MediFacil.bat romper S-08
```

El detalle está en [automatización](docs/calidad/15-automatizacion.md).

## 10. Normas usadas como guía

| Norma | Para qué se usó | Documento |
|---|---|---|
| ISO/IEC 25010 y 25040 | Modelo de calidad y pasos de evaluación | [02](docs/calidad/02-modelo-de-calidad.md) |
| ISO/IEC/IEEE 29148 | Requisitos que una prueba puede decidir | [03](docs/calidad/03-requisitos-y-criterios.md) |
| ISO/IEC/IEEE 29119 | Técnicas, plan e informe de pruebas | [05](docs/calidad/05-plan-de-pruebas.md), [06](docs/calidad/06-informe-de-pruebas.md) |
| IEEE 730 | Plan de aseguramiento, roles y controles | [01](docs/calidad/01-plan-de-calidad.md) |
| IEEE 1044 | Clasificación de defectos | [07](docs/calidad/07-registro-de-defectos.md) |
| ISO 14971 | Riesgos para la persona | [08](docs/calidad/08-riesgos.md) |
| CMMI V3.0 | Autoevaluación del proceso | [09](docs/calidad/09-madurez-del-proceso.md) |
| WCAG 2.2 AA | Accesibilidad | [10](docs/calidad/10-accesibilidad.md) |
| STRIDE y OWASP MASVS | Amenazas y seguridad móvil | [11](docs/calidad/11-seguridad-y-privacidad.md) |

Usar una norma como guía no es estar certificado. **MediFácil no tiene ningún certificado**; qué haría falta está en el [camino a la certificación](docs/calidad/13-certificacion.md).

## 11. ¿Son buenas las cifras?

Las metas las fijó el propio equipo, así que cumplirlas no basta. Donde existe, se usa una referencia ajena.

<!-- medido:juicio -->
| Medida | Valor | Con qué se compara | Lectura |
|---|---|---|---|
| Cobertura de ramas, capa más baja | 97,4 % | Google llama ejemplar a una [cobertura de 90 %](https://testing.googleblog.com/2020/08/code-coverage-best-practices.html) | **Muy buena**, pero sola no prueba nada: ver la sección 5 |
| Defectos inyectados detectados | 92 %; capa más baja, 87 % | Stryker, herramienta conocida de mutación, marca en verde [desde 80 %](https://stryker-mutator.io/docs/stryker-js/configuration/#thresholds-object) | **Muy buena.** El motor es propio: no se contrastó con otra herramienta |
| Complejidad máxima | 10 en la lógica; 15 en pantallas | McCabe propuso [un límite de 10](https://www.mccabe.com/pdf/mccabe-nist235r.pdf); se ha usado hasta 15 | **Buena, en el límite.** Las pantallas más complejas se pueden dividir |
| Fallos graves rechazados | 24 de 24 | La puerta anterior: 5 de 14. La primera ronda de esta: 22 de 24 | **Muy buena**, con reserva: los fallos los eligió quien conoce el código |
| Pruebas unitarias por cada una de punta a punta | 4,7 | Conviene tener muchas más pruebas rápidas que lentas | **Buena** proporción |
| Defectos hallados por cada mil líneas | 6,1 (57 en 9 383 líneas) | No hay una referencia comparable: depende de cuánto se busca | **Ni buena ni mala.** Importa que todos tengan causa y prueba |
| Mayor riesgo residual | 30, con un máximo de 30 | Meta propia | **Justa.** Podría bajar si los avisos se miden en teléfonos reales |
| Personas, teléfonos reales y revisiones de otra persona | 0 | El plan pide 5 a 8 personas, 3 teléfonos y una revisión | **Insuficiente.** Es la mayor debilidad del proyecto |
<!-- /medido:juicio -->

## 12. Lo que falta

| Qué | Por qué importa | Cómo se hará |
|---|---|---|
| Prueba con personas mayores | Ninguna prueba automática dice si la entienden | 5 a 8 participantes y cuestionario SUS, [PT-4](docs/equipo/paquetes-de-trabajo.md) |
| Avisos en teléfonos reales | Cada fabricante ahorra batería a su manera. En un emulador llegaron a tiempo 20 de 20 | 3 teléfonos, 20 avisos en cada uno, [PT-3](docs/equipo/paquetes-de-trabajo.md) |
| Revisión por otra persona | Quien desarrolló también evaluó, y la versión 2.0.0 llegó a `main` sin esa revisión | [PT-1 y PT-2](docs/equipo/paquetes-de-trabajo.md) |
| Revisión de un químico farmacéutico | Los avisos entre medicinas citan la etiqueta oficial, pero nadie del área los validó | Ficha de anotación en [research](research/README.md) |
| Pacientes reales | La estimación de olvidos se evaluó con pacientes **simulados**: no se afirma que mejore la adherencia | Estudio con consentimiento y comité de ética |
| Registro de horas | Sin horas no se puede calcular el costo de la calidad | Desde el próximo cambio |

# El producto

## Qué hace

| Para… | Función |
|---|---|
| No olvidar | Avisos a la hora de cada dosis, posponer y segundo aviso cuando el olvido es más probable |
| No escribir | Hablarle a **Medi**: «recuérdame tomar losartán a las 8». Repite lo que entendió y espera un «sí» |
| No confundirse | 1 589 pastillas con foto oficial, búsqueda por código y comparación con la foto propia |
| No mezclar sin saber | Muestra la frase de la etiqueta oficial cuando una medicina menciona otra |
| Llevar el control | Presión, glucosa, peso, síntomas, citas, existencias y pastillero semanal |
| Que otros ayuden | Reporte para el médico, historial FHIR R4, ficha de emergencia con QR y enlace para la familia |

Funciona en español e inglés, de día y de noche, sin internet y sin cuenta. No diagnostica ni reemplaza al médico.

## Descargas

Cada enlace baja el archivo directamente, sin iniciar sesión.

| Material | Inglés | Español |
|---|---|---|
| Diapositivas, 12 minutos | [PowerPoint](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/diapositivas/MediFacil-Expo-EN.pptx) | [PowerPoint](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/diapositivas/MediFacil-Expo-ES.pptx) |
| Guion por integrante | [Word](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/guion/MediFacil-Guion-EN.docx), [PDF](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/guion/MediFacil-Guion-EN.pdf) | [Word](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/guion/MediFacil-Guion-ES.docx), [PDF](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/guion/MediFacil-Guion-ES.pdf) |
| Artículo IEEE | [Word](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/articulo/MediFacil-IEEE-EN.docx), [PDF](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/articulo/MediFacil-IEEE-EN.pdf) | [Word](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/articulo/MediFacil-IEEE-ES.docx), [PDF](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/articulo/MediFacil-IEEE-ES.pdf) |
| Informe completo | | [Word](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/informe/MediFacil-Informe-UNSA.docx), [PDF](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/informe/MediFacil-Informe-UNSA.pdf) |
| Video, menos de un minuto | [MP4](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/video/MediFacil-1min-EN.mp4) | [MP4](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/raw/main/entregables/video/MediFacil-1min-ES.mp4) |
| Aplicación para Android | [APK 2.0.0](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/releases/download/v2.0.0/MediFacil-2.0.0.apk) | El mismo archivo, en los dos idiomas |

## Probarla

| Dónde | Cómo |
|---|---|
| Celular o computadora, sin instalar | [medifacil-teal.vercel.app](https://medifacil-teal.vercel.app) o el código QR. También se instala desde el menú del navegador |
| Android, con avisos aunque esté cerrada | [Descargar el APK](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/releases/download/v2.0.0/MediFacil-2.0.0.apk), abrirlo y aceptar la instalación desde el navegador. No está en Google Play |
| Windows, sin instalar nada antes | Doble clic en [`MediFacil.bat`](MediFacil.bat): prepara la PC y abre un menú con todas las pruebas. También sirve si se copia solo ese archivo |
| Otro sistema | Node 22.13 o superior y los comandos de abajo |

```powershell
npm ci
```
```powershell
npm run web
```

<img src="docs/img/qr-aplicacion.png" width="180" alt="Código QR que abre la aplicación">

En la primera pantalla, **Mirar con medicinas de ejemplo** carga datos de muestra. Los pasos para exponerla están en la [guía de demostración](docs/guia-de-demostracion.md).

## Estructura

| Carpeta | Contenido |
|---|---|
| [`src`](src/README.md) | La aplicación, por capas |
| [`api`](docs/arquitectura.md) | Única función de servidor: consulta de etiquetas oficiales |
| [`test`](test/README.md), [`e2e`](e2e/README.md) | Pruebas |
| [`quality`](quality/README.md) | Requisitos, defectos, riesgos y resultados |
| [`data`](data/README.md) | De las fuentes oficiales al catálogo |
| [`research`](research/README.md) | Experimentos repetibles |
| [`scripts`](scripts/README.md) | Puerta de calidad y herramientas |
| [`docs`](docs/README.md) | Documentación |
| [`entregables`](entregables/README.md) | Informe, artículo, diapositivas y video |

## Equipo

| Integrante | Responde por |
|---|---|
| Lopez Arela, Ower Frank | Plan y modelo de calidad, puerta, arquitectura, experimentos, artículo e informe |
| Zegarra Puma, Mauricio Eduardo | Repositorio, versiones, configuración, proceso y CMMI |
| Cari Quispe, Juan Manuel | Android, avisos en teléfonos y riesgos |
| Chura Monroy, Daniel Wilston | Técnicas de prueba, defectos, accesibilidad y prueba con personas |
| Phocco Tapia, Alejandro Josue | Requisitos, criterios de aceptación y reseñas |

El detalle, con quién revisa cada entregable y su evidencia, está en la [trazabilidad por integrante](docs/equipo/trazabilidad.md). Para proponer un cambio, lee [cómo contribuir](CONTRIBUTING.md).

## Licencia

El código y la documentación tienen [licencia MIT](LICENSE). Las tipografías, las fotos de pastillas y la música del video conservan la suya: están en [avisos de terceros](THIRD_PARTY_NOTICES.md). Para citar el proyecto, usa [CITATION.cff](CITATION.cff).

MediFácil no diagnostica ni reemplaza al médico o al químico farmacéutico.
