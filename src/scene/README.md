# `src/scene/` — construcción 3D

`index.ts` llama a cada constructor con `put(nombreMaterial, geometría)`. Las piezas se juntan por
material y cada grupo se fusiona en una sola malla (`mergeGeometries`); el prefijo `S1@`, `S2@`…
manda la malla al grupo de su sótano (`levels`), que el visor oculta cuando no se ve. Por eso un
material nuevo o un nivel nuevo no suma llamadas de dibujo por cada objeto.

| Carpeta / archivo | Qué construye |
| --- | --- |
| `core/geometry.ts` | primitivas: `box`, `prism`, arcos, tubos, losas inclinadas, `Put` |
| `core/levels.ts` | cotas compartidas del N1 (losa, cielo, alzado AR_06), anillo de la losa |
| `core/materials.ts` | materiales, tamaño de baldosa por material, materiales sin sombra |
| `core/signs.ts`, `core/doorLeaves.ts`, `core/labels.ts`, `core/reflector.ts` | señalética, hojas de puerta, rótulos y guías, reflejo del porcelanato |
| `nivel1/` | estructura (muros del DWG, columnas, baños, escaleras, shuts), cuarto técnico, plazuela |
| `fachadas/` | fachada al parque, fachada posterior y detalles comunes (ladrillo, faroles, jardineras) |
| `entorno/terreno.ts` | calles, andenes, prado |
| `sotanos/parkingScene.ts` | S1–S3 (modelo en `src/parking.ts`) |
| `circulacion/liftScene.ts` | cabinas, puertas y botoneras de los ascensores (modelo en `src/vertical.ts`) |

## Torre: pisos 2–7 y cubierta (`torre/`)

Modelo sin three.js en `src/torre.ts` (datos del DWG en `src/data/torre.geometry.json`, generado con
`scripts/extract-torre.py`); `torre/index.ts` construye cada piso con el prefijo de grupo `P2@…`
… `P7@…` y la cubierta `CUB@…` (una malla por material y piso). `main.ts` (`syncTower`) oculta los
pisos de encima en las vistas «Piso n» y toda la torre en las plantas. Ver `docs/torre.md`.
