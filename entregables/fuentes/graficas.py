"""Gráficas del informe, el artículo y las diapositivas, en español e inglés.
Uso: python entregables/fuentes/graficas.py   ->  entregables/fuentes/figuras/es-*.png y en-*.png"""
from collections import Counter

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.patches import FancyBboxPatch

import datos as d

for f in (d.RAIZ / "assets/fonts").glob("*.ttf"):
    font_manager.fontManager.addfont(str(f))
# Paleta comprobada para daltonismo y contraste sobre blanco
VERDE, CORAL, VIOLETA = "#00A096", "#D9502F", "#51459E"
TINTA, GRIS, LINEA, SUAVE = "#12304A", "#45606E", "#D7E4E4", "#C9D6D8"
plt.rcParams.update({
    "font.family": "Atkinson Hyperlegible Next", "font.size": 11, "text.color": TINTA, "axes.labelcolor": GRIS, "xtick.color": GRIS, "ytick.color": TINTA,
    "axes.edgecolor": LINEA, "axes.spines.top": False, "axes.spines.right": False, "axes.grid": False, "figure.dpi": 100, "savefig.dpi": 220, "axes.axisbelow": True,
})
L = "es"
t = lambda es, en: es if L == "es" else en
n = lambda v, k=1: d.num(v, L, k)
p = lambda v, k=1: n(v, k) + t("\u00a0%", "%")


def guardar(fig, nombre):
    d.FIGURAS.mkdir(parents=True, exist_ok=True)
    fig.savefig(d.FIGURAS / f"{L}-{nombre}.png", bbox_inches="tight", facecolor="white", pad_inches=0.08)
    plt.close(fig)


def barras(nombre, filas, texto, ancho=6.4, color=VERDE, resaltar=None, intervalos=None, maximo=None, eje=None):
    """Barras horizontales con su valor escrito: filas = [(etiqueta, valor)], de arriba abajo."""
    fig, ax = plt.subplots(figsize=(ancho, 0.42 * len(filas) + 0.5))
    y = range(len(filas))[::-1]
    v = [f[1] for f in filas]
    tope = maximo or max(v) * 1.0
    ax.barh(list(y), v, height=0.62, color=[CORAL if resaltar and f[0] in resaltar else color for f in filas])
    for i, (yy, x) in enumerate(zip(y, v)):
        fin = x
        if intervalos:
            a, b = intervalos[i]
            ax.plot([a, b], [yy, yy], color=TINTA, lw=1.4, solid_capstyle="butt")
            for e in (a, b):
                ax.plot([e, e], [yy - 0.13, yy + 0.13], color=TINTA, lw=1.4)
            fin = b
        ax.text(fin + tope * 0.015, yy, texto(x, i), va="center", ha="left", color=TINTA)
    ax.set_yticks(list(y), [f[0] for f in filas])
    ax.tick_params(length=0)
    ax.set_xlim(0, tope * 1.02)
    ax.spines["bottom"].set_visible(False)
    ax.set_xticks([])
    if eje:
        ax.set_xlabel(eje)
    guardar(fig, nombre)


def pareto():
    causa_en = {"Código": "Code", "Requisito": "Requirement", "Diseño": "Design", "Datos": "Data", "Pruebas": "Tests", "Configuración": "Configuration", "Dependencias": "Dependencies"}
    c = Counter(x["causa"] for x in d.defectos).most_common()
    total = sum(v for _, v in c)
    acumulado, filas = 0, []
    for k, v in c:
        acumulado += v
        filas.append((t(k, causa_en.get(k, k)), v, 100 * acumulado / total))
    barras("pareto", [f[:2] for f in filas], lambda x, i: t(f"{x}  (acumulado {n(filas[i][2], 0)}\u00a0%)", f"{x}  (cumulative {n(filas[i][2], 0)}%)"), maximo=filas[0][1] * 1.45, resaltar=None)


ETAPA = {  # cómo se halló cada defecto, agrupado por técnica
    "Revisión estática e inspección": ("Static analysis and inspection", ["Revisión", "Inspección", "Métricas", "Auditoría de dependencias", "Análisis de riesgos", "Recorrido"]),
    "Pruebas automáticas": ("Automated tests", ["Prueba", "Cobertura", "Auditoría automática", "Análisis de valores", "Validación", "GitHub Actions", "Puerta de calidad"]),
    "Mutación y siembra de fallos": ("Mutation and fault seeding", ["Inyección", "Siembra", "Pruebas de mutación"]),
    "Experimentos con datos": ("Experiments with data", ["Experimento"]),
    "Uso exploratorio y emulador": ("Exploratory use and emulator", ["Uso exploratorio", "Sesión", "Primer despliegue", "Grabación"]),
}


