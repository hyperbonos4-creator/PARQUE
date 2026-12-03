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
mats["terracota_maceta"] = {
    "nombre": "Maceta redonda grande de terracota sobre base rodante negra",
    "unidad": "Ø 0,76 m, altura 0,70 m sobre base negra de 0,12 m con 4 ruedas",
    "uso": "4 macetas escalonadas en el pasaje de ingreso, dejando mínimo 1,40 m de paso libre y lejos de las puertas de locales",
    "fuente": SRC + " (foto 1: macetas redondas de terracota sobre ruedas junto al pasillo)",
    "paleta_albedo": ["#8d5240"],
    "decision": "No están en el plano: son una propuesta de la arquitecta, marcada como tal.",
}
mats["plantas_tropicales"] = {
    "nombre": "Plantas de hoja grande: filodendro, monstera y cordyline roja",
    "unidad": "Tarjetas de hoja con alfa (no masas), peciolos de varilla; claros de 0,8 a 1,15 m de alto",
    "uso": "Las 4 jardineras de la plazuela y las 4 macetas rodantes del pasaje",
    "fuente": SRC + " (fotos 1 y 2: follaje tropical abundante y cordyline roja)",
    "paleta_albedo": ["#2f7a3a", "#43904a", "#7a1b27"],
    "decision": "Hojas pintadas con nervaduras y las aberturas de la monstera; reemplazan las palmeras y arbustos florales anteriores en la plazuela.",
}
for k in ("plaza", "borde", "adoquin", "anden"):
    if k in mats and "referencia Andrea" not in mats[k].get("decision", ""):
        mats[k]["decision"] = (mats[k].get("decision", "") + " | Piso interior sustituido el 3-dic-2026 por porcelanato pulido comercial (ver porcelano_comercial, porcelano_borde, porcelano_salvia; referencia Andrea 3-dic-2026). El adoquín queda solo en la calle y el andén exterior.").strip(" |")

json.dump(mats, open(path, "w"), ensure_ascii=False, indent=2)
print("ok", len(mats))
