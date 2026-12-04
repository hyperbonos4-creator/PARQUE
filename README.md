# Edificio Parque — Nivel 1 y calles

Visor 3D del **Edificio Parque** (Cocorná, PLANEX). Fase 1: planta baja de N+0.00 a N+4.20 y las calles. No incluye los pisos 2 a 7 ni el interior de los parqueaderos.

Los muros salen de todas las capas de muro de la planta Nivel 1 en el snapshot del DWG (`A-MUROS`, `MUROS`, `PS-ARQ-MUROS`), de los paños de `PS-ARQ-PUERTAS` (vitrinas, tabiques, puertas) y de la lámina AR_02, de donde salen las 40 columnas y los muros que solo están dibujados ahí. El script `scripts/extract-nivel1.py` escribe `src/data/nivel1.geometry.json`, que leen el visor, la colisión del recorrido y la verificación. El JSON del DWG, los PDF y las fotos no van en el repositorio.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abre [http://127.0.0.1:4178](http://127.0.0.1:4178).

```bash
npm run build
npm run verify
```

`npm run verify` revisa la geometría: registro con la lámina, aristas de local sin muro, rayos que escapan de cada local, que se pueda entrar por los dos accesos y que no se atraviese la vitrina de 101.

Para regenerar la geometría y el overlay, con el snapshot y la lámina a mano (el overlay usa matplotlib, Pillow, NumPy y Shapely):

```bash
python3 scripts/extract-nivel1.py /ruta/TORRE_PARQUE_SNAPSHOT.json "/ruta/ARQ_EDIFICIO PARQUE 26-06-26-Layout2.pdf"
python3 scripts/overlay-n1.py
```

Para las capturas de verificación (Chrome sin GPU, con SwiftShader):

```bash
npm run build && npx vite preview --port 4178 &
npm i --no-save playwright-core
npm run shots
```

### Controles

- **Vistas** (teclas 1–7): fachada parque, calle posterior, plazoleta, planta, corte calles, vista general e ingreso.
- **Órbita**: arrastrar gira, rueda o pellizco acerca, clic derecho o dos dedos desplaza.
- **Recorrido** (F): W A S D o flechas, arrastrar para mirar, Shift corre, **Esc** vuelve a la órbita. En el celular hay joystick y se arrastra para mirar. Los muros, vitrinas y columnas no se atraviesan; las puertas abiertas sí.
- **Capas**: etiquetas de locales, niveles S1–S3, losa N+4.20, sombras. **Calidad**: automática (baja la resolución si caen los fps), alta, rápida.
- Clic en una etiqueta abre la ficha del local. **Qué es aproximado** explica qué sale del plano y qué no.

## Qué está modelado

- 72 muros de Nivel 1 (55 de `A-MUROS`, 4 de `MUROS`, 7 de `PS-ARQ-MUROS`, 6 de la lámina), 31 vitrinas, 40 columnas y los 18 locales 101–118, con el polígono de área de cada uno.
- Plazoleta, fuente, núcleo (escalera y dos ascensores), baños y los dos accesos peatonales.
- Fachada al parque en N+0.00, detalle por detalle según los renders del Nivel 1 (checklist en `docs/checklist-render.md`): estuco rosa palo muy claro, anillos de ladrillo a sardinel en arcos y jambas, vitrinas de un solo vidrio con un parante sobre antepecho de ladrillo y dos escalones, ventanas en arco con retícula delgada, ingreso en arco con zaguán y puerta de madera, zócalo de piedra laja, faroles cochero, sofito con luces empotradas, faja de ladrillo bajo la losa, balcones de madera del piso 2 como indicación de volumen, jardineras bajas y materas crema con palmas, andén con plinto de ladrillo y calle en asfalto con línea de ladrillo y línea blanca. Los sótanos quedan enterrados. Sin puertas de garaje.
- Fachada posterior: muro de ladrillo con cinco vanos en N+0 (cuatro arcos con carpintería negra y la puerta recta), terraza con baranda y jardinera, y el muro de contención con las puertas de S1, S2 y S3.

## Medidas extraídas

| Qué | Medida |
| --- | --- |
| Huella A-MUROS, Nivel 1 | 27,85 m × 44,39 m |
| Huella A-MUROS, Nivel 2 (no se modela) | 27,83 m × 46,19 m |
| Polilínea de área en la planta N1 | 970,45 m², caja 28,07 × 45,51 m |
| Lote `C-PROP` | 910,57 m² |
| Adición anotada | 59,97 m² |
| Suma lote + adición | 970,54 m² |

La caja de unos 27,8 × 46,2 m es la de los pisos altos. Nivel 1 mide 44,39 m de fondo: no se estiró hasta N2. La polilínea de área de esa planta cuadra con 910,57 + 59,97.

## Calle posterior

Las puertas se miden desde el borde oeste de cada planta de sótano (`PS-ARQ-PUERTAS`):

- S3: x 1,46–5,03 m, centro 3,24 m, umbral N−9,00, cabeza N−3,50
- S2: x 6,33–10,33 m, centro 8,33 m, umbral N−6,00
- S1: x 17,26–21,26 m, centro 19,26 m, umbral N−3,00, con rampa de bajada

Entre centros de puerta la pendiente no es una sola:

- S3 → S2: 3 m en 5,09 m, **59 %**
- S2 → S1: 3 m en 10,93 m, **27,5 %**

El perfil del visor pasa por esos tres umbrales. Hasta S3 se mantiene en N−9. De S1 hacia el extremo alto sigue la pendiente S2–S1 y termina cerca de N−0,6. Una recta de esquina a esquina (9 m en 27,85 m) sería ~32 %, pero S2 no cae sobre esa recta.

El parque está en N+0.00. La calle del extremo bajo está a N−0,86, como indica la sección AA. En el JSON no hay una cota «0,86»; los textos «1000,86» son elevaciones del perfil topográfico, en otro datum. La calle del extremo alto está en N+0.00.

## N+0.00 y el levantamiento

N+0.00 del visor es el cero arquitectónico. Los V-NODE van de Z 992,36 a 1015,84. Nada en las plantas amarra ese datum a N+0.00, y el modelo no lo inventa.

## Notas

El 2 de diciembre de 2026 PLANEX mostró un SketchUp que describió como más reciente (más lote, otra línea de apartamentos, otra entrada de parqueadero). No está en los planos del 26-06-26 y no entra en esta fase.

Los renders fijan materiales, no el muro. En el PDF la fachada posterior de Nivel 1 tiene cuatro arcos y una puerta recta; eso es lo que está modelado.

## Materiales

El lenguaje de fachada sigue los renders y el fotomontaje que mandó la arquitecta («este es el lenguaje que buscamos»): revoque pintado rosa palo, ladrillo tolete a soga en la faja de la losa, jardineras y todo el muro posterior del Nivel 1, anillos de los arcos a sardinel (radiales), zócalo de piedra laja apilada en los machones, carpintería de aluminio bronce al parque y negra en los arcos posteriores, faroles de hierro negro, materas redondas con palmas, baranda negra con jardinera en la terraza posterior y la calle del parque en asfalto como en los renders.

`scripts/make-textures.py` genera las texturas PBR tileables (albedo, normal y rugosidad) en `public/tex/` a escala real (1 px ≈ 1 mm en ladrillo y zócalo). La paleta de cada material sale de un k-means sobre los píxeles de la referencia, llevada a luz de día. El despiece es el de la pieza estándar (tolete 24,5 × 6,5 cm con junta de 7 mm, adoquín 20 × 10 cm, tableta 40 × 40 cm). `scripts/make-sky.py` genera el cielo de tarde (fondo y luz ambiental). Las vistas ocultas `render`, `render-frontal` y `render-posterior` (`__parque.preset(id)`) repiten el encuadre de cada render para las comparaciones. `docs/materiales.json` guarda medidas, paletas y fuente de cada material, y `scripts/material-board.py` dibuja el tablero de materiales. El tablero no se versiona porque lleva recortes de los renders y la foto, que no van en el repositorio.

```bash
python3 scripts/make-textures.py /ruta/referencias
python3 scripts/material-board.py /ruta/referencias /ruta/tablero-materiales.png
```

Los renders son anteriores al proyecto vigente: en el plano hay más sótanos y accesos que en ellos. Para la geometría manda el DWG: tres sótanos, tres puertas vehiculares (S3, S2, y S1 con rampa) y los dos accesos peatonales. Los renders solo fijan los materiales.

## Columnas

Las 40 columnas modeladas son las del bloque estructural `columnas` del DWG (capa `30_COLUMNA`, piezas de 0,45 × 0,50 y 1,00 × 0,50 m), insertado en el Nivel 1. Coinciden con una distancia máxima entre centros de 2 mm. El snapshot JSON no trae la geometría de los bloques, así que la comprobación lee el DWG convertido a DXF con LibreDWG:

```bash
dwg2dxf -y -o parque.dxf "ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg"
python3 scripts/check-columns-dwg.py parque.dxf
```

## Registro con la lámina

La escala sale de los 18 rótulos «A:xx.xxm2» de la lámina AR_02 (32,111 pt/m). La lámina dibuja la geometría corrida respecto a sus rótulos unos (−0,93, +0,18) m; esa traslación se fija con los dos cuadrados de 0,70 m de `A-MUROS`, que en la lámina son los ductos de basura (no columnas). Residual en los dos puntos de control: 0,0 cm. Control independiente: el relleno de cada local cae sobre su polígono con error máximo de 0,2 cm.

El marco del plano es x a la derecha y y hacia la calle posterior, como en la lámina. En el visor, y del plano es −z del mundo, así que la planta y el 3D quedan como la lámina y no en espejo (antes de esta entrega el 3D estaba reflejado respecto al plano).

## Capturas

- `docs/verificacion/01-fachada-parque.png`
- `docs/verificacion/02-calle-posterior.png`
- `docs/verificacion/03-plazoleta.png`
- `docs/verificacion/04-planta-nivel1.png`
- `docs/verificacion/05-corte-calles.png`
- `docs/verificacion/06-overlay-muros-n1.png` (muros del JSON sobre la lámina, con residuales)
- `docs/verificacion/07-vista-general.png`
- `docs/verificacion/08-ingreso-parque.png`
- `docs/verificacion/09-ficha-local.png`
- `docs/verificacion/10-movil-recorrido.png`
- `docs/verificacion/11-movil-fachada.png`