def tecnica(origen):
    orden = ["Mutación y siembra de fallos", "Experimentos con datos", "Uso exploratorio y emulador", "Revisión estática e inspección", "Pruebas automáticas"]
    for k in orden:
        if any(origen.startswith(x) for x in ETAPA[k][1]):
            return k
    raise ValueError(origen)


def hallazgo():
    c = Counter(tecnica(x["origen"]) for x in d.defectos).most_common()
    barras("como-se-hallo", [(t(k, ETAPA[k][0]), v) for k, v in c], lambda x, i: n(x, 0), maximo=c[0][1] * 1.1)


def capas():
    """Defectos inyectados que detectan las pruebas, por capa, con la meta."""
    filas = sorted(((t(*d.CAPA[x["name"]]), x["score"]) for x in d.puerta["mutacion"]["porCapa"]), key=lambda x: -x[1])
    fig, ax = plt.subplots(figsize=(6.4, 0.4 * len(filas) + 0.7))
    y = list(range(len(filas)))[::-1]
    ax.barh(y, [f[1] for f in filas], height=0.6, color=VERDE)
    for yy, f in zip(y, filas):
        ax.text(f[1] + 1, yy, p(f[1]), va="center")
    meta = d.medida["MA-2"]["meta"]
    ax.axvline(meta, color=CORAL, lw=1.6, ls=(0, (4, 3)))
    ax.text(meta - 1, len(filas) - 0.42, t(f"Meta: {meta}\u00a0%", f"Target: {meta}%"), color=CORAL, ha="right", va="bottom")
    ax.set_yticks(y, [f[0] for f in filas]); ax.tick_params(length=0); ax.set_xticks([]); ax.set_xlim(0, 112); ax.spines["bottom"].set_visible(False)
    guardar(fig, "mutacion-capas")


def brecha():
    """Por capa, antes de las pruebas de límites: lo que promete la cobertura y lo que las pruebas notan."""
    q = sorted(d.cobertura_mutacion["capas"], key=lambda x: x["porcentaje"])[::-1]
    fig, ax = plt.subplots(figsize=(6.4, 0.42 * len(q) + 1))
    y = list(range(len(q)))[::-1]
    for yy, x in zip(y, q):
        ax.plot([x["porcentaje"], x["ramas"]], [yy, yy], color=SUAVE, lw=2.5, zorder=1)
        ax.text(x["porcentaje"] - 1.3, yy, n(x["porcentaje"]), va="center", ha="right", fontsize=10)
        ax.text(x["ramas"] + 1.3, yy, n(x["ramas"]), va="center", ha="left", fontsize=10)
    ax.scatter([x["ramas"] for x in q], y, color=GRIS, s=56, zorder=2, label=t("Cobertura de ramas", "Branch coverage"))
    ax.scatter([x["porcentaje"] for x in q], y, color=CORAL, s=56, zorder=3, label=t("Defectos inyectados detectados", "Injected defects detected"))
    ax.set_yticks(y, [t(*d.CAPA[x["capa"]]) for x in q]); ax.tick_params(length=0); ax.set_xlim(50, 108); ax.set_ylim(-0.6, len(q) - 0.4)
    ax.set_xticks([60, 80, 100], [p(v, 0) for v in (60, 80, 100)]); ax.grid(axis="x", color=LINEA, lw=0.8); ax.spines["left"].set_visible(False)
    ax.legend(frameon=False, loc="lower center", bbox_to_anchor=(0.45, 1.0), ncol=2)
    guardar(fig, "brecha")


def versiones():
    """La puerta 1.1.0 decía 100 de 100: qué detectaba de verdad, frente a la 2.0.0."""
    v1, v2 = d.mutacion_v1, d.puerta["mutacion"]
    s1, s2 = d.sensibilidad_v1, d.sensibilidad
    peor1 = min(x["score"] for x in v1["byLayer"]); peor2 = min(x["score"] for x in v2["porCapa"])
    grupos = [
        (t("Fallos graves que la\npuerta rechaza", "Severe faults that\nthe gate rejects"), 100 * s1["detectados"] / s1["total"], 100 * s2["detectados"] / s2["total"]),
        (t("Defectos inyectados\ndetectados, total", "Injected defects\ndetected, overall"), v1["score"], v2["porcentaje"]),
        (t("Defectos inyectados\ndetectados, peor capa", "Injected defects\ndetected, worst layer"), peor1, peor2),
    ]
    fig, ax = plt.subplots(figsize=(6.6, 3.1))
    for i, (_, a, b) in enumerate(grupos):
        for x, v, c in ((i - 0.2, a, CORAL), (i + 0.2, b, VERDE)):
            ax.bar(x, max(v, 0.6), width=0.36, color=c)
            ax.text(x, v + 2, p(v), ha="center")
    ax.set_xticks(range(3), [g[0] for g in grupos]); ax.tick_params(length=0); ax.set_yticks([]); ax.spines["left"].set_visible(False); ax.set_ylim(0, 122)
    for x, c, txt in ((-0.45, CORAL, t("Versión 1.1.0, «100 de 100»", "Version 1.1.0, “100 out of 100”")), (1.0, VERDE, t("Versión 2.0.0", "Version 2.0.0"))):
        ax.add_patch(FancyBboxPatch((x, 115), 0.07, 5, boxstyle="square,pad=0", color=c, lw=0)); ax.text(x + 0.12, 117.5, txt, va="center")
    guardar(fig, "versiones")


