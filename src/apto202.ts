/**
 * Apto 202 (y la misma columna x02 de los Pisos 3–7). Luisa 11-dic-2026: «comparar las medidas tal
 * cual hicimos con el 201 con los planos».
 *
 * Fuente: DWG `ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg`, planta N2 (A-MUROS, PS-ARQ-PUERTAS *U808–*U812,
 * ventanas *U177 / *U186 / *U189 / *U193 / *U411, textos de espacios). Medidas = caras interiores de
 * muro. Muros: medianera con el 203 x 16,096–16,246; medianera con el 201 x 21,559–21,709; corredor
 * y 31,929–32,079; fachada del balcón y 44,239–44,389.
 *
 * Pisos 5–7: misma planta salvo el baño social, que el DWG dibuja espejado (vano de la puerta arriba,
 * y 35,499–36,299, y la ventana alta abajo, y 36,30–36,80). Los espacios y medidas no cambian.
 *
 * Solo datos (sin imports de valor) para que torre.ts y doorOpenings.ts lo usen sin ciclos.
 */
import type { X01Door, X01Room } from "./apto201.ts";

/** Espacios del Apto x02 (el HUD, los rótulos y la cerámica de piso salen de aquí). */
export const X02_ROOMS: X01Room[] = [
  { key: "hall", name: "Hall de acceso", dwg: "(circulación)", ring: [[18.382, 32.079], [19.384, 32.079], [19.384, 35.499], [18.382, 35.499]], w: 1.0, l: 3.42, area: 3.43, sign: { x: 18.382, y: 32.6, nx: 1, ny: 0 }, label: [18.88, 33.6] },
  { key: "hab1", name: "Habitación 1", dwg: "hab 1", ring: [[16.246, 32.079], [18.262, 32.079], [18.262, 35.379], [16.246, 35.379]], w: 2.02, l: 3.3, area: 6.65, sign: { x: 17.2, y: 32.079, nx: 0, ny: 1 }, label: [17.25, 33.3] },
  { key: "hab2", name: "Habitación 2", dwg: "hab 2", ring: [[19.504, 32.079], [21.559, 32.079], [21.559, 35.379], [19.504, 35.379]], w: 2.06, l: 3.3, area: 6.78, sign: { x: 20.55, y: 32.079, nx: 0, ny: 1 }, label: [20.53, 33.3] },
  { key: "estudio", name: "Estudio", dwg: "estudio", ring: [[17.766, 35.499], [19.384, 35.499], [19.384, 37.699], [17.766, 37.699]], w: 1.62, l: 2.2, area: 3.56, sign: { x: 17.766, y: 36.6, nx: 1, ny: 0 }, label: [18.58, 36.25] },
  { key: "banoS", name: "Baño social", dwg: "baño", ring: [[19.504, 35.499], [21.559, 35.499], [21.559, 36.799], [19.504, 36.799]], w: 2.06, l: 1.3, area: 2.67, sign: { x: 20.9, y: 36.799, nx: 0, ny: -1 }, label: [20.6, 36.6] },
  { key: "banoP", name: "Baño principal", dwg: "baño", ring: [[16.246, 35.499], [17.646, 35.499], [17.646, 37.699], [16.246, 37.699]], w: 1.4, l: 2.2, area: 3.08, sign: { x: 16.95, y: 35.499, nx: 0, ny: 1 }, label: [16.95, 36.55] },
  { key: "pasillo", name: "Pasillo", dwg: "(circulación)", ring: [[18.382, 37.699], [19.384, 37.699], [19.384, 38.619], [18.382, 38.619]], w: 1.0, l: 0.92, area: 0.92, sign: { x: 18.9, y: 38.619, nx: 0, ny: -1 }, label: [18.88, 38.2] },
  { key: "hab3", name: "Habitación 3 · principal", dwg: "hab 3 ppl", ring: [[16.246, 37.819], [18.262, 37.819], [18.262, 38.739], [19.384, 38.739], [19.384, 41.339], [16.246, 41.339]], w: 3.14, l: 3.52, area: 10.01, sign: { x: 16.246, y: 39.6, nx: 1, ny: 0 }, label: [16.8, 38.55] },
  { key: "cocina", name: "Cocina", dwg: "cocina", ring: [[19.504, 36.919], [21.559, 36.919], [21.559, 41.459], [19.504, 41.459]], w: 2.06, l: 4.54, area: 9.33, sign: { x: 21.559, y: 38.0, nx: -1, ny: 0 }, label: [20.45, 38.05] },
  { key: "sala", name: "Sala · comedor", dwg: "sala", ring: [[17.571, 41.459], [21.559, 41.459], [21.559, 44.239], [17.571, 44.239]], w: 3.99, l: 2.78, area: 11.09, sign: { x: 17.571, y: 43.2, nx: 1, ny: 0 }, label: [19.55, 42.6] },
  { key: "ropas", name: "Zona de ropas", dwg: "ropas", ring: [[16.246, 41.459], [17.451, 41.459], [17.451, 43.254], [16.246, 43.254]], w: 1.21, l: 1.8, area: 2.16, sign: { x: 16.85, y: 41.459, nx: 0, ny: 1 }, label: [16.85, 43.02] },
  { key: "balcon", name: "Balcón", dwg: "balcon", ring: [[17.491, 44.389], [20.884, 44.389], [20.884, 45.139], [17.491, 45.139]], w: 3.39, l: 0.75, area: 2.54, sign: { x: 20.75, y: 44.389, nx: 0, ny: 1 }, label: [19.2, 44.76] },
];

