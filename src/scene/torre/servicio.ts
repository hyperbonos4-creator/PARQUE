/**
 * Cuarto de servicio del corredor oriental, Pisos 2–7 (Luisa 11-dic-2026: «ese espacio adecúalo
 * de manera profesional»). Entre la escalera de emergencia y el Apto 201 el DWG de N2–N7 dibuja:
 *  - SHUT DE BASURA: los dos ductos de 0,70 m (23,014–24,864 × 24,359–25,059) con sus dos
 *    trampillas de 0,50 m en la cara norte (PS-ARQ-PUERTAS, y 25,059–25,109), iguales a las de N1;
 *  - un vestíbulo de servicio delante de las trampillas (y 25,179–26,077), abierto al corredor;
 *  - «cuartos tecnicos»: el recinto y 26,077–27,479, cuyo frente sur el DWG dibuja en la capa
 *    PS-ARQ-PUERTAS (x 21,710–25,562 × y 26,077–26,198, 12 cm) sin bloque de puerta. La extracción
 *    no tomó esa capa como muro, así que el recinto quedaba abierto al corredor.
 * Acabado: frente técnico de piso a cielo en la línea del DWG con puerta metálica grafito de
 * dos hojas, marco de acero, rejillas de ventilación y dintel; trampillas sustituidas por la
 * tolva de acero inoxidable de N1 (muro lleno, sin ventanas); placas «SHUT DE BASURA» y
 * «CUARTOS TÉCNICOS»; guardaescobas igual al de los muros vecinos.
 */
import * as THREE from "three";
import { TOWER_IDS, type TowerId } from "../../vertical.ts";
import { ceilingZ, floorZ, plan } from "../../torre.ts";
import { TECH_DOOR_H as DOOR_H, TECH_DOOR_X0 as DOOR_X0, TECH_DOOR_X1 as DOOR_X1, TECH_FRONT, TOWER_TECH_BY_FLOOR } from "../../towerDoors.ts";
import { type Put, box } from "../core/geometry.ts";
import { canvasTex } from "../core/signs.ts";
import type { DoorLeaf } from "../../doors.ts";

export { TECH_FRONT };
type Rect = { x0: number; y0: number; x1: number; y1: number };
const rectRing = (r: Rect) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];

/** Trampillas de 0,50 m en la cara norte de los ductos del shut. */
export function isTowerChuteHatch(o: { kind: string; ring: number[][] }) {
  if (o.kind !== "window?") return false;
  const xs = o.ring.map((p) => p[0]);
  const ys = o.ring.map((p) => p[1]);
  return Math.min(...ys) > 25.0 && Math.max(...ys) < 25.2 && Math.min(...xs) > 23.0 && Math.max(...xs) < 25.0;
}

// Caras interiores del cuarto técnico (muros revestidos, ver buildTechRoom)
const X_W = 21.716;
const X_E = 25.545;
const Y_S = 26.202;
const Y_N = 27.47;
/** Equipos de piso/pared del cuarto técnico: huellas en planta (colisión y construcción comparten estas cifras). */
const RACK: Rect = { x0: X_W, y0: 26.46, x1: X_W + 0.5, y1: 27.06 };
const METERS: Rect = { x0: X_E - 0.2, y0: 26.4, x1: X_E, y1: 27.2 };
const TG: Rect = { x0: 22.98, y0: Y_N - 0.16, x1: 23.78, y1: Y_N };
const TAC: Rect = { x0: 23.9, y0: Y_N - 0.12, x1: 24.34, y1: Y_N };
const RISERS: Rect = { x0: 25.28, y0: 27.3, x1: X_E, y1: Y_N };

/**
 * Sólidos nuevos que detienen al caminante: el frente técnico a ambos lados del vano de la
 * puerta (el vano lo cierran las hojas, que son barreras mientras estén cerradas: towerCollision)
 * y los equipos de piso del cuarto.
 */
export const serviceCollisionRings = (): number[][][] => [
  rectRing({ x0: TECH_FRONT.x0, y0: TECH_FRONT.y0, x1: DOOR_X0, y1: TECH_FRONT.y1 }),
  rectRing({ x0: DOOR_X1, y0: TECH_FRONT.y0, x1: TECH_FRONT.x1, y1: TECH_FRONT.y1 }),
  rectRing(RACK),
  rectRing(METERS),
  rectRing(TG),
  rectRing(TAC),
  rectRing(RISERS),
];

const BASE_H = 0.08;
const BASE_T = 0.014;

