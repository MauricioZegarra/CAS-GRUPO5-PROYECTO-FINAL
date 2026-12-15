"""Piezas comunes de los documentos Word: estilos, tablas, figuras numeradas, enlaces, índices y exportación a PDF."""
import re
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.opc.constants import RELATIONSHIP_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

import datos as d


def color(hexa):
    return RGBColor.from_string(hexa.lstrip("#"))


def nodo(nombre, **atributos):
    e = OxmlElement(nombre)
    for k, v in atributos.items():
        e.set(qn("w:" + k), str(v))
    return e


class Documento:
    def __init__(self, idioma="es", fuente="Arial", tamano=11, interlineado=1.25):
        self.doc, self.L, self.fuente = Document(), idioma, fuente
        self.cuenta = {}
        st = self.doc.styles["Normal"]
        st.font.name, st.font.size = fuente, Pt(tamano)
        st.element.rPr.rFonts.set(qn("w:eastAsia"), fuente)
        st.paragraph_format.line_spacing = interlineado
        st.paragraph_format.space_after = Pt(7)
        st.paragraph_format.widow_control = True
        self.doc.styles.element.find(qn("w:docDefaults")).find(qn("w:rPrDefault")).find(qn("w:rPr")).append(nodo("w:lang", val="es-PE" if idioma == "es" else "en-US"))

    def t(self, es, en):
        return es if self.L == "es" else en

    def estilo_titulo(self, nivel, tamano, hexa, antes, despues, **extra):
        s = self.doc.styles[f"Heading {nivel}"]
        s.font.name, s.font.size, s.font.bold, s.font.italic = self.fuente, Pt(tamano), extra.get("negrita", True), extra.get("cursiva", False)
        s.font.color.rgb, s.font.small_caps = color(hexa), extra.get("versalitas", False)
        fuentes = s.element.get_or_add_rPr().get_or_add_rFonts()
        for a in ("asciiTheme", "hAnsiTheme", "eastAsiaTheme", "cstheme"):
            fuentes.attrib.pop(qn("w:" + a), None)
        fuentes.set(qn("w:eastAsia"), self.fuente)
        f = s.paragraph_format
        f.space_before, f.space_after, f.keep_with_next, f.line_spacing = Pt(antes), Pt(despues), True, 1.1
        if extra.get("centrado"):
            f.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # ------------------------------------------------------------------ texto
    def enriquecer(self, p, texto, **formato):
        """**negrita**, *cursiva* y [texto](enlace) dentro de un párrafo."""
        for parte in re.split(r"(\*\*.+?\*\*|(?<!\*)\*[^*]+?\*(?!\*)|\[[^\]]+\]\([^)]+\))", texto):
            if not parte:
                continue
            enlace = re.fullmatch(r"\[([^\]]+)\]\(([^)]+)\)", parte)
            if enlace:
                self.enlace(p, enlace[1], enlace[2], **formato)
                continue
            negrita, cursiva = parte.startswith("**"), parte.startswith("*") and not parte.startswith("**")
            r = p.add_run(parte.strip("*") if negrita or cursiva else parte)
            r.bold, r.italic = negrita or formato.get("bold"), cursiva or formato.get("italic")
            if "size" in formato:
                r.font.size = Pt(formato["size"])
            if "color" in formato:
                r.font.color.rgb = color(formato["color"])
        return p

    def enlace(self, p, texto, url, **formato):
        rid = p.part.relate_to(url, RELATIONSHIP_TYPE.HYPERLINK, is_external=True)
        h = OxmlElement("w:hyperlink")
        h.set(qn("r:id"), rid)
        r = OxmlElement("w:r")
        pr = OxmlElement("w:rPr")
        pr.append(nodo("w:color", val="00655F"))
        if "size" in formato:
            pr.append(nodo("w:sz", val=int(formato["size"] * 2)))
        pr.append(nodo("w:u", val="single"))
        r.append(pr)
        tx = OxmlElement("w:t")
        tx.text = texto
        tx.set(qn("xml:space"), "preserve")
        r.append(tx)
        h.append(r)
        p._p.append(h)

    def p(self, texto, alinear=None, antes=None, despues=None, sangria=None, **formato):
        p = self.doc.add_paragraph()
        self.enriquecer(p, texto, **formato)
        if alinear:
            p.alignment = getattr(WD_ALIGN_PARAGRAPH, alinear)
        f = p.paragraph_format
        if antes is not None:
            f.space_before = Pt(antes)
        if despues is not None:
            f.space_after = Pt(despues)
        if sangria is not None:
            f.first_line_indent = Cm(sangria)
        return p

    def h(self, nivel, texto):
        return self.doc.add_heading(texto, nivel)

    def lista(self, elementos, numerada=False, **formato):
        """Cada lista numerada empieza en 1."""
        estilo = "List Number" if numerada else "List Bullet"
        num = self.numeracion() if numerada else None
        for x in elementos:
            p = self.doc.add_paragraph(style=estilo)
            p.paragraph_format.space_after = Pt(3)
            if num is not None:
                pr = p._p.get_or_add_pPr().get_or_add_numPr()
                pr.get_or_add_ilvl().val = 0
                pr.get_or_add_numId().val = num
            self.enriquecer(p, x, **formato)
        p.paragraph_format.space_after = Pt(8)

    def numeracion(self):
        raiz = self.doc.part.numbering_part.element
        base = self.doc.styles["List Number"].element.pPr.numPr.numId.val
        abstracto = next(n for n in raiz.findall(qn("w:num")) if n.numId == base).abstractNumId.val
        n = raiz.add_num(abstracto)
        n.add_lvlOverride(0).add_startOverride(1)
        return n.numId

    def salto(self):
        self.doc.add_page_break()

    # ------------------------------------------------------------------ campos
    def campo(self, p, codigo, provisional="1", **formato):
        for tipo in ("begin", None, "separate", "texto", "end"):
            r = p.add_run()
            if "size" in formato:
                r.font.size = Pt(formato["size"])
            if formato.get("bold"):
                r.bold = True
            if "color" in formato:
                r.font.color.rgb = color(formato["color"])
            if tipo == "texto":
                r.text = provisional
            elif tipo is None:
                i = OxmlElement("w:instrText")
                i.set(qn("xml:space"), "preserve")
                i.text = f" {codigo} "
                r._r.append(i)
            else:
                r._r.append(nodo("w:fldChar", fldCharType=tipo))

    def indice(self, codigo):
        for nivel in (1, 2):
            nombre = f"toc {nivel}"
            e = self.doc.styles[nombre] if nombre in [x.name for x in self.doc.styles] else self.doc.styles.add_style(nombre, WD_STYLE_TYPE.PARAGRAPH)
            e.font.size, e.font.bold = Pt(10), nivel == 1
            e.paragraph_format.space_before, e.paragraph_format.space_after, e.paragraph_format.line_spacing = Pt(3 if nivel == 1 else 0), Pt(0), 1.0
            e.paragraph_format.left_indent = Cm(0.6 * (nivel - 1))
        self.campo(self.doc.add_paragraph(), codigo, self.t("Actualizar el índice", "Update the table"))

    # ------------------------------------------------------------------ figuras y tablas
    def leyenda(self, clase, texto, tamano=9.5, arriba=False, alinear="CENTER"):
        p = self.doc.add_paragraph(style="Caption")
        p.alignment = getattr(WD_ALIGN_PARAGRAPH, alinear)
        f = p.paragraph_format
        f.space_before, f.space_after, f.keep_with_next, f.line_spacing = Pt(8 if arriba else 3), Pt(4 if arriba else 12), arriba, 1.05
        self.cuenta[clase] = self.cuenta.get(clase, 0) + 1
        r = p.add_run(f"{clase} ")
        r.bold, r.font.size, r.font.color.rgb = True, Pt(tamano), color("12304A")
        self.campo(p, f"SEQ {clase} \\* ARABIC", str(self.cuenta[clase]), bold=True, size=tamano, color="12304A")
        r = p.add_run(". ")
        r.bold, r.font.size, r.font.color.rgb = True, Pt(tamano), color("12304A")
        self.enriquecer(p, texto, size=tamano, color="12304A")
        for r in p.runs:
            r.italic = False

    def figura(self, archivos, texto, ancho=15.5, alt=None, clase=None, tamano=9.5):
        """Una imagen, o varias lado a lado, con su leyenda y texto alternativo."""
        archivos = [archivos] if isinstance(archivos, (str, Path)) else archivos
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.keep_with_next, p.paragraph_format.space_before, p.paragraph_format.space_after, p.paragraph_format.line_spacing = True, Pt(6), Pt(0), 1
        for i, a in enumerate(archivos):
            if i:
                p.add_run("  ")
            foto = p.add_run().add_picture(str(a), width=Cm((ancho - 0.35 * (len(archivos) - 1)) / len(archivos)))
            foto._inline.docPr.set("descr", alt or re.sub(r"[*\[\]]|\([^)]*\)", "", texto))
        self.leyenda(clase or self.t("Figura", "Figure"), texto, tamano)

    def tabla(self, cabecera, filas, anchos, texto=None, tamano=9, relleno="12304A", clase=None, alinear=None, cebra=True):
        if texto:
            self.leyenda(clase or self.t("Tabla", "Table"), texto, arriba=True, tamano=tamano + 0.5)
        tabla = self.doc.add_table(rows=1 + len(filas), cols=len(cabecera))
        tabla.alignment, tabla.autofit = WD_TABLE_ALIGNMENT.CENTER, False
        pr = tabla._tbl.tblPr
        pr.append(nodo("w:tblLayout", type="fixed"))
        bordes = nodo("w:tblBorders")
        for lado in ("top", "bottom", "insideH"):
            bordes.append(nodo(f"w:{lado}", val="single", sz=4, space=0, color="B9CBCC"))
        pr.append(bordes)
        margen = nodo("w:tblCellMar")
        for lado, v in (("top", 45), ("left", 85), ("bottom", 45), ("right", 85)):
            margen.append(nodo(f"w:{lado}", w=v, type="dxa"))
        pr.append(margen)
        for c, ancho in zip(tabla.columns, anchos):
            c.width = Cm(ancho)
        for i, fila in enumerate([cabecera, *filas]):
            tr = tabla.rows[i]._tr.get_or_add_trPr()
            tr.append(nodo("w:cantSplit"))
            if i == 0:
                tr.append(nodo("w:tblHeader"))
            for j, (celda, v) in enumerate(zip(tabla.rows[i].cells, fila)):
                celda.width, celda.vertical_alignment = Cm(anchos[j]), WD_CELL_VERTICAL_ALIGNMENT.CENTER
                fondo = relleno if i == 0 else "F2F8F7" if cebra and i % 2 == 0 else None
                if fondo:
                    celda._tc.get_or_add_tcPr().append(nodo("w:shd", val="clear", color="auto", fill=fondo))
                p = celda.paragraphs[0]
                p.paragraph_format.space_after, p.paragraph_format.line_spacing = Pt(0), 1.05
                p.paragraph_format.keep_with_next = i < min(3, len(filas)) or (len(filas) <= 8 and i < len(filas))
                if alinear and alinear[j] != "l":
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER if alinear[j] == "c" else WD_ALIGN_PARAGRAPH.RIGHT
                self.enriquecer(p, str(v), size=tamano, **({"bold": True, "color": "FFFFFF"} if i == 0 else {}))
        cierre = self.doc.add_paragraph()
        cierre.paragraph_format.space_after, cierre.paragraph_format.line_spacing = Pt(4), 0.7
        return tabla

    def recuadro(self, texto, relleno="E2F1EF", tamano=10.5, ancho=16):
        tabla = self.doc.add_table(rows=1, cols=1)
        tabla.alignment, tabla.autofit = WD_TABLE_ALIGNMENT.CENTER, False
        celda = tabla.rows[0].cells[0]
        tabla.rows[0]._tr.get_or_add_trPr().append(nodo("w:cantSplit"))
        celda.width = Cm(ancho)
        celda._tc.get_or_add_tcPr().append(nodo("w:shd", val="clear", color="auto", fill=relleno))
        margen = nodo("w:tcMar")
        for lado in ("top", "left", "bottom", "right"):
            margen.append(nodo(f"w:{lado}", w=170, type="dxa"))
        celda._tc.get_or_add_tcPr().append(margen)
        partes = texto if isinstance(texto, list) else [texto]
        for i, x in enumerate(partes):
            p = celda.paragraphs[0] if i == 0 else celda.add_paragraph()
            p.paragraph_format.space_after = Pt(0 if i == len(partes) - 1 else 5)
            self.enriquecer(p, x, size=tamano)
        self.doc.add_paragraph().paragraph_format.space_after = Pt(2)

    def propiedades(self, titulo, asunto, palabras):
        c = self.doc.core_properties
        c.title, c.subject, c.keywords, c.author, c.language = titulo, asunto, palabras, "Grupo 5, Calidad de Software, UNSA", "es-PE" if self.L == "es" else "en-US"
        c.comments = ""

    def guardar(self, ruta):
        ruta = Path(ruta)
        ruta.parent.mkdir(parents=True, exist_ok=True)
        self.doc.save(ruta)
        return ruta


def terminar(rutas):
    """Con Microsoft Word: calcula índices, números y páginas, guarda el .docx y exporta el PDF."""
    import win32com.client
    word = win32com.client.DispatchEx("Word.Application")  # una instancia propia: no toca los documentos abiertos
    word.Visible, word.DisplayAlerts = False, 0
    try:
        for ruta in rutas:
            doc = word.Documents.Open(str(ruta))
            for _ in range(2):
                doc.Fields.Update()
                for i in range(1, doc.TablesOfContents.Count + 1):
                    doc.TablesOfContents(i).Update()
                for i in range(1, doc.TablesOfFigures.Count + 1):
                    doc.TablesOfFigures(i).Update()
            paginas = doc.ComputeStatistics(2)
            doc.Save()
            doc.ExportAsFixedFormat(str(ruta.with_suffix(".pdf")), 17, OptimizeFor=0, CreateBookmarks=1, DocStructureTags=True)
            doc.Close(False)
            print(f"{ruta.name}: {paginas} páginas")
    finally:
        word.Quit()