/**
 * Puertas interiores del x02 en sus vanos de A-MUROS (la bisagra del bloque cae en la esquina del
 * muro vecino, igual que en el x01; el extractor guardaba el extremo del arco como hoja cerrada).
 */
export const X02_DOORS: X01Door[] = [
  // Habitación 1: muro x 18,262–18,382, vano y 34,479–35,379 (0,90), abre hacia la alcoba (−x)
  { dwgHinge: [18.355, 35.402], axis: "y", c0: 18.262, c1: 18.382, s0: 34.479, s1: 35.379, hingeAt: "s1", swing: -1, room: "Habitación 1" },
  // Habitación 2: muro x 19,384–19,504, vano y 34,479–35,379 (0,90), abre hacia la alcoba (+x)
  { dwgHinge: [19.411, 35.402], axis: "y", c0: 19.384, c1: 19.504, s0: 34.479, s1: 35.379, hingeAt: "s1", swing: 1, room: "Habitación 2" },
  // Baño social (P2–P4): muro x 19,384–19,504, vano y 35,999–36,799 (0,80), abre al baño (+x)
  { dwgHinge: [19.408, 36.82], axis: "y", c0: 19.384, c1: 19.504, s0: 35.999, s1: 36.799, hingeAt: "s1", swing: 1, room: "Baño social" },
  // Baño social (P5–P7, espejado): vano y 35,499–36,299 (0,80), abre al baño (+x)
  { dwgHinge: [19.408, 35.478], axis: "y", c0: 19.384, c1: 19.504, s0: 35.499, s1: 36.299, hingeAt: "s0", swing: 1, room: "Baño social" },
  // Habitación 3 · principal: muro x 18,262–18,382, vano y 37,819–38,619 (0,80), abre hacia la alcoba (−x)
  { dwgHinge: [18.358, 37.798], axis: "y", c0: 18.262, c1: 18.382, s0: 37.819, s1: 38.619, hingeAt: "s0", swing: -1, room: "Habitación 3 · principal" },
  // Baño principal (desde la hab 3): muro y 37,699–37,819, vano x 16,246–17,046 (0,80), abre al baño (−y)
  { dwgHinge: [16.226, 37.795], axis: "x", c0: 37.699, c1: 37.819, s0: 16.246, s1: 17.046, hingeAt: "s0", swing: -1, room: "Baño principal" },
  // Zona de ropas (desde la sala): muro x 17,451–17,571, vano y 41,459–42,259 (0,80), abre a ropas (−x)
  { dwgHinge: [17.547, 41.438], axis: "y", c0: 17.451, c1: 17.571, s0: 41.459, s1: 42.259, hingeAt: "s0", swing: -1, room: "Zona de ropas" },
];

/**
 * Entrada del x02 desde el corredor: vano libre de A-MUROS x 18,382–19,384 en el muro y 31,929–32,079;
 * bisagra del DWG (*U812) al oriente, abre hacia el hall (+y).
 */
export const ENTRY_X02 = { dwgHinge: [19.41, 31.959] as [number, number], x0: 18.382, x1: 19.384, y0: 31.929, y1: 32.079 };

/**
 * Muros a completar (todas las columnas x02):
 *  - medianera con el 203 (x 16,096–16,246): A-MUROS la parte en y 36,985–37,788, un hueco de 0,80
 *    que dejaba el baño principal abierto a la cocina del 203;
 *  - muro del baño social contra el vano de la cocina (P2–P4: y 36,799–36,919) o contra la hab 2
 *    (P5–P7: y 35,379–35,499): A-MUROS lo recorta donde se dibuja la hoja abierta (x 19,384–20,200).
 */
export const X02_PARTY_WALL = { x0: 16.096, x1: 16.246, yGap0: 36.98, yGap1: 37.81 };
export const X02_BATH_WALL = { x0: 19.384, xCut: 20.2, x1: 21.559 };

/** Caja del apartamento x02 (para no tocar otras unidades). */
export const X02_BOX = { x0: 16.05, y0: 31.85, x1: 21.6, y1: 45.2 };
