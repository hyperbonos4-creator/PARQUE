/**
 * Aptos 204–210 (Piso 2 y sus columnas en P3–P7). Luisa 11-dic-2026: «valida todos y cada uno de los
 * aptos del 203 hasta el 210 … que queden realmente como lo indica el plano».
 *
 * GENERADO por scripts/gen-aptos-p2.py desde src/data/torre.geometry.json (DWG «ARQ_EDIFICIO PARQUE
 * TORRE PLANEX.dwg», plantas N2–N7: A-MUROS, PS-ARQ-PUERTAS, ventanas, textos de espacios).
 *  - Puertas: el vano libre que deja A-MUROS junto a cada bloque de puerta (bisagra ±6 cm), de jamba a
 *    jamba; la hoja abre hacia el lado del arco del plano. Incluye las variantes de P5–P7.
 *  - Espacios: polígono de cara a cara de muro del N2 (los vanos cierran cada espacio; espacios abiertos
 *    entre sí, p. ej. cocina–sala, se reparten por recorrido desde el texto del plano).
 *  - 204 = planta del 203 trasladada 5,456 m al occidente: mismos huecos de A-MUROS (medianera con el 205
 *    junto al baño principal y muro del baño social recortado) y misma cama de la hab 3.
 *
 *  - Cerrados a mano (scripts/close-p2-polygons.py): baño social de 208 y 209, estudio + pasillo del
 *    210, cocina abierta y baño principal (sin rótulo en el DWG) de la hab 2 · principal del 205.
 *
 * Solo datos (sin imports de valor) para que torre.ts y doorOpenings.ts lo usen sin ciclos.
 */
import type { X01Door, X01Room } from "./apto201.ts";
import { X03_ROOMS } from "./apto203.ts";

export interface AptP2 { id: string; box: { x0: number; y0: number; x1: number; y1: number }; netArea: number; rooms: X01Room[] }

