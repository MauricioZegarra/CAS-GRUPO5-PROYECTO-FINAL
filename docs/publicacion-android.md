# Android y Google Play

## 1. Obtener el instalable

Cada cambio en la rama genera el paquete en GitHub Actions, flujo **Android**: `app-release.apk` para probar y `app-release.aab` para la tienda. También se puede generar en una computadora con Android Studio y JDK 21:

```powershell
npx expo prebuild --platform android
```
```powershell
cd android; ./gradlew assembleRelease
```

En Windows la compilación nativa falla si la ruta del proyecto es larga; en ese caso conviene usar el paquete de GitHub.

Instalarlo en un emulador o teléfono conectado:

```powershell
adb install -r app-release.apk
```

Este paquete está firmado con una clave de prueba. Sirve para instalar, **no para publicar**: la tienda exige una clave propia que solo debe conocer el equipo.

## 2. Permisos

`scripts/check-permissions.mjs` falla si el paquete final pide algo fuera de esta tabla. Así se descubrió que dos complementos de audio quitaban el micrófono (DEF-42).

| Permiso | Para qué | Si se niega |
|---|---|---|
| Notificaciones | Avisar cada dosis | La pantalla Hoy sigue mostrando todo |
| Alarmas exactas | Que el aviso suene a su hora y no minutos después | Se avisa con menos exactitud y la app lo dice |
| Micrófono | Hablarle a Medi | Se le escribe |
| Cámara | Fotografiar una caja o una pastilla | Se usa una foto guardada o se escribe |
| Internet | Etiqueta vigente de una medicina, solo al tocar el botón | Todo lo demás funciona |
| Iniciar con el teléfono | Conservar los avisos después de reiniciar | No se puede negar |

`SYSTEM_ALERT_WINDOW`, que React Native agrega para desarrollo, está bloqueado.

## 3. Requisitos de Google Play

| Requisito | Fuente | Estado |
|---|---|---|
| Apuntar a Android 16 (API 36) o superior | [Política de versión](https://developer.android.com/google/play/requirements/target-sdk) | Se comprueba en cada compilación |
| Formato AAB | Consola de Google Play | Generado |
| Cuenta de desarrollador | Consola de Google Play | **La crea el equipo** |
| Cuenta personal nueva: prueba cerrada con 12 personas durante 14 días seguidos | [Ayuda de Google Play](https://support.google.com/googleplay/android-developer/answer/14151465?hl=es) | **Por hacer** |
| Justificar las alarmas exactas | [Alarmas exactas](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms) | Se usa `SCHEDULE_EXACT_ALARM`, que la persona concede; no `USE_EXACT_ALARM` |
| Política de privacidad pública | [medifacil-teal.vercel.app/privacidad](https://medifacil-teal.vercel.app/privacidad/) | Hecho |
| Formulario de aplicaciones de salud | Consola, contenido de la aplicación | Respuestas abajo |
| Seguridad de los datos | Consola, contenido de la aplicación | Respuestas abajo |

### Respuestas propuestas

| Pregunta | Respuesta | Motivo |
|---|---|---|
| ¿Recopila datos? | No recopila datos de salud. Declarar el audio si se usa el servicio de voz del fabricante, y el nombre de la medicina en la consulta opcional | [Seguridad](calidad/11-seguridad-y-privacidad.md), sección 2 |
| ¿Comparte datos? | Solo cuando la persona los comparte | El mismo documento |
| ¿Se pueden borrar? | Sí, en Más, Mis datos | E2E-22 |
| Categoría de salud | Gestión de medicamentos y tratamientos | Recordatorios y registro |
| ¿Es un dispositivo médico? | No declarado como tal | Consultar antes a DIGEMID |
| Público | Adultos | Política de privacidad |

### Texto de la ficha

**Título:** MediFácil: tus medicinas a tiempo

**Descripción corta:** Dile a Medi qué tomas y él te avisa. Gratis, sin anuncios y sin cuenta.

**Aviso obligatorio en la descripción:** MediFácil no es un dispositivo médico. No diagnostica ni reemplaza el consejo de un profesional de la salud.

## 4. Pasos que solo puede dar el equipo

1. Crear la cuenta de desarrollador y pagar la inscripción.
2. Generar y guardar la clave de firma. Nunca se sube al repositorio.
3. Reunir a las 12 personas de la prueba cerrada.
4. Completar los formularios y enviar a revisión.

En iPhone hacen falta una cuenta de Apple y una Mac o un servicio de compilación. El código es el mismo, pero **no se ha probado en un iPhone**.
