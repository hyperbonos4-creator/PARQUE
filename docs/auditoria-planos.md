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
| Puerta doble cuarto técnico (2 bloques) | 24.035–25.562 | PS-ARQ-PUERTAS | muro de 2.2 m | puerta de acero + cuarto amueblado (cliente 3-dic-2026) | 0 | 🔧 |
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
| Sardinel/escalones / antepecho bajo vitrinas | no en AR_06; el render sí | antepecho de ladrillo en pasaje/plazuela | **eliminado en todo el N1** (vidrio a N+0.00) | 🔧 decisión cliente 3-dic-2026 |

## 3. Inconsistencias en los propios planos

1. **AR_06 es simétrica y AR_02 no.** Centros de vanos respecto a la puerta: planta −6.985 / −3.825 / +3.915 / +6.96, alzado −7.017 / −3.833 / +3.831 / +7.017 (hasta 8.4 cm). Anchos: vitrina 4.16 (alzado) vs 4.25 / 3.93 (planta); ventana 1.00 vs 1.07 / 1.16; puerta 2.00 libre / 2.51 exterior en alzado vs 2.30 en planta. **Criterio aplicado: la planta (DWG) gobierna posiciones horizontales; AR_06 gobierna alturas.**
2. **Vitrinas:** AR_06 las lleva a piso; el render muestra sardinel de ladrillo con escalones. **Decisión del cliente, 3-dic-2026:** no hay zócalo ni antepecho bajo ninguna vitrina del Nivel 1 (pasaje, plazuela, corredores, fachada al parque y fachada posterior); el vidrio y un marco delgado de aluminio oscuro llegan a N+0.00. Queda cerrado el punto abierto a PLANEX.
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
- ~~¿Vitrinas a piso (AR_06) o con sardinel y escalones (render)?~~ **Cerrado, 3-dic-2026:** el cliente decidió vidrio hasta el piso, sin zócalo, en todo el edificio.
- Alturas de puertas interiores y acabados de baños.
- Archivo SketchUp original (.skp).
- Qué anchos de fachada valen: planta o alzado (hoy: planta).

## 5. Capturas

`/workspace/parque-shots/auditoria-*.png` (fuera del repo): baños (cabinas, lavamanos, pasillo),
plazuela (pasaje, fuente, planta vs modelo), alzado AR_06 vs modelo, fachada frontal,
puerta de acceso, ascensores, escalera oriental.

## 6. SketchUp `parque.skp` (recibido 3-dic-2026) — contraste con DWG/PDF

**Lectura:** SketchUp 2021 (cabecera `{21.1.279}`), contenedor ZIP con `model.dat` binario.
No hay SDK de SketchUp para Linux (el C SDK es solo Windows/macOS y exige cuenta de Trimble),
Assimp/FreeCAD/LibreDWG no leen SKP y el importador de Blender depende de ese SDK. Así que se
leyó directamente: `model.dat` es un árbol TLV (etiqueta u16 + longitud u32) que se descifró
aquí (`scripts/skp_reader.py`); se recuperan capas, materiales, 325 componentes, vértices,
aristas, caras y transformaciones. `scripts/audit-skp.py` escribe solo números derivados en
`src/data/skp.audit.json`; `npm run verify` los contrasta. El .skp **no** va al repo (`*.skp` en .gitignore).

**Fechas:** historial de guardado 2020-09 (plantilla) → 2026-11-25 16:05 → **2026-12-02 13:36 (UTC-5)**.
Es más reciente que el DWG (2026-10-21) y los PDF (2026-10-20), **pero** su base es el mismo
plano: contiene importado `ARQ_EDIFICIO PARQUE 26-06-26.dwg` (plano plano a cota 0) y la torre
se levantó encima de esas líneas. Ruta original: `C:\Users\andre\Downloads\torre planex.skp`.
Geolocalización sin configurar (valor por defecto de SketchUp, Boulder EE. UU.).

**Contenido:** unidades metro (internas en pulgadas); 77 capas (las del DWG: A-MUROS,
PS-ARQ-PUERTAS, ESCALERAS, X-253, 30_COLUMNA, VIAS, ANDEN…); 119 materiales: 77 «Layer_*» (colores
de capa del DWG), 37 «<auto>N» (colores planos), 1 figura humana «Sumele» y 4 materiales de la
biblioteca estándar de SketchUp con textura (Asphalt New, Concrete Aggregate Smoke, Metal
Seamed, Steel Brushed Stainless). **Ninguna cara del modelo usa material** (todo blanco por
defecto): no hay texturas de la arquitecta que aplicar. Grupos 3D «piso 1» (N1, z 0–4.20),
«piso 2» ×3, «piso 2#1», «piso 2#2» ×2 (N2–N7), copias en planta de pisos 1/2/3/5/6 y una
escena («Escena1»). Sin sótanos en 3D, sin fachada detallada (ni arcos, ni vitrinas, ni
balcones), sin mobiliario 3D en N1.

| Elemento | DWG/PDF | SKP | Δ | Decisión |
|---|---|---|---|---|
| Registro | marco de `nivel1.geometry.json` | grupo «piso 1» en (607.52, 5.81, 9.20) m | 0 (identidad) | ✅ |
| Muros N1 | 67 polilíneas, 40.05 m² | muros del DWG extruidos, 36.39 m², traslape 36.14 m² | 0 donde existen | ✅ mismo trazado |
| Muros que faltan en el SKP | — | ductos 23.16–24.71 × 24.36–25.06, divisores de ascensor y 28.11, muro 3.02–6.79 × 30.28, muro 10.31–13.06 × 17.66, remates de fachada | — | se mantiene el DWG |
| Altura N1 (piso a piso) | 4.20 (AR_07) | 4.20 (muros 4.00 + losa 0.20) | 0 | ✅ |
| Núcleo escalera/ascensores | — | muros a 4.03 | — | sin cambio |
| **Tabiques de baños** | sin altura | **3.00 m** | — | 🔧 aplicado (antes 2.20; dinteles de baño a 3.00) |
| Pilar fachada izq. (101) | 11.262–11.762 | 11.188–11.688 | −7.4 cm | ⚠️ se mantiene DWG (AR_06 está más cerca del DWG) |
| Pilar junto a la puerta (izq.) | 16.010–16.560 | 16.010–16.560 | 0 | ✅ |
| Pilar junto a la puerta (der.) | 18.860–19.659 | 18.860–19.859 | +20.0 cm | ⚠️ se mantiene DWG |
| Pilar fachada der. (102) | 23.589–24.089 | 23.752–24.252 | +16.3 cm | ⚠️ se mantiene DWG |
| Eje puerta principal | 17.710 | 17.706 (vano 16.556–18.856) | 0.4 cm | ✅ |
| Columnas | 40 (30_COLUMNA) | no modeladas en 3D | — | se mantiene DWG |
| Baños: aparatos | SANITARIO1, lavamanos | solo bloques 2D del DWG importado | — | sin cambio |
| Vitrinas a piso o con escalones | AR_06: a piso | no modeladas | — | **resuelto por el cliente 3-dic-2026** (vidrio a piso, sin zócalo) |
| Contrahuellas escalera | 16 dibujadas | escalera no modelada | — | **no lo resuelve** |
| Nivel andén/rampa | sin cota | sin sótanos ni calle en 3D | — | **no lo resuelve** |
| Acceso nuevo a parqueaderos (video) | — | **no está** en el SKP (solo bloques 2D «Parqueaderos» del DWG) | — | pendiente PLANEX |
| Mobiliario plazuela | X-253 | solo el 2D importado | — | sin cambio |
| Niveles pisos 2–7 | AR_03–AR_05 | z = 4.20, 7.50, 10.80, 14.10, 17.40, 20.70 (3.30 piso a piso) | — | anotado en PENDIENTES (fase 3) |