export const APTS_P2: AptP2[] = [
  { id: "205", box: {x0: -0.052, y0: 30.649, x1: 6.351, y1: 45.269}, netArea: 58.71, rooms: [
      { key: "balcon", name: "Balcón", dwg: "balcon", ring: [[2.258, 45.139], [5.278, 45.139], [5.278, 44.399], [2.258, 44.399]], w: 3.02, l: 0.74, area: 2.23, sign: { x: 3.768, y: 45.139, nx: 0, ny: -1 }, label: [3.768, 44.769] },
      { key: "habitacion_2_principal", name: "Habitación 2 · principal", dwg: "hab 2 ppl", ring: [[0.398, 33.619], [1.178, 33.619], [1.178, 33.739], [0.418, 33.739], [0.458, 34.499], [0.478, 34.499], [0.478, 34.759], [0.498, 34.759], [0.498, 35.019], [0.518, 35.019], [0.518, 35.279], [0.538, 35.279], [0.538, 35.539], [0.558, 35.539], [0.558, 35.799], [0.578, 35.799], [0.578, 36.059], [0.598, 36.059], [0.598, 36.319], [0.618, 36.319], [0.618, 36.579], [0.638, 36.599], [4.058, 36.599], [4.058, 33.699], [1.218, 33.699], [1.218, 33.617], [0.398, 33.617], [0.378, 33.199]], w: 3.68, l: 3.40, area: 10.24, sign: { x: 2.248, y: 33.699, nx: 0, ny: 1 }, label: [2.248, 35.100] },
      { key: "habitacion_3", name: "Habitación 3", dwg: "hab 3", ring: [[0.638, 36.839], [0.658, 36.839], [0.658, 37.099], [0.678, 37.099], [0.678, 37.359], [0.698, 37.359], [0.698, 37.619], [0.718, 37.619], [0.718, 37.879], [0.738, 37.879], [0.738, 38.139], [0.758, 38.139], [0.758, 38.399], [0.778, 38.399], [0.778, 38.659], [0.798, 38.659], [0.818, 39.019], [2.318, 39.019], [2.318, 39.619], [4.058, 39.619], [4.058, 36.719], [0.638, 36.719]], w: 3.42, l: 2.90, area: 8.70, sign: { x: 2.408, y: 39.619, nx: 0, ny: -1 }, label: [2.408, 38.269] },
      { key: "zona_de_ropas", name: "Zona de ropas", dwg: "ropas", ring: [[1.018, 41.759], [1.038, 41.759], [1.038, 42.019], [1.058, 42.019], [1.058, 42.279], [1.078, 42.279], [1.078, 42.539], [1.098, 42.539], [1.098, 42.799], [1.118, 42.799], [1.118, 43.059], [1.138, 43.059], [1.138, 43.319], [1.158, 43.319], [1.158, 43.399], [1.458, 43.399], [1.458, 43.259], [2.198, 43.259], [2.198, 41.459], [0.998, 41.459], [0.998, 41.499], [1.018, 41.499]], w: 1.20, l: 1.94, area: 2.07, sign: { x: 2.198, y: 42.409, nx: -1, ny: 0 }, label: [1.638, 42.409] },
      { key: "habitacion_1", name: "Habitación 1", dwg: "hab 1", ring: [[1.618, 33.579], [4.058, 33.579], [4.058, 30.879], [1.618, 30.879]], w: 2.44, l: 2.70, area: 6.59, sign: { x: 4.058, y: 32.229, nx: -1, ny: 0 }, label: [2.838, 32.229] },
      { key: "sala_comedor", name: "Sala · comedor", dwg: "sala", ring: [[5.178, 44.239], [5.178, 31.919], [6.178, 31.919], [6.178, 30.879], [4.178, 30.879], [4.178, 39.739], [4.62, 39.739], [4.62, 41.84], [2.318, 41.84], [2.318, 44.239]], w: 3.86, l: 13.36, area: 17.93, sign: { x: 5.178, y: 35.829, nx: -1, ny: 0 }, label: [4.678, 35.829] },
      { key: "bano", name: "Baño", dwg: "baño", ring: [[0.838, 39.419], [0.858, 39.419], [0.858, 39.679], [0.878, 39.679], [0.878, 39.939], [0.898, 39.939], [0.898, 40.199], [0.918, 40.199], [0.918, 40.459], [0.938, 40.459], [0.938, 40.719], [0.958, 40.719], [0.958, 40.979], [0.978, 40.979], [0.998, 41.339], [2.198, 41.339], [2.198, 39.139], [0.818, 39.139], [0.818, 39.179], [0.838, 39.179]], w: 1.38, l: 2.20, area: 2.83, sign: { x: 2.198, y: 40.329, nx: -1, ny: 0 }, label: [1.558, 40.329] },
      { key: "bano_principal", name: "Baño principal", dwg: "(sin rótulo)", ring: [[0.218, 31.119], [0.218, 31.379], [0.238, 31.379], [0.238, 31.639], [0.258, 31.639], [0.258, 31.899], [0.278, 31.899], [0.278, 32.159], [0.298, 32.159], [0.298, 32.419], [0.318, 32.419], [0.318, 32.679], [0.338, 32.679], [0.338, 32.939], [0.358, 32.939], [0.358, 33.199], [0.378, 33.199], [0.398, 33.617], [1.218, 33.617], [1.218, 33.579], [1.498, 33.579], [1.498, 30.879], [0.198, 30.879], [0.198, 31.119]], w: 1.30, l: 2.74, area: 3.28, sign: { x: 1.498, y: 32.200, nx: -1, ny: 0 }, label: [0.860, 32.200] },
      { key: "cocina", name: "Cocina", dwg: "cocina", ring: [[2.318, 39.739], [2.318, 41.84], [4.62, 41.84], [4.62, 39.739], [4.178, 39.739]], w: 2.30, l: 2.10, area: 4.84, sign: { x: 3.250, y: 39.739, nx: 0, ny: 1 }, label: [3.300, 40.750] },
  ] },
  { id: "206", box: {x0: 2.796, y0: 24.266, x1: 10.243, y1: 30.959}, netArea: 41.61, rooms: [
      { key: "zona_de_ropas", name: "Zona de ropas", dwg: "ropas", ring: [[3.026, 26.836], [3.826, 26.836], [3.826, 26.796], [4.126, 26.796], [4.126, 24.416], [3.026, 24.416]], w: 1.10, l: 2.42, area: 2.65, sign: { x: 4.126, y: 25.606, nx: -1, ny: 0 }, label: [3.576, 25.606] },
      { key: "bano_social", name: "Baño social", dwg: "baño", ring: [[4.006, 28.056], [6.046, 28.056], [6.046, 26.916], [4.046, 26.916], [4.046, 27.316], [4.006, 27.316]], w: 2.04, l: 1.14, area: 2.31, sign: { x: 5.026, y: 28.056, nx: 0, ny: -1 }, label: [5.026, 27.686] },
      { key: "bano_principal", name: "Baño principal", dwg: "baño", ring: [[7.986, 28.056], [10.006, 28.056], [10.006, 26.916], [8.006, 26.916]], w: 2.02, l: 1.14, area: 2.29, sign: { x: 9.001, y: 28.056, nx: 0, ny: -1 }, label: [9.001, 27.486] },
      { key: "habitacion_1", name: "Habitación 1", dwg: "hab 1", ring: [[7.086, 28.056], [7.846, 28.056], [7.846, 27.316], [7.886, 27.316], [7.886, 26.796], [10.006, 26.796], [10.006, 24.416], [7.086, 24.416]], w: 2.92, l: 3.64, area: 7.93, sign: { x: 8.546, y: 26.796, nx: 0, ny: -1 }, label: [8.546, 25.606] },
      { key: "habitacion_2", name: "Habitación 2", dwg: "hab 2", ring: [[4.246, 26.796], [6.166, 26.796], [6.166, 28.096], [6.966, 28.096], [6.966, 24.416], [4.246, 24.416]], w: 2.72, l: 3.68, area: 7.51, sign: { x: 5.606, y: 26.796, nx: 0, ny: -1 }, label: [5.606, 25.606] },
      { key: "sala_comedor", name: "Sala · comedor", dwg: "sala", ring: [[3.026, 30.736], [5.606, 30.736], [5.606, 29.276], [5.786, 29.116], [5.786, 28.176], [3.926, 28.176], [3.926, 28.056], [3.886, 28.056], [3.886, 27.316], [3.926, 27.316], [3.926, 26.916], [3.826, 26.916], [3.826, 26.956], [3.026, 26.956]], w: 2.76, l: 3.82, area: 7.86, sign: { x: 4.406, y: 28.176, nx: 0, ny: 1 }, label: [4.406, 28.646] },
      { key: "comedor", name: "Comedor", dwg: "comedor", ring: [[6.166, 28.176], [5.786, 28.176], [5.786, 29.116], [5.606, 29.276], [5.606, 30.736], [7.286, 30.736], [7.286, 29.876], [7.886, 29.296], [7.886, 28.176], [6.966, 28.176], [6.966, 28.216], [6.166, 28.216]], w: 2.28, l: 2.56, area: 4.93, sign: { x: 7.586, y: 29.586, nx: -1, ny: 0 }, label: [6.596, 29.586] },
      { key: "cocina", name: "Cocina", dwg: "cocina", ring: [[7.286, 30.736], [10.006, 30.736], [10.006, 28.196], [10.166, 28.196], [10.166, 28.176], [7.886, 28.176], [7.886, 29.296], [7.286, 29.876]], w: 2.88, l: 2.56, area: 6.12, sign: { x: 8.796, y: 30.736, nx: 0, ny: -1 }, label: [8.796, 29.586] },
  ] },
  { id: "207", box: {x0: 2.518, y0: 17.689, x1: 10.243, y1: 24.426}, netArea: 42.73, rooms: [
      { key: "sala_comedor", name: "Sala · comedor", dwg: "sala", ring: [[2.828, 20.959], [2.848, 20.959], [2.848, 21.679], [2.868, 21.679], [2.868, 21.779], [3.028, 21.779], [3.028, 24.279], [5.628, 24.279], [5.628, 22.779], [5.768, 22.659], [5.768, 21.719], [3.728, 21.719], [3.728, 21.599], [3.688, 21.599], [3.688, 20.859], [3.728, 20.859], [3.728, 20.459], [3.628, 20.459], [3.628, 20.499], [2.828, 20.499]], w: 2.94, l: 3.82, area: 7.86, sign: { x: 4.398, y: 21.719, nx: 0, ny: 1 }, label: [4.398, 22.219] },
      { key: "bano_social", name: "Baño social", dwg: "baño", ring: [[3.808, 21.599], [5.848, 21.599], [5.848, 20.459], [3.848, 20.459], [3.848, 20.859], [3.808, 20.859]], w: 2.04, l: 1.14, area: 2.31, sign: { x: 4.828, y: 21.599, nx: 0, ny: -1 }, label: [4.828, 21.229] },
      { key: "bano_principal", name: "Baño principal", dwg: "baño", ring: [[6.988, 21.599], [7.848, 21.599], [7.848, 20.879], [7.968, 20.879], [7.968, 21.599], [10.008, 21.599], [10.008, 20.459], [8.008, 20.459], [8.008, 20.859], [7.888, 20.859], [7.888, 20.339], [8.028, 20.339], [7.888, 20.179], [6.988, 20.179]], w: 3.02, l: 1.42, area: 3.57, sign: { x: 8.988, y: 21.599, nx: 0, ny: -1 }, label: [8.988, 21.239] },
      { key: "habitacion_1", name: "Habitación 1", dwg: "hab 1", ring: [[9.008, 17.939], [7.168, 17.939], [7.168, 17.919], [6.988, 17.919], [6.988, 20.179], [7.888, 20.179], [8.028, 20.339], [10.008, 20.339], [10.008, 17.959], [9.008, 17.959]], w: 3.02, l: 2.42, area: 7.08, sign: { x: 8.498, y: 17.939, nx: 0, ny: 1 }, label: [8.498, 19.069] },
      { key: "habitacion_2", name: "Habitación 2", dwg: "hab 2", ring: [[5.308, 17.919], [5.308, 17.899], [4.048, 17.899], [4.048, 20.339], [5.968, 20.339], [5.968, 21.599], [6.068, 21.599], [6.068, 21.639], [6.868, 21.639], [6.868, 17.919]], w: 2.82, l: 3.74, area: 8.02, sign: { x: 5.458, y: 20.339, nx: 0, ny: -1 }, label: [5.458, 19.129] },
      { key: "comedor", name: "Comedor", dwg: "comedor", ring: [[5.968, 21.719], [5.768, 21.719], [5.768, 22.659], [5.628, 22.779], [5.628, 24.279], [7.268, 24.279], [7.268, 23.419], [7.908, 22.799], [7.908, 21.719], [7.788, 21.719], [7.788, 21.679], [6.868, 21.679], [6.868, 21.759], [5.968, 21.759]], w: 2.28, l: 2.60, area: 4.95, sign: { x: 7.588, y: 23.109, nx: -1, ny: 0 }, label: [6.608, 23.109] },
      { key: "cocina", name: "Cocina", dwg: "cocina", ring: [[7.268, 24.279], [10.008, 24.279], [10.008, 21.739], [10.168, 21.739], [10.168, 21.719], [7.908, 21.719], [7.908, 22.799], [7.268, 23.419]], w: 2.90, l: 2.56, area: 6.13, sign: { x: 8.798, y: 24.279, nx: 0, ny: -1 }, label: [8.798, 23.109] },
      { key: "zona_de_ropas", name: "Zona de ropas", dwg: "ropas", ring: [[2.748, 18.079], [2.768, 18.079], [2.768, 19.619], [2.808, 19.619], [2.808, 20.239], [2.828, 20.239], [2.828, 20.379], [3.628, 20.379], [3.628, 20.339], [3.928, 20.339], [3.928, 17.899], [3.808, 17.899], [3.808, 17.919], [2.748, 17.919]], w: 1.18, l: 2.48, area: 2.81, sign: { x: 2.768, y: 18.849, nx: 1, ny: 0 }, label: [3.348, 18.849] },
  ] },
  { id: "208", box: {x0: 9.551, y0: -1.08, x1: 15.866, y1: 17.79}, netArea: 91.97, rooms: [
      { key: "cocina", name: "Cocina", dwg: "cocina", ring: [[10.101, 9.53], [10.121, 9.53], [10.121, 10.35], [10.141, 10.35], [10.141, 10.41], [11.601, 10.41], [11.601, 9.41], [11.721, 9.41], [11.721, 9.61], [12.161, 9.61], [12.701, 9.05], [13.301, 9.05], [13.301, 8.03], [12.721, 8.03], [12.721, 7.91], [12.861, 7.91], [12.861, 7.75], [13.021, 7.61], [13.021, 6.99], [12.861, 6.83], [12.841, 6.83], [12.841, 6.99], [12.721, 6.99], [12.721, 4.71], [10.001, 4.73], [10.041, 7.11], [10.061, 7.11], [10.061, 7.91], [10.081, 7.91], [10.081, 8.73], [10.101, 8.73]], w: 3.30, l: 5.70, area: 14.79, sign: { x: 10.061, y: 7.360, nx: 1, ny: 0 }, label: [11.391, 7.360] },
      { key: "habitacion_1", name: "Habitación 1", dwg: "hab 1", ring: [[11.901, 17.63], [12.701, 17.63], [12.701, 17.71], [12.721, 17.71], [12.721, 14.47], [12.841, 14.47], [12.841, 17.55], [15.721, 17.55], [15.721, 13.57], [12.841, 13.57], [12.841, 14.45], [12.721, 14.45], [12.721, 13.65], [11.901, 14.45]], w: 3.82, l: 4.14, area: 14.40, sign: { x: 12.841, y: 16.010, nx: 1, ny: 0 }, label: [14.281, 16.010] },
      { key: "habitacion_2", name: "Habitación 2", dwg: "hab 2", ring: [[12.701, 9.05], [12.161, 9.59], [12.161, 10.35], [12.701, 10.89], [12.721, 10.89], [12.721, 10.35], [12.841, 10.35], [12.841, 13.43], [15.721, 13.43], [15.721, 9.43], [12.721, 9.43], [12.721, 9.33], [13.301, 9.33], [13.301, 9.05]], w: 3.56, l: 4.38, area: 12.42, sign: { x: 14.281, y: 13.430, nx: 0, ny: -1 }, label: [14.281, 12.160] },
      { key: "habitacion_principal", name: "Habitación principal", dwg: "hab ppl", ring: [[12.841, 6.83], [13.021, 6.99], [13.021, 7.61], [14.121, 7.61], [14.901, 6.81], [15.721, 6.81], [15.721, 4.01], [12.841, 4.01]], w: 2.88, l: 3.60, area: 9.27, sign: { x: 14.281, y: 4.010, nx: 0, ny: 1 }, label: [14.281, 5.410] },
      { key: "comedor", name: "Comedor", dwg: "comedor", ring: [[9.881, 0.59], [9.901, 0.59], [9.901, 1.41], [9.921, 1.41], [9.921, 2.23], [9.941, 2.23], [9.941, 3.03], [9.961, 3.03], [9.961, 3.85], [9.981, 3.85], [9.981, 4.67], [10.001, 4.67], [10.001, 4.73], [12.721, 4.71], [12.721, 2.29], [12.341, 1.93], [12.341, 0.15], [9.881, 0.15]], w: 2.84, l: 4.58, area: 11.97, sign: { x: 12.721, y: 2.660, nx: -1, ny: 0 }, label: [11.331, 2.660] },
      { key: "bano_principal", name: "Baño principal", dwg: "baño", ring: [[13.001, 7.61], [12.861, 7.75], [12.861, 7.91], [14.901, 7.91], [14.901, 8.03], [13.401, 8.03], [13.401, 9.33], [15.721, 9.33], [15.721, 6.81], [14.901, 6.81], [14.121, 7.61]], w: 2.86, l: 2.52, area: 4.84, sign: { x: 14.561, y: 9.330, nx: 0, ny: -1 }, label: [14.561, 8.680] },
      { key: "sala_comedor", name: "Sala · comedor", dwg: "sala", ring: [[12.341, 1.93], [12.721, 2.29], [12.721, 3.89], [15.721, 3.89], [15.721, 0.15], [12.341, 0.15]], w: 3.38, l: 3.74, area: 11.96, sign: { x: 15.721, y: 2.110, nx: -1, ny: 0 }, label: [14.126, 2.110] },
      { key: "balcon", name: "Balcón", dwg: "balcon", ring: [[10.681, 0.01], [15.781, 0.01], [15.781, -0.95], [10.681, -0.95]], w: 5.10, l: 0.96, area: 4.90, sign: { x: 13.231, y: 0.010, nx: 0, ny: -1 }, label: [13.231, -0.470] },
      { key: "zona_de_ropas", name: "Zona de ropas", dwg: "ropas", ring: [[10.201, 13.61], [10.221, 13.61], [10.221, 14.41], [10.241, 14.41], [10.241, 15.21], [10.261, 15.21], [10.261, 16.01], [10.281, 16.01], [10.281, 16.07], [11.601, 16.07], [11.601, 13.85], [11.581, 13.85], [11.581, 13.51], [11.121, 13.05], [10.201, 13.05]], w: 1.40, l: 3.02, area: 4.00, sign: { x: 11.601, y: 14.810, nx: -1, ny: 0 }, label: [10.921, 14.810] },
      { key: "bano_social", name: "Baño social", dwg: "baño", ring: [[10.14, 10.539], [10.15, 11.329], [10.16, 11.329], [10.16, 11.729], [10.17, 11.729], [10.17, 12.139], [10.18, 12.139], [10.18, 12.549], [10.19, 12.549], [10.19, 12.939], [11.59, 12.939], [11.59, 10.539]], w: 1.45, l: 2.40, area: 3.42, sign: { x: 11.592, y: 11.300, nx: -1, ny: 0 }, label: [10.880, 11.740] },
  ] },
  { id: "209", box: {x0: 15.706, y0: -1.08, x1: 21.715, y1: 17.79}, netArea: 93.26, rooms: [
      { key: "balcon", name: "Balcón", dwg: "balcon", ring: [[15.796, 0.01], [21.636, 0.01], [21.636, -0.95], [15.796, -0.95]], w: 5.84, l: 0.96, area: 5.61, sign: { x: 18.716, y: 0.010, nx: 0, ny: -1 }, label: [18.716, -0.470] },
      { key: "cocina", name: "Cocina", dwg: "cocina", ring: [[15.856, 10.41], [17.256, 10.41], [17.256, 9.41], [17.376, 9.41], [17.376, 9.75], [17.936, 9.75], [18.356, 9.31], [19.136, 9.31], [19.136, 8.03], [18.376, 8.03], [18.376, 7.91], [18.916, 7.91], [18.776, 7.77], [18.776, 6.99], [18.516, 6.73], [18.496, 6.73], [18.496, 6.99], [18.376, 6.99], [18.376, 4.61], [16.716, 4.61], [16.516, 4.83], [15.856, 4.83]], w: 3.28, l: 5.80, area: 14.85, sign: { x: 15.856, y: 7.390, nx: 1, ny: 0 }, label: [17.116, 7.390] },
      { key: "habitacion_1", name: "Habitación 1", dwg: "hab 1", ring: [[17.676, 17.63], [18.376, 17.63], [18.376, 14.47], [18.496, 14.47], [18.496, 17.55], [21.556, 17.55], [21.556, 13.57], [18.496, 13.57], [18.496, 14.45], [18.376, 14.45], [18.376, 13.77], [17.676, 14.45]], w: 3.88, l: 4.06, area: 14.65, sign: { x: 18.496, y: 16.010, nx: 1, ny: 0 }, label: [20.026, 16.010] },
      { key: "habitacion_2", name: "Habitación 2", dwg: "hab 2", ring: [[18.356, 9.31], [17.936, 9.73], [17.936, 10.35], [18.356, 10.77], [18.376, 10.77], [18.376, 10.35], [18.496, 10.35], [18.496, 13.43], [21.556, 13.43], [21.556, 9.43], [18.376, 9.43], [18.376, 9.33], [19.136, 9.33], [19.136, 9.31]], w: 3.62, l: 4.12, area: 12.72, sign: { x: 20.026, y: 13.430, nx: 0, ny: -1 }, label: [20.026, 12.100] },
      { key: "habitacion_principal", name: "Habitación principal", dwg: "hab ppl", ring: [[18.496, 6.73], [18.776, 6.99], [18.776, 7.77], [18.916, 7.91], [21.556, 7.91], [21.556, 4.01], [18.496, 4.01]], w: 3.06, l: 3.90, area: 11.63, sign: { x: 20.026, y: 4.010, nx: 0, ny: 1 }, label: [20.026, 5.370] },
      { key: "comedor", name: "Comedor", dwg: "comedor", ring: [[15.856, 4.83], [16.516, 4.83], [16.716, 4.61], [18.376, 4.61], [18.376, 3.89], [18.436, 3.89], [18.436, 2.29], [18.056, 1.93], [18.056, 0.15], [15.856, 0.15]], w: 2.58, l: 4.68, area: 10.89, sign: { x: 18.436, y: 3.090, nx: -1, ny: 0 }, label: [17.146, 3.090] },
      { key: "sala_comedor", name: "Sala · comedor", dwg: "sala", ring: [[18.056, 1.93], [18.436, 2.29], [18.436, 3.89], [21.556, 3.89], [21.556, 0.15], [18.056, 0.15]], w: 3.50, l: 3.74, area: 12.41, sign: { x: 18.246, y: 2.110, nx: 1, ny: 0 }, label: [19.901, 2.110] },
      { key: "bano_principal", name: "Baño principal", dwg: "baño", ring: [[19.256, 9.33], [21.556, 9.33], [21.556, 8.03], [19.256, 8.03]], w: 2.30, l: 1.30, area: 2.99, sign: { x: 20.406, y: 9.330, nx: 0, ny: -1 }, label: [20.406, 8.680] },
      { key: "zona_de_ropas", name: "Zona de ropas", dwg: "ropas", ring: [[15.856, 16.07], [17.256, 16.07], [17.256, 13.37], [16.936, 13.05], [15.856, 13.05]], w: 1.40, l: 3.02, area: 4.17, sign: { x: 15.856, y: 14.720, nx: 1, ny: 0 }, label: [16.556, 14.720] },
      { key: "bano_social", name: "Baño social", dwg: "baño", ring: [[15.861, 10.539], [15.861, 12.939], [17.251, 12.939], [17.251, 10.539]], w: 1.39, l: 2.40, area: 3.34, sign: { x: 17.261, y: 11.300, nx: -1, ny: 0 }, label: [16.560, 11.740] },
  ] },
  { id: "210", box: {x0: 21.48, y0: -1.08, x1: 27.928, y1: 21.394}, netArea: 98.02, rooms: [
      { key: "sala_comedor", name: "Sala · comedor", dwg: "sala", ring: [[21.71, 3.55], [23.27, 3.55], [23.51, 3.29], [25.33, 3.29], [25.35, 2.53], [25.37, 2.53], [25.37, 2.31], [25.39, 2.31], [25.41, 1.89], [25.43, 1.89], [25.45, 1.47], [25.47, 1.47], [25.47, 1.27], [25.49, 1.27], [25.49, 1.05], [25.51, 1.05], [25.51, 0.83], [25.53, 0.83], [25.53, 0.63], [25.55, 0.63], [25.55, 0.41], [25.57, 0.41], [25.57, 0.21], [25.59, 0.21], [25.59, 0.15], [21.71, 0.15]], w: 3.88, l: 3.40, area: 12.15, sign: { x: 23.575, y: 0.150, nx: 0, ny: 1 }, label: [23.575, 1.680] },
      { key: "habitacion_principal", name: "Habitación principal", dwg: "hab ppl", ring: [[23.43, 19.79], [24.13, 19.79], [24.13, 21.31], [27.69, 21.31], [27.65, 20.63], [27.63, 20.63], [27.63, 20.39], [27.61, 20.39], [27.61, 20.15], [27.59, 20.15], [27.57, 19.69], [27.55, 19.69], [27.55, 19.45], [27.53, 19.45], [27.53, 19.21], [27.51, 19.21], [27.51, 18.97], [27.49, 18.97], [27.45, 18.27], [27.43, 18.27], [27.43, 18.03], [27.41, 18.01], [23.43, 18.01]], w: 4.26, l: 3.30, area: 12.56, sign: { x: 25.490, y: 18.010, nx: 0, ny: 1 }, label: [25.490, 19.570] },
      { key: "habitacion_1", name: "Habitación 1", dwg: "hab 1", ring: [[23.43, 17.89], [27.41, 17.89], [27.39, 17.57], [27.37, 17.57], [27.37, 17.33], [27.35, 17.33], [27.35, 17.09], [27.33, 17.09], [27.33, 16.85], [27.31, 16.85], [27.31, 16.61], [27.29, 16.61], [27.29, 16.39], [27.27, 16.39], [27.27, 16.15], [27.25, 16.15], [27.25, 15.91], [27.23, 15.91], [27.23, 15.71], [27.21, 15.71], [27.21, 15.49], [27.19, 15.49], [27.19, 15.29], [27.17, 15.29], [27.17, 15.07], [27.15, 15.07], [27.13, 14.79], [24.35, 14.79], [24.35, 16.01], [23.43, 16.01]], w: 3.98, l: 3.10, area: 10.79, sign: { x: 25.350, y: 14.790, nx: 0, ny: 1 }, label: [25.350, 16.270] },
      { key: "comedor", name: "Comedor", dwg: "comedor", ring: [[21.71, 7.05], [23.53, 7.05], [24.89, 5.67], [25.27, 5.67], [25.33, 3.29], [23.51, 3.29], [23.27, 3.55], [21.71, 3.55]], w: 3.62, l: 3.76, area: 11.56, sign: { x: 23.503, y: 3.297, nx: 0, ny: 1 }, label: [23.503, 4.610] },
      { key: "cocina", name: "Cocina", dwg: "cocina", ring: [[21.71, 8.33], [22.81, 8.33], [24.11, 9.65], [26.09, 9.65], [26.09, 5.97], [25.27, 5.97], [25.27, 5.67], [24.89, 5.67], [23.53, 7.05], [21.71, 7.05]], w: 4.38, l: 3.98, area: 11.43, sign: { x: 23.900, y: 6.675, nx: 0, ny: 1 }, label: [23.900, 7.690] },
      { key: "bano_social", name: "Baño social", dwg: "baño", ring: [[22.93, 15.89], [24.23, 15.89], [24.23, 13.59], [22.93, 13.59]], w: 1.30, l: 2.30, area: 2.99, sign: { x: 24.230, y: 14.740, nx: -1, ny: 0 }, label: [23.580, 14.740] },
      { key: "bano_principal", name: "Baño principal", dwg: "baño", ring: [[21.71, 21.31], [24.01, 21.31], [24.01, 19.91], [21.71, 19.91]], w: 2.30, l: 1.40, area: 3.22, sign: { x: 22.860, y: 21.310, nx: 0, ny: -1 }, label: [22.860, 20.610] },
      { key: "zona_de_ropas", name: "Zona de ropas", dwg: "ropas", ring: [[23.43, 11.35], [25.31, 11.35], [25.31, 10.15], [25.33, 10.15], [25.33, 9.77], [23.43, 9.77]], w: 1.90, l: 1.58, area: 2.98, sign: { x: 24.370, y: 11.350, nx: 0, ny: -1 }, label: [24.370, 10.750] },
      { key: "habitacion_2", name: "Habitación 2", dwg: "hab 2", ring: [[23.43, 13.47], [24.35, 13.47], [24.35, 14.67], [27.13, 14.67], [27.11, 14.65], [27.11, 14.45], [27.09, 14.45], [27.09, 14.23], [27.07, 14.23], [27.05, 13.81], [27.03, 13.81], [27.01, 13.39], [26.99, 13.39], [26.97, 12.97], [26.95, 12.97], [26.93, 12.55], [26.91, 12.55], [26.89, 12.13], [26.87, 12.13], [26.85, 11.71], [26.83, 11.71], [26.83, 11.51], [26.81, 11.51], [26.81, 11.47], [23.43, 11.47]], w: 3.70, l: 3.20, area: 10.22, sign: { x: 25.205, y: 14.670, nx: 0, ny: -1 }, label: [25.205, 13.180] },
      { key: "balcon", name: "Balcón", dwg: "balcon", ring: [[21.63, 0.01], [25.01, 0.01], [25.01, -0.95], [21.63, -0.95]], w: 3.38, l: 0.96, area: 3.24, sign: { x: 23.320, y: 0.010, nx: 0, ny: -1 }, label: [23.320, -0.470] },
      { key: "estudio", name: "Estudio", dwg: "estudio", ring: [[23.31, 9.76], [22.81, 9.76], [22.81, 9.64], [23.31, 9.64], [23.31, 8.838], [22.81, 8.33], [21.71, 8.33], [21.71, 11.6], [23.31, 11.6]], w: 1.60, l: 3.27, area: 5.05, sign: { x: 23.050, y: 9.763, nx: 0, ny: 1 }, label: [22.500, 10.750] },
      { key: "pasillo", name: "Pasillo", dwg: "(circulación)", ring: [[23.31, 13.46], [23.31, 11.6], [21.71, 11.6], [21.71, 19.79], [23.31, 19.79], [23.31, 16.004], [22.81, 16.004], [22.81, 13.46]], w: 1.60, l: 8.19, area: 11.83, sign: { x: 22.810, y: 15.200, nx: -1, ny: 0 }, label: [22.300, 16.800] },
  ] },
];

