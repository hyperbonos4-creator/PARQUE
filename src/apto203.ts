/**
 * Apto 203 (y la misma columna x03 de los Pisos 3–7). Luisa 11-dic-2026: «inicia a medir el 203 que
 * esté bien contra planos».
 *
 * Fuente: DWG `ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg`, planta N2 (A-MUROS, PS-ARQ-PUERTAS *U808–*U813,
 * ventanas *U177 / *U186 / *U189 / *U193 / *U410, textos de espacios). Medidas = caras interiores de
 * muro. Muros: medianera con el 204 x 10,636–10,786; medianera con el 202 x 16,096–16,246; corredor
 * y 31,929–32,079; fachada del balcón y 44,239–44,389. La planta es la del 202 trasladada 5,46 m al
 * occidente (mismos espacios), salvo el balcón (baranda en U x 11,981–16,246: 4,17 × 0,75).
 *
 * Pisos 5–7: misma planta salvo el baño social, que el DWG dibuja espejado (vano de la puerta arriba,
 * y 35,499–36,299, y la ventana alta abajo, y 36,30–36,80). Los espacios y medidas no cambian.
 *
 * Solo datos (sin imports de valor) para que torre.ts y doorOpenings.ts lo usen sin ciclos.
 */
import type { X01Door, X01Room } from "./apto201.ts";

/** Espacios del Apto x03 (el HUD, los rótulos y la cerámica de piso salen de aquí). */
export const X03_ROOMS: X01Room[] = [
  { key: "hall", name: "Hall de acceso", dwg: "(circulación)", ring: [[12.922, 32.079], [13.921, 32.079], [13.921, 35.499], [12.922, 35.499]], w: 1.0, l: 3.42, area: 3.42, sign: { x: 12.922, y: 32.6, nx: 1, ny: 0 }, label: [13.42, 33.6] },
  { key: "hab1", name: "Habitación 1", dwg: "hab 1", ring: [[10.786, 32.079], [12.802, 32.079], [12.802, 35.379], [10.786, 35.379]], w: 2.02, l: 3.3, area: 6.65, sign: { x: 11.74, y: 32.079, nx: 0, ny: 1 }, label: [11.79, 33.3] },
  { key: "hab2", name: "Habitación 2", dwg: "hab 2", ring: [[14.041, 32.079], [16.096, 32.079], [16.096, 35.379], [14.041, 35.379]], w: 2.06, l: 3.3, area: 6.78, sign: { x: 15.09, y: 32.079, nx: 0, ny: 1 }, label: [15.07, 33.3] },
  { key: "estudio", name: "Estudio", dwg: "estudio", ring: [[12.306, 35.499], [13.921, 35.499], [13.921, 37.699], [12.306, 37.699]], w: 1.62, l: 2.2, area: 3.55, sign: { x: 12.306, y: 36.6, nx: 1, ny: 0 }, label: [13.11, 36.25] },
  { key: "banoS", name: "Baño social", dwg: "baño", ring: [[14.041, 35.499], [16.096, 35.499], [16.096, 36.799], [14.041, 36.799]], w: 2.06, l: 1.3, area: 2.67, sign: { x: 15.44, y: 36.799, nx: 0, ny: -1 }, label: [15.14, 36.6] },
  { key: "banoP", name: "Baño principal", dwg: "baño", ring: [[10.786, 35.499], [12.186, 35.499], [12.186, 37.699], [10.786, 37.699]], w: 1.4, l: 2.2, area: 3.08, sign: { x: 11.49, y: 35.499, nx: 0, ny: 1 }, label: [11.49, 36.55] },
  { key: "pasillo", name: "Pasillo", dwg: "(circulación)", ring: [[12.922, 37.699], [13.921, 37.699], [13.921, 38.619], [12.922, 38.619]], w: 1.0, l: 0.92, area: 0.92, sign: { x: 13.42, y: 38.619, nx: 0, ny: -1 }, label: [13.42, 38.2] },
  { key: "hab3", name: "Habitación 3 · principal", dwg: "hab 3 ppl", ring: [[10.786, 37.819], [12.802, 37.819], [12.802, 38.739], [13.921, 38.739], [13.921, 41.339], [10.786, 41.339]], w: 3.14, l: 3.52, area: 10.01, sign: { x: 10.786, y: 39.6, nx: 1, ny: 0 }, label: [11.34, 38.55] },
  { key: "cocina", name: "Cocina", dwg: "cocina", ring: [[14.041, 36.919], [16.096, 36.919], [16.096, 41.459], [14.041, 41.459]], w: 2.06, l: 4.54, area: 9.33, sign: { x: 16.096, y: 38.0, nx: -1, ny: 0 }, label: [14.99, 38.05] },
  { key: "sala", name: "Sala · comedor", dwg: "sala", ring: [[12.101, 41.459], [16.096, 41.459], [16.096, 44.239], [12.101, 44.239]], w: 4.0, l: 2.78, area: 11.11, sign: { x: 12.101, y: 43.2, nx: 1, ny: 0 }, label: [14.1, 42.6] },
  { key: "ropas", name: "Zona de ropas", dwg: "ropas", ring: [[10.786, 41.459], [11.981, 41.459], [11.981, 43.254], [10.786, 43.254]], w: 1.2, l: 1.8, area: 2.15, sign: { x: 11.39, y: 41.459, nx: 0, ny: 1 }, label: [11.39, 43.02] },
  { key: "balcon", name: "Balcón", dwg: "balcon", ring: [[12.031, 44.389], [16.196, 44.389], [16.196, 45.139], [12.031, 45.139]], w: 4.17, l: 0.75, area: 3.12, sign: { x: 15.8, y: 44.389, nx: 0, ny: 1 }, label: [14.11, 44.76] },
];