function hopper(put: Put, x0: number, x1: number, face: number, z: number) {
  const cx = (x0 + x1) / 2;
  const F = 0.03;
  const sill = 0.9;
  const head = 1.42;
  // marco inoxidable al ras y tolva remetida (abatible por abajo, cerrada)
  put("steelBrush", box(x0, z + sill - F, face - 0.02, x1, z + head + F, face + 0.016));
  put("dark", box(x0 + F, z + sill, face - 0.09, x1 - F, z + head, face - 0.02));
  put("steelBrush", box(x0 + F + 0.008, z + sill + 0.012, face - 0.05, x1 - F - 0.008, z + head - 0.012, face - 0.008));
  put("steelBrush", box(x0 + F, z + sill - 0.012, face - 0.055, x1 - F, z + sill + 0.022, face + 0.01));
  const hy = (sill + head) / 2;
  put("steelBrush", box(cx - 0.07, z + hy - 0.012, face - 0.006, cx + 0.07, z + hy + 0.012, face + 0.032));
  // registro de servicio bajo la tolva
  const p0 = 0.18, p1 = 0.48;
  put("steelBrush", box(cx - 0.15, z + p0 - 0.018, face - 0.008, cx + 0.15, z + p1 + 0.018, face + 0.014));
  put("steelBrush", box(cx - 0.12, z + p0 + 0.02, face + 0.012, cx + 0.12, z + p1 - 0.02, face + 0.018));
  put("steelBrush", box(cx - 0.035, z + (p0 + p1) / 2 - 0.008, face + 0.018, cx + 0.035, z + (p0 + p1) / 2 + 0.008, face + 0.03));
}

function lever(put: Put, x: number, y: number, face: number, dir: number) {
  // roseta + palanca horizontal hacia el centro de la hoja
  put("steelBrush", box(x - 0.028, y - 0.028, face, x + 0.028, y + 0.028, face + dir * 0.012));
  const x1 = x - 0.13;
  put("steelBrush", box(Math.min(x, x1), y - 0.011, face + dir * 0.04, Math.max(x, x1), y + 0.011, face + dir * 0.062));
  put("steelBrush", box(x - 0.012, y - 0.012, face + dir * 0.01, x + 0.012, y + 0.012, face + dir * 0.062));
}

function louvers(put: Put, x0: number, x1: number, z: number, face: number, dir: number) {
  const y0 = z + 0.22, y1 = z + 0.62;
  put("dark", box(x0, y0, face - 0.004 * dir - 0.004, x1, y1, face + 0.004 * dir + 0.004));
  const n = 7;
  for (let i = 0; i < n; i++) {
    const yy = y0 + 0.025 + (i * (y1 - y0 - 0.05)) / (n - 1);
    put("steelFire", box(x0 + 0.012, yy - 0.014, face, x1 - 0.012, yy + 0.014, face + dir * 0.012));
  }
  // marco fino de la rejilla
  put("steelBrush", box(x0 - 0.012, y0 - 0.012, face, x0, y1 + 0.012, face + dir * 0.006));
  put("steelBrush", box(x1, y0 - 0.012, face, x1 + 0.012, y1 + 0.012, face + dir * 0.006));
  put("steelBrush", box(x0, y1, face, x1, y1 + 0.012, face + dir * 0.006));
  put("steelBrush", box(x0, y0 - 0.012, face, x1, y0, face + dir * 0.006));
}

export function buildServiceBay(put0: Put, id: TowerId) {
  const put: Put = (name, geo) => put0(`${id}@${name}`, geo);
  const z = floorZ(id);
  const ceil = ceilingZ(id);
  const p = plan(id);

  // ---- SHUT DE BASURA: las trampillas del DWG quedan como muro lleno con tolva inoxidable
  for (const o of p.openings) {
    if (!isTowerChuteHatch(o)) continue;
    const xs = o.ring.map((q) => q[0]);
    const ys = o.ring.map((q) => q[1]);
    hopper(put, Math.min(...xs), Math.max(...xs), Math.max(...ys), z);
  }

  // ---- CUARTOS TÉCNICOS: frente en la línea PS-ARQ-PUERTAS, piso a cielo, con puerta doble
  // de hojas que abren hacia dentro (doors.ts: E o clic) y el cuarto equipado por dentro
  const F = TECH_FRONT;
  const J = 0.05;
  const pr = 0.008;
  const H = ceil - z;
  // alturas relativas al piso del nivel: el cuarto se dibuja con el piso en 0
  const rel: Put = (n, g) => put(n, g.translate(0, z, 0));
  const headTop = DOOR_H + 0.06 + J;
  rel("stucco", box(F.x0, 0, F.y0, DOOR_X0 - J, H, F.y1));
  rel("stucco", box(DOOR_X1 + J, 0, F.y0, F.x1, H, F.y1));
  rel("stucco", box(DOOR_X0 - J, headTop, F.y0, DOOR_X1 + J, H, F.y1));
  // marco de acero: jambas y cabezal, sobresaliendo 8 mm de cada cara
  rel("steelFire", box(DOOR_X0 - J, 0, F.y0 - pr, DOOR_X0, headTop, F.y1 + pr));
  rel("steelFire", box(DOOR_X1, 0, F.y0 - pr, DOOR_X1 + J, headTop, F.y1 + pr));
  rel("steelFire", box(DOOR_X0, DOOR_H, F.y0 - pr, DOOR_X1, headTop, F.y1 + pr));
  // umbral de acero a ras del piso epoxi del cuarto
  rel("steelBrush", box(DOOR_X0, 0, F.y0, DOOR_X1, 0.012, F.y1));
  // hojas: mallas animadas por la puerta `${id}-tech` (E o clic); cada una es una malla propia
  for (const leaf of TOWER_TECH_BY_FLOOR[id].leaves) techDoorLeaf((n, g) => put0(`${id}@${leaf.id}:${n}`, g), leaf);

  buildTechRoom(rel, H);

  // ---- guardaescobas (mismo roble y medidas que los muros vecinos)
  const bb = (x0: number, y0: number, x1: number, y1: number) => rel("oak", box(x0, 0, y0, x1, BASE_H, y1));
  // cara sur del frente técnico (corredor), a ambos lados de la puerta
  bb(F.x0, F.y0 - BASE_T, DOOR_X0 - J, F.y0);
  bb(DOOR_X1 + J, F.y0 - BASE_T, F.x1, F.y0);
  // cara norte de los ductos del shut (vestíbulo), salvo bajo los registros
  const north = p.openings.filter(isTowerChuteHatch).map((o) => [(Math.min(...o.ring.map((q) => q[0])) + Math.max(...o.ring.map((q) => q[0]))) / 2, Math.max(...o.ring.map((q) => q[1]))] as const);
  if (north.length) {
    const face = north[0][1];
    const cuts = north.map(([cx]) => [cx - 0.17, cx + 0.17]).sort((a, b) => a[0] - b[0]);
    let x = 23.014;
    for (const [a, b] of cuts) {
      if (a - x > 0.02) bb(x, face, a, face + BASE_T);
      x = b;
    }
    if (25.563 - x > 0.02) bb(x, face, 25.563, face + BASE_T);
  }
}

