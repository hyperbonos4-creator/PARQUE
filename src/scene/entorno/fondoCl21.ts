/**
 * (t68) Fondo de la calle frente a Edificio Parque (Street View "Granada-Cocorná" mirando a lo
 * largo de la calle, hacia el oriente): la calle remata contra la Cl. 21, que la cruza, y del
 * otro lado una fila de edificios comerciales de 3–5 pisos DE FRENTE a la cámara (cara −x).
 * De izquierda a derecha (norte → sur) como se ven desde nuestra calle:
 *  1. blanco con balcones de madera oscura y letrero vertical "…XICRED";
 *  2. blanco de 4 pisos con barandas de balcón arcoíris, franjas de mosaico bajo las losas,
 *     persiana azul en el primer piso y pérgola de madera en la terraza;
 *  3. central, blanco de 3 pisos, techo a dos aguas con vigas de madera café a la vista,
 *     baranda negra, pendón negro vertical "PLANEX", pendón "CASCADAS" con foto y primer piso de
 *     ladrillo con el letrero "EL TRAPICHE";
 *  4. color arena de 4 pisos con terraza, logo "M" y letrero rojo "RESTAURANTE SAZÓN CASERO VENUS";
 *  5. blanco con letrero verde "RESTAURANTE".
 * Delante: mesas de madera con sombrillas cuadradas blancas, materas cuadradas de concreto
 * pintadas con murales (azul, verde, rojo) con palmas y plantas, motos y carros parqueados.
 * Todo queda al otro lado de la Cl. 21 (x ≥ PEATONAL.rowX): ninguna edificación toca los costados del
 * edificio; entre él y la Cl. 21 solo hay andén / plazoleta abierta.
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { BASE_X1 } from "../../site";
import { bloque } from "./calleComercial.ts";
import { cafeCuadrada, moto } from "./casetas.ts";
import { palma } from "./mobiliario.ts";
import { CURB_UP, FONDO, L, PEATONAL, alongY, box, canvasTexture, clump, parkZ, placer, slab } from "./parqueKit.ts";

const LENS = FONDO.lens;

// ---------------------------------------------------------------- materiales (texturas de canvas)
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const sign = (w: number, h: number, draw: Draw) => {
  const t = canvasTexture(w, h, (g) => draw(g, w, h));
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0 });
};
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, color: string, weight = "bold", font = "Arial, Helvetica, sans-serif") => {
  g.fillStyle = color;
  g.font = weight + " " + px + "px " + font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y);
};

export function fondoMaterials(): Record<string, THREE.Material> {
  const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const rainbow = ["#e53b2f", "#f28c1c", "#f5d327", "#3fae49", "#2f7fd1", "#7a4bb3"];
  const out: Record<string, THREE.Material> = {
    pkArena: std("#c9a77c", 0.85),
    pkPersianaAzul: std("#2d5fa8", 0.5, { metalness: 0.25 }),
    pkRojoBal: std("#b3262a", 0.55),
    pkCarro1: std("#c9ccd1", 0.35, { metalness: 0.4 }),
    pkCarro2: std("#7d1d22", 0.35, { metalness: 0.4 }),
    pkTierraMatera: std("#4a3a2a", 1),
    // lámina de zinc ondulada pintada de rojo (techos de las casetas)
    pkLaminaRoja: new THREE.MeshStandardMaterial({
      roughness: 0.5,
      metalness: 0.2,
      map: canvasTexture(128, 32, (g) => {
        for (let x = 0; x < 128; x++) {
          const v = 0.72 + 0.28 * Math.cos((x / 128) * Math.PI * 2 * 8);
          g.fillStyle = "rgb(" + Math.floor(186 * v) + "," + Math.floor(48 * v) + "," + Math.floor(38 * v) + ")";
          g.fillRect(x, 0, 1, 32);
        }
      }),
    }),
    // franja de mosaico de colores bajo las losas del edificio 2
    pkMosaico: new THREE.MeshStandardMaterial({
      roughness: 0.4,
      map: canvasTexture(256, 32, (g) => {
        for (let i = 0; i < 32; i++)
          for (let j = 0; j < 4; j++) {
            g.fillStyle = rainbow[(i * 7 + j * 3) % 6];
            g.fillRect(i * 8 + 0.5, j * 8 + 0.5, 7, 7);
          }
      }),
    }),
    // materas cuadradas de concreto pintadas con murales
    pkMateraMural: new THREE.MeshStandardMaterial({
      roughness: 0.8,
      map: canvasTexture(256, 256, (g) => {
        const cols = ["#2f6fc2", "#3c9c4a", "#d23c2e", "#f2c230", "#ffffff", "#1d3f8a"];
        g.fillStyle = "#2f6fc2";
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 9; i++) {
          g.fillStyle = cols[i % cols.length];
          g.beginPath();
          g.arc(((i * 97) % 256), ((i * 61) % 256), 30 + (i % 3) * 18, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#3c9c4a";
        g.beginPath();
        g.moveTo(0, 256);
        g.bezierCurveTo(60, 150, 140, 220, 256, 140);
        g.lineTo(256, 256);
        g.fill();
        g.strokeStyle = "#ffffff";
        g.lineWidth = 6;
        g.strokeRect(3, 3, 250, 250);
      }),
    }),
  };
  for (let i = 0; i < 6; i++) out["pkArcoiris" + i] = std(rainbow[i], 0.5);
  // letreros y pendones (texto legible, planos con UV propias)
  out.pkSignXicred = sign(128, 640, (g, w, h) => {
    g.fillStyle = "#0f6b3c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.fillRect(8, 8, w - 16, 4);
    g.fillRect(8, h - 12, w - 16, 4);
    const s = "COOXICRED";
    for (let i = 0; i < s.length; i++) text(g, s[i], w / 2, 60 + i * 64, 54, i < 3 ? "#bfe3cc" : "#ffffff");
  });
  out.pkSignPlanex = sign(160, 640, (g, w, h) => {
    g.fillStyle = "#111111";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#c9a35a";
    g.lineWidth = 5;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#c9a35a";
    g.beginPath();
    g.arc(w / 2, 80, 34, 0, Math.PI * 2);
    g.fill();
    text(g, "P", w / 2, 82, 46, "#111111");
    const s = "PLANEX";
    for (let i = 0; i < s.length; i++) text(g, s[i], w / 2, 170 + i * 74, 70, "#ffffff");
  });
  out.pkSignCascadas = sign(512, 192, (g, w, h) => {
    // foto de cascada a la izquierda, texto a la derecha
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#2f6a3a");
    grd.addColorStop(1, "#1d4a2a");
    g.fillStyle = grd;
    g.fillRect(0, 0, 200, h);
    g.fillStyle = "#dfeff5";
    for (let i = 0; i < 9; i++) g.fillRect(70 + i * 7 + (i % 2) * 3, 10, 4, h - 40);
    g.fillStyle = "#9fc8d8";
    g.fillRect(40, h - 34, 130, 24);
    g.fillStyle = "#f4efe4";
    g.fillRect(200, 0, w - 200, h);
    text(g, "CASCADAS", 356, 78, 58, "#1f4f8a");
    text(g, "DE COCORNÁ", 356, 138, 34, "#2f6a3a");
  });
  out.pkSignTrapiche = sign(512, 96, (g, w, h) => {
    g.fillStyle = "#3a2316";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e7c27a";
    g.lineWidth = 4;
    g.strokeRect(6, 6, w - 12, h - 12);
    text(g, "EL TRAPICHE", w / 2, h / 2 + 2, 58, "#f2d79a", "bold", "Georgia, serif");
  });
  out.pkSignVenus = sign(640, 160, (g, w, h) => {
    g.fillStyle = "#c4161c";
    g.fillRect(0, 0, w, h);
    text(g, "RESTAURANTE", w / 2, 34, 34, "#ffffff");
    text(g, "SAZÓN CASERO", w / 2, 78, 44, "#ffe9a8");
    text(g, "VENUS", w / 2, 128, 54, "#ffffff");
  });
  out.pkSignM = sign(128, 128, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#7a1f2a";
    g.beginPath();
    g.arc(w / 2, h / 2, 56, 0, Math.PI * 2);
    g.fill();
    text(g, "M", w / 2, h / 2 + 4, 76, "#ffffff");
  });
  out.pkSignRestaurante = sign(512, 96, (g, w, h) => {
    g.fillStyle = "#1e7a3a";
    g.fillRect(0, 0, w, h);
    text(g, "RESTAURANTE", w / 2, h / 2 + 2, 62, "#ffffff");
  });
  return out;
}
export const FONDO_MATERIALS = [
  "pkArena", "pkPersianaAzul", "pkRojoBal", "pkCarro1", "pkCarro2", "pkTierraMatera", "pkLaminaRoja", "pkMosaico", "pkMateraMural",
  "pkArcoiris0", "pkArcoiris1", "pkArcoiris2", "pkArcoiris3", "pkArcoiris4", "pkArcoiris5",
  "pkSignXicred", "pkSignPlanex", "pkSignCascadas", "pkSignTrapiche", "pkSignVenus", "pkSignM", "pkSignRestaurante",
];
export const FONDO_TILE: Record<string, number | [number, number]> = { pkLaminaRoja: [0.7, 0.7], pkMosaico: [1.0, 0.18], pkMateraMural: [1.1, 1.1] };

// ---------------------------------------------------------------- piezas
/**
 * Letrero plano sobre la fachada (marco local del bloque: frente +y en y = fy). El marco local se
 * gira a la cara −x y el mundo se refleja en z (world.scale.z = −1): sin invertir U el texto se
 * leería al revés desde la calle.
 */
