# Edificio Parque — Nivel 1, sótanos y calles

Visor 3D del **Edificio Parque** (Cocorná, PLANEX). Incluye el Nivel 1 (N+0.00 a N+4.20) con sus fachadas y la plazuela, las calles, y los sótanos **S1, S2 y S3** con sus parqueaderos, rampas, portones, escaleras y ascensores. **Pendiente:** los pisos 2 a 7 y la cubierta.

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
npm run shots                                            # docs/verificacion/01–05, 07–11
node scripts/shots-sotanos.mjs http://127.0.0.1:4178/ /tmp/sotanos   # S1–S3: corte, planta, portones, rampas, interiores
node scripts/shots-vertical.mjs http://127.0.0.1:4178/ /tmp/vertical # escaleras y ascensores
```

Qué captura sale de qué script: `docs/verificacion/README.md`.

### Interfaz y controles

El edificio ocupa toda la pantalla; las herramientas aparecen cuando se piden.

- **Arriba**: marca compacta (PLANEX · Edificio Parque · Cocorná, Antioquia) con el modo activo, indicador de nivel («Nivel 1 · N +0.00») y, a la derecha, *Información del proyecto* (alcance, controles y qué sale del plano) y pantalla completa.
- **Riel de iconos** (izquierda): abre el panel completo en la sección elegida. En el celular el riel se cambia por el botón ☰ y el panel sale desde abajo.
- **Panel** (bajo demanda, Esc lo recoge):
  - selector **Visualizar / Recorrer**;
  - **Navegación**: *Vistas predefinidas* (teclas 1–9), *Plantas y niveles* (navegador vertical N1 · S1 · S2 · S3 con corte del edificio; pisos 2–7 como próxima fase, más planta y corte), *Escaleras y ascensores*, *Ir a…* (ingreso, plazuela, baños, escaleras, ascensores, calle posterior y cualquier local) y *Recorrido guiado*;
  - **Visualización**: *Capas y elementos* (etiquetas, niveles S1–S3, losa N+4.20, sombras, minimapa, leyenda de materiales —apagada por defecto—, inspector) y *Ajustes* (calidad gráfica; fps de depuración, también con `?debug=1`).
- **Visualizar** (órbita): arrastrar gira, rueda o pellizco acerca, clic derecho o dos dedos desplaza. Las vistas del menú se deslizan; los cambios de modo o de corte pasan por un fundido corto. Clic en un elemento (inspector): local (también a través de la vitrina) → su ficha; puerta → id y estado; otro elemento → material, nivel, altura y posición.
- **Recorrer** (F o el botón): ojo a 1,65 m, W A S D o flechas, en escritorio clic para capturar el ratón (pointer lock; **Esc** lo suelta y otro **Esc** vuelve a Visualizar), Shift corre, **E** abre puertas y portones y llama los ascensores (adentro, teclas 1–4 o clic en la botonera), **M** minimapa. Arriba queda *Volver al exterior*; la interfaz se atenúa sola mientras se camina. En el celular: joystick, arrastrar para mirar y botón E.
- **Navegador de niveles**: en Recorrer lleva al vestíbulo de ascensores del nivel; en Visualizar, al corte del sótano (o a la vista general para N1). Para activar los pisos 2–7, darles id en `NAV_LEVELS` (`src/app/ui.ts`).
- **Recorrido guiado**: fachada → ingreso → plazuela → locales → circulación → calle posterior → sótanos, con anterior / pausa / siguiente / terminar.
- Calidad por URL: `?calidad=alta`, `?calidad=rapida`, `?calidad=auto`, `?seguro=1` (modo seguro para GPU problemáticas), `?sinreflejo`.

## Qué está modelado

- 72 muros de Nivel 1 (55 de `A-MUROS`, 4 de `MUROS`, 7 de `PS-ARQ-MUROS`, 6 de la lámina), 31 vitrinas, 40 columnas y los 18 locales 101–118, con el polígono de área de cada uno.
- Plazoleta, fuente, núcleo (escalera y dos ascensores), baños y los dos accesos peatonales.
- Fachada al parque en N+0.00, detalle por detalle según los renders del Nivel 1 (checklist en `docs/checklist-render.md`): estuco rosa palo muy claro, anillos de ladrillo a sardinel en arcos y jambas, vitrinas de un solo vidrio con un parante sobre antepecho de ladrillo y dos escalones, ventanas en arco con retícula delgada, ingreso en arco con zaguán y puerta de madera, zócalo de piedra laja, faroles cochero, sofito con luces empotradas, faja de ladrillo bajo la losa, balcones de madera del piso 2 como indicación de volumen, jardineras bajas y materas crema con palmas, andén con plinto de ladrillo y calle en asfalto con línea de ladrillo y línea blanca. Los sótanos quedan enterrados. Sin puertas de garaje.
- Fachada posterior: muro de ladrillo con cinco vanos en N+0 (cuatro arcos con carpintería negra y la puerta recta), terraza libre con baranda de hierro negro y jardineras colgadas hacia la calle (cajas claras con borde de ladrillo entre pilastras, plantas de hoja grande e hiedra), y el muro de contención con las puertas de S1, S2 y S3.
- Sótanos S1 (N−3.00), S2 (N−6.00) y S3 (N−9.00) del DWG: losas, muros y columnas, 72 parqueaderos numerados (24 por nivel) y zonas de motos, rampa de 4,50 m desde la calle posterior en cada puerta (S1 y S2 suben, S3 baja), portones enrollables que se abren con **E**, puertas de acero, iluminación LED. Detalle en `docs/auditoria-planos.md` §14.
- Circulación vertical: escalera común y de emergencia continuas de N1 a S3 y dos ascensores con botonera, llamada y puertas animadas (pisos 2–7 deshabilitados). Ver §15.
- **Pendiente:** pisos 2 a 7 y cubierta (la losa N+4.20 cierra el Nivel 1).

## Estructura del código

```
src/
  main.ts                 arranque y controlador: cámaras, órbita/recorrido, cortes, bucle de render
  app/                    interfaz y servicios del visor
    quality.ts            calidad por niveles (auto/alta/rápida), sombras bajo demanda
    renderer.ts           renderer WebGL, capas de profundidad (Z_LAYERS), cielo
    presets.ts            vistas predefinidas (grupos del panel)
    ui.ts                 riel, panel, navegador de niveles, Ir a…, indicadores, pantalla completa
    tour.ts               recorrido guiado
    inspector.ts          clic en un elemento → ficha
    locales.ts            etiquetas y ficha de los locales
    minimap.ts, whereAmI.ts, liftPanel.ts, joystick.ts, safeMode.ts, zscan.ts
    testHooks.ts          window.__parque (capturas, perf, zscan)
  scene/                  construcción 3D (three.js)
    index.ts              arma la escena: mallas fusionadas por material, luces, reflejo
    core/                 geometría, materiales, cotas compartidas, señalética, hojas de puerta, rótulos
    nivel1/               estructura (muros DWG, columnas, baños, escaleras), cuarto técnico, plazuela
    fachadas/             fachada al parque, fachada posterior y sus detalles
    entorno/              calles, andenes y terreno
    sotanos/              sótanos S1–S3
    circulacion/          ascensores (cabinas, puertas, botoneras)
    garden.ts, textures.ts
  *.ts                    modelo verificado, sin three.js: front, rear, plaza, parking, vertical,
                          doors, walls, collision, shopDoors, site (los usa también scripts/verify.ts)
  data/                   números derivados del DWG / láminas / SKP
