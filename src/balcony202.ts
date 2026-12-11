/**
 * Apto 202 · showroom (Luisa 11-dic-2026: «ve con el nivel de detalle como en el 201 … déjalo listo y
 * abriendo y cerrando el balcón»). Solo datos.
 *
 * Puerta corrediza del balcón en el vano *U177 (x 17,937–20,537, muro y 44,239–44,389): hoja fija al
 * occidente (riel exterior, detrás del sofá), hoja móvil al oriente (riel interior). Cerrada, la hoja
 * móvil es barrera; abierta, corre 1,20 m hacia el occidente detrás de la fija y deja libre
 * x 19,34–20,54 (1,20 m).
 */
import type { DoorDef } from "./doors.ts";

export const BALCONY_202_ID = "P2-balcon-202";
export const BALCONY_202_LEAF = "P2-balcon-202-slide";
export const BALCONY_202 = {
  x0: 17.937,
  x1: 20.537,
  yIn: 44.282, // eje de la hoja corrediza (riel interior)
  yOut: 44.346, // eje de la hoja fija (riel exterior)
  split: 19.237, // la hoja fija va de x0 a split+0.04, la móvil de split-0.03 a x1
  slide: -1.2,
};
const B = BALCONY_202;
/** Hoja fija: barrera permanente. */
export const BALCONY_202_FIXED = { x0: B.x0, y0: B.yOut - 0.03, x1: B.split + 0.04, y1: B.yOut + 0.03 };
export const BALCONY_202_DOOR: DoorDef = {
  id: BALCONY_202_ID,
  kind: "aptInner",
  label: "Apto 202 · Balcón",
  leaves: [
    {
      id: BALCONY_202_LEAF,
      pivot: [B.x1, B.yIn],
      baseYaw: 0,
      sign: 1,
      len: B.x1 - (B.split - 0.03),
      rect: { x0: B.split - 0.03, y0: B.yIn - 0.03, x1: B.x1, y1: B.yIn + 0.03 },
      height: 2.3,
      swing: 0,
    },
  ],
  center: [(B.split + B.x1) / 2, B.yIn],
};

/**
 * Camas del Apto x02 (todas las columnas x02, P2–P7). El DWG dejaba la cama de la hab 3 · principal
 * encima del clóset (y 40,84–41,04) y las de hab 1 / hab 2 sin paso lateral:
 *  - Hab 1: 1,20 × 1,90, cabecero al occidente: 0,84 m libres al norte y 0,76 m frente al clóset;
 *  - Hab 2: 1,20 × 1,90, cabecero al norte, contra la medianera: 0,80 m libres al occidente;
 *  - Hab 3 · principal: 1,50 × 2,00, cabecero al oriente: 0,96 m libres de la puerta del pasillo
 *    a la del baño principal y 0,56 m frente al clóset.
 */
export const X02_BEDS: Array<{ room: "hab1" | "hab2" | "hab3"; at: [number, number]; rect: { x0: number; y0: number; x1: number; y1: number } }> = [
  { room: "hab1", at: [17.263, 33.533], rect: { x0: 16.27, y0: 32.92, x1: 18.17, y1: 34.12 } },
  { room: "hab2", at: [20.547, 33.117], rect: { x0: 20.3, y0: 32.12, x1: 21.5, y1: 34.02 } },
  { room: "hab3", at: [18.384, 39.974], rect: { x0: 17.384, y0: 38.78, x1: 19.384, y1: 40.28 } },
];

/** Muebles nuevos del showroom 202 que detienen al caminante (P2). */
export const SHOWROOM_202_BLOCKERS = [
  { x0: 18.6, y0: 42.85, x1: 19.3, y1: 43.55 }, // mesa de centro
  { x0: 21.2, y0: 42.2, x1: 21.559, y1: 43.7 }, // credenza del muro de TV
  { x0: 21.1, y0: 43.82, x1: 21.45, y1: 44.17 }, // ficus lyrata (esquina TV–corrediza)
  { x0: 17.766, y0: 35.62, x1: 18.29, y1: 37.0 }, // escritorio del estudio
  { x0: 18.382, y0: 32.66, x1: 18.56, y1: 33.06 }, // consola flotante del hall
  { x0: 16.27, y0: 32.5, x1: 16.64, y1: 32.86 }, // mesita de noche hab 1
  { x0: 19.86, y0: 32.1, x1: 20.24, y1: 32.44 }, // mesita de noche hab 2
  { x0: 18.95, y0: 40.32, x1: 19.38, y1: 40.7 }, // mesita de noche hab 3
  { x0: 16.99, y0: 36.4, x1: 17.646, y1: 36.8 }, // sanitario del baño principal
  { x0: 17.18, y0: 36.9, x1: 17.646, y1: 37.6 }, // vanidad del baño principal
  { x0: 16.95, y0: 36.28, x1: 17.646, y1: 36.32 }, // mampara fija de la ducha del baño principal
  { x0: 18.05, y0: 44.55, x1: 19.1, y1: 45.0 }, // mesa bistró + 2 sillas del balcón
  { x0: 17.53, y0: 44.6, x1: 17.92, y1: 45.0 }, // matera alta del balcón (occidente)
  { x0: 20.57, y0: 44.8, x1: 20.86, y1: 45.1 }, // matera baja del balcón (oriente)
];
