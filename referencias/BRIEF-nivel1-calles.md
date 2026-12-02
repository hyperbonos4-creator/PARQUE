# Edificio Parque (PLANEX, Cocorná) — primera entrega: Nivel 1 + calles

Cliente importante. Calidad de producción, visor 3D navegable. Fase 1 SOLO:
- Nivel 1 / N+0.00 (altura de piso a N+4.20): 18 locales 101–118, plazoleta central con fuente, baños, núcleo (escalera + 2 ascensores), 2 accesos peatonales, andenes.
- Las DOS calles y el terreno alrededor. No modelar interiores de sótanos ni pisos 2–7 todavía.
- SÍ modelar lo que la calle de atrás revela: muro de contención / frente de sótanos a lo largo de la pendiente, con las 3 puertas enrollables y la escalera peatonal al andén de N+0.

## Niveles (consistentes en L6, L7 y JSON)
S3 N−9.00 | S2 N−6.00 | S1 N−3.00 | N1 N+0.00 | N2 N+4.20 | luego +3.30 hasta N7 N+20.70 | cubierta N+24.00
Entrepiso sótanos 3.00 m. Nivel 1 tiene 4.20 m. No hay espesores de losa/viga en el material; usa un espesor razonable y déjalo como constante editable, no lo inventes como dato de plano.

## Calles (verificado)
- Fachada FRONTAL = lado del parque. Andén y calle a N+0.00. Ingreso peatonal con arco. Los 3 sótanos quedan ENTERRADOS bajo esta calle. Sin garajes en esta fachada. Estilo colonial: arcos, ladrillo/tostado, estuco claro. Ver fotomontaje y fachada frontal.
- Las dos "VIA PÚBLICA" de los extremos de las plantas, en la sección AA, están ambas ~N+0.00 (una ~0.86 m más abajo). AA muestra tierra de contención y los 3 sótanos bajo la calle en ese corte.
- Fachada POSTERIOR: "perfil via existente" baja desde ~N+0 hasta ~N−9 a lo largo de la fachada. Puertas enrollables:
  - S1: umbral en N−3.00 (cabeza ~N−0.5 a N−1)
  - S2: umbral en N−6.00 (cabeza ~N−3.5)
  - S3: umbral en N−9.00; en la fachada se dibuja más alta (desde ~N−3.5). Reproducir lo dibujado; no "corregir".
  - Escaleras peatonales desde la pendiente suben al andén/arcada de N+0 en el extremo alto.
- En plantas, PUERTA 1 / 2 / 3 están sobre la MISMA vía (la de "arriba" del plano), cada una en distinta posición X. S1 además dice "rampa de bajada" junto a la puerta. El JSON tiene esos textos.

## DWG vía JSON (`TORRE_PARQUE_SNAPSHOT.json`)
- units_hint "m". Plantas en espacio modelo, Y≈50003–50055, en fila por X:
  S3 x≈30131, S2 x≈30176, S1 x≈30227, N1 x≈30274, N2 x≈30334, … cubierta x≈30643.
  Secciones Y≈49913. Fachadas Y≈49832.
- A-MUROS: LWPOLYLINE. `attributes.closed` a menudo es false PERO el primer y último punto coinciden (~69 polilíneas en la planta N1). Listas para extruir. Verificar escala con las cotas (capa de cotas) y las áreas escritas de los locales (15.73–90.08 m²). Huella aprox. 27.8 × 46.2 m según análisis previo; verificar.
- Textos LOCAL 101–118 y áreas en capa PS-TXT-TEXTO01 sobre la planta N1.
- Topografía 3D real: V-NODE puntos con Z 992.36–1015.84, curvas C-TOPO, linderos C-PROP. Perfiles: PERFIL VIA PARQUE PPAL (1001.53→999.51, −9 a −10%), PERFIL VIA CARRERA 22 (999.85→992.53, −15 a −28.7%), PERFIL VIA TRASERA, PERFIL VIA PARQUE.
- NO está amarrado N+0.00 a la cota de topografía. Hay que resolver/documentar ese amarre; no lo inventes en silencio. El datum ~1000 parece local, no msnm real.
- Lote: "LOTE : 1 Area: 910.57 m² Perímetro: 138.41m" y "LOTE ADICIÓN AREA 59.97 M²".
- Basura de otros proyectos en el DWG (capa www.dwgautocad.com, GENESIS, Bolsa de Valores, Centro de Copiado, entidades a ±1e6). Filtrar.
- Coordenadas del JSON están en un sistema grande (x~30xxx, y~50xxx). Trasladar el modelo a un origen local para el visor, conservando la transformación.

## Advertencia de versión
El 2-dic-2026 PLANEX mostró un SketchUp que dijeron es "el más actualizado": se añadió terreno, una nueva línea de apartamentos y un ingreso extra a parqueadero, y los balcones difieren un poco de los renders. Los PDF/DWG son archivo 26-06-26 (PDF 20-oct-2026). Construir ESTA fase según el DWG/PDF entregado. Dejar en el visor o en README una nota discreta de que hay un modelo SketchUp posterior sin entregar.

## Qué no hacer
- No commitear PDF, DWG, JSON, fotos ni uploads/ al repo.
- No desplegar a visionyx.duckdns.org/almendra ni tocar ALMENDRO3D.
- No compilar Electron. Visor web (Vite + Three.js o equivalente sólido).
- No modelar pisos 2–7 ni interiores de parqueaderos en esta fase.
- No numerar apartamentos. Los planos tienen errores de rotulación (N3/N4 como 201–210, N7 como 601–610), irrelevante para esta fase.

## Renders vs plano (material, no geometría)
- Los renders (Lumion) muestran lenguaje: estuco claro, arcos y bandas de ladrillo, lámparas, materas, vidrio en locales, puerta de garaje oscura, andén/gradas. Usar como referencia de MATERIAL del Nivel 1 y de las calles.
- La fachada posterior del PDF tiene 5 vanos en N1 (4 arcos + 1 puerta recta) y algunos renders muestran 4 arcos. Para geometría manda el PDF/DWG. Los pisos 2–7 de los renders NO se modelan en esta fase.