## 7. Puertas de los locales (pedido 3-dic)

El DWG dibuja **todas** las fachadas de vidrio de los locales con un mismo bloque de paño fijo
(los `*U106…*U402`, todos con el mismo contenido: marco + vidrio + wipeout) y **ningún bloque
de puerta ni arco de giro toca esas fachadas**. AR_02 es la impresión de ese mismo dibujo. El
SKP tampoco tiene puertas de locales. Las únicas puertas del N1 en el DWG son: acceso parque
(2 hojas), acceso posterior (2 hojas), escalera núcleo, escalera oriental, 2 cabinas de baño y
cuarto técnico (doble). El arco de 102 al parque se modeló con manija porque AR_06 la dibuja.

A petición del 3-dic se modeló **una puerta provisional de 0,90 m en cada local** (hoja de vidrio
en marco de aluminio oscuro, manija, altura al travesaño de la vitrina 2,107 m). Van en un
módulo de vitrina, alineadas con el centro del local o con la circulación del pasaje/plazuela,
sin apoyar en columna ni tocar los arcos de acceso al parque. 112 y 114, que solo tienen la
fachada posterior, la tienen en el centro del arco (el antepecho de ladrillo bajo el vidrio se quitó el 3-dic a petición del cliente). Abren solas a
menos de 2 m (o se pueden forzar) y el vidrio fijo sigue en la colisión del paseo. **Todas
están marcadas como «propuesta, no está en el plano»** en `src/data/locales.doors.json`.
`verify` comprueba: ninguna fachada tiene bloque de puerta del DWG; cada local 101–118 tiene
exactamente una puerta propuesta de 0,90 m; el vano de 101 deja pasar al caminar con la hoja
abierta y lo bloquea con la hoja cerrada.

| Local | Fachada de la propuesta | Vano (x0, y0, x1, y1) | Bisagra | Apertura |
|---|---|---|---|---|
| 101 | pasaje, muro este | 16,410–16,560 × 6,790–7,690 | y = 7,690 | hacia adentro (−x) |
| 102 | pasaje, muro oeste | 18,860–19,010 × 6,300–7,200 | y = 7,200 | hacia adentro (+x) |
| 103 | pasaje, muro este | 16,410–16,560 × 16,088–16,988 | y = 16,988 | hacia adentro (−x) |
| 104 | pasaje, muro oeste | 18,860–19,010 × 15,434–16,334 | y = 16,334 | hacia adentro (+x) |
| 105 | corredor este de la plazuela | 21,720–21,870 × 18,740–19,640 | y = 18,740 | hacia adentro (+x) |
| 106 | corredor este de la plazuela | 21,720–21,870 × 29,102–30,002 | y = 29,102 | hacia adentro (+x) |
| 107 | corredor oriental | 21,720–21,870 × 33,240–34,140 | y = 33,240 | hacia adentro (+x) |
| 108 | corredor posterior | 20,426–20,576 × 37,144–38,044 | y = 37,144 | hacia adentro (+x) |
| 109 | corredor posterior | 20,426–20,576 × 40,644–41,544 | y = 40,644 | hacia adentro (+x) |
| 110 | corredor posterior | 17,975–18,126 × 40,159–41,059 | y = 41,059 | hacia adentro (−x) |
| 111 | corredor posterior | 17,976–18,126 × 33,564–34,464 | y = 33,564 | hacia adentro (−x) |
| 112 | fachada posterior (único frente) | 8,264–9,163 × 43,239–43,389 | x = 8,264 | hacia adentro (−y) |
| 113 | corredor norte del núcleo | 8,761–9,661 × 31,929–32,079 | x = 8,761 | hacia adentro (+y) |
| 114 | fachada posterior (único frente) | 2,788–3,689 × 43,239–43,389 | x = 2,788 | hacia adentro (−y) |
| 115 | corredor norte del núcleo | 3,086–3,986 × 31,929–32,079 | x = 3,086 | hacia adentro (+y) |
| 116 | plazuela, muro oeste | 9,716–9,866 × 28,262–29,162 | y = 29,162 | hacia adentro (−x) |
| 117 | plazuela, muro oeste | 9,716–9,866 × 23,054–23,954 | y = 23,054 | hacia adentro (−x) |
| 118 | plazuela, muro oeste | 9,716–9,866 × 20,202–21,102 | y = 21,102 | hacia adentro (−x) |

**Para PLANEX:** confirmar (o corregir) posición, ancho y giro de cada puerta. Mientras tanto
el modelo las trata como propuesta y no como geometría del plano.

## 8. Ejes de fachada con los ladrillos del piso 2 (pedido 3-dic)

AR_06: las jambas de la puerta son simétricas (±1.001 / ±1.147 / ±1.254 m) respecto a x = 2006.4 pt,
que es también el centro de la fachada (1801.2–2211.6 pt). El frente de balcones de N2 tiene cinco
módulos entre verticales a −7.115 / −4.110 / −1.499 / +1.499 / +4.315 / +7.313 m del eje de la
puerta; los módulos 1, 3 y 5 tienen ventanas (y en el render, antepecho de ladrillo), los 2 y 4
baranda. **El módulo central queda exactamente centrado sobre la puerta (Δ 0.000)**; en planta
x = 16.211–19.209 con eje 17.710 = eje de la puerta del DWG. Los extremos que salen de AR_06
(10.595 / 25.023) difieren 3.5 / 2.7 cm de la losa N2 del DWG (10.63 / 25.05): manda el DWG.
**Las vitrinas no están centradas bajo módulos de N2 en ningún plano:** vitrina 101 eje 13.886
(AR_06 −3.833) frente al módulo 2 con eje 14.906 (Δ 1.02 m); vitrina 102 eje 21.624 (AR_06 +3.831)
frente al módulo 4 con eje 20.617 (Δ 1.01 m). El render las muestra igual: el ladrillo de los
módulos 1 y 5 cubre la ventana en arco y parte de la vitrina. Se modelaron los antepechos de los
módulos 1/3/5 y las barandas de 2/4 (la losa del balcón ya estaba).

## 9. Decisiones del cliente (3-dic-2026)

