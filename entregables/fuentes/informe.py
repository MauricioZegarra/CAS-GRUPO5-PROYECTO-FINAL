"""Informe de proyecto final con el formato de los informes de la Escuela Profesional de Ingeniería de Sistemas de la UNSA.
Uso: python entregables/fuentes/informe.py   ->  entregables/informe/MediFacil-Informe-UNSA.docx y .pdf"""
from collections import Counter

from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Cm, Pt

import datos as d
from referencias import Citas
from word import Documento, color, nodo, terminar

GRANATE = "8B0000"
W = Documento("es", "Arial", 11, 1.2)
C = Citas()
n, pct, rango, valor = d.num, d.pct, d.rango, d.valor
Q, CAP, FIG = d.puerta, d.CAPTURAS, d.FIGURAS
E2E = Q["e2e"]["corridas"][0]["total"]
CAPAS = {"ai": "Estimación de olvidos", "application": "Casos de uso", "assistant": "Asistente Medi", "domain": "Reglas", "interop": "Archivos e intercambio", "knowledge": "Catálogo", "notifications": "Avisos", "storage": "Almacenamiento", "vision": "Imagen"}
cap = lambda *nombres: [CAP / f"es-{x}.png" for x in nombres]
fig = lambda nombre: FIG / f"es-{nombre}.png"
P = lambda texto, **k: W.p(C(texto), alinear="JUSTIFY", **k)
B = lambda xs, **k: W.lista([C(x) for x in xs], **k)
T = lambda cab, filas, anchos, texto=None, **k: W.tabla(cab, [[C(str(x)) for x in f] for f in filas], anchos, texto and C(texto), **{"relleno": GRANATE, **k})
F = lambda archivos, texto, ancho=15.5, **k: W.figura(archivos, C(texto), ancho, **k)

# ---------------------------------------------------------------- página, encabezado y estilos
s = W.doc.sections[0]
s.page_width, s.page_height = Cm(21), Cm(29.7)
s.left_margin = s.right_margin = Cm(2)
s.top_margin, s.bottom_margin, s.header_distance, s.footer_distance = Cm(4.6), Cm(1.8), Cm(1), Cm(0.9)
W.estilo_titulo(1, 14, GRANATE, 20, 8)
W.estilo_titulo(2, 12, "12304A", 13, 5)
W.estilo_titulo(3, 11, "00655F", 9, 3)


def borde(tabla, tono="7F7F7F"):
    b = nodo("w:tblBorders")
    for lado in ("top", "left", "bottom", "right", "insideH", "insideV"):
        b.append(nodo(f"w:{lado}", val="single", sz=6, space=0, color=tono))
    tabla._tbl.tblPr.append(b)
    tabla._tbl.tblPr.append(nodo("w:tblLayout", type="fixed"))


def celda(c, texto="", ancho=None, tamano=9, negrita=False, centrar=True, fondo=None, tono=None):
    if ancho:
        c.width = Cm(ancho)
    c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    if fondo:
        c._tc.get_or_add_tcPr().append(nodo("w:shd", val="clear", color="auto", fill=fondo))
    p = c.paragraphs[0]
    p.paragraph_format.space_after, p.paragraph_format.space_before, p.paragraph_format.line_spacing = Pt(2), Pt(2), 1.05
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER if centrar else WD_ALIGN_PARAGRAPH.LEFT
    if texto:
        r = p.add_run(texto)
        r.bold, r.font.size = negrita, Pt(tamano)
        if tono:
            r.font.color.rgb = color(tono)
    return p


h = s.header
h.is_linked_to_previous = False
enc = h.add_table(3, 4, Cm(17))
enc.alignment, enc.autofit = WD_TABLE_ALIGNMENT.CENTER, False
borde(enc)
anchos = (3.4, 5.1, 5.1, 3.4)
for f in enc.rows:
    for c, a in zip(f.cells, anchos):
        c.width = Cm(a)
a, b, c = enc.cell(0, 0), enc.cell(0, 1).merge(enc.cell(0, 2)), enc.cell(0, 3)
p = celda(a); p.add_run().add_picture(str(d.SALIDA / "fuentes/logo_episunsa.png"), width=Cm(3))
p = celda(b)
for i, linea in enumerate(("UNIVERSIDAD NACIONAL DE SAN AGUSTÍN DE AREQUIPA", "FACULTAD DE INGENIERÍA DE PRODUCCIÓN Y SERVICIOS", "ESCUELA PROFESIONAL DE INGENIERÍA DE SISTEMAS")):
    r = p.add_run(linea); r.bold, r.font.size = True, Pt(8.5)
    if i < 2:
        r.add_break()
p = celda(c); p.add_run().add_picture(str(d.SALIDA / "fuentes/logo_unsa.jpg"), width=Cm(3))
celda(enc.cell(1, 0).merge(enc.cell(1, 3)), "Informe de proyecto final: Calidad de Software", tamano=10, negrita=True, fondo="F2F2F2")
celda(enc.cell(2, 0).merge(enc.cell(2, 1)), "MediFácil, versión 2.0.0", tamano=8.5)
celda(enc.cell(2, 2), "Arequipa, diciembre de 2026", tamano=8.5)
p = celda(enc.cell(2, 3))
r = p.add_run("Página "); r.font.size = Pt(8.5)
W.campo(p, "PAGE", "1", size=8.5)
r = p.add_run(" de "); r.font.size = Pt(8.5)
W.campo(p, "NUMPAGES", "1", size=8.5)
h.paragraphs[0]._p.getparent().remove(h.paragraphs[0]._p)
h.add_paragraph().paragraph_format.space_after = Pt(0)
for im in h._element.iter("{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}docPr"):
    im.set("descr", "Logotipo institucional")

# ---------------------------------------------------------------- portada
W.p("INFORME DE PROYECTO FINAL", alinear="CENTER", size=13, bold=True, color=GRANATE, antes=8, despues=10)
W.p("MediFácil", alinear="CENTER", size=30, bold=True, color="00766F", despues=4)
W.p("Aseguramiento de la calidad de una aplicación que recuerda medicinas: modelo ISO/IEC 25010, evidencia medida y camino a la certificación", alinear="CENTER", size=13, color="12304A", despues=10)
basica = W.doc.add_table(rows=7, cols=2)
basica.alignment, basica.autofit = WD_TABLE_ALIGNMENT.CENTER, False
borde(basica, "BFBFBF")
celda(basica.cell(0, 0).merge(basica.cell(0, 1)), "I. INFORMACIÓN BÁSICA", tamano=11, negrita=True, fondo=GRANATE, tono="FFFFFF")
for i, (k, v) in enumerate((("Asignatura", "Calidad de Software"), ("Proyecto", "MediFácil, aplicación web y Android"), ("Grupo", "5"),
                            ("Integrantes", "\n".join(x[0] for x in d.EQUIPO)), ("Docente", "Jesús Martín Silva Fernández"), ("Direcciones", "")), 1):
    celda(basica.cell(i, 0), k, 4, 10.5, True, False, "F2F2F2")
    p = celda(basica.cell(i, 1), v, 13, 10.5, False, False)
    if k == "Direcciones":
        W.enriquecer(p, f"Aplicación: [{d.URL[8:]}]({d.URL})\nTablero de calidad: [{d.URL[8:]}/calidad]({d.URL}/calidad/)\nRepositorio: [{d.REPO[8:]}]({d.REPO})", size=10.5)