/** Puertas interiores de los aptos 204–210 en sus vanos de A-MUROS (todas las variantes de P2–P7). */
export const P2_DOORS: Array<X01Door & { apt: string }> = [
  // 209 · P6–P7 (*U844): el bloque no deja vano medible junto a la bisagra; mismo vano que el 208 (*U839) en la columna x 18,381–18,501
  { dwgHinge: [18.408, 10.223], axis: "y", c0: 18.381, c1: 18.501, s0: 9.303, s1: 10.198, hingeAt: "s1", swing: 1, room: "Habitación principal", apt: "209" },
  { dwgHinge: [6.617, 41.438], axis: "y", c0: 6.52, c1: 6.64, s0: 41.46, s1: 42.255, hingeAt: "s0", swing: -1, room: "Zona de ropas", apt: "204" }, // vano 0.80 m (desde N2)
  { dwgHinge: [7.438, 37.798], axis: "y", c0: 7.341, c1: 7.461, s0: 37.82, s1: 38.615, hingeAt: "s0", swing: -1, room: "Habitación 3 · principal", apt: "204" }, // vano 0.80 m (desde N2)
  { dwgHinge: [8.488, 35.402], axis: "y", c0: 8.465, c1: 8.585, s0: 34.479, s1: 35.379, hingeAt: "s1", swing: 1, room: "Habitación 2", apt: "204" }, // vano 0.90 m (desde N2)
  { dwgHinge: [7.435, 35.402], axis: "y", c0: 7.342, c1: 7.463, s0: 34.482, s1: 35.377, hingeAt: "s1", swing: -1, room: "Habitación 1", apt: "204" }, // vano 0.90 m (desde N2)
  { dwgHinge: [8.485, 36.819], axis: "y", c0: 8.465, c1: 8.585, s0: 35.999, s1: 36.799, hingeAt: "s1", swing: 1, room: "Baño social", apt: "204" }, // vano 0.80 m (desde N2)
  { dwgHinge: [5.306, 37.795], axis: "x", c0: 37.699, c1: 37.819, s0: 5.33, s1: 6.13, hingeAt: "s0", swing: -1, room: "Baño principal", apt: "204" }, // vano 0.80 m (desde N2)
  { dwgHinge: [4.149, 33.602], axis: "y", c0: 4.057, c1: 4.177, s0: 32.682, s1: 33.577, hingeAt: "s1", swing: -1, room: "Habitación 1", apt: "205" }, // vano 0.89 m (desde N2)
  { dwgHinge: [4.149, 36.622], axis: "y", c0: 4.057, c1: 4.177, s0: 35.702, s1: 36.597, hingeAt: "s1", swing: -1, room: "Habitación 2 · principal", apt: "205" }, // vano 0.90 m (desde N2)
  { dwgHinge: [4.149, 36.696], axis: "y", c0: 4.057, c1: 4.177, s0: 36.721, s1: 37.616, hingeAt: "s0", swing: -1, room: "Habitación 3", apt: "205" }, // vano 0.90 m (desde N2)
  { dwgHinge: [0.397, 33.675], axis: "x", c0: 33.615, c1: 33.735, s0: 0.399, s1: 1.179, hingeAt: "s0", swing: -1, room: "Habitación 2 · principal", apt: "205" }, // vano 0.78 m (desde N2)
  { dwgHinge: [2.296, 41.438], axis: "y", c0: 2.198, c1: 2.319, s0: 41.46, s1: 42.255, hingeAt: "s0", swing: -1, room: "Zona de ropas", apt: "205" }, // vano 0.80 m (desde N2)
  { dwgHinge: [2.296, 41.359], axis: "y", c0: 2.198, c1: 2.319, s0: 40.543, s1: 41.338, hingeAt: "s1", swing: -1, room: "Baño", apt: "205" }, // vano 0.80 m (desde N2)
  { dwgHinge: [6.99, 28.161], axis: "x", c0: 28.101, c1: 28.221, s0: 6.167, s1: 6.967, hingeAt: "s1", swing: -1, room: "Habitación 2", apt: "206" }, // vano 0.80 m (desde N2)
  { dwgHinge: [7.069, 28.161], axis: "x", c0: 28.064, c1: 28.184, s0: 7.092, s1: 7.892, hingeAt: "s0", swing: -1, room: "Habitación 1", apt: "206" }, // vano 0.80 m (desde N2)
  { dwgHinge: [3.006, 26.89], axis: "x", c0: 26.83, c1: 26.95, s0: 3.028, s1: 3.829, hingeAt: "s0", swing: -1, room: "Zona de ropas", apt: "206" }, // vano 0.80 m (desde N2)
  { dwgHinge: [3.949, 28.084], axis: "y", c0: 3.889, c1: 4.009, s0: 27.321, s1: 28.061, hingeAt: "s1", swing: 1, room: "Baño social", apt: "206" }, // vano 0.74 m (desde N2)
  { dwgHinge: [7.916, 28.084], axis: "y", c0: 7.856, c1: 7.976, s0: 27.321, s1: 28.061, hingeAt: "s1", swing: 1, room: "Baño principal", apt: "206" }, // vano 0.74 m (desde N2)
  { dwgHinge: [6.891, 21.703], axis: "x", c0: 21.643, c1: 21.763, s0: 5.968, s1: 6.868, hingeAt: "s1", swing: -1, room: "Habitación 2", apt: "207" }, // vano 0.90 m (desde N2)
  { dwgHinge: [6.97, 21.703], axis: "x", c0: 21.606, c1: 21.676, s0: 6.993, s1: 7.793, hingeAt: "s0", swing: -1, room: "Baño principal", apt: "207" }, // vano 0.80 m (desde N2)
  { dwgHinge: [2.807, 20.432], axis: "x", c0: 20.372, c1: 20.492, s0: 2.824, s1: 3.63, hingeAt: "s0", swing: -1, room: "Zona de ropas", apt: "207" }, // vano 0.81 m (desde N2)
  { dwgHinge: [3.75, 21.626], axis: "y", c0: 3.69, c1: 3.81, s0: 20.863, s1: 21.603, hingeAt: "s1", swing: 1, room: "Baño social", apt: "207" }, // vano 0.74 m (desde N2)
  { dwgHinge: [7.916, 21.626], axis: "y", c0: 7.856, c1: 7.976, s0: 20.875, s1: 21.605, hingeAt: "s1", swing: 1, room: "Baño principal", apt: "207" }, // vano 0.73 m (desde N2)
  { dwgHinge: [12.739, 13.537], axis: "y", c0: 12.712, c1: 12.832, s0: 13.562, s1: 14.457, hingeAt: "s0", swing: 1, room: "Habitación 1", apt: "208" }, // vano 0.90 m (desde N2)
  { dwgHinge: [12.739, 9.417], axis: "y", c0: 12.712, c1: 12.832, s0: 9.442, s1: 10.337, hingeAt: "s0", swing: 1, room: "Habitación 2", apt: "208" }, // vano 0.89 m (desde N2)
  { dwgHinge: [11.688, 13.039], axis: "y", c0: 11.591, c1: 11.711, s0: 13.06, s1: 13.855, hingeAt: "s0", swing: -1, room: "Zona de ropas", apt: "208" }, // vano 0.79 m (desde N2)
  { dwgHinge: [11.688, 12.96], axis: "y", c0: 11.591, c1: 11.711, s0: 12.143, s1: 12.938, hingeAt: "s1", swing: -1, room: "Baño social", apt: "208" }, // vano 0.79 m (desde N2)
  { dwgHinge: [12.739, 7.923], axis: "y", c0: 12.712, c1: 12.832, s0: 7.003, s1: 7.898, hingeAt: "s1", swing: 1, room: "Habitación principal", apt: "208" }, // vano 0.89 m (desde N2)
  { dwgHinge: [18.408, 13.537], axis: "y", c0: 18.381, c1: 18.501, s0: 13.562, s1: 14.457, hingeAt: "s0", swing: 1, room: "Habitación 1", apt: "209" }, // vano 0.90 m (desde N2)
  { dwgHinge: [17.357, 13.039], axis: "y", c0: 17.26, c1: 17.38, s0: 13.06, s1: 13.855, hingeAt: "s0", swing: -1, room: "Zona de ropas", apt: "209" }, // vano 0.79 m (desde N2)
  { dwgHinge: [17.357, 12.96], axis: "y", c0: 17.26, c1: 17.38, s0: 12.143, s1: 12.938, hingeAt: "s1", swing: -1, room: "Baño social", apt: "209" }, // vano 0.79 m (desde N2)
  { dwgHinge: [18.408, 9.417], axis: "y", c0: 18.381, c1: 18.501, s0: 9.442, s1: 10.337, hingeAt: "s0", swing: 1, room: "Habitación 2", apt: "209" }, // vano 0.89 m (desde N2)
  { dwgHinge: [18.408, 7.923], axis: "y", c0: 18.381, c1: 18.501, s0: 7.003, s1: 7.898, hingeAt: "s1", swing: 1, room: "Habitación principal", apt: "209" }, // vano 0.89 m (desde N2)
  { dwgHinge: [15.731, 7.924], axis: "x", c0: 7.902, c1: 8.022, s0: 14.915, s1: 15.71, hingeAt: "s1", swing: 1, room: "Baño principal", apt: "208" }, // vano 0.80 m (desde N2)
  { dwgHinge: [21.581, 7.924], axis: "x", c0: 7.902, c1: 8.022, s0: 20.764, s1: 21.559, hingeAt: "s1", swing: 1, room: "Baño principal", apt: "209" }, // vano 0.80 m (desde N2)
  { dwgHinge: [23.338, 17.991], axis: "y", c0: 23.311, c1: 23.431, s0: 18.016, s1: 18.911, hingeAt: "s0", swing: 1, room: "Habitación principal", apt: "210" }, // vano 0.90 m (desde N2)
  { dwgHinge: [24.106, 21.329], axis: "y", c0: 24.009, c1: 24.129, s0: 20.513, s1: 21.308, hingeAt: "s1", swing: -1, room: "Baño principal", apt: "210" }, // vano 0.79 m (desde N2)
  { dwgHinge: [23.338, 13.487], axis: "y", c0: 23.311, c1: 23.431, s0: 12.567, s1: 13.462, hingeAt: "s1", swing: 1, room: "Habitación 2", apt: "210" }, // vano 0.89 m (desde N2)
  { dwgHinge: [22.834, 13.564], axis: "y", c0: 22.812, c1: 22.932, s0: 13.585, s1: 14.38, hingeAt: "s0", swing: 1, room: "Baño social", apt: "210" }, // vano 0.79 m (desde N2)
  { dwgHinge: [23.338, 17.917], axis: "y", c0: 23.311, c1: 23.431, s0: 16.997, s1: 17.892, hingeAt: "s1", swing: 1, room: "Habitación 1", apt: "210" }, // vano 0.89 m (desde N2)
  { dwgHinge: [25.351, 9.667], axis: "x", c0: 9.645, c1: 9.765, s0: 24.535, s1: 25.33, hingeAt: "s1", swing: 1, room: "Zona de ropas", apt: "210" }, // vano 0.79 m (desde N2)
  { dwgHinge: [8.486, 35.478], axis: "y", c0: 8.465, c1: 8.585, s0: 35.499, s1: 36.299, hingeAt: "s0", swing: 1, room: "Baño social", apt: "204" }, // vano 0.80 m (desde N5)
  { dwgHinge: [12.739, 14.337], axis: "y", c0: 12.712, c1: 12.832, s0: 14.362, s1: 15.257, hingeAt: "s0", swing: 1, room: "Habitación 1", apt: "208" }, // vano 0.89 m (desde N5)
  { dwgHinge: [11.688, 13.539], axis: "y", c0: 11.591, c1: 11.711, s0: 13.56, s1: 14.355, hingeAt: "s0", swing: -1, room: "Zona de ropas", apt: "208" }, // vano 0.79 m (desde N5)
  { dwgHinge: [11.688, 13.46], axis: "y", c0: 11.591, c1: 11.711, s0: 12.643, s1: 13.438, hingeAt: "s1", swing: -1, room: "Baño", apt: "208" }, // vano 0.79 m (desde N5)
  { dwgHinge: [12.739, 11.017], axis: "y", c0: 12.712, c1: 12.832, s0: 11.042, s1: 11.937, hingeAt: "s0", swing: 1, room: "Habitación 2", apt: "208" }, // vano 0.89 m (desde N5)
  { dwgHinge: [12.739, 9.623], axis: "y", c0: 12.712, c1: 12.832, s0: 8.703, s1: 9.598, hingeAt: "s1", swing: 1, room: "Baño", apt: "208" }, // vano 0.90 m (desde N5)
  { dwgHinge: [18.408, 14.337], axis: "y", c0: 18.381, c1: 18.501, s0: 14.362, s1: 15.257, hingeAt: "s0", swing: 1, room: "Habitación 1", apt: "209" }, // vano 0.89 m (desde N5)
  { dwgHinge: [17.358, 13.539], axis: "y", c0: 17.261, c1: 17.381, s0: 13.56, s1: 14.355, hingeAt: "s0", swing: -1, room: "Zona de ropas", apt: "209" }, // vano 0.79 m (desde N5)
  { dwgHinge: [17.358, 13.46], axis: "y", c0: 17.261, c1: 17.381, s0: 12.643, s1: 13.438, hingeAt: "s1", swing: -1, room: "Baño", apt: "209" }, // vano 0.79 m (desde N5)
  { dwgHinge: [18.408, 11.017], axis: "y", c0: 18.381, c1: 18.501, s0: 11.042, s1: 11.937, hingeAt: "s0", swing: 1, room: "Habitación 2", apt: "209" }, // vano 0.89 m (desde N5)
  { dwgHinge: [18.408, 9.623], axis: "y", c0: 18.381, c1: 18.501, s0: 8.703, s1: 9.598, hingeAt: "s1", swing: 1, room: "Habitación principal", apt: "209" }, // vano 0.90 m (desde N5)
  { dwgHinge: [15.732, 9.624], axis: "x", c0: 9.602, c1: 9.722, s0: 14.916, s1: 15.711, hingeAt: "s1", swing: 1, room: "Baño", apt: "208" }, // vano 0.79 m (desde N5)
  { dwgHinge: [21.581, 9.624], axis: "x", c0: 9.602, c1: 9.722, s0: 20.765, s1: 21.56, hingeAt: "s1", swing: 1, room: "Baño", apt: "209" }, // vano 0.79 m (desde N5)
  { dwgHinge: [12.739, 14.537], axis: "y", c0: 12.712, c1: 12.832, s0: 14.562, s1: 15.457, hingeAt: "s0", swing: 1, room: "Habitación 1", apt: "208" }, // vano 0.90 m (desde N6)
  { dwgHinge: [12.739, 11.417], axis: "y", c0: 12.712, c1: 12.832, s0: 11.442, s1: 12.337, hingeAt: "s0", swing: 1, room: "Habitación 2", apt: "208" }, // vano 0.89 m (desde N6)
  { dwgHinge: [12.739, 10.023], axis: "y", c0: 12.712, c1: 12.832, s0: 9.103, s1: 9.998, hingeAt: "s1", swing: 1, room: "Habitación principal", apt: "208" }, // vano 0.89 m (desde N6)
  { dwgHinge: [18.408, 14.537], axis: "y", c0: 18.381, c1: 18.501, s0: 14.562, s1: 15.457, hingeAt: "s0", swing: 1, room: "Habitación 1", apt: "209" }, // vano 0.90 m (desde N6)
  { dwgHinge: [18.408, 11.417], axis: "y", c0: 18.381, c1: 18.501, s0: 11.442, s1: 12.337, hingeAt: "s0", swing: 1, room: "Habitación 2", apt: "209" }, // vano 0.89 m (desde N6)
  { dwgHinge: [15.732, 10.024], axis: "x", c0: 10.002, c1: 10.122, s0: 14.915, s1: 15.71, hingeAt: "s1", swing: 1, room: "Baño", apt: "208" }, // vano 0.80 m (desde N6)
  { dwgHinge: [21.581, 10.024], axis: "x", c0: 10.002, c1: 10.122, s0: 20.764, s1: 21.559, hingeAt: "s1", swing: 1, room: "Baño", apt: "209" }, // vano 0.80 m (desde N6)
];

