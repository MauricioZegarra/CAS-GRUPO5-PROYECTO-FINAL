"""Cifras de los entregables. Todo sale de la última medición: aquí no se escribe ningún resultado a mano."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
SALIDA = RAIZ / "entregables"
CAPTURAS = RAIZ / "docs/img/capturas"
FIGURAS = SALIDA / "fuentes/figuras"
URL = "https://medifacil-teal.vercel.app"
REPO = "https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL"


def leer(ruta):
    return json.loads((RAIZ / ruta).read_text(encoding="utf8"))


puerta = leer("quality/resultados/informe.json")
medida = {m["id"]: m for m in puerta["modelo"]}
voz = leer("research/out/voice.json")
voz_ciega = leer("research/out/voice-blind-first.json")
pastillas = leer("research/out/pills.json")
cajas = leer("research/out/ocr.json")
riesgo = leer("research/out/risk.json")
resenas = leer("research/out/reviews.json")
etiquetas = leer("research/out/interactions.json")
mutacion_v1 = leer("research/out/rq1-mutation-v1.1.0.json")
cobertura_mutacion = leer("research/out/rq2-cobertura-y-mutacion.json")
avisos = leer("quality/resultados/avisos-android.json")
sensibilidad_v1 = leer("research/out/rq1-sensitivity-v1.1.0.json")
sensibilidad_primera = leer("research/out/rq1-sensitivity-v2-first.json")
sensibilidad = puerta["sensibilidad"]
defectos, riesgos, requisitos = puerta["defectos"], puerta["riesgos"], puerta["requisitos"]

EQUIPO = [
    ("Cari Quispe, Juan Manuel", "Pruebas en dispositivos", "Device testing"),
    ("Chura Monroy, Daniel Wilston", "Usabilidad y accesibilidad", "Usability and accessibility"),
    ("Lopez Arela, Ower Frank", "Líder de calidad y desarrollo", "Quality and development lead"),
    ("Phocco Tapia, Alejandro Josue", "Datos y requisitos", "Data and requirements"),
    ("Zegarra Puma, Mauricio Eduardo", "Configuración y producto", "Configuration and product"),
]
CARACTERISTICA_EN = {
    "Adecuación funcional": "Functional suitability", "Fiabilidad": "Reliability", "Capacidad de interacción": "Interaction capability",
    "Seguridad": "Security", "Protección": "Safety", "Eficiencia de desempeño": "Performance efficiency",
    "Mantenibilidad": "Maintainability", "Compatibilidad": "Compatibility", "Flexibilidad": "Flexibility",
}
CAPA = {
    "ai": ("Estimación", "Estimation"), "application": ("Casos de uso", "Use cases"), "assistant": ("Asistente", "Assistant"), "domain": ("Reglas", "Rules"),
    "interop": ("Archivos", "Files"), "knowledge": ("Catálogo", "Catalogue"), "notifications": ("Avisos", "Reminders"), "storage": ("Almacenamiento", "Storage"),
    "vision": ("Imagen", "Vision"), "data": ("Datos de muestra", "Sample data"), "i18n": ("Textos", "Texts"), "platform": ("Dispositivo", "Device"), "ui": ("Pantallas", "Screens"),
}


def num(valor, idioma="es", decimales=1):
    """1234.5 -> 1 234,5 en español y 1,234.5 en inglés, sin decimales cuando son cero."""
    texto = f"{valor:,.{decimales}f}"
    if decimales:
        texto = texto.rstrip("0").rstrip(".")
    return texto.replace(",", "\u00a0").replace(".", ",") if idioma == "es" else texto


def pct(proporcion, idioma="es", decimales=1):
    """0.123 -> 12,3 %"""
    return num(100 * proporcion, idioma, decimales) + ("\u00a0%" if idioma == "es" else "%")


def rango(x, idioma="es"):
    """Intervalo de confianza de una proporción: 68,0 a 73,0 %"""
    a, b = (num(100 * x[k], idioma) for k in ("low", "high"))
    return f"{a} a {b}\u00a0%" if idioma == "es" else f"{a}–{b}%"


def valor(id_, idioma="es"):
    m = medida[id_]
    unidad = {"%": "\u00a0%" if idioma == "es" else "%", "": ""}.get(m["unidad"], "\u00a0" + m["unidad"])
    return num(m["valor"], idioma) + unidad
