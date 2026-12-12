/**
 * Showroom del frente del Piso 5 (508–510), planta N5.
 * La fachada retrocede a y = 3,30: terraza de 3,30 m, sin muebles que la corten.
 * El interiorismo de 208–210 se construye aquí desplazado a N5 (showroom208_210).
 * Este módulo añade la corrediza de la terraza, el deck y los sanitarios bathKit en el vano real.
 */
import { TERRACE_SLIDERS_P5 } from "../../balcony208_210.ts";
import { bathKit, dwgBathFixtures } from "./bathKit.ts";
import { facadeSlider } from "./balconySliderFacade.ts";
import { showroomKit } from "./showroom201.ts";
import { floorZ } from "../../torre.ts";
import type { Put } from "../core/geometry.ts";

const BOXES = [
  { x0: 9.6, y0: 3.45, x1: 15.9, y1: 18.0 },
  { x0: 15.85, y0: 3.45, x1: 21.7, y1: 18.0 },
  { x0: 21.55, y0: 3.45, x1: 28.0, y1: 21.5 },
];

export function buildShowroomP5Front(put0: Put) {
  const K = showroomKit(put0, "P5");
  const BK = bathKit(K);
  const { B, CY, PLANT } = K;
  const Z = floorZ("P5");
  for (const S of TERRACE_SLIDERS_P5) facadeSlider(put0, S, { y0: 3.3, y1: 3.45 }, "parque", "x1", Z, "P5");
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
  // Ducha con mampara, regadera y mezclador. La mampara queda en «screen».
  const shower = (x0: number, y0: number, x1: number, y1: number, screen: "x0" | "y0") => {
    B("srMarble", x0, y0, x1, y1, 0.0, 0.035);
    const south = screen === "y0";
    const g0 = south ? y0 : x0;
    const g1 = g0 + 0.012;
    if (south) {
      B("srGlass", x0, g0, x1, g1, 0.06, 2.0);
      B("srBrass", x0, g0, x1, g1, 2.0, 2.02);
      B("srBrass", x0, g0, x1, g1, 0.06, 0.075);
    } else {
      B("srGlass", g0, y0, g1, y1, 0.06, 2.0);
      B("srBrass", g0, y0, g1, y1, 2.0, 2.02);
      B("srBrass", g0, y0, g1, y1, 0.06, 0.075);
    }
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const hx = south ? cx : x1 - 0.18;
    const hy = south ? y1 - 0.16 : cy;
    CY("srBrass", hx, hy, 0.012, 0.012, 1.1, 2.04, 8);
    CY("srBrass", hx, hy, 0.11, 0.11, 2.02, 2.045, 24);
    B("srBrass", hx - 0.06, hy - 0.02, hx + 0.06, hy + 0.02, 1.0, 1.14);
  };
  // 508 y 509: el N5 no dibuja sanitarios en el baño social, y el kit de P4 se saltaba en P5. El cuarto quedaba vacío.
  // Puerta en el muro oriente (y 12,64–13,44): ducha al sur, sanitario y vanidad contra el muro occidente, fuera del giro.
  const social = (x0: number, x1: number) => {
    const y0 = 11.139;
    const y1 = 13.439;
    shower(x0 + 0.1, y0 + 0.04, x1 - 0.16, y0 + 0.9, "y0");
    BK.toilet({ x0: x0 + 0.02, y0: y0 + 1.02, x1: x0 + 0.46, y1: y0 + 1.46 }, "x0");
    BK.vanity({ x0: x0 + 0.02, y0: y1 - 0.7, x1: x0 + 0.48, y1: y1 - 0.14 }, "x0");
    BK.mirror(x0, y1 - 0.42, "x+", 0.4);
  };
  social(10.276, 11.592);
  social(15.862, 17.262);
  // Espejo del baño principal sobre el lavamanos N5 (el de P4, en y 9,33, caía fuera del cuarto al correrse).
  BK.mirror(15.41, 10.92, "y-", 0.46);
  BK.mirror(21.26, 10.92, "y-", 0.46);
}
