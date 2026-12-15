# Video de un minuto

La pantalla de la aplicación es una grabación de la aplicación real con medicinas de ejemplo. Las cifras se leen de los resultados medidos; ninguna está escrita a mano.

| Parte | De dónde sale |
|---|---|
| Montaje | [HyperFrames](https://github.com/heygen-com/hyperframes) con GSAP y Three.js. `fuentes/montar.mjs` escribe la composición |
| Pantallas | `fuentes/grabar.mjs`, con Playwright. El micrófono se reemplaza por uno que oye siempre la misma frase |
| Voz | Generada por computadora en el equipo local con [Chatterbox](https://github.com/resemble-ai/chatterbox), con la voz de muestra del proyecto. No es la voz de ningún integrante |
| Música | Generada en el equipo local con [MusicGen small](https://huggingface.co/facebook/musicgen-small), de licencia CC BY-NC 4.0: sirve para el curso, no para un anuncio pagado |
| Efectos | Pixabay, con su licencia de contenido |

```powershell
npm run build:web
node entregables/video/fuentes/grabar.mjs
node entregables/video/fuentes/montar.mjs es
```
