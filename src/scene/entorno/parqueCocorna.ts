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
import { BASE_X0, BASE_X1 } from "../../site.ts";
import type { Put } from "../core/geometry.ts";
import { buildHitos } from "./hitosParque.ts";
import { KZ, buildKiosco } from "./kiosco.ts";
import { banca, caneca, farol } from "./mobiliario.ts";
import { buildArco, buildCasetas, buildCirculo } from "./casetas.ts";
import { ARBOLES_MATERIALS, arbolTropical, arbolesMaterials, palmaAbanico } from "./arboles.ts";
import {
  JARD_H, PROPS_MATERIALS, PROPS_TILE, camioneta, carroInox, cono, filaMotos, graderio, jardineraElevada, jardineraElevadaRect, letrasCocorna,
  pergolaVerde, posteCisne, propsMaterials, puestoLamina, sillaPlastica, sombrillaVendedor, toldoLona, trampolinRect, trampolinRedondo, vallaBlanca,
} from "./parqueProps.ts";
import { buildCalleComercial } from "./calleComercial.ts";
import { FONDO_MATERIALS, FONDO_TILE, buildFondoCl21, fondoMaterials } from "./fondoCl21.ts";
import { FILA_MATERIALS, FILA_TILE, filaMaterials } from "./filaTexturas.ts";
import { REMATE_MATERIALS, REMATE_TILE, remateMaterials } from "./remateTexturas.ts";
import { FRENTE_MATERIALS, FRENTE_TILE, adoquinPiedra, frenteMaterials, plazaPiedra } from "./frenteTexturas.ts";
import { buildTerreno } from "./montanas.ts";
import {
  BEDS, CURB_UP, ESQ_CL21, FAN_PALM, GRADERIO, KIOSK, L, LETRAS, PEATONAL, PERGOLA, TRAMPOLINES, TREES, TREE_KIND, VENTAS, canvasTexture, freeSpot, motoRows, parkZ, planterR, slab, stZ,
} from "./parqueKit.ts";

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
  ...REMATE_TILE,
  ...FRENTE_TILE,
  ...PROPS_TILE,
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
  ...REMATE_MATERIALS,
  ...FRENTE_MATERIALS,
  ...ARBOLES_MATERIALS,
  ...PROPS_MATERIALS,
];

function hash(n: number) {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function parqueMaterials(): Record<string, THREE.Material> {
  const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

  // (t74) Adoquín de las calles y piso de la plaza: piedra gris irregular (frenteTexturas.ts);
  // la plaza sigue siendo GRIS CLARO (losas de piedra gris claro con juntas).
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
    pkLinea: std("#ddd8cc", 0.95, { transparent: true, opacity: 0.78 }),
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
    ...remateMaterials(),
    ...frenteMaterials(),
    ...arbolesMaterials(),
    ...propsMaterials(),
    // (t74) piedra gris irregular en calles y plaza (Street View 2023/2025 desde la entrada)
    pkAdoquin: adoquinPiedra(),
    pkLadrillo: plazaPiedra(),
  };
}

const PARK_IN = 2.4; // ancho del andén perimetral del parque

/**
 * (t83) Interior y bordes según las fotos de la vuelta al parque: letras COCORNÁ, camas
 * elásticas con valla, graderío, kiosquito de techo verde, puestos de la esquina, conos, filas
 * de motos perpendiculares a los andenes de la Cl. 20 y de la calle occidental, camionetas.
 */
