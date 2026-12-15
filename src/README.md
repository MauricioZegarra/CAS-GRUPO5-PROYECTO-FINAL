# Código de la aplicación

| Carpeta | Qué contiene | Puede usar |
|---|---|---|
| `domain` | Reglas: medicinas, horarios, dosis, adherencia, diario | Nada del resto |
| `ai` | Estimación de olvidos que aprende en el teléfono | `domain` |
| `assistant` | Medi: de una frase a un cambio que espera un «sí» | `domain`, `knowledge`, `i18n` |
| `knowledge` | Catálogo oficial, pastillas y consulta de etiquetas | `domain` |
| `vision` | Foto de una caja o de una pastilla, medida en el teléfono | `knowledge` |
| `interop` | Copia, calendario, FHIR y enlace de la familia | `domain`, `i18n` |
| `application` | Cada acción completa: validar, guardar, mostrar y reprogramar | Todo menos `ui` |
| `storage`, `notifications`, `platform` | El dispositivo. Los `.web.ts` son los del navegador | `domain` |
| `i18n` | Textos en español e inglés | |
| `ui` | Pantallas y dibujos | Todo |

## Reglas

- La lógica no importa React ni el teléfono: por eso se prueba sin ninguno de los dos.
- Una función con más de 10 caminos no pasa el análisis; en una pantalla el límite es 18.
- Ningún texto va escrito en una pantalla. Si falta en un idioma, no compila.
- Medi nunca guarda: devuelve una pregunta con el cambio exacto, y solo el «sí» lo ejecuta.

Las decisiones y sus alternativas están en la [arquitectura](../docs/arquitectura.md).