W.p("", despues=4)
F(cap("inicio", "hoy", "medi-respuesta", "pastillas"), "Bienvenida, pantalla de hoy, el asistente Medi y la búsqueda de pastillas. Capturas de la versión 2.0.0", 13.6)
W.salto()

# ---------------------------------------------------------------- resumen e índice
W.h(1, "Resumen")
s1, s2, m1, m2 = d.sensibilidad_v1, d.sensibilidad, d.mutacion_v1, Q["mutacion"]
peor1, peor2 = min(x["score"] for x in m1["byLayer"]), min(x["score"] for x in m2["porCapa"])
P(f"Una aplicación que recuerda medicinas puede hacer que una persona omita o repita una dosis. Por eso MediFácil se construyó alrededor de una pregunta de calidad de software: **¿cómo saber que la versión que se publica es segura, y cómo saber que el propio control de calidad no se equivoca?**")
P(f"La versión anterior, 1.1.0, obtuvo 100 de 100 en su puerta de calidad. Sin embargo, al sembrar fallos graves en ella, la puerta rechazó {s1['detectados']} de {s1['total']}. En la versión 2.0.0 se reemplazó el promedio por metas que deben cumplirse todas, se mide la peor capa del código y la puerta se prueba a sí misma: ahora rechaza {s2['detectados']} de {s2['total']}.")
P(f"El producto tiene {len(d.requisitos)} requisitos con criterios de aceptación, {Q['unitarias']['total']} pruebas unitarias y de contrato, {E2E} pruebas de punta a punta repetidas tres veces, {n(m2['total'], decimales=0)} defectos inyectados, {len(d.defectos)} defectos registrados con su causa y {len(d.riesgos)} riesgos analizados. Cumple las {sum(x['cumple'] for x in Q['modelo'])} metas de su modelo ISO/IEC 25010:2023. Funciona en la web y en Android, sin cuenta y sin enviar los datos de salud de la persona.")
P("**Lo que este informe no afirma.** No hay certificado oficial, no se probó con pacientes ni en teléfonos físicos, y la estimación de olvidos se evaluó con pacientes simulados. Cada capítulo separa lo medido de lo pendiente.")
W.p("**Palabras clave:** calidad de software, ISO/IEC 25010, puerta de calidad, pruebas de mutación, siembra de fallos, adherencia a medicinas, accesibilidad.", alinear="JUSTIFY")
W.h(1, "Contenido")
W.indice('TOC \\o "1-2" \\h \\z \\u')
W.salto()

# ---------------------------------------------------------------- 1
W.h(1, "1. El problema")
P("Una persona con un tratamiento largo debe recordar todos los días qué tomar, cuánto y a qué hora. En los países desarrollados, solo cerca de la mitad de las personas con enfermedades crónicas sigue su tratamiento {oms}. En el Perú, el 79,3 % de las personas de 60 años a más tiene un problema crónico de salud y ese grupo es el 14,3 % de la población {inei_salud}. El 82,7 % de ellas usa celular, pero solo el 51,2 % usa internet {inei_tic}.")
P("De ahí salen tres condiciones para el producto: funcionar sin internet, no obligar a escribir y entenderse sin ayuda.")
W.h(2, "1.1 Qué falla en las aplicaciones actuales")
re_ = d.resenas
P(f"Se leyeron {n(re_['total'], decimales=0) if 'total' in re_ else '3 928'} reseñas públicas de cinco aplicaciones conocidas en la App Store de Estados Unidos, España, México y Perú. {n(re_['low'], decimales=0) if 'low' in re_ else '1 057'} tenían de 1 a 3 estrellas. La figura muestra de qué se quejan.")
F(fig("resenas"), "Motivo de las reseñas de 1 a 3 estrellas, con su intervalo de confianza del 95 % y el número de reseñas. Una reseña puede tener varios motivos", 14)
P("Quien escribe una reseña no representa a todos los usuarios. El dato sirve para decidir qué cuidar primero: que no cobre por lo básico, que no se cierre y que el aviso llegue.")
W.h(2, "1.2 Qué dice la literatura")
B(["Los ensayos clínicos reunidos por Armitage y otros {armitage} y por Lanke y otros {lanke} encuentran una mejora de la adherencia con aplicaciones móviles, con estudios de calidad y duración desiguales.",
   "De 24 aplicaciones de medicinas muy usadas, 19 compartían datos de sus usuarios {grundy}. La privacidad es una característica de calidad, no un adorno.",
   "Las aplicaciones que revisan interacciones entre medicinas difieren mucho en calidad y en la información que muestran {shen,bhatta}."])
W.h(2, "1.3 Objetivos")
P("**Objetivo general.** Construir una aplicación que ayude a tomar las medicinas a su hora y demostrar su calidad con evidencia que otra persona pueda repetir.")
B(["Definir la calidad con un modelo, metas numéricas y una fuente para cada medida.", "Detener la publicación cuando una sola meta no se cumple.", "Comprobar que las pruebas y la propia puerta detectan defectos reales.",
   "Registrar requisitos, pruebas, defectos y riesgos con un rastro en los dos sentidos.", "Resolver las quejas más frecuentes sin cuenta, sin anuncios y sin enviar datos de salud.", "Decir con claridad lo que todavía no se midió."], numerada=True)

