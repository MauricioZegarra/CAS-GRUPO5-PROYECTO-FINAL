# Paquetes de trabajo

Cada integrante ejecuta el suyo, copia el registro a `docs/equipo/registros/PT-N.md`, lo completa y lo sube **con su propia cuenta de Git**. Solo se anota lo que se hizo y lo que se vio; un resultado malo también sirve y abre un defecto en `quality/defectos.json`.

La aplicación está en [medifacil-teal.vercel.app](https://medifacil-teal.vercel.app).

## PT-1. Auditoría de la puerta de calidad (Ower, 90 minutos)

1. En un clon nuevo, ejecutar `npm ci`, `npx playwright install chromium` y `npm run quality`.
2. Comparar las cifras obtenidas con [02](../calidad/02-modelo-de-calidad.md) y anotar toda diferencia.
3. Ejecutar `npm run demo:defecto` y comprobar que la puerta rechaza el defecto.
4. Elegir cinco requisitos al azar y seguir su rastro hasta la prueba, leyendo el código de la prueba: ¿comprueba de verdad el criterio?
5. Revisar la lista de [certificación](../calidad/13-certificacion.md) y marcar lo que falta.

## PT-2. Revisión del cambio y protección de `main` (Mauricio, 60 minutos)

1. Abrir la [comparación entre la versión 1.1.0 y `main`](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/compare/59d4b28...main) y revisar estas carpetas: `src/domain`, `src/storage`, `src/application`.
2. Usar la lista: ¿hace lo que dice el requisito?, ¿qué pasa con datos vacíos o dañados?, ¿se entiende sin ayuda?, ¿hay algo que sobre?
3. Abrir una issue por cada hallazgo, con enlace a la línea, gravedad y cómo comprobarlo. Anotar también lo revisado y descartado.
4. En la configuración del repositorio, proteger `main`: exigir la comprobación **Puerta de calidad** y una aprobación.
5. Abrir la versión 1.1.0 y la 2.0.0 con los mismos datos y comprobar que la actualización conserva todo.

## PT-3. Avisos en teléfonos reales (Juan Manuel, 60 minutos repartidos en un día)

Sigue la sección 7 del [plan de pruebas](../calidad/05-plan-de-pruebas.md) con su propio teléfono y uno prestado. El archivo instalable se genera como indica la [guía de Android](../publicacion-android.md).

| Teléfono y versión | Condición | Programado | Sonó | Diferencia (s) | Observación |
|---|---|---|---|---|---|
| | App abierta | | | | |
| | App cerrada, pantalla apagada | | | | |
| | Después de reiniciar | | | | |
| | Con ahorro de batería | | | | |

Además: hablarle a Medi diez frases propias, anotar cada una y si entendió bien, preguntó o se equivocó.

## PT-4. Prueba con personas y accesibilidad (Daniel, 60 minutos con dos personas como mínimo)

Sigue la sección 8 del [plan de pruebas](../calidad/05-plan-de-pruebas.md). Se explica el propósito, se pide permiso por escrito y se usan medicinas inventadas. No se anota el nombre ni la salud de nadie.

| Persona (código) | Edad | Tarea | ¿Lo logró sola? | Tiempo | Dónde dudó |
|---|---|---|---|---|---|
| P1 | | Registrar una medicina hablando | | | |
| P1 | | Registrar una medicina paso a paso | | | |
| P1 | | Marcar una toma y deshacerla | | | |
| P1 | | Agrandar el texto | | | |

Al final, el cuestionario SUS de diez preguntas. Además, recorrer la lista manual de [accesibilidad](../calidad/10-accesibilidad.md) con TalkBack encendido.

## PT-5. Segunda lectura y revisión de requisitos (Alejandro, 60 minutos)

1. Pedir a Ower el archivo `research/cache/lectura-1.csv`. No mirar `research/app-reviews.mjs` antes de terminar.
2. Leer cada reseña y escribir 1 si trata de ese tema o 0 si no.
3. Ejecutar `node research/app-reviews.mjs --agreement=research/cache/lectura-1.csv` y anotar el acuerdo y el kappa de Cohen.
4. Revisar los criterios de RF-24 a RF-34 en [03](../calidad/03-requisitos-y-criterios.md): ¿son claros, medibles y sin contradicción? Anotar los que no.

## Registro

```markdown
# Registro PT-N

| Campo | Dato |
|---|---|
| Integrante | |
| Fecha, hora de inicio y de fin | |
| Equipo, sistema y navegador | |
| Versión revisada (commit) | |

## Qué hice

## Qué encontré
| N.º | Hallazgo | Gravedad | Cómo se repite | Defecto abierto |
|---|---|---|---|---|

## Qué no pude comprobar

## Conclusión
Acepto o no acepto la versión en lo que me toca, y por qué.

Firma:
```
