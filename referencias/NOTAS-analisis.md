# Torre Parque / Edificio Parque (PLANEX). Notas de análisis (2026-12-02)
SOLO ANÁLISIS. No subir nada de esta carpeta a ningún repo (el repo es público).

## Identificación (rótulo Layout1-7)
- Proyecto: EDIFICIO PARQUE, COCORNÁ-ANTIOQUIA. Desarrollado: PLANEX. Uso: RESIDENCIAL. Contiene: PLANIMETRÍA. Estado: PROYECTO.
- Diseñó: Caterin Andrea Ramírez Arango, Arquitecta, Mat. A26172019-1017219291. Propietario "---", Fecha y Área del proyecto en blanco.
- Archivo: ARQ_EDIFICIO PARQUE 26-06-26.dwg. PDFs creados en AutoCAD 2021 el 20-oct-2026. Planchas AR_01..AR_07.

## Láminas
- L1 AR_01: Sótano 3 y Sótano 2. Parqueos + MOTOS, Puerta 3 / Puerta 2 vehicular, "puerta enrrollable", "RED DE ALDO EXISTENTE 10" CONCRETO L=41.23 M".
- L2 AR_02: Sótano 1 (Puerta 1 vehicular, rampa de bajada, cuartos técnicos, contenedores shut) y Nivel 1: LOCAL 101-118 (18 locales, 101 y 102 "AGROPECUARIA" de 90.08 y 90.07 m², el resto entre 15.73 y 36.51 m²), plazoleta con fuente, baños, 2 accesos peatonales (N y S).
- L3 AR_03: Niveles 2 y 3. L4 AR_04: Niveles 4 y 5 (el 5 tiene terraza / cubierta al sur). L5 AR_05: Niveles 6 y 7. 10 aptos por piso.
- L6 AR_06: Planta de cubierta (pendientes, vacío) + Fachada frontal + Fachada posterior (perfil de vía existente inclinado, 3 puertas de garaje).
- L7 AR_07: Secciones AA', BB', CC' (3 sótanos con carros, locales, 6 pisos de vivienda).

## Niveles (L6/L7 + cotas FC_COTAS del JSON)
N-9.00 (S3), N-6.00 (S2), N-3.00 (S1), N+0.00 (Nivel 1, locales), N+4.20 (N2), N+7.50 (N3), N+10.80 (N4), N+14.10 (N5), N+17.40 (N6), N+20.70 (N7), N. CUBIERTA +24.00.
Entrepisos: 3.00 en sótanos, 4.20 en el nivel 1, 3.30 en vivienda. Es consistente entre L6, L7 y el JSON.
Retroceso: los niveles 5-7 son más cortos (bbox de A-MUROS 41.9 m contra 46.2 m en N2-4). La fachada frontal tiene alero/cornisa en N+14.10.

## Unidades
- Aptos N2: 66.55, 70.24, 70.26, 69.57, 74.67 (norte), 47.35 y 48.68 (oeste), 106.45, 107.23, 108.15 (sur). Las cifras de N3-N7 varían un poco (66.81, 105.58-108.26, 101.26-104.71, y en N6-7 81.41, 82.08, 91.64).
- 6 pisos × 10 = 60 aptos (las etiquetas de los planos dan 10 por piso).
- ERRORES DE ROTULACIÓN: N3 y N4 rotulados 201-210 (copiados de N2), N7 rotulado 601-610. La sección usa 207, 307...707.
- Parqueaderos: JSON con 72 bloques "Parqueaderos" (S3 26, S2 22, S1 24). Supuestamente 1 bloque = 1 cupo, pero no están numerados; confirmar. Hay zonas de MOTOS.