function signPlane(put: Put, m: string, xc: number, h0: number, w: number, h: number, fy: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  g.translate(xc, h0 + h / 2, fy + 0.06);
  g.userData.uvDone = true;
  put(m, g);
}

/** Balcón con baranda de barrotes de colores arcoíris y franja de mosaico bajo la losa. */
function balconArcoiris(put: Put, xa: number, xb: number, h: number, fy: number) {
  put("pkBlanco", box(xa, h - 0.14, fy, xb, h + 0.04, fy + 1.0));
  put("pkMosaico", box(xa, h - 0.36, fy + 0.02, xb, h - 0.14, fy + 1.0));
  put("pkBlanco", box(xa, h + 0.98, fy + 0.92, xb, h + 1.06, fy + 1.0));
  let k = 0;
  for (let x = xa + 0.06; x <= xb - 0.06 + 1e-6; x += 0.16) {
    put("pkArcoiris" + (Math.floor(k / 2) % 6), box(x - 0.03, h + 0.04, fy + 0.93, x + 0.03, h + 0.98, fy + 0.99));
    k++;
  }
}

/** Techo a dos aguas con la cumbrera perpendicular a la fachada y las vigas de madera a la vista. */
function techoVigas(put: Put, x0: number, x1: number, fy: number, depth: number, top: number) {
  const e = 0.7; // vuelo del alero
  const w = x1 - x0 + 2 * e;
  const rise = 2.1;
  const xm = (x0 + x1) / 2;
  const by = fy - depth;
  // faldones (lámina / teja) extruidos a lo largo de y, de un poco detrás hasta el vuelo frontal
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape();
    const xe = xm + s * (w / 2);
    sh.moveTo(xm, top + rise);
    sh.lineTo(xe, top - 0.15);
    sh.lineTo(xe, top - 0.03);
    sh.lineTo(xm, top + rise + 0.12);
    put("pkTeja", alongY(sh, by - 0.3, fy + 1.1));
  }
  // hastial blanco
  const gab = new THREE.Shape();
  gab.moveTo(x0, top);
  gab.lineTo(xm, top + rise * ((x1 - x0) / w) + 0.05);
  gab.lineTo(x1, top);
  put("pkBlanco", alongY(gab, by, fy));
  // vigas de madera café a la vista: correas a lo largo de y bajo los faldones, tirante, pendolón y pares
  const W = 0.14;
  for (const t of [0, 0.33, 0.66, 0.97]) {
    for (const s of [-1, 1]) {
      const x = xm + s * t * (w / 2);
      const h = top + rise - rise * t * (1 + 0.15 / rise) - W;
      put("pkMadera", box(x - W / 2, h - W, by, x + W / 2, h, fy + 1.1));
    }
  }
  put("pkMadera", box(x0 - 0.1, top - 0.2, fy + 0.02, x1 + 0.1, top, fy + 0.2)); // tirante
  put("pkMadera", box(xm - 0.08, top, fy + 0.02, xm + 0.08, top + rise - 0.1, fy + 0.2)); // pendolón
  for (const s of [-1, 1]) {
    const a = [xm, top + rise - 0.05];
    const b = [xm + s * (w / 2 - 0.1), top - 0.1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const g = new THREE.BoxGeometry(len, 0.18, 0.2);
    g.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0]));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, fy + 1.0);
    put("pkMadera", g);
  }
}

