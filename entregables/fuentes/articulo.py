"""Artículo en formato de conferencia IEEE (A4, dos columnas), en inglés y en español, con las mismas cifras.
Uso: python entregables/fuentes/articulo.py   ->  entregables/articulo/MediFacil-IEEE-EN.docx, -ES.docx y sus .pdf"""
import re
from collections import Counter

from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt

import datos as d
from graficas import ETAPA, tecnica
from referencias import Citas
from word import Documento, color, nodo, terminar

COLUMNA = 8.8
ROMANO = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"]
M = "http://schemas.openxmlformats.org/officeDocument/2006/math"


def espearman(a, b):
    def rangos(v):
        o = sorted(v)
        return [o.index(x) + (o.count(x) + 1) / 2 for x in v]
    x, y = rangos(a), rangos(b)
    mx, my = sum(x) / len(x), sum(y) / len(y)
    return sum((i - mx) * (j - my) for i, j in zip(x, y)) / (sum((i - mx) ** 2 for i in x) * sum((j - my) ** 2 for j in y)) ** 0.5


class Articulo(Documento):
    """Documento con los estilos de la plantilla de conferencia de IEEE."""
    def __init__(self, idioma):
        super().__init__(idioma, "Times New Roman", 10, 1.0)
        self.citar, self.seccion = Citas(), [0, 0]
        n = self.doc.styles["Normal"].paragraph_format
        n.space_after, n.alignment = Pt(3), WD_ALIGN_PARAGRAPH.JUSTIFY
        self.estilo_titulo(1, 10, "000000", 9, 4, negrita=False, versalitas=True, centrado=True)
        self.estilo_titulo(2, 10, "000000", 6, 3, negrita=False, cursiva=True)
        s = self.doc.sections[0]
        s.page_width, s.page_height = Cm(21), Cm(29.7)
        s.top_margin, s.bottom_margin, s.left_margin, s.right_margin = Cm(1.9), Cm(2.4), Cm(1.5), Cm(1.5)

    def columnas(self, cuantas):
        """Cambia el número de columnas desde aquí, sin cambiar de página."""
        pr = self.doc.add_section(WD_SECTION.CONTINUOUS)._sectPr
        for c in pr.findall(qn("w:cols")):
            pr.remove(c)
        pr.append(nodo("w:cols", num=cuantas, space=238))

    def titulo(self, nivel, texto, numerar=True):
        if nivel == 1 and numerar:
            self.seccion = [self.seccion[0] + 1, 0]
            texto = f"{ROMANO[self.seccion[0] - 1]}. {texto}"
        elif nivel == 2:
            self.seccion[1] += 1
            texto = f"{'ABCDEFGH'[self.seccion[1] - 1]}. {texto}"
        self.h(nivel, texto)

    def parrafo(self, texto, sangria=0.36, **k):
        return self.p(self.citar(texto), alinear="JUSTIFY", sangria=sangria, **k)

    def leyenda(self, clase, texto, tamano=8, arriba=False, alinear="JUSTIFY"):
        p = self.doc.add_paragraph(style="Caption")
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if arriba else WD_ALIGN_PARAGRAPH.JUSTIFY
        f = p.paragraph_format
        f.space_before, f.space_after, f.keep_with_next, f.line_spacing = Pt(8 if arriba else 3), Pt(4 if arriba else 9), arriba, 1
        self.cuenta[clase] = self.cuenta.get(clase, 0) + 1
        if arriba:
            p.add_run(self.t("TABLA ", "TABLE "))
            self.campo(p, "SEQ Table \\* ROMAN", ROMANO[self.cuenta[clase] - 1], size=tamano)
            p.add_run().add_break()
            p.add_run(texto).font.small_caps = True
        else:
            p.add_run("Fig. ")
            self.campo(p, "SEQ Figure \\* ARABIC", str(self.cuenta[clase]), size=tamano)
            self.enriquecer(p, ". " + texto, size=tamano)
        for r in p.runs:
            r.bold, r.italic, r.font.size, r.font.color.rgb = False, bool(r.italic), Pt(tamano), color("000000")

    def fig(self, nombre, texto, ancho=COLUMNA - 0.1, ancha=False):
        archivos = [d.CAPTURAS / f"{self.L}-{x}.png" for x in nombre] if isinstance(nombre, (list, tuple)) else d.FIGURAS / f"{self.L}-{nombre}.png"
        if ancha:
            self.columnas(1)
        self.figura(archivos, self.citar(texto), ancho, tamano=8)
        if ancha:
            self.columnas(2)

    def cuadro(self, cabecera, filas, anchos, texto, alinear=None, tamano=8):
        tabla = self.tabla(cabecera, filas, anchos, texto, tamano=tamano, relleno="FFFFFF", alinear=alinear, cebra=False)
        for fila in tabla.rows:
            for celda in fila.cells:
                p = celda.paragraphs[0]
                if p.alignment is None:
                    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        for celda in tabla.rows[0].cells:
            for r in celda.paragraphs[0].runs:
                r.font.color.rgb = color("000000")

    def ecuacion(self, partes, numero):
        """Ecuación editable de Word. partes: texto, o (base, subíndice)."""
        def m(nombre, *hijos, texto=None):
            e = OxmlElement("w:r").makeelement(f"{{{M}}}{nombre}", {}, {"m": M})
            e.extend(hijos)
            if texto is not None:
                e.text = texto
                e.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
            return e
        run = lambda x: m("r", m("t", texto=x))
        p = self.doc.add_paragraph()
        f = p.paragraph_format
        f.space_before, f.space_after = Pt(4), Pt(5)
        f.tab_stops.add_tab_stop(Cm(COLUMNA / 2), 1)
        f.tab_stops.add_tab_stop(Cm(COLUMNA), 2)
        p.add_run("\t")
        p._p.append(m("oMath", *[run(x) if isinstance(x, str) else m("sSub", m("e", run(x[0])), m("sub", run(x[1]))) for x in partes]))
        p.add_run(f"\t({numero})")