def riesgos():
    r = sorted(((x["id"], x["npr"], x["nprResidual"]) for x in d.riesgos), key=lambda x: (x[1], x[2]))
    fig, ax = plt.subplots(figsize=(6.4, 0.32 * len(r) + 0.9))
    for y, (_, a, b) in enumerate(r):
        ax.plot([b, a], [y, y], color=SUAVE, lw=2.5, zorder=1)
    ax.scatter([x[1] for x in r], range(len(r)), color=CORAL, s=52, zorder=2, label=t("Antes de los controles", "Before the controls"))
    ax.scatter([x[2] for x in r], range(len(r)), color=VERDE, s=52, zorder=2, label=t("Después", "After"))
    ax.axvline(30, color=GRIS, lw=1, ls=(0, (4, 3))); ax.text(31, -0.75, t("Máximo aceptado: 30", "Highest accepted: 30"), color=GRIS, fontsize=9.5)
    ax.set_yticks(range(len(r)), [x[0] for x in r]); ax.tick_params(length=0); ax.set_xlim(0, 86); ax.set_ylim(-1.1, len(r) - 0.4)
    ax.set_xlabel(t("Número de prioridad de riesgo (severidad × ocurrencia × detección)", "Risk priority number (severity × occurrence × detection)"))
    ax.legend(frameon=False, loc="lower right", bbox_to_anchor=(1, 0.08))
    guardar(fig, "riesgos")


def voz():
    niveles = d.voz["levels"]
    x = [100 * q["wordErrors"] for q in niveles]
    fig, ax = plt.subplots(figsize=(6.4, 3))
    for clave, color, nombre in (("exactRate", VERDE, t("Entendió exacto", "Exactly understood")), ("wrongRate", CORAL, t("Propuso otra cosa", "Proposed something else"))):
        y = [100 * q[clave] for q in niveles]
        ax.plot(x, y, color=color, lw=2.2, marker="o", ms=6.5)
        for a, b in zip(x, y):
            ax.annotate(p(b), (a, b), textcoords="offset points", xytext=(0, 8), ha="center", fontsize=10)
        ax.annotate(nombre, (x[-1], y[-1]), textcoords="offset points", xytext=(26, 0), va="center", color=color, fontweight="semibold")
    ax.set_xticks(x, [p(v, 0) for v in x]); ax.set_ylim(0, 112); ax.set_yticks([0, 50, 100], [p(v, 0) for v in (0, 50, 100)]); ax.grid(axis="y", color=LINEA, lw=0.8)
    ax.set_xlabel(t("Palabras cambiadas a propósito", "Words changed on purpose")); ax.spines["left"].set_visible(False); ax.tick_params(length=0); ax.set_xlim(-2, 42)
    ax.spines["bottom"].set_bounds(-2, 32)
    guardar(fig, "voz")


def pastillas():
    q = d.pastillas
    filas = [(t("Solo apariencia: la primera", "Look alone: first"), q["byLook"]["top1"]), (t("Solo apariencia: entre cinco", "Look alone: first five"), q["byLook"]["top5"]),
             (t("Con el código: la primera", "With the code: first"), q["withCode"]["top1"]), (t("Con el código: entre cinco", "With the code: first five"), q["withCode"]["top5"]),
             (t("Entre cinco medicinas propias", "Among five own medicines"), q["fiveMedicines"]["nearestIsRight"])]
    barras("pastillas", [(a, 100 * b["value"]) for a, b in filas], lambda x, i: p(x), intervalos=[(100 * b["low"], 100 * b["high"]) for _, b in filas], maximo=100)


