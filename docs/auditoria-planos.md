# Auditoría modelo ↔ planos — Nivel 1, plazuela y calles

Fecha: 2026-12-03. Alcance: solo nivel 1 (N+0), plazoleta, pasaje y andenes.
No incluye sótanos/parqueaderos ni pisos 2–7.

Fuente de los números: `scripts/audit-plans.py` lee el DXF convertido del DWG y los
vectores de AR_02 / AR_06 y escribe `src/data/nivel1.audit.json` (solo números derivados).
`npm run verify` vuelve a comprobar **183 medidas** contra ese archivo (tolerancia 1 cm en
geometría del DWG; 5 mm en rectángulos de la plazoleta).

## 1. Archivos revisados

| Archivo | Contenido | Uso |
|---|---|---|
| ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg ($TDUPDATE 2026-10-21 04:04) | 182 capas, 894 bloques. N1 usa A-MUROS, MUROS, PS-ARQ-MUROS, PS-ARQ-PUERTAS, ESCALERAS, E04- MOBILIARIO, E05- EJE APARATOS SANIT, SANITARIO1, X-253 (plazoleta: X-PISOS, X-MUEBLES, Z-ARBOLES, A_HARB1, X-VIVIENDA), X-AREAS, PS-LD-253, VIAS | **Gobierna** (es el más reciente) |
| Layout1.pdf — AR_01 | Planta sótanos 2 y 3 | Fuera de alcance (revisada, sin datos de N1) |
| Layout2.pdf — AR_02 (2026-10-20 10:57) | Planta N1 + sótano 1 | Contraste de N1, registro hoja↔DWG (error < 1 cm) |
| Layout3.pdf — AR_03 | Plantas N2 y N3 | Vacío de N2 sobre la plazoleta, losa/balcón sobre el andén |
| Layout4.pdf / Layout5.pdf — AR_04 / AR_05 | Plantas N4–N7 | Fuera de alcance (revisadas) |
| Layout6.pdf — AR_06 (2026-10-20 11:02) | Fachadas frontal/posterior, cubierta | **Alturas** de la fachada N1 (escala 25.283 pt/m, N+0 en y=719.4 pt) |
| Layout7.pdf — AR_07 | Cortes | Nivel de calle vs N+0 (≈ −0.86 en corte AA), altura N1→N2 = 4.20 |
| Archivos de texto … DL-NET NIMBUS.pdf | Manual de importación de refuerzo (CorelDRAW 2019) | No es un plano; no aplica |
| TORRE_PARQUE_SNAPSHOT.json | Snapshot del visor anterior | Solo referencia cruzada |
| Fotos / renders / video WhatsApp | Renders de la arquitecta, fotomontaje, capturas SketchUp | Acabados y ambientación (no medidas) |
| **SketchUp (.skp/.skb)** | **No existe en el material recibido** (solo capturas y el video) | No se pudo leer; pedir a PLANEX |

## 2. Tabla de auditoría

Estado: ✅ coincide (≤ 1 cm) · 🔧 corregido en esta fase · ⚠️ dato del plano dudoso / supuesto.

### Muros, puertas y núcleo