```

Los pisos 2–7 y la cubierta van como módulos nuevos en `src/scene/torre/` (ver `src/scene/README.md`).

## Rendimiento

Cada constructor entrega sus piezas por material y `scene/index.ts` las fusiona en una malla por material (y por sótano), así toda la vegetación, las sillas o las luminarias de un material son una sola llamada de dibujo. Además:

- **Calidad automática por niveles** (`src/app/quality.ts`): alta → media-alta → media → baja → mínima. Cada nivel baja pixel ratio, resolución y filtro del mapa de sombras y resolución del reflejo del porcelanato; los últimos apagan el reflejo y luego las sombras. Empieza en media-alta (en celular/tablet en media), baja con < 26 fps sostenidos y sube con > 55 fps. El nivel activo se ve junto a los fps (Ajustes → fps, o `?debug=1`).
- **Sombras bajo demanda**: el sol es fijo, así que el mapa de sombras solo se redibuja cuando se mueve una puerta o un portón o cambia lo que está visible.
- **Niveles ocultos**: los sótanos solo se dibujan cuando se pueden ver (corte, recorrido en ellos, cámara sobre la calle posterior o bajo N+0.00); el reflejo omite lo que queda bajo el piso.

Medición sin GPU (`node scripts/perf.mjs`, Chrome + SwiftShader, 1280 × 800):

| Vista | Antes: llamadas / triángulos | Ahora: llamadas / triángulos |
| --- | --- | --- |
| Vista general | 662 / 316 k | 553 / 227 k |
| Plazuela | 447 / 300 k | 341 / 212 k |
| Calle posterior | 931 / 398 k | 671 / 263 k |
| Recorrido en S2 | 417 / 249 k | 222 / 137 k |

En calidad baja la vista general queda en 295 llamadas / 115 k triángulos.

Comprobaciones útiles al cambiar código:

```bash
npm run check                 # tipos (tsc), ~2 s
npm run verify                # geometría y reglas del plano (~10 000 chequeos), ~5 s
npm run build && npx vite preview --port 4178 &
node scripts/scene-hash.mjs http://127.0.0.1:4178/ huella.txt   # huella de la escena: debe no cambiar en un refactor
node scripts/perf.mjs                                            # llamadas, triángulos y ms por vista
```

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
- Interfaz: `22-ui-panel-recogido.png`, `23-ui-panel-abierto.png`, `24-ui-navegador-niveles.png`, `25-ui-recorrer.png`, `26-ui-recorrido-guiado.png`, `27-ui-inspector.png`, `28-ui-movil-panel.png` (en `docs/verificacion/`)
