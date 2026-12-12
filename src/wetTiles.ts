/**
 * Cerámica de piso ortogonal (Luisa 11-dic-2026, Apto 206: «ese piso»). Los polígonos de espacio de los aptos
 * x01–x10 siguen las caras de muro del DWG (medianeras y fachadas inclinadas → escalones de 2 cm) y, en los
 * espacios abiertos, el reparto por recorrido dejaba cortes a 45° en la cerámica de la cocina. Aquí cada
 * espacio húmedo lleva su cerámica en rectángulos de bordes 100 % horizontales/verticales:
 *  - muro inclinado: el borde va por la línea media del escalonado (≤ 2–9 cm bajo el guardaescoba / el muro);
 *  - cocina abierta: el borde se alinea con el fin del mesón, la cara de un muro o el paso al hall.
 * Claves: sufijo del apto ("01".."10") → key del espacio → anillos. Lo que no está aquí usa su anillo tal cual.
 */
type Pt = [number, number];
const R = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// fix3 (Luisa 11-dic-2026): baños a ras de todos los muros (0 astillas de madera; scripts/audit-bath-tiles-p2.ts)
export const WET_TILES: Record<string, Record<string, Pt[][]>> = {
  "01": {
    banoS: [R(23.455, 30.959, 25.73, 32.259)],
    banoP: [R(23.455, 32.38, 25.765, 33.579)],
    cocina: [[[21.71, 39.739], [25.933, 39.739], [25.933, 41.239], [24.833, 41.239], [24.833, 41.539], [21.71, 41.539]]],
    ropas: [R(24.953, 41.359, 25.974, 43.258)],
  },
  "05": {
    zona_de_ropas: [[[1.078, 41.459], [2.198, 41.459], [2.198, 43.259], [1.458, 43.259], [1.458, 43.399], [1.078, 43.399]]],
    bano: [R(0.818, 39.139, 2.198, 41.339)],
    bano_principal: [[[0.198, 30.879], [1.498, 30.879], [1.498, 33.617], [0.358, 33.617], [0.358, 33.2], [0.198, 33.2]]],
  },
  "06": {
    zona_de_ropas: [R(3.026, 24.416, 4.126, 26.816)],
    bano_social: [R(4.006, 26.916, 6.046, 28.056)],
    bano_principal: [R(7.986, 26.916, 10.006, 28.056)],
    // cocina en L: franja del mesón (desde su extremo x 6,79) + zona de acceso hasta la cara del muro x 7,886
    cocina: [[[6.79, 29.296], [7.886, 29.296], [7.886, 28.176], [10.006, 28.176], [10.006, 30.736], [6.79, 30.736]]],
  },
  "07": {
    bano_social: [R(3.808, 20.459, 5.848, 21.599)],
    bano_principal: [[[6.988, 20.179], [7.888, 20.179], [7.888, 20.459], [10.008, 20.459], [10.008, 21.599], [6.988, 21.599]]],
    cocina: [[[6.79, 22.799], [7.908, 22.799], [7.908, 21.719], [10.008, 21.719], [10.008, 24.279], [6.79, 24.279]]],
    zona_de_ropas: [R(2.788, 17.919, 3.928, 20.359)],
  },
  "08": {
    // cocina lineal contra la fachada occidental: hasta la línea del muro del baño social (x 11,712); el hall queda en madera
    cocina: [R(10.07, 4.72, 11.712, 10.419)],
    // baño cerrado (puerta en y 7,96 entre x 14,90 y 15,72); el vestíbulo bajo y 7,90 es de la habitación principal
    bano_principal: [R(13.401, 8.03, 15.721, 9.33)],
    zona_de_ropas: [R(10.24, 13.059, 11.592, 16.07)],
    bano_social: [R(10.14, 10.539, 11.59, 12.939)],
  },
  "09": {
    cocina: [R(15.856, 4.72, 17.381, 10.419)],
    zona_de_ropas: [R(15.856, 13.05, 17.256, 16.07)],
  },
  "10": {
    // cocina: desde la cara oriental del muro del estudio (x 23,311) hasta el mesón oriental, de y 6,00 al muro y 9,643
    cocina: [R(23.311, 6.0, 26.092, 9.643)],
    zona_de_ropas: [R(23.43, 9.77, 25.33, 11.35)],
  },
};

/** Anillos de cerámica de un espacio húmedo (apto «x06», «206», «06»…). */
export function wetRings(aptId: string, r: { key: string; ring: Pt[] }): Pt[][] {
  return WET_TILES[aptId.slice(-2)]?.[r.key] ?? [r.ring];
}

/**
 * Baños y ropas de 508–510 en las caras reales de N5 (el Piso 2 no coincide: la fachada está en y = 3,30).
 * Cada rectángulo es la cara interior del muro, así la ducha queda cubierta y el hall sigue en madera.
 */
export const P5_BATHS: Record<string, Pt[][]> = {
  "08": [R(13.412, 9.72, 15.711, 10.92), R(10.276, 11.139, 11.592, 13.439)],
  "09": [R(19.261, 9.72, 21.561, 10.92), R(15.862, 11.139, 17.262, 13.439)],
  "10": [R(22.931, 13.584, 24.231, 15.884), R(21.711, 19.914, 24.014, 21.309)],
};
export const P5_LAUNDRY: Record<string, Pt[][]> = {
  "08": [R(10.276, 13.559, 11.592, 16.13)],
  "09": [R(15.862, 13.559, 17.261, 16.13)],
  "10": [R(23.431, 9.763, 25.331, 11.354)],
};

/**
 * Baños de 608–610 / 708–710 en las caras de N6/N7.
 * El baño principal de x08/x09 sube 0,40 m respecto a N5; el social y el de x10 no se mueven.
 * El balcón (y 3,48–4,52) queda en baldosa, sin madera y sin cruzar la fachada (y = 4,56).
 */
export const N6_BATHS: Record<string, Pt[][]> = {
  "08": [R(13.412, 10.12, 15.711, 11.32), R(10.276, 11.139, 11.592, 13.439)],
  "09": [R(19.261, 10.12, 21.561, 11.32), R(15.862, 11.139, 17.262, 13.439)],
  "10": [R(22.931, 13.584, 24.231, 15.884), R(21.711, 19.914, 24.014, 21.309)],
};
export const N6_LAUNDRY: Record<string, Pt[][]> = P5_LAUNDRY;
export const N6_BALCONY: Pt[][] = [R(10.05, 3.48, 15.65, 4.52), R(15.95, 3.48, 21.48, 4.52), R(21.78, 3.48, 25.22, 4.52)];