- **Vitrinas sin zócalo.** En todo el Nivel 1 el vidrio de las vitrinas (pasaje, plazuela, corredores, fachada al parque y arcos de la fachada posterior) llega a N+0.00, con un marco inferior delgado de aluminio oscuro a ras del piso. No hay antepecho ni sardinel de ladrillo bajo el vidrio. Se mantienen el ladrillo de arcos, jambas (sardinel), la franja bajo la losa y los antepechos del balcón de N2. La colisión del paseo sigue bloqueando el vidrio fijo. `verify` comprueba `VITRINA_GLASS_BOTTOM = 0`.
- **Puertas de las dos escaleras = salidas de emergencia.** Los dos bloques `*U805` (escalera del núcleo, vano 10,649–11,649 × 27,729–28,729; escalera oriental, vano 20,156–21,156 × 21,459–22,459) se modelan como puertas de acero pintado grafito, con marco de acero, barra antipánico en el lado de empuje, cierrapuertas y letrero verde «SALIDA DE EMERGENCIA» (pictograma ISO, textura canvas) sobre la puerta, hacia la plazuela o el corredor. Se conservan ancho y giro del DWG (hoja 0,90 m, abierta 90° como en planta).
- **Shuts de basura.** Los dos ductos de 0,70 m junto a los lavamanos (23,163–23,863 y 24,013–24,713 × 24,359–25,059; los mismos cuadrados de registro de la lámina, ya llamados «SHUT DE BASURA» en la extracción) quedan definidos por el cliente como shuts de basura. En la cara norte, las trampillas de 0,50 m del DWG son una puerta tolva de acero inoxidable (umbral a 0,90 m, ancho del vano), un registro inferior y una placa «SHUT DE BASURAS / Bolsas cerradas». El hueco negro y el tablero de madera se sustituyen por el muro enlucido y esa carpintería.
- **Cuarto técnico.** La puerta doble junto a los baños (dos bloques `*U829`, vano 24,035–25,562 × 26,077–26,840) es de acero pintado grafito, con marco de acero, manija de palanca y una placa azul de seguridad «CUARTO TÉCNICO / Solo personal autorizado» sobre el vano, hacia el corredor de lavamanos. El cliente pidió amueblar el cuarto (3-dic-2026): piso epóxico, dos racks de red 42U (0,60 × 0,50 m, contra el muro norte, fuera del giro de las hojas), tablero eléctrico y caja de telecomunicaciones en los muros laterales, bandeja de cables a 2,70 m y una luminaria. La colisión impide atravesar los racks y deja transitable el vano (se ignoró el tabique residual de la extracción sobre la línea de la puerta).

## 10. Acabados comerciales de la plazuela y el piso (referencia de la arquitecta Andrea, 3-dic-2026)

La arquitecta pidió ir «más por el piso de acabado comercial» y un mobiliario de esa línea, con cuatro fotos de referencia. Se cambió solo la capa de acabados: **ninguna cota del plano se movió** (mesas, sillas, jardineras, bancas, fuente, deck y huecos siguen donde dibuja el DWG; las decisiones previas del cliente —vitrinas a piso, puertas propuestas de locales, puertas de acero, shuts, cuarto técnico— siguen igual).

- **Piso.** El adoquín gris y la cenefa gris oscura del interior (pasaje, plazuela, corredores) pasan a porcelanato pulido de formato grande (80 × 80 cm, junta de 3 mm), crema marfil cálido con veteado suave y brillo alto (rugosidad 0,10, juntas mate). Cenefa de 0,28 m en beige más oscuro a lo largo de las vitrinas y del pasaje; línea de 0,10 m en el borde del campo; se quitaron las bandas transversales del pasaje. Incrustación sutil en verde salvia apagado: anillo en rombo a 45° alrededor de la fuente (el centro queda libre). Reflejo: plano real (Reflector de three.js) mezclado con Fresnel, que muestra luces, vitrinas, mobiliario y plantas; se apaga en calidad «rápida» y en el modo seguro, donde queda el porcelanato con capa de barniz. El andén y la calle exteriores no cambian.
- **Mobiliario (mismas posiciones del DWG).** 7 mesas: 4 cuadradas de nogal (0,74 m) con pedestal negro redondo y 3 redondas con tapa de roble claro sobre pedestal cilíndrico de concreto crema (foto 3); 24 sillones de ratán de espaldar abierto con patas negras de horquilla y cojín crema; 3 sombrillas de lona crema con volante festoneado y guirnalda de luz cálida (dos sobre mesas, una con mástil libre entre las mesas del sur, radios que no tocan faroles ni muros); bancas-jardinera de concreto gris claro con listones de roble aceitado y ruedas; 4 jardineras revestidas en roble sobre ruedas con filodendro, monstera y cordyline roja (hojas con alfa); 4 macetas redondas de terracota sobre base rodante en el pasaje (propuesta, no están en el plano; quedan ≥ 1,40 m de paso libre y lejos de las puertas de locales). El deck pasa de cedro oscuro a roble.
- **Fuente.** Se conservan los tres cuadrados y el agua; el acabado pasa de ladrillo y laja a concreto crema liso con remate de porcelanato.
- **Colisión.** Mesas, pedestales, jardineras, bancas, macetas y el mástil libre bloquean el recorrido; `verify` lo comprueba junto con el ancho libre del pasaje, las sombrillas dentro de la plazuela y las entradas de `docs/materiales.json` (fuente «referencia Andrea 3-dic-2026»).
- **Aproximación.** Texturas y mobiliario son procedurales (no hay modelos ni fotos de producto): la veta, el tejido del ratán y las hojas son una interpretación de las fotos, no el producto final. Marcas y referencias de porcelanato, ratán y mesas las define la arquitecta.


## 11. Ajustes del cliente, segunda ronda (3-dic-2026)

Retroalimentación sobre la versión con acabados comerciales: pasaje sin plantas, muros solo los del proyecto, todas las puertas con un solo sistema, puertas de baño más finas y plantas más delicadas. **Ninguna cota del plano cambió.**

- **Pasaje vacío.** Se eliminaron las 4 macetas rodantes de terracota con sus plantas (`POTS` en `src/plaza.ts`). El pasaje de ingreso queda solo con el piso y las vitrinas; `verify` comprueba que ningún obstáculo ni planta cae dentro de `PASSAGE`.
- **Muros: solo los del DWG, en revoque liso.** Todo muro sale de `src/walls.ts` (`wallPieces()`), que lista cada pieza con su entidad de origen: capas `A-MUROS`, `MUROS`, `PS-ARQ-MUROS`, paños rayados de AR_02 y bloques `PS-ARQ-PUERTAS`, columnas, divisiones, ductos de ascensor y rellenos de shut. `verify` comprueba que cada pieza es el polígono exacto de su entidad (o un índice válido de su lista), que los 72 muros del DWG están construidos y que `scene.ts` (hoy `src/scene/`) ya no contiene el código de zócalo.
  - **Eliminado** (zócalo de laja de 0,90 m con remate de ladrillo, pegado a la cara de muros reales dentro de la plazuela; no eran muros del plano, 10 tramos, 16,33 m en total): muro 12 cara S x 10,31–13,06 (y 17,81); muro 42 cara E y 22,46–23,86 (x 21,16); muro 54 cara S x 16,01–16,56; muro 58 caras N y S x 21,06–21,41 (y 23,86 y 24,01); muro 62 cara N x 18,33–20,26 (y 27,58); muro 65 cara N x 15,95–18,18; muro 67 cara N x 11,55–15,95; muro 69 cara O y 26,08–27,62 (x 21,72); muro 71 cara O y 24,36–25,18.
  - También pasa a revoque liso la faja de ladrillo del borde del vacío sobre la plazuela.
  - **No tocado** (no son muros de la plazuela): pilares con zócalo y faja de la fachada al parque (AR_06), muro de contención de la calle posterior y jardineras de ladrillo frente al parque.