# ---------------------------------------------------------------- 2
W.h(1, "2. El producto")
P("MediFácil se abre en el navegador, se instala como aplicación web o se instala en Android. La pantalla principal responde una pregunta: qué toca ahora.")
F(cap("hoy", "medicinas", "salud", "progreso"), "Las cuatro secciones: Hoy, Medicinas, Salud y Progreso", 16)
W.h(2, "2.1 Funciones")
T(("Función", "Qué hace", "Requisitos"), [
    ("Medi, por voz o texto", "«Recuérdame tomar amoxicilina 500 cada 8 horas por siete días». Repite lo que entendió y guarda solo con un «sí»", "RF-32"),
    ("Registro paso a paso", "Una pregunta por pantalla, con respuestas propuestas", "RF-01, RNF-01"),
    ("Foto de la caja", "Lee el nombre y la dosis, y propone solo medicinas del catálogo oficial", "RF-12"),
    ("Reconocer una pastilla", "Por su código, color y forma, con fotos oficiales", "RF-24, RF-25"),
    ("Horarios reales", "Horas fijas, días de la semana, con comida, sin fecha de fin o «solo cuando la necesito»", "RF-26, RF-27"),
    ("Avisos", "Alarma exacta en Android, posponer, segundo aviso cuando es probable olvidarla", "RF-03, RF-06, RF-13"),
    ("Medicinas que se mencionan", "Muestra la frase de la etiqueta oficial que nombra a la otra medicina, con su enlace", "RF-14"),
    ("Diario de salud", "Presión, glucosa, peso, síntomas, citas con preguntas y recordatorios propios", "RF-28 a RF-31"),
    ("Pastillero y existencias", "Qué poner en cada casilla y cuántos días alcanzan", "RF-17, RF-33"),
    ("Familia y emergencia", "Enlace del día sin servidor y ficha en un código QR", "RF-30, RF-34"),
    ("Para el médico", "Reporte, página para imprimir e historial en el estándar HL7 FHIR R4 {fhir}", "RF-08, RF-19"),
    ("Datos propios", "Copia, recuperación y borrado; calendario en formato iCalendar {ical}", "RF-18, RF-20"),
], (4, 9.8, 3.2), "Funciones principales", tamano=9)
F(cap("paso-1", "paso-2", "paso-4", "paso-6"), "Registrar una medicina: una pregunta por pantalla", 16)
F(cap("medi", "medi-respuesta", "pastillas", "pastillero"), "Medi, su respuesta antes de guardar, la búsqueda de pastillas y el pastillero de la semana", 16)
F(cap("calendario", "reporte", "familia", "noche"), "Calendario, reporte para el médico, enlace de la familia y modo noche", 16)
W.h(2, "2.2 Qué lo diferencia")
B(["**Hablarle sin enviar el tratamiento a una nube de IA.** Un analizador propio de reglas entiende la frase. Se puede comprobar frase por frase y no inventa una dosis.",
   "**Citar, no opinar.** Los avisos entre medicinas muestran la frase de la etiqueta oficial y su enlace.",
   "**Aprender los olvidos en el teléfono** y explicar por qué avisa dos veces.",
   "**Calidad a la vista.** El tablero público muestra cada medida y también lo que no se ha medido."])

# ---------------------------------------------------------------- 3
W.h(1, "3. Ingeniería del sistema")
W.h(2, "3.1 Usuarios")
P("Los perfiles son hipótesis: salen de la literatura y del análisis del problema, no de entrevistas.")
T(("Usuario", "Necesidad", "Respuesta del producto"), [
    ("Persona con tratamiento largo", "Saber qué toca ahora sin pensar", "Una sola acción principal, letra grande, voz"),
    ("Familiar que ayuda", "Dejar todo listo y ver cómo va", "Pastillero, enlace del día, ficha de emergencia"),
    ("Médico o farmacéutico", "Saber qué se tomó de verdad", "Reporte de adherencia y archivo clínico estándar"),
], (4.6, 5.6, 6.8), "Usuarios y necesidades")
F(fig("casos-de-uso"), "Casos de uso principales", 15.5)
W.h(2, "3.2 Requisitos")
pr = Counter(r["prioridad"] for r in d.requisitos)
P(f"Se especificaron {len(d.requisitos)} requisitos según ISO/IEC/IEEE 29148 {{29148}}: {sum(r['id'].startswith('RF') for r in d.requisitos)} funcionales y {sum(r['id'].startswith('RNF') for r in d.requisitos)} no funcionales. Se priorizaron con MoSCoW: {pr['M']} deben estar, {pr['S']} deberían y {pr['C']} podrían. Cada uno tiene criterios que una prueba puede decidir. La lista completa está en el anexo A.")
ej = next(r for r in d.requisitos if r["id"] == "RF-32")
W.recuadro([f"**Ejemplo. {ej['id']}: {ej['nombre']}**"] + [x for x in ej["criterios"]] + [f"*Pruebas que lo vigilan:* {len(ej['pruebas'])}. *Característica:* {ej['caracteristica']}."])
W.h(2, "3.3 Arquitectura")
P("El sistema se divide en capas. Las reglas no conocen el teléfono, la base de datos ni las pantallas. Así, la misma regla se prueba sin un teléfono y corre igual en Android y en la web.")
F(fig("arquitectura"), "Capas del sistema. Las flechas indican quién usa a quién", 15.5)
T(("Decisión", "Alternativa", "Motivo", "Costo aceptado"), [
    ("Todo en el dispositivo", "Cuenta y servidor", "Privacidad, funciona sin internet", "No hay acceso desde dos teléfonos"),
    ("Medi con reglas propias", "Modelo de lenguaje en la nube", "Comprobable; no inventa una dosis", "No hay conversación libre"),
    ("Estimar olvidos con regresión bayesiana {mackay}", "Red neuronal", "Aprende con pocas dosis y explica sus motivos", "Menor precisión posible"),
    ("Leer cajas con Tesseract {smith} en el dispositivo", "API de visión", "La foto no se envía", "Solo en la web"),
    ("Aceptar solo nombres del catálogo RxNorm {nelson}", "Mostrar el texto leído", "Una palabra mal leída nunca es una medicina", "Otras se escriben a mano"),
    ("Puerta de calidad propia", "SonarQube, Stryker", "Mide cada capa y se prueba a sí misma", "Hay que mantenerla"),
], (4.6, 3.6, 5, 3.8), "Decisiones de arquitectura", tamano=8.5)
W.h(2, "3.4 De una frase a un tratamiento")
P("La voz es la entrada más cómoda y también la más riesgosa: una palabra mal oída puede cambiar una dosis. Por eso Medi nunca guarda antes del «sí» y, ante una duda, pregunta solo lo que falta.")
F(fig("medi"), "Recorrido de una frase hasta que se guarda", 15.5)
W.h(2, "3.5 Datos")
P("En el teléfono se usa SQLite con migraciones numeradas; en el navegador, el almacenamiento local. Los dos cumplen el mismo contrato y pasan la misma batería de pruebas.")
F(fig("datos"), "Datos principales", 14)
P("El catálogo se construye con un proceso repetible desde RxNorm, openFDA {openfda} y la colección C3PI {c3pi}: 105 principios activos, 612 etiquetas, 1 328 menciones y 1 589 pastillas con foto. El proceso comprueba un contrato de datos y genera una huella SHA-256 que una prueba vuelve a verificar.")
W.h(2, "3.6 Despliegue y tecnología")
F(fig("despliegue"), "Qué corre en cada lugar y qué información viaja", 15.5)
T(("Parte", "Tecnología"), [("Aplicación", "React Native 0.88, Expo SDK 58, TypeScript 6 estricto"), ("Datos", "SQLite y almacenamiento del navegador"), ("Imagen y voz", "Tesseract.js, visión propia en CIELAB, reconocimiento de voz del dispositivo"),
                         ("Publicación", "Vercel para la web; paquete de Android generado en GitHub Actions"), ("Pruebas", "node:test, fast-check, Playwright, axe-core, motor propio de mutación")], (4, 13), "Tecnología usada")
co = Q["codigo"]
P(f"El código tiene {n(sum(x['lineas'] for x in co['capas']), decimales=0)} líneas sin contar comentarios ni espacios, en {sum(x['archivos'] for x in co['capas'])} archivos. La función más compleja de la lógica tiene una complejidad ciclomática de {valor('MA-4')}.")

