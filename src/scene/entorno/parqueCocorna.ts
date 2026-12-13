/**
 * Parque Principal de Cocorná recreado al frente de Edificio Parque (t63, fotos de Street View
 * @6.05787,−75.18536 mirando al sur desde los balcones). Regla del cliente: CERO casas, locales o
 * edificaciones vecinas a los costados del edificio; todo lo recreado está al frente:
 *  - Calle 21 en adoquín de concreto claro (la franja frente a la fachada está en
 *    fachadas/parque.ts; aquí sus prolongaciones), Carrera 20 al oriente, Calle 20 al sur y la
 *    calle occidental, con bordillos y marcas viales blancas desgastadas.
 *  - (t66, foto aérea desde el techo) El parque: plaza en adoquín/losa GRIS CLARO con juntas
 *    sutiles, fila de 10 casetas de techo rojo en el borde cercano (casetas.ts), kiosco octogonal
 *    de dos pisos a la izquierda del centro (kiosco.ts), círculo blanco pintado y arco de
 *    microfútbol a la izquierda, ceibas/samanes y palmas en la mitad derecha, jardineras con la
 *    reja verde baja, faroles, bancas, canecas y motos parqueadas junto a la calle de la iglesia.
 *  - Izquierda: calle peatonal con dos filas de sombrillas y la fila de edificios de 3–5 pisos
 *    (calleComercial.ts).
 *  - Al fondo, de frente a la fachada: iglesia con coloniales a su derecha, Casa de la Cultura en
 *    la esquina del fondo izquierdo y el edificio amarillo al fondo derecho (hitosParque.ts).
 *  - Lomas y montañas verdes en el horizonte (montanas.ts).
 * Las piezas van por material a `put` sin prefijo de nivel: quedan en el grupo del entorno, que
 * los cortes de sótano ocultan igual que el terreno.
 */
import * as THREE from "three";
import { BASE_X0, BASE_X1 } from "../../site";
import type { Put } from "../core/geometry.ts";
import { buildHitos } from "./hitosParque.ts";
import { KZ, buildKiosco } from "./kiosco.ts";
import { arbol, banca, caneca, farol, jardineraCircular, jardineraRect, palma } from "./mobiliario.ts";
import { buildArco, buildCasetas, buildCirculo, cafeCuadrada, moto } from "./casetas.ts";
import { buildCalleComercial } from "./calleComercial.ts";
import { FONDO_MATERIALS, FONDO_TILE, buildFondoCl21, fondoMaterials } from "./fondoCl21.ts";
import { FILA_MATERIALS, FILA_TILE, filaMaterials } from "./filaTexturas.ts";
import { buildTerreno } from "./montanas.ts";
import { BEDS, CURB_UP, FACADE_CX, KIOSK, L, PALMS, PEATONAL, TREES, canvasTexture, freeSpot, parkZ, slab, stZ } from "./parqueKit.ts";

export { KZ };

/** Texture tile size (m per repeat) of the park materials (world-space box UVs). */
export const PK_TILE: Record<string, number | [number, number]> = {
  pkAdoquin: 2.56,
  pkLadrillo: 2.56,
  pkTeja: [1.2, 1.2],
  pkTejaGris: [1.2, 1.2],
  pkLadrilloMuro: [1.0, 0.5],
  pkConcreto: 2.4,
  ...FONDO_TILE,
  ...FILA_TILE,
};

