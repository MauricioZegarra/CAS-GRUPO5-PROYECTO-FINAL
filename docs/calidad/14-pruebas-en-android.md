# Pruebas en Android

Se midió si los avisos suenan a la hora cuando Android intenta ahorrar batería. Es el riesgo más alto del proyecto: un aviso que no llega es una dosis olvidada.

## Resultado

**20 de 20 avisos llegaron a tiempo**, con un retraso máximo de 420 ms. La medición es del 15 de diciembre de 2026, en un emulador con Android 16.

| Condición | Avisos | A tiempo | Mediana | Máximo |
|---|---|---|---|---|
| App abierta | 4 | 4 | 34 ms | 42 ms |
| App cerrada y pantalla apagada | 4 | 4 | 158 ms | 420 ms |
| Reposo profundo (Doze) | 4 | 4 | 17 ms | 31 ms |
| Ahorro de batería | 4 | 4 | 128 ms | 275 ms |
| Después de reiniciar, sin abrir la app | 4 | 4 | 50 ms | 82 ms |

Los datos, aviso por aviso, están en [avisos-android.json](../../quality/resultados/avisos-android.json).

## Cómo se midió

1. Se instala el paquete que construye GitHub Actions (flujo [Android](../../.github/workflows/)) y se registra una medicina cada hora.
2. El programa [android-reminders.mjs](../../scripts/android-reminders.mjs) adelanta el reloj del emulador hasta 15 segundos antes de cada aviso.
3. Pone el teléfono en la condición que se prueba y compara la hora de la notificación con la hora de la dosis.

```powershell
node scripts/android-reminders.mjs --each=4
```

## Qué más se comprobó a mano en el emulador

| Comprobación | Resultado |
|---|---|
| Instalar, abrir y registrar una medicina | Correcto |
| Reiniciar el teléfono sin abrir la aplicación | Los avisos se vuelven a programar |
| Pantalla de hoy y sus botones | Correcto |

## Lo que falta

- **Teléfonos reales.** Cada fabricante agrega su propio ahorro de batería, y el emulador no lo imita. El protocolo está en la sección 7 del [plan de pruebas](05-plan-de-pruebas.md) y lo tiene a su cargo Juan Manuel Cari, en el paquete PT-3.
- El paquete instalado en el emulador es anterior a las últimas correcciones de Medi. Las reglas de los avisos no cambiaron entre los dos.
- En iPhone la aplicación no se ha ejecutado.