// ------------------------------------------------------------------ hojas de la puerta técnica
/**
 * Hoja de la puerta técnica (acero grafito, 44 mm): construida en coordenadas locales desde la
 * bisagra (+x hacia el cierre) como todas las hojas del edificio. La cara del corredor es la
 * opuesta al giro (z = −sign), la cara del cuarto es la del giro (z = +sign).
 */
function techDoorLeaf(put: Put, leaf: DoorLeaf) {
  const L = leaf.len;
  const s = leaf.sign;
  const T = 0.022;
  const top = DOOR_H - 0.006;
  const zc = -s * T; // cara del corredor
  const zi = s * T; // cara del cuarto
  // la hoja con bisagra oeste cubre la holgura central (0,5 mm) y marca la junta con una línea oscura
  const Ls = s > 0 ? L + 0.0055 : L;
  put("steelFire", box(0, 0.02, -T, Ls, top, T));
  if (s > 0) for (const [z, out] of [[zc, -s], [zi, s]]) put("dark", box(L - 0.001, 0.02, z, L + 0.0045, top, z + out * 0.0015));
  // rejilla de ventilación al corredor y zócalo de acero en ambas caras
  louvers(put, 0.1, L - 0.1, 0, zc, -s);
  put("steelBrush", box(0.03, 0.02, zc, L - 0.03, 0.17, zc - s * 0.003));
  put("steelBrush", box(0.03, 0.02, zi, L - 0.03, 0.17, zi + s * 0.003));
  // palancas en el canto de cierre, ambas caras
  lever(put, L - 0.09, 1.02, zc, -s);
  lever(put, L - 0.09, 1.02, zi, s);
  // bisagras vistas desde el cuarto (la hoja abre hacia dentro)
  for (const hy of [0.25, 1.05, 1.85]) {
    put("steelBrush", new THREE.CylinderGeometry(0.011, 0.011, 0.11, 10).translate(0.006, hy + 0.055, zi));
    put("steelBrush", box(0, hy, zi, 0.06, hy + 0.11, zi + s * 0.004));
  }
  // cierrapuertas hidráulico en la cara del cuarto de la hoja con bisagra oeste
  if (s > 0) {
    put("steelBrush", box(0.0, top - 0.09, zi, 0.14, top - 0.03, zi + s * 0.045));
    put("steelBrush", box(0.12, top - 0.065, zi + s * 0.045, L * 0.6, top - 0.05, zi + s * 0.052));
  }
}

// ------------------------------------------------------------------ interior del cuarto técnico
const TEXCACHE: Record<string, THREE.CanvasTexture> = {};
const cached = (k: string, f: () => THREE.CanvasTexture) => (TEXCACHE[k] ??= f());

