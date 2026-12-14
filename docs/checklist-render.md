# Checklist de detalles contra los renders de la arquitecta

Cada ítem se marcó después de comparar una captura del visor con el mismo encuadre que el
render (comparaciones en `/workspace/parque-shots/comparacion-*.png`, vistas `render`,
`render-frontal`, `render-posterior` y `parque`).
Leyenda: **[x]** igual o muy cercano · **[~]** parecido con diferencias visibles · **[ ]** falta.
Donde el DWG vigente contradice un render (posición, número o ancho de vanos) manda el DWG;
el detalle y el acabado siguen el render.

Renders revisados (referencias/): `1.40.57 PM (1)` posterior N1 · `(2)` parque frontal N1 ·
`(3)` = `(4)` = `entregar/render-fachada-parque-n1` parque oblicuo N1 · `(5)` y `(6)` laterales
altos (pisos superiores) · `1.40.57 PM`, `1.40.58 PM` … `(4)` volumetría completa / fotomontaje ·
`1.51.5x` son capturas de SketchUp sin materiales (solo volumen).

## Fachada al parque, Nivel 1 — renders (2) y (3)

| # | Elemento | Render | Visor | Estado |
|---|----------|--------|-------|--------|
| 1 | Muro | Revoque liso rosa palo muy claro, sin pilastras | Estuco PBR #e8d4cc, sin pilastras | [x] |
| 2 | Vitrinas: vidrio | Un paño grande casi de piso a sofito, vidrio claro que deja ver el interior | Un paño 0,45 → 3,32 m, vidrio claro (opacidad 0,2) con reflejo del cielo | [x] |
| 3 | Vitrinas: perfilería | Marco oscuro muy delgado, **un solo parante vertical**, sin travesaños | Marco 3,5 cm bronce oscuro, un parante, sin travesaños | [x] |
| 4 | Vitrinas: base | Antepecho bajo de ladrillo con remate crema, 2 escalones al frente | Antepecho de ladrillo 0,41 m + remate, 2 escalones crema sobre contrahuella de ladrillo | [x] |
| 5 | Delante de las vitrinas | Nada que las tape; plantas solo a los lados | Despejado; jardineras a los lados (local 102) | [x] |
| 6 | Ventanas en arco | Anillo de ladrillo a sardinel por arco y jambas, marco oscuro delgado, parante central + travesaños | Igual; 3 travesaños | [x] |
| 7 | Puerta-ventana en arco (der.) | Hasta el piso, retícula 2 columnas | Igual | [x] |
| 8 | Ingreso en arco | Anillo de ladrillo, zaguán, puerta maciza de madera cálida en arco | Anillo, zaguán de 1,75 m, puerta en arco de tablones de madera con hojas abiertas contra el zaguán | [~] en (3) la puerta está cerrada; aquí abierta para poder caminar |
| 9 | Zócalo | Piedra laja apilada gris-café en los machones | Laja PBR 1,0 × 0,5 m hasta 0,90 m | [x] |
| 10 | Faroles | Negros tipo cochero con brillo cálido, a ambos lados del arco y junto a las ventanas en arco | Nuevo modelo cochero (brazo, cuerpo troncocónico, techo piramidal) + luz puntual cálida, mismas posiciones | [x] |
| 11 | Sofito | Losa en voladizo blanca con luces empotradas que lavan el muro | Voladizo 0,75 m blanco con 7 luces empotradas (spot cálido) | [x] |
| 12 | Faja de ladrillo | Faja bajo el borde de la losa del piso 2, no un antepecho macizo | Faja de 0,34 m en la línea de piso N2 y otra en N3 | [x] |
| 13 | Balcones N2 | Frente de ladrillo, baranda de madera torneada, luz bajo cada uno | Tres balcones (grande, mediano, pequeño) con frente de ladrillo, balaustres torneados y luz | [~] indicación de volumen; tamaños aproximados |
| 14 | Jardineras | Bajas, de ladrillo con remate crema, arbustos con flor rosada/blanca | Jardineras de ladrillo con remate, arbustos de tarjetas con hojas y flores | [~] las plantas del render son más densas y variadas |
| 15 | Materas | Cuencos redondos crema claro con palmas | Cuencos torneados #d9cfc2 con palma areca de frondas curvas | [x] |
| 16 | Andén | Tableta clara, borde elevado con frente de ladrillo | Tableta 40 × 40, plinto de ladrillo con remate crema, 0,35 m sobre la calle | [x] |
| 17 | Calle | Asfalto gris oscuro, línea de ladrillo junto al sardinel, línea blanca | Igual | [x] |
| 18 | Mobiliario del parque | No hay sombrillas, mesas, árboles ni carros | Retirados | [x] |
| 19 | Pisos superiores | Seis pisos más con balcones | Solo el piso 2 como indicación (muro, balcones, faja) | [ ] fuera de alcance (fase 1) |
| 20 | Ancho de la fachada | El render muestra una fachada más angosta | Vanos y ancho del DWG vigente | [~] manda el DWG |

## Fachada posterior, Nivel 1 — render (1)

| # | Elemento | Render | Visor | Estado |
|---|----------|--------|-------|--------|
| 21 | Muro | Todo en ladrillo tolete | Enchape de ladrillo PBR | [x] |
| 22 | Arcos | Ventanales en arco con marco negro delgado | Igual (parantes negros) | [x] |
| 23 | Baranda | Hierro negro de barrotes verticales | Igual | [x] |
| 24 | Jardinera | Jardinera de ladrillo con plantas colgantes | Jardinera con arbustos y plantas colgantes | [~] |
| 25 | Faroles | Negros entre arcos | Mismo modelo cochero | [x] |
| 26 | Muro de contención | Crema con pilastras de ladrillo bajo los machones | Estuco del modelo, sin pilastras | [ ] |
| 27 | Puertas vehiculares | Una visible | Tres (S1–S3), según el DWG | [~] manda el DWG |

## Ambiente

| # | Elemento | Render | Visor | Estado |
|---|----------|--------|-------|--------|
| 28 | Luz | Sol bajo y cálido, sombras suaves, relleno lila | Sol bajo #ffd0b4, hemisférica lila/cálida, exposición 0,85 | [x] |
| 29 | Cielo | Azul grisáceo con cúmulos iluminados de rosa y bruma durazno | Cielo equirectangular generado (`scripts/make-sky.py`) como fondo e IBL | [x] |
| 30 | Oclusión de contacto | Suave en esquinas y bajo las jardineras | GTAO solo en calidad Alta | [~] más sutil que en el render |
| 31 | Brillos cálidos | Faroles y luces empotradas | Emisivos + luces puntuales/spot (se apagan en calidad Rápida) | [x] |
| 32 | Suelo lejano | Plano gris rosado | Terreno gris cálido | [x] |