| Elemento | Plano | Fuente | Modelo antes | Modelo ahora | Δ ahora | Estado |
|---|---|---|---|---|---|---|
| Muros N1 (67) | polilíneas de muro | DWG A-MUROS / MUROS / PS-ARQ-MUROS | igual | igual | máx 1.0 mm | ✅ |
| Muros solo del modelo (2 escalera + 4 tabiques baños) | achurados | AR_02 / PS-ARQ-PUERTAS | — | — | — | ✅ legítimos |
| Áreas de locales | X-AREAS | DWG | — | — | ≤ 0.03 m² | ✅ |
| Puerta parque: hojas | 1.03 / 1.04 | PS-ARQ-PUERTAS | 1.09 c/u | 1.03 / 1.04 | 0 | 🔧 |
| Puerta parque: bisagras | x 16.646 / 18.774 | PS-ARQ-PUERTAS | centradas | 16.646 / 18.774 | 0 | 🔧 |
| Puerta parque: giro | 90° | arco del bloque | 82° | 90° (animada) | 0 | 🔧 |
| Puerta parque: altura travesaño | 2.292–2.345 | AR_06 | 2.35 | 2.292 | 0 | 🔧 |
| Puerta parque: tímpano | vidriado | AR_06 | madera | abanico vidriado | — | 🔧 |
| Puerta posterior | abierta 90° dibujada | PS-ARQ-PUERTAS | 69° aprox | 90° | 0 | 🔧 |
| Puertas escalera / baños | hoja abierta dibujada | PS-ARQ-PUERTAS | losas cerradas | abiertas como en planta | 0 | 🔧 |
| Puerta doble cuarto técnico (2 bloques) | 24.035–25.562 | PS-ARQ-PUERTAS | muro de 2.2 m | puerta doble | 0 | 🔧 |
| Altura puertas interiores | **no acotada** | — | — | 2.30 / 2.10 | — | ⚠️ supuesto |
| Ascensores: cara de puertas | cara norte y 30.13–30.279 | DWG | cara sur | cara norte | 0 | 🔧 |
| Ascensores: centros de cabina | 17.213 / 19.293 | DWG cabinas | 17.065 / 19.295 | 17.216 / 19.296 | ≤ 3 mm | 🔧 |
| Escalera núcleo | 8 narices 12.70…14.80, descanso a 15.802, y 27.731–30.13, divisor 28.93 | DWG ESCALERAS | 13 pasos genéricos | U de 16 contrahuellas | 0 | 🔧 |
| Escalera oriental | narices 22.158…24.258, y 21.46–23.859, divisor 22.659 | DWG ESCALERAS | no existía | U de 16 contrahuellas | 0 | 🔧 |
| Contrahuella | no acotada | — | — | 3.00/16 = 0.1875 | — | ⚠️ ver §3 |
| Rampa de ingreso | 16.56–18.86 × 0–1.75 | DWG | — | igual | 0 | ✅ (nivel ⚠️) |
| Escalones posteriores | 8 × 0.30 × 1.00 | DWG | — | igual | 0 | ✅ |

### Baños (nuevos)

| Elemento | Plano | Fuente | Modelo | Δ | Estado |
|---|---|---|---|---|---|
| Sanitarios (2) | bloques WC, rotación | SANITARIO1 | taza, tanque contra muro y 27.624, asiento | 0 | 🔧 nuevo |
| Mesón lavamanos | 21.841–23.014 × 24.359–24.959 (1.173 × 0.60) | E04- MOBILIARIO | mesón + faldón + salpicadero + espejo | 0 | 🔧 nuevo |
| Ejes de lavamanos | x 22.187 / 22.628 | E05- EJE APARATOS SANIT | lavamanos sobre los ejes, grifería | 0 | 🔧 nuevo |
| Tabiques y puertas de cabina | achurado + bloques | PS-ARQ-PUERTAS | tabiques 2.2, hojas abiertas como en planta | 0 | 🔧 |
| Acabados (piso, enchape) | **no especificados** | — | cerámica clara, enchape a 1.20 | — | ⚠️ supuesto |

### Plazoleta (bloque X-253)

| Elemento | Plano | Modelo antes | Modelo ahora | Δ ahora | Estado |
|---|---|---|---|---|---|
| Vacío N2 | 11.663–19.223 × 19.311–27.579 (confirmado por línea de proyección X-253 en x 19.222) | 11.61–20.49 × 19.26–27.5 | igual al plano | 0 | 🔧 (x1 estaba 1.27 m corrido) |
| Fuente: exterior | 14.885–17.791 × 22.017–24.932 (2.906 × 2.915) | 2.95 × 2.95 | igual al plano | 0 | 🔧 |
| Fuente: taza | 15.463–17.220 × 22.599–24.355 (1.757) | 1.80 | igual | 0 | 🔧 |
| Fuente: agua | 15.613–17.125 × 22.713–24.258 | — | igual | 0 | 🔧 |
| Mesas (7) | centros DWG X-MUEBLES | Δ 1.2–10.2 cm | centros DWG | 0 | 🔧 |
| Sillas | 24 posiciones | 23 por lados | 24 exactas | 0 | 🔧 |
| Jardinera SW | 11.734–12.819 × 19.311–21.127 | 11.5–12.85 × 19.3–21.1 | igual | 0 | 🔧 |
| Jardinera franja | 11.734–12.053 × 23.32–26.375 | 11.66–12.08 × 23.3–26.45 | igual | 0 | 🔧 |
| Jardinera escalera | 13.776–15.251 × 27.08–27.579 | 13.8–15.15 × 26.95–27.45 | igual | 0 | 🔧 |
| Jardinera fuente | 17.791–18.459 × 23.741–24.932 | 17.95–18.55 × 23.6–24.42 | igual | 0 | 🔧 |
| Banca en L | 12.819–17.39 × 19.311–19.746 | 12.85–17.42 × 19.3–19.75 + brazo 12.85–13.3 × 19.75–21.1 | tramo recto; brazo eliminado | 0 | 🔧 |
| Banca fuente | 16.932–18.459 × 24.932–25.391 | 17.0–18.55 × 24.5–24.95 | igual | 0 | 🔧 |
| Deck madera | 12.013–13.708 × 21.633–26.625 | igual | igual | < 1 cm | ✅ |
| Matas del pasaje (2) y la de la puerta de escalera | **no están en planos ni renders** | presentes | **eliminadas** | — | 🔧 |

