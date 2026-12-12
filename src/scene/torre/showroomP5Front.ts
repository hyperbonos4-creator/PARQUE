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
  // Misma ducha que 201–410: mampara en el lado abierto, columna y regadera saliendo del muro opuesto.
  const shower = (x0: number, y0: number, x1: number, y1: number, screen: "y1") => {
    B("srMarble", x0, y0, x1, y1, 0.0, 0.035);
    const s: [number, number, number, number] = [x0, y1 - 0.012, x1, y1];
    B("srMarble", s[0] - 0.02, s[1] - 0.02, s[2] + 0.02, s[3] + 0.02, 0.0, 0.06);
    B("srGlass", s[0], s[1], s[2], s[3], 0.06, 2.0);
    B("srBrass", s[0], s[1], s[2], s[3], 2.0, 2.02);
    B("srBrass", s[0], s[1], s[2], s[3], 0.06, 0.075);
    const cx = (x0 + x1) / 2;
    const wv = y0;
    const n = 1;
    const at = (d: number, u: number, h0: number, h1: number, du = 0.02, dd = 0.02, m = "srBrass") => {
      const p0 = wv + n * d;
      const p1 = wv + n * (d + dd);
      B(m, cx + u - du / 2, Math.min(p0, p1), cx + u + du / 2, Math.max(p0, p1), h0, h1);
    };
    at(0, 0, 0.98, 1.16, 0.16, 0.012);
    at(0.012, 0, 1.06, 1.08, 0.025, 0.07);
    at(0.075, 0.03, 1.06, 1.08, 0.07, 0.015);
    at(0.005, 0, 1.16, 2.06, 0.022, 0.022);
    const reach = Math.max(0.18, Math.abs(y1 - y0) / 2 - 0.02);
    at(0.005, 0, 2.04, 2.065, 0.022, reach);
    CY("srBrass", cx, wv + n * reach, 0.12, 0.12, 2.025, 2.045, 28);
    CY("srSteel", cx, wv + n * reach, 0.11, 0.11, 2.02, 2.026, 28);
    at(0.005, 0.22, 0.9, 1.5, 0.018, 0.02);
    at(0.02, 0.22, 1.32, 1.5, 0.04, 0.04);
    at(0, -0.25, 1.2, 1.5, 0.3, 0.006, "srLed");
    at(0.006, -0.25, 1.2, 1.205, 0.3, 0.09, "srWalnut");
    at(0.08, 0, 0.035, 0.04, Math.min(0.6, x1 - x0 - 0.1), 0.05, "srSteel");
    void screen;
  };
  // Puerta en el muro oriente. La ducha apoya la grifería en el muro sur; vanidad y sanitario, en el oeste.
  const social = (x0: number, _x1: number) => {
    const y0 = 11.139;
    const y1 = 13.439;
    shower(x0 + 0.06, y0, x0 + 1.02, y0 + 0.86, "y1");
    BK.toilet({ x0, y0: y0 + 1.05, x1: x0 + 0.46, y1: y0 + 1.48 }, "x0");
    BK.vanity({ x0, y0: y1 - 0.68, x1: x0 + 0.48, y1: y1 - 0.14 }, "x0");
    BK.mirror(x0, y1 - 0.41, "x+", 0.4);
  };
  social(10.276, 11.592);
  social(15.862, 17.262);
  // Espejo del baño principal sobre el lavamanos N5 (el de P4, en y 9,33, caía fuera del cuarto al correrse).
  BK.mirror(15.41, 10.92, "y-", 0.46);
  BK.mirror(21.26, 10.92, "y-", 0.46);
}