# ---------------------------------------------------------------- 4
W.h(1, "4. Modelo de calidad")
P("Se eligió ISO/IEC 25010:2023 {25010} como modelo principal porque el daño posible viene del **producto**. CMMI {cmmi} evalúa el proceso de una organización y se usa como guía para ordenar el trabajo. La evaluación sigue los pasos de ISO/IEC 25040 {25040}: definir metas, medir y decidir.")
T(("Modelo o norma", "Qué aporta", "Dónde se aplica"), [
    ("ISO/IEC 25010:2023", "Nueve características del producto", "Medidas y metas de este capítulo"), ("ISO/IEC 25040:2024", "Proceso de evaluación", "Pasos de la puerta de calidad"),
    ("IEEE 730 {730}", "Plan de aseguramiento", "Roles, controles y auditorías"), ("ISO/IEC/IEEE 29119 {29119}", "Técnicas y documentos de prueba", "Plan e informe de pruebas"),
    ("IEEE 1044 {1044}", "Clasificación de anomalías", "Registro de defectos"), ("ISO 14971 {14971}", "Gestión del riesgo", "Análisis de riesgos para la persona"),
    ("WCAG 2.2 {wcag}", "Accesibilidad", "Nivel AA como meta"), ("CMMI V3.0", "Madurez del proceso", "Autoevaluación, no oficial"),
], (4.6, 5.6, 6.8), "Normas usadas como guía. Usarlas como guía no equivale a estar certificado")
W.h(2, "4.1 Medidas, metas y resultados")
P(f"Cada medida tiene una fórmula y una fuente. Se cumplen {sum(x['cumple'] for x in Q['modelo'])} de {len(Q['modelo'])}. Todos los valores salen de una ejecución de `npm run quality`; ninguno se escribió a mano.".replace("`", ""))
filas, antes = [], None
for x in Q["modelo"]:
    filas.append((f"**{x['caracteristica']}**" if x["caracteristica"] != antes else "", x["id"], x["nombre"], f"{'≥' if x['op'] == '>=' else '≤'} {n(x['meta'])}", valor(x["id"]), "Sí" if x["cumple"] else "**No**"))
    antes = x["caracteristica"]
T(("Característica", "Id.", "Medida", "Meta", "Resultado", "Cumple"), filas, (3.6, 1.3, 6.3, 1.6, 2.6, 1.6), "Modelo de calidad del producto", tamano=8.5, alinear="lclccc", cebra=False)
W.h(2, "4.2 Madurez del proceso")
P("Es una autoevaluación con las áreas de práctica de CMMI V3.0. El nivel solo lo otorga un evaluador certificado.")
T(("Área de práctica", "Estado", "Qué falta"), [
    ("Requisitos (RDM)", "En parte", "Validarlos con usuarios reales"), ("Planificación (PLAN)", "En parte", "Cronograma con fechas"), ("Estimación (EST)", "**No se cumple**", "Registrar horas estimadas y reales"),
    ("Aseguramiento de la calidad (PQA)", "En parte", "Auditor distinto de quien desarrolla"), ("Configuración (CM)", "En parte", "Aprobación obligatoria antes de unir a main"), ("Solución técnica (TS)", "Se cumple", ""),
    ("Integración del producto (PI)", "Se cumple", ""), ("Verificación y validación (VV)", "En parte", "Personas y teléfonos reales"), ("Revisión entre pares (PR)", "**No se cumple**", "Registros de revisión del equipo"),
    ("Análisis de causas (CAR)", "Se cumple", ""), ("Riesgos (RSK)", "En parte", "Datos de campo"), ("Análisis de decisiones (DAR)", "Se cumple", ""),
], (6.6, 3.4, 7), "Autoevaluación del proceso")
P("Lo técnico está más maduro que lo organizativo. Las dos prácticas ausentes dependen del equipo y no se pueden reconstruir después: inventar horas o actas les quitaría todo valor.")

# ---------------------------------------------------------------- 5
W.h(1, "5. Proceso de aseguramiento de la calidad")
F(fig("pdca"), "Ciclo de mejora aplicado en cada versión", 15.5)
W.h(2, "5.1 La puerta de calidad")
P("Un comando ejecuta todas las comprobaciones, calcula el modelo y decide. La decisión sale de códigos de salida y resultados contados, nunca del texto que imprime una herramienta. Si falta evidencia, la meta no se cumple.")
F(fig("puerta"), "De un cambio a la decisión de publicar", 16)
T(("Comprobación", "Herramienta", "Detiene la publicación si"), [
    ("Tipos", "TypeScript estricto", "hay un error"), ("Análisis estático", "ESLint con reglas de tipos", "hay un hallazgo"), ("Pruebas unitarias y de contrato", "node:test, fast-check, ajv", "una falla"),
    ("Cobertura", "V8", "la peor capa tiene menos de 90 % de ramas"), ("Defectos inyectados", "Motor propio de mutación", "la peor capa detecta menos de 85 %"),
    ("Fallos sembrados", "Copia con un fallo grave", "la propia puerta deja pasar uno"), ("Punta a punta", "Playwright, tres corridas sin reintentos", "una falla en cualquiera"),
    ("Accesibilidad", "axe-core", "hay un hallazgo"), ("Dependencias", "npm audit", "hay una vulnerabilidad de cualquier nivel"), ("Trazabilidad", "La propia puerta", "falta o sobra una prueba"),
], (5, 5.6, 6.4), "Herramientas de calidad y su criterio")
W.h(2, "5.2 Por qué no se usa un promedio")
P("La versión 1.1.0 usaba un puntaje ponderado y obtuvo 100 de 100. Aun así, una medicina registrada por la noche nacía con dosis perdidas, y ninguna prueba revisaba los avisos ni el almacenamiento. Un promedio tapa lo que falta. El análisis de los cinco porqués quedó así:")
B(["¿Por qué no se detectó? Ninguna prueba registraba una medicina después de su primera hora.", "¿Por qué no había esa prueba? El requisito no decía qué pasa en ese caso.", "¿Por qué nadie notó el vacío? La cobertura marcaba 100 % y parecía suficiente.",
   "¿Por qué engañó la cobertura? Solo medía la carpeta de reglas.", "¿Por qué se aceptó ese alcance? El veredicto era un promedio."], numerada=True)
