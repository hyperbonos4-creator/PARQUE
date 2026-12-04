# Torre: pisos 2–7 y cubierta

Fase 4 (dic-2026). La torre se apoya en la plazuela/N1 aprobados; parqueaderos y plazuela no
cambian. Estado: **hito 1** (estructura, losas, núcleo, muros, vanos y cascarón de fachada).

## Fuentes

| Dato | Fuente |
| --- | --- |
| Muros, ventanas, puertas, áreas y nombres de los apartamentos | DWG del proyecto (capas `A-MUROS`, `MUROS`, `PS-ARQ-MUROS`, `PS-ARQ-PUERTAS`, `PS-ARQ-ÁREAS NO IMPRIME`, `X-AREAS`), convertido con libredwg `dwg2dxf` |
| Cotas de piso | `FC_COTAS` de los cortes: N+4.20, 7.50, 10.80, 14.10, 17.40, 20.70; cubierta N+24.00 |
| Alzados, materiales | Layout 1–7 (PDF), `referencias/png`, renders `referencias/entregar/*.jpeg` |

Extracción: `python3 scripts/extract-torre.py <parque.dxf>` → `src/data/torre.geometry.json`
(regenerable; el DWG no se modifica).

## Registro

- Marco local: esquina mínima de `A-MUROS` del N1, (30260.778, 50008.594) en el DWG.
- Cada planta N2–N7 está dibujada en otro sitio del DWG; se registra por los bloques de
  ascensor `A$C67B314FF` (x local 18.197, el mismo que en N1). Orígenes x: N2 30321.232,
  N3 30366.677, N4 30429.002, N5 30473.025, N6 30530.545, N7 30574.038.
- Cubierta: registrada por el lindero (30630.868); sus bloques de ascensor están 0.15 m
  corridos en y (dibujo), por eso no se usaron.

## Alturas (cortes)

- Entrepiso N1 → P2 4.20 m; pisos tipo 3.30 m. Losa 0.32 m (igual que la del N1).
- Escaleras: 16 contrahuellas por piso → 0.2625 m (N1 → P2) y 0.20625 m (pisos tipo); huella
  0.30 m del DWG. La escalera llega al P7 (cadena arriba); los dos núcleos suben.
- Ascensores A y B con paradas S3 … 7 (botones 2–7 habilitados).
- Puertas 2.10 m, ventanas: dintel 2.40, antepecho 1.00 (0 en balcones), barandas 1.00 m,
  baranda del vacío 1.05 m.

## Qué se modeló (hito 1)

Por piso P2–P7: losa (con el vacío sobre la plazuela, pozos de escalera y ascensores), canto de
ladrillo, acabado de piso en los apartamentos, todos los muros del DWG a altura de piso a cielo,
dinteles de puertas (71 por piso, vanos abiertos) y de pasos, ventanas de los bloques `MUROS`
(marco madera + vidrio), barandas negras de balcones, baranda del vacío, escaleras y núcleo de
ascensores. 10 apartamentos por piso, numerados 201–210 … 701–710 (áreas de la lámina).
Cubierta: losa, pretil 0.90 m, baranda del vacío y casetas de escaleras / sobrerrecorrido.

Integración: grupos `P2…P7, CUB` (una malla por material y piso), navegador «Piso 2…7», vistas
`Ir a… Piso n` con corte de los pisos de encima, recorrido a pie por escaleras y ascensor,
«¿dónde estoy?» con apartamento y espacio, minimapa por piso, `npm run verify` con chequeos de la
torre (cotas, 10 apartamentos/piso, áreas vs lámina, vanos de losa, vestíbulo libre, baranda del
vacío, subida N1 → P7 y bajada a pie, paradas del ascensor).

## Supuestos

1. La losa de cada piso = unión de muros y apartamentos + el patio central cerrado (corredores).
2. El P2 usa la losa N+4.20 ya construida con el N1; solo se agregan los bordes de balcón que
   sobresalen.
3. Muros exteriores sin bloque de ventana quedan ciegos (como el DWG). Huecos en el borde de losa
   sin bloque se tratan como ventana supuesta (`window?`).
4. Puertas de apartamento y de escalera en los pisos: vano abierto (sin hoja) en el hito 1.
5. El vacío de la cubierta queda abierto (en la planta de cubierta aparece relleno).

## Dudas para la arquitecta

1. Contrahuella N1 → P2: 4.20 / 16 = 0.2625 m (excede lo usual); ¿hay 20+ escalones o un
   descanso adicional?
2. Balcones al parque de N3/N4: la planta dibuja 1.00 m de fondo; el alzado muestra baranda
   francesa al ras. Se siguió la planta.
3. Fachadas laterales (oeste del bloque sur, muro inclinado este, extremo oeste) sin ventanas en
   el DWG: ¿son medianeras ciegas?
4. ¿El vacío central se cubre en la cubierta (planta en cian) o queda abierto?
5. Las láminas N3/N4 rotulan los apartamentos 201–210 y la N7 601–610; se renumeró por piso.

## Pendiente (hitos 2–3)

Hojas y marcos de puertas, muebles de cocina/baño de los bloques, mesones (`H-251`), rótulos en el
inspector; cornisa con teja a N+14.10, bandas y pilastras de ladrillo, arcos del N3, faroles,
pretil de la terraza del N5, ajuste fino contra los renders y tiers de calidad.