/** Pérgola de madera en la terraza. */
function pergola(put: Put, x0: number, x1: number, y0: number, y1: number, h: number) {
  for (const x of [x0, x1]) for (const y of [y0, y1]) put("pkMaderaClara", box(x - 0.08, h, y - 0.08, x + 0.08, h + 2.4, y + 0.08));
  for (const y of [y0, y1]) put("pkMaderaClara", box(x0 - 0.2, h + 2.4, y - 0.08, x1 + 0.2, h + 2.6, y + 0.08));
  for (let x = x0; x <= x1 + 1e-6; x += 0.45) put("pkMaderaClara", box(x - 0.04, h + 2.6, y0 - 0.3, x + 0.04, h + 2.72, y1 + 0.3));
}

function edificiosFondo(put0: Put) {
  const b = parkZ(PEATONAL.rowX) + 0.05;
  const FH = 3.0;
  let y = FONDO.y0;
  const at = (len: number) => {
    const p = placer(put0, PEATONAL.rowX, y, 0, Math.PI / 2);
    y -= len;
    return p;
  };
  // local: x ∈ [−len, 0] (0 = extremo norte = izquierda vista desde la calle), frente +y en y = 0
  {
    const len = LENS[0];
    const p = at(len);
    bloque(p, { x0: -len, x1: 0, fy: 0, depth: 11, b, floors: 4, wall: "pkBlanco", accent: "pkMadera", roof: "teja", balcony: "corrido", bay: 2.6 });
    signPlane(p, "pkSignXicred", -0.7, b + 3.4, 0.8, 4.6, 0.95);
    p("pkHierro", box(-1.15, b + 3.3, 0, -0.25, b + 3.36, 1.0));
  }
  {
    const len = LENS[1];
    const p = at(len);
    bloque(p, { x0: -len, x1: 0, fy: 0, depth: 11, b, floors: 4, wall: "pkBlanco", accent: "pkMaderaClara", roof: "plana", balcony: "ninguno", bay: 2.4, shops: false });
    for (let f = 1; f < 4; f++) balconArcoiris(p, -len + 0.4, -0.4, b + f * FH, 0);
    p("pkPersianaAzul", box(-len + 0.6, b + 0.5, 0.0, -len + 3.4, b + 2.7, 0.08));
    p("pkPersianaAzul", box(-3.0, b + 0.5, 0.0, -0.6, b + 2.7, 0.08));
    pergola(p, -len + 0.6, -0.6, -4.0, -0.6, b + 4 * FH + 0.55);
  }
  {
    const len = LENS[2];
    const p = at(len);
    bloque(p, { x0: -len, x1: 0, fy: 0, depth: 12, b, floors: 3, wall: "pkBlanco", accent: "pkHierro", roof: "plana", balcony: "corrido", bay: 2.6 });
    // primer piso en ladrillo con locales
    p("pkLadrilloMuro", box(-len, b + 0.5, 0.0, 0, b + 2.95, 0.04));
    for (const cx of [-len + 2.0, -len / 2, -2.0]) p("pkInterior", box(cx - 1.0, b + 0.5, 0.04, cx + 1.0, b + 2.0, 0.06));
    signPlane(p, "pkSignTrapiche", -len / 2, b + 2.06, 4.2, 0.72, 0.0);
    techoVigas(p, -len, 0, 0, 12, b + 3 * FH + 0.4);
    signPlane(p, "pkSignPlanex", -1.2, b + 4.2, 1.05, 4.6, 0.95);
    p("pkHierro", box(-1.8, b + 8.82, 0.9, -0.6, b + 8.88, 1.0));
    signPlane(p, "pkSignCascadas", -len + 2.6, b + 4.3, 3.6, 1.35, 0.95);
  }
  {
    const len = LENS[3];
    const p = at(len);
    bloque(p, { x0: -len, x1: 0, fy: 0, depth: 11, b, floors: 4, wall: "pkArena", accent: "pkMadera", roof: "plana", balcony: "ventana", bay: 2.4, balconyFrom: 2 });
    signPlane(p, "pkSignVenus", -len / 2, b + 3.2, 5.8, 1.6, 0.12);
    signPlane(p, "pkSignM", -len + 0.9, b + 10.0, 1.0, 1.0, 0.1);
    // terraza con baranda metálica
    for (let x = -len + 0.1; x <= -0.1; x += 0.3) p("pkHierro", box(x - 0.02, b + 12.4, -0.15, x + 0.02, b + 13.4, -0.1));
  }
  {
    const len = LENS[4];
    const p = at(len);
    bloque(p, { x0: -len, x1: 0, fy: 0, depth: 10, b, floors: 3, wall: "pkBlanco", accent: "pkMadera", roof: "teja", balcony: "ventana", bay: 2.6, balconyFrom: 2 });
    signPlane(p, "pkSignRestaurante", -len / 2, b + 3.25, 4.6, 0.85, 0.12);
  }
}