function buildInteriorT83(put: Put) {
  letrasCocorna(put, LETRAS.x, LETRAS.y, parkZ(LETRAS.x) + 0.012, LETRAS.a);
  const T = TRAMPOLINES;
  // (t84) sitio 1: la rectangular, postes amarillos y lona oscura
  trampolinRect(put, T.cuadrado.x, T.cuadrado.y, parkZ(T.cuadrado.x) + 0.012, 0, T.cuadrado.w, T.cuadrado.d, 0, 9, "ppPosteAmarillo", "ppNegro");
  // (t84) sitio 2: redonda de postes rojos con globos y borde rojo, frente a la iglesia
  trampolinRedondo(put, T.redondo.x, T.redondo.y, parkZ(T.redondo.x) + 0.012, T.redondo.R, "ppPosteRojo", "ppGrisPoste", "ppRojoPad", 0, 5, true);
  // (t84) sitio 3: redonda verde oscuro en la esquina −x / −y
  trampolinRedondo(put, T.verde.x, T.verde.y, parkZ(T.verde.x) + 0.012, T.verde.R, "ppVerdeOscuro", "ppVerdeOscuro", "ppVerdePad", 0, 13);
  vallaBlanca(put, T.valla[0], T.valla[1], T.valla[2], T.valla[3], parkZ(T.valla[0]) + 0.012);
  graderio(put, GRADERIO.x0, GRADERIO.x1, GRADERIO.yFront, GRADERIO.yBack, parkZ(GRADERIO.x0) + 0.012);
  pergolaVerde(put, PERGOLA.x, PERGOLA.y, parkZ(PERGOLA.x) + 0.012, PERGOLA.w);
  // puestos de venta en la esquina Cl. 21 / Cra. 20 (borde del parque)
  const V = VENTAS;
  const hv = (x: number) => parkZ(x) + 0.012;
  toldoLona(put, V.x0 + 1.5, V.y0 + 1.5, hv(V.x0 + 1.5), 0, 2.6);
  puestoLamina(put, V.x0 + 4.6, V.y0 + 1.2, hv(V.x0 + 4.6), Math.PI);
  carroInox(put, V.x1 - 0.8, V.y0 + 3.6, hv(V.x1 - 0.8), Math.PI / 2, true);
  carroInox(put, V.x0 + 1.0, V.y1 - 0.6, hv(V.x0 + 1), 0, false);
  sombrillaVendedor(put, V.x0 + 3.6, V.y1 - 1.0, hv(V.x0 + 3.6), 1.15, "ppSombAzul", "ppSombAzul");
  sombrillaVendedor(put, V.x1 - 1.1, V.y1 - 0.9, hv(V.x1 - 1.1), 1.1, "ppSombRoja", "ppSombBlanca");
  sillaPlastica(put, V.x0 + 3.0, V.y1 - 1.5, hv(V.x0 + 3), 0.4);
  sillaPlastica(put, V.x0 + 4.3, V.y1 - 1.4, hv(V.x0 + 4.3), 2.6);
  sillaPlastica(put, V.x1 - 1.8, V.y1 - 1.6, hv(V.x1 - 1.8), -0.6);
  sillaPlastica(put, V.x1 - 0.5, V.y1 - 1.7, hv(V.x1 - 0.5), 3.5, "tPlasticoRojo");
  // conos naranja junto a la iglesia (Cl. 20)
  for (const [x, y] of [[14.6, -57.2], [16.4, -57.4], [18.2, -57.1]]) cono(put, x, y, stZ(x) + 0.005);
  // motos en filas apretadas perpendiculares al andén: Cl. 20 (lado iglesia) y calle occidental
  const rows = motoRows();
  filaMotos(put, rows.sur.map(([x, y]) => [x, y, stZ(x)] as [number, number, number]), Math.PI / 2, 501);
  filaMotos(put, rows.oeste.map(([x, y]) => [x, y, stZ(x)] as [number, number, number]), 0, 733);
  // un par de camionetas blancas
  camioneta(put, L.stX0 + 1.4, -30, stZ(L.stX0 + 1.4), Math.PI / 2);
  camioneta(put, 30, L.stY0 + 1.3, stZ(30), Math.PI, true);
}

/** Ancho del bordillo perimetral del parque (anillo de concreto). */
export const PARK_CURB = 0.25;

