# Inyección de un defecto y análisis de su detección

| Dato | Valor |
|---|---|
| Ejecuta | Ejecución de referencia (sin integrante) |
| Inicio | 14/12/26, 9:52:06 p. m. |
| Fin | 14/12/26, 9:52:07 p. m. |
| Equipo | Windows_NT 10.0.26300, Node.js v26.2.0 |
| Versión de la app | 1.1.0 |

## Resultado

Defecto: `src/domain/tracking.ts:14`, `>` cambiado por `>=`.

```ts
return now.getTime() > dose.time.getTime() + graceMin * 60_000 ? "missed" : "pending";
```

- Predicción: Una dosis con 60 minutos exactos de atraso pasará a perdida antes de tiempo.
- Sin el defecto: 110 de 110 pruebas aprobadas.
- Con el defecto: **detectado**; fallaron 2: TC-108 the grace time ends exactly 60 minutes after the dose; TC-37 exactly 60 minutes late is the last pending moment (boundary).
- Interpretación: TC-37 y TC-108 evalúan la dosis a los 60 minutos exactos, el único instante en que > y >= dan resultados distintos. Una prueba con 30 y 90 minutos no lo habría notado

## Mejora propuesta

Probar el límite de 60 minutos también en la pantalla Hoy, con una prueba E2E
