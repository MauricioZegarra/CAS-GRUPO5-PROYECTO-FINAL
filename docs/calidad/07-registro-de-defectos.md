# Registro de defectos

Generado por `npm run quality:docs` con los resultados del 15 de diciembre de 2026, 12:21 p. m. (versión 2.0.0, Node v22.14.0). No editar a mano. Campos según IEEE 1044. La fuente es [defectos.json](../../quality/defectos.json).

**57 defectos registrados, 0 abiertos.** Densidad: 6.1 por cada mil líneas de código.

| ID | Severidad | Característica | Cómo se encontró | Causa | Hallazgo | Corrección | Prueba que lo vigila | Versión |
|---|---|---|---|---|---|---|---|---|
| DEF-01 | Alta | Adecuación funcional | Revisión de código | Requisito | La adherencia contaba solo las dosis registradas; una dosis nunca registrada no bajaba el porcentaje (la definición de la OMS usa las dosis que correspondían). | Nueva función adherenceAt: tomadas / (tomadas + omitidas + perdidas). | TC-67 a TC-70, E2E-05 | 1.0.0 |
| DEF-02 | Media | Capacidad de interacción | Inspección de usabilidad | Diseño | Eliminar borraba una medicina y su historial con un toque. | Confirmación en dos pasos en Historial. | E2E-13 | 1.0.0 |
| DEF-03 | Media | Capacidad de interacción | Inspección de usabilidad | Diseño | Una dosis registrada por error no se podía corregir. | Aviso DESHACER durante 10 s después de cada registro (RF-07). | TC-63 a TC-66, E2E-03 | 1.0.0 |
| DEF-04 | Baja | Reliability | Análisis de valores límite | Código | La cantidad por dosis no tenía límite superior. | Límite de 1000 por dosis. | TC-53 a TC-54 | 1.0.0 |
| DEF-05 | Baja | Seguridad | Análisis de valores límite | Código | El nombre y la unidad no tenían longitud máxima. | Nombre 60 y unidad 20 caracteres, en el modelo y en el formulario. | TC-51 a TC-52, TC-55 a TC-56 | 1.0.0 |
| DEF-06 | Baja | Mantenibilidad | Métricas estáticas (puerta de calidad) | Código | TodayScreen llegó a complejidad ciclomática 11 (límite 10). | División en Welcome, UndoBanner, NextDoseCard y TodayList; máximo actual: 9. | MA-4 | 1.0.0 |
| DEF-07 | Alta | Seguridad | Auditoría de dependencias (npm audit) | Dependencias | 8 vulnerabilidades conocidas en dependencias de compilación (1 crítica, 1 alta, 5 moderadas, 1 baja). | Actualizaciones compatibles y versión fijada de minimatch en @expo/fingerprint. | SE-2 | 1.0.0 |
| DEF-08 | Media | Capacidad de interacción | Inspección de usabilidad | Diseño | DESHACER tenía contraste 2,6:1 sobre el fondo azul, menos que el 4,5:1 de WCAG 2.2 AA. | Color propio para acciones sobre fondos oscuros y prueba de contraste de cada texto en ambos modos. | TC-98 a TC-99 | 1.1.0 |
| DEF-09 | Media | Mantenibilidad | Pruebas de mutación | Pruebas | Con 100 % de cobertura, las 99 pruebas no detectaban 13 de 140 defectos inyectados (límites del período del reporte, límite de recordatorios, orden por hora, fin de la gracia). | 10 pruebas nuevas (TC-100 a TC-109). El defecto restante (clave de orden 101 por 102) no cambia el comportamiento. | TC-101 a TC-109, MA-2 | 1.1.0 |
| DEF-10 | Crítica | Adecuación funcional | Uso exploratorio de la v1.1.0 | Requisito | Registrar una medicina de las 08:00 a las 22:34 creaba al instante una dosis perdida y 0 % de adherencia: el reporte al médico nacía con un dato falso. | El calendario empieza en la próxima dosis; sin dosis vencidas no hay porcentaje. | TC-28, TC-69, TC-115, TC-122 a TC-124, E2E-06 | 2.0.0 |
| DEF-11 | Alta | Protección | Uso exploratorio de la v1.1.0 | Requisito | Toques seguidos en Tomar registraban por adelantado las dosis de los días siguientes: la app afirmaba tomas que no existían. | Una dosis de más tarde pide confirmación. | TC-126, TC-173, E2E-07 | 2.0.0 |
| DEF-12 | Alta | Adecuación funcional | Uso exploratorio de la v1.1.0 | Requisito | Una dosis tomada a tiempo pero anotada después de una hora quedaba perdida para siempre. | Se puede corregir durante 48 horas y el reporte distingue los registros tardíos. | TC-114, TC-126, TC-174, E2E-05 | 2.0.0 |
| DEF-13 | Alta | Adecuación funcional | Revisión de código | Diseño | Las medicinas de muestra se mezclaban con las propias en la adherencia y en el reporte. | La muestra se retira con la primera medicina propia y su reporte lo declara. | TC-113, TC-176, E2E-16 | 2.0.0 |
| DEF-14 | Crítica | Fiabilidad | Análisis de riesgos | Requisito | Los avisos llegaban hasta la dosis 40 y después terminaban en silencio. En iPhone el sistema descarta lo que pase de 64. | El último aviso del plan pide abrir la app, y el plan se renueva cada vez que se usa. | TC-118 a TC-120, TC-183 | 2.0.0 |
| DEF-15 | Alta | Fiabilidad | Revisión de código | Código | Dos cambios rápidos cruzaban sus llamadas al teléfono y dejaban avisos duplicados o de dosis ya tomadas. | Un solo reemplazo a la vez; gana el último plan. | TC-158 a TC-160, E2E-08 | 2.0.0 |
| DEF-16 | Crítica | Fiabilidad | Revisión de código | Diseño | Si el almacenamiento fallaba, la pantalla mostraba la dosis como registrada y al reabrir no estaba. | Primero se guarda y después se muestra; el fallo se avisa. | TC-151, TC-154, TC-177, E2E-47 | 2.0.0 |
| DEF-17 | Alta | Fiabilidad | Revisión de código | Dependencias | En Android los avisos no eran exactos: el ahorro de batería podía retrasarlos. | Permiso de alarma exacta y entrega como despertador; si falta el permiso, la app lo dice. | TC-163, TC-165 | 2.0.0 |
| DEF-18 | Alta | Mantenibilidad | Inyección de defectos en la puerta v1.1.0 | Pruebas | La puerta de calidad daba 100/100 con la app rota: quitar el envío de los avisos al teléfono o el guardado en SQLite no hacía fallar ninguna prueba. | Pruebas de contrato del almacenamiento y de los adaptadores de avisos; mutación en todas las capas; la puerta se comprueba con defectos sembrados. | TC-139 a TC-168, MA-2, MA-5 | 2.0.0 |
| DEF-19 | Alta | Adecuación funcional | Experimento con recetas (RQ4) | Código | En un jarabe de 250 mg/5 ml, la concentración se leía como la dosis: 5 ml en vez de 7,5 ml. | La cantidad que sigue a una concentración no es una dosis. | TC-210 | 2.0.0 |
| DEF-20 | Media | Seguridad | Prueba de propiedades | Código | Un nombre con salto de línea podía añadir contenido al archivo de calendario. | Escape según RFC 5545 y líneas de 75 bytes como máximo. | TC-236 | 2.0.0 |
| DEF-21 | Media | Mantenibilidad | Revisión de las pruebas | Pruebas | Las pruebas E2E reutilizaban un servidor ya abierto y podían aprobar una compilación anterior. | El servidor se inicia siempre con la compilación del momento. | MA-5 | 2.0.0 |
| DEF-22 | Alta | Eficiencia de desempeño | Prueba de volumen (E2E-53) | Código | Con un año de historial y ocho medicinas, la app tardaba 2,4 s en abrir y 2,1 s en registrar. | Los días se comparan como números: 0,5 s y 0,2 s. | E2E-53 | 2.0.0 |
| DEF-23 | Media | Capacidad de interacción | Auditoría automática (axe) | Código | El nombre que lee el lector de pantalla no coincidía con el texto visible de cada dosis. | El nombre sale del mismo texto que se ve. | E2E-54 | 2.0.0 |
| DEF-24 | Media | Capacidad de interacción | Prueba de tamaño de controles (E2E-43) | Diseño | Los días del calendario medían 43 px de ancho en un teléfono común. | Menos espacio entre celdas: 44 px o más. | E2E-43 | 2.0.0 |
| DEF-25 | Media | Capacidad de interacción | Inspección visual con texto grande | Diseño | Con texto grande la hora de la dosis se partía en dos líneas. | Medidas propias para texto grande. | E2E-42, E2E-45 | 2.0.0 |
| DEF-26 | Media | Capacidad de interacción | Recorrido cognitivo | Diseño | Explorar primero, en la introducción, llevaba a una pantalla vacía. | Ese botón carga la muestra. | E2E-25, E2E-54 | 2.0.0 |
| DEF-27 | Alta | Fiabilidad | Primer despliegue | Configuración | El archivo que excluye carpetas de la subida también excluía src/data: la compilación publicada fallaba. | Rutas ancladas a la raíz y comprobación de humo sobre la dirección publicada. | E2E-01, E2E-23, E2E-46, E2E-49 | 2.0.0 |
| DEF-28 | Media | Compatibilidad | Revisión de código | Configuración | Con la app ya instalada, cualquier dirección del sitio abría la app: el tablero de calidad era inalcanzable. | El funcionamiento sin internet deja pasar la carpeta del tablero, que tampoco se guarda en el teléfono. | E2E-57 | 2.0.0 |
| DEF-29 | Media | Adecuación funcional | Validación de datos | Datos | El tamaño de 1 589 pastillas era el peso del archivo de la foto y no los milímetros: el contrato de datos no tenía rangos. | Se lee el campo correcto y el contrato exige de 3 a 30 mm, nombres limpios y códigos únicos. | TC-320 | 2.0.0 |
| DEF-30 | Alta | Protección | Pruebas unitarias | Código | «Ciento veinte» dicho en inglés se leía 100 y 20: una presión podía guardarse con otro valor. | Los números dichos con palabras se suman por completo antes de interpretarlos. | TC-301, TC-304 | 2.0.0 |
| DEF-31 | Alta | Protección | Revisión de código | Requisito | «Mi vecina ya tomó su losartán» se registraba como una dosis de la persona. | Las frases sobre otra persona o negadas nunca proponen un cambio. | TC-305, E2E-67 | 2.0.0 |
| DEF-32 | Alta | Protección | Pruebas unitarias | Código | Con dos medicinas iguales de distinta concentración, se ignoraba la concentración dicha. | La concentración decide; si no se dijo, se pregunta. | TC-312 | 2.0.0 |
| DEF-33 | Alta | Fiabilidad | Uso exploratorio de la v2.0 | Dependencias | Abrir Medi cerraba la página en navegadores cuyo motor de voz falla al preguntarle si está disponible. | El motor solo se consulta al tocar el micrófono, y su fallo se trata como «sin voz». | E2E-64 | 2.0.0 |
| DEF-34 | Alta | Protección | Experimento con fotos de pastillas (RQ6) | Requisito | El buscador afirmaba «no se parece a ninguna de las tuyas» cuando muchas veces sí era una de ellas (experimento con 1 601 fotos). | Muestra todas las fotos propias ordenadas por parecido y nunca lo niega. | E2E-82 | 2.0.0 |
| DEF-35 | Baja | Capacidad de interacción | Uso exploratorio de la v2.0 | Código | Las frases de ejemplo de Medi se salían de su tarjeta en pantallas angostas. | El ancho máximo es el de la tarjeta. | E2E-45 | 2.0.0 |
| DEF-36 | Baja | Capacidad de interacción | Uso exploratorio de la v2.0 | Código | Las horas aparecían como «a. m..» y partidas en dos líneas. | Una sola función da formato a cantidades y horas. | TC-329 | 2.0.0 |
| DEF-37 | Media | Compatibilidad | Revisión de código | Dependencias | El diario usaba una función del lenguaje que los teléfonos con motor antiguo no tienen. | Se reemplazó por código compatible. | TC-291 | 2.0.0 |
| DEF-38 | Alta | Protección | Pruebas E2E | Requisito | Medi pedía confirmar una medicina sin leer hasta cuándo se toma: un «siete» oído como «diez» pasaba inadvertido. | La pregunta incluye la fecha de fin. | TC-328, E2E-58 | 2.0.0 |
| DEF-39 | Baja | Adecuación funcional | Pruebas E2E | Código | En inglés, Medi guardaba el nombre en español (Amoxicilina). | Se conserva el nombre que usó la persona. | TC-328, E2E-58 | 2.0.0 |
| DEF-40 | Media | Capacidad de interacción | Pruebas E2E | Código | El nombre accesible de las filas no coincidía con lo visible: quien maneja el teléfono por voz no podía abrirlas (WCAG 2.5.3). | El nombre accesible es el texto visible. | E2E-40 a E2E-42, E2E-54 | 2.0.0 |
| DEF-41 | Baja | Capacidad de interacción | Pruebas E2E | Código | Con letra grande en 320 px, un botón largo se salía de la pantalla. | Todo botón tiene como máximo el ancho disponible y su texto pasa a otra línea. | E2E-45 | 2.0.0 |
| DEF-42 | Alta | Adecuación funcional | Revisión del paquete de Android | Configuración | Dos complementos de audio quitaban el permiso de micrófono del paquete final: Medi no habría podido escuchar en un teléfono | Permiso declarado en la configuración y comprobación automática de los permisos del paquete (flujo Android) | E2E-59 | 2.0.0 |
| DEF-43 | Media | Adecuación funcional | Cobertura de ramas | Requisito | Medi no entendía la presión dicha de corrido, «mi presión es 12 8» | Acepta las decenas separadas por un espacio | TC-332 | 2.0.0 |
| DEF-44 | Alta | Protección | Cobertura de ramas | Requisito | «Cita a las 3 mañana» se entendía como las 3 de la madrugada | «Mañana» solo es parte del día después de «de la», «en la» o «por la» | TC-333 a TC-334 | 2.0.0 |
| DEF-45 | Alta | Mantenibilidad | Siembra de errores | Pruebas | La puerta dejó pasar 2 de 24 fallos sembrados: los dos hacían lenta la app menos de los 2 s de la meta y no producían el daño que describían | Los dos fallos se reformularon para producir el daño descrito y la puerta los rechaza | E2E-52 a E2E-53 | 2.0.0 |
| DEF-46 | Alta | Adecuación funcional | Cobertura de ramas | Código | Al preguntar por la última presión, Medi respondía con el peso si se había anotado después | La pregunta indica qué medida busca y solo se responde con esa | TC-330 | 2.0.0 |
| DEF-47 | Alta | Fiabilidad | Sesión en Android 16 | Requisito | Sin el permiso de alarma exacta Android puede atrasar un aviso una hora. La app decía «unos minutos» y solo en Ajustes | Hoy lo dice con su medida real y lleva al permiso | TC-336 | 2.0.0 |
| DEF-48 | Media | Capacidad de interacción | Sesión en Android 16 | Datos | El ejemplo del buscador de pastillas, L484, no existía en la lista: quien lo copiaba no encontraba nada | El ejemplo es un código real y una prueba lo busca | TC-322 | 2.0.0 |
| DEF-49 | Media | Capacidad de interacción | Sesión en Android 16 | Configuración | El aviso mostraba una mancha blanca en lugar del ícono | Ícono propio, blanco y transparente, para la barra de Android | TC-337 | 2.0.0 |
| DEF-50 | Media | Capacidad de interacción | Sesión en Android 16 | Código | El dibujo de la introducción y la planta se movían sin parar, contra WCAG 2.2.2 | Un solo movimiento de menos de 5 segundos | E2E-85 | 2.0.0 |
| DEF-51 | Baja | Capacidad de interacción | Sesión en Android 16 | Código | Textos raros: «Cada 1 horas», «en 0 min» y «7:00 a. m..» | «Cada hora», «ahora» y un solo punto | TC-329, TC-338 | 2.0.0 |
| DEF-52 | Media | Capacidad de interacción | Revisión de capturas | Código | En español, con letra grande o un teléfono angosto, «8:00 p. m.» se partía en dos líneas. La prueba solo miraba el inglés | La hora no se parte y su tamaño se ajusta; la prueba la mide en español en cuatro anchos | E2E-45 | 2.0.0 |
| DEF-53 | Alta | Mantenibilidad | Inyección de fallos | Pruebas | Con cobertura de más del 90 % en cada capa, las pruebas notaban solo el 61,8 % de los defectos del asistente, el 62,0 % de la imagen, el 68,5 % de los archivos, el 73,7 % del almacenamiento y el 77,2 % del catálogo | 38 pruebas de límites, escritas a partir de cada defecto no detectado; valores de referencia calculados con otro programa | TC-339 a TC-376 | 2.0.0 |
| DEF-54 | Media | Flexibilidad | GitHub Actions, Windows limpio | Configuración | MediFacil.bat, copiado solo en otra PC, no podía descomprimir el proyecto: las rutas pasaban del límite de PowerShell 5.1 | Descarga y descompresión con curl y tar, que vienen con Windows; un flujo repite la prueba en una máquina sin Node.js ni Git | TC-377 | 2.0.0 |
| DEF-55 | Media | Flexibilidad | GitHub Actions, Windows limpio | Configuración | El menú abierto desde PowerShell 7 no podía comprobar la huella de Node.js: PowerShell 5.1 recibía la ruta de módulos de la otra versión | El lanzador borra esa variable antes de abrir el menú | TC-377 | 2.0.0 |
| DEF-56 | Alta | Adecuación funcional | Grabación del video con la aplicación real | Requisito | «Amoxicilina 500 cada 8 horas», dicho sin «mg», se proponía como «Amoxicilina»: la concentración desaparecía sin aviso | El número se conserva como se dijo, sin inventar la unidad, y la persona lo confirma antes de guardar | TC-378 | 2.0.0 |
| DEF-57 | Media | Capacidad de interacción | Puerta de calidad, prueba de punta a punta | Código | El tablero lleno de datos tenía tablas que solo se podían desplazar con el ratón; con el tablero vacío no se notaba | Las tablas con desplazamiento reciben el foco del teclado y tienen nombre | E2E-57 | 2.0.0 |