### Fachada principal N1 (AR_06 alturas, AR_02 posiciones)

| Elemento | AR_06 | Modelo antes | Modelo ahora | Estado |
|---|---|---|---|---|
| Dintel vitrinas / remate | 3.503 | 3.62 | 3.503 | 🔧 |
| Vidrio vitrina | 0.028–3.474 | 0.45–3.32 | 0.028–3.474 | 🔧 |
| Travesaño vitrina | 2.273–2.33 | ≈ 2.36 | 2.273–2.33 | 🔧 |
| Arranque arco ventanas | 2.302 | 2.43 | 2.302 | 🔧 |
| Arranque arco ingreso | 2.302 | 2.38 | 2.302 | 🔧 |
| Base ventana izquierda | 0.00 (a piso) | 0.45 | 0.00 | 🔧 |
| Zócalo de pilares | ladrillo a 1.001 | 0.45 ladrillo + 0.9 laja | 1.001 ladrillo | 🔧 |
| Franja de ladrillo | 3.503–4.001 | parcial | 3.503–4.001 en todo el frente | 🔧 |
| Voladizo | balcón N2 1.00 sobre x 10.63–25.05 + borde 0.10 (AR_03) | 0.75 en todo el ancho | igual al plano | 🔧 |
| Faroles | soporte a 2.421 | 2.45 | 2.421 | 🔧 |
| Sardinel/escalones en vitrina | no existen en AR_06 | presentes (del render) | eliminados | 🔧 ⚠️ ver §3 |

## 3. Inconsistencias en los propios planos

1. **AR_06 es simétrica y AR_02 no.** Centros de vanos respecto a la puerta: planta −6.985 / −3.825 / +3.915 / +6.96, alzado −7.017 / −3.833 / +3.831 / +7.017 (hasta 8.4 cm). Anchos: vitrina 4.16 (alzado) vs 4.25 / 3.93 (planta); ventana 1.00 vs 1.07 / 1.16; puerta 2.00 libre / 2.51 exterior en alzado vs 2.30 en planta. **Criterio aplicado: la planta (DWG) gobierna posiciones horizontales; AR_06 gobierna alturas.**
2. **Vitrinas:** AR_06 las lleva a piso; el render muestra sardinel de ladrillo con escalones. Se siguió el plano.
3. **"Rampa de bajada" del ingreso sin cota.** AR_06 baja el marco hasta −0.437 y la calle cae ≈ 1.3 m a lo largo del frente; el corte AA pone la calle ≈ 0.86 bajo N+0. El andén se dejó plano en N+0.
4. **Escaleras:** 16 contrahuellas (3.00 m, altura de sótanos), pero N1→N2 es 4.20 m, lo que pide ≈ 23–24. Parece copiada de los sótanos.
5. Bloque WC traslapa su muro 6 cm. La cabina 1 del ascensor está ≈ 15 cm descentrada en su ducto y traslapa el muro 1.6 cm.
6. El vacío de N2 (7.56 de ancho) es más angosto que el contorno de piso de la plazoleta en N1 (8.71).
7. Alturas de puertas interiores sin acotar (solo el ingreso).
8. Acabados interiores (baños, núcleo) sin especificar.
9. Ya conocidas: fachada posterior con 5 vanos (planta) vs 4 (renders); numeración de apartamentos.
10. Fechas: DWG 2026-10-21, PDFs 2026-10-20 → gobierna el DWG. No hubo diferencias de muros entre ambos (> 1 cm).

## 4. Preguntas abiertas para PLANEX

- Nivel real del andén y de la rampa de ingreso (¿N+0 o bajando hacia la calle?).
- Número de contrahuellas N1→N2 (4.20 m).
- ¿Vitrinas a piso (AR_06) o con sardinel y escalones (render)?
- Alturas de puertas interiores y acabados de baños.
- Archivo SketchUp original (.skp).
- Qué anchos de fachada valen: planta o alzado (hoy: planta).

## 5. Capturas

`/workspace/parque-shots/auditoria-*.png` (fuera del repo): baños (cabinas, lavamanos, pasillo),
plazuela (pasaje, fuente, planta vs modelo), alzado AR_06 vs modelo, fachada frontal,
puerta de acceso, ascensores, escalera oriental.