P("La corrección cambió el proceso, no solo el código: metas que se cumplen todas, medición de la peor capa y una puerta que se prueba a sí misma.")
W.h(2, "5.3 Plan de aseguramiento")
P("El plan sigue los temas de IEEE 730: qué se controla, quién, cuándo y qué pasa si algo no cumple. Se distingue entre **prevenir** (requisitos con criterio, tipos estrictos, análisis de riesgos), **evaluar** (pruebas, mediciones, revisiones) y **corregir** (defecto con causa y una prueba que lo vigila).")
T(("Control", "Momento", "Evidencia", "Si no cumple"), [
    ("Revisión del requisito", "Antes de programar", "Criterio que una prueba puede decidir", "No se programa"),
    ("Análisis de riesgo", "En cada función que toca una dosis", "Severidad, ocurrencia, detección y control", "Se diseña otro control"),
    ("Análisis estático y tipos", "En cada cambio", "Cero hallazgos", "No se une el cambio"),
    ("Pruebas por técnica y característica", "En cada envío, en GitHub Actions", "Tabla de resultados en la página de la ejecución", "Se bloquea la puerta"),
    ("Mutación y siembra de fallos", "Cuando cambian el código o las pruebas", "Porcentaje por capa y lista de fallos", "Se escribe la prueba que falta"),
    ("Puerta completa", "Antes de publicar", "Informe, matriz, defectos y tablero generados", "No se publica"),
    ("Prueba de humo", "Después de publicar", "Cuatro recorridos en la dirección real", "Se vuelve a la versión anterior"),
    ("Auditoría cruzada", "Antes de cerrar la versión", "Paquetes PT-1 y PT-2, firmados", "La versión no se cierra"),
], (4, 4, 5, 4), "Controles del plan de aseguramiento", tamano=8.5)
W.h(2, "5.4 De un objetivo a una medida")
P("Las medidas no se eligieron por ser fáciles de obtener. Se llegó a ellas con el método objetivo, pregunta, métrica (GQM).")
T(("Objetivo", "Pregunta", "Métrica", "Resultado"), [
    ("Que la persona no pierda ni repita una dosis", "¿El calendario es exacto?", "Dosis en su hora exacta / generadas", valor("FS-3")),
    ("", "¿Las acciones riesgosas están protegidas?", "Protegidas / riesgosas", valor("IC-4")),
    ("Que las pruebas sirvan", "¿Notan un cambio en el código?", "Defectos detectados / inyectados, peor capa", valor("MA-2")),
    ("", "¿La puerta nota un producto roto?", "Fallos rechazados / sembrados", valor("MA-5")),
    ("Que cualquiera pueda usarla", "¿Las pantallas cumplen WCAG 2.2 AA?", "Revisiones sin hallazgos / revisiones", valor("IC-2")),
    ("Que los datos sigan siendo de la persona", "¿Sale algo del dispositivo?", "Peticiones a otros servidores", valor("SE-1")),
    ("Que el código se pueda mantener", "¿Hay funciones difíciles de entender?", "Complejidad ciclomática máxima", valor("MA-4")),
], (4.6, 4.8, 5, 2.6), "Método GQM aplicado a MediFácil", tamano=8.5, alinear="lllc")
W.h(2, "5.5 Configuración e integración continua")
P("Cada cambio se guarda en Git con su motivo y las dependencias tienen versión fija. En cada envío, GitHub Actions repite las comprobaciones en máquinas limpias. La página de cada ejecución muestra el resultado en una tabla.")
T(("Flujo", "Cuándo", "Qué comprueba"), [
    ("Calidad", "Cada envío y solicitud de cambio", "Análisis estático; unitarias en Linux, Windows y macOS; dependencias; accesibilidad, seguridad, rendimiento, fiabilidad y protección por separado; al final, la puerta"),
    ("Probar las pruebas", "Al cambiar código o pruebas, y cada semana", "Defectos inyectados en nueve capas a la vez y fallos graves en seis máquinas"),
    ("Android", "Al cambiar la aplicación", "Compila el paquete; falla si pide un permiso no previsto"),
    ("Lanzador de Windows", "Al cambiar el menú, y cada semana", "El menú de pruebas en un Windows limpio, sin Node.js ni Git"),
    ("CodeQL", "Al cambiar el código, y cada semana", "Vulnerabilidades: sigue los datos desde que entran hasta que se usan"),
    ("Versión publicada", "Cada día", "Pruebas de humo sobre la dirección real"),
], (3.6, 4.6, 8.8), "Flujos de integración continua", tamano=8.5)
W.h(2, "5.6 Menú de pruebas para cualquier PC")
P("El archivo MediFacil.bat abre un menú con todas las pruebas, agrupadas por técnica y por característica de ISO/IEC 25010. Si la PC no tiene nada instalado, descarga una versión portátil de Node.js, comprueba su huella SHA-256, instala las dependencias con versión fija y el navegador de las pruebas. No necesita permisos de administrador. Copiado solo en otra PC, también descarga el proyecto. Así, el docente puede repetir cualquier resultado de este informe.")
F([FIG / "menu.png"], "Menú de pruebas. A la derecha, la duración aproximada y la medida que comprueba cada opción", 11.3)
F([CAP / "tablero.png"], "Tablero de calidad publicado, que se genera con los resultados de la puerta", 12.4)

