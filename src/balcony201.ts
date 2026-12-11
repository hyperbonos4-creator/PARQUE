/**
 * Apto 201 · showroom (Luisa 11-dic-2026: «la cama no me deja entrar al baño», «el balcón me
 * permite atravesar el muro … debería estar la puerta para que se abra y cierre»). Solo datos.
 *
 * Puerta corrediza del balcón en el vano *U176 (x 22,157–24,557, muro y 44,239–44,389):
 * hoja móvil al occidente (riel interior), hoja fija al oriente (riel exterior). Cerrada, la hoja
 * móvil es barrera; abierta, corre 1,13 m detrás de la fija y deja libre x 22,16–23,30.
 */
import type { DoorDef } from "./doors.ts";

export const BALCONY_201_ID = "P2-balcon";
export const BALCONY_201_LEAF = "P2-balcon-slide";
export const BALCONY_201 = {
  x0: 22.157,
  x1: 24.557,
  yIn: 44.282, // eje de la hoja corrediza (riel interior)
  yOut: 44.346, // eje de la hoja fija (riel exterior)
  split: 23.4, // la hoja móvil va de x0 a split+0.03, la fija de split-0.04 a x1
  slide: 1.13,
};
const B = BALCONY_201;
/** Hoja fija: barrera permanente. */
export const BALCONY_201_FIXED = { x0: B.split - 0.04, y0: B.yOut - 0.03, x1: B.x1, y1: B.yOut + 0.03 };
export const BALCONY_201_DOOR: DoorDef = {
  id: BALCONY_201_ID,
  kind: "aptInner",
  label: "Apto 201 · Balcón",
  leaves: [
    {
      id: BALCONY_201_LEAF,
      pivot: [B.x0, B.yIn],
      baseYaw: 0,
      sign: 1,
      len: B.split + 0.03 - B.x0,
      rect: { x0: B.x0, y0: B.yIn - 0.03, x1: B.split + 0.03, y1: B.yIn + 0.03 },
      height: 2.3,
      swing: 0,
    },
  ],
  center: [(B.x0 + B.split) / 2, B.yIn],
};

/**
 * Camas del Apto x01 re-ubicadas (todas las columnas x01, P2–P7): cabecero contra la medianera
 * oriental, 1,40 × 1,90. Hab. 2 · principal: 0,91 m libres por el costado occidental (puerta del
 * pasillo → baño) y 0,80 m libres frente al vano del baño principal (y 33,70 → 34,50).
 */
export const X01_BEDS: Array<{ room: "hab2" | "hab3"; at: [number, number]; rect: { x0: number; y0: number; x1: number; y1: number } }> = [
  { room: "hab2", at: [24.77, 35.2], rect: { x0: 23.84, y0: 34.5, x1: 25.74, y1: 35.9 } },
  { room: "hab3", at: [24.85, 38.53], rect: { x0: 23.93, y0: 38.0, x1: 25.83, y1: 39.4 } },
];

/** Muebles nuevos del showroom 201 que detienen al caminante (P2). */
export const SHOWROOM_201_BLOCKERS = [
  { x0: 22.66, y0: 42.86, x1: 23.34, y1: 43.54 }, // mesa de centro
  { x0: 24.45, y0: 42.35, x1: 24.833, y1: 43.85 }, // credenza del muro de TV
  { x0: 24.47, y0: 43.84, x1: 24.76, y1: 44.12 }, // ficus lyrata en matera (sala, esquina credenza–corrediza)
  { x0: 21.71, y0: 27.7, x1: 22.31, y1: 29.5 }, // escritorio del estudio
  { x0: 21.71, y0: 32.1, x1: 22.03, y1: 33.4 }, // consola del hall
  { x0: 25.33, y0: 34.08, x1: 25.73, y1: 34.46 }, // mesita de noche hab 2 (norte)
  { x0: 23.45, y0: 44.55, x1: 24.45, y1: 45.0 }, // mesa bistró + 2 sillas del balcón
  { x0: 24.5, y0: 44.45, x1: 24.88, y1: 45.1 }, // matera alta del balcón (oriente)
  { x0: 22.0, y0: 44.8, x1: 22.3, y1: 45.13 }, // matera baja del balcón (occidente)
];
