# Plan de pruebas

MediFácil 2.0.0. Estructura según ISO/IEC/IEEE 29119-3. Resultados en [06](06-informe-de-pruebas.md).

## 1. Alcance y estrategia

El esfuerzo se reparte según el riesgo ([08](08-riesgos.md)): primero lo que puede hacer que alguien omita o repita una dosis.

| Nivel | Qué prueba | Herramienta | Dónde |
|---|---|---|---|
| Unitario | Reglas, estimación, lectura, archivos | `node:test` | `test/` |
| Propiedades | Miles de casos generados: ningún texto rompe la lectura, ninguna dosis se pierde | `fast-check` | `test/` |
| Contrato | Almacenamiento y avisos, con la misma batería para cada adaptador; FHIR contra el esquema oficial de HL7 | `node:test`, `ajv` | `test/` |
| Punta a punta | La compilación de producción en un navegador real | Playwright | `e2e/` |
| Accesibilidad | WCAG 2.2 AA en día, noche, texto grande y escritorio | axe-core | `e2e/quality.spec.ts` |
| Rendimiento y volumen | Tiempos con uso normal y con 8 760 dosis | Playwright | E2E-52, E2E-53, E2E-56 |
| Seguridad | Cabeceras, envío de datos, contenido malicioso | Playwright, `npm audit` | E2E-49 a E2E-51 |
| Fuerza de las pruebas | Defectos inyectados uno a uno | `scripts/mutation.mjs` | `src/` |
| Fuerza de la puerta | Fallos graves sembrados en una copia | `scripts/gate-sensitivity.mjs` | copia |
| Humo | La dirección publicada | Playwright con `E2E_URL` | cuatro pruebas |
| En teléfono | Entrega real de avisos | Manual, sección 7 | pendiente |
| Con personas | Facilidad de uso | Manual, sección 8 | pendiente |
| Clínico | Avisos entre medicinas | Anotación, sección 9 | pendiente |

## 2. Técnicas de diseño

| Técnica (29119-4) | Dónde | Ejemplo |
|---|---|---|
| Partición de equivalencia | Formulario, recetas | Hora válida, mal escrita y fuera de rango |
| Valores límite | Gracia, posponer, nombres, reporte | 60 minutos exactos es pendiente; 1 ms más es perdida (TC-108) |
| Transición de estados | Dosis | pendiente, tomada, deshecha, pendiente |
| Tabla de decisión | Permisos del teléfono | permiso × alarma exacta × preguntar (TC-163) |
| Propiedades | Calendario, recetas, copia | guardar y recuperar devuelve lo mismo |
| Inyección de fallos | Almacenamiento lleno, sin red, aviso rechazado | E2E-46 a E2E-48 |
| Escenarios | Tareas completas | De la introducción a la primera medicina en 7 toques o menos (E2E-01), o en 3 hablándole a Medi (E2E-58) |

## 3. Entorno

- Node 22.13 o superior; dependencias fijadas en `package-lock.json`.
- Chromium con perfil Pixel 7; reloj fijo: lunes 16 de noviembre de 2026, 07:30, Lima.
- Un servidor nuevo en cada corrida, con las mismas cabeceras de seguridad que el despliegue.
- Sin reintentos: una prueba que falla una vez de cada tres se considera fallida.

Además de su propia comprobación, cada prueba de punta a punta falla si hay un error en la consola, un archivo que no existe o una petición a otro servidor.

## 4. Criterios

| Entrada | Salida | Suspensión |
|---|---|---|
| El requisito tiene criterio de aceptación | Todas las metas de [02](02-modelo-de-calidad.md) | No compila |
| Tipos y análisis estático sin hallazgos | Todos los requisitos aceptados | Un defecto crítico abierto |

## 5. Cómo repetirlas

En Windows basta con `MediFacil.bat`, que instala lo que falte y muestra un menú ([15](15-automatizacion.md)). Con comandos:

