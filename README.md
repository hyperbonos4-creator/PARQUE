# Edificio Parque — Nivel 1 y calles

Visor 3D del **Edificio Parque** (Cocorná, PLANEX). Esta entrega es solo la fase 1: la planta baja, de N+0.00 a N+4.20, y las calles que la rodean. No incluye los pisos 2 a 7 ni el interior de los parqueaderos.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abre [http://127.0.0.1:4178](http://127.0.0.1:4178).

```bash
npm run build    # typecheck + build de producción
npm run verify   # comprueba las 18 áreas de los locales
```

En el visor: **Órbita** para girar el modelo, **Recorrido** para caminar (clic en la vista, WASD, Shift, Esc). Las vistas guardadas están abajo a la izquierda. **Niveles** dibuja las cotas N+0.00, N−3.00, N−6.00, N−9.00 y N+4.20.

## Qué está modelado

- Los 18 locales 101–118, con el área escrita en la planta (la superficie interior de cada local coincide con esa cifra).
- Plazoleta con fuente, núcleo de escalera y dos ascensores, baños, cuarto técnico y la escalera del costado este.
- Fachada al parque en N+0.00: arcos de ladrillo, pañete claro, vitrinas, puerta central, andén y plaza. Sin puertas de garaje.
- Fachada posterior: cinco arcos en N+0.00, escalera peatonal en el extremo alto, y el muro de contención de los tres sótanos con las puertas enrollables.
- Calles de los extremos cerca de N+0.00. La del extremo bajo queda 0,86 m por debajo.

## Escala

La altura de piso a piso, 4,20 m, y los umbrales S1 / S2 / S3 salen de las fachadas (N+0.00, N+4.20, N−3.00, N−6.00, N−9.00). En planta, cada local es un rectángulo cuya área es exactamente la del rótulo (`npm run verify`). El contorno interior resultante mide unos 28,0 m de frente por 33,2 m de fondo. Con esos frentes, la calle posterior cae 9 m en unos 28 m: pendiente cercana al 32 %. Es la consecuencia de cruzar el desnivel dibujado con el largo que dan las áreas; no se alargó el edificio para suavizarla.

## Calles y perfil

El origen del modelo es N+0.00 arquitectónico.

- **Parque** (fachada sur del modelo): andén y plaza en N+0.00. Los tres sótanos quedan enterrados; no hay puertas de vehículos.
- **Posterior**: el perfil baja en línea recta de N+0.00 en el extremo este (alto) a N−9.00 en el extremo oeste (bajo). S1 queda donde el perfil vale N−3.00 y S2 donde vale N−6.00. S3 está junto a la esquina baja; el perfil en ese eje está un poco por encima de N−9, y un pequeño abocinamiento deja el umbral en N−9.00, como dice el corte. La hoja de S3 sube hasta N−3.50: el vano es más alto que las otras dos puertas, igual que en la fachada posterior.
- S1 tiene la rampa de bajada apenas adentro de la puerta. No se modeló el parqueadero.
- La escalera peatonal está en el acceso posterior, entre el local 110 y el 109, y sube del andén inclinado a la arcada en N+0.00.
- **Extremo oeste** (bajo): calle en N−0.86, con una rampa corta hacia la plaza. **Extremo este**: calle en N+0.00, continua con el parque y con la cabecera de la pendiente.

## N+0.00 y el datum del levantamiento

En el DWG hay puntos V-NODE con Z entre 992 y 1016, y perfiles de vía. Las plantas y las fachadas no amarran N+0.00 a ese datum. El JSON de exportación no estaba disponible en este entorno, así que no se forzó un ajuste numérico. **N+0.00 del visor es solo el cero arquitectónico.** No es una cota del levantamiento.

## Fuentes y lo que quedó ambiguo

Los archivos de `uploads/` (JSON del DWG, PDFs y fotos) no estaban montados en el entorno de trabajo. La geometría se armó a partir de las plantas, las áreas escritas y las cotas de las fachadas. Los renders de Lumion se usaron solo como lenguaje de materiales de la planta baja y las calles.

Quedó sin un número único en los planos, y así se resolvió aquí:

- El desfase de 0,86 m entre las dos calles de los extremos se asignó a la calle del extremo bajo de la pendiente.
- La cabeza del vano de S3 se tomó en N−3.50.
- Los cinco arcos de la fachada posterior no calzan uno a uno con los muros de los locales. El arco abierto es el acceso peatonal; los otros cuatro reparten el resto del frente, así que los vanos no son exactamente iguales.
- La red de alcantarillado de 10" y L = 41,23 m anotada en sótano 2 no se usó como longitud de fachada: con las áreas de los locales el frente sale cerca de 28 m, no de 41 m.

PLANEX mostró el 2 de diciembre de 2026 un modelo de SketchUp que describió como más reciente que estos planos (más lote, una línea nueva de apartamentos y otra entrada de parqueadero). Ese modelo no está en los planos entregados y no entra en esta fase.

## Capturas

- `docs/verificacion/01-fachada-parque.png`
- `docs/verificacion/02-calle-posterior.png`
- `docs/verificacion/03-plazoleta.png`
- `docs/verificacion/04-planta-nivel1.png`
- `docs/verificacion/05-corte-calles.png`
