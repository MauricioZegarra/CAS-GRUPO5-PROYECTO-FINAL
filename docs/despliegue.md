# Despliegue

| Qué | Dónde |
|---|---|
| Aplicación | [medifacil-teal.vercel.app](https://medifacil-teal.vercel.app) |
| Tablero de calidad | [/calidad/](https://medifacil-teal.vercel.app/calidad/) |
| Política de privacidad | [/privacidad/](https://medifacil-teal.vercel.app/privacidad/) |
| Consulta de etiquetas | `/api/medicine`, función propia sin registro |

## Publicar una versión

1. La puerta completa termina con `GATE PASSED`: `npm run quality`.
2. Los documentos y el tablero están al día: `npm run quality:docs -- --check`.
3. Se publica:

```powershell
vercel deploy --prod
```

4. Se comprueba la dirección publicada. Son cuatro pruebas porque el alojamiento bloquea una batería completa como si fuera un ataque:

```powershell
$env:E2E_URL="https://medifacil-teal.vercel.app"; npm run e2e
```

## Volver atrás

Vercel conserva cada publicación. `vercel rollback` vuelve a la anterior. Los datos de las personas no se tocan: están en su dispositivo, y cada versión sabe leer los de las anteriores (TC-110, E2E-33).

## Ejecutarla sin Vercel

Sirve cualquier computadora con Node 22.13 o superior:

```powershell
npm ci
```
```powershell
npm run build:web
```
```powershell
npm run serve
```

Abre en `http://localhost:4173` con las mismas cabeceras de seguridad que la versión publicada y la misma función de consulta.

## Qué se publica

Solo `dist/` y `api/`. `.vercelignore` deja fuera pruebas, investigación y datos en bruto. Las cabeceras están en `vercel.json` y E2E-49 las comprueba.
