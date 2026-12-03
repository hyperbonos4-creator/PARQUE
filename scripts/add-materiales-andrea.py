#!/usr/bin/env python3
"""Adds the furniture and plant finishes of the architect's references (Andrea, 3-dic-2026)
to docs/materiales.json. Idempotent: re-running overwrites only these entries.
The floor entries (porcelano_*) come from scripts/make-porcelain.py."""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path = os.path.join(ROOT, "docs", "materiales.json")
SRC = "referencia Andrea 3-dic-2026"
mats = json.load(open(path))

mats["mobiliario_ratan"] = {
    "nombre": "Sillón de ratán natural con espaldar abierto tejido",
    "unidad": "Asiento 0,45 x 0,41 m, altura de asiento 0,42 m, espaldar envolvente hasta 0,86 m; patas de varilla negra tipo horquilla; cojín crema 5 cm",
    "uso": "Todas las sillas de la plazuela (mismas posiciones del DWG, 0,40 m de radio de mesa)",
    "fuente": SRC + " (fotos 3 y 4: sillones de ratán con patas negras y cojín crema)",
    "paleta_albedo": ["#d9b27a", "#f1e9d8"],
    "decision": "Geometría real (aros y costillas de tubo), no una textura: el espaldar queda abierto como en las fotos. Sustituye las sillas de listones de madera oscura.",
}
mats["mobiliario_nogal"] = {
    "nombre": "Mesa bistró cuadrada con tapa de nogal sobre pedestal negro redondo",
    "unidad": "Tapa 0,74 x 0,74 m, espesor 3 cm, altura 0,75 m; pedestal de acero negro Ø 6,4 cm con base Ø 0,44 m",
    "uso": "4 de las 7 mesas de la plazuela (las otras 3 son redondas, tapa de roble claro sobre pedestal de concreto crema)",
    "fuente": SRC + " (foto 4: mesas cuadradas de nogal con pedestal negro)",
    "paleta_albedo": ["#6a4630"],
    "decision": "Veta de nogal procedural a lo largo de la tapa. La huella de 0,74 m cabe dentro de la mesa redonda de 0,80 m del DWG, sin mover posiciones.",
}
mats["mobiliario_roble"] = {
    "nombre": "Listones de roble aceitado (bancas, jardineras con ruedas y deck de la plazuela)",
    "unidad": "Listón 6,5 cm de ancho con junta de 8 mm, canto de 2,8 cm",
    "uso": "Asiento de las bancas-jardinera, revestimiento de las 4 jardineras, deck de la plazuela",
    "fuente": SRC + " (fotos 1 y 2: bancas de concreto con listones de roble, jardineras revestidas en madera)",
    "paleta_albedo": ["#cf9d5d"],
    "decision": "Miel claro aceitado, veta procedural orientada al largo del listón. El deck pasa de cedro oscuro a roble para quedar en la misma familia.",
}
mats["concreto_claro_mobiliario"] = {
    "nombre": "Concreto fundido gris claro y concreto crema liso",
    "unidad": "Módulos de banca 1,5 m (huella del DWG 0,435 m de fondo), jardineras, pedestal redondo Ø 0,32 m con tapa Ø 0,80 m",
    "uso": "Cajones de las bancas-jardinera y de las jardineras (gris claro); pedestal de las mesas redondas y fuente (crema)",
    "fuente": SRC + " (foto 2: bancas de concreto gris claro; foto 3: pedestal cilíndrico crema)",
    "paleta_albedo": ["#e6e9e0", "#f4e8d2"],
    "decision": "Mapa de concreto existente aclarado (tinte mayor que 1) para que se lea claro y no gris oscuro. Fuente: tazón y muros en concreto crema con remate de porcelanato, en lugar de ladrillo.",
}
mats["lona_crema"] = {
    "nombre": "Sombrilla de mercado de lona crema con volante festoneado",
    "unidad": "Ø 3,4 m (2) y Ø 2,6 m (1), borde a 2,16 m, punta a 2,8 m, 16 gajos y 8 costillas",
    "uso": "3 sombrillas sobre las mesas del sur y oriente de la plazuela, con guirnalda de luz cálida en el borde",
    "fuente": SRC + " (foto 3: sombrillas grandes de lona crema con volante festoneado)",
    "paleta_albedo": ["#f0e7d2"],
    "decision": "Radios elegidos para no tocar los faroles del muro sur ni los pilares; los mástiles libres cuentan como obstáculo en el recorrido.",
}
mats.pop("terracota_maceta", None)  # el pasaje queda vacío (cliente 3-dic-2026)
mats.pop("plantas_tropicales", None)  # reemplazadas por plantas finas (cliente 3-dic-2026)
mats["plantas_delicadas"] = {
    "nombre": "Plantas finas de las 4 jardineras y los 2 módulos banca-jardinera de la plazuela",
    "unidad": "Boj recortado bajo (Ø 0,25-0,35 m, h 0,10-0,15 m), pasto mondo (h 0,12-0,17 m), gramíneas con plumas (h 0,28-0,72 m), lavanda (h 0,20-0,56 m), impatiens/begonias blancas y rosa pálido, hortensias pequeñas (cabezas de 0,24-0,34 m) y jazmín colgante; hojas de 1 a 3 cm",
    "uso": "Las 4 jardineras de roble (cama completa con alturas escalonadas) y la franja de siembra de las 2 bancas-jardinera; el pasaje no lleva plantas ni macetas",
    "fuente": "cliente 3-dic-2026 (\"algo más sutil, más delicado\"), paleta crema / roble / ratán de la referencia Andrea",
    "paleta_albedo": ["#3b6636", "#9cae72", "#8c70c7", "#ffffff", "#f6c4cd", "#c9b9ec"],
    "decision": "Tarjetas con alfa pintadas a escala fina (sin hojas grandes), montículos de boj con textura de hoja menuda y un vaivén suave en el shader de vértices. Reemplazan filodendro, monstera y cordyline roja.",
}
mats["puertas_banos"] = {
    "nombre": "Puertas de baño y cabinas: hoja delgada de roble claro, marco fino, herraje de acero cepillado",
    "unidad": "Hoja de 40 mm con chapa de roble claro, marco/jamba de 4 cm en laca blanco cálido, palanca de acero cepillado de 0,12 m, 3 bisagras de acero, mirilla de ocupado/libre en las cabinas; forro de HPL de 12 mm a 2,10 m con luz de 10 cm al piso y zócalo de acero",
    "uso": "Puertas de los baños (bath-1, bath-2) y cabinas; placa de señal BAÑO de acero cepillado con pictograma",
    "fuente": "cliente 3-dic-2026 (\"puertas de los baños más finas, más profesionales\")",
    "paleta_albedo": ["#d9bf98", "#f0ebe0", "#c8ccd0"],
    "decision": "Los muros de las cabinas son los del DWG; el HPL es un forro sobre su cara interior. Las puertas son cerradas por defecto y se abren con E como las demás.",
}
mats["muros_reales"] = {
    "nombre": "Muros del proyecto en revoque liso",
    "unidad": "Solo los polígonos del DWG (A-MUROS, MUROS, PS-ARQ-MUROS, hatch de AR_02, bloques de puerta rellenos), columnas, divisiones y ductos",
    "uso": "Todos los muros de N1; sin zócalos, muretes ni franjas de ladrillo o laja en la plazuela",
    "fuente": "cliente 3-dic-2026 (\"deja los reales completamente, los del proyecto\"); registro src/walls.ts",
    "paleta_albedo": ["#e7d5cf"],
    "decision": "Cada malla de muro sale de src/walls.ts con su entidad de origen; npm run verify comprueba que corresponde al DWG.",
}
for k in ("plaza", "borde", "adoquin", "anden"):
    if k in mats and "referencia Andrea" not in mats[k].get("decision", ""):
        mats[k]["decision"] = (mats[k].get("decision", "") + " | Piso interior sustituido el 3-dic-2026 por porcelanato pulido comercial (ver porcelano_comercial, porcelano_borde, porcelano_salvia; referencia Andrea 3-dic-2026). El adoquín queda solo en la calle y el andén exterior.").strip(" |")

json.dump(mats, open(path, "w"), ensure_ascii=False, indent=2)
print("ok", len(mats))
