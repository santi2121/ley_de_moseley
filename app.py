from flask import Flask, render_template, request, jsonify
import math

app = Flask(__name__)

ELEMENTS = {
    "Ca": {"name": "Calcio", "Z": 20, "series": "K"},
    "Sc": {"name": "Escandio", "Z": 21, "series": "K"},
    "Ti": {"name": "Titanio", "Z": 22, "series": "K"},
    "V":  {"name": "Vanadio", "Z": 23, "series": "K"},
    "Cr": {"name": "Cromo", "Z": 24, "series": "K"},
    "Mn": {"name": "Manganeso", "Z": 25, "series": "K"},
    "Fe": {"name": "Hierro", "Z": 26, "series": "K"},
    "Co": {"name": "Cobalto", "Z": 27, "series": "K"},
    "Ni": {"name": "Níquel", "Z": 28, "series": "K"},
    "Cu": {"name": "Cobre", "Z": 29, "series": "K"},
    "Zn": {"name": "Zinc", "Z": 30, "series": "K"},
    "Ga": {"name": "Galio", "Z": 31, "series": "K"},
    "Ge": {"name": "Germanio", "Z": 32, "series": "K"},
    "As": {"name": "Arsénico", "Z": 33, "series": "K"},
    "Se": {"name": "Selenio", "Z": 34, "series": "K"},
    "Br": {"name": "Bromo", "Z": 35, "series": "K"},
    "Kr": {"name": "Kriptón", "Z": 36, "series": "K"},
    "Rb": {"name": "Rubidio", "Z": 37, "series": "K"},
    "Sr": {"name": "Estroncio", "Z": 38, "series": "K"},
    "Y":  {"name": "Itrio", "Z": 39, "series": "K"},
    "Zr": {"name": "Zirconio", "Z": 40, "series": "K"},
    "Nb": {"name": "Niobio", "Z": 41, "series": "K"},
    "Mo": {"name": "Molibdeno", "Z": 42, "series": "K"},
    "Tc": {"name": "Tecnecio", "Z": 43, "series": "K"},
    "Ru": {"name": "Rutenio", "Z": 44, "series": "K"},
    "Rh": {"name": "Rodio", "Z": 45, "series": "K"},
    "Pd": {"name": "Paladio", "Z": 46, "series": "K"},
    "Ag": {"name": "Plata", "Z": 47, "series": "K"},
    "Cd": {"name": "Cadmio", "Z": 48, "series": "K"},
    "In": {"name": "Indio", "Z": 49, "series": "K"},
    "Sn": {"name": "Estaño", "Z": 50, "series": "K"},
}

SERIES_CONSTANTS = {
    "K": {"a": 1, "sigma": 1, "n1": 1, "n2": 2, "label": "Kα"},
    "L": {"a": 7.4e13, "sigma": 7.4, "n1": 2, "n2": 3, "label": "Lα"},
}

def moseley_frequency(Z, series="K"):
    s = SERIES_CONSTANTS[series]
    sigma = s["sigma"]
    n1 = s["n1"]
    n2 = s["n2"]
    R = 1.097e7
    c = 3e8
    freq = R * c * (Z - sigma)**2 * (1/n1**2 - 1/n2**2)
    return freq

def frequency_to_wavelength(freq):
    c = 3e8
    return c / freq

def frequency_to_energy_keV(freq):
    h = 6.626e-34
    eV = 1.602e-19
    return (h * freq) / eV / 1000

def sqrt_frequency(freq):
    return math.sqrt(freq)

@app.route("/")
def index():
    return render_template("index.html", elements=ELEMENTS)

