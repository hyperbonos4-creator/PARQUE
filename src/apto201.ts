/**
 * Apto 201 (y la misma columna x01 de los Pisos 3–7: la planta del DWG es idéntica, coordenadas
 * al milímetro). Luisa 11-dic-2026: «corrobora las medidas y la distribución … cada espacio
 * totalmente alineado a los planos».
 *
 * Fuente: DWG `ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg`, planta N2 (A-MUROS, PS-ARQ-PUERTAS, bloques de
 * ventana *U176 / *U185 / *U186 / *U412, textos de espacios). Medidas = caras interiores de muro;
 * el muro oriental es la medianera inclinada (cara interior x 25,565 → 25,911 entre y 26,586 y 39,314).
 *
 * Solo datos (sin imports de valor) para que torre.ts y doorOpenings.ts lo usen sin ciclos.
 */
type Pt = [number, number];

export interface X01Room {
  key: string;
  /** Nombre que muestra el HUD y la placa del espacio. */
  name: string;
  /** Nombre en el DWG (texto de la planta). */
  dwg: string;
  ring: Pt[];
  /** Frente × fondo de cara a cara de muro (m) y área neta (m²). */
  w: number;
  l: number;
  area: number;
  /** Placa de pared: punto sobre la cara del muro y la normal hacia el espacio. */
  sign: { x: number; y: number; nx: number; ny: number };
  /** Rótulo de piso (vista en planta): centro. */
  label: Pt;
}

/** Espacios del Apto x01 (el HUD y los acabados de piso salen de aquí). */
export const X01_ROOMS: X01Room[] = [
  { key: "estudio", name: "Estudio", dwg: "estudio", ring: [[21.71, 27.629], [23.335, 27.629], [23.335, 29.819], [21.71, 29.819]], w: 1.63, l: 2.19, area: 3.56, sign: { x: 21.71, y: 28.75, nx: 1, ny: 0 }, label: [22.52, 28.72] },
  { key: "hab1", name: "Habitación 1", dwg: "hab 1", ring: [[23.455, 27.629], [25.593, 27.629], [25.681, 30.839], [23.455, 30.839]], w: 2.18, l: 3.21, area: 7.0, sign: { x: 24.55, y: 27.629, nx: 0, ny: 1 }, label: [24.5, 29.2] },
  { key: "hall", name: "Hall de acceso", dwg: "(circulación)", ring: [[21.71, 29.939], [23.335, 29.939], [23.335, 33.699], [21.71, 33.699]], w: 1.63, l: 3.76, area: 6.11, sign: { x: 21.71, y: 32.85, nx: 1, ny: 0 }, label: [22.52, 32.75] },
  { key: "pasillo", name: "Pasillo", dwg: "(circulación)", ring: [[21.71, 33.699], [22.811, 33.699], [22.811, 39.739], [21.71, 39.739]], w: 1.1, l: 6.04, area: 6.65, sign: { x: 21.71, y: 35.0, nx: 1, ny: 0 }, label: [22.26, 35.6] },
  { key: "banoS", name: "Baño social", dwg: "baño", ring: [[23.455, 30.959], [25.684, 30.959], [25.719, 32.259], [23.455, 32.259]], w: 2.25, l: 1.3, area: 2.92, sign: { x: 24.15, y: 32.259, nx: 0, ny: -1 }, label: [24.85, 31.62] },
  { key: "banoP", name: "Baño principal", dwg: "baño", ring: [[23.455, 32.38], [25.723, 32.38], [25.755, 33.579], [23.455, 33.579]], w: 2.28, l: 1.2, area: 2.74, sign: { x: 24.45, y: 32.38, nx: 0, ny: 1 }, label: [24.9, 32.98] },
  { key: "hab2", name: "Habitación 2 · principal", dwg: "hab 2 ppl", ring: [[22.931, 33.699], [25.758, 33.699], [25.843, 36.799], [22.931, 36.799]], w: 2.87, l: 3.1, area: 8.9, sign: { x: 22.931, y: 33.95, nx: 1, ny: 0 }, label: [24.0, 35.25] },
  { key: "hab3", name: "Habitación 3", dwg: "hab 3", ring: [[22.931, 36.919], [25.846, 36.919], [25.917, 39.619], [22.931, 39.619]], w: 2.95, l: 2.7, area: 7.97, sign: { x: 22.931, y: 39.45, nx: 1, ny: 0 }, label: [24.0, 38.2] },
  { key: "cocina", name: "Cocina", dwg: "cocina", ring: [[21.71, 39.739], [25.919, 39.739], [25.947, 41.239], [24.833, 41.239], [24.833, 41.539], [21.71, 41.539]], w: 4.22, l: 1.8, area: 7.27, sign: { x: 21.71, y: 40.3, nx: 1, ny: 0 }, label: [24.3, 40.72] },
  { key: "sala", name: "Sala · comedor", dwg: "sala", ring: [[21.71, 41.539], [24.833, 41.539], [24.833, 44.239], [21.71, 44.239]], w: 3.12, l: 2.7, area: 8.43, sign: { x: 24.833, y: 42.9, nx: -1, ny: 0 }, label: [23.27, 42.55] },
  { key: "ropas", name: "Zona de ropas", dwg: "ropas", ring: [[24.953, 41.359], [25.949, 41.359], [25.999, 43.258], [24.953, 43.258]], w: 1.02, l: 1.9, area: 1.94, sign: { x: 24.953, y: 42.75, nx: 1, ny: 0 }, label: [25.47, 42.55] },
  { key: "balcon", name: "Balcón", dwg: "balcon", ring: [[21.989, 44.389], [24.903, 44.389], [24.903, 45.139], [21.989, 45.139]], w: 2.91, l: 0.75, area: 2.19, sign: { x: 24.75, y: 44.389, nx: 0, ny: 1 }, label: [23.45, 44.76] },
];