- **Un solo sistema de puertas (`src/doors.ts`, 25 puertas).** Ingreso al parque (doble), acceso posterior (doble), cuarto técnico (doble), 2 salidas de emergencia de acero, 2 puertas de baño y las 18 puertas propuestas de los locales. Todas **arrancan cerradas** y se quedan así; se eliminó la apertura automática por cercanía. **E** abre o cierra la puerta que está bajo la mira (rayo desde el centro de la cámara, hasta 3 m y con línea de vista libre) o, si no hay ninguna, la más cercana a menos de 2 m; giro suave de 0,6 s. Aparece la ayuda «E — abrir/cerrar» cuando hay una puerta al alcance; en celular hay un botón E. Cerradas bloquean el paso (hoja como obstáculo); abiertas (más de la mitad del giro) no. Las puertas dobles se mueven juntas. `verify` comprueba: 25 puertas por tipo, todas cerradas al cargar, E sin apertura automática, giro progresivo en 0,6 s, cierre con la segunda pulsación, bloqueo/paso de cada hoja, selección por mira o cercanía, línea de vista.
- **Puertas y cabinas de baño.** Hoja delgada de 40 mm en chapa de roble claro, marco y jamba de 4 cm en laca blanco cálido, palanca fina de acero cepillado, 3 bisagras de acero. Las cabinas llevan indicador libre/ocupado en la cerradura. Los muros de las cabinas son los del DWG: el HPL (12 mm, mismo tono claro, herrajes de acero cepillado y luz de 10 cm al piso) es un forro sobre su cara interior hasta 2,10 m, con zócalo de acero. El letrero «BAÑO» pasa a placa delgada de acero cepillado con pictograma.
- **Plantas delicadas.** Se reemplazan filodendro, monstera y cordyline por boj recortado bajo, pasto mondo, gramíneas con plumas, lavanda, impatiens/begonias blancas y rosa pálido, hortensias pequeñas (blanco, rosa, lavanda) y jazmín colgante sobre el borde. Tarjetas con alfa de escala fina (hojas de 1 a 3 cm), alturas escalonadas, vaivén suave en el shader. Las 2 bancas-jardinera llevan una franja de siembra baja detrás del asiento. El diseño es una propuesta; la selección final de especies la define la arquitecta.


## 12. Terreno real y acceso en el frente del parque (arquitecta, SketchUp, 3-dic-2026)

La arquitecta pidió modelar la estructura real del frente: el edificio está en el parque y sigue la inclinación del terreno; en el ingreso se hizo una pequeña rampa desde el punto 0 hasta el punto 1 para alinear la acera con el piso. **Ninguna cota en planta cambió** (el piso interior sigue en N+0.00).

**Qué hay en el `parque.skp` y qué se construyó.** Se revisó `parque.skp` con `scripts/skp_reader.py`. El SKP que tenemos solo trae un triángulo degenerado en la raíz con los vértices (18,86; 0; −0,44), (17,743; 0; −0,50) y (16,56; 0; −0,57): es decir, los huecos de 0,57 m (jamba izquierda) y 0,44 m (jamba derecha) del arco. **No** trae los puntos P-0/P-1, los 16,22 m, los dos escalones ni la rampa de 16,25 % que se ven en las capturas de la arquitecta. Esas partes se construyeron a partir de las capturas, las fotos y el DWG; las cotas exactas están en `src/front.ts` (módulo único que usan escena, caminata y `verify`). Al llegar el SKP actualizado hay que contrastar este módulo.

| Elemento | Valor modelado | Fuente |
|---|---|---|
| P-0 (extremo alto, derecha, junto al piso del edificio) | N+0.00, x = 25,75 | capturas 1–10; x = esquina de fachada del DWG |
| P-1 (extremo bajo, izquierda) | N−1.00, x = 9,53 | capturas; 16,22 m desde P-0 |
| Desnivel P-0 → P-1 | 1,00 m en 16,22 m (6,2 %), lineal por tramos | capturas (la fachada del DWG mide 16,02 m: 20 cm de diferencia, pregunta abierta) |
| Hueco andén → piso, jamba izquierda / derecha | 0,57 m / 0,44 m | SKP (exacto) y fotos |
| Punto medio del arco | (17,743; −0,50) está sobre el perfil | SKP (exacto) |
| Borde hacia la calle | 2 escalones (contrahuella 0,175 m, huella 0,30 m, caída total 0,35 m), siguiendo la pendiente | fotos y capturas |
| Calle | asfalto con la misma pendiente, línea de ladrillo y raya blanca | render |

