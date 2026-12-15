# Revisión interna, con los criterios de una revista Q1

**No es la revisión de una revista.** Es un ejercicio del propio equipo, asistido por IA: leer el trabajo como lo haría un revisor exigente, escribir la objeción más fuerte y responderla con un cambio, o reconocer que sigue abierta. Ninguna revista ni revisor externo ha evaluado este proyecto.

## Revisor A. Métodos de ingeniería de software

| N.º | Objeción | Gravedad | Respuesta | Estado |
|---|---|---|---|---|
| A1 | Una puerta que aprueba 100 de 100 no prueba nada si nadie la puso a prueba | Mayor | Se siembran fallos graves en una copia y se mide cuántos rechaza. La primera ronda con la versión final dejó pasar 2 de 24 (DEF-45) | Resuelta |
| A2 | La cobertura se informaba como promedio y solo de las reglas | Mayor | Se mide la peor capa, con todas las carpetas. Al medir al asistente aparecieron errores reales: DEF-43, DEF-44 y DEF-46 | Resuelta |
| A3 | El autor elige los fallos que su propia puerta debe encontrar | Mayor | Se complementa con mutación automática, que no elige nadie. Falta que otra persona proponga fallos | En parte: PT-1 |
| A4 | Las pruebas de punta a punta podrían pasar por azar | Menor | Tres corridas completas sin reintentos | Resuelta |
| A5 | El motor de mutación es propio y puede favorecer al proyecto | Menor | Los operadores están publicados y cada defecto no detectado se lista. Falta contrastar con una herramienta conocida | Abierta |
| A6 | Un solo caso no permite generalizar | Mayor | Se presenta como estudio de un caso. No se afirma nada sobre otros proyectos | Reconocida |

## Revisor B. Estadística y aprendizaje automático

| N.º | Objeción | Gravedad | Respuesta | Estado |
|---|---|---|---|---|
| B1 | Los intervalos tratan dos fotos de la misma pastilla como independientes | Mayor | Se remuestrean pastillas completas. El intervalo de «solo apariencia» pasó a ser de 4,3 a 9,3 % | Resuelta |
| B2 | El conjunto de voz se usó para corregir el analizador | Mayor | Se informa por separado un conjunto a ciegas en su primera vez: 87,5 %, no 98,6 % | Resuelta |
| B3 | Las frases las escribió el mismo equipo y no hay audio de personas mayores | Mayor | Se simulan palabras mal oídas, pero eso no reemplaza grabaciones reales | Abierta: PT-3 |
| B4 | La estimación de olvidos se entrenó y evaluó con datos simulados | Mayor | Cada tabla lo dice. Se usan otros pacientes, otros escenarios y una comparación con métodos simples | Reconocida |
| B5 | La mejora sobre la tasa de cada persona es pequeña | Menor | Cierto: 0,043 de área bajo la curva. Se informa la ganancia y no solo el valor final | Resuelta |
| B6 | El reconocimiento por apariencia es pobre | Mayor | Se publica: 6,6 % en primer lugar. La aplicación pide el código y nunca afirma que la pastilla es la suya | Resuelta en el diseño |

## Revisor C. Salud digital y seguridad del paciente

| N.º | Objeción | Gravedad | Respuesta | Estado |
|---|---|---|---|---|
| C1 | No hay usuarios: no se puede hablar de utilidad | Mayor | No se afirma que mejore la adherencia. El protocolo está listo | Abierta: PT-4 |
| C2 | Una mención en la etiqueta no es una interacción clínica | Mayor | Se muestra la frase con su fuente, sin gravedad, y falta la revisión de un farmacéutico | Abierta |
| C3 | Un asistente por voz puede guardar algo equivocado | Mayor | Nunca guarda sin un «sí», repite nombre, dosis, hora y fecha de fin, y ante la duda pregunta | Resuelta; riesgo residual en RI-12 |
| C4 | Las pastillas son del mercado de Estados Unidos | Mayor | Se dice en la pantalla y en los datos. La persona puede guardar la foto de la suya | Reconocida |
| C5 | No se probó la hora real del aviso en teléfonos | Mayor | Se prueba en un emulador; en teléfonos depende de cada fabricante | Abierta: PT-3 |
| C6 | ¿Es un dispositivo médico? | Mayor | No se declara como tal. La consulta a DIGEMID está en la hoja de ruta | Abierta |

## Revisor D. Reproducibilidad y redacción

| N.º | Objeción | Gravedad | Respuesta | Estado |
|---|---|---|---|---|
| D1 | Las cifras de los documentos pueden no coincidir con el código | Mayor | Se generan de la última medición y una comprobación falla si no coinciden | Resuelta |
| D2 | No hay un conjunto archivado con identificador | Menor | El repositorio es público. Para enviar a una revista hay que archivarlo en Zenodo y citar su DOI | Abierta |
| D3 | No se declara el uso de IA | Mayor | Declarado en el artículo. La revista decide cómo informarlo | Resuelta |
| D4 | El aporte no está claro frente a otros recordatorios | Mayor | El aporte es de ingeniería: cómo detectar que una puerta de calidad aprueba un producto roto. La aplicación es el caso | Resuelta |

## Qué decidiría un editor hoy

**Revisión mayor.** Lo que más pesa en contra no es técnico: faltan personas (C1), teléfonos (C5) y un farmacéutico (C2). Son los paquetes de trabajo del [equipo](equipo/README.md). Sin ellos el artículo es defendible en un congreso o una revista de ingeniería de software como estudio de caso, y no en una revista clínica.

Nadie puede asegurar que una revista lo acepte ni que gane un concurso.
