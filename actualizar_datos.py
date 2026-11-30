"""Genera plantaciones.json a partir de la base consolidada de plantaciones de ATP.

Uso:
    python actualizar_datos.py                 # descarga el CSV publicado (CSV_URL)
    python actualizar_datos.py archivo.csv     # usa un CSV local

Privacidad: el archivo de salida NO incluye nombres de beneficiarios, fuentes internas
ni observaciones. Las coordenadas exactas se redondean a 3 decimales (unos 100 m).
"""
import csv
import io
import json
import os
import re
import sys
import urllib.request

CSV_URL = os.environ.get(
    "CSV_URL",
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vR7kHC-Y8mbAuePLyIFc9NOHtHwPrMnLp8zYtkru_wV8YUpQ2L7zTOhfT3Gv8TuDKJ8ipe6O3qqQSnC/pub?gid=555240624&single=true&output=csv",
)
SALIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "plantaciones.json")

# Categorías del mapa = columna "Area" de la planilla.
AREAS = {
    "proyectos": "proyectos",
    "institucional": "institucional",
    "paraguay planta": "planta",
    "plantaciones coorporativas": "corporativas",
    "plantaciones corporativas": "corporativas",
}

def categoria(actividad, area):
    """La categoría del mapa es la columna Area de la planilla."""
    return AREAS.get(area.strip().lower(), "proyectos")


def entero(v):
    """Cantidad de árboles: acepta 1,000 y 1.000 como separador de miles."""
    v = (v or "").strip().replace(",", "")
    if re.fullmatch(r"\d{1,3}(\.\d{3})+", v):
        v = v.replace(".", "")
    try:
        return int(round(float(v)))
    except ValueError:
        return 0


def decimal(v):
    v = (v or "").strip().strip(",;").replace(",", ".")
    try:
        return float(v)
    except ValueError:
        return None


def limpio(v):
    return " ".join((v or "").replace("_", " ").split())


def main():
    if len(sys.argv) > 1:
        texto = open(sys.argv[1], encoding="utf-8").read()
    else:
        with urllib.request.urlopen(CSV_URL, timeout=60) as r:
            texto = r.read().decode("utf-8")

    filas = list(csv.DictReader(io.StringIO(texto)))
    registros, omitidos = [], 0
    for f in filas:
        lon, lat = decimal(f.get("Coord_X")), decimal(f.get("Coord_Y"))
        if lon is None or lat is None or not (-63 < lon < -40 and -35 < lat < -15):
            # Sin ubicación conocida (p. ej. donaciones del vivero): se cuenta en los totales
            # y se lista aparte, pero no se dibuja en el mapa.
            lon = lat = None
            omitidos += 1
        exacta = limpio(f.get("Precision_ubicacion")).lower().startswith("exact")
        nd = 3 if exacta else 4
        anio = f.get("Ano_plan", "").strip()
        ha = decimal(f.get("Superficie_ha"))
        registros.append([
            round(lat, nd) if lat is not None else None, round(lon, nd) if lon is not None else None,
            limpio(f.get("Actividad")) or "Sin dato",
            categoria(limpio(f.get("Actividad")), f.get("Area", "")),
            int(anio) if anio.isdigit() else None,
            limpio(f.get("Departamento")), limpio(f.get("Distrito")), limpio(f.get("Comunidad")),
            limpio(f.get("Especies_plantadas")), limpio(f.get("Sist_forestal_impl")),
            entero(f.get("Arboles_plantados")), round(ha, 2) if ha else 0,
            1 if exacta else 0,
            1 if "calculada" in (f.get("Observaciones") or "").lower() else 0,
        ])

    salida = {
        "campos": ["lat", "lon", "actividad", "categoria", "anio", "departamento", "distrito",
                   "comunidad", "especies", "sistema", "arboles", "ha", "exacta", "estimada"],
        "registros": registros,
    }
    with open(SALIDA, "w", encoding="utf-8") as fh:
        json.dump(salida, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(registros)} registros escritos ({omitidos} sin ubicación, listados aparte)")


if __name__ == "__main__":
    main()
