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
  const { B, PLANT } = K;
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
}
