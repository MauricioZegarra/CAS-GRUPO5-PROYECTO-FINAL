# Datos

Todo lo que la aplicación sabe de medicinas sale de fuentes oficiales y se puede volver a generar.

```mermaid
flowchart LR
  A["RxNorm<br/>nombres y clases"] --> T["Transformar"]
  B["openFDA<br/>etiquetas"] --> T
  C["C3PI<br/>fotos de pastillas"] --> M["Medir color y forma"]
  T --> K{"Contrato<br/>de datos"}
  M --> K
  K -->|cumple| J["JSON con huella SHA-256<br/>dentro de la app"]
  K -->|no cumple| P["Se detiene y queda<br/>el catálogo anterior"]
```

| Comando | Produce | Contenido |
|---|---|---|
| `npm run data:build` | `src/knowledge/catalogue.json` | 105 principios activos y 1 328 menciones de 612 etiquetas |
| `npm run data:pills` | `src/knowledge/pills.json` y `public/pills/` | 1 589 pastillas con sus dos caras |

## Fuentes

| Fuente | Organismo | Uso |
|---|---|---|
| [RxNorm, por RxNav](https://lhncbc.nlm.nih.gov/RxNav/) | Biblioteca Nacional de Medicina de EE. UU. | Nombre, código y clase |
| [openFDA](https://open.fda.gov/apis/drug/label/) | Administración de Alimentos y Medicamentos de EE. UU. | Texto de la etiqueta |
| [C3PI](https://data.lhncbc.nlm.nih.gov/public/Pills/) | Biblioteca Nacional de Medicina de EE. UU. | Fotos, dominio público |
| [DailyMed](https://dailymed.nlm.nih.gov/dailymed/) | La misma | Etiqueta vigente, solo al pedirla |

## Contrato

La generación del catálogo se detiene, y conserva el anterior, si ocurre algo de esto:

- un código RxCUI falta o se repite;
- un principio activo no tiene su clase ATC o su nombre en español;
- menos del 90 % de los principios activos tiene etiqueta;
- una mención no indica su etiqueta y su fecha, o une una medicina consigo misma.

TC-223 comprueba además que el catálogo instalado coincide con su huella.

## Qué datos de la persona existen

Viven en su teléfono o navegador y nunca pasan por este canal. El detalle está en [seguridad y privacidad](../docs/calidad/11-seguridad-y-privacidad.md), sección 2.

## Límites

- Son medicinas y fotos del mercado de **Estados Unidos**. Una pastilla peruana puede verse distinta o no estar.
- Una mención en una etiqueta no equivale a una interacción grave. Falta la revisión de un químico farmacéutico.
- Que no haya una mención **no** significa que se puedan tomar juntas, y la aplicación lo dice.