/** Matera cuadrada de concreto pintada con mural, con palma o arbustos. */
function matera(put: Put, x: number, y: number, h: number, i: number) {
  const s = 0.55;
  put("pkMateraMural", box(x - s, h, y - s, x + s, h + 0.85, y + s));
  put("pkTierraMatera", box(x - s + 0.06, h + 0.8, y - s + 0.06, x + s - 0.06, h + 0.83, y + s - 0.06));
  if (i % 2 === 0) palma(put, x, y, h + 0.8, 1.9 + (i % 3) * 0.35, 900 + i * 7);
  else for (let k = 0; k < 3; k++) put(k === 1 ? "pkHoja2" : "pkArbusto", clump(x + (k - 1) * 0.25, h + 1.2 + (k % 2) * 0.2, y + ((k * 13) % 3 - 1) * 0.15, 0.38, 700 + i * 5 + k, 0.85));
}

/** Carro sencillo parqueado (eje a lo largo de a). */
function carro(put: Put, x: number, y: number, h: number, a: number, m: string) {
  const p = placer(put, x, y, h, a);
  p(m, box(-2.05, 0.32, -0.85, 2.05, 0.95, 0.85));
  p(m, box(-1.0, 0.95, -0.78, 0.95, 1.45, 0.78));
  p("pkVidrioOscuro", box(-0.95, 0.98, -0.8, 0.9, 1.4, 0.8));
  for (const wx of [-1.35, 1.35])
    for (const wz of [-0.8, 0.8]) {
      const w = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14);
      w.rotateX(Math.PI / 2);
      w.translate(wx, 0.32, wz);
      p("pkHierro", w);
    }
}

