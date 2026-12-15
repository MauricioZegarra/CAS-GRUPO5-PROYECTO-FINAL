# Accesibilidad

Objetivo: WCAG 2.2, nivel AA. Las personas que más medicinas toman son también las que con más frecuencia ven, oyen o mueven las manos con dificultad, así que la accesibilidad es parte de la función principal.

**Estado: conformidad parcial.** Las comprobaciones automáticas y las manuales de esta tabla pasan. Falta probar con lectores de pantalla en teléfonos y con personas; hasta entonces no se declara conformidad completa.

## Comprobado

| Criterio | Cómo se cumple | Evidencia |
|---|---|---|
| 1.1.1 Contenido no textual | Los dibujos decorativos se ocultan al lector; los que informan tienen texto | axe en E2E-40, E2E-41, E2E-42, E2E-54 |
| 1.3.1 Información y relaciones | Encabezados, listas y campos con su etiqueta | axe |
| 1.4.1 Uso del color | Cada medicina lleva nombre y forma además de color; cada estado lleva ícono y palabra | RF-21 |
| 1.4.3 Contraste mínimo | 4,5:1 en todas las parejas de color, de día y de noche | TC-98, TC-99 |
| 1.4.4 Cambio de tamaño del texto | Texto grande desde Ajustes o la introducción | E2E-42 |
| 1.4.10 Reflujo | Sin desplazamiento lateral a 320 px con texto grande | E2E-45 |
| 1.4.11 Contraste no textual | 3:1 en bordes de controles y en datos de gráficos | TC-98, TC-99 |
| 2.1.1 Teclado | Todas las tareas con teclado | E2E-44 |
| 2.2.1 Tiempo ajustable | Ningún mensaje que exija actuar desaparece sin alternativa: lo registrado también se corrige desde la dosis | RF-07 |
| 2.3.3 Animación por interacciones (AAA) | Con movimiento reducido no hay confeti ni transiciones | RF-22 |
| 2.4.7 Foco visible | Contorno de 3 px | E2E-44 |
| 2.5.3 Etiqueta en el nombre | El lector dice el mismo texto que se ve | DEF-23 |
| 2.5.8 Tamaño del objetivo | 44 px como mínimo; el criterio pide 24 | E2E-43 |
| 3.1.1 Idioma de la página | Cambia con el idioma elegido | axe |
| 3.3.1 y 3.3.3 Errores | En palabras, junto al campo, con la forma de corregirlo | RF-01 |
| 3.3.4 Prevención de errores | Confirmar, revisar y deshacer | E2E-03, E2E-08, E2E-13 |

## Además de la norma, pensado para personas mayores

- Letra Atkinson Hyperlegible, diseñada por el Braille Institute para distinguir caracteres parecidos.
- Lectura en voz alta de las dosis del día.
- Una sola acción principal en la primera pantalla: la dosis que toca.
- Sin gestos ocultos: todo se hace con botones con texto.
- Aviso antes de registrar una dosis adelantada.

## Falta comprobar

| Qué | Cómo |
|---|---|
| TalkBack en Android y VoiceOver en iPhone | Registrar una medicina y una toma sin mirar la pantalla |
| Zoom del sistema y letra del sistema al máximo | Recorrer las cinco pantallas |
| Comprensión por personas mayores | [Plan de pruebas](05-plan-de-pruebas.md), sección 8 |
