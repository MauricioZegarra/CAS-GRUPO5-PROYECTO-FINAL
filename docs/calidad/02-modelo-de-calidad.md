# Modelo de calidad del producto

Generado por `npm run quality:docs` con los resultados del 15 de diciembre de 2026, 12:21 p. m. (versión 2.0.0, Node v22.14.0). No editar a mano.

**Metas alcanzadas: 28 de 28.** Requisitos aceptados: 43 de 43. Puerta de calidad: aprobada.

El modelo usa las nueve características de ISO/IEC 25010:2023 y sigue los pasos de evaluación de ISO/IEC 25040: definir metas, medir y decidir.
No hay un puntaje único. Un promedio ponderado permite que una característica excelente tape a otra insuficiente; aquí basta una meta incumplida para rechazar la versión.

## Medidas

### Adecuación funcional

| ID | Subcaracterística | Medida | Cómo se calcula | Meta | Valor | Cumple | Fuente |
|---|---|---|---|---|---|---|---|
| FS-1 | Completitud | Requisitos aceptados | requisitos con todas sus pruebas aprobadas / requisitos | ≥ 100 % | 100 % | Sí | 43 requisitos |
| FS-2 | Corrección | Pruebas aprobadas | aprobadas / ejecutadas, sin reintentos | ≥ 100 % | 100 % | Sí | 617 ejecuciones |
| FS-3 | Corrección | Exactitud del calendario | dosis en su hora exacta / dosis generadas, con 24 frecuencias × 4 duraciones | ≥ 100 % | 100 % | Sí | 36547 dosis |
| FS-4 | Corrección | Frases que Medi convierte en el cambio exacto | frases exactas / frases del conjunto de prueba, en español e inglés | ≥ 95 % | 98.6 % | Sí | 74 frases, research/out/voice.json |

### Fiabilidad

| ID | Subcaracterística | Medida | Cómo se calcula | Meta | Valor | Cumple | Fuente |
|---|---|---|---|---|---|---|---|
| RE-1 | Madurez | Repetibilidad de las pruebas E2E | corridas completas aprobadas / corridas | ≥ 100 % | 100 % | Sí | 3 corridas de 80 |
| RE-2 | Tolerancia a fallos | Fallos provocados que la app soporta | escenarios aprobados / escenarios (sin red, almacenamiento lleno, datos dañados, avisos rechazados) | ≥ 100 % | 100 % | Sí | 12 escenarios |
| RE-3 | Recuperabilidad | Datos conservados | escenarios aprobados / escenarios (cerrar, actualizar desde v1.0 y v1.1, copia) | ≥ 100 % | 100 % | Sí | 6 escenarios |

### Capacidad de interacción

| ID | Subcaracterística | Medida | Cómo se calcula | Meta | Valor | Cumple | Fuente |
|---|---|---|---|---|---|---|---|
| IC-1 | Operabilidad | Toques para registrar con una frase | toques contados por la prueba, sin la escritura | ≤ 3 toques | 3 toques | Sí | E2E-58 |
| IC-5 | Operabilidad | Toques para registrar paso a paso | toques contados por la prueba, una pregunta por pantalla con respuesta propuesta | ≤ 7 toques | 7 toques | Sí | E2E-01 |
| IC-2 | Inclusividad | Pantallas sin hallazgos de accesibilidad | revisiones axe WCAG 2.2 AA aprobadas / revisiones (día, noche, texto grande, escritorio) | ≥ 100 % | 100 % | Sí | axe-core |
| IC-3 | Inclusividad | Contraste, tamaño, teclado y reflujo | pruebas aprobadas / pruebas | ≥ 100 % | 100 % | Sí | 5 pruebas |
| IC-4 | Protección contra errores | Acciones riesgosas protegidas | protegidas / riesgosas (adelantar dosis, registrar, quitar, restaurar, borrar, doble toque) | ≥ 100 % | 100 % | Sí | 6 acciones |

### Seguridad

| ID | Subcaracterística | Medida | Cómo se calcula | Meta | Valor | Cumple | Fuente |
|---|---|---|---|---|---|---|---|
| SE-1 | Confidencialidad | Datos enviados fuera del dispositivo | peticiones a otros servidores en toda la batería E2E (cada prueba falla si ocurre una) | ≤ 0 peticiones | 0 peticiones | Sí | 80 pruebas |
| SE-2 | Resistencia | Vulnerabilidades conocidas | hallazgos de npm audit, de cualquier nivel | ≤ 0 hallazgos | 0 hallazgos | Sí | npm audit |
| SE-3 | Integridad | Ataques rechazados | pruebas aprobadas / pruebas (cabeceras, envío de datos, código en un nombre, archivos ajenos, calendario) | ≥ 100 % | 100 % | Sí | 6 pruebas |

### Protección