export function buildFondoCl21(put: Put) {
  // piso: Cl. 21 (x 46–54) y su andén oriental siguen al norte de nuestra calle; al oriente del
  // edificio, entre su lote y la Cl. 21, solo andén / plazoleta abierta (sin edificaciones)
  slab(put, "pkAdoquin", PEATONAL.x0, PEATONAL.x1, L.northY, FONDO.streetEnd, 0, 0.55);
  slab(put, "andenTile", PEATONAL.x1, PEATONAL.rowX, L.northY - 0.3, FONDO.streetEnd, CURB_UP, 0.7);
  // bordillo del lado occidental de la Cl. 21 más allá de la plazoleta (sigue de largo al norte)
  slab(put, "pkConcreto", PEATONAL.x0 - 0.3, PEATONAL.x0, FONDO.northEnd, FONDO.streetEnd, CURB_UP, 0.7);
  slab(put, "andenTile", BASE_X1 + 0.1, PEATONAL.x0, L.northY, FONDO.northEnd, CURB_UP, 0.7);
  slab(put, "pkConcreto", BASE_X1 + 0.1, PEATONAL.x0, L.northY - 0.3, L.northY, CURB_UP, 0.7);
  edificiosFondo(put);
  // mesas con sombrilla cuadrada blanca y materas pintadas delante de la fila del fondo
  const hz = parkZ(50) - CURB_UP + 0.005;
  let k = 0;
  const hzA = parkZ(PEATONAL.rowX) + 0.005;
  for (let yy = FONDO.y0 - 1.6; yy > FONDO.y1 + 1.5; yy -= 3.1) {
    cafeCuadrada(put, PEATONAL.rowX - 4.5, yy, hzA, 0, false);
    matera(put, PEATONAL.rowX - 6.9, yy - 1.55, hzA - 0.005, k);
    k++;
  }
  // motos y carros parqueados sobre la Cl. 21 (lado del parque/edificio)
  for (let i = 0; i < 6; i++) moto(put, PEATONAL.x0 + 1.0, FONDO.y0 - 3 - i * 1.1, hz, 0.05 * (i % 2), i + 1);
  carro(put, PEATONAL.x0 + 1.2, 13.4, hz, Math.PI / 2, "pkCarro1");
  carro(put, PEATONAL.x0 + 1.2, FONDO.y0 - 11.5, hz, Math.PI / 2, "pkCarro2");
  carro(put, PEATONAL.x1 - 1.4, FONDO.y0 - 7, hz, Math.PI / 2, "pkCarro1");
  // del lado de nuestro edificio, mesas de café con sombrillas blancas en la plazoleta
  for (const x of [34.5, 38.5, 42.5]) cafeCuadrada(put, x, 0.6, parkZ(x) + 0.012, 0, false);
}
