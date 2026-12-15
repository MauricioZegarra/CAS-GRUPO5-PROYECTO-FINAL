# Investigación

Experimentos que se repiten con un comando. Los resultados están en `out/`; las descargas, en `cache/`, quedan fuera del repositorio.

| Pregunta | Comando | Datos |
|---|---|---|
| ¿La puerta nota un producto roto? | `npm run quality:sensitivity` | Fallos sembrados |
| ¿Las pruebas notan un cambio en el código? | `npm run mutation` | Código real |
| ¿La estimación de olvidos sirve? | `npm run research:risk` | **Pacientes simulados** |
| ¿Se lee bien una caja? | `npm run research:ocr` | 190 imágenes oficiales |
| ¿Las etiquetas se mencionan entre sí? | `npm run research:interactions` | 612 etiquetas oficiales |
| ¿Medi entiende lo que se le dice? | `npm run research:voice` | 122 frases escritas por el equipo |
| ¿Se reconoce una pastilla por su foto? | `npm run research:pills` | 1 601 fotos de consumidores |
| ¿De qué se quejan los usuarios de otras aplicaciones? | `npm run research:reviews` | 3 928 reseñas públicas |

## Resultados

Entre paréntesis, el intervalo de confianza del 95 %.

### Pastillas

| Medida | Resultado |
|---|---|
| La foto se puede medir | 70,6 % (68,0 a 73,0) |
| La correcta es la primera, solo por apariencia | 6,6 % (4,3 a 9,3) |
| La correcta está entre las cinco primeras, solo por apariencia | 18,2 % (14,3 a 22,2) |
| La correcta es la primera, con el código escrito | 56,0 % (51,0 a 61,1) |
| La correcta está entre las cinco primeras, con el código | 84,3 % (80,3 a 87,7) |
| Entre cinco medicinas propias, señala la correcta | 72,1 % (68,6 a 75,5) |
| Acepta una pastilla ajena como propia | 3,9 % (2,8 a 5,1) |

**Lectura:** la apariencia sola no alcanza para identificar una pastilla. Por eso la aplicación pide el código, muestra varias y nunca afirma que es la suya. Los intervalos remuestrean pastillas completas, porque dos fotos de la misma no son independientes.

### Voz

| Conjunto | Exactas | Equivocadas |
|---|---|---|
| Ajustado durante el desarrollo, 74 frases | 98,6 % (92,7 a 99,8) | 0 % (0 a 4,9) |
| A ciegas, primera vez, 48 frases | **87,5 %** (75,3 a 94,1) | 2,1 % (0,4 a 10,9) |
| Con 5 % de palabras cambiadas | 89,0 % | 1,7 % |
| Con 20 % de palabras cambiadas | cerca de 65 % | cerca de 5 % |

**Lectura:** la cifra honesta es la del conjunto a ciegas en su primera vez. Después se corrigieron sus errores y hoy acierta las 48, pero ya no es a ciegas. Son frases escritas, no grabaciones de personas mayores.

### Cajas

De 190 imágenes, la medicina correcta se lee en 92,6 % (88,0 a 95,6) y **ninguna** vez se propuso otra (0 a 2,0). Son imágenes planas de etiquetas, no fotos tomadas con la mano.

### Estimación de olvidos

Con 400 pacientes **simulados**, el área bajo la curva es 0,747 (0,735 a 0,760) frente a 0,704 de usar solo la tasa de cada persona. No dice nada todavía sobre pacientes reales.

## Cómo repetirlos

Las semillas son fijas. Los experimentos de pastillas y reseñas descargan archivos públicos la primera vez; `ficha-farmaceutica.csv` está lista para que la complete un químico farmacéutico.