- **Andén.** Recorre toda la fachada del parque de P-0 (N+0.00) a P-1 (N−1.00), con el perfil quebrado en las dos jambas para que los huecos queden exactos (0,57 y 0,44). El borde de los dos escalones sigue la pendiente (contrahuellas de concreto, huella y andén en el mismo adoquín).
- **Base de la fachada.** Los vidrios de las vitrinas siguen llegando a N+0.00 (decisión del cliente). Donde el andén queda más bajo queda a la vista un zócalo corrido en **revoque liso** (no se volvió a poner ladrillo ni laja, que el cliente había quitado); si la arquitecta prefiere ladrillo de fachada, es cambiar el material de `plinth()` en `src/scene/core/geometry.ts` (antes `scene.ts`). En el ladrillo del render solo aparecen las jardineras, los pilares y los marcos de arco. Al oeste de la fachada (patio, N+0.00) el mismo zócalo hace de muro de contención hasta el andén, que ahí queda 1,00 m más bajo.
- **Rampa de ingreso (corregida otra vez 3-dic-2026, noche: «esa que hiciste está muy adentro»; la rampa JAMÁS sale al andén).** Está **toda dentro del nicho del arco**, entre las dos jambas. Su borde bajo cae sobre el plano de fachada (y = 0), a ras del andén: 0,57 m bajo N+0.00 en la jamba izquierda y 0,44 m en la derecha. Es una superficie alabeada **triangulada como el SKP**, con pliegues desde el punto medio (17,743; −0,50) hasta las esquinas de la puerta. El andén, el bordillo de ladrillo y los 2 escalones pasan **continuos y sin corte** delante del arco.
  - **Profundidad y puerta.** El cliente delimitó el área (captura t32): la rampa cubre solo la parte delantera del nicho, con el borde de atrás en la línea de la puerta del DWG (y = 1,75, el «rampa de bajada» rayado de AR_02). **Recorrido: 1,75 m.** La puerta volvió a su sitio del DWG (marco y = 1,75, hoja y = 1,864; `DOOR_SHIFT = 0`) y las vitrinas de los locales 101 y 102 recuperaron su extensión. El recorrido de 3,51 m (sacado del 16,25 % del tooltip) se descartó porque se metía demasiado.
  - **Pendiente real (no se falsificó el 16,25 %).** Lado izquierdo: 0,57 / 1,75 = **32,6 %**. Lado derecho: 0,44 / 1,75 = **25,1 %**. La cota «pendiente: 16,25 %» del tooltip de la arquitecta se guarda como referencia (`RAMP_SLOPE_LABELLED`); no coincide con esta profundidad y no se aplicó. Pregunta abierta a PLANEX: qué midió ese 16,25 %.
  - **Unión con los muros.** El revoque de los muros laterales baja y sigue la diagonal de la rampa (de −0,57 / −0,44 en la fachada hasta N+0.00 en la puerta), sin franja flotante, sin zócalo y sin escalón en la esquina delantera. Los sillares de ladrillo de las jambas se recortan para arrancar en la rampa, no a N+0.00.
  - **Acabado.** La rampa usa **el mismo material del piso interior** (porcelanato pulido de Andrea, misma textura, escala y juntas; continúa sin corte) y **sin reflejo**. Sin antideslizante, bordillos ni pasamanos. Se recomienda antideslizante y pasamanos (ver NTC).
  - Las plantas de las jambas están afuera del nicho, sobre el andén.
- **Recorrido (caminata).** El suelo sigue el andén, los dos escalones (subida suave) y la rampa; se camina por el andén, se gira al arco, se sube la rampa, se abre con E y se cruza la puerta sin saltos (verificado cada 5 cm). Los muros del nicho y el zócalo bloquean el paso (zona sólida `FRONT_SOLID_ZONE`).
- **Jardineras y macetas.** Se escalonan por módulos de ≤ 1,3 m con base sobre el andén.

**Norma colombiana: NTC 4143 (3.ª actualización, 2009), rampas fijas.** Pendiente máxima según la longitud del tramo, nivel adecuado: ≤ 1,5 m → 12 %; 1,5–3 m → 10 %; 3–6 m → 8 %; 6–10 m → 6 %. Nivel básico: ≤ 3 m → 12 %; 3–10 m → 10 %; 10–15 m → 8 %. Pendiente transversal máxima 2 %; ≤ 2 % cuenta como plano.

- **La rampa construida (32,6 % en 1,75 m; 25,1 % en el lado de 0,44 m) NO cumple**: para 1,5–3 m el máximo es 10 % (adecuado) o 12 % (básico). El 16,25 % del tooltip tampoco cumpliría.
- Para salvar 0,57 m se necesitaría: **5,7 m al 10 %** (adecuado) o **4,75 m al 12 %** (básico); al 6 %, 9,5 m. Con 1,75 m no alcanza.
- Se modeló la profundidad que el cliente delimitó (puerta del DWG), con la pendiente que de ahí resulta, sin fingir el 16,25 %. Queda registrado como pregunta para PLANEX.
- Opciones a discutir: (a) alargar la rampa a lo largo de la fachada sobre el mismo andén (que ya baja 6,2 %), (b) rampa en L o con descanso, (c) cambiar el perfil del andén para que baje menos delante de la puerta y el hueco sea < 0,30 m, (d) mantener la rampa corta y agregar pasamanos a 0,90 m y 0,70 m, y una ruta accesible alterna. Si se mantiene tal cual, el pasamanos y el antideslizante son el mínimo recomendado.

**Preguntas abiertas (PLANEX / arquitecta):** posición exacta de P-0 y P-1 (16,22 m del SKP contra 16,02 m de la fachada del DWG); qué midió el 16,25 % del tooltip (con 1,75 m de recorrido la pendiente real es 32,6 % / 25,1 %); pendiente real de la calle y del terreno a la izquierda de P-1 (se dejó plano en N−1.00 con la calle 0,35 m abajo); si lleva pasamanos; ladrillo o revoque en el zócalo; cumplimiento NTC 4143 (ver arriba); archivo `parque.skp` actualizado.

`npm run verify` comprueba que ningún vértice de la rampa queda fuera del arco ni delante del plano de fachada, la triangulación SKP (incluido el punto medio 17,743 / −0,50), que el andén y los 2 escalones son continuos frente al arco, la puerta en su sitio del DWG (y = 1,75), que el muro sigue el borde de la rampa a menos de 1 cm y que no hay zócalo flotante, la rampa con el mismo material que el piso interior, el recorrido andén → arco → rampa → puerta sin saltos, P-0 / P-1, los huecos 0,57 y 0,44, pendientes reales 32,6 % y 25,1 % en 1,75 m, el empalme con el andén y con N+0.00, la comparación con la NTC y la colisión (zócalo, vitrina, muros del nicho y entrada por la rampa).

## 13. Calle posterior y escalera lateral (t33, 3-dic-2026)

**Fuente.** Las vistas acotadas del SketchUp de Andrea (capturas t33). El `parque.skp` compartido (y el `parque-t35.skp` del 3-dic, idéntico byte a byte, md5 7e06f642…) **no trae** calle, escalera ni sótanos: solo los grupos «piso 1/2» y el DWG importado. Lo mismo el `parque-t35.dwg` (idéntico al DWG del 21-oct). Por eso las cotas salen de las capturas, cruzadas con las puertas S1–S3 del DWG (que cuadran al cm: 4,00 / 6,93 / 4,00 / 1,30 / 3,57).

| Punto | x plano | Cota calle | Origen |
|---|---|---|---|
| Extremo oriental (pie de escalera) | 26,177 (= S1 + 4,92, muro DWG 25,548–26,176) | N−1,70 | cota 1,70 |
| Jamba de S1 | 17,256 | N−4,15 (1,15 bajo N−3,00) | cota 1,15 |
| Jamba de S2 | 6,329 | N−7,00 (1,00 bajo N−6,00) | cota 1,00 |
| S3 | 1,459 | N−7,94 (1,06 sobre N−9,00) | cota 1,06 |

Pendientes resultantes: **27,5 %** (extremo → S1), **26,1 %** (S1 → S2), **19,3 %** (S2 → S3); media 26,7 % de N−1,70 a N−7,00 en 19,85 m.

**Escalera.** Corre de lado, pegada a la cara del muro de contención (no hacia la calle): pie en la calle a N−1,70 en el extremo oriental, sube hacia −x, 10 contrahuellas de 0,17 m (1,70 m) y 9 huellas de 0,28 m (2,52 m), 1,00 m de ancho, descanso de 1,00 m a N+0.00 que abre a la terraza (la baranda de la terraza se abre solo ahí). Baranda negra por fuera. El número de escalones es el que se cuenta en las capturas (≈10); contrahuella = 1,70 / 10.