/** Puertas de acceso de los aptos 204–210: hoja completa en el vano libre, abre hacia el apartamento. */
export const P2_ENTRIES: Array<X01Door & { apt: string }> = [
  { dwgHinge: [6.239, 30.852], axis: "y", c0: 6.179, c1: 6.299, s0: 30.88, s1: 31.925, hingeAt: "s0", swing: -1, room: "acceso", apt: "205" }, // vano 1.05 m (desde N2)
  { dwgHinge: [10.133, 28.16], axis: "y", c0: 10.016, c1: 10.165, s0: 28.189, s1: 29.184, hingeAt: "s0", swing: -1, room: "acceso", apt: "206" }, // vano 1.00 m (desde N2)
  { dwgHinge: [11.686, 17.68], axis: "x", c0: 17.62, c1: 17.74, s0: 11.715, s1: 12.71, hingeAt: "s0", swing: -1, room: "acceso", apt: "208" }, // vano 1.00 m (desde N2)
  { dwgHinge: [21.59, 19.82], axis: "y", c0: 21.563, c1: 21.713, s0: 18.796, s1: 19.791, hingeAt: "s1", swing: 1, room: "acceso", apt: "210" }, // vano 1.00 m (desde N2)
  { dwgHinge: [10.133, 21.702], axis: "y", c0: 10.016, c1: 10.165, s0: 21.731, s1: 22.726, hingeAt: "s0", swing: -1, room: "acceso", apt: "207" }, // vano 0.99 m (desde N2)
  { dwgHinge: [17.355, 17.68], axis: "x", c0: 17.62, c1: 17.74, s0: 17.384, s1: 18.379, hingeAt: "s0", swing: -1, room: "acceso", apt: "209" }, // vano 1.00 m (desde N2)
  { dwgHinge: [8.487, 31.959], axis: "x", c0: 31.899, c1: 32.019, s0: 7.463, s1: 8.458, hingeAt: "s1", swing: 1, room: "acceso", apt: "204" }, // vano 1.00 m (desde N2)
];