## Análisis

| Severidad | Defectos |
|---|---|
| Crítica | 3 |
| Alta | 24 |
| Media | 22 |
| Baja | 8 |

| Causa | Defectos |
|---|---|
| Código | 20 |
| Requisito | 12 |
| Diseño | 8 |
| Configuración | 6 |
| Pruebas | 5 |
| Dependencias | 4 |
| Datos | 2 |

- Los defectos críticos no venían de código mal escrito. Venían de reglas que nadie había definido, como qué pasa al registrar una medicina por la noche, o de suponer que guardar siempre funciona.
- Todos ellos pasaban la puerta de calidad de la versión 1.1.0, que marcaba 100 de 100. Por eso la puerta actual también se prueba a sí misma (DEF-18).
- Cada defecto cerrado tiene una prueba que falla si vuelve. La puerta comprueba que esa prueba existe y pasa.

## Cómo se gestiona

1. Se registra con su origen, causa, severidad y característica afectada.
2. Se escribe la prueba que falla por ese defecto, y después se corrige.
3. Se cierra cuando la prueba pasa en la puerta completa.

| Severidad | Significado | Plazo |
|---|---|---|
| Crítica | Dato de salud falso, pérdida de datos o aviso que no llega | Detiene la publicación |
| Alta | Una función principal falla, o hay un riesgo de seguridad | Antes de publicar |
| Media | Función secundaria o dificultad de uso | En la versión siguiente |
| Baja | Detalle sin efecto en la tarea | Cuando se toque ese código |