**Vanos.** S1, S2, S3 quedan como vanos oscuros en su sitio y ancho del DWG (sin cortinas ni interiores; fase parqueaderos). Muro cerrado bajo el antepecho. *(Superado por §14: los vanos llevan ahora la rampa y el sótano modelados.)*

**Preguntas a PLANEX/Andrea:** número exacto de escalones y huella; si la calle sigue más allá de S3 con la misma pendiente; si S1 (1,15 m sobre la calle) lleva rampa vehicular interior.

## 14. Sótanos S1, S2 y S3: parqueaderos y rampas de la calle posterior (pt41u, 3-dic-2026)

**Fuentes.** DWG `ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg` (21-oct-2026), plantas S1/S2/S3 de model space
(capas A-MUROS, MUROS, PS-ARQ-MUROS, 30_COLUMNA, bloque «Parqueaderos» en X-LINEA 7 con su número
MTEXT, PS-ARQ-PISO01 flechas, X-253 rampa, PS-ARQ-PUERTAS puertas y cortina, X-AREAS contorno,
bloques de escalera E_piso1a2 / E_tipica y ascensores A$C67B314FF). Láminas AR_01 (S2, S3) y AR_02
(S1) para el registro; corte AR_07 (Layout7) para los niveles; cotas de la calle de §13 (SketchUp de
Andrea, video t40). Extracción reproducible: `scripts/extract-sotanos.py` →
`src/data/sotanos.geometry.json` (modelo) y `src/data/sotanos.audit.json` (coordenadas DWG crudas
para la verificación).

**Marco.** Cada planta S está desplazada en x en el DWG (S3 −142,33 m, S2 −98,06, S1 −46,44 respecto
a N1) con la misma y; el origen de cada nivel es la esquina mínima de sus A-MUROS, igual que N1. El
bloque «columnas» (40 columnas) está insertado con el mismo desfase en los tres sótanos y en N1, y
coincide con las 40 columnas de la lámina AR_02 a ≤ 0,2 cm. El registro de cada planta con su lámina
(32 números de huella de las dos escaleras) deja un residual de 0,7 cm.

| Nivel | Piso | Altura libre | Parqueaderos | Motos | Puerta (ancho) | Calle en las jambas | Rampa (4,50 m) |
|---|---|---|---|---|---|---|---|
| S1 | N−3.00 | 2,78 m | 24 (1–24) | 2 zonas | 4,00 m (x 17,256–21,256) | N−4,15 / N−3,05 | **sube** desde la calle: 25,6 % / 1,1 % en las jambas, 13,3 % en el eje |
| S2 | N−6.00 | 2,78 m | 24 (1–24) | 2 zonas | 4,00 m (x 6,329–10,329) | N−7,00 / N−5,96 | **sube** desde la calle: 22,2 % / −1,0 %, 10,6 % en el eje |
| S3 | N−9.00 | 2,78 m | 24 (1–24) | 2 zonas | 3,57 m (x 1,459–5,029) | N−7,94 / N−7,25 | **baja** desde la calle: 23,6 % / 38,9 %, 31,2 % en el eje |

Total 72 cajones de 5,00 × 2,50 m (bloque «Parqueaderos», algunos en espejo) más 6 zonas de motos.
Entrepiso 3,00 m (16 contrahuellas de 0,1875 en las escaleras), losa 0,22 m (medida en AR_07).