function rackFront(label: string) {
  return cached(`rack-${label}`, () =>
    canvasTex((g, W, Hh) => {
      g.fillStyle = "#14161a";
      g.fillRect(0, 0, W, Hh);
      const U = 24;
      const uh = (Hh - 70) / U;
      const m = 26;
      for (let u = 0; u < U; u++) {
        const y = 70 + u * uh;
        const kind = u < 2 ? "pdu" : u < 7 ? "patch" : u < 9 ? "manager" : u < 11 ? "switch" : u < 17 ? "blank" : u < 19 ? "switch" : u < 21 ? "manager" : "patch";
        if (kind === "patch") {
          g.fillStyle = "#2a2d32";
          g.fillRect(m, y + 2, W - m * 2, uh - 4);
          const cols = 24;
          const pw = (W - m * 2 - 16) / cols;
          for (let i = 0; i < cols; i++) {
            g.fillStyle = ["#3a6ea8", "#c45a12", "#2d8a4e", "#8a6a1a"][Math.floor(i / 6)];
            g.fillRect(m + 8 + i * pw + 1, y + uh * 0.3, pw - 2, uh * 0.45);
            g.fillStyle = "#0d0e10";
            g.fillRect(m + 8 + i * pw + 2, y + uh * 0.4, pw - 4, uh * 0.2);
          }
        } else if (kind === "switch") {
          g.fillStyle = "#0f1216";
          g.fillRect(m, y + 2, W - m * 2, uh - 4);
          for (let i = 0; i < 24; i++) {
            const px = m + 12 + i * ((W - m * 2 - 24) / 24);
            g.fillStyle = "#1c2228";
            g.fillRect(px, y + uh * 0.5, 11, uh * 0.3);
            g.fillStyle = i % 7 === 3 ? "#e09a20" : "#2ad866";
            g.beginPath();
            g.arc(px + 5, y + uh * 0.3, 3, 0, Math.PI * 2);
            g.fill();
          }
        } else if (kind === "manager") {
          g.fillStyle = "#24282e";
          g.fillRect(m, y + 3, W - m * 2, uh - 6);
          g.fillStyle = "#3a3f46";
          for (let i = 0; i < 10; i++) g.fillRect(m + 16 + i * ((W - m * 2 - 32) / 9), y + uh * 0.25, 6, uh * 0.5);
        } else if (kind === "pdu") {
          g.fillStyle = "#1e2228";
          g.fillRect(m, y + 2, W - m * 2, uh - 4);
          g.fillStyle = "#3d434c";
          for (let i = 0; i < 6; i++) {
            g.beginPath();
            g.arc(m + 40 + i * 70, y + uh * 0.5, 10, 0, Math.PI * 2);
            g.fill();
          }
        } else {
          g.fillStyle = "#1a1d22";
          g.fillRect(m, y + 2, W - m * 2, uh - 4);
        }
        g.fillStyle = "#6a6e74";
        g.beginPath();
        g.arc(13, y + uh * 0.5, 3, 0, Math.PI * 2);
        g.arc(W - 13, y + uh * 0.5, 3, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#2e3238";
      g.fillRect(0, 0, 20, Hh);
      g.fillRect(W - 20, 0, 20, Hh);
      g.fillStyle = "#0057b8";
      g.fillRect(m, 12, W - m * 2, 46);
      g.fillStyle = "#ffffff";
      g.font = "700 30px system-ui, Arial, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(label, W / 2, 36);
    }, 384, 1408),
  );
}

/** Tablero eléctrico: cuerpo gris, puerta con placa y módulos de breakers visibles tras la mica. */
function boardFront(title: string, sub: string, rows: number, cols: number, w: number, h: number) {
  return cached(`board-${title}-${sub}`, () => {
    const PW = 640;
    const PH = Math.round((PW * h) / w);
    return canvasTex((g, W, Hh) => {
      g.fillStyle = "#7d848b";
      g.fillRect(0, 0, W, Hh);
      g.strokeStyle = "#5b6167";
      g.lineWidth = 6;
      g.strokeRect(10, 10, W - 20, Hh - 20);
      // placa de título
      g.fillStyle = "#f4f1e8";
      g.fillRect(34, 30, W - 68, 92);
      g.fillStyle = "#1c1e22";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "800 44px system-ui, Arial, sans-serif";
      g.fillText(title, W / 2, 62, W - 90);
      g.font = "600 26px system-ui, Arial, sans-serif";
      g.fillStyle = "#3a3f46";
      g.fillText(sub, W / 2, 100, W - 90);
      // ventana de mica con breakers
      const wy = 150;
      const wh = Math.min(Hh - 330, rows * 112 + 40);
      g.fillStyle = "#16191d";
      g.fillRect(40, wy, W - 80, wh);
      const cw = (W - 120) / cols;
      for (let r = 0; r < rows; r++) {
        g.fillStyle = "#3a3f46";
        g.fillRect(52, wy + 24 + r * 112 + 70, W - 104, 4);
        for (let c = 0; c < cols; c++) {
          const x = 60 + c * cw;
          const y = wy + 24 + r * 112;
          g.fillStyle = r === 0 && c < 2 ? "#b3261e" : "#0b0c0e";
          g.fillRect(x, y, cw - 8, 66);
          g.fillStyle = "#e9e6df";
          g.fillRect(x + (cw - 8) / 2 - 7, y + ((r + c) % 3 === 0 ? 8 : 34), 14, 24);
          g.fillStyle = "#9aa0a6";
          g.font = "600 15px system-ui, Arial, sans-serif";
          g.fillText(`${r * cols + c + 1}`, x + (cw - 8) / 2, y + 82);
        }
      }
      // riesgo eléctrico
      const ty = wy + wh + 28;
      g.fillStyle = "#f2c200";
      g.beginPath();
      g.moveTo(90, ty + 118);
      g.lineTo(150, ty + 14);
      g.lineTo(210, ty + 118);
      g.closePath();
      g.fill();
      g.strokeStyle = "#1c1e22";
      g.lineWidth = 7;
      g.stroke();
      g.fillStyle = "#1c1e22";
      g.beginPath();
      g.moveTo(155, ty + 38);
      g.lineTo(130, ty + 82);
      g.lineTo(150, ty + 82);
      g.lineTo(143, ty + 108);
      g.lineTo(172, ty + 62);
      g.lineTo(152, ty + 62);
      g.closePath();
      g.fill();
      g.textAlign = "left";
      g.font = "800 34px system-ui, Arial, sans-serif";
      g.fillText("RIESGO ELÉCTRICO", 240, ty + 46);
      g.font = "600 25px system-ui, Arial, sans-serif";
      g.fillText("Solo personal autorizado", 240, ty + 88);
    }, PW, PH);
  });
}

function meterFront() {
  return cached("meters", () =>
    canvasTex((g, W, Hh) => {
      g.fillStyle = "#7d848b";
      g.fillRect(0, 0, W, Hh);
      g.strokeStyle = "#5b6167";
      g.lineWidth = 6;
      g.strokeRect(8, 8, W - 16, Hh - 16);
      g.fillStyle = "#f4f1e8";
      g.fillRect(28, 24, W - 56, 66);
      g.fillStyle = "#1c1e22";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "800 36px system-ui, Arial, sans-serif";
      g.fillText("GABINETE DE MEDIDORES", W / 2, 58, W - 70);
      const cw = (W - 84) / 2;
      const rh = (Hh - 150) / 3;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          const x = 28 + c * (cw + 28);
          const y = 112 + r * rh;
          g.fillStyle = "#16191d";
          g.fillRect(x, y, cw, rh - 18);
          g.fillStyle = "#e9ecee";
          g.beginPath();
          g.arc(x + cw / 2, y + (rh - 18) * 0.46, Math.min(cw, rh) * 0.34, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#1c1e22";
          g.fillRect(x + cw / 2 - 40, y + (rh - 18) * 0.46 - 14, 80, 28);
          g.fillStyle = "#d8f0d0";
          g.font = "700 22px ui-monospace, monospace";
          g.fillText(String(1200 + r * 211 + c * 97).padStart(6, "0"), x + cw / 2, y + (rh - 18) * 0.46 + 1);
          g.fillStyle = "#e9ecee";
          g.font = "700 22px system-ui, Arial, sans-serif";
          g.fillText(`MEDIDOR ${r * 2 + c + 1}`, x + cw / 2, y + rh - 34);
        }
      }
    }, 512, 936),
  );
}

type Face = "N" | "S" | "E" | "W";
function faceMesh(tex: THREE.CanvasTexture, w: number, h: number, x: number, z: number, y: number, face: Face, name: string, emissive = 0.06) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.1, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: emissive }));
  m.position.set(x, z, y);
  if (face === "N") m.scale.x = -1;
  if (face === "S") {
    m.rotation.y = Math.PI;
    m.scale.x = -1;
  }
  if (face === "E") {
    m.rotation.y = Math.PI / 2;
    m.scale.x = -1;
  }
  if (face === "W") {
    m.rotation.y = -Math.PI / 2;
    m.scale.x = -1;
  }
  m.name = name;
  return m;
}

