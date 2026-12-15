# Cómo contribuir

1. Crea una rama desde `main`: `feat/…` para una función, `fix/…` para un defecto, `docs/…` para documentos.
2. Si cambia lo que hace la aplicación, escribe primero el criterio de aceptación en [`quality/requisitos.json`](quality/README.md).
3. Escribe la prueba y comprueba que falla. Después cambia el código.
4. Si corriges un defecto, regístralo en [`quality/defectos.json`](quality/README.md) con su causa y la prueba que lo vigila.
5. Ejecuta la puerta rápida:

   ```powershell
   npm run quality:fast
   ```

6. Abre una solicitud de cambio. La revisa otra persona y GitHub Actions debe aprobar.

## Reglas

- **Ninguna cifra se escribe a mano.** Los documentos 02, 03, 04, 06, 07 y 08, el tablero y las tablas medidas del README salen de `npm run quality:docs`.
- **Una meta no se baja para que la puerta apruebe.** Si está mal fijada, el cambio explica por qué.
- **Una prueba que falla una vez es un fallo.** No se repite hasta que pase.
- Los datos de salud de una persona real nunca van en una prueba, una captura ni un reporte.

## Problemas de seguridad

No publiques los detalles en un reporte abierto. Abre uno que diga solo «problema de seguridad» y el equipo te dirá por dónde enviarlos.