# ---------------------------------------------------------------- 6
W.h(1, "6. Pruebas")
F(fig("uve"), "Cada nivel de la construcción tiene su verificación", 14.5)
W.h(2, "6.1 Niveles y cantidad")
F(fig("niveles"), "Cantidad de comprobaciones por nivel", 14)
W.h(2, "6.2 Técnicas de diseño")
T(("Técnica (29119-4)", "Ejemplo en MediFácil", "Prueba"), [
    ("Partición de equivalencia", "Hora válida, mal escrita y fuera de rango", "TC-01 a TC-05"), ("Valores límite", "60 minutos exactos es pendiente; un milisegundo más es perdida", "TC-108"),
    ("Tabla de decisión", "Permiso, alarma exacta y preguntar", "TC-163"), ("Transición de estados", "Pendiente, tomada, deshecha, pendiente", "TC-63 a TC-66"),
    ("Basadas en propiedades", "Miles de textos al azar: nunca hay un error ni un dato inventado", "TC-314"), ("De contrato", "El mismo conjunto para SQLite y el navegador; FHIR contra su esquema oficial", "TC-139 a TC-157, TC-237"),
    ("Inyección de fallos del entorno", "Sin red, almacenamiento lleno, datos dañados", "E2E-46 a E2E-48"), ("Escenarios", "De la bienvenida a la primera medicina en 7 toques o menos", "E2E-01"),
    ("Volumen", "Un año de historial: 8 760 dosis", "E2E-53"), ("Seguridad", "Código en un nombre, archivo ajeno, petición no permitida", "E2E-49 a E2E-51"),
], (4.8, 8.6, 3.6), "Técnicas de prueba aplicadas")
W.h(2, "6.3 Cobertura y tamaño de cada capa")
cob = {x["capa"]: x for x in Q["cobertura"]}
mut_ = {x["name"]: x for x in m2["porCapa"]}
T(("Capa", "Archivos", "Líneas", "Cobertura de líneas", "Cobertura de ramas", "Defectos notados"), [(CAPAS[x["capa"]], x["archivos"], n(x["lineas"], decimales=0), f"{n(cob[x['capa']]['lineas'])} %", f"{n(cob[x['capa']]['ramas'])} %", f"{n(mut_[x['capa']]['score'])} %" if x["capa"] in mut_ else "") for x in Q["codigo"]["capas"] if x["capa"] in cob], (4.6, 2, 2, 2.9, 2.8, 2.7), "Medidas internas por capa. Las pantallas se verifican de punta a punta", alinear="lccccc")
W.h(2, "6.4 ¿Las pruebas notan un defecto?")
P(f"La cobertura dice qué código se ejecutó, no si una prueba notaría un error en él. Varios estudios encuentran que una cobertura alta no asegura pruebas eficaces {{inoz,chekam}} y que hay código ejecutado que ninguna prueba comprueba de verdad {{nieder,vera}}. Por eso se usan pruebas de mutación {{jia}}: un programa cambia el código en un solo punto, por ejemplo un «menor» por un «menor o igual», y alguna prueba debe fallar. Los defectos artificiales se relacionan con los reales {{just}}.")
P(f"Se inyectaron {n(m2['total'], decimales=0)} defectos, uno por uno, y las pruebas detectaron {n(m2['detectados'], decimales=0)} ({n(m2['porcentaje'])} %). La peor capa llega a {n(peor2)} %.")
F(fig("mutacion-capas"), "Defectos inyectados que detectan las pruebas, por capa", 14)
W.recuadro(["**Un hallazgo de este proyecto.** La primera medición de la versión 2.0.0 encontró que las pruebas del asistente detectaban solo el 61,8 % de los defectos y las de imagen el 62,0 %, con más de 90 % de cobertura en las dos. Se escribieron 38 pruebas a partir de cada defecto no detectado (DEF-53). Sin la mutación, el 90 % de cobertura habría parecido suficiente."])
W.h(2, "6.5 ¿La puerta nota un producto roto?")
P(f"Se sembraron {s2['total']} fallos graves en una copia del producto, uno por uno: por ejemplo, que el aviso se calcule y nunca se envíe al teléfono, o que los datos salgan a otro servidor. Cada copia pasó por la puerta completa. La 2.0.0 rechazó {s2['detectados']} de {s2['total']}; la 1.1.0, {s1['detectados']} de {s1['total']}.")
F(fig("versiones"), "La puerta que decía «100 de 100» frente a la actual. Los fallos sembrados de cada versión se adaptaron a su código", 14)
P("**Límite.** Los fallos los eligió quien conoce el código. Muestran que la puerta rechaza esos, no cualquiera. En la primera ronda de la 2.0.0 pasaron 2 (DEF-45) y hubo que corregir la puerta.")
W.h(2, "6.6 Resultados de punta a punta, accesibilidad y rendimiento")
P(f"Las {E2E} pruebas de punta a punta usan la compilación de producción en un navegador real. Se ejecutan tres veces sin reintentos: una prueba que falla una vez se considera fallida. Además de su propia comprobación, cada una falla si hay un error en la consola o una petición a otro servidor.")
T(("Aspecto", "Meta", "Resultado"), [(d.medida[i]["nombre"], f"{'≥' if d.medida[i]['op'] == '>=' else '≤'} {n(d.medida[i]['meta'])} {d.medida[i]['unidad']}", valor(i)) for i in ("IC-1", "IC-5", "IC-2", "PE-1", "PE-2", "PE-3", "SE-1", "SE-2")], (9, 4, 4), "Resultados de uso, accesibilidad, rendimiento y seguridad", alinear="lcc")
P("La accesibilidad automática detecta solo una parte de los problemas. Falta probar con lectores de pantalla en teléfonos y con personas, así que se declara conformidad **parcial** con WCAG 2.2 AA.")
W.h(2, "6.7 Android")
av = d.avisos
P(f"El paquete generado por la integración continua se instaló en un emulador con {av['equipo']}. Se midió la hora programada de cada aviso y la hora en que el sistema lo entregó, en cinco condiciones. Llegaron a tiempo {av['aTiempo']} de {av['total']}; el mayor retraso fue de {n(av['maximoMs'] / 1000)} segundos.")
F(fig("android"), "Retraso de cada aviso en el emulador, por condición", 14)
P("**Límite.** Un emulador usa Android sin cambios de fabricante. Samsung, Xiaomi u otros pueden cerrar aplicaciones para ahorrar batería, y sin el permiso de alarma exacta el sistema puede retrasar el aviso {android}. El protocolo para tres teléfonos reales está listo y pendiente. En iPhone la aplicación no se ha ejecutado.")

# ---------------------------------------------------------------- 7
W.h(1, "7. Defectos y análisis de causas")
sev, causa = Counter(x["severidad"] for x in d.defectos), Counter(x["causa"] for x in d.defectos).most_common()
P(f"Se registraron {len(d.defectos)} defectos, clasificados según IEEE 1044 por severidad, causa, origen y característica afectada: " + ", ".join(f"{v} de severidad {k.lower()}" for k, v in sev.most_common()) + ". Cada uno tiene una prueba que falla si vuelve a aparecer.")
F(fig("pareto"), "Defectos por causa, con su porcentaje acumulado", 13.5)
F(fig("como-se-hallo"), "Cómo se encontró cada defecto", 13.5)
P(f"La causa más frecuente es «{causa[0][0].lower()}», con {causa[0][1]}. Las pruebas automáticas no los encontraron todos: la siembra de fallos, los experimentos y el uso en el emulador hallaron defectos que las demás técnicas dejaron pasar.")
elegidos = ("DEF-18", "DEF-43", "DEF-45", "DEF-47", "DEF-52", "DEF-53")
T(("Id.", "Hallazgo", "Corrección", "Prueba"), [(x["id"], x["hallazgo"], x["correccion"], ", ".join(x["verificadoPor"][:2]) + (" y más" if len(x["verificadoPor"]) > 2 else "")) for x in d.defectos if x["id"] in elegidos], (1.7, 7, 5.6, 2.7), "Seis defectos representativos. El registro completo está en el anexo B", tamano=8.5)
P("No se registraron horas de trabajo, así que no se calcula el costo de la calidad en dinero: sería una cifra inventada.")

# ---------------------------------------------------------------- 8
W.h(1, "8. Riesgos, seguridad y privacidad")
P(f"Se analizaron {len(d.riesgos)} modos de falla con el ciclo de ISO 14971. El número de prioridad multiplica severidad, ocurrencia y detección, de 1 a 5 cada una. Son valores de juicio, no estadísticas.")
F(fig("riesgos"), "Prioridad de cada riesgo antes y después de sus controles", 13.5)
T(("Id.", "Riesgo", "Control", "Antes", "Después"), [(x["id"], x["riesgo"], x["control"], x["npr"], x["nprResidual"]) for x in d.riesgos], (1.4, 5.6, 6.8, 1.5, 1.7), "Riesgos y controles", tamano=8.5, alinear="lllcc")
W.h(2, "8.1 Seguridad")
P("Se modelaron las amenazas con STRIDE y se revisaron los grupos de OWASP MASVS {masvs}. El navegador bloquea cualquier petición a otro servidor, cada prueba de punta a punta falla si ocurre una, y un archivo de copia manipulado se rechaza completo. Los datos no tienen un cifrado propio: los protege el cifrado del sistema, y esa mejora está anotada.")
P("Los datos salen del teléfono solo en tres casos, y los inicia la persona: comparte un archivo, toca «Buscar ahora» y viaja el nombre de una medicina, o acepta el servicio de voz del fabricante. Con ese diseño el equipo no guarda datos personales, lo que reduce las obligaciones de la Ley 29733 {ley}, aunque no reemplaza una revisión legal.")