/** (t86) Pisos: calles, andenes, bordillos y plaza del parque (auditados sin caras coplanares en verify). */
export function suelosParque(put: Put) {
  const { stX0, stX1, stY0, parkX0, parkX1, parkY0, parkY1, northY, walk } = L;
  // ---- Calles adoquinadas alrededor del parque (la Calle 21 frente a la fachada está en parque.ts)
  slab(put, "pkAdoquin", stX0, stX1, stY0, parkY1, 0, 0.55);
  slab(put, "pkAdoquin", stX0, BASE_X0, parkY1, northY - 0.3, 0, 0.55);
  slab(put, "pkAdoquin", BASE_X1, stX1, parkY1, northY - 0.3, 0, 0.55);
  // bordillo norte de las prolongaciones de la Calle 21 (borde del entorno)
  slab(put, "pkConcreto", stX0 - walk, BASE_X0, northY - 0.3, northY, CURB_UP, 0.7);
  slab(put, "pkConcreto", BASE_X1, PEATONAL.x1, northY - 0.3, northY, CURB_UP, 0.7);
  // andenes exteriores (occidente, oriente frente a la fila de la Cl. 21 y sur frente a la iglesia)
  slab(put, "andenTile", stX0 - walk, stX0, stY0 - walk - 0.5, northY - 0.3, CURB_UP, 0.7);
  // (t86) el andén de la fila de la Cl. 21 termina con bordillo en la calzada que se abre en la
  // esquina de LAS ACACIAS; esa calzada sigue al oriente, libre, con el andén sur delante de la casa 3a
  slab(put, "andenTile", stX1, PEATONAL.rowX, parkY0, northY - 0.3, CURB_UP, 0.7);
  slab(put, "andenTile", PEATONAL.rowX, ESQ_CL21.xAnden, parkY0, ESQ_CL21.yFin, CURB_UP, 0.7);
  slab(put, "pkAdoquin", stX1, ESQ_CL21.xRoad, stY0, parkY0, 0, 0.55);
  slab(put, "andenTile", stX0, ESQ_CL21.xRoad, stY0 - walk - 0.5, stY0, CURB_UP, 0.7);
  // marcas viales blancas desgastadas: ejes discontinuos y flechas
  for (let y = stY0 + 2; y < parkY1 - 2; y += 3.2) {
    slab(put, "pkLinea", stX0 + 3.95, stX0 + 4.05, y, y + 1.4, 0.008, 0.012);
  }
  for (let x = stX0 + 2; x < ESQ_CL21.xRoad - 3; x += 3.2) slab(put, "pkLinea", x, x + 1.4, stY0 + 3.95, stY0 + 4.05, 0.008, 0.012);
  for (let x = stX0 + 1; x < BASE_X0 - 1.6; x += 3.2) slab(put, "pkLinea", x, x + 1.4, -5.8, -5.7, 0.008, 0.012);
  for (let x = BASE_X1 + 1; x < stX1 - 1.6; x += 3.2) slab(put, "pkLinea", x, x + 1.4, -5.8, -5.7, 0.008, 0.012);
  arrow(put, stX0 + 2, -22, -1);
  arrow(put, stX0 + 6, -46, 1);

  // ---- Plazoleta del parque: losa gris claro, bordillo perimetral y senderos en concreto claro.
  // (t86) Sin caras coplanares en el borde: antes la losa de la plaza y el bordillo de concreto
  // compartían la cara vertical frente a la calle (y = parkY1) y las franjas de concreto compartían
  // con la losa las caras de los costados y del borde sur: dos materiales en el mismo plano
  // parpadeaban (z-fighting) al mover la cámara a lo largo de las casetas. Ahora el bordillo es un
  // anillo de 0.25 m en los cuatro lados, la losa queda dentro del anillo y las franjas arrancan en
  // la cara interior del bordillo; cada cara visible del borde pertenece a un solo material.
  const CB = PARK_CURB;
  slab(put, "pkLadrillo", parkX0 + CB, parkX1 - CB, parkY0 + CB, parkY1 - CB, CURB_UP, 0.6);
  slab(put, "pkConcreto", parkX0, parkX1, parkY1 - CB, parkY1, CURB_UP + 0.02, 0.62);
  slab(put, "pkConcreto", parkX0, parkX1, parkY0, parkY0 + CB, CURB_UP + 0.02, 0.62);
  slab(put, "pkConcreto", parkX0, parkX0 + CB, parkY0 + CB, parkY1 - CB, CURB_UP + 0.02, 0.62);
  slab(put, "pkConcreto", parkX1 - CB, parkX1, parkY0 + CB, parkY1 - CB, CURB_UP + 0.02, 0.62);
  const band = (x0: number, x1: number, y0: number, y1: number) => slab(put, "pkConcreto", x0, x1, y0, y1, CURB_UP + 0.012, 0.05);
  band(parkX0 + CB, parkX1 - CB, parkY1 - PARK_IN, parkY1 - CB);
  band(parkX0 + CB, parkX1 - CB, parkY0 + CB, parkY0 + PARK_IN);
  band(parkX0 + CB, parkX0 + PARK_IN, parkY0 + PARK_IN, parkY1 - PARK_IN);
  band(parkX1 - PARK_IN, parkX1 - CB, parkY0 + PARK_IN, parkY1 - PARK_IN);
  // (t83) senderos en adoquín de arcilla rojo/terracota con bordes de concreto gris
  band(KIOSK.x - 1.5, KIOSK.x + 1.5, parkY0 + PARK_IN, parkY1 - PARK_IN);
  band(parkX0 + PARK_IN, parkX1 - PARK_IN, KIOSK.y - 1.5, KIOSK.y + 1.5);
  const brick = (x0: number, x1: number, y0: number, y1: number) => slab(put, "ppAdoquinRojo", x0, x1, y0, y1, CURB_UP + 0.016, 0.05);
  brick(KIOSK.x - 1.25, KIOSK.x + 1.25, parkY0 + PARK_IN, parkY1 - PARK_IN);
  brick(parkX0 + PARK_IN, parkX1 - PARK_IN, KIOSK.y - 1.25, KIOSK.y + 1.25);
  brick(parkX0 + 0.35, parkX1 - 0.35, parkY0 + 0.35, parkY0 + PARK_IN - 0.35);
  brick(parkX0 + 0.35, parkX0 + PARK_IN - 0.35, parkY0 + PARK_IN - 0.35, parkY1 - PARK_IN + 0.35);
  brick(parkX1 - PARK_IN + 0.35, parkX1 - 0.35, parkY0 + PARK_IN - 0.35, parkY1 - PARK_IN + 0.35);
}

