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

## Siguiente fase: pisos 2–7 y cubierta

1. Modelo sin three.js en `src/tower.ts` (cotas del SKP: pisos a 4.20, 7.50 … 20.70; losa 0.20),
   con sus chequeos en `scripts/verify.ts`.
2. Constructores en `src/scene/torre/` (`pisoTipo.ts`, `cubierta.ts`), llamados desde `index.ts`
   con un prefijo de grupo por piso (`P2@…`), igual que los sótanos.
3. La planta tipo se construye una vez y se repite por piso (mismo `BufferGeometry` trasladado o
   `InstancedMesh`), así seis pisos no cuestan seis veces la memoria.
4. Visibilidad por piso en `main.ts` (como los sótanos): desde fuera solo fachadas y losas; dentro de
   un piso, ese piso y los vecinos visibles por la escalera.
5. Revisar con `npm run perf` que las llamadas de dibujo sigan en el mismo orden.
