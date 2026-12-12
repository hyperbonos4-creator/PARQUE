/**
 * Showroom del frente del Piso 5 (508–510), planta N5.
 * La fachada retrocede a y = 3,30: terraza de 3,30 m, sin muebles que la corten.
 * Cocina, habitación principal y ropas de 508/509 están desplazadas respecto al Piso 4;
 * los muebles del DWG (camas, clósets, sofás) se quedan donde el N5 los dibuja.
 * Aquí: deck de la terraza, sanitarios de bathKit y zonas de ropas (el N5 no dibuja la del 508;
 * la del 509 es más compacta y corrida al occidente).
 */
import { LAUNDRY_P2, bathKit, dwgBathFixtures, laundryRoom } from "./bathKit.ts";
import { showroomKit } from "./showroom201.ts";
import type { Put } from "../core/geometry.ts";

const BOXES = [
  { x0: 9.6, y0: 3.45, x1: 15.9, y1: 18.0 },
  { x0: 15.85, y0: 3.45, x1: 21.7, y1: 18.0 },
  { x0: 21.55, y0: 3.45, x1: 28.0, y1: 21.5 },
];

export function buildShowroomP5Front(put0: Put) {
  const K = showroomKit(put0, "P5");
  const BK = bathKit(K);
  const { B, PLANT } = K;
  const deck = (x0: number, x1: number) => {
    for (let x = x0; x < x1 - 0.02; x += 0.14) B("srDeck", x, 0.16, Math.min(x1, x + 0.125), 3.22, 0.02, 0.045);
  };
  // Tres terrazas separadas por los muros bajos (x 15,71 y 21,56). Sin colisión: se recorren enteras.
  deck(10.05, 15.55);
  deck(16.05, 21.4);
  deck(21.85, 25.2);
  // Antepecho: 0,15 m hacia adentro del borde (y = 0). Cara interna y = 0,15.
  // Lirio con caja ±0,12 m y altura 0,28 m: la hoja llega como máximo a ~0,14 m del centro
  // (tallo ≤ 0,05 m + lámina ≤ 0,9·0,12). Centro en y = 0,50 → borde sur ≈ 0,36, a 0,21 m del antepecho.
  for (const [x, s] of [[10.55, 1], [15.25, 2], [16.35, 3], [21.15, 4], [22.15, 5], [24.75, 6]] as Array<[number, number]>) {
    const y = 0.5;
    PLANT("lirio", x, y, 0.1, 0.22, 0.28, { x0: x - 0.12, y0: y - 0.12, x1: x + 0.12, y1: y + 0.12 }, 0.02);
    void s;
  }
  dwgBathFixtures(BK, BOXES, "P5");
  // 508: el N5 no trae lavadora; se conserva el equipo del Piso 4, contra el muro oriente del cuarto.
  laundryRoom(BK, {
    washer: { x0: 10.99, y0: 14.86, x1: 11.58, y1: 15.46 },
    wSide: "x1",
    sink: { x0: 11.16, y0: 14.4, x1: 11.58, y1: 14.82 },
    sSide: "x1",
    shelf: { x0: 11.3, y0: 14.38, x1: 11.58, y1: 14.84 },
    shSide: "x1",
  });
  // 509: zona de ropas más compacta, corrida al muro de la medianera (x ≈ 15,86).
  laundryRoom(BK, {
    washer: { x0: 15.9, y0: 14.52, x1: 16.48, y1: 15.16 },
    wSide: "x0",
    sink: { x0: 15.9, y0: 14.0, x1: 16.35, y1: 14.48 },
    sSide: "y0",
    shelf: { x0: 15.9, y0: 13.7, x1: 16.3, y1: 13.98 },
    shSide: "y0",
  });
  const L510 = LAUNDRY_P2.find((q) => q.apt === "210")!;
  laundryRoom(BK, L510);
}
