# Cálculo manual de métricas y contraste con la herramienta

| Dato | Valor |
|---|---|
| Ejecuta | Ejecución de referencia (sin integrante) |
| Inicio | 14/12/26, 9:51:53 p. m. |
| Fin | 14/12/26, 9:51:53 p. m. |
| Equipo | Windows_NT 10.0.26300, Node.js v26.2.0 |
| Versión de la app | 1.1.0 |

## Resultado

| Métrica | Datos | Cálculo manual | Herramienta | Coincide |
|---|---|---|---|---|
| Defectos inyectados detectados (%) | Detectados: 139. Inyectados: 140. | 99,286 | 99,3 | Sí |
| Densidad de hallazgos por KNCLOC | Hallazgos: 9. NCLOC: 1637. | 5,498 | 5,5 | Sí |
| Puntos de función | UFC: 65. Suma de los 14 factores de complejidad: 38. TCF = 0,65 + 0,01 × suma. | 66,95 | 67 | Sí |
| Adherencia (%) | Tomadas: 25. Omitidas: 3. Perdidas: 3. Pendientes: 157. | 80,645 | 80,6 | Sí |
| Puntaje total si fallara SE-2 (una de las dos métricas de Seguridad vale 0) | Peso de Seguridad: 15. Las demás características valen 1. | 92,5 | 92,5 | Sí |

- Métrica que más informa sobre la calidad de la app, y motivo: Defectos inyectados detectados: con cobertura de 100  0x0p+0ún pasaban 13 de 140, así que mide la capacidad de las pruebas y no solo el código ejecutado

## Mejora propuesta

Inyectar defectos también en src/i18n y src/storage, que hoy quedan fuera de los 140