## JSON snapshot (DWG no se pudo leer directamente: no hay ODA/libredwg en el box)
- 16567 entidades, 3213 textos, 71 cotas, 182 capas. Solo 2D (LWPOLYLINE 7302, INSERT 3074, HATCH 1133...), sin sólidos 3D (2 3DFACE vacíos).
- Plantas en espacio modelo, alineadas en fila con Y≈50003: S3 x≈30131 ... CUBIERTA x≈30643. Secciones en Y≈49913, fachadas en Y≈49832.
- A-MUROS: polilíneas casi todas cerradas, ~200 por planta tipo. Huella de unos 27.8 × 46.2 m.
- Topografía 3D: V-NODE (764 puntos, Z 992.36-1015.84), curvas C-TOPO (993-1005), linderos C-PROP.
- Textos de lote: "LOTE : 1 Area: 910.57 m² Perímetro: 138.41m", "LOTE ADICIÓN AREA 59.97 M²".
- Perfiles de vía: PERFIL VIA PARQUE PPAL (ELEV 1001.530 a 999.512, pendientes -9.01 a -10.02%), PERFIL VIA CARRERA 22 (ELEV 999.850 a 992.534, pendientes -15.01 a -28.68%), PERFIL VIA TRASERA, PERFIL VIA PARQUE. Vía "VIA PÚBLICA PARQUE".
- Basura de otros proyectos: capa www.dwgautocad.com, "A-001 GENESIS PLANTAS + XREF", "PUNTO DE LA BOLSA DE VALORES DE COLOMBIA", "CENTRO DE COPIADO". Además hay entidades sueltas a ±1e6 m.

## Fotos
- 1.40.56: foto real del parque (plaza adoquinada con mesas y sombrillas).
- 1.40.57 (sin número): fotomontaje del render sobre esa foto.
- 1.40.57 (1)-(6) y 1.40.58 (todas): renders (estilo Lumion/Twinmotion), con estilo colonial: arcos, ladrillo, balcones de madera, cornisa de teja. (3) y (4) son el mismo archivo (mismo md5).
- 1.51.54-1.51.56: pantallazos de un modelo SketchUp en blanco (columnas, losas, vía inclinada, puertas de sótano, sótanos sueltos). EXISTE un .skp; pedirlo.
- Discrepancia: la fachada posterior del PDF tiene 5 vanos por piso (en el nivel 1: 4 arcos + 1 puerta recta) y los renders posteriores (1.40.57(1), 1.40.58(4), 1.40.58) muestran 4 vanos con 4 arcos.

## Video: pendiente, lo analiza otro proceso.

## Video WhatsApp 1.46.39 (1:58, pantalla de SketchUp; voz femenina a Juan)
- Dice que ese modelo es el más actualizado. Se amplió con terreno extra vs los renders: nueva línea de apartamentos + ingreso nuevo a otro parqueadero.
- Lado de la vía/rampa: "ingresos a los tres parqueaderos que nos da la vía" + peatonal por escaleras (modificado).
- Lado opuesto = "lado del parque": andén, escaleras, ingreso peatonal. Fachada corrida un poco al frente. Balcones distintos al render, mismo lenguaje colonial + actual.
- Segundo modelo: solo estructura (ascensores, escaleras, vacío de ventilación, shunts). "Apenas en proceso". Luego plantas 2D de parqueaderos.
- Implicación: PDF/DWG 26-06-26 (PDF 20-oct-2026) y los renders pueden estar por detrás del SketchUp. Confirmar qué versión es la vigente. El DWG ya trae "LOTE ADICIÓN 59.97 m²".

## Verificado 2026-12-02
- Niveles OK en L6/L7 y JSON. Cubierta N+24.00m en el PDF.
- 18 locales 101-118. APTO 10 por planta. N3 y N4 rotulados 201-210; N7 rotulado 601-610.
- 72 INSERT "Parqueaderos": S3 26, S2 22, S1 24 (asignado por X de la planta). Sin numerar.
- Rótulo: PLANEX, EDIFICIO PARQUE, Cocorná-Antioquia, RESIDENCIAL, PROYECTO, Caterin Andrea Ramírez Arango.
