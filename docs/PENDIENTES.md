# Pendiente — overlay de muros y fachada al parque

Trabajo pausado a pedido del propietario. `main` queda en el visor que ya compila (geometría de Nivel 1 extraída de `A-MUROS`). No se revirtió código de esa entrega: no había cambios sin commitear del intento de corrección.

## 1. Overlay 06 — diagnóstico, sin corregir

El PNG `docs/verificacion/06-overlay-muros-n1.png` no sirve para el cliente. Las líneas rojas no caen sobre los muros del plano: son tramos cortos, desfasados y a otra escala. En los locales 114, 115, 118, 101 y 102 cruzan el interior, y varios muros del plano no tienen rojo.

Hay dos causas, no una sola.

**Registro.** El overlay se dibujó sobre una copia reducida del plano (1200×2072) con un encaje manual (origen y escala aproximados, no dos puntos de control). El plano fuente es `c2_n1.png`, 2859×5205. En el marco local del JSON, +x va hacia la derecha de la lámina y +y hacia la calle posterior (arriba de la lámina). La transformación a cerrar es

`px = ox + s·x`, `py = oy − s·y`

con al menos dos centros de columna. Residual objetivo: ≤ 10 cm en todo el muro.

**Extracción incompleta.** `scripts/extract-nivel1.py` y `src/data/nivel1.geometry.json` solo traen las 55 polilíneas de `A-MUROS` en la ventana de Nivel 1 (X ≈ 30250–30304, Y ≈ 50008–50053; origen local 30260.778, 50008.594). Esos sólidos no caen dentro de los polígonos de área, así que no son “muros inventados en medio del local” en espacio modelo. Pero no son todos los muros que se ven en la lámina: 37 aristas de los polígonos de área quedan a más de 25 cm de cualquier segmento `A-MUROS` (hasta varios metros en 101, 102, 114, 115 y 118).

Los paños que faltan están sobre todo en `PS-ARQ-PUERTAS` (rectángulos de 0,15 m, por ejemplo la corona de 114/112/110/109 en Y ≈ 50051.83–50051.98), más `PS-ARQ-MUROS` y `MUROS`. `PS-ARQ-COLUMNAS` viene vacío. Solo hay dos columnas cuadradas de 0,70 m en `A-MUROS`:

| Centro local (m) | Centro modelo (m) |
| --- | --- |
| (24.36, 24.71) | (30285.14, 50033.30) |
| (23.51, 24.71) | (30284.29, 50033.30) |

Esos dos centros son los puntos de control para el residual en cm. El visor 3D lee el mismo `nivel1.geometry.json`, así que un overlay corregido tiene que regenerar ese archivo (A-MUROS + los paños de muro de las otras capas) y no dibujar una geometría distinta solo en el PNG.

## 2. Fachada al parque — diagnóstico, sin corregir

`01-fachada-parque.png` se lee como una caja de estuco con una franja. La referencia es el fotomontaje del parque: arcos y pilastras en ladrillo / terracota, locales vidriados con parteluces y faja de aviso, columnas donde el plano las tiene, calle del parque en adoquín, andén y sardinel, árboles, materiales PBR, sombras suaves, ACES y cielo / environment. El renderer ya usa `ACESFilmicToneMapping`, `PCFSoftShadowMap` y un environment PMREM simple (`src/main.ts`). Lo que falta es geometría y materiales en `src/scene.ts` (vestimenta de la fachada y la calle), no el tone mapping.

Mantener el frame rate. No incluir pisos 2–7 ni el interior de los parqueaderos.