/** Puertas interiores del x01 tal como las dibuja PS-ARQ-PUERTAS: el vano libre que deja A-MUROS. */
export interface X01Door {
  /** Bisagra del bloque en el DWG (para reconocerla, ±6 cm). */
  dwgHinge: Pt;
  /** Eje del muro anfitrión: "x" muro a lo largo de x (vano en x), "y" muro a lo largo de y. */
  axis: "x" | "y";
  /** Coordenada del eje del muro (centro del espesor) y caras. */
  c0: number;
  c1: number;
  /** Vano libre a lo largo del muro. */
  s0: number;
  s1: number;
  /** Extremo de la bisagra: "s0" o "s1". */
  hingeAt: "s0" | "s1";
  /** Lado hacia el que abre la hoja (+1: coordenada creciente perpendicular al muro). */
  swing: 1 | -1;
  /** Espacio al que da la puerta (rótulo de E). */
  room: string;
}
export const X01_DOORS: X01Door[] = [
  // Habitación 1: muro x 23,335–23,455, vano y 29,939–30,839 (0,90), abre hacia +x
  { dwgHinge: [23.362, 30.862], axis: "y", c0: 23.335, c1: 23.455, s0: 29.939, s1: 30.839, hingeAt: "s1", swing: 1, room: "Habitación 1" },
  // Baño social: muro x 23,335–23,455, vano y 31,459–32,259 (0,80), abre hacia el baño (+x)
  { dwgHinge: [23.359, 32.279], axis: "y", c0: 23.335, c1: 23.455, s0: 31.459, s1: 32.259, hingeAt: "s1", swing: 1, room: "Baño social" },
  // Estudio: muro y 29,819–29,939, vano x 22,435–23,335 (0,90), abre hacia el estudio (−y)
  { dwgHinge: [23.358, 29.912], axis: "x", c0: 29.819, c1: 29.939, s0: 22.435, s1: 23.335, hingeAt: "s1", swing: -1, room: "Estudio" },
  // Baño principal (desde la habitación principal): muro y 33,579–33,699, vano x 23,455–24,255 (0,80), abre al baño (−y)
  { dwgHinge: [23.435, 33.675], axis: "x", c0: 33.579, c1: 33.699, s0: 23.455, s1: 24.255, hingeAt: "s0", swing: -1, room: "Baño principal" },
  // Habitación 2 · principal: muro x 22,811–22,931, vano y 35,899–36,799 (0,90), abre hacia +x
  { dwgHinge: [22.838, 36.822], axis: "y", c0: 22.811, c1: 22.931, s0: 35.899, s1: 36.799, hingeAt: "s1", swing: 1, room: "Habitación 2 · principal" },
  // Habitación 3: muro x 22,811–22,931, vano y 36,919–37,819 (0,90), abre hacia +x
  { dwgHinge: [22.838, 36.896], axis: "y", c0: 22.811, c1: 22.931, s0: 36.919, s1: 37.819, hingeAt: "s0", swing: 1, room: "Habitación 3" },
  // Zona de ropas (desde la cocina): muro y 41,239–41,359, vano x 24,953–25,753 (0,80), abre hacia +y
  { dwgHinge: [24.932, 41.263], axis: "x", c0: 41.239, c1: 41.359, s0: 24.953, s1: 25.753, hingeAt: "s0", swing: 1, room: "Zona de ropas" },
];

export const nearPt = (a: readonly number[], b: readonly number[], tol = 0.06) => Math.abs(a[0] - b[0]) < tol && Math.abs(a[1] - b[1]) < tol;

/**
 * Muro A-MUROS x 23,335–23,455 / y 30,959–31,459 del baño social: el DWG dibuja ahí la misma
 * ventana alta *U186 (0,50 m) que en el baño principal, pero el polígono de muro la tapaba de piso a
 * techo y quedaba como un tramo suelto junto al vano. Se reemplaza por la ventana (antepecho 1,50).
 */
export const X01_BATH_WINDOW_WALL = { x0: 23.335, y0: 30.959, x1: 23.455, y1: 31.459 };

/** Caja del apartamento x01 (para no tocar otras unidades). */
export const X01_BOX = { x0: 21.5, y0: 27.4, x1: 26.2, y1: 45.2 };