/**
 * Interior de los cuartos técnicos de P2–P7 (x 21,71–25,56 × y 26,20–27,48), como el cuarto técnico
 * del Nivel 1: piso epoxi, muros y cielo raso pintados («0 sin pintura»), rack de
 * telecomunicaciones, tablero general y de áreas comunes, gabinete de medidores, columnas
 * hidrosanitarias, bandeja portacables con conduit y luminarias LED. Las hojas barren y ≤ 0,95
 * hacia dentro: todo lo de piso queda en las bahías laterales y contra el muro norte.
 */
function buildTechRoom(put: Put, H: number) {
  const F = TECH_FRONT;
  const J = 0.05;
  const Hc = H - 0.014; // cara inferior del cielo raso
  // piso epoxi (a ras del umbral) y zócalo sanitario del mismo epoxi
  put("epoxy", box(X_W - 0.006, 0.002, F.y1, X_E + 0.02, 0.012, Y_N + 0.01));
  const t = 0.012;
  const cove = (x0: number, y0: number, x1: number, y1: number) => put("epoxy", box(x0, 0.012, y0, x1, 0.112, y1));
  cove(X_W, Y_S, X_W + t, Y_N);
  cove(X_E - t, Y_S, X_E, Y_N);
  cove(X_W + t, Y_N - t, X_E - t, Y_N);
  cove(X_W + t, Y_S, DOOR_X0 - J, Y_S + t);
  cove(DOOR_X1 + J, Y_S, X_E - t, Y_S + t);
  // muros y cielo raso pintados (revestimiento delgado embebido en el muro)
  put("aptPaint", box(F.x0, 0.012, Y_S, X_W, H - 0.002, Y_N));
  put("aptPaint", box(X_E, 0.012, Y_S, X_E + 0.05, H - 0.002, Y_N));
  put("aptPaint", box(F.x0, 0.012, Y_N, X_E + 0.05, H - 0.002, Y_N + 0.03));
  put("aptPaint", box(X_W, 0.012, F.y1, DOOR_X0 - J, H - 0.002, Y_S));
  put("aptPaint", box(DOOR_X1 + J, 0.012, F.y1, X_E, H - 0.002, Y_S));
  put("aptPaint", box(DOOR_X0 - J, DOOR_H + 0.06 + J, F.y1, DOOR_X1 + J, H - 0.002, Y_S));
  put("aptCeiling", box(X_W, Hc, Y_S, X_E, H - 0.002, Y_N));

  // ---- luminarias LED lineales (emisivas; sin luces puntuales nuevas)
  for (const ly of [26.62, 27.12]) {
    put("parkHousing", box(23.02, Hc - 0.05, ly - 0.06, 24.26, Hc, ly + 0.06));
    put("parkLed", box(23.04, Hc - 0.064, ly - 0.04, 24.24, Hc - 0.05, ly + 0.04));
  }
  // luz de emergencia (muro oeste, junto a la puerta) y detector de humo en el cielo
  put("steelFire", box(X_W, 2.28, 26.34, X_W + 0.07, 2.4, 26.56));
  put("ledGreen", box(X_W + 0.07, 2.34, 26.38, X_W + 0.075, 2.36, 26.4));
  for (const ey of [26.38, 26.52]) put("parkLed", new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10).rotateZ(Math.PI / 2).translate(X_W + 0.076, 2.36, ey));
  put("porcelain", new THREE.CylinderGeometry(0.055, 0.055, 0.03, 18).translate(24.3, Hc - 0.015, 26.62));
  put("ledRed", new THREE.CylinderGeometry(0.008, 0.008, 0.008, 8).translate(24.3, Hc - 0.033, 26.62));

  // ---- rack de telecomunicaciones (muro oeste), puerta frontal con equipos activos
  {
    const r = RACK;
    const top = 2.0;
    put("rackBlack", box(r.x0, 0.012, r.y0, r.x1, 0.07, r.y1)); // zócalo
    put("rackBlack", box(r.x0, top - 0.04, r.y0, r.x1, top, r.y1)); // techo
    put("rackBlack", box(r.x0, 0.07, r.y0, r.x1, top - 0.04, r.y0 + 0.022)); // laterales
    put("rackBlack", box(r.x0, 0.07, r.y1 - 0.022, r.x1, top - 0.04, r.y1));
    put("rackBlack", box(r.x0, 0.07, r.y0, r.x0 + 0.02, top - 0.04, r.y1)); // fondo (muro oeste)
    put("metal", box(r.x1 - 0.03, 0.07, r.y0 + 0.01, r.x1 - 0.01, top - 0.04, r.y0 + 0.03)); // rieles frontales
    put("metal", box(r.x1 - 0.03, 0.07, r.y1 - 0.03, r.x1 - 0.01, top - 0.04, r.y1 - 0.01));
    // ventilador de techo con su rejilla y bajada de cables a la bandeja
    put("dark", box(r.x0 + 0.12, top, (r.y0 + r.y1) / 2 - 0.1, r.x0 + 0.32, top + 0.012, (r.y0 + r.y1) / 2 + 0.1));
    put("cableOrange", box(r.x0 + 0.13, top + 0.012, r.y0 + 0.2, r.x0 + 0.15, 2.5, r.y0 + 0.22));
    put("cableBlue", box(r.x0 + 0.16, top + 0.012, r.y0 + 0.2, r.x0 + 0.18, 2.5, r.y0 + 0.22));
    put("cableYellow", box(r.x0 + 0.19, top + 0.012, r.y0 + 0.2, r.x0 + 0.21, 2.5, r.y0 + 0.22));
  }

  // ---- caja de fibra óptica / RITEL (muro oeste, al lado del rack)
  {
    const y0 = 27.14;
    const y1 = 27.42;
    put("panelGray", box(X_W, 1.3, y0, X_W + 0.1, 1.78, y1));
    put("steelFire", box(X_W + 0.1, 1.294, y0 - 0.008, X_W + 0.11, 1.786, y1 + 0.008));
    put("steelBrush", box(X_W + 0.11, 1.5, y1 - 0.05, X_W + 0.128, 1.58, y1 - 0.03));
    put("ledGreen", box(X_W + 0.11, 1.66, y0 + 0.04, X_W + 0.114, 1.672, y0 + 0.052));
    put("ledAmber", box(X_W + 0.11, 1.66, y0 + 0.07, X_W + 0.114, 1.672, y0 + 0.082));
  }

  // ---- tableros: general (TG) y áreas comunes (TAC), en el muro norte
  const board = (r: Rect, h0: number, h1: number) => {
    put("panelGray", box(r.x0, h0, r.y0, r.x1, h1, r.y1));
    put("steelFire", box(r.x0 - 0.008, h0 - 0.008, r.y0 - 0.012, r.x1 + 0.008, h1 + 0.008, r.y0 + 0.004));
    put("steelBrush", box(r.x1 - 0.06, (h0 + h1) / 2 - 0.05, r.y0 - 0.034, r.x1 - 0.036, (h0 + h1) / 2 + 0.05, r.y0 - 0.012));
  };
  board(TG, 0.85, 2.0);
  board(TAC, 1.2, 2.0);
  // conduits EMT desde la bandeja hasta los tableros y la caja de fibra
  const emt = (x: number, y: number, h0: number, h1: number, mat = "steelBrush") => put(mat, new THREE.CylinderGeometry(0.012, 0.012, h1 - h0, 10).translate(x, (h0 + h1) / 2, y));
  for (const x of [23.15, 23.42, 23.62]) emt(x, Y_N - 0.07, 2.0, 2.5);
  emt(24.12, Y_N - 0.06, 2.0, 2.5);
  emt(X_W + 0.05, 27.28, 1.78, 2.5);

  // ---- gabinete de medidores (muro este)
  {
    const r = METERS;
    put("panelGray", box(r.x0, 0.5, r.y0, r.x1, 1.95, r.y1));
    put("steelFire", box(r.x0 - 0.012, 0.492, r.y0 - 0.008, r.x0 + 0.004, 1.958, r.y1 + 0.008));
    put("steelBrush", box(r.x0 - 0.034, 1.1, r.y1 - 0.08, r.x0 - 0.012, 1.3, r.y1 - 0.055));
    emt(r.x0 + 0.1, 26.8, 1.95, 2.5);
  }

  // ---- columnas hidrosanitarias: bajante PVC blanco ø110 y acometida azul ø63 con válvula de compuerta
  {
    const px = 25.455;
    const py = 27.37;
    put("porcelain", new THREE.CylinderGeometry(0.055, 0.055, Hc + 0.002 - 0.012, 18).translate(px, (Hc + 0.002 + 0.012) / 2, py));
    for (const hh of [0.6, 1.7, 2.45]) put("porcelain", new THREE.CylinderGeometry(0.068, 0.068, 0.07, 18).translate(px, hh, py));
    put("steelBrush", new THREE.CylinderGeometry(0.075, 0.075, 0.012, 18).translate(px, 0.018, py));
    const bx = 25.32;
    const by = 27.4;
    put("cableBlue", new THREE.CylinderGeometry(0.032, 0.032, Hc + 0.002 - 0.012, 14).translate(bx, (Hc + 0.002 + 0.012) / 2, by));
    put("steelBrush", new THREE.CylinderGeometry(0.04, 0.04, 0.012, 14).translate(bx, 0.018, by));
    // válvula de compuerta: cuerpo, bridas, vástago y volante rojo
    const vy = 1.15;
    put("steelFire", box(bx - 0.045, vy - 0.07, by - 0.045, bx + 0.045, vy + 0.07, by + 0.045));
    put("steelBrush", new THREE.CylinderGeometry(0.05, 0.05, 0.014, 14).translate(bx, vy - 0.085, by));
    put("steelBrush", new THREE.CylinderGeometry(0.05, 0.05, 0.014, 14).translate(bx, vy + 0.085, by));
    put("steelBrush", new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8).rotateZ(Math.PI / 2).translate(bx - 0.1, vy, by));
    put("railRed", new THREE.TorusGeometry(0.05, 0.007, 6, 18).rotateY(Math.PI / 2).translate(bx - 0.17, vy, by));
    put("railRed", new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8).rotateZ(Math.PI / 2).translate(bx - 0.17, vy, by));
  }

  // ---- bandeja portacables (muros norte y oeste, 2,50 m) con cables
  {
    const z = 2.5;
    const rail = 0.03;
    const w = 0.26;
    const yc = Y_N - 0.14;
    const x0 = X_W + 0.12;
    const x1 = 25.0;
    put("steelBrush", box(x0, z, yc - w / 2, x1, z + rail, yc - w / 2 + 0.016));
    put("steelBrush", box(x0, z, yc + w / 2 - 0.016, x1, z + rail, yc + w / 2));
    for (let x = x0 + 0.05; x < x1; x += 0.16) put("steelBrush", box(x, z, yc - w / 2, x + 0.016, z + 0.012, yc + w / 2));
    put("cableOrange", box(x0, z + 0.012, yc - 0.07, x1, z + 0.03, yc - 0.05));
    put("cableBlue", box(x0, z + 0.012, yc - 0.025, x1, z + 0.03, yc - 0.005));
    put("cableYellow", box(x0, z + 0.012, yc + 0.02, x1, z + 0.03, yc + 0.04));
    put("cableBlue", box(x0, z + 0.012, yc + 0.065, x1, z + 0.03, yc + 0.085));
    // ramal oeste hasta el rack y la caja de fibra
    const wx = X_W + 0.13;
    put("steelBrush", box(wx - w / 2, z, 26.46, wx - w / 2 + 0.016, z + rail, yc - w / 2));
    put("steelBrush", box(wx + w / 2 - 0.016, z, 26.46, wx + w / 2, z + rail, yc - w / 2));
    for (let y = 26.5; y < yc - w / 2; y += 0.16) put("steelBrush", box(wx - w / 2, z, y, wx + w / 2, z + 0.012, y + 0.016));
    put("cableOrange", box(wx - 0.05, z + 0.012, 26.46, wx - 0.03, z + 0.03, yc - w / 2));
    put("cableBlue", box(wx, z + 0.012, 26.46, wx + 0.02, z + 0.03, yc - w / 2));
    // soportes a la losa
    for (const sx of [22.6, 24.2]) put("steelBrush", box(sx, z + rail, yc - 0.01, sx + 0.014, Hc, yc + 0.01));
  }

  // ---- extintor ABC junto a la puerta (muro oeste)
  {
    const ex = X_W + 0.09;
    const ey = 26.33;
    put("railRed", new THREE.CylinderGeometry(0.07, 0.07, 0.42, 16).translate(ex, 0.55, ey));
    put("railRed", new THREE.SphereGeometry(0.07, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(ex, 0.76, ey));
    put("dark", box(ex - 0.03, 0.82, ey - 0.02, ex + 0.04, 0.88, ey + 0.02));
    put("steelBrush", box(ex - 0.08, 0.62, ey - 0.075, X_W, 0.66, ey + 0.075)); // abrazadera
    put("steelBrush", box(ex - 0.082, 0.5, ey - 0.075, X_W, 0.54, ey + 0.075));
  }
}

