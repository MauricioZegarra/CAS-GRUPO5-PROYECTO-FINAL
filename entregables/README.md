# Entregables

Documentos listos para descargar. Las cifras salen de la última ejecución de la puerta de calidad y de los experimentos: los programas que los generan están en [fuentes](fuentes/).

| Documento | Para qué | Archivos |
|---|---|---|
| Diapositivas | Exposición de 12 minutos, con la demostración de la web y de Android | [Inglés](diapositivas/MediFacil-Expo-EN.pptx), [español](diapositivas/MediFacil-Expo-ES.pptx) |
| Guion | Qué dice cada integrante, al lado de su diapositiva. El inglés trae palabras sencillas, ayuda para pronunciar y su significado en español | Inglés: [Word](guion/MediFacil-Guion-EN.docx), [PDF](guion/MediFacil-Guion-EN.pdf). Español: [Word](guion/MediFacil-Guion-ES.docx), [PDF](guion/MediFacil-Guion-ES.pdf) |
| Artículo | Formato IEEE a dos columnas | Inglés: [Word](articulo/MediFacil-IEEE-EN.docx), [PDF](articulo/MediFacil-IEEE-EN.pdf). Español: [Word](articulo/MediFacil-IEEE-ES.docx), [PDF](articulo/MediFacil-IEEE-ES.pdf) |
| Informe completo | Formato de los informes de la escuela, en español | [Word](informe/MediFacil-Informe-UNSA.docx), [PDF](informe/MediFacil-Informe-UNSA.pdf) |
| Aplicación para Android | Versión 2.0.0, para instalar en un teléfono | [APK](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/releases/download/v2.0.0/MediFacil-2.0.0.apk) |
| Video | Presentación de un minuto de la web, la aplicación y su calidad | [Español](video/MediFacil-1min-ES.mp4), [inglés](video/MediFacil-1min-EN.mp4) |

## Quién responde por cada uno

| Entregable | Responde | Revisa |
|---|---|---|
| Informe completo | Ower Lopez | Todo el equipo, cada uno su capítulo |
| Artículo | Ower Lopez | Mauricio Zegarra y Alejandro Phocco |
| Diapositivas y guion | Cada expositor, sus diapositivas | Ower Lopez |
| Demostración de la web | Ower Lopez | Mauricio Zegarra |
| Demostración de Android | Juan Manuel Cari | Ower Lopez |
| Requisitos | Alejandro Phocco | Ower Lopez |
| Técnicas de prueba y defectos | Daniel Chura | Ower Lopez |
| Configuración, versiones y GitHub Actions | Mauricio Zegarra | Ower Lopez |

El detalle, con la evidencia, está en la [trazabilidad por integrante](../docs/equipo/trazabilidad.md).

## Cómo se generan

Hace falta Windows con Microsoft Word, LibreOffice, Python 3.12 y Node.js 22.

```powershell
pip install python-docx pymupdf matplotlib pywin32
npm ci --prefix entregables/fuentes
node entregables/fuentes/pantallas.mjs       # menú y tablero, después de npm run quality:docs
python entregables/fuentes/graficas.py       # gráficas en español e inglés
node entregables/fuentes/diapositivas.mjs    # diapositivas y texto del guion
python entregables/fuentes/guion.py
python entregables/fuentes/informe.py
python entregables/fuentes/articulo.py
```

## Antes de entregarlos

- Cada integrante lee el documento completo. El equipo responde por el contenido.
- El orden de los autores del artículo es una propuesta: lo confirma el equipo.
- El artículo y el informe declaran la ayuda de inteligencia artificial y lo que no se midió. Quitarlo sería faltar a la verdad.
