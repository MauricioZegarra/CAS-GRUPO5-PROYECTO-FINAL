# Arquitectura

MediFácil 2.0.0. React Native 0.88, Expo SDK 58, TypeScript 6 estricto.

## 1. Vista general

```mermaid
flowchart TD
  UI["Pantallas<br/>App.tsx, src/ui"] --> APP["Casos de uso<br/>src/application"]
  UI --> MEDI["Asistente Medi<br/>src/assistant"]
  UI --> VIS["Cajas y pastillas<br/>src/vision"]
  UI --> INT["Archivos<br/>src/interop"]
  UI --> PLAT["Dispositivo<br/>src/platform"]
  APP --> DOM["Reglas<br/>src/domain"]
  APP --> AI["Estimación de olvidos<br/>src/ai"]
  APP --> STO["Contrato de almacenamiento<br/>src/storage"]
  APP --> NOT["Contrato de avisos<br/>src/notifications"]
  MEDI --> APP
  MEDI --> KNOW
  VIS --> KNOW["Catálogo y pastillas<br/>src/knowledge"]
  UI --> KNOW
  AI --> DOM
  INT --> DOM
  STO --> SQL["SQLite<br/>teléfono"]
  STO --> LOC["localStorage<br/>navegador"]
  KNOW -. "solo si la persona lo pide" .-> API["Función propia<br/>api/medicine"]
  API --> NLM["RxNav y DailyMed"]
  NOT --> PHONE["Alarmas del sistema"]
  NOT --> WEB["Avisos del navegador"]
```

Las reglas no conocen React, el almacenamiento ni el teléfono. Los adaptadores reciben el módulo del sistema como parámetro, así que se prueban sin un teléfono.

### De una frase a un tratamiento

```mermaid
sequenceDiagram
  actor P as Persona
  participant V as Voz del dispositivo
  participant M as Medi
  participant C as Catálogo
  participant S as Casos de uso
  P->>V: «Amoxicilina cada 8 horas por 7 días»
  V->>M: Texto
  M->>C: ¿Existe ese nombre?
  C-->>M: Amoxicilina
  alt Falta un dato o hay duda
    M-->>P: Pregunta solo eso
  end
  M-->>P: Repite medicina, horas y último día
  P->>M: Sí
  M->>S: Registrar
  S-->>P: Guardado y avisos programados
```

Medi nunca guarda antes del «sí», y la voz y el teclado siguen el mismo camino.

## 2. Carpetas

| Carpeta | Responsabilidad |
|---|---|
| `src/domain` | Medicinas, calendario, estados, adherencia, avisos, medidas y citas, pastillero, reporte, recetas |
| `src/assistant` | Entiende frases en español e inglés, pregunta lo que falta y responde con los datos de la persona |
| `src/application` | Cada acción de la persona, de principio a fin: validar, guardar, mostrar, reprogramar |
| `src/ai` | Estimación de olvidos: regresión logística bayesiana que aprende en el dispositivo |
| `src/vision` | Limpieza de la foto, paso de texto a campos, y color y forma de una pastilla |
| `src/knowledge` | Catálogo, menciones en etiquetas oficiales, 1 589 pastillas con foto y consulta de la etiqueta vigente |
| `src/interop` | Copia, calendario RFC 5545, historial HL7 FHIR R4, ficha de emergencia y enlace del día para la familia |
| `src/storage`, `src/notifications`, `src/platform` | Adaptadores; los archivos `.web.ts` son los del navegador |
| `src/ui`, `src/i18n` | Pantallas, dibujos propios y textos en dos idiomas |
| `api`, `server` | Única función en internet: pregunta a RxNav y DailyMed por una medicina, sin guardar nada |
| `data` | Canal de datos: RxNorm, openFDA y C3PI al catálogo |
| `research` | Experimentos repetibles |
| `quality`, `scripts` | Datos de calidad, puerta, documentos y tablero |

## 3. Reglas principales

| Regla | Valor |
|---|---|
| Dosis de un tratamiento | ⌈días × 24 / frecuencia⌉, desde la primera hora que aún no pasó |
| Dosis perdida | 60 minutos después de su hora; se calcula, no se guarda |
| Registro adelantado | Más de 60 minutos antes: la app pregunta |
| Registro tardío | Hasta 48 horas después; el reporte los cuenta aparte |
| Adherencia | tomadas / (tomadas + omitidas + perdidas) |
| Posponer | 10 minutos, hasta 3 veces |
| Avisos programados | 60 en iPhone (el sistema guarda 64) y 240 en Android; el último pide abrir la app |
| Segundo aviso | 20 minutos después, si el riesgo estimado es 0,35 o más |
| Estimación visible | Desde 14 dosis vencidas |