/**
 * Puertas interiores del x03 en sus vanos de A-MUROS (la bisagra del bloque cae en la esquina del
 * muro vecino, igual que en el x01/x02; `orient` abría vanos en los muros equivocados).
 */
export const X03_DOORS: X01Door[] = [
  // Habitación 1: muro x 12,802–12,922, vano y 34,479–35,379 (0,90), abre hacia la alcoba (−x)
  { dwgHinge: [12.895, 35.402], axis: "y", c0: 12.802, c1: 12.922, s0: 34.479, s1: 35.379, hingeAt: "s1", swing: -1, room: "Habitación 1" },
  // Habitación 2: muro x 13,921–14,041, vano y 34,479–35,379 (0,90), abre hacia la alcoba (+x)
  { dwgHinge: [13.948, 35.402], axis: "y", c0: 13.921, c1: 14.041, s0: 34.479, s1: 35.379, hingeAt: "s1", swing: 1, room: "Habitación 2" },
  // Baño social (P2–P4): muro x 13,921–14,041, vano y 35,999–36,799 (0,80), abre al baño (+x)
  { dwgHinge: [13.945, 36.819], axis: "y", c0: 13.921, c1: 14.041, s0: 35.999, s1: 36.799, hingeAt: "s1", swing: 1, room: "Baño social" },
  // Baño social (P5–P7, espejado): vano y 35,499–36,299 (0,80), abre al baño (+x)
  { dwgHinge: [13.946, 35.478], axis: "y", c0: 13.921, c1: 14.041, s0: 35.499, s1: 36.299, hingeAt: "s0", swing: 1, room: "Baño social" },
  // Habitación 3 · principal: muro x 12,802–12,922, vano y 37,819–38,619 (0,80), abre hacia la alcoba (−x)
  { dwgHinge: [12.898, 37.798], axis: "y", c0: 12.802, c1: 12.922, s0: 37.819, s1: 38.619, hingeAt: "s0", swing: -1, room: "Habitación 3 · principal" },
  // Baño principal (desde la hab 3): muro y 37,699–37,819, vano x 10,786–11,586 (0,80), abre al baño (−y)
  { dwgHinge: [10.766, 37.795], axis: "x", c0: 37.699, c1: 37.819, s0: 10.786, s1: 11.586, hingeAt: "s0", swing: -1, room: "Baño principal" },
  // Zona de ropas (desde la sala): muro x 11,981–12,101, vano y 41,459–42,259 (0,80), abre a ropas (−x)
  { dwgHinge: [12.077, 41.438], axis: "y", c0: 11.981, c1: 12.101, s0: 41.459, s1: 42.259, hingeAt: "s0", swing: -1, room: "Zona de ropas" },
];

/**
 * Entrada del x03 desde el corredor: vano libre de A-MUROS x 12,922–13,921 en el muro y 31,929–32,079;
 * bisagra del DWG (*U813) al oriente, abre hacia el hall (+y).
 */
export const ENTRY_X03 = { dwgHinge: [13.947, 31.959] as [number, number], x0: 12.922, x1: 13.921, y0: 31.929, y1: 32.079 };

/**
 * Muros a completar (todas las columnas x03), mismos defectos de A-MUROS que en el x02:
 *  - medianera con el 204 (x 10,636–10,786): hueco de 0,80 en y 36,985–37,788 que dejaba el baño
 *    principal abierto a la cocina del 204;
 *  - muro del baño social contra el vano de la cocina (P2–P4: y 36,799–36,919) o contra la hab 2
 *    (P5–P7: y 35,379–35,499): A-MUROS lo recorta donde se dibuja la hoja abierta (x 13,921–14,737).
 */
export const X03_PARTY_WALL = { x0: 10.636, x1: 10.786, yGap0: 36.985, yGap1: 37.795 };
export const X03_BATH_WALL = { x0: 13.921, xCut: 14.737, x1: 16.096 };

/** Cama de la hab 3 · principal: la del plano pisaba el clóset (y 40,84–41,34); va contra el muro de la cocina. */
export const X03_BEDS: Array<{ room: "hab3"; at: [number, number]; rect: { x0: number; y0: number; x1: number; y1: number } }> = [
  { room: "hab3", at: [12.92, 39.975], rect: { x0: 11.921, y0: 38.78, x1: 13.921, y1: 40.28 } },
];

/** Caja del apartamento x03 (para no tocar otras unidades). */
export const X03_BOX = { x0: 10.59, y0: 31.85, x1: 16.1, y1: 45.2 };
