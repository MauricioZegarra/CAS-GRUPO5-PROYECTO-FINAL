"""Guion de la exposición en Word: la diapositiva a la izquierda y lo que se dice a la derecha.
Uso: node entregables/fuentes/diapositivas.mjs && python entregables/fuentes/guion.py   ->  entregables/guion/*.docx y .pdf"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import pymupdf
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.shared import Cm, Pt

import datos as d
from word import Documento, color, nodo, terminar

COLOR = {"Ower Lopez": "00766F", "Mauricio Zegarra": "453DB0", "Juan Manuel Cari": "B23A25", "Daniel Chura": "1F5C99", "Alejandro Phocco": "7A4B00"}
FONDO = {"Ower Lopez": "E2F1EF", "Mauricio Zegarra": "ECEAFB", "Juan Manuel Cari": "FCE9E5", "Daniel Chura": "E4EEF8", "Alejandro Phocco": "F8EEDC"}
reloj = lambda s: f"{s // 60}:{s % 60:02d}"


def miniaturas(pptx, carpeta):
    oficina = next((x for x in (r"C:\Program Files\LibreOffice\program\soffice.exe", "/usr/bin/soffice") if Path(x).exists()), "soffice")
    subprocess.run([oficina, "--headless", "--convert-to", "pdf", "--outdir", str(carpeta), str(pptx)], check=True, capture_output=True)
    salida = []
    for i, pagina in enumerate(pymupdf.open(Path(carpeta) / f"{pptx.stem}.pdf"), 1):
        ruta = Path(carpeta) / f"{pptx.stem}-{i:02d}.png"
        pagina.get_pixmap(matrix=pymupdf.Matrix(1.6, 1.6)).save(ruta)
        salida.append(ruta)
    return salida


def escribir(L, carpeta):
    W = Documento(L, "Arial", 11, 1.2)
    t = W.t
    leer = lambda x: json.loads((d.RAIZ / f"reports/guion-{x}.json").read_text(encoding="utf8"))
    G, ES = leer(L), leer("es")
    fotos = miniaturas(d.SALIDA / f"diapositivas/MediFacil-Expo-{L.upper()}.pptx", carpeta)
    assert len(fotos) == len(G["slides"]), "cada diapositiva necesita su texto"
    s = W.doc.sections[0]
    s.orientation, s.page_width, s.page_height = WD_ORIENT.LANDSCAPE, Cm(29.7), Cm(21)
    s.left_margin = s.right_margin = Cm(1.6)
    s.top_margin = s.bottom_margin = Cm(1.4)
    W.estilo_titulo(1, 18, "00655F", 0, 6)
    W.estilo_titulo(2, 13, "12304A", 10, 4)
    pie = s.footer.paragraphs[0]
    W.enriquecer(pie, t("MediFácil, guion de la exposición. Página ", "MediFácil, presentation script. Page "), size=8.5)
    W.campo(pie, "PAGE", "1", size=8.5)

    total = sum(x["seconds"] for x in G["slides"])
    W.h(1, t("Guion de la exposición de MediFácil", "MediFácil presentation script"))
    W.p(t(f"{len(fotos)} diapositivas, {reloj(total)} minutos, con la demostración de la web y de la aplicación. A la izquierda está la diapositiva; a la derecha, lo que se dice.",
          f"{len(fotos)} slides, {reloj(total)} minutes, with the demo of the web system and the app. The slide is on the left. The words to say are on the right."))
    W.h(2, t("Quién habla y cuándo", "Who speaks and when"))
    turnos, inicio = {}, 0
    for i, x in enumerate(G["slides"], 1):
        turnos.setdefault(x["who"], []).append((i, inicio, x["seconds"]))
        inicio += x["seconds"]
    W.tabla((t("Integrante", "Speaker"), t("Diapositivas (minuto en que empieza)", "Slides (start time)"), t("Tiempo total", "Total time")),
            [(f"**{k}**", ", ".join(f"{i} ({reloj(a)})" for i, a, _ in v), reloj(sum(x[2] for x in v))) for k, v in turnos.items()], (6, 16, 4), tamano=10.5, alinear="llc")
    W.h(2, t("Antes de exponer", "Before the presentation"))
    W.lista(t([
        "Ensayar dos veces con reloj. Si alguien pasa su tiempo por más de 5 segundos, cortar una frase, no hablar más rápido.",
        "Abrir la aplicación, el tablero y el repositorio en tres pestañas, y una terminal en la carpeta del proyecto.",
        "Tener el teléfono o el emulador con la aplicación instalada y las medicinas de ejemplo.",
        "Copiar el video a la computadora, por si falla la red.",
    ], [
        "Practice two times with a clock. If you are more than 5 seconds late, cut one sentence. Do not speak faster.",
        "Open the app, the dashboard and the repository in three tabs, and a terminal in the project folder.",
        "Have the phone or the emulator ready, with the app and the sample medicines.",
        "Copy the video to the computer. You may need it if the network fails.",
        "Stop for one second at each period. Say the **bold sounds** in capital letters with more force: MÉ-di-sin.",
    ]))
    W.salto()

    inicio = 0
    for i, (x, es, foto) in enumerate(zip(G["slides"], ES["slides"], fotos), 1):
        tono, fondo = COLOR[x["who"]], FONDO[x["who"]]
        tabla = W.doc.add_table(rows=1, cols=2)
        tabla.alignment, tabla.autofit = WD_TABLE_ALIGNMENT.CENTER, False
        tabla._tbl.tblPr.append(nodo("w:tblLayout", type="fixed"))
        tabla.rows[0]._tr.get_or_add_trPr().append(nodo("w:cantSplit"))
        izq, der = tabla.rows[0].cells
        for c, ancho in ((izq, 11.2), (der, 15.2)):
            c.width, c.vertical_alignment = Cm(ancho), WD_CELL_VERTICAL_ALIGNMENT.TOP
        izq.paragraphs[0].paragraph_format.space_after = Pt(6)
        imagen = izq.paragraphs[0].add_run().add_picture(str(foto), width=Cm(10.7))
        imagen._inline.docPr.set("descr", t(f"Diapositiva {i}", f"Slide {i}"))

        def linea(celda, texto, **k):
            p = celda.add_paragraph()
            p.paragraph_format.space_after, p.paragraph_format.line_spacing = Pt(k.pop("despues", 5)), k.pop("alto", 1.15)
            W.enriquecer(p, texto, **k)
            return p
        linea(izq, f"**{t('Qué hacer', 'What to do')}.** {x['act']}", size=10)
        if L == "en":
            if x["words"]:
                linea(izq, "**Pronunciation.** " + "; ".join(f"{a}: **{b}**" for a, b in x["words"]), size=10)
        p = der.paragraphs[0]
        p.paragraph_format.space_after = Pt(7)
        der._tc.get_or_add_tcPr().append(nodo("w:shd", val="clear", color="auto", fill=fondo))
        margen = nodo("w:tcMar")
        for lado in ("top", "left", "bottom", "right"):
            margen.append(nodo(f"w:{lado}", w=200, type="dxa"))
        der._tc.get_or_add_tcPr().append(margen)
        W.enriquecer(p, f"**{i}. {x['who']}**", size=14, color=tono)
        W.enriquecer(p, t(f"     de {reloj(inicio)} a {reloj(inicio + x['seconds'])} ({x['seconds']} segundos)", f"     from {reloj(inicio)} to {reloj(inicio + x['seconds'])} ({x['seconds']} seconds)"), size=10)
        inicio += x["seconds"]
        largo = len(x["say"]) > 620
        linea(der, x["say"].replace("[", "*[").replace("]", "]*"), size=12 if largo else 13.5, alto=1.25 if largo else 1.35)
        if L == "en":
            linea(der, f"*{es['say'].replace('[', '(').replace(']', ')')}*", size=8.5 if largo else 9.5, color="4A5B66", alto=1.1)
        sep = W.doc.add_paragraph()
        sep.paragraph_format.space_after, sep.paragraph_format.line_spacing = Pt(4), 1

    W.salto()
    W.h(1, t("Preguntas probables", "Possible questions"))
    W.tabla((t("Responde", "Who answers"), t("Pregunta", "Question"), t("Respuesta", "Answer")),
            [(f"**{a}**", b, c + (f" *{e}*" if L == "en" else "")) for (a, b, c), (_, _, e) in zip(G["questions"], ES["questions"])], (4.4, 6.4, 15.6), tamano=10)
    W.propiedades(t("Guion de la exposición de MediFácil", "MediFácil presentation script"), t("Calidad de Software, UNSA", "Software Quality, UNSA"), "MediFácil")
    return W.guardar(d.SALIDA / f"guion/MediFacil-Guion-{L.upper()}.docx")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8")
    with tempfile.TemporaryDirectory() as carpeta:
        terminar([escribir("en", carpeta), escribir("es", carpeta)])