# ---------------------------------------------------------------- 9
W.h(1, "9. Experimentos")
P("Cada función que decide algo se evaluó con un experimento que se repite con un comando y una semilla fija. Los intervalos son del 95 %.")
W.h(2, "9.1 Voz")
vc, vb = d.voz["clean"], d.voz_ciega
P(f"En el conjunto con el que se ajustó el analizador, Medi entendió exacto {pct(vc['exact']['value'])} ({rango(vc['exact'])}). Esa cifra es optimista. En 48 frases nuevas, la primera vez, acertó **87,5 %** (75,3 a 94,1 %) y propuso algo distinto en 2,1 %. La figura muestra qué pasa cuando se cambian palabras a propósito.")
F(fig("voz"), "Frases entendidas según las palabras mal oídas", 13.5)
P("Son frases escritas por el equipo, no grabaciones de personas mayores. Con mucho ruido Medi acierta menos, pero casi siempre pregunta en lugar de equivocarse, y nada se guarda sin el «sí».")
W.h(2, "9.2 Pastillas")
pa = d.pastillas
P(f"Se usaron fotos de consumidores de la colección C3PI. La apariencia sola señala la pastilla correcta en primer lugar en {pct(pa['byLook']['top1']['value'])} de los casos; con el código impreso, en {pct(pa['withCode']['top1']['value'])}.")
F(fig("pastillas"), "Acierto al reconocer una pastilla, con su intervalo de confianza", 13.5)
P("**Lectura.** La apariencia no alcanza para identificar una pastilla. Por eso la aplicación pide el código, muestra varias opciones y nunca afirma que es la de la persona. Las pastillas son del mercado de Estados Unidos.")
W.h(2, "9.3 Cajas, etiquetas y olvidos")
P("De 190 imágenes oficiales de cajas, la medicina correcta se lee en 92,6 % (88,0 a 95,6 %) y ninguna vez se propuso otra. Son imágenes planas, no fotos tomadas con la mano.")
P("La estimación de olvidos aprende de cada persona en su teléfono. Con 400 pacientes **simulados** ordena mejor que usar solo la tasa de la persona. La mejora es pequeña y no dice nada todavía sobre pacientes reales.")
F(fig("olvidos"), "Capacidad de ordenar las dosis por riesgo de olvido, con datos simulados", 13.5)

# ---------------------------------------------------------------- 10
W.h(1, "10. Equipo y responsabilidades")
T(("Integrante", "Rol", "Responde por"), [
    ("Lopez Arela, Ower Frank", "Líder de calidad y desarrollo de la 2.0", "Plan, modelo, puerta, arquitectura, experimentos y despliegue"), ("Zegarra Puma, Mauricio Eduardo", "Configuración y producto", "Repositorio, versión 1.1.0 que sirvió de base, aprobación de cambios"),
    ("Cari Quispe, Juan Manuel", "Pruebas en dispositivos", "Protocolo de avisos en teléfonos reales"), ("Chura Monroy, Daniel Wilston", "Usabilidad y accesibilidad", "Prueba con personas y lista manual"), ("Phocco Tapia, Alejandro Josue", "Datos y requisitos", "Segunda lectura de reseñas y revisión de requisitos"),
], (5.4, 5, 6.6), "Roles del equipo")
T(("Actividad", "Ower", "Mauricio", "Juan M.", "Daniel", "Alejandro"), [
    ("Plan y modelo de calidad", "A, R", "C", "I", "I", "C"), ("Requisitos y criterios", "A", "C", "I", "C", "R"), ("Código y pruebas unitarias", "A, R", "C", "I", "I", "I"), ("Pruebas de punta a punta", "A, R", "C", "C", "I", "I"),
    ("Revisión antes de unir a main", "R", "A, R", "C", "I", "C"), ("Configuración y versiones", "C", "A, R", "I", "I", "I"), ("Pruebas en teléfonos reales", "A", "C", "R", "C", "I"), ("Prueba con personas", "A", "I", "C", "R", "C"),
    ("Datos y experimentos", "A, R", "I", "I", "C", "R"), ("Registro de defectos", "A, R", "C", "R", "R", "R"), ("Exposición", "R", "R", "R", "R", "R"),
], (5.6, 2.1, 2.4, 2.2, 2.2, 2.5), "Matriz RACI. R: lo hace. A: responde por el resultado. C: se le consulta. I: se le informa", alinear="lccccc")
P("La tabla siguiente indica quién responde por cada entregable, quién lo revisa y dónde está la evidencia. Responder por una parte es estudiarla, revisarla y defenderla ante el jurado; el historial de Git muestra, aparte, quién subió cada cambio.")
T(("Entregable", "Responde", "Revisa", "Evidencia"), [
    ("Caso, problema e impacto", "Ower Lopez", "Alejandro Phocco", "Capítulos 1 y 2"), ("Requisitos y criterios de aceptación", "Alejandro Phocco", "Ower Lopez", "docs/calidad/03"),
    ("Modelo ISO/IEC 25010 y plan", "Ower Lopez", "Mauricio Zegarra", "docs/calidad/01 y 02"), ("Proceso, CMMI y configuración", "Mauricio Zegarra", "Ower Lopez", "docs/calidad/09 y 15"),
    ("Técnicas y plan de pruebas", "Daniel Chura", "Ower Lopez", "docs/calidad/05 y 12"), ("Puerta de calidad y fallos sembrados", "Ower Lopez", "Mauricio Zegarra", "quality/resultados"),
    ("Registro de defectos", "Daniel Chura", "Ower Lopez", "quality/defectos.json"), ("Riesgos para la persona", "Juan Manuel Cari", "Ower Lopez", "quality/riesgos.json"),
    ("Accesibilidad", "Daniel Chura", "Juan Manuel Cari", "docs/calidad/10"), ("Aplicación web y arquitectura", "Ower Lopez", "Mauricio Zegarra", "docs/arquitectura.md"),
    ("Aplicación en Android y avisos", "Juan Manuel Cari", "Ower Lopez", "docs/publicacion-android.md"), ("Versión 1.1.0 y repositorio", "Mauricio Zegarra", "Ower Lopez", "Confirmación 59d4b28"),
    ("Artículo", "Ower Lopez", "Mauricio Zegarra y Alejandro Phocco", "entregables/articulo"), ("Informe, diapositivas y video", "Ower Lopez", "Todo el equipo", "entregables"),
], (5.4, 3.4, 4.2, 4), "Trazabilidad de los entregables por integrante")
P("Cada integrante tiene un paquete de trabajo con pasos y un formato para registrar lo que vio, con su nombre y fecha. Un paquete sin registro firmado se considera pendiente.")
T(("Paquete", "Responsable", "Qué comprueba", "Estado"), [("PT-1", "Ower", "Auditoría de la puerta en una copia nueva", "Por registrar"), ("PT-2", "Mauricio", "Revisión del cambio y protección de main", "Por registrar"), ("PT-3", "Juan Manuel", "Avisos en teléfonos reales y voz", "Por registrar"),
    ("PT-4", "Daniel", "Prueba con personas, TalkBack y SUS", "Por registrar"), ("PT-5", "Alejandro", "Segunda lectura de reseñas y requisitos", "Por registrar")], (1.8, 3, 8.8, 3.4), "Paquetes de trabajo del equipo")