/** 204: medianera con el 205 (hueco de 0,80 m junto al baño principal) y muro del baño social recortado. */
export const X04_PARTY_WALL = { x0: 5.174, x1: 5.324, yGap0: 36.985, yGap1: 37.795 };
export const X04_BATH_WALL = { x0: 8.465, xCut: 9.281, x1: 10.64 };
/** Camas: hab 3 · principal del 204 (pisaba el clóset; va contra el muro de la cocina) y hab 2 del 207 (P2–P7: pisaba 4 cm el clóset y lo dejaba sin frente; va atravesada contra el muro sur, 0,54 m libres al clóset y 0,80 m de paso a la puerta). */
/** Cama de la hab 3 · principal del 204: la del plano pisaba el clóset; va contra el muro de la cocina. */
export const X04_BEDS: Array<{ room: string; at: [number, number]; rect: { x0: number; y0: number; x1: number; y1: number } }> = [
  { room: "hab3", at: [7.464, 39.975], rect: { x0: 6.465, y0: 38.78, x1: 8.465, y1: 40.28 } },
  { room: "hab2-207", at: [5.08, 18.905], rect: { x0: 4.15, y0: 17.95, x1: 6.05, y1: 19.3 } },
];

/** 204: los espacios del 203 trasladados 5,456 m al occidente (misma planta del DWG, mismas cotas). */
const SH = 5.456;
const mv = (p: number[]): [number, number] => [Math.round((p[0] - SH) * 1000) / 1000, p[1]];
export const X04_ROOMS: X01Room[] = X03_ROOMS.map((r) => ({ ...r, ring: r.ring.map(mv), sign: { ...r.sign, x: Math.round((r.sign.x - SH) * 1000) / 1000 }, label: mv(r.label) }));
APTS_P2.unshift({ id: "204", box: { x0: 5.13, y0: 31.85, x1: 10.64, y1: 45.2 }, netArea: Math.round(X04_ROOMS.reduce((a, r) => a + r.area, 0) * 100) / 100, rooms: X04_ROOMS });

