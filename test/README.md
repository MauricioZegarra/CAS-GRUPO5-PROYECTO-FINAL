# Pruebas unitarias, de contrato y de propiedades

```powershell
npm test
```

| Archivo | Qué comprueba |
|---|---|
| `assistant` | Lo que Medi entiende, pregunta y responde |
| `journal`, `plans` | Medidas, citas, notas, horarios de la receta y pastillero |
| `pills` | Medida de una foto de pastilla y búsqueda en la lista oficial |
| Almacenamiento | La misma batería para SQLite y para el navegador |
| Archivos | Copia, calendario RFC 5545 y FHIR R4 contra el esquema de HL7 |

Cada prueba empieza con su número, `TC-nnn`, y el número no se repite. La puerta falla si una prueba no responde a un requisito o a un defecto.

Cómo escribir una: describir el comportamiento, no la función; comprobar el valor exacto; preferir un límite a un caso cómodo. Para saber si sirve, hay que cambiar el código y verla fallar: eso hace `npm run mutation`.