## 4. Datos

**En el teléfono:** SQLite, esquema 6, con migraciones probadas desde la versión 1.0. **En el navegador:** `localStorage`, con el mismo contrato y la misma batería de pruebas.

**Catálogo:** `npm run data:build` extrae de [RxNav](https://lhncbc.nlm.nih.gov/RxNav/) (Biblioteca Nacional de Medicina de EE. UU.) y [openFDA](https://open.fda.gov/apis/drug/label/), transforma, comprueba un contrato de datos y genera un archivo con huella SHA-256. Contiene 105 principios activos y 1 328 menciones tomadas de 612 etiquetas. Viaja dentro de la app: consultarlo no usa internet.

**Pastillas:** 1 589 pastillas con su código, color, forma y foto, de la colección [C3PI](https://data.lhncbc.nlm.nih.gov/public/Pills/) de la misma biblioteca (dominio público). Son del mercado de Estados Unidos.

## 5. Decisiones

| N.º | Decisión | Alternativas | Motivo | Costo aceptado |
|---|---|---|---|---|
| 1 | Todo en el dispositivo, sin servidor | Cuenta y sincronización | Datos de salud, funciona sin internet, sin costo de operación | No hay acceso desde dos teléfonos; se usa la copia |
| 2 | Estimar olvidos con regresión logística bayesiana | Red neuronal, modelo en la nube | Aprende con pocas dosis, explica sus motivos, cabe en 30 líneas y es reproducible | Menor precisión posible que con datos de miles de personas |
| 3 | Recalcular la estimación desde el historial | Guardar el modelo | Deshacer una dosis también deshace lo aprendido; nada que migrar | Recorre el historial al abrir |
| 4 | Leer la caja con Tesseract en el dispositivo | API de visión en la nube | La foto no se envía; funciona sin internet tras el primer uso | Solo en la web instalable: el motor WebAssembly no corre en React Native |
| 5 | Aceptar solo nombres del catálogo oficial | Mostrar el texto leído | Una palabra mal leída nunca se ofrece como medicina | Una medicina fuera del catálogo se escribe a mano |
| 6 | Citar la etiqueta de la FDA | API de interacciones de RxNav, modelo de lenguaje | RxNav la retiró en enero de 2024; un modelo puede inventar | En inglés y sin gravedad: falta la revisión farmacéutica |
| 7 | Medi entiende con reglas propias | Gemini u otro modelo en la nube | Se puede comprobar frase por frase, no inventa una dosis y funciona sin internet ([seguridad](calidad/11-seguridad-y-privacidad.md), sección 6) | No hay conversación libre; ante una duda, pregunta |
| 8 | Aviso como despertador en Android | Aviso común | El ahorro de batería puede retrasar el común | Pide un permiso más desde Android 14 |
| 9 | Una sola base de código para teléfono y web | Dos aplicaciones | Las mismas reglas, pruebas y pantallas | Algunas funciones dependen de la plataforma |
| 10 | Reconocer pastillas por código, color y forma medidos en el dispositivo | Red neuronal, servicio en la nube | La foto no sale; cada paso se explica; unos 220 ms por foto | Solo con la apariencia acierta poco, y la app lo dice |
| 11 | Consultar la etiqueta vigente por una función propia | Llamar a DailyMed desde el navegador | DailyMed no responde a otras páginas, y así no recibe la dirección de la persona | Depende del alojamiento; si falla, queda el catálogo |
| 12 | Puerta propia en Node | SonarQube, Stryker | Mide cada capa, es legible y no necesita servidor | Hay que mantenerla; por eso se prueba a sí misma |

## 6. Funciones por plataforma

Android se comprobó en un emulador ([pruebas en Android](calidad/14-pruebas-en-android.md)). En iPhone el código es el mismo, pero **no se ha ejecutado**.

| Función | Web e instalable | Android e iPhone |
|---|---|---|
| Registrar, historial, estimación, catálogo | Sí | Sí |
| Avisos con la app cerrada | No; se llevan al calendario | Sí |
| Hablar con Medi | Según el navegador; siempre se puede escribir | Sí |
| Foto de la caja | Sí | No; se escribe o se dicta la receta |
| Foto de una pastilla | Sí | Sí |
| Copia: guardar y recuperar | Sí | Sí |
| Sin internet | Sí, tras la primera visita | Sí |

## 7. Agregar un idioma

1. Copiar `src/i18n/es.ts`, traducirlo y sumarlo a `LANGS`. TypeScript señala cada texto que falte.
2. Ejecutar `npm test`: se comparan las claves y los textos.