```powershell
npm ci
```
```powershell
npx playwright install chromium
```
```powershell
npm run quality
```

Para la sensibilidad de la puerta se usa una copia, porque siembra fallos en el código:

```powershell
git clone . ../medifacil-copia
```
```powershell
npm ci --prefix ../medifacil-copia
```
```powershell
npm run quality:sensitivity -- --dir=../medifacil-copia --out=quality/resultados/sensibilidad.json
```

## 6. Límites conocidos de estas pruebas

- La entrega de avisos se prueba hasta la llamada al sistema; desde ahí depende del teléfono.
- Las pruebas de punta a punta usan la versión web. La de teléfono comparte reglas y pantallas, pero no el almacenamiento ni los avisos, que se prueban por contrato.
- axe detecta solo una parte de los problemas de accesibilidad; la lista manual está en [10](10-accesibilidad.md).
- Los tiempos son de una computadora. En un teléfono económico serán mayores.
- Los 24 fallos sembrados los eligió quien conoce el código. Muestran que la puerta rechaza esos 24, no cualquiera. En la primera ronda pasaron 2 (DEF-45).
- Las metas de tiempo son umbrales: una versión hasta 8 veces más lenta que la actual sigue dentro de los 2 segundos y se acepta. Los tiempos de cada corrida quedan en el informe para ver la tendencia.

## 7. Protocolo en teléfonos reales

**Pregunta:** ¿qué proporción de avisos suena a menos de un minuto de su hora?

**Equipos:** tres Android de marcas distintas (por ejemplo Samsung, Xiaomi, Motorola), con Android 13 o superior, y un iPhone si se consigue. Se usa una compilación instalada, no Expo Go, porque Expo Go no declara el permiso de alarma exacta.

**Pasos, por teléfono:**

1. Instalar, aceptar los avisos y las alarmas, y anotar marca, modelo, versión y estado del ahorro de batería.
2. Registrar cuatro medicinas con cinco avisos cada una, repartidos en 24 horas: 20 avisos.
3. Condiciones: 5 con la app abierta, 5 cerrada y pantalla apagada, 5 después de reiniciar, 5 con ahorro de batería.
4. Anotar la hora programada y la hora en que sonó.

| Teléfono | Condición | Programado | Sonó | Diferencia (s) | Observación |
|---|---|---|---|---|---|
| | | | | | |

**Meta propuesta:** 95 % o más a menos de 60 segundos. Con 60 avisos y 57 a tiempo, el intervalo de Wilson al 95 % va de 86 % a 98 %: la muestra alcanza para detectar un problema grave, no para afirmar una fiabilidad alta.

## 8. Prueba de uso con personas

**Participantes:** de 5 a 8 personas de 60 años o más que tomen al menos dos medicinas al día. Participación voluntaria, con consentimiento escrito, sin grabar datos de salud: se usan medicinas inventadas.

| Tarea | Éxito | Meta propuesta |
|---|---|---|
| Registrar una medicina leyendo una caja | La medicina correcta aparece en Hoy | 80 % sin ayuda |
| Registrar la toma de ahora | Queda como tomada | 100 % |
| Corregir una toma registrada por error | Vuelve a pendiente | 80 % |
| Agrandar el texto | Cambia el tamaño | 80 % |
| Decir qué hará ante un aviso entre medicinas | Responde que consultará; no que suspenderá | 100 % |

Al final, el cuestionario SUS en español. Con este tamaño de muestra los resultados sirven para encontrar problemas, no para estimar porcentajes de la población.

## 9. Anotación clínica

Un químico farmacéutico, mejor dos por separado, revisa una muestra aleatoria de los avisos entre medicinas en `research/out/ficha-farmaceutica.csv` y marca si la frase citada describe una interacción real entre los dos productos y su gravedad. Con dos anotadores se informa el acuerdo (kappa de Cohen). Hasta entonces la app muestra la frase de la etiqueta con su fuente y no le asigna gravedad.