# ---------------------------------------------------------------- 11
W.h(1, "11. Certificación, viabilidad y límites")
W.h(2, "11.1 Camino a la certificación")
P("**MediFácil no está certificado.** El certificado que corresponde es el de calidad del producto software ISO/IEC 25000, que emite AENOR {aenor} después de la evaluación de un laboratorio acreditado. La característica más preparada es la mantenibilidad. Hay un precedente universitario: la Universidad de Cádiz certificó su producto EvalCOMIX-FLOASS en 2024.")
T(("Paso", "Estado"), [("Evidencia de mantenibilidad: capas, complejidad, cobertura, mutación", "Lista"), ("Registro de los cinco paquetes de trabajo", "Pendiente"), ("Versión 2.0.0 en la rama principal", "Lista"), ("Revisión de la versión 2.0.0 por otro integrante", "Pendiente"), ("Cotización del laboratorio", "Pendiente"), ("Consulta a DIGEMID sobre si califica como dispositivo médico", "Pendiente")], (12.5, 4.5), "Pasos hacia la certificación")
W.h(2, "11.2 Viabilidad")
P("La propuesta es que la persona no pague nunca y pague la institución que gana cuando el paciente cumple su tratamiento: una clínica, una aseguradora o una cadena de farmacias. Con **supuestos** de 57 359 soles para el primer año y 3 soles por paciente al mes, el punto de equilibrio sería de 1 594 pacientes activos. Son cifras para discutir: falta entrevistar a compradores.")
P("Para publicar en Google Play hace falta una cuenta de desarrollador; las cuentas personales nuevas deben hacer una prueba cerrada con 12 personas durante 14 días {play}. El paquete cumple los requisitos técnicos revisados y la guía está en el repositorio.")
W.h(2, "11.3 Límites")
B([f"**{x['que']}.** {x['por']}. {x['como']}." for x in Q["sinMedir"]])
B(["**Independencia.** Quien desarrolló también evaluó. Las auditorías cruzadas PT-1 y PT-2 están para corregirlo.", "**Un solo caso.** Los resultados describen este producto; no se generalizan a otros."])

# ---------------------------------------------------------------- 12
W.h(1, "12. Conclusiones")
B([f"Un puntaje perfecto no probaba calidad: la puerta que decía 100 de 100 rechazó {s1['detectados']} de {s1['total']} fallos graves. Cambiar el promedio por metas obligatorias y medir la peor capa llevó el resultado a {s2['detectados']} de {s2['total']}.",
   "La cobertura fue necesaria e insuficiente. Con más de 90 % de ramas ejecutadas, dos capas dejaban pasar cerca de cuatro de cada diez defectos inyectados.",
   "Ninguna técnica encontró todos los defectos. Las revisiones, las pruebas, la mutación, los experimentos y el emulador hallaron cosas distintas.",
   "Un modelo de calidad sirve cuando cada característica tiene una medida, una meta y una fuente, y cuando dice también lo que no se sabe.",
   "La privacidad y el funcionamiento sin internet no fueron un costo: simplificaron la arquitectura y redujeron los riesgos.",
   "El siguiente avance no es técnico. Faltan personas, teléfonos reales y un químico farmacéutico."], numerada=True)
W.h(2, "Recomendaciones")
B(["Registrar los cinco paquetes de trabajo y corregir lo que encuentren.", "Anotar horas estimadas y reales desde el próximo cambio.", "Probar con 5 a 8 personas mayores antes de agregar funciones nuevas.", "Archivar los datos y el código con un identificador permanente antes de enviar el artículo."])

W.h(1, "Declaración sobre el uso de inteligencia artificial")
P("El código, las pruebas, los textos y este informe se elaboraron con ayuda de un asistente de inteligencia artificial. El equipo es responsable del contenido y debe revisarlo antes de entregarlo. Las cifras provienen de ejecuciones que se pueden repetir, no de texto generado.")

# ---------------------------------------------------------------- anexos
ANEXO = lambda titulo: (W.salto(), W.h(1, titulo))
refs_aqui = C.lista()
W.h(1, "Referencias")
for i, texto, url in refs_aqui:
    p = W.p(f"[{i}]  {texto} [{url.replace('https://', '')}]({url})", size=9.5, despues=4)
    p.paragraph_format.left_indent, p.paragraph_format.first_line_indent = Cm(0.9), Cm(-0.9)
ANEXO("Anexo A. Requisitos y criterios de aceptación")
P(f"Prioridad: M, debe estar; S, debería; C, podría. Resultado de la última puerta: {sum(r['aceptado'] for r in d.requisitos)} de {len(d.requisitos)} aceptados.")
T(("Id.", "Requisito y criterios", "Prioridad", "Pruebas"), [(r["id"], f"**{r['nombre']}.** " + " ".join(r["criterios"]), r["prioridad"], len(r["pruebas"])) for r in d.requisitos], (1.7, 11.7, 1.8, 1.8), "Requisitos del producto", tamano=8, alinear="llcc")
ANEXO("Anexo B. Registro de defectos")
T(("Id.", "Severidad", "Causa", "Cómo se halló", "Hallazgo", "Versión"), [(x["id"], x["severidad"], x["causa"], x["origen"], x["hallazgo"], x["corregidoEn"]) for x in d.defectos], (1.6, 1.8, 2.1, 2.8, 7.1, 1.6), "Defectos registrados. Todos están cerrados" if all(x["estado"] == "Cerrado" for x in d.defectos) else "Defectos registrados", tamano=8)
ANEXO("Anexo C. Cómo repetir las mediciones")
P("Se necesita Node.js 22.13 o superior y unos 45 minutos de cómputo para la puerta completa.")
T(("Qué", "Comando"), [("Instalar", "npm ci"), ("Navegador de las pruebas", "npx playwright install chromium"), ("Puerta completa", "npm run quality"), ("Puerta rápida", "npm run quality:fast"), ("Todo, con un menú (Windows)", "MediFacil.bat"), ("Mostrar que la puerta rechaza un fallo", "MediFacil.bat romper S-08"),
                       ("Documentos y tablero", "npm run quality:docs"), ("Experimentos", "npm run research:voice, research:pills, research:ocr, research:risk"), ("Abrir la aplicación", "npm run web")], (7, 10), "Comandos")
P(f"Última medición: {Q['fecha'][:10]}, revisión {Q['commit']}, Node.js {Q['node']}. Los documentos completos de calidad están en la carpeta docs/calidad del [repositorio]({d.REPO}/tree/main/docs).")

W.propiedades("MediFácil: informe de proyecto final", "Calidad de Software, UNSA", "calidad de software; ISO/IEC 25010; pruebas; mutación")
if __name__ == "__main__":
    terminar([W.guardar(d.SALIDA / "informe/MediFacil-Informe-UNSA.docx")])