/** Park materials never cast sun shadows (the sun frustum is the building's; keeps the facade lit). */
export const PK_SHADOWLESS = [
  "pkAdoquin", "pkLinea", "pkLadrillo", "pkConcreto", "pkPiedra", "pkPiedraClara", "pkBlanco", "pkMadera", "pkMaderaClara",
  "pkTeja", "pkTejaGris", "pkInterior", "pkVidrioOscuro", "pkReja", "pkHierro", "pkLadrilloMuro", "pkTronco", "pkTroncoPalma",
  "pkHoja1", "pkHoja2", "pkHoja3", "pkPalma", "pkArbusto", "pkFlor", "pkSombBlanca", "pkSombVerde", "pkTerreno", "pkTierra",
  "pkMural", "pkReloj", "pkTerracota", "pkCesped",
  "pkCasetaCrema", "pkCasetaMadera", "pkPersiana", "pkPintura", "pkMalla", "pkMotoRoja", "pkMotoAzul", "pkRojoColonial",
  "pkAmarillo", "pkCremaFachada", "pkGris", "pkGrisClaro", "pkCupula", "pkLetrero1", "pkLetrero2", "pkLetrero3",
  ...FONDO_MATERIALS,
  ...FILA_MATERIALS,
];

function hash(n: number) {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function parqueMaterials(): Record<string, THREE.Material> {
  const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

  // Adoquín de concreto claro (0.20 x 0.10 m, trabado), beige / gris cálido con juntas sutiles.
  const adoquin = canvasTexture(512, 512, (g) => {
    g.fillStyle = "#9c9384";
    g.fillRect(0, 0, 512, 512);
    const bw = 40;
    const bh = 20;
    for (let row = 0; row < 512 / bh + 1; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let col = -1; col < 512 / bw + 1; col++) {
        const n = hash(row * 131 + col * 17);
        const v = 186 + Math.floor(n * 30);
        g.fillStyle = "rgb(" + v + "," + (v - 7) + "," + (v - 19) + ")";
        g.fillRect(col * bw + off + 1.5, row * bh + 1.5, bw - 3, bh - 3);
        g.fillStyle = "rgba(255,255,255,0.07)";
        g.fillRect(col * bw + off + 1.5, row * bh + 1.5, bw - 3, 2);
        g.fillStyle = "rgba(0,0,0,0.05)";
        g.fillRect(col * bw + off + 1.5, row * bh + bh - 3.5, bw - 3, 2);
      }
    }
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = "rgba(70,62,52," + (hash(i + 7) * 0.12).toFixed(3) + ")";
      g.fillRect(hash(i + 1) * 512, hash(i + 2) * 512, 1.5, 1.5);
    }
  });
  // (t66) Piso de la plaza: losa / adoquín de concreto GRIS CLARO (0.40 x 0.40 m) con juntas sutiles.
  const ladrillo = canvasTexture(512, 512, (g) => {
    g.fillStyle = "#a9aaa6";
    g.fillRect(0, 0, 512, 512);
    const c = 64;
    for (let r = 0; r < 8; r++) {
      for (let k = 0; k < 8; k++) {
        const n = hash(r * 97 + k * 13);
        const v = 196 + Math.floor(n * 18);
        g.fillStyle = "rgb(" + v + "," + v + "," + (v - 4) + ")";
        g.fillRect(k * c + 1.5, r * c + 1.5, c - 3, c - 3);
      }
    }
    for (let i = 0; i < 2000; i++) {
      g.fillStyle = "rgba(70,70,66," + (hash(i + 3) * 0.1).toFixed(3) + ")";
      g.fillRect(hash(i + 11) * 512, hash(i + 12) * 512, 1.6, 1.6);
    }
  });
  // Teja de barro: canales verticales con hiladas.
  const teja = (base: [number, number, number]) =>
    canvasTexture(256, 256, (g) => {
      g.fillStyle = "rgb(" + base.map((v) => Math.floor(v * 0.6)).join(",") + ")";
      g.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const n = 0.85 + hash(row * 19 + col * 7) * 0.25;
          const x = col * 32 + (row % 2 ? 16 : 0);
          const grd = g.createLinearGradient(x, 0, x + 32, 0);
          const cc = (k: number) => "rgb(" + base.map((v) => Math.min(255, Math.floor(v * n * k))).join(",") + ")";
          grd.addColorStop(0, cc(0.7));
          grd.addColorStop(0.5, cc(1.08));
          grd.addColorStop(1, cc(0.7));
          g.fillStyle = grd;
          g.fillRect(x - 32, row * 32, 30, 30);
          g.fillRect(x, row * 32, 30, 30);
          g.fillRect(x + 32, row * 32, 30, 30);
        }
      }
    });
  const ladrilloMuro = canvasTexture(256, 128, (g) => {
    g.fillStyle = "#cdbfae";
    g.fillRect(0, 0, 256, 128);
    for (let r = 0; r < 8; r++) {
      for (let k = -1; k < 5; k++) {
        const n = hash(r * 41 + k * 3);
        const R = 150 + Math.floor(n * 40);
        g.fillStyle = "rgb(" + R + "," + Math.floor(R * 0.5) + "," + Math.floor(R * 0.34) + ")";
        g.fillRect(k * 64 + (r % 2 ? 32 : 0) + 2, r * 16 + 2, 60, 12);
      }
    }
  });
  // Mural vertical de colores de la Casa de la Cultura (composición abstracta).
  const mural = canvasTexture(256, 768, (g) => {
    const bands = ["#e8b33a", "#d9572b", "#2d8f8a", "#3b5fa8", "#7fb446", "#c2427a", "#f0d27a"];
    g.fillStyle = "#f3e7cf";
    g.fillRect(0, 0, 256, 768);
    for (let i = 0; i < 14; i++) {
      g.fillStyle = bands[i % bands.length];
      g.beginPath();
      const y = i * 58;
      g.moveTo(0, y);
      g.bezierCurveTo(90, y - 40, 170, y + 60, 256, y + 10);
      g.lineTo(256, y + 52);
      g.bezierCurveTo(170, y + 100, 90, y + 10, 0, y + 46);
      g.closePath();
      g.fill();
    }
    for (let i = 0; i < 22; i++) {
      g.fillStyle = bands[(i * 3) % bands.length];
      g.beginPath();
      g.arc(hash(i) * 256, hash(i + 40) * 768, 10 + hash(i + 80) * 28, 0, Math.PI * 2);
      g.fill();
    }
    // figura central (sol / flor de Cocorná)
    g.fillStyle = "#f6c945";
    g.beginPath();
    g.arc(128, 250, 54, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#d9572b";
    g.lineWidth = 8;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * 62, 250 + Math.sin(a) * 62);
      g.lineTo(128 + Math.cos(a) * 92, 250 + Math.sin(a) * 92);
      g.stroke();
    }
    g.fillStyle = "#2d6b3a";
    g.beginPath();
    g.moveTo(40, 768);
    g.lineTo(128, 520);
    g.lineTo(216, 768);
    g.closePath();
    g.fill();
  });
  // Reloj de la torre: esfera blanca, marcas y agujas (simétrico, sin números).
  const reloj = canvasTexture(256, 256, (g) => {
    g.fillStyle = "#f8f5ee";
    g.beginPath();
    g.arc(128, 128, 126, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#1e1e1e";
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2;
      const big = k % 5 === 0;
      g.lineWidth = big ? 7 : 2.5;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * (big ? 92 : 104), 128 + Math.sin(a) * (big ? 92 : 104));
      g.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
      g.stroke();
    }
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(128, 128);
    g.lineTo(128, 52);
    g.stroke();
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(128, 128);
    g.lineTo(80, 150);
    g.stroke();
  });

  const terreno = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, fog: false });
  return {
    pkAdoquin: std("#ffffff", 0.9, { map: adoquin }),
    pkLinea: std("#ddd8cc", 0.95, { transparent: true, opacity: 0.78 }),
    pkLadrillo: std("#ffffff", 0.88, { map: ladrillo }),
    pkConcreto: std("#d5cfc3", 0.86),
    pkPiedra: std("#a8927a", 0.85),
    pkPiedraClara: std("#d9ccb6", 0.8),
    pkBlanco: std("#f1eee7", 0.82),
    pkMadera: std("#4a2e1e", 0.62),
    pkMaderaClara: std("#6b4a33", 0.66),
    pkTeja: std("#ffffff", 0.78, { map: teja([196, 104, 62]) }),
    pkTejaGris: std("#ffffff", 0.6, { map: teja([150, 154, 160]) }),
    pkInterior: std("#2b231e", 0.92),
    pkVidrioOscuro: std("#2a3235", 0.18, { metalness: 0.35 }),
    pkReja: std("#2f6a3e", 0.45, { metalness: 0.35 }),
    pkHierro: std("#1c1c1c", 0.5, { metalness: 0.4 }),
    pkLadrilloMuro: std("#ffffff", 0.88, { map: ladrilloMuro }),
    pkTronco: std("#6e6255", 0.95),
    pkTroncoPalma: std("#8a7c68", 0.95),
    pkHoja1: std("#3a5a2b", 0.85),
    pkHoja2: std("#507436", 0.85),
    pkHoja3: std("#6c7c39", 0.85),
    pkPalma: std("#4f7c35", 0.8, { side: THREE.DoubleSide }),
    pkArbusto: std("#3d6a33", 0.88),
    pkFlor: std("#d8507a", 0.8),
    pkSombBlanca: std("#f4f1ea", 0.8, { side: THREE.DoubleSide }),
    pkSombVerde: std("#cfe5c4", 0.8, { side: THREE.DoubleSide }),
    pkTerreno: terreno,
    pkTierra: std("#6d5a45", 1, { side: THREE.DoubleSide }),
    pkMural: std("#ffffff", 0.75, { map: mural }),
    pkReloj: std("#ffffff", 0.6, { map: reloj }),
    pkTerracota: std("#b25d3c", 0.85),
    pkCesped: std("#5d7c3a", 0.95),
    pkCasetaCrema: std("#e3d6b6", 0.85),
    pkCasetaMadera: std("#c9a77a", 0.8),
    pkPersiana: std("#b9bcbd", 0.55, { metalness: 0.3 }),
    pkPintura: std("#f4f4f0", 0.7, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    pkMalla: std("#f0f0f0", 0.8, { transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }),
    pkMotoRoja: std("#a3201d", 0.4, { metalness: 0.3 }),
    pkMotoAzul: std("#1f3f8a", 0.4, { metalness: 0.3 }),
    pkRojoColonial: std("#9e2a22", 0.6),
    pkAmarillo: std("#e3c35a", 0.85),
    pkCremaFachada: std("#eadfc6", 0.85),
    pkGris: std("#8f908c", 0.8),
    pkGrisClaro: std("#b8b8b2", 0.8),
    pkCupula: std("#e9e6df", 0.6),
    pkLetrero1: std("#1f6f45", 0.6),
    pkLetrero2: std("#c23a2a", 0.6),
    pkLetrero3: std("#2b4f93", 0.6),
    ...fondoMaterials(),
    ...filaMaterials(),
  };
}

