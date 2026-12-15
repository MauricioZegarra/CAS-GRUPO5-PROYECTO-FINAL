# Herramientas

| Comando | Qué hace | Tiempo |
|---|---|---|
| `npm run quality` | Puerta completa: decide si la versión se puede publicar | Minutos |
| `npm run quality:fast` | La misma, sin mutación y con una corrida: es la de cada envío | 3 a 5 min |
| `npm run quality:docs` | Escribe los documentos y el tablero; con `-- --check` solo comprueba | Segundos |
| `npm run quality:sensitivity -- --dir=<copia>` | Siembra fallos graves en una copia y comprueba que la puerta los rechaza | Cerca de una hora |
| `npm run mutation` | Cambia el código en un punto y comprueba que alguna prueba falla | Minutos |
| `npm run metrics` | Tamaño, complejidad y anidamiento | Segundos |
| `npm run demo:defecto -- S-08` | Muestra en vivo qué prueba nota un fallo | Segundos |
| `npm run build:web` | Compilación de producción instalable | 1 min |
| `npm run serve` | La sirve con las cabeceras de seguridad reales | |
| `npm run pictures` | Toma las capturas de los documentos en español e inglés | 2 min |
| `npm run icons`, `sounds`, `video` | Generan íconos, sonidos y el video de ayuda | |
| `node scripts/android-reminders.mjs` | Mide en un emulador cuánto tarda cada aviso, en cinco condiciones | 15 min |

`check-permissions.mjs` revisa los permisos del paquete de Android en GitHub Actions.

**Por qué una puerta propia.** Mide cada capa por separado, no usa promedios y se lee completa en una tarde. El costo es mantenerla, y por eso se la pone a prueba con fallos sembrados.