/** Espacios de un apto 2xx–7xx cuando su planta es la del Piso 2 (misma área de lámina); si no, null. */
export function p2RoomsFor(aptId: string, area: number): X01Room[] | null {
  const a = APTS_P2.find((q) => q.id.slice(1) === aptId.slice(1));
  if (!a) return null;
  if (Math.abs(area - P2_AREAS[a.id]) < 0.05) return a.rooms;
  // Pisos 3 y 4 (DWG N3/N4: misma planta del Piso 2 salvo el frente parque): 308–310 / 408–410 llevan balcón
  // propio de 1,00 m (hueco de baranda) en vez del balcón corrido del Piso 2 → mismos polígonos, balcón recortado
  const s = aptId.slice(-2);
  const fl = aptId[0];
  if ((fl === "3" || fl === "4") && P34_AREAS[s] !== undefined && Math.abs(area - P34_AREAS[s]) < 0.05) return p34Rooms(a);
  // Pisos 5–7, apto x05: la lámina difiere 0,26 m² del Piso 2, pero los baños y la ropas conservan las mismas caras.
  // x01–x07 de N6/N7 heredan la planta de N5 (y, salvo ese apto, la del Piso 2).
  if ((fl === "5" || fl === "6" || fl === "7") && Math.abs(area - P2_AREAS[a.id]) < 0.5) return a.rooms;
  return null;
}
/** Áreas (hoja DWG) de x08–x10 en los Pisos 3 y 4. */
export const P34_AREAS: Record<string, number> = { "08": 105.6, "09": 105.58, "10": 108.26 };
/** Hueco de baranda de los balcones separados de los Pisos 3/4 (x0, x1; y −0,95 a la cara del muro). */
export const P34_BALCONY_X: Record<string, [number, number]> = { "08": [10.881, 15.096], "09": [16.411, 20.511], "10": [21.61, 25.061] };
const p34Cache = new Map<string, X01Room[]>();
function p34Rooms(a: AptP2): X01Room[] {
  const hit = p34Cache.get(a.id);
  if (hit) return hit;
  const [x0, x1] = P34_BALCONY_X[a.id.slice(-2)];
  const rooms = a.rooms.map((r) => {
    if (r.key !== "balcon") return r;
    const w = Math.round((x1 - x0) * 100) / 100;
    return { ...r, ring: [[x0, 0.01], [x1, 0.01], [x1, -0.95], [x0, -0.95]] as typeof r.ring, w, area: Math.round(w * 0.96 * 100) / 100, sign: { ...r.sign, x: (x0 + x1) / 2 }, label: [(x0 + x1) / 2, -0.47] as typeof r.label };
  });
  p34Cache.set(a.id, rooms);
  return rooms;
}
export const P2_AREAS: Record<string, number> = { "204": 70.24, "205": 66.55, "206": 47.35, "207": 48.68, "208": 106.45, "209": 107.23, "210": 108.15 };
