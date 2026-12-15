# Revisión de un requisito y sus pruebas

| Dato | Valor |
|---|---|
| Ejecuta | Ejecución de referencia (sin integrante) |
| Inicio | 14/12/26, 9:51:40 p. m. |
| Fin | 14/12/26, 9:51:41 p. m. |
| Equipo | Windows_NT 10.0.26300, Node.js v26.2.0 |
| Versión de la app | 1.1.0 |

## Resultado

Requisito revisado: **RF-06**, Posponer un recordatorio 10 min, hasta 3 veces.

- Criterio: Cada posposición mueve la dosis 10 min; después de la tercera la opción desaparece.
- Pruebas enlazadas: TC-57, TC-58, TC-59, TC-60, TC-61, TC-62, TC-85, E2E-04.
- Ejecución en este equipo: 7 de 7 pruebas unitarias aprobadas.
- ¿Las pruebas cubren todo el criterio? **Sí**.
- Sustento: TC-57 y TC-58 comprueban los 10 minutos, antes y después de la hora; TC-59 comprueba el límite de 3; E2E-04 comprueba que el botón desaparece

## Mejora propuesta

Agregar una prueba de una dosis cada 1 h pospuesta más allá de la dosis siguiente: ambas deben seguir visibles y en orden
