# Automatización: menú de pruebas y GitHub Actions

Las mismas comprobaciones se ejecutan de tres maneras: con un menú en Windows, con comandos en cualquier sistema y solas, en GitHub, con cada cambio.

## 1. Menú de Windows

Doble clic en [`MediFacil.bat`](../../MediFacil.bat).

| Situación | Qué hace |
|---|---|
| La PC no tiene nada instalado | Descarga Node.js 22 portátil de nodejs.org, comprueba su huella SHA-256 y lo guarda en `.tools`. No instala programas en Windows ni pide permisos de administrador |
| Faltan las dependencias | Las instala con las versiones exactas de `package-lock.json` |
| Falta el navegador de las pruebas | Instala Chromium de Playwright |
| Solo se copió el archivo `.bat` | Descarga el proyecto en `C:\Users\<usuario>\MediFacil` y abre el menú |
| La compilación es más antigua que el código | La vuelve a hacer antes de probar |

Necesita Windows 10 u 11, internet la primera vez y unos 4 GB libres.

### Opciones

| N.º | Nombre | Qué comprueba | Medida | Duración aproximada |
|---|---|---|---|---|
| 1 | `verificar` | El equipo; instala lo que falte | | 5 min la primera vez |
| 2 | `exponer` | Abre la aplicación dentro de un teléfono, para la exposición | | |
| 3, 4, 5 | `web`, `tablero`, `documentos` | Abre la versión publicada, el tablero y los entregables | | |
| 10 | `estatico` | Tipos estrictos y reglas de análisis | MA-3 | 30 s |
| 11 | `unitarias` | Unitarias, de propiedades y de contrato | FS-2 | 20 s |
| 12 | `cobertura` | Líneas y ramas, por archivo | MA-1 | 25 s |
| 13 | `metricas` | Complejidad y tamaño | MA-4 | 10 s |
| 14 | `e2e` | Recorridos completos en un navegador real | RE-1 | 4 min |
| 20 | `accesibilidad` | WCAG 2.2 AA, teclado, reflujo, tamaño de controles | IC-2, IC-3 | 1 min |
| 21 | `seguridad` | Cabeceras, envío de datos, código ajeno, dependencias | SE-1 a SE-3 | 30 s |
| 22 | `rendimiento` | Respuesta, un año de historial, descarga | PE-1 a PE-3 | 40 s |
| 23 | `fiabilidad` | Sin internet, sin espacio, datos dañados, copia | RE-2, RE-3 | 40 s |
| 24 | `proteccion` | Doble dosis, confirmaciones, emergencia | IC-4, SA-1 | 1 min |
| 30 | `romper` | Rompe el producto en una copia y muestra qué prueba lo nota | MA-5 | 1 min |
| 31, 32 | `mutacion`, `mutacion-total` | Inyecta defectos en una capa o en todas | MA-2 | 2 a 40 min |
| 33 | `voz` | Frases entendidas, con y sin ruido | FS-4, SA-3 | 20 s |
| 40 | `puerta` | La puerta rápida, la misma de GitHub | Todas menos MA-2 y MA-5 | 6 min |
| 41 | `puerta-completa` | La puerta completa; escribe los documentos y el tablero | Todas | 30 a 60 min |
| 42 | `todo` | Todas las anteriores por técnica y característica, con un resumen | | 10 min |

También funciona sin menú, y el código de salida dice si aprobó:

```powershell
.\MediFacil.bat accesibilidad
```

Cada ejecución deja su registro en `reports/menu`; la opción 42 escribe además `reports/menu/resumen.md`.

## 2. GitHub Actions

| Flujo | Cuándo | Qué decide |
|---|---|---|
| [Calidad](../../.github/workflows/calidad.yml) | En cada envío y en cada solicitud de cambio | Análisis estático; unitarias en Linux, Windows y macOS; dependencias; cinco características de ISO/IEC 25010 por separado; al final, la puerta |
| [Probar las pruebas](../../.github/workflows/probar-las-pruebas.yml) | Al cambiar el código o las pruebas, y cada lunes | Inyecta defectos en las 9 capas a la vez (meta: 85 % en cada una) y siembra los 24 fallos graves en 6 máquinas |
| [Android](../../.github/workflows/android.yml) | Al cambiar la aplicación | Compila el APK y el AAB, y revisa los permisos y la versión de Android del paquete |
| [Lanzador de Windows](../../.github/workflows/lanzador.yml) | Al cambiar el menú, y cada lunes | Ejecuta `MediFacil.bat` en un Windows limpio, dentro del proyecto y solo, sin Node.js ni Git |
| [CodeQL](../../.github/workflows/codeql.yml) | Al cambiar el código, y cada lunes | Sigue los datos desde que entran hasta donde se usan y avisa de vulnerabilidades |
| [Versión publicada](../../.github/workflows/publicado.yml) | Cada día y al cambiar el despliegue | Cuatro pruebas de humo sobre la dirección real |

La página de cada ejecución muestra el resultado en una tabla, sin abrir los registros. Las evidencias y el APK se descargan al final de esa página durante 30 días.

GitHub solo ejecuta los horarios programados y el botón **Run workflow** cuando los flujos están en `main`. Hasta que la rama se una, se ejecutan con cada envío.

## 3. Decisiones

| Decisión | Motivo |
|---|---|
| Decide el código de salida, nunca el texto | Un programa puede escribir «ok» y fallar. Así empezó el problema de la versión 1.1.0 |
| Una sola definición de cada prueba | El menú y GitHub llaman a los mismos comandos de `package.json` |
| Node.js portátil con huella comprobada | La PC del aula puede no permitir instalar programas |
| Permisos mínimos en cada flujo | Solo lectura; CodeQL puede además escribir sus hallazgos |
| Los fallos se siembran en una copia | Romper el original a mitad de una prueba dejaría el producto dañado |
