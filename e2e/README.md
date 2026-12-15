# Pruebas de punta a punta

Usan la compilación de producción en un navegador real, con perfil de teléfono y reloj fijo.

```powershell
npx playwright install chromium
```
```powershell
npm run build:web
```
```powershell
npm run e2e
```

| Archivo | Pruebas | Tema |
|---|---|---|
| `functions.spec.ts` | E2E-01 a E2E-34 | Funciones principales |
| `quality.spec.ts` | E2E-40 a E2E-57 | Accesibilidad, fallos, seguridad, tiempo y formatos |
| `companion.spec.ts` | E2E-58 a E2E-84 | Medi, horarios, diario, familia y pastillas |

`app.ts` tiene los pasos comunes. Toda prueba falla también si hay un error en la consola, un archivo que no existe o una petición a otro servidor.

No hay reintentos: una prueba que falla a veces es un defecto.