def escribir(L):
    W = Articulo(L)
    t, P, H, F, C = W.t, W.parrafo, W.titulo, W.fig, W.cuadro
    n = lambda v, k=1: d.num(v, L, k)
    p = lambda v, k=1: n(v, k) + t(" %", "%")
    ic = lambda x: d.rango(x, L)
    pc = lambda x: d.pct(x["value"], L)
    Q, s1, s2, s0 = d.puerta, d.sensibilidad_v1, d.sensibilidad, d.sensibilidad_primera
    m0, m2, av = d.cobertura_mutacion, Q["mutacion"], d.avisos
    antes, ramas = [x["porcentaje"] for x in m0["capas"]], [x["ramas"] for x in m0["capas"]]
    peor0, peor2 = min(antes), min(x["score"] for x in m2["porCapa"])
    rho = espearman(ramas, antes)
    comunes = {r["id"] for r in s1["resultados"]}
    ambas = sum(r["detectado"] for r in s2["resultados"] if r["id"] in comunes)
    tec = Counter(tecnica(x["origen"]) for x in d.defectos).most_common()
    pa, oc, rg, et = d.pastillas, d.cajas["summary"]["prepared"], d.riesgo["scenarios"]["reference"]["methods"], d.etiquetas

    # ------------------------------------------------------------ título y autores
    titulo = t("Poner a prueba la puerta de calidad: fallos sembrados y mutación por capa en una aplicación que recuerda medicinas",
               "Testing the Quality Gate: Seeded Faults and Per-Layer Mutation in a Medication Reminder App")
    W.p(titulo, alinear="CENTER", size=22, despues=10)
    W.p("Ower Frank Lopez Arela, Mauricio Eduardo Zegarra Puma, Juan Manuel Cari Quispe, Daniel Wilston Chura Monroy, Alejandro Josue Phocco Tapia", alinear="CENTER", size=11, despues=2)
    W.p(t("*Escuela Profesional de Ingeniería de Sistemas, Universidad Nacional de San Agustín de Arequipa*", "*School of Systems Engineering, Universidad Nacional de San Agustín de Arequipa*"), alinear="CENTER", despues=0)
    W.p(t("Arequipa, Perú. Correspondencia: olopeza@unsa.edu.pe", "Arequipa, Peru. Corresponding author: olopeza@unsa.edu.pe"), alinear="CENTER", despues=12)
    W.columnas(2)

    resumen = t(
        f"Una puerta de calidad decide si una versión se publica, pero pocas veces se comprueba si la puerta misma detecta un producto roto. Estudiamos esa pregunta en MediFácil, una aplicación web y Android que recuerda medicinas. Su versión 1.1.0 obtuvo 100 de 100 en su puerta; al sembrar {s1['total']} fallos graves, la puerta rechazó {s1['detectados']}. "
        f"La rediseñamos con metas que se cumplen todas, medición de la peor capa y siembra de fallos, y rechaza {s2['detectados']} de {s2['total']}, tras corregir dos puntos ciegos hallados en su primera ronda. Con cobertura de ramas de {n(min(ramas))} a {n(max(ramas))} % en nueve capas, las pruebas notaban entre {n(peor0)} y {n(max(antes))} % de {n(m0['total'], 0)} defectos inyectados; 38 pruebas escritas a partir de los que sobrevivieron llevaron la peor capa a {n(peor2)} %. "
        f"También evaluamos las funciones que deciden algo: entender órdenes por voz (87,5 % exactas en frases nuevas), reconocer pastillas ({pc(pa['byLook']['top1'])} por apariencia y {pc(pa['withCode']['top1'])} con el código) y leer cajas ({pc(oc['medicineRight'])}). No se probó con pacientes. El código, las pruebas y los datos son públicos.",
        f"A quality gate decides whether a version is released, yet teams seldom check whether the gate itself detects a broken product. We study that question in MediFácil, a web and Android app that reminds people to take their medicines. Version 1.1.0 scored 100 out of 100 in its gate; when we seeded {s1['total']} severe faults, the gate rejected {s1['detectados']}. "
        f"We redesigned it with targets that must all be met, measurement of the worst layer, and fault seeding. It now rejects {s2['detectados']} of {s2['total']}, after fixing two blind spots found in its first round. With branch coverage between {n(min(ramas))}% and {n(max(ramas))}% in nine layers, the tests noticed between {n(peor0)}% and {n(max(antes))}% of {n(m0['total'], 0)} injected defects; 38 tests written from the surviving ones raised the worst layer to {n(peor2)}%. "
        f"We also evaluate the functions that make decisions: understanding spoken commands (87.5% exact on new sentences), recognizing pills ({pc(pa['byLook']['top1'])} by appearance and {pc(pa['withCode']['top1'])} with the imprint), and reading boxes ({pc(oc['medicineRight'])}). The app was not tested with patients. Code, tests and data are public.")
    W.p(f"**{t('Resumen', 'Abstract')}—{resumen}**", alinear="JUSTIFY", size=9, despues=5)
    W.p(t("**Palabras clave—calidad de software, puerta de calidad, pruebas de mutación, siembra de fallos, ISO/IEC 25010, salud móvil, adherencia a medicinas**",
          "**Index Terms—software quality, quality gate, mutation testing, fault seeding, ISO/IEC 25010, mobile health, medication adherence**"), alinear="JUSTIFY", size=9, despues=6)

    # ------------------------------------------------------------ I
    H(1, t("Introducción", "Introduction"))
    P(t("En los países desarrollados, cerca de la mitad de las personas con enfermedades crónicas sigue su tratamiento a largo plazo {oms}. Las aplicaciones que recuerdan medicinas pueden ayudar {armitage,lanke}, pero también hacer daño: un aviso que no llega, o una dosis que se registra dos veces, afecta a la persona que confía en ellas. En ese dominio, publicar una versión es una decisión de seguridad.",
        "In developed countries, about half of the people with chronic diseases follow their long-term treatment {oms}. Apps that remind people of their medicines can help {armitage,lanke}, but they can also harm: a reminder that never arrives, or a dose logged twice, affects the person who trusts them. In this domain, releasing a version is a safety decision."))
    P(t("Esa decisión suele delegarse a una *puerta de calidad*: un conjunto de comprobaciones automáticas con umbrales. La puerta da confianza, y ahí está el riesgo. Si sus medidas no alcanzan una parte del producto, aprueba de todas formas. Se sabe que la cobertura no asegura pruebas eficaces {inoz,chekam} y que hay código ejecutado que ninguna prueba comprueba {nieder,vera}. Aquí se aplica la misma duda a la puerta completa.",
        "That decision is usually delegated to a *quality gate*: a set of automatic checks with thresholds. The gate gives confidence, and that is the risk. If its measures do not reach a part of the product, it approves anyway. It is known that coverage does not ensure effective tests {inoz,chekam} and that some executed code is not checked by any test {nieder,vera}. Here we apply the same doubt to the whole gate."))
    P(t("Este artículo estudia un caso real con cuatro preguntas:", "This paper studies a real case with four questions:"), despues=2)
    W.lista([
        t("**RQ1.** ¿Una puerta que informa un puntaje perfecto rechaza un producto con fallos graves?", "**RQ1.** Does a gate that reports a perfect score reject a product with severe faults?"),
        t("**RQ2.** ¿Qué oculta la cobertura de ramas sobre la capacidad de las pruebas de notar defectos, capa por capa?", "**RQ2.** What does branch coverage hide about the ability of the tests to notice defects, layer by layer?"),
        t("**RQ3.** ¿Qué técnicas encontraron los defectos del proyecto?", "**RQ3.** Which techniques found the defects of the project?"),
        t("**RQ4.** ¿Con qué acierto deciden las funciones que interpretan voz, imágenes e historial?", "**RQ4.** How accurate are the functions that interpret speech, images and history?"),
    ])
    P(t("Los aportes son: (i) un método barato para auditar una puerta de calidad con fallos sembrados; (ii) evidencia, en nueve capas, de la distancia entre cobertura y detección de defectos; (iii) una regla de decisión basada en la peor capa y no en un promedio; y (iv) un producto abierto, con sus datos y sus resultados desfavorables, que otros pueden repetir {repo}.",
        "The contributions are: (i) an inexpensive method to audit a quality gate with seeded faults; (ii) evidence, in nine layers, of the distance between coverage and defect detection; (iii) a decision rule based on the worst layer and not on an average; and (iv) an open product, with its data and its unfavorable results, that others can repeat {repo}."))

    # ------------------------------------------------------------ II
    H(1, t("Trabajo relacionado", "Related Work"))
    P(t("**Eficacia de las pruebas.** Inozemtseva y Holmes {inoz} encontraron que la correlación entre cobertura y eficacia es de baja a moderada cuando se controla el tamaño del conjunto de pruebas. Chekam y otros {chekam} hallaron que la mutación fuerte revela más fallos que las coberturas de sentencias y ramas. Just y otros {just} mostraron que la detección de mutantes se relaciona con la de fallos reales. Jia y Harman {jia} resumen la técnica. Los métodos «seudoprobados», que se ejecutan sin que ninguna prueba note si se vacían, aparecen incluso en proyectos maduros {nieder,vera}. Nuestro estudio lleva esa idea del método a la puerta: qué partes del producto podrían romperse sin que cambie la decisión de publicar.",
        "**Test effectiveness.** Inozemtseva and Holmes {inoz} found that the correlation between coverage and effectiveness is low to moderate when the size of the test suite is controlled. Chekam et al. {chekam} found that strong mutation reveals more faults than statement and branch coverage. Just et al. {just} showed that mutant detection is related to the detection of real faults. Jia and Harman {jia} survey the technique. “Pseudo-tested” methods, which are executed while no test notices if they are emptied, appear even in mature projects {nieder,vera}. Our study takes that idea from the method to the gate: which parts of the product could break without changing the release decision."))
    P(t("**Aplicaciones de medicinas.** Los ensayos reunidos en revisiones sistemáticas informan mejoras de la adherencia, con estudios de calidad y duración desiguales {armitage,lanke}. Las aplicaciones que revisan interacciones varían mucho en calidad {shen,bhatta}, y 19 de 24 aplicaciones populares compartían datos de usuarios {grundy}. Esos trabajos evalúan el producto desde fuera. Aquí se estudia cómo se decide, desde dentro, que una versión es aceptable.",
        "**Medication apps.** The trials gathered in systematic reviews report improvements in adherence, with studies of uneven quality and duration {armitage,lanke}. Apps that check interactions differ widely in quality {shen,bhatta}, and 19 of 24 popular apps shared user data {grundy}. Those works evaluate the product from the outside. Here we study how the decision that a version is acceptable is made from the inside."))
    P(t("**Modelos de calidad.** ISO/IEC 25010 {25010} define nueve características del producto e ISO/IEC 25040 {25040}, el proceso de evaluación. Los umbrales, y la comprobación de que la evaluación detecta un producto defectuoso, quedan a cargo de quien evalúa; ese último paso es el que se agrega.",
        "**Quality models.** ISO/IEC 25010 {25010} defines nine product characteristics and ISO/IEC 25040 {25040} the evaluation process. The thresholds, and the check that the evaluation detects a defective product, are left to the evaluator; that last step is the one we add."))

    # ------------------------------------------------------------ III
    H(1, t("El sistema", "The System"))
    P(t("MediFácil registra tratamientos, avisa cada dosis, guarda lo que se tomó y produce un reporte para el médico. Está escrito en TypeScript con React Native y se publica en la web y como paquete de Android. Todo corre en el dispositivo: no hay cuenta ni servidor que guarde datos. La Fig. 1 muestra cuatro pantallas y la Fig. 2, las capas.",
        "MediFácil registers treatments, reminds each dose, records what was taken and produces a report for the physician. It is written in TypeScript with React Native and is released on the web and as an Android package. Everything runs on the device: there is no account and no server that stores data. Fig. 1 shows four screens and Fig. 2 the layers."))
    P(t("Tres decisiones importan para este estudio. Primero, las reglas y los adaptadores se prueban sin un teléfono, porque el módulo del sistema se recibe como parámetro. Segundo, el asistente entiende las frases con reglas propias, no con un modelo en la nube: el tratamiento no se envía a un modelo externo, y cada frase tiene una respuesta comprobable. Nunca guarda antes de un «sí» (Fig. 3). Tercero, los avisos entre medicinas citan la frase de la etiqueta oficial, tomada de openFDA {openfda} con los nombres de RxNorm {nelson}, sin asignarle una gravedad.",
        "Three decisions matter for this study. First, the rules and the adapters are tested without a phone, because the system module is received as a parameter. Second, the assistant understands sentences with its own rules, not with a cloud model: the treatment is not sent to an external model, and each sentence has an answer that can be checked. It never saves before a “yes” (Fig. 3). Third, the notices between medicines quote the sentence of the official label, taken from openFDA {openfda} with the names of RxNorm {nelson}, without assigning a severity."))
    F(("hoy", "medi-respuesta", "pastillas", "progreso"), t("Pantallas de la versión 2.0.0: dosis de hoy; el asistente repite lo que entendió antes de guardar; búsqueda de una pastilla por su código; progreso.", "Screens of version 2.0.0: today's doses; the assistant repeats what it understood before saving; search of a pill by its imprint; progress."), 13.5, True)
    F("arquitectura", t("Capas del sistema. Las reglas no dependen del teléfono ni de las pantallas, así que cada capa se mide por separado.", "Layers of the system. The rules do not depend on the phone or on the screens, so each layer is measured separately."), 13.5, True)
    F("medi", t("Recorrido de una frase. La voz y el teclado siguen el mismo camino y toda duda termina en una pregunta.", "Path of a sentence. Speech and keyboard follow the same path, and every doubt ends in a question."), 13.5, True)

    H(2, t("Aseguramiento de la calidad", "Quality assurance"))
    P(t(f"El producto tiene {len(d.requisitos)} requisitos con criterios que una prueba puede decidir, en la forma de ISO/IEC/IEEE 29148 {{29148}}. El plan sigue los temas de IEEE 730 {{730}} y las pruebas usan las técnicas de ISO/IEC/IEEE 29119 {{29119}}: partición de equivalencia, valores límite, tablas de decisión, transición de estados, propiedades, contratos y fallos provocados del entorno. Hay {Q['unitarias']['total']} pruebas unitarias y de contrato, y {Q['e2e']['corridas'][0]['total']} de punta a punta que se repiten tres veces sin reintentos.",
        f"The product has {len(d.requisitos)} requirements with criteria that a test can decide, in the form of ISO/IEC/IEEE 29148 {{29148}}. The plan follows the topics of IEEE 730 {{730}}, and the tests use the techniques of ISO/IEC/IEEE 29119 {{29119}}: equivalence partitioning, boundary values, decision tables, state transitions, properties, contracts and provoked failures of the environment. There are {Q['unitarias']['total']} unit and contract tests, and {Q['e2e']['corridas'][0]['total']} end-to-end tests that run three times without retries."))
    altos = sorted(d.riesgos, key=lambda x: -x["npr"])
    P(t(f"Los riesgos para la persona se gestionan con el ciclo de ISO 14971 {{14971}}. De los {len(d.riesgos)} analizados, el número de prioridad más alto era {altos[0]['npr']}; después de los controles, ninguno pasa de {max(x['nprResidual'] for x in d.riesgos)}. Son valores de juicio. Cada control cita las pruebas que lo demuestran, y de los riesgos altos salen los fallos que se siembran en la Sección IV. En cada envío, la integración continua repite las comprobaciones en tres sistemas operativos. La Tabla I resume el modelo de calidad.",
        f"The risks for the person are managed with the cycle of ISO 14971 {{14971}}. Among the {len(d.riesgos)} analyzed, the highest priority number was {altos[0]['npr']}; after the controls, none exceeds {max(x['nprResidual'] for x in d.riesgos)}. These are judgment values. Each control cites the tests that demonstrate it, and the high risks provide the faults seeded in Section IV. On every push, continuous integration repeats the checks on three operating systems. Table I summarizes the quality model."))
    clave = {"FS-1": ("requisitos aceptados", "accepted requirements"), "RE-1": ("corridas completas sin fallas", "complete runs without failures"), "IC-2": ("revisiones WCAG 2.2 AA sin hallazgos", "WCAG 2.2 AA reviews without findings"), "SE-1": ("peticiones a otros servidores", "requests to other servers"),
             "SA-2": ("mayor riesgo residual", "highest residual risk"), "PE-2": ("respuesta, un año de historial", "response, one year of history"), "MA-2": ("defectos notados, peor capa", "defects noticed, worst layer"), "CO-1": ("formatos estándar válidos", "valid standard formats"), "FL-1": ("formatos de pantalla", "screen formats")}
    C((t("Característica: medida", "Characteristic: measure"), t("Meta", "Target"), t("Valor", "Value")),
      [(f"{d.medida[k]['caracteristica'] if L == 'es' else d.CARACTERISTICA_EN[d.medida[k]['caracteristica']]}: {t(*v)}", f"{'≥' if d.medida[k]['op'] == '>=' else '≤'} {n(d.medida[k]['meta'])}", d.valor(k, L).replace("peticiones", "").replace("NPR", "").strip()) for k, v in clave.items()],
      (5.7, 1.4, 1.7), t(f"Una medida por característica de ISO/IEC 25010, de las {len(Q['modelo'])} del modelo", f"One measure per ISO/IEC 25010 characteristic, of the {len(Q['modelo'])} in the model"), "lcc", 7.5)

    # ------------------------------------------------------------ IV
    H(1, t("Método", "Method"))
    H(2, t("Dos reglas de decisión", "Two decision rules"))
    P(t("La puerta de la versión 1.1.0 calculaba un promedio ponderado de los puntajes por característica:", "The gate of version 1.1.0 computed a weighted average of the scores per characteristic:"), despues=0)
    W.ecuacion([("S", "1"), " = Σ ", ("w", "i"), " ", ("s", "i"), " ,    Σ ", ("w", "i"), " = 1"], 1)
    P(t("La cobertura y la mutación se medían solo en la carpeta de reglas. La puerta de la versión 2.0.0 aprueba únicamente si cada medida cumple su meta:", "Coverage and mutation were measured only in the folder of rules. The gate of version 2.0.0 approves only if every measure meets its target:"), sangria=0, despues=0)
    W.ecuacion([("G", "2"), " = ⋀ (", ("m", "i"), " ⊨ ", ("τ", "i"), ") ,    ", ("m", "k"), " = ", ("min", "c"), " ", ("m", "k,c")], 2)
    P(t(f"donde τ es la meta de la medida *i*. Las medidas *k* de cobertura y mutación se toman de la peor capa *c*. Una medida sin evidencia no cumple. Hay {len(Q['modelo'])} medidas sobre las nueve características de ISO/IEC 25010, y la trazabilidad también decide: una prueba citada que no existe, o una prueba sin requisito, detiene la publicación. La Fig. 4 resume la puerta.",
        f"where τ is the target of measure *i*. The measures *k* of coverage and mutation are taken from the worst layer *c*. A measure without evidence is not met. There are {len(Q['modelo'])} measures over the nine characteristics of ISO/IEC 25010, and traceability also decides: a cited test that does not exist, or a test without a requirement, stops the release. Fig. 4 summarizes the gate."), sangria=0)
    F("puerta", t("Puerta de calidad de la versión 2.0.0.", "Quality gate of version 2.0.0."), 14, True)
    H(2, t("RQ1: siembra de fallos en el producto", "RQ1: seeding faults in the product"))
    P(t(f"Cada fallo es un cambio pequeño con una consecuencia grave para la persona, derivado del análisis de riesgos: por ejemplo, calcular el aviso y no enviarlo al teléfono. Se pone uno a la vez en una copia del proyecto y se ejecutan las comprobaciones de su puerta, de la más barata a la más cara, hasta que una falla. Antes, la copia sin fallos debe aprobar (control). Se usaron {s1['total']} fallos en la versión 1.1.0 y {s2['total']} en la 2.0.0: los mismos {len(comunes)}, adaptados a su código, más {s2['total'] - len(comunes)} de funciones nuevas.",
        f"Each fault is a small change with a severe consequence for the person, derived from the risk analysis: for example, computing the reminder and not sending it to the phone. One at a time is placed in a copy of the project, and the checks of its gate run, from the cheapest to the most expensive, until one fails. Before that, the copy without faults must pass (control). We used {s1['total']} faults in version 1.1.0 and {s2['total']} in version 2.0.0: the same {len(comunes)}, adapted to its code, plus {s2['total'] - len(comunes)} of new functions."))
    H(2, t("RQ2: mutación por capa", "RQ2: mutation per layer"))
    P(t("Un motor propio cambia un solo punto del código (operadores aritméticos, relacionales, lógicos y de igualdad, constantes, negaciones, valores lógicos y llamadas eliminadas) y ejecuta las pruebas unitarias. Se cubren todos los archivos con lógica; las pantallas se comprueban de punta a punta. Se compara, por capa, la cobertura de ramas con la proporción de defectos detectados, **antes** de escribir pruebas a partir de los resultados.",
        "Our own engine changes a single point of the code (arithmetic, relational, logical and equality operators, constants, negations, boolean values and removed calls) and runs the unit tests. All files with logic are included; the screens are checked end to end. We compare, per layer, branch coverage with the proportion of detected defects, **before** writing tests from the results."))
    H(2, t("RQ3: registro de defectos", "RQ3: defect log"))
    P(t(f"Los {len(d.defectos)} defectos registrados se clasificaron según IEEE 1044 {{1044}} con su severidad, causa y la actividad que los encontró. Las actividades se agrupan en cinco técnicas.",
        f"The {len(d.defectos)} recorded defects were classified following IEEE 1044 {{1044}} with their severity, cause and the activity that found them. The activities are grouped in five techniques."))
    H(2, t("RQ4: funciones que deciden", "RQ4: functions that decide"))
    P(t(f"*Voz:* 74 frases de desarrollo y 48 nuevas, en español e inglés, evaluadas una vez antes de corregir nada; además se cambian palabras al azar (5 a 30 %) para imitar errores del reconocedor. *Pastillas:* {n(pa['photos'], 0)} fotos de consumidores de {pa['pills']} pastillas de C3PI {{c3pi}}, contra un catálogo de {n(pa['catalogue'], 0)}; los parámetros se ajustan con una parte y se evalúan con la otra. *Cajas:* {d.cajas['pictures']} imágenes oficiales de {d.cajas['medicines']} medicinas, leídas con Tesseract {{smith}}. *Olvidos:* una regresión logística bayesiana {{mackay}} que aprende en el dispositivo, evaluada con {d.riesgo['patients']} pacientes **simulados** durante {d.riesgo['days']} días. Los intervalos son del 95 %: de Wilson para proporciones, y con remuestreo de pastillas o pacientes completos cuando las observaciones se agrupan.",
        f"*Speech:* 74 development sentences and 48 new ones, in Spanish and English, evaluated once before fixing anything; words are also changed at random (5% to 30%) to imitate recognizer errors. *Pills:* {n(pa['photos'], 0)} consumer photos of {pa['pills']} pills from C3PI {{c3pi}}, against a catalogue of {n(pa['catalogue'], 0)}; the parameters are fitted with one part and evaluated with the other. *Boxes:* {d.cajas['pictures']} official images of {d.cajas['medicines']} medicines, read with Tesseract {{smith}}. *Forgotten doses:* a Bayesian logistic regression {{mackay}} that learns on the device, evaluated with {d.riesgo['patients']} **simulated** patients during {d.riesgo['days']} days. Intervals are at 95%: Wilson for proportions, and resampling of whole pills or patients when observations are grouped."))

    # ------------------------------------------------------------ V
    H(1, t("Resultados", "Results"))
    H(2, t("RQ1: la puerta perfecta dejaba pasar fallos graves", "RQ1: the perfect gate let severe faults pass"))
    P(t(f"La puerta de la versión 1.1.0, con 100 de 100, rechazó {s1['detectados']} de {s1['total']} fallos. Ninguna prueba cargaba los módulos de avisos y almacenamiento: de los 39 defectos inyectados en ellos no se detectó ninguno. La versión 2.0.0 rechazó {s0['detectados']} de {s0['total']} en su primera ronda. Los dos que pasaron eran de rendimiento: la pantalla se congelaba y ninguna medida lo notaba. Se corrigieron las mediciones y la ronda final rechazó {s2['detectados']} de {s2['total']}. En los {len(comunes)} fallos comunes, la puerta nueva detecta {ambas} y la anterior, {s1['detectados']} (Fig. 5). La Tabla II muestra qué comprobación los detuvo.",
        f"The gate of version 1.1.0, with 100 out of 100, rejected {s1['detectados']} of {s1['total']} faults. No test loaded the modules of reminders and storage: none of the 39 defects injected in them was detected. Version 2.0.0 rejected {s0['detectados']} of {s0['total']} in its first round. The two that passed were about performance: the screen froze and no measure noticed. We fixed the measurements, and the final round rejected {s2['detectados']} of {s2['total']}. For the {len(comunes)} common faults, the new gate detects {ambas} and the previous one {s1['detectados']} (Fig. 5). Table II shows which check stopped them."))
    F("versiones", t("Capacidad de detección de las dos puertas. La versión 1.1.0 informaba 100 de 100.", "Detection ability of the two gates. Version 1.1.0 reported 100 out of 100."))
    en_etapa = {"Tipos": "Types", "Análisis estático": "Static analysis", "Unitarias": "Unit tests", "Compilación": "Build", "Punta a punta": "End to end"}
    C((t("Primera comprobación que falla", "First check that fails"), t("Fallos", "Faults")), [(t(k, en_etapa[k]), v) for k, v in Counter(r["etapa"] for r in s2["resultados"] if r["detectado"]).most_common()],
      (6.2, 2.4), t("Dónde se detectó cada fallo sembrado, versión 2.0.0", "Where each seeded fault was detected, version 2.0.0"), "lc")
    H(2, t("RQ2: la cobertura no avisó", "RQ2: coverage did not warn"))
    asis = next(x for x in m0["capas"] if x["capa"] == "assistant")
    P(t(f"La Fig. 6 muestra la primera medición completa. La cobertura de ramas iba de {n(min(ramas))} a {n(max(ramas))} %, y todas las capas superaban la meta de 90 %. La detección iba de {n(peor0)} a {n(max(antes))} %. La cobertura ordenaba las capas en parte (ρ de Spearman = {n(rho, 2)}, nueve capas), pero su nivel no servía para decidir: el asistente, con {n(asis['ramas'])} % de ramas, dejaba pasar {asis['defectos'] - asis['detectados']} de {asis['defectos']} defectos.",
        f"Fig. 6 shows the first complete measurement. Branch coverage went from {n(min(ramas))}% to {n(max(ramas))}%, and all layers exceeded the target of 90%. Detection went from {n(peor0)}% to {n(max(antes))}%. Coverage partly ordered the layers (Spearman's ρ = {n(rho, 2)}, nine layers), but its level was of no use to decide: the assistant, with {n(asis['ramas'])}% of its branches covered, let {asis['defectos'] - asis['detectados']} of {asis['defectos']} defects pass."))
    F("brecha", t("Cobertura de ramas y defectos inyectados detectados, por capa, antes de escribir pruebas a partir de la mutación.", "Branch coverage and detected injected defects, per layer, before writing tests from the mutation results."))
    ops = {x["name"]: x["score"] for x in m0["porOperador"]}
    P(t(f"Los defectos más difíciles de notar eran los de límites: se detectaba el {n(ops['relational'])} % de los cambios en comparaciones y el {n(ops['constant'])} % de los cambios en constantes, frente al {n(ops['negation'])} % de las negaciones. Con esa lista se escribieron 38 pruebas de valores límite, y se simplificó código redundante en el que ningún cambio podía alterar el resultado. La detección total pasó de {n(m0['porcentaje'])} a {n(m2['porcentaje'])} % y la de la peor capa, de {n(peor0)} a {n(peor2)} % (Tabla III). Parte de los defectos restantes son equivalentes: no cambian el comportamiento.",
        f"The defects hardest to notice were those about limits: {n(ops['relational'])}% of the changes in comparisons and {n(ops['constant'])}% of the changes in constants were detected, against {n(ops['negation'])}% of the negations. With that list we wrote 38 boundary value tests, and simplified redundant code where no change could alter the result. Overall detection went from {n(m0['porcentaje'])}% to {n(m2['porcentaje'])}%, and that of the worst layer from {n(peor0)}% to {n(peor2)}% (Table III). Part of the remaining defects are equivalent: they do not change the behavior."))
    ahora = {x["name"]: x["score"] for x in m2["porCapa"]}
    C((t("Capa", "Layer"), t("Ramas (%)", "Branches (%)"), t("Antes (%)", "Before (%)"), t("Después (%)", "After (%)")), [(t(*d.CAPA[x["capa"]]), n(x["ramas"]), n(x["porcentaje"]), n(ahora[x["capa"]])) for x in m0["capas"]],
      (2.9, 2, 1.9, 2), t("Cobertura inicial y defectos detectados por capa", "Initial coverage and detected defects per layer"), "lccc")
    H(2, t("RQ3: ninguna técnica bastó", "RQ3: no technique was enough"))
    auto = dict(tec)["Pruebas automáticas"]
    P(t(f"Los {len(d.defectos)} defectos se hallaron con cinco técnicas distintas (Fig. 7). Las pruebas automáticas, en las que más se invirtió, encontraron {auto}. El uso en el emulador mostró defectos de la plataforma que ninguna prueba en el navegador podía ver, y los experimentos con datos, errores de interpretación.",
        f"The {len(d.defectos)} defects were found with five different techniques (Fig. 7). Automated tests, with the largest investment, found {auto}. Use on the emulator showed platform defects that no browser test could see, and the experiments with data showed errors of interpretation."))
    F("como-se-hallo", t("Defectos según la técnica que los encontró.", "Defects by the technique that found them."))
    H(2, t("RQ4: las funciones que deciden", "RQ4: the functions that decide"))
    vb, lv = d.voz_ciega["blind"], next(x for x in d.voz["levels"] if x["wordErrors"] == 0.2)
    auc = lambda k: f"{n(rg[k]['auc']['value'], 3)} ({n(rg[k]['auc']['low'], 3)}–{n(rg[k]['auc']['high'], 3)})"
    C((t("Función", "Function"), t("Medida", "Measure"), t("Valor (IC 95 %)", "Value (95% CI)")), [
        (t("Voz", "Speech"), t("exacta, 48 frases nuevas", "exact, 48 new sentences"), f"{pc(vb['exactRate'])} ({ic(vb['exactRate'])})"),
        ("", t("propone otra cosa", "proposes something else"), f"{pc(vb['wrongRate'])} ({ic(vb['wrongRate'])})"),
        (t("Pastilla", "Pill"), t("la foto se puede medir", "photo can be measured"), f"{pc(pa['measured'])} ({ic(pa['measured'])})"),
        ("", t("primera, por apariencia", "first, by appearance"), f"{pc(pa['byLook']['top1'])} ({ic(pa['byLook']['top1'])})"),
        ("", t("primera, con el código", "first, with the imprint"), f"{pc(pa['withCode']['top1'])} ({ic(pa['withCode']['top1'])})"),
        ("", t("entre cinco, con código", "in five, with imprint"), f"{pc(pa['withCode']['top5'])} ({ic(pa['withCode']['top5'])})"),
        (t("Caja", "Box"), t("medicina correcta", "right medicine"), f"{pc(oc['medicineRight'])} ({ic(oc['medicineRight'])})"),
        ("", t("otra medicina", "another medicine"), f"{pc(oc['medicineWrong'])} ({ic(oc['medicineWrong'])})"),
        (t("Olvidos", "Forgotten"), t("AUC, aprende (simulado)", "AUC, learns (simulated)"), auc("onDevice")),
        ("", t("AUC, tasa de la persona", "AUC, rate of the person"), auc("patientRate")),
    ], (1.6, 3.5, 3.7), t("Acierto de las funciones que deciden", "Accuracy of the functions that decide"), "lll", 7.5)
    P(t(f"La Tabla IV resume los experimentos. Con 20 % de palabras cambiadas, el asistente entiende exacto el {p(100 * lv['exactRate'])} y propone algo distinto en el {p(100 * lv['wrongRate'])} (Fig. 8); en los demás casos pregunta o dice que no entendió. Nada se guarda sin confirmación.",
        f"Table IV summarizes the experiments. With 20% of the words changed, the assistant understands exactly {p(100 * lv['exactRate'])} and proposes something else in {p(100 * lv['wrongRate'])} (Fig. 8); in the other cases it asks or says that it did not understand. Nothing is saved without confirmation."))
    F("voz", t("Respuesta del asistente cuando el reconocedor se equivoca.", "Response of the assistant when the recognizer makes mistakes."))
    P(t(f"La apariencia de una pastilla casi nunca basta para identificarla (Fig. 9). Ese resultado cambió el diseño: la aplicación pide el código impreso, muestra varias opciones y nunca afirma que la pastilla es la de la persona. En las {et['labelsRead']} etiquetas leídas, el {d.pct(et['oneSidedShare'], L)} de los pares de medicinas relacionados se menciona en una sola de las dos; por eso la aplicación busca en ambas.",
        f"The appearance of a pill is almost never enough to identify it (Fig. 9). That result changed the design: the app asks for the imprint, shows several options and never states that the pill is the one of the person. In the {et['labelsRead']} labels read, {d.pct(et['oneSidedShare'], L)} of the related pairs of medicines are mentioned in only one of the two; for that reason the app searches both."))
    F("pastillas", t("Reconocimiento de pastillas, con intervalos del 95 % por remuestreo de pastillas completas.", "Pill recognition, with 95% intervals by resampling whole pills."))
    P(t(f"Además, en un emulador de Android 16, {av['aTiempo']} de {av['total']} avisos llegaron a tiempo en cinco condiciones: aplicación abierta, cerrada, reposo profundo, ahorro de batería y después de reiniciar. El mayor retraso fue de {n(av['maximoMs'] / 1000)} s.",
        f"In addition, on an Android 16 emulator, {av['aTiempo']} of {av['total']} reminders arrived on time in five conditions: app open, closed, deep sleep, battery saver and after a restart. The largest delay was {n(av['maximoMs'] / 1000)} s."))

    # ------------------------------------------------------------ VI
    H(1, t("Discusión", "Discussion"))
    P(t("**Un puntaje perfecto es una afirmación sobre las medidas, no sobre el producto.** El promedio de (1) escondía dos módulos que ninguna prueba cargaba. La regla de (2) no mide mejor por sí sola: obliga a mirar la peor capa, que es donde se nota una medida floja.",
        "**A perfect score is a statement about the measures, not about the product.** The average in (1) hid two modules that no test loaded. The rule in (2) does not measure better by itself: it forces us to look at the worst layer, which is where a weak measure becomes visible."))
    P(t("**Sembrar unos pocos fallos es barato y revelador.** Catorce cambios pequeños bastaron para mostrar que la puerta no protegía lo más importante, el aviso. La mutación encuentra muchos puntos débiles pequeños; la siembra, dirigida por los riesgos, prueba la cadena completa, incluidos el rendimiento y las cabeceras de seguridad, que la mutación con pruebas unitarias no alcanza. Son complementarias.",
        "**Seeding a few faults is inexpensive and revealing.** Fourteen small changes were enough to show that the gate did not protect what matters most, the reminder. Mutation finds many small weak points; seeding, guided by risks, tests the complete chain, including performance and security headers, which mutation with unit tests does not reach. They complement each other."))
    P(t("**Recomendaciones.** Para un equipo pequeño proponemos: (i) medir cobertura y mutación en todas las carpetas e informar la peor; (ii) derivar de cada riesgo alto un fallo sembrado; (iii) tratar la falta de evidencia como incumplimiento; y (iv) publicar lo que la puerta no puede saber junto con su veredicto.",
        "**Recommendations.** For a small team we propose: (i) measure coverage and mutation in all folders and report the worst; (ii) derive a seeded fault from each high risk; (iii) treat missing evidence as a failure; and (iv) publish what the gate cannot know next to its verdict."))

    # ------------------------------------------------------------ VII
    H(1, t("Amenazas a la validez", "Threats to Validity"))
    P(t("**Interna.** Quienes sembraron los fallos conocen el código, y la puerta se corrigió después de ver su primera ronda: el resultado final no estima su capacidad ante fallos desconocidos. La mutación, que nadie elige, lo compensa en parte. En la primera ronda, dos fallos se detectaron por un efecto secundario (una variable sin uso) y no por una prueba del comportamiento.",
        "**Internal.** Those who seeded the faults know the code, and the gate was corrected after seeing its first round: the final result does not estimate its ability against unknown faults. Mutation, which nobody chooses, partly compensates for this. In the first round, two faults were detected by a side effect (an unused variable) and not by a test of the behavior."))
    P(t("**De constructo.** El motor de mutación es propio; sus operadores están publicados, pero no se contrastó con otra herramienta. El origen de cada defecto lo anotó el mismo equipo. Las pruebas las escribió el mismo equipo que desarrolla, con ayuda de IA.",
        "**Construct.** The mutation engine is our own; its operators are published, but it was not compared with another tool. The origin of each defect was recorded by the same team. The tests were written by the same team that develops, with the help of AI."))
    P(t("**Externa.** Es un solo producto, de un equipo universitario. Las frases de voz son escritas, no grabaciones de personas mayores. Las pastillas son del mercado de Estados Unidos y las imágenes de cajas son planas. Los pacientes de la estimación de olvidos son simulados. Los avisos se midieron en un emulador, no en teléfonos, donde el fabricante puede cambiar el comportamiento de las alarmas {android}. No se afirma que la aplicación mejore la adherencia ni la salud.",
        "**External.** It is a single product, from a university team. The speech sentences are written, not recordings of older adults. The pills are from the United States market and the box images are flat. The patients of the estimation of forgotten doses are simulated. The reminders were measured on an emulator, not on phones, where the manufacturer can change the behavior of alarms {android}. We do not claim that the app improves adherence or health."))

    # ------------------------------------------------------------ VIII
    H(1, t("Conclusiones", "Conclusion"))
    P(t(f"Una puerta de calidad que decía 100 de 100 rechazó {s1['detectados']} de {s1['total']} fallos graves. Con más de 90 % de ramas cubiertas, dos capas dejaban pasar cerca de cuatro de cada diez defectos. Exigir todas las metas, medir la peor capa y sembrar fallos cambió ese resultado. Antes de confiar en el veredicto de una puerta conviene hacerle la pregunta que ella hace al producto: ¿cómo sabemos que funciona? Los próximos pasos son que otras personas propongan los fallos, medir los avisos en teléfonos reales y probar la aplicación con personas mayores, con aprobación ética.",
        f"A quality gate that reported 100 out of 100 rejected {s1['detectados']} of {s1['total']} severe faults. With more than 90% of the branches covered, two layers let about four in ten defects pass. Requiring every target, measuring the worst layer and seeding faults changed that result. Before trusting the verdict of a gate, it is worth asking it the question that it asks the product: how do we know that it works? The next steps are to have other people propose the faults, to measure the reminders on real phones, and to test the app with older adults, with ethical approval."))
    H(1, t("Disponibilidad de datos y código", "Data and Code Availability"), False)
    P(t(f"El código, las pruebas, los fallos sembrados, los experimentos y sus resultados están en el repositorio {{repo}}. La aplicación está en [{d.URL[8:]}]({d.URL}) y el tablero de calidad, en [{d.URL[8:]}/calidad]({d.URL}/calidad/). Los datos de terceros son públicos: RxNorm, openFDA, DailyMed y C3PI.",
        f"The code, the tests, the seeded faults, the experiments and their results are in the repository {{repo}}. The app is at [{d.URL[8:]}]({d.URL}) and the quality dashboard at [{d.URL[8:]}/calidad]({d.URL}/calidad/). Third-party data are public: RxNorm, openFDA, DailyMed and C3PI."))
    H(1, t("Responsabilidad de los autores", "Author Responsibilities"), False)
    P(t("Cada autor responde por una parte del trabajo y la revisa antes del envío: O. F. Lopez, modelo de calidad, puerta, experimentos, aplicación web y redacción; M. E. Zegarra, versión 1.1.0, repositorio y proceso; J. M. Cari, Android y riesgos; D. W. Chura, técnicas de prueba, defectos y accesibilidad; A. J. Phocco, requisitos y reseñas. El detalle está en docs/equipo/trazabilidad.md.",
        "Each author is responsible for one part of the work and reviews it before submission: O. F. Lopez, quality model, gate, experiments, web app and writing; M. E. Zegarra, version 1.1.0, repository and process; J. M. Cari, Android and risks; D. W. Chura, test techniques, defects and accessibility; A. J. Phocco, requirements and reviews. Details are in docs/equipo/trazabilidad.md."))
    H(1, t("Uso de inteligencia artificial y ética", "Use of Artificial Intelligence and Ethics"), False)
    P(t("Se usó un asistente de inteligencia artificial (Claude, de Anthropic) para escribir código, pruebas y borradores de todas las secciones de este texto. Los autores son responsables del contenido. Las cifras provienen de ejecuciones repetibles. No participaron personas ni se usaron datos de pacientes.",
        "An artificial intelligence assistant (Claude, by Anthropic) was used to write code, tests and drafts of all the sections of this text. The authors are responsible for the content. The figures come from repeatable executions. No human participants took part and no patient data were used."))
    H(1, t("Referencias", "References"), False)
    for i, texto, url in W.citar.lista():
        corta = re.sub(r"^https?://(www[.])?", "", url)
        q = W.p(f"[{i}]\t{texto} [{corta}]({url})", alinear="LEFT", size=8, despues=2)
        q.paragraph_format.left_indent, q.paragraph_format.first_line_indent = Cm(0.65), Cm(-0.65)
        q.paragraph_format.tab_stops.add_tab_stop(Cm(0.65))
    W.propiedades(titulo, "IEEE", t("calidad de software; mutación; salud móvil", "software quality; mutation testing; mobile health"))
    return W.guardar(d.SALIDA / f"articulo/MediFacil-IEEE-{L.upper()}.docx")


if __name__ == "__main__":
    terminar([escribir("en"), escribir("es")])