| ID | Subcaracterística | Medida | Cómo se calcula | Meta | Valor | Cumple | Fuente |
|---|---|---|---|---|---|---|---|
| SA-1 | Identificación de riesgos | Controles de riesgo verificados | riesgos con todos sus controles comprobados / riesgos | ≥ 100 % | 100 % | Sí | 13 riesgos |
| SA-3 | Operación segura | Cambios equivocados que Medi llega a proponer | propuestas distintas de lo dicho / frases, con 5 % de palabras mal oídas; todas esperan el «sí» | ≤ 3 % | 1.7 % | Sí | 3700 frases con ruido simulado |
| SA-2 | Operación segura | Mayor riesgo residual | máximo NPR después de los controles | ≤ 30 NPR | 30 NPR | Sí | riesgos.json |

### Eficiencia de desempeño

| ID | Subcaracterística | Medida | Cómo se calcula | Meta | Valor | Cumple | Fuente |
|---|---|---|---|---|---|---|---|
| PE-1 | Comportamiento temporal | Respuesta más lenta | máximo entre abrir, cambiar de sección y registrar | ≤ 2,000 ms | 240 ms | Sí | E2E-52 |
| PE-2 | Capacidad | Respuesta con un año de historial | máximo entre abrir y registrar con 8 760 dosis | ≤ 2,000 ms | 323 ms | Sí | E2E-53 |
| PE-3 | Uso de recursos | Descarga de la primera visita | bytes comprimidos recibidos | ≤ 1,000 KB | 569 KB | Sí | E2E-56 |

### Mantenibilidad

| ID | Subcaracterística | Medida | Cómo se calcula | Meta | Valor | Cumple | Fuente |
|---|---|---|---|---|---|---|---|
| MA-1 | Capacidad de ser probado | Cobertura de ramas de la peor capa | mínimo por capa de ramas ejecutadas / ramas | ≥ 90 % | 97.4 % | Sí | 9 capas |
| MA-2 | Capacidad de ser probado | Defectos inyectados detectados en la peor capa | mínimo por capa de defectos detectados / inyectados | ≥ 85 % | 87 % | Sí | 2563 defectos |
| MA-3 | Analizabilidad | Hallazgos de análisis estático | errores de tsc + hallazgos de ESLint con tipos | ≤ 0 hallazgos | 0 hallazgos | Sí | tsc, ESLint |
| MA-4 | Modificabilidad | Complejidad ciclomática máxima de la lógica | mayor valor de McCabe por función, sin contar pantallas | ≤ 10 | 10 | Sí | pantallas: 15 |
| MA-5 | Capacidad de ser probado | Fallos graves que la puerta rechaza | fallos sembrados detectados / sembrados | ≥ 100 % | 100 % | Sí | 24 fallos |

### Compatibilidad

| ID | Subcaracterística | Medida | Cómo se calcula | Meta | Valor | Cumple | Fuente |
|---|---|---|---|---|---|---|---|
| CO-1 | Interoperabilidad | Formatos estándar válidos | pruebas aprobadas / pruebas (FHIR R4, RFC 5545, texto plano) | ≥ 100 % | 100 % | Sí | 6 pruebas |

### Flexibilidad

| ID | Subcaracterística | Medida | Cómo se calcula | Meta | Valor | Cumple | Fuente |
|---|---|---|---|---|---|---|---|
| FL-1 | Adaptabilidad | Formatos de pantalla con las mismas tareas | aprobados / formatos (teléfono, 320 px con texto grande, escritorio, instalada) | ≥ 100 % | 100 % | Sí | 4 formatos |

## Lo que esta medición no puede afirmar

| Aspecto | Motivo | Cómo se medirá |
|---|---|---|
| Entrega del aviso en teléfonos reales | Depende del fabricante y del ahorro de batería | Protocolo de la sección 7 del plan de pruebas: 3 teléfonos, 20 avisos cada uno |
| Facilidad de uso con adultos mayores | Las pruebas automáticas no reemplazan a personas | Plan de usabilidad: 5 a 8 participantes, éxito por tarea y SUS |
| Exactitud clínica de los avisos entre medicinas | Hace falta un químico farmacéutico | Ficha de anotación de research/out |
| Acierto de la estimación de olvidos en pacientes | Se evaluó con pacientes simulados | Estudio con consentimiento y comité de ética |

## Por qué estas metas

- **100 %** donde un solo fallo llega al paciente: calendario, controles de riesgo, datos conservados, formatos.
- **2 000 ms** viene del requisito RNF-03, fijado al inicio del proyecto.
- **90 % de ramas y 85 % de defectos detectados** se exigen a la *peor* capa, no al promedio: en la versión 1.1.0 el promedio era 99,3 % porque solo se medía el dominio (DEF-18).
- **NPR residual ≤ 30** equivale a severidad máxima con ocurrencia y detección bajas; sobre ese valor el riesgo exige otro control.