**Qué se modeló (todo en `src/parking.ts` / `src/scene/sotanos/parkingScene.ts`).**
- Losas con huecos de escaleras y ascensores (más el vacío de S2 sobre la rampa de S3), muros del DWG a
  altura completa (bajo la losa superior), las 40 columnas con franja amarilla/negra de 1,00 m,
  núcleos: escaleras en U de 16 contrahuellas según los bloques, puertas de ascensor en la cara norte
  (abierta en el DWG, igual que N1), puertas de acero con «SALIDA DE EMERGENCIA», cuarto de
  contenedores de los shuts (S1, puerta doble *U832/*U831) y cuarto técnico (S1, *U830), paño de acero
  del cuarto técnico de S2.
- Pintura: líneas blancas de 10 cm de cada cajón, número en el sitio exacto del texto del DWG, topellantas
  del bloque, flechas PS-ARQ-PISO01, «MOTOS» en el sitio del texto. Piso de concreto pulido, muros
  pintados, luminarias LED lineales en una retícula sobre los pasillos (emisivas, sin luces extra).
- Rampa de cada puerta: de la línea de la cortina (y 39,889, 4,50 m dentro del paramento) al perfil real
  de la calle en el paramento (rear.ts), superficie alabeada porque la calle está en pendiente a lo
  ancho de la puerta. S1 y S2 descuelgan como losa de 0,22 m; S3 es relleno macizo. Muros de la rampa
  bajados hasta su fondo. Cortinas enrollables abiertas (caja arriba, guías en las jambas).
- Fachada posterior: se quitaron las cajas oscuras de los vanos; las jambas bajan a la calle y los
  dinteles (S3 −3,50, S2 −3,35, S1 −0,45) quedan igual. Bajo la rampa del ingreso del parque el relleno
  baja ahora a N−0,62 y la losa de S1 tiene un descolgado debajo (antes colgaba hasta N−1,60, dentro
  de S1).
- Visor: grupo «Sótanos» del menú (vista de cada nivel sin lo de arriba y «Entrar a S1/S2/S3 a pie»
  desde la calle), recorrido con colisiones por nivel (muros, columnas, núcleos, puertas), cambio de
  nivel al cruzar el paramento por la puerta, indicador de nivel, cajón, motos y pendiente de la rampa,
  minimapa del nivel.

**Verificación (`npm run verify`).** Niveles −3/−6/−9, losa 0,22, altura libre 2,78; cada columna y
cada muro del DWG contra el modelo (≤ 2 cm; hoy ≤ 0,1 cm) y las columnas contra la lámina AR_02
(≤ 0,2 cm); 24 cajones por nivel de 5,00 × 2,50, numerados 1–24 con el número dentro, sin traslapes ni
columnas dentro; rampa del DWG (4,50 m) continua con la calle y el piso; calle a 1,15 / 1,00 / 1,06 m
del piso; sentido sube/sube/baja; recorrido calle → rampa → nivel y regreso sin saltos (máx. 4,7 cm por
paso de 15 cm); muro cerrado entre puertas; no se sale de un nivel por la puerta de otro; columnas y
ascensores bloquean; 8 puertas de sótano con el sistema de N1 (cerradas bloquean, abiertas dejan pasar).

**Diferencias entre fuentes.**
1. **AR_07 vs cotas de Andrea:** el corte acota 1,15 m bajo S1 (igual) y **1,02 m** bajo S2 (Andrea: 1,00).
   Se usó 1,00 (perfil de la calle de §13); diferencia 2 cm.
2. **Anotaciones del DWG** «rampa de bajada» (S1), «baja» (S2), «sube» (S3): describen la salida desde el
   sótano y concuerdan con las cotas (desde la calle: S1 y S2 suben, S3 baja).
3. **Calle alabeada en las puertas:** con la pendiente de la calle (27,5 % / 26,1 % / 19,3 %) la rampa no
   tiene una sola pendiente. S1 va de 25,6 % (jamba baja) a 1,1 %; S2 de 22,2 % a −1,0 % (la calle queda
   4 cm **sobre** el piso en la jamba alta); **S3 llega a 38,9 %** en la jamba alta (31,2 % en el eje).
   Son pendientes muy fuertes para una rampa vehicular de 4,50 m.
4. **Altura libre bajo las rampas:** la rampa de S1 (que baja hasta N−4,15 en la calle) cuelga dentro de
   S2: 1,63 m libres sobre el piso de S2 junto al paramento; la de S2 cuelga dentro de S3 sobre el fondo de
   los **cajones 23 y 24 de S3** (1,78 m libres). En el recorrido esas franjas (< 2,00 m) están cerradas.
5. **Escalera lateral (S1, X-PROYECCION 2):** el DWG proyecta 8 huellas de 0,30 m en x 22,556–24,956 y un
   descanso al pie de 1,22 m; el modelo de §13 (video t40) tiene las mismas 8 huellas de 0,30 pero en
   x 22,697–25,097 (14 cm más al oriente) y descanso de 1,08 m. No se cambió (fachada posterior fuera
   del alcance).
6. **S2 cuartos técnicos:** el frente (3,115 m, PS-ARQ-PUERTAS) no tiene bloque de puerta; se modeló un
   paño fijo de acero.
7. **S1 contenedores de los shuts:** tres rectángulos de 0,58 × 1,08 m en A-MUROS; son contenedores, no
   muros (se modelaron como canecas verdes).
8. **Láminas:** los números de los cajones en el PDF son trama (no texto); el registro se hizo con los
   números de huella de las escaleras. Láminas y DWG coinciden (≤ 0,7 cm).
9. **Video / SketchUp:** el SketchUp entregado no trae sótanos; el video t40 muestra rampas cortas
   oscuras en los vanos con el mismo sentido que el DWG. El «ingreso nuevo a otro parqueadero» del
   video sigue sin aparecer en el DWG.

**Preguntas abiertas (PLANEX / Andrea).**
- ¿Rampas de 4,50 m con 25–39 % (S3) son las definitivas? ¿Hay cota de la calle en cada jamba?
- ¿1,00 o 1,02 m bajo S2 (AR_07)?
- Altura libre bajo las rampas de S1 y S2 (1,63 y 1,78 m): ¿se acepta o se mueven los cajones 23–24 de S3?
- Puerta del cuarto técnico de S2, acabados reales (piso, pintura, demarcación) y luminarias.
- Escalera lateral: ¿vale la proyección del DWG (tramo desde x 22,556, descanso 1,22 m) o el video t40 (desde 22,697, descanso 1,08 m)?

**Capturas** (`/workspace/parque-shots/`, fuera del repo): `parq-S*-aereo.png` (cada nivel desde
arriba), `parq-S*-calle.png` / `parq-S*-rampa.png` / `parq-S*-interior.png` (recorrido desde la calle
por cada puerta), `parq-S*-planta.png` (vista superior ortogonal, 40 px/m),
`parq-S*-lado-a-lado.png` y `parq-S*-overlay.png` (lámina contra modelo). Se generan con
`scripts/shots-sotanos.mjs` y `scripts/overlay-sotanos.py`.

## 15. Escaleras, ascensores y entradas vehiculares (pt43u / t44u, 3-dic-2026)

**Escaleras.** Dos núcleos en U, ambos de la plazoleta (N1) hasta S3, a pie y sin cortes (`src/vertical.ts`, comprobado en `npm run verify` con el mismo caminante del visor):

| Núcleo | Plano (x, y) | Uso | Puertas |
|---|---|---|---|
| Escalera común (junto a los ascensores) | 11,651–15,801 × 27,729–30,129 | normal: letrero «ESCALERA · Sótanos S1 · S2 · S3», pasamanos de acero | `fire-1` en N1 y `S1/S2/S3-fire-1` |
| Escalera de emergencia (entrada de los baños) | 21,156–25,256 × 21,459–23,859 | evacuación: letreros de salida verdes, pasamanos rojos, narices amarillas | `fire-2` en N1 y `S1/S2/S3-fire-2` |

- 16 contrahuellas de 3,00/16 = 0,1875 m por piso, huellas de 0,30 m (narices del DWG), dos tramos de 7 huellas, descanso intermedio a +1,50 m y rellano de piso a cada nivel. Losa de N1 perforada sobre el pozo (`holedPlate`).
- El tramo N1 → N2 queda cerrado con una cadena (pisos 2–7 fuera de alcance).
- Puertas de acero cortafuego en el vano del DWG (*U833), cerradas por defecto, **E** abre/cierra.
- **Muros que faltan en el DWG de sótanos.** Los muros sur y norte de la escalera común (11,549–15,951 × 27,577–27,731 y 11,553–15,802 × 30,130–30,279) están rayados en AR_01/AR_02 y en el DWG de N1, pero no en las capas de S1–S3; sin ellos la escalera quedaba abierta al parqueadero. Se agregan a todos los sótanos (`CORE_STAIR_WALLS`).
- La escalera de S2 que se veía como una línea era el tramo dibujado sin espesor: ahora todos los tramos son losas colgadas de 0,25 m con huellas.

**Ascensores A y B** (x ≈ 17,21 y 19,29). Paradas 1 (plazoleta), S1, S2, S3; botones 2–7 visibles y deshabilitados. Llamada desde el rellano, puertas de cabina y de piso animadas (1,6 s, se sostienen si alguien está en el vano), espera 5 s, movimiento trapezoidal 1,5 m/s y 0,9 m/s², indicador de piso en cabina y en cada rellano, campanilla. Dentro de la cabina: clic en la botonera o teclas 1–4 (1, S1, S2, S3); el jugador viaja con la cabina y no cae al foso, ni con puertas cerradas.

**Entradas vehiculares (t44u).** La franja beige entre andén y rampa de S1 era el muro de fachada de S2 (y el de S3 bajo S2) que sobresalía por encima de la rampa superior, con su remate oscuro: se recorta bajo la losa de la rampa. Sardinel de concreto a ras entre adoquín y asfalto. Las tres entradas: vado en material de andén y luego rampa de concreto, sin escalón ni banda (`parq-S1/S2/S3-calle.png`).

Preguntas para Andrea: altura de contrahuella no acotada (se asume 0,1875); vano de 0,45 m en el muro norte de la escalera de emergencia y holgura de 0,30 m entre el descanso (x 25,256) y el muro exterior (25,559); ¿la escalera común también es ruta de evacuación (mismo bloque de puerta)?; velocidad y acabados de cabina; ¿escaleras/ascensores a pisos 2–7 en esta fase?

## 16. Revisión del cliente t45 (3-dic-2026)

1. **Escaleras «tapadas».** El adoquín/piedra del N1 (`buildDressing`) cubría los dos pozos y el de ascensores: ahora tiene los mismos vanos que la losa (`rectMinusHoles` con `N1_FLOOR_HOLES`). Se quitó el muro divisorio entre tramos: ojo de escalera abierto con baranda de acero (parales cada 0,10 m, pasamanos a 0,90 m) en los dos bordes, como la línea única del DWG/AR_01; desde cada tramo se ven el de arriba y el de abajo. Los tramos N1 → N2 son de concreto con huella de piedra (desde abajo ya no parecen un cielo de baldosas). Altura libre mínima 2,75 m.
2. **Ascensor abierto.** La cabina (bloque DWG, frente y = 29,994) quedaba 0,13 m detrás del muro de piso (30,129): ahora tiene umbral hasta el muro, retornos y faja sobre la puerta, guardapiés; umbral de piso en cada parada; piso de cabina gris. Sin vacío ni franja oscura.
3. **Letrero de nivel** en las escaleras de sótanos: estaba en el vano de la puerta. Ahora plano en el muro: S1/S2 al lado de la puerta (banda del segundo tramo, 1,55 m), S3 sobre el dintel.
4. **«Pared negra» en S2:** es el frente de los **cuartos técnicos** (AR_01, entre MOTOS y la escalera de emergencia): una línea de 3,10 m en PS-ARQ-PUERTAS sin bloque de puerta, x 21,708–21,808, y 24,359–27,474. Se modela como frente de acero gris con rejillas (puerta doble central con manija y letrero), muro sobre 2,40 m.
5. **«Muro» sobre los cupos 22–24 de S3:** era la prolongación rectangular (1,05 m) de los muros del corredor de la rampa de S2 bajo la losa. La rampa de S2 sí baja 1,00 m hacia la calle (plano/Andrea), así que su cara inferior inclinada se mantiene; el muro ahora sigue esa cara (sin colgante rectangular).
6. **Puerta posterior (Local 108 → terraza):** los dos bloques DWG se tocan en el centro y sus jambas formaban un parral; solo quedan las jambas exteriores.
7. **Caída al salir a la terraza:** el cambio a S1 por la abertura de la rampa se decidía por la altura de la calle en ese x, no por la del caminante; ahora solo desde la calle (pies < −0,30). Verify: puerta abierta → terraza N+0.00 → escalera lateral → descanso.
8. **Muro en la escalera posterior:** muros de S1 (fachada 21,256–26,026 × 44,238–D, fondo del corte, muro este) y una columna subían hasta N−0,22 a través de la escalera; ahora llegan a la cara inferior de las huellas.

## 17. Revisión del cliente t46–t48 (3-dic-2026)

1. **Vanos vehiculares limpios (t46).** Como el SketchUp de Andrea: se quitaron caja del enrollable, parales, barra inferior y franja amarilla de la línea de puerta del DWG (y = 39,889) y el dintel de concreto saliente de la fachada; los paños de dintel y antepecho van exactos al vano (antes se montaban 8 cm sobre los laterales: caras coplanares). Se conservan las franjas amarillas de la rampa.
2. **Columna flotante en S2 (t46).** La columna 5,025–5,475 × 42,889–43,389 de S2 queda 0,30 m sobre el corredor de la rampa (que empieza en 5,175): ahora baja hasta la superficie de la rampa siguiendo la pendiente (hasta 0,78 m bajo el piso), con la banda de seguridad también inclinada. Sin hueco ni línea negra. Verify revisa toda columna sobre rampa en S1–S3.
3. **Temblor de cámara contra muros/barandas (t46).** Colisión «collide-and-slide»: penetración resuelta de la más profunda a la menos profunda hasta radio + 2 mm, normales de contacto, el movimiento se recorta contra la normal más opuesta y en esquinas cóncavas se detiene; las antiguas correcciones de posición junto a la calle posterior (saltos de 0,15–0,45 m) son ahora segmentos virtuales. Velocidad en m/s con suavizado exponencial y proyección (igual a 30/60/144 fps). Verify empuja 2 s contra un muro inclinado, la baranda de la terraza y el muro de la escalera común a 0°, ±29°, ±57° y 30/60/144 fps: sacudida 0, vaivenes 0, tirones 0.
4. **Portones vehiculares (t47).** El marco con franjas no coincidía con el vano (la línea de puerta del DWG no tiene muros a los lados). Cada rampa tiene ahora un portón enrollable de acero donde empiezan los muros del corredor (y ≈ 40,76), de muro a muro (S1 4,00 m, S2 4,00 m — el muro transversal 0,794–6,329 cierra el resto del corredor —, S3 3,57 m), con barra inferior amarilla/negra que sigue la rampa. Arranca abierto (enrollado dentro de la losa, invisible desde la calle); E lo cierra/abre en 3,2 s; cerrado bloquea el paso en todo el ancho y solo deja pasar cuando está totalmente abierto.
5. **Escalera común (t47).** Los tramos y descansos entran 2 cm en los muros (sin rendija junto al muro); en N1 el borde de losa/piedra coincidía con el muro (parpadeo y franja gris entre el muro de N1 y el de S1): el vano de la losa se agrandó 3 cm dentro del muro y el pozo lleva un revestimiento de estuco de N−0,22 a N+0,03.
6. **Parpadeo general (t48).** Plano cercano 0,10 m. Escaneo automático de caras coplanares (`zscan`, `npm run zscan`): de 155 pares de materiales expuestos (1 226 m²) a 0 solapes visibles; quedan 4 pares < 0,01 m². Arreglos: capas de profundidad fijas por material (`Z_LAYERS`, polygonOffset: banda de seguridad, marcos de puerta, columnas delante de muros; losa, tapas, estuco N1, concreto, piso, piedra, pasto y mortero detrás), vanos de fachada sin solapes, fondo de cabina de ascensor separado del umbral.


## 18. Revisión del cliente t49 (3-dic-2026)

1. **Portón visible.** Abierto ya no desaparece: caja del enrollable de acero (0,45 m) bajo la losa en la cara interior del vano, rieles guía en las dos jambas y la barra inferior amarilla/negra asomando ~9 cm bajo la caja (S1, S2, S3). Desde la calle el vano sigue limpio (la caja va adentro). Sin caras coplanares (`npm run zscan` = 0).
2. **Rendija en la puerta doble del Local 108.** Las hojas paraban antes del centro (por las jambas interiores quitadas en t45): ahora llegan al centro (holgura 2 mm) y una lleva tapajuntas sobre la junta; abiertas no queda parral. Igual en la puerta doble del cuarto técnico N1; la de contenedores de S1 ya cerraba sin rendija. Verify revisa toda puerta doble.