def opiniones():
    en = {"Publicidad o cobro por lo básico": "Ads or payment for the basics", "Se cierra o falla": "Crashes or fails", "El aviso no llega o no suena": "The reminder does not arrive",
          "Horarios que no se adaptan": "Schedules that do not fit", "Pantallas difíciles o recargadas": "Difficult or crowded screens", "Datos perdidos o cuenta obligada": "Lost data or forced account"}
    s = d.resenas["subjects"]
    barras("resenas", [(t(x["subject"], en[x["subject"]]), x["percent"]) for x in s], lambda x, i: f"{p(x)}  ({s[i]['reviews']})", intervalos=[(x["low"], x["high"]) for x in s], maximo=37)


def olvidos():
    m = d.riesgo["scenarios"]["reference"]["methods"]
    filas = [(t("Último resultado", "Last outcome"), "lastOutcome"), (t("Tasa de la persona", "Rate of the person"), "patientRate"), (t("Modelo fijo", "Fixed model"), "fixedModel"), (t("Aprende en el teléfono", "Learns on the phone"), "onDevice")]
    fig, ax = plt.subplots(figsize=(6.4, 2.2))
    for y, (nombre, k) in enumerate(filas[::-1]):
        a = m[k]["auc"]; c = VERDE if k == "onDevice" else GRIS
        ax.plot([a["low"], a["high"]], [y, y], color=c, lw=2.4); ax.scatter([a["value"]], [y], color=c, s=58, zorder=3)
        ax.text(a["high"] + 0.006, y, n(a["value"], 3), va="center")
    ax.axvline(0.5, color=LINEA, lw=1.2); ax.text(0.503, 3.45, t("azar", "chance"), color=GRIS, fontsize=9.5)
    ax.set_yticks(range(4), [f[0] for f in filas[::-1]]); ax.set_xlim(0.49, 0.8); ax.set_ylim(-0.5, 3.8); ax.tick_params(length=0); ax.spines["left"].set_visible(False)
    ax.set_xticks([0.5, 0.6, 0.7, 0.8], [n(v) for v in (0.5, 0.6, 0.7, 0.8)]); ax.set_xlabel(t("Área bajo la curva ROC, 400 pacientes simulados", "Area under the ROC curve, 400 simulated patients"))
    guardar(fig, "olvidos")


def android():
    en = {"App abierta": "App open", "App cerrada y pantalla apagada": "App closed, screen off", "Reposo profundo (Doze)": "Deep sleep (Doze)", "Ahorro de batería": "Battery saver",
          "Después de reiniciar, sin abrir la app": "After a restart, app not opened"}
    grupos = {}
    for r in d.avisos["resultados"]:
        grupos.setdefault(r["condicion"], []).append(r["retrasoMs"])
    c = list(grupos.items())[::-1]
    fig, ax = plt.subplots(figsize=(6.4, 0.42 * len(c) + 1))
    for y, (_, ms) in enumerate(c):
        ms = [max(1, v) for v in ms if v is not None]
        ax.scatter(ms, [y] * len(ms), s=58, color=VERDE, alpha=0.75, edgecolor="white", lw=1)
    ax.set_yticks(range(len(c)), [t(k, en[k]) for k, _ in c]); ax.tick_params(length=0); ax.set_ylim(-0.6, len(c) - 0.4)
    ax.set_xscale("log"); ax.set_xlim(5, 70000); ax.set_xticks([10, 100, 1000, 10000, 60000], ["10 ms", "100 ms", "1 s", "10 s", "1 min"]); ax.minorticks_off()
    ax.grid(axis="x", color=LINEA, lw=0.8); ax.spines["left"].set_visible(False); ax.set_xlabel(t("Retraso del aviso (escala logarítmica)", "Delay of the reminder (logarithmic scale)"))
    guardar(fig, "android")


def niveles():
    """Cuántas comprobaciones hay en cada nivel."""
    q = d.puerta
    filas = [(t("Fallos sembrados contra toda la puerta", "Faults seeded against the whole gate"), d.sensibilidad["total"]), (t("Pruebas de punta a punta (× 3 corridas)", "End-to-end tests (× 3 runs)"), q["e2e"]["corridas"][0]["total"]),
             (t("Pruebas unitarias y de contrato", "Unit and contract tests"), q["unitarias"]["total"]), (t("Defectos inyectados en el código", "Defects injected in the code"), q["mutacion"]["total"])]
    barras("niveles", filas, lambda x, i: n(x, 0), maximo=filas[-1][1] * 1.12)


if __name__ == "__main__":
    for L in ("es", "en"):
        for f in (pareto, hallazgo, capas, brecha, versiones, riesgos, voz, pastillas, opiniones, olvidos, android, niveles):
            f()
    print(len(list(d.FIGURAS.glob("*.png"))), "figuras")