@app.route("/calculate", methods=["POST"])
def calculate():
    data = request.json
    Z = int(data.get("Z", 20))
    series = data.get("series", "K")
    element_symbol = data.get("element", "Ca")

    if series not in SERIES_CONSTANTS:
        return jsonify({"error": "Serie no válida"}), 400

    s = SERIES_CONSTANTS[series]
    sigma = s["sigma"]
    n1 = s["n1"]
    n2 = s["n2"]
    R = 1.097e7
    c_light = 3e8
    h = 6.626e-34
    eV = 1.602e-19

    freq = moseley_frequency(Z, series)
    wavelength = frequency_to_wavelength(freq)
    energy_keV = frequency_to_energy_keV(freq)
    sqrt_freq = sqrt_frequency(freq)

    steps = [
        {
            "step": 1,
            "title": "Identificar los parámetros de la serie",
            "formula": f"Serie {s['label']}: n₁ = {n1}, n₂ = {n2}, σ = {sigma}",
            "explanation": f"Para la serie {s['label']}, el electrón transita desde el nivel n={n2} al nivel n={n1}. La constante de apantallamiento σ = {sigma} representa el efecto de blindaje de los demás electrones sobre el núcleo.",
            "result": None
        },
        {
            "step": 2,
            "title": "Número atómico efectivo",
            "formula": f"Z_eff = Z - σ = {Z} - {sigma} = {Z - sigma:.1f}",
            "explanation": f"El número atómico efectivo Z_eff = {Z - sigma:.1f} representa la carga nuclear que 'siente' el electrón que realiza la transición, descontando el apantallamiento de los electrones internos.",
            "result": f"Z_eff = {Z - sigma:.1f}"
        },
        {
            "step": 3,
            "title": "Aplicar la Ley de Moseley",
            "formula": f"f = R · c · (Z - σ)² · (1/n₁² - 1/n₂²)",
            "explanation": f"R = 1.097 × 10⁷ m⁻¹ (Constante de Rydberg), c = 3 × 10⁸ m/s (velocidad de la luz). Esta ley fue formulada por Henry Moseley en 1913 y reveló que la frecuencia de los rayos X característicos depende del número atómico Z.",
            "result": None
        },
        {
            "step": 4,
            "title": "Calcular el término diferencial",
            "formula": f"(1/n₁² - 1/n₂²) = (1/{n1}² - 1/{n2}²) = {(1/n1**2 - 1/n2**2):.4f}",
            "explanation": "Este término proviene de la fórmula de Rydberg para transiciones electrónicas. Representa la diferencia de energía entre los niveles cuánticos involucrados en la transición.",
            "result": f"{(1/n1**2 - 1/n2**2):.4f}"
        },
        {
            "step": 5,
            "title": "Frecuencia de los rayos X",
            "formula": f"f = {R:.3e} × {c_light:.2e} × ({Z - sigma:.1f})² × {(1/n1**2 - 1/n2**2):.4f}",
            "explanation": "Sustituimos todos los valores en la ecuación de Moseley. El resultado es la frecuencia de los rayos X emitidos cuando un electrón cae al nivel más bajo.",
            "result": f"f = {freq:.4e} Hz"
        },
        {
            "step": 6,
            "title": "Raíz cuadrada de la frecuencia",
            "formula": f"√f = {sqrt_freq:.4e} Hz^(1/2)",
            "explanation": "La relación lineal entre √f y Z es la esencia de la Ley de Moseley: √f = a(Z - b), donde a y b son constantes para cada serie. Esta linealidad fue la prueba definitiva del número atómico como propiedad fundamental.",
            "result": f"√f = {sqrt_freq:.4e} Hz½"
        },
        {
            "step": 7,
            "title": "Longitud de onda",
            "formula": f"λ = c / f = {c_light:.2e} / {freq:.4e}",
            "explanation": "Los rayos X característicos están en el rango de longitudes de onda de 0.01 a 10 nm (10 pm a 10,000 pm). Esta longitud de onda es lo suficientemente pequeña para difractarse en redes cristalinas.",
            "result": f"λ = {wavelength*1e12:.4f} pm"
        },
        {
            "step": 8,
            "title": "Energía del fotón",
            "formula": f"E = h·f = {h:.3e} × {freq:.4e}",
            "explanation": "La energía del fotón de rayos X en keV (kilo-electronvoltios). Esta energía es característica de cada elemento y permite identificarlo mediante espectroscopía de rayos X (técnica XRF).",
            "result": f"E = {energy_keV:.4f} keV"
        }
    ]

    all_elements_data = []
    for sym, el in ELEMENTS.items():
        f = moseley_frequency(el["Z"], series)
        all_elements_data.append({
            "symbol": sym,
            "name": el["name"],
            "Z": el["Z"],
            "sqrt_freq": math.sqrt(f),
            "freq": f,
            "wavelength_pm": frequency_to_wavelength(f) * 1e12,
            "energy_keV": frequency_to_energy_keV(f),
        })

    return jsonify({
        "element": element_symbol,
        "Z": Z,
        "series": series,
        "series_label": s["label"],
        "frequency": freq,
        "sqrt_frequency": sqrt_freq,
        "wavelength_pm": wavelength * 1e12,
        "energy_keV": energy_keV,
        "steps": steps,
        "all_elements": all_elements_data
    })

@app.route("/compare", methods=["POST"])
def compare():
    data = request.json
    elements_list = data.get("elements", [])
    series = data.get("series", "K")
    results = []
    for sym in elements_list:
        if sym in ELEMENTS:
            el = ELEMENTS[sym]
            freq = moseley_frequency(el["Z"], series)
            results.append({
                "symbol": sym,
                "name": el["name"],
                "Z": el["Z"],
                "sqrt_freq": math.sqrt(freq),
                "freq": freq,
                "wavelength_pm": frequency_to_wavelength(freq) * 1e12,
                "energy_keV": frequency_to_energy_keV(freq),
            })
    return jsonify({"results": results})

if __name__ == "__main__":
    app.run(debug=True)
