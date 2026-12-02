# Edificio Parque — Nivel 1 y calles

Visor 3D del **Edificio Parque** (Cocorná, PLANEX). Fase 1: planta baja de N+0.00 a N+4.20 y las calles. No incluye los pisos 2 a 7 ni el interior de los parqueaderos.

Los muros salen de las polilíneas `A-MUROS` de la planta Nivel 1 en el snapshot del DWG. El script `scripts/extract-nivel1.py` escribe `src/data/nivel1.geometry.json`. El JSON del DWG, los PDF y las fotos no van en el repositorio.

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

Para regenerar la geometría, con el snapshot a mano:

```bash
python3 scripts/extract-nivel1.py /ruta/TORRE_PARQUE_SNAPSHOT.json
```

**Órbita** gira el modelo. **Recorrido** camina (clic, WASD, Shift, Esc). Las vistas están abajo a la izquierda. **Niveles** marca N+0.00, N−3.00, N−6.00, N−9.00 y N+4.20.

## Qué está modelado

- 55 muros de Nivel 1 y los 18 locales 101–118, con el polígono de área de cada uno.
- Plazoleta, fuente, núcleo (escalera y dos ascensores), baños y los dos accesos peatonales.
- Fachada al parque en N+0.00. Los sótanos quedan enterrados. Sin puertas de garaje.
- Fachada posterior: cinco vanos en N+0 (cuatro arcos y la puerta recta) y el muro de contención con S1, S2 y S3.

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

## Capturas

- `docs/verificacion/01-fachada-parque.png`
- `docs/verificacion/02-calle-posterior.png`
- `docs/verificacion/03-plazoleta.png`
- `docs/verificacion/04-planta-nivel1.png`
- `docs/verificacion/05-corte-calles.png`
- `docs/verificacion/06-overlay-muros-n1.png`
