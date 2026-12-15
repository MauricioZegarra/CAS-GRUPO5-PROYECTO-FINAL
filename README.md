# MediFácil 2.0

Recordatorio de medicinas para personas mayores. Se le puede hablar, reconoce pastillas con fotos oficiales y guarda los datos solo en el dispositivo.

[Abrir la aplicación](https://medifacil-teal.vercel.app), [tablero de calidad](https://medifacil-teal.vercel.app/calidad/), [documentación](docs/README.md) y [descargas](#descargas).

[![Calidad](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/calidad.yml/badge.svg?branch=main)](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/calidad.yml) [![Probar las pruebas](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/probar-las-pruebas.yml/badge.svg?branch=main)](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/probar-las-pruebas.yml) [![Android](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/android.yml/badge.svg?branch=main)](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/android.yml) [![Lanzador de Windows](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/lanzador.yml/badge.svg?branch=main)](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/lanzador.yml) [![CodeQL](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/actions/workflows/codeql.yml)

![Pantallas de MediFácil](docs/img/pantallas.png)

Proyecto final del Grupo 5, curso de Calidad de Software, Universidad Nacional de San Agustín de Arequipa, 2026. Docente: Jesús Martín Silva Fernández.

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

## Calidad

El producto se evalúa con **ISO/IEC 25010:2023**. Una versión se publica solo si cumple todas las metas: no hay promedios que escondan una parte débil.

| Medida el 15 de diciembre de 2026 | Resultado |
|---|---|
| Requisitos aceptados | 43 de 43 |
| Metas del modelo de calidad | 28 de 28 |
| Pruebas unitarias y de contrato | 377 de 377 |
| Pruebas de punta a punta, tres corridas sin reintentos | 80 de 80 en cada una |
| Defectos inyectados en el código que las pruebas notan | 2 358 de 2 563 (92 %); la capa más baja, 87 % |
| Fallos graves sembrados que la puerta rechaza | 24 de 24. La puerta de la versión 1.1.0, que marcaba 100 de 100, rechazaba 5 de 14 |
| Defectos registrados | 57, todos cerrados y con su prueba |

```mermaid
flowchart LR
  R["Requisito<br/>con criterio"] --> P["Prueba<br/>con número"] --> C["Código"] --> G{"Puerta<br/>de calidad"}
  G -->|cumple todo| D["Se publica"]
  G -->|falla algo| X["Defecto con causa<br/>y prueba que lo vigila"] --> P
  S["Fallos sembrados<br/>a propósito"] -.->|¿los nota?| G
```

| Qué se pide | Dónde está |
|---|---|
| Modelo de calidad | [Medidas con meta y resultado](docs/calidad/02-modelo-de-calidad.md) |
| Requisitos y criterios de aceptación | [43 requisitos](docs/calidad/03-requisitos-y-criterios.md) y su [matriz de trazabilidad](docs/calidad/04-matriz-de-trazabilidad.md) |
| Plan y reporte de pruebas | [Plan](docs/calidad/05-plan-de-pruebas.md) e [informe](docs/calidad/06-informe-de-pruebas.md) |
| Registro de defectos | [Defectos con causa y corrección](docs/calidad/07-registro-de-defectos.md) |
| Métricas y tablero | [Tablero publicado](https://medifacil-teal.vercel.app/calidad/) |
| Automatización | [Menú de pruebas y GitHub Actions](docs/calidad/15-automatizacion.md) |
| Certificación | [Preevaluación y camino](docs/calidad/13-certificacion.md). **El producto no está certificado** |
| Técnicas del curso | [Cada técnica con su evidencia](docs/calidad/12-tecnicas-del-curso.md) |

```powershell
npm run quality
```

Ese comando lo mide todo otra vez y escribe los documentos. Todas las herramientas están en [scripts](scripts/README.md).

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

Cari Quispe, Juan Manuel; Chura Monroy, Daniel Wilston; Lopez Arela, Ower Frank; Phocco Tapia, Alejandro Josue; Zegarra Puma, Mauricio Eduardo. Quién responde por cada entregable está en la [trazabilidad por integrante](docs/equipo/trazabilidad.md).

## Lo que todavía no se ha comprobado

- No se probó con pacientes ni personas mayores: no se afirma que mejore la adherencia.
- La estimación de olvidos se evaluó con pacientes simulados.
- Las fotos de pastillas son del mercado de Estados Unidos.
- Falta medir la puntualidad de los avisos en teléfonos de varias marcas.

Cómo se resolverá cada punto está en los [paquetes de trabajo](docs/equipo/paquetes-de-trabajo.md).
