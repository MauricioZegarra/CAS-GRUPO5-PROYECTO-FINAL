# Datos de calidad

| Archivo | Contenido | Quién lo escribe |
|---|---|---|
| `requisitos.json` | Requisitos, criterios, prioridad y pruebas | El equipo |
| `defectos.json` | Defectos con causa, corrección y prueba que los vigila | El equipo |
| `riesgos.json` | Riesgos con sus controles y su evidencia | El equipo |
| `fallos-sembrados.json` | Fallos graves que la puerta debe rechazar | El equipo |
| `resultados/` | Última medición completa | `npm run quality` |
| `history/` | Líneas base de las versiones anteriores | Se conserva |

Con estos datos, `npm run quality:docs` escribe los documentos 02, 03, 04, 06, 07 y 08 y el [tablero](https://medifacil-teal.vercel.app/calidad/).

Para agregar un requisito: escribirlo aquí con su criterio, citar su prueba, y ejecutar la puerta. Si la prueba no existe, falla.