const PARK_IN = 2.4; // ancho del andén perimetral del parque

export function buildParqueCocorna(put: Put) {
  const { stX0, stX1, stY0, parkX0, parkX1, parkY0, parkY1, northY, walk } = L;

  // ---- Calles adoquinadas alrededor del parque (la Calle 21 frente a la fachada está en parque.ts)
  slab(put, "pkAdoquin", stX0, stX1, stY0, parkY1, 0, 0.55);
  slab(put, "pkAdoquin", stX0, BASE_X0, parkY1, northY, 0, 0.55);
  slab(put, "pkAdoquin", BASE_X1, stX1, parkY1, northY, 0, 0.55);
  // bordillo norte de las prolongaciones de la Calle 21 (borde del entorno)
  slab(put, "pkConcreto", stX0 - walk, BASE_X0, northY - 0.3, northY, CURB_UP, 0.7);
  slab(put, "pkConcreto", BASE_X1, PEATONAL.x1, northY - 0.3, northY, CURB_UP, 0.7);
  // andenes exteriores (oriente frente a la iglesia, sur frente a la Casa de la Cultura, occidente)
  slab(put, "andenTile", stX0 - walk, stX0, stY0 - walk - 0.5, northY - 0.3, CURB_UP, 0.7);
  slab(put, "andenTile", stX1, PEATONAL.rowX, stY0 - walk - 0.5, northY - 0.3, CURB_UP, 0.7);
  slab(put, "andenTile", stX0, stX1, stY0 - walk - 0.5, stY0, CURB_UP, 0.7);
  // marcas viales blancas desgastadas: ejes discontinuos y flechas
  for (let y = stY0 + 2; y < parkY1 - 2; y += 3.2) {
    slab(put, "pkLinea", stX0 + 3.95, stX0 + 4.05, y, y + 1.4, 0.008, 0.012);
  }
  for (let x = stX0 + 2; x < stX1 - 3; x += 3.2) slab(put, "pkLinea", x, x + 1.4, stY0 + 3.95, stY0 + 4.05, 0.008, 0.012);
  for (let x = stX0 + 1; x < BASE_X0 - 1.6; x += 3.2) slab(put, "pkLinea", x, x + 1.4, -5.8, -5.7, 0.008, 0.012);
  for (let x = BASE_X1 + 1; x < stX1 - 1.6; x += 3.2) slab(put, "pkLinea", x, x + 1.4, -5.8, -5.7, 0.008, 0.012);
  arrow(put, stX0 + 2, -22, -1);
  arrow(put, stX0 + 6, -46, 1);

  // ---- Plazoleta del parque: losa gris claro, andén perimetral y senderos en concreto claro
  slab(put, "pkLadrillo", parkX0, parkX1, parkY0, parkY1, CURB_UP, 0.6);
  slab(put, "pkConcreto", parkX0 - 0.02, parkX1 + 0.02, parkY1 - 0.25, parkY1, CURB_UP + 0.02, 0.6);
  const band = (x0: number, x1: number, y0: number, y1: number) => slab(put, "pkConcreto", x0, x1, y0, y1, CURB_UP + 0.012, 0.05);
  band(parkX0, parkX1, parkY1 - PARK_IN, parkY1 - 0.25);
  band(parkX0, parkX1, parkY0, parkY0 + PARK_IN);
  band(parkX0, parkX0 + PARK_IN, parkY0 + PARK_IN, parkY1 - PARK_IN);
  band(parkX1 - PARK_IN, parkX1, parkY0 + PARK_IN, parkY1 - PARK_IN);
  band(KIOSK.x - 1.5, KIOSK.x + 1.5, parkY0 + PARK_IN, parkY1 - PARK_IN);
  band(parkX0 + PARK_IN, parkX1 - PARK_IN, KIOSK.y - 1.5, KIOSK.y + 1.5);

  buildKiosco(put);

  // ---- Árboles gigantes en jardineras circulares con reja verde
  TREES.forEach(([x, y, H, R], i) => {
    const r = Math.min(3.8, Math.max(2.6, R * 0.42));
    const h = Math.min(parkZ(x - r), parkZ(x + r));
    jardineraCircular(put, x, y, h, r);
    arbol(put, x, y, h + 0.36, H, R, 17 + i * 101);
  });
  PALMS.forEach(([x, y, H], i) => {
    const h = Math.min(parkZ(x - 1.2), parkZ(x + 1.2));
    jardineraCircular(put, x, y, h, 1.2);
    palma(put, x, y, h + 0.36, H, 5 + i * 37);
  });
  // jardineras rectangulares con arbustos y reja
  BEDS.forEach(([x0, y0, x1, y1], i) => jardineraRect(put, x0, y0, x1, y1, Math.min(parkZ(x0), parkZ(x1)), 300 + i * 13));

  // ---- (t66) Fila de casetas del borde cercano, círculo blanco, arco de microfútbol
  buildCasetas(put);
  buildCirculo(put);
  buildArco(put);
  // mesas con sombrilla junto al kiosco (cafetería) del lado de la plaza
  for (const [dx, dy, v] of [[-10.5, 3.5, true], [-10.5, -3.5, false], [3.5, 10.6, true]] as const) {
    const x = KIOSK.x + dx;
    const y = KIOSK.y + dy;
    if (freeSpot(x, y, 1.6)) cafeCuadrada(put, x, y, parkZ(x) + 0.012, 0, v);
  }
  // motos parqueadas en fila en el borde del parque junto a la calle de la iglesia (Cra. 20)
  for (let i = 0; i < 14; i++) {
    const x = FACADE_CX - 13 + i * 1.15 + (i > 6 ? 4 : 0);
    moto(put, x, L.parkY0 - 1.3, stZ(x), Math.PI / 2 + (i % 2 ? 0.08 : -0.06), i);
  }
  // ---- Calle peatonal oriental: sombrillas y la fila de edificios de 3–5 pisos
  void PEATONAL;
  buildCalleComercial(put);
  // ---- (t68) Fondo de la calle frente al edificio: Cl. 21 y su fila comercial de frente a la cámara
  buildFondoCl21(put);

  // ---- Faroles coloniales, bancas y canecas
  const lamp = (x: number, y: number) => {
    if (freeSpot(x, y, 0.5)) farol(put, x, y, parkZ(x) + 0.012);
  };
  for (let x = parkX0 + 3; x <= parkX1 - 2; x += 8) {
    lamp(x, parkY1 - 0.9);
    lamp(x, parkY0 + 0.9);
  }
  for (let y = parkY0 + 9; y <= parkY1 - 6; y += 9) {
    lamp(parkX0 + 0.9, y);
    lamp(parkX1 - 0.9, y);
  }
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) lamp(KIOSK.x + 10 * Math.cos(a), KIOSK.y + 10 * Math.sin(a));
  const benches: Array<[number, number, number]> = [
    [KIOSK.x - 2.6, KIOSK.y + 11.6, Math.PI],
    [KIOSK.x + 2.6, KIOSK.y - 11.6, 0],
    [KIOSK.x + 11.6, KIOSK.y - 4.6, Math.PI / 2],
    [-11.6, -20, -Math.PI / 2],
    [-11.6, -40, -Math.PI / 2],
    [8, -42, 0],
    [16, -30, Math.PI / 2],
    [28, -44, 0],
    [40.5, -34, Math.PI],
    [-2, -52.4, 0],
  ];
  for (const [x, y, a] of benches) if (freeSpot(x, y, 1.0)) banca(put, x, y, parkZ(x) + 0.012, a);
  for (const [x, y] of [[KIOSK.x + 3.2, KIOSK.y + 11.4], [-1, -13.2], [36, -13.2], [KIOSK.x - 11.4, KIOSK.y - 3.6], [10, -52.6]]) if (freeSpot(x, y, 0.3)) caneca(put, x, y, parkZ(x) + 0.012);

  // ---- Hitos lejanos y montañas
  buildHitos(put);
  buildTerreno(put);
}

/** Flecha vial blanca desgastada (dir = +1 hacia el norte, −1 hacia el sur). */
function arrow(put: Put, x: number, y: number, dir: 1 | -1) {
  const h = stZ(x) + 0.008;
  const s = new THREE.Shape();
  const pts: Array<[number, number]> = [
    [-0.12, 0],
    [0.12, 0],
    [0.12, 2.2],
    [0.42, 2.2],
    [0, 3.4],
    [-0.42, 2.2],
    [-0.12, 2.2],
  ];
  s.moveTo(x + pts[0][0], y + dir * pts[0][1]);
  for (const [px, py] of pts.slice(1)) s.lineTo(x + px, y + dir * py);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  g.translate(0, h + 0.012, 0);
  put("pkLinea", g);
}
