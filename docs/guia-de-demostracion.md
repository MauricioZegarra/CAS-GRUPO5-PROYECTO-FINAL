# Exposición de 12 minutos, con demostración en vivo

El texto completo, por integrante y al lado de cada diapositiva, está en [entregables/guion](../entregables/guion/). Esta página resume el orden y los pasos de las dos demostraciones.

## Antes de empezar

- [ ] Abrir [medifacil-teal.vercel.app](https://medifacil-teal.vercel.app) una vez con internet: después funciona sin conexión.
- [ ] En **Más, Mis datos**, borrar todo y volver a la bienvenida. Elegir **Mirar con medicinas de ejemplo**.
- [ ] Permitir el micrófono y los avisos.
- [ ] Tener abiertas otras dos pestañas: el [tablero](https://medifacil-teal.vercel.app/calidad/) y el artículo en PDF, en [español](../entregables/articulo/MediFacil-IEEE-ES.pdf) o en [inglés](../entregables/articulo/MediFacil-IEEE-EN.pdf).
- [ ] Ejecutar `MediFacil.bat verificar` en la computadora de la exposición: instala lo que falte. La primera vez descarga varios cientos de MB.
- [ ] Dejar una terminal abierta con `MediFacil.bat romper S-08` escrito.
- [ ] Tener el teléfono con el paquete de Android, o el emulador ya abierto.
- [ ] Tener el video a mano por si falla la red o el proyector.

Para mostrar un celular real en el proyector:

1. Instalar el [APK](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/releases/download/v2.0.0/MediFacil-2.0.0.apk) o abrir [medifacil-teal.vercel.app](https://medifacil-teal.vercel.app).
2. Entrar desde el celular a la reunión de Google Meet que se proyecta, y tocar **Compartir pantalla**. Silenciar el micrófono del celular para evitar el eco. Para hablarle a Medi puede hacer falta dejar de compartir el audio.
3. Si no hay red, conectar el celular por USB y usar [scrcpy](https://github.com/Genymobile/scrcpy), que muestra su pantalla en la computadora.

En una computadora, `MediFacil.bat exponer` muestra la aplicación dentro de un teléfono.

## Orden

| Minuto | Tema | Quién |
|---|---|---|
| 0:00 | La pregunta | Ower |
| 0:15 | El problema | Daniel |
| 0:50 | El producto | Juan Manuel |
| 1:25 | De las quejas a los requisitos | Alejandro |
| 2:00 | La puerta que decía 100 de 100, y el modelo ISO/IEC 25010 | Ower |
| 3:30 | El proceso y las normas | Mauricio |
| 4:00 | Niveles de prueba | Alejandro |
| 4:35 | Técnicas de prueba | Daniel |
| 5:05 | La puerta de calidad, y cobertura frente a defectos inyectados | Mauricio |
| 6:30 | Defectos y causas | Daniel |
| 7:05 | Riesgos | Juan Manuel |
| 7:35 | **Demostración de la web** | Ower |
| 8:40 | **Demostración de Android** | Juan Manuel |
| 9:15 | Lo que no funciona | Alejandro |
| 9:45 | **El artículo, en PDF:** página 1, las preguntas | Ower |
| 10:30 | **El artículo, en PDF:** página 4, los resultados | Mauricio |
| 11:10 | Camino a la certificación | Mauricio |
| 11:35 | Cierre | Ower |

## Demostración de la web, 65 segundos

| Paso | Qué se hace | Qué demuestra |
|---|---|---|
| 1 | Tocar **Ya la tomé** y luego **Deshacer** | Protección contra errores |
| 2 | Abrir **Medi** y decir: «Recuérdame tomar amoxicilina 500 cada 8 horas por 7 días». Responder que sí | Adecuación funcional, RF-32; control del riesgo RI-12 |
| 3 | Abrir el tablero de calidad | Modelo ISO/IEC 25010 con metas y resultados |
| 4 | En las preguntas: ejecutar `MediFacil.bat romper S-08`. En unos 20 segundos las pruebas fallan y la puerta rechaza el cambio | Las pruebas detectan un defecto real |

## Demostración de Android, 35 segundos

| Paso | Qué se hace | Qué demuestra |
|---|---|---|
| 1 | Con el modo avión ya activo, abrir la aplicación | Fiabilidad sin internet |
| 2 | Registrar una dosis, si queda tiempo | La misma regla en la web y en Android |
| 3 | En **Más**, buscar una pastilla por su código: `E46` (losartán de 50 mg) | RF-25, con fotos oficiales y una advertencia |

## Si algo falla

| Problema | Qué hacer |
|---|---|
| El micrófono no funciona | Escribir la misma frase: es el mismo camino |
| No hay internet | La aplicación ya abierta sigue; para el tablero, usar las diapositivas |
| El código de la pastilla no aparece | Buscar por color y forma |
| La terminal tarda | Seguir hablando del tablero: son unos 20 segundos |

## Preguntas probables

| Pregunta | Respuesta corta |
|---|---|
| ¿Usa inteligencia artificial? | Sí, pequeña y en el teléfono: estima olvidos y ordena sugerencias. Entender las frases lo hacen reglas propias, porque se pueden comprobar. No hay modelo en la nube |
| ¿Está certificada? | No. Está preparada para la evaluación ISO/IEC 25000 de mantenibilidad; el [camino está escrito](calidad/13-certificacion.md) |
| ¿La probaron con pacientes? | No todavía. El protocolo está listo, y la estimación de olvidos se evaluó con datos simulados |
| ¿Reconoce cualquier pastilla? | No. Con el código impreso acierta mucho más que por apariencia, y son pastillas del mercado de Estados Unidos |
| ¿Cómo saben que las pruebas sirven? | Cambiamos el código en miles de puntos y sembramos fallos graves: medimos cuántos se detectan |