export function buildParqueCocorna(put: Put) {
  const { parkX0, parkX1, parkY0, parkY1 } = L;

  suelosParque(put);

  buildKiosco(put);

  // ---- (t83) Árboles de sombra tropicales procedimentales en jardineras elevadas de ladrillo
  TREES.forEach(([x, y, H, R], i) => {
    const [rx, ry] = planterR(i);
    const h = Math.min(parkZ(x - rx), parkZ(x + rx)) + 0.012;
    const kind = TREE_KIND[i];
    jardineraElevada(put, x, y, h, rx, ry, 300 + i * 17, kind === "aletones" ? 1.7 : 0.9);
    arbolTropical(put, { x, y, g0: h + JARD_H - 0.1, H, R, seed: 17 + i * 101, kind });
  });
  {
    const [x, y, H] = FAN_PALM;
    const h = parkZ(x) + 0.012;
    jardineraElevada(put, x, y, h, 1.35, 1.35, 977, 0.35);
    palmaAbanico(put, x, y, h + JARD_H - 0.1, H, 41);
  }
  // jardineras alargadas de ladrillo con arbustos, cubresuelo y reja
  BEDS.forEach(([x0, y0, x1, y1], i) => jardineraElevadaRect(put, x0, y0, x1, y1, Math.min(parkZ(x0), parkZ(x1)) + 0.012, 300 + i * 13));

  // ---- (t66) Fila de casetas del borde cercano, círculo blanco, arco de microfútbol
  buildCasetas(put);
  buildCirculo(put);
  buildArco(put);
  // (t79) las sombrillas junto al kiosco son solo las 4 de la terraza +x (kiosco.ts)
  buildInteriorT83(put);
  // ---- Calle peatonal oriental: sombrillas y la fila de edificios de 3–5 pisos
  void PEATONAL;
  buildCalleComercial(put);
  // ---- (t68) Fondo de la calle frente al edificio: Cl. 21 y su fila comercial de frente a la cámara
  buildFondoCl21(put);

  // ---- Faroles coloniales, bancas y canecas
  const lamp = (x: number, y: number) => {
    if (freeSpot(x, y, 0.5)) farol(put, x, y, parkZ(x) + 0.012);
  };
  // (t83) postes altos de cuello de cisne en las esquinas y bordes del parque (brazo hacia la calle)
  const cisne = (x: number, y: number, a: number) => {
    if (freeSpot(x, y, 0.4)) posteCisne(put, x, y, parkZ(x) + 0.012, a);
  };
  for (const x of [parkX0 + 0.7, 9, 27, parkX1 - 0.7]) cisne(x, parkY0 + 0.7, -Math.PI / 2);
  for (const y of [-22, -36]) cisne(parkX0 + 0.7, y, Math.PI);
  for (const y of [-20, -46]) cisne(parkX1 - 0.7, y, 0);
  cisne(parkX0 + 0.7, parkY1 - 0.7, Math.PI);
  cisne(parkX1 - 0.7, parkY1 - 0.7, 0);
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
