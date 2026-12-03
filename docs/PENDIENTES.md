# Pendientes

## Resuelto en `fase1-completa`

- **Overlay 06 y muros.** La geometría combina `A-MUROS`, `MUROS`, `PS-ARQ-MUROS`, los paños de `PS-ARQ-PUERTAS` y lo que solo está en la lámina AR_02 (40 columnas, muros de escalera, paños rayados). 72 muros, 31 vitrinas, 40 columnas. El overlay se registra con escala de rótulos y los dos cuadrados de 0,70 m (ductos de basura), residual 0,0 cm. Aristas de local sin muro: 0 de 83 (antes 39). Rayos que escapan de los locales: 0 de 432 (antes 269). Ver `npm run verify`.
- **Fachada al parque.** Vestida según el fotomontaje. Sin pisos 2–7.
- **3D en espejo.** El visor dibujaba y del plano como +z, lo que reflejaba el edificio respecto a la lámina. Ahora la planta y el 3D coinciden con AR_02.
- **Recorrido y accesibilidad.** Esc sale del recorrido, `aria-pressed` en los botones de modo y vista, etiqueta en el canvas, un solo `keydown`, joystick y diseño para celular.
- **three.js** en su propio chunk; `DoubleSide` solo en vidrio, tela y textos.

## Abierto

- El SketchUp más reciente que mostró PLANEX no se ha entregado; el modelo sigue los planos del 26-06-26.
- Pilastras solo en las esquinas, como en el alzado; si el fotomontaje es la referencia final, faltaría confirmar si van en cada eje.
- Muros de la plazoleta sin vestir (estuco liso); el plano no da materiales interiores.
- El material fuente (PDF, DWG, JSON, fotos) sigue en el repositorio público y en su historial (commit `e7e6f7a`). Sacarlo requiere reescribir la historia: decisión del propietario.
