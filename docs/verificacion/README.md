# Capturas de verificación

Chrome sin GPU (SwiftShader), calidad fija «alta» (`?calidad=alta`). Regenerar con el visor
construido y servido (`npm run build && npx vite preview --port 4178 &`):

| Archivos | Script |
| --- | --- |
| 01–05, 07–11 | `npm run shots` (vistas, recorrido, ficha, celular) |
| 14–19 (sótanos: corte, planta, portones desde la calle, rampa, interior) | `node scripts/shots-sotanos.mjs <url> <carpeta>` → `parq-S1-aereo`, `parq-S2-planta`, `parq-S1-calle`, `parq-S3-calle`, `parq-S1-rampa`, `parq-S2-interior` |
| 20–21 (escalera común en S2, cabina del ascensor) | `node scripts/shots-vertical.mjs <url> <carpeta>` → `parq-escalera-comun-S2`, `parq-ascensor-cabina-panel` |
| 06 (overlay de muros sobre la lámina), 12–13 (detalles del ingreso) | `scripts/overlay-n1.py` y capturas de detalle anteriores; necesitan la lámina del cliente, no se regeneraron el 3-dic-2026 |

01–05 y 07–21 regeneradas el 3-dic-2026 (rama `mejora/modular-rendimiento-docs`), después del trabajo de sótanos t51–t53.
