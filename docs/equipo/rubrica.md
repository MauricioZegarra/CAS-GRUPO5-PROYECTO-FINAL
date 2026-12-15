# Evidencia para la rúbrica

Dónde está cada cosa que pide la rúbrica del trabajo final, y cómo prepara cada integrante su parte individual.

## Parte grupal, 8 puntos

| Criterio | Qué pide el nivel más alto | Evidencia | Punto débil |
|---|---|---|---|
| C1. Caso e impacto | Necesidad, usuarios, valor y viabilidad con evidencia | [Caso](../caso-e-impacto.md): OMS, INEI y 3 928 reseñas; [usuario](../usuario-objetivo.md) | Los costos y precios son supuestos; no se entrevistó a compradores |
| C2. Modelo y proceso | Modelo, criterios medibles, proceso, roles y trazabilidad | [Modelo](../calidad/02-modelo-de-calidad.md), [plan](../calidad/01-plan-de-calidad.md), [matriz](../calidad/04-matriz-de-trazabilidad.md), [roles](README.md) | Los paquetes de trabajo del equipo están sin registrar |
| C3. Aseguramiento, pruebas y mejora | Pruebas, automatización, métricas, defectos, aceptación y mejora | [Informe de pruebas](../calidad/06-informe-de-pruebas.md), [defectos](../calidad/07-registro-de-defectos.md), [automatización](../calidad/15-automatizacion.md) | La aceptación es automática: falta la de personas |
| C4. Artículo | Problema, método, evidencias, resultados, discusión y referencias | [Artículo en español](../../entregables/articulo/MediFacil-IEEE-ES.pdf) y [en inglés](../../entregables/articulo/MediFacil-IEEE-EN.pdf) | Un solo producto, evaluado por quien lo desarrolló |
| C5. Aplicación y documentación | Solución funcional y reproducible, código y documentos coherentes | [Aplicación](https://medifacil-teal.vercel.app), [arquitectura](../arquitectura.md), [`MediFacil.bat`](../../MediFacil.bat) | Los avisos se midieron en un emulador |

## Parte individual, 12 puntos

### C6. Contribución personal

Pide un aporte propio, trazable y con resultado. La [asignación](trazabilidad.md) dice quién responde por cada parte, pero **no demuestra un aporte**. Lo demuestra un registro propio. Esta es la versión corta de los [paquetes de trabajo](paquetes-de-trabajo.md), de 30 a 40 minutos, y se sube como explica [registros](registros/README.md).

| Integrante | Qué hace | Qué resultado anota |
|---|---|---|
| Ower (PT-1) | Ejecuta `MediFacil.bat puerta` y `MediFacil.bat romper S-08`. Sigue tres requisitos hasta el código de su prueba | Si las cifras coinciden con el [modelo](../calidad/02-modelo-de-calidad.md), y si cada prueba comprueba de verdad su criterio |
| Mauricio (PT-2) | Lee `src/domain/scheduler.ts`, `src/notifications/scheduler.ts` y `src/storage/sqlite.ts`, y abre una issue por cada hallazgo de la [comparación con la versión 1.1.0](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/compare/59d4b28...main). Protege `main` | Las issues con su gravedad, lo que revisó y descartó, y la configuración de la protección |
| Juan Manuel (PT-3) | Instala el [APK](https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/releases/download/v2.0.0/MediFacil-2.0.0.apk) en su teléfono y programa ocho avisos: dos con la app abierta, dos cerrada, dos después de reiniciar y dos con ahorro de batería | Marca y versión del teléfono; hora programada y hora en que sonó cada aviso |
| Daniel (PT-4) | Enciende TalkBack y, sin mirar la pantalla, intenta marcar una toma, deshacerla y agregar una medicina | Qué tareas logró, en cuánto tiempo y qué lectura fue confusa |
| Alejandro (PT-5) | Lee otra vez 60 reseñas sin ver la primera lectura. Revisa si los criterios de RF-24 a RF-34 son claros y medibles | El acuerdo y el kappa de Cohen; los once requisitos con su respuesta y una propuesta para el peor escrito |

### C7. Dominio y C8. Sustentación

Cada uno debe explicar qué aplicó, por qué y con qué número. Estas son las preguntas más probables. La respuesta se dice con palabras propias.

**Ower: modelo, puerta y aplicación**

| Pregunta | Idea de la respuesta |
|---|---|
| ¿Por qué ISO/IEC 25010 y no solo CMMI? | El daño a la persona viene del producto, y eso evalúa la 25010. CMMI evalúa el proceso de una organización: se usó para ordenar el trabajo |
| ¿Por qué no un puntaje total? | La versión 1.1.0 marcaba 100 y rechazó 5 de 14 fallos graves. Un promedio tapa la parte débil |
| ¿Cómo sé que la nueva puerta funciona? | Se le siembran 24 fallos. En la primera ronda rechazó 22; se corrigieron los dos puntos ciegos y ahora rechaza 24 |
| ¿Qué parte se hizo con inteligencia artificial? | Código, pruebas y textos se hicieron con un asistente, y está declarado. Conviene explicar qué decidió y qué comprobó uno mismo |

**Mauricio: proceso, versiones y cobertura**

| Pregunta | Idea de la respuesta |
|---|---|
| ¿Qué cambió entre la 1.1.0 y la 2.0.0? | La puerta medía una carpeta y promediaba. Ahora mide la peor capa y cada meta es obligatoria |
| ¿Por qué no basta la cobertura? | El asistente tenía 95,5 % de ramas cubiertas y solo notaba 61,8 % de los defectos inyectados |
| ¿Qué nivel de CMMI tienen? | Ninguno: es una autoevaluación. Lo otorga un evaluador autorizado, y faltan estimación y revisión entre pares |
| ¿Qué pasa cuando alguien sube un cambio? | GitHub Actions repite las pruebas en Linux, Windows y macOS, y al final decide la puerta |

**Juan Manuel: Android, avisos y riesgos**

| Pregunta | Idea de la respuesta |
|---|---|
| ¿Cuál es el mayor riesgo? | Que un aviso no llegue, RI-01. Bajó de 80 a 30, que es justo el máximo aceptado |
| ¿Cómo se calcula ese número? | Severidad por ocurrencia por detección, de 1 a 5 cada una. Son valores de juicio, no estadísticas |
| ¿Los avisos llegan a tiempo? | En un emulador, 20 de 20, con un retraso máximo de 0,42 segundos. En un teléfono real, lo que diga el registro PT-3 |
| ¿Por qué el teléfono cambia el resultado? | Cada fabricante cierra aplicaciones a su manera para ahorrar batería |

**Daniel: técnicas, defectos y accesibilidad**

| Pregunta | Idea de la respuesta |
|---|---|
| Un ejemplo de valores límite | A los 60 minutos exactos la dosis está pendiente; un milisegundo después, perdida. Es la prueba TC-108 |
| ¿Cuál es la causa más común de los defectos? | Código, 20 de 57. Le siguen los requisitos, con 12: no todo error es de programación |
| ¿Qué técnica encontró más? | Empate: 19 por revisión y 19 por pruebas automáticas. Ninguna bastó sola |
| ¿Es accesible? | No hay hallazgos automáticos de WCAG 2.2 AA. Eso cubre solo una parte: falta probar con personas |

**Alejandro: requisitos, reseñas y límites**

| Pregunta | Idea de la respuesta |
|---|---|
| ¿De dónde salen los requisitos? | De fuentes oficiales y de 3 928 reseñas. De las 1 057 con 1 a 3 estrellas, 25,9 % se queja de publicidad o cobros |
| ¿Cómo se sabe que un requisito está aceptado? | Cada uno tiene criterios que una prueba decide. Si un requisito no tiene prueba, la puerta falla |
| ¿Cuántos son obligatorios? | 21 de 43. Otros 16 deberían estar y 6 podrían, según MoSCoW |
| ¿Qué no funciona bien? | Reconocer una pastilla solo por su apariencia: acierta 6,6 % a la primera. Con el código impreso, 56 % |

## Antes de exponer

- [ ] Cada integrante subió su registro con su propia cuenta.
- [ ] Cada uno leyó su parte del [guion](../../entregables/guion/) en voz alta dos veces, con reloj.
- [ ] Cada uno abrió, al menos una vez, la evidencia que va a defender.