// ------------------------------------------------------------------ placas
function plate(lines: Array<[string, number, number]>, bg: string, fg: string, border: string, w: number, h: number) {
  const PW = 1024;
  const PH = Math.round((PW * h) / w);
  return canvasTex((g, W, H) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = border;
    g.lineWidth = 10;
    g.strokeRect(16, 16, W - 32, H - 32);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const total = lines.reduce((a, l) => a + l[1] * 1.2, 0);
    let yy = (H - total) / 2;
    for (const [t, px, wt] of lines) {
      g.font = `${wt} ${px}px system-ui, Arial, sans-serif`;
      g.fillText(t, W / 2, yy + px * 0.6, W - 70);
      yy += px * 1.2;
    }
  }, PW, PH);
}

/** Placas por piso; el llamador las cuelga del grupo del piso para que sigan los cortes. */
export function serviceSigns(): Array<[TowerId, THREE.Object3D]> {
  const out: Array<[TowerId, THREE.Object3D]> = [];
  for (const id of TOWER_IDS) {
    const z = floorZ(id);
    const p = plan(id);
    // SHUT DE BASURA: placa de acero cepillado centrada sobre las dos tolvas, cara norte
    const hatches = p.openings.filter(isTowerChuteHatch);
    if (hatches.length) {
      const xs = hatches.flatMap((h) => h.ring.map((q) => q[0]));
      const face = Math.max(...hatches.flatMap((h) => h.ring.map((q) => q[1])));
      const map = plate([["SHUT DE BASURA", 92, 700], ["Bolsas cerradas", 46, 600]], "#c5c9ce", "#1c1e22", "#8d939a", 0.62, 0.24);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.24), new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.55 }));
      m.position.set((Math.min(...xs) + Math.max(...xs)) / 2, z + 1.86, face + 0.012);
      m.scale.x = -1;
      m.name = `service-sign-shut-${id}`;
      out.push([id, m]);
    }
    // CUARTOS TÉCNICOS: placa azul de seguridad sobre la puerta, cara del corredor
    {
      const map = plate([["CUARTOS TÉCNICOS", 84, 700], ["Solo personal autorizado", 40, 600]], "#0057b8", "#ffffff", "#ffffff", 0.66, 0.24);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.24), new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.05, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.18 }));
      const yc = (TECH_FRONT.y0 + TECH_FRONT.y1) / 2;
      m.position.set((DOOR_X0 + DOOR_X1) / 2, z + DOOR_H + 0.42, TECH_FRONT.y0 - 0.012);
      m.rotation.y = Math.PI;
      m.scale.x = -1;
      m.name = `service-sign-tech-${id}`;
      out.push([id, m]);
      void yc;
    }
    // interior del cuarto técnico: frentes de equipos (rack, tableros, medidores)
    {
      const rk = RACK;
      out.push([id, faceMesh(rackFront(`RACK TELECOM · ${id}`), rk.y1 - rk.y0 - 0.044, 1.89, rk.x1 - 0.012, z + 1.015, (rk.y0 + rk.y1) / 2, "E", `tech-rack-${id}`, 0.12)]);
      out.push([id, faceMesh(boardFront("TABLERO GENERAL", `TG-${id} · 208/120 V`, 3, 10, 0.8, 1.15), 0.784, 1.134, (TG.x0 + TG.x1) / 2, z + 1.425, TG.y0 - 0.0135, "S", `tech-tg-${id}`)]);
      out.push([id, faceMesh(boardFront("TABLERO TAC", "Áreas comunes · 120 V", 4, 5, 0.44, 0.8), 0.424, 0.784, (TAC.x0 + TAC.x1) / 2, z + 1.6, TAC.y0 - 0.0135, "S", `tech-tac-${id}`)]);
      out.push([id, faceMesh(meterFront(), 0.784, 1.434, METERS.x0 - 0.0135, z + 1.225, (METERS.y0 + METERS.y1) / 2, "W", `tech-meters-${id}`)]);
    }
  }
  return out;
}
