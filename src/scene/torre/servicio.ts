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
import { type Put, box } from "../core/geometry.ts";
import { canvasTex } from "../core/signs.ts";

type Rect = { x0: number; y0: number; x1: number; y1: number };
const rectRing = (r: Rect) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];

/** Frente sur de los cuartos técnicos (DWG PS-ARQ-PUERTAS). */
export const TECH_FRONT: Rect = { x0: 21.71, y0: 26.077, x1: 25.562, y1: 26.198 };
/** Puerta técnica de dos hojas, centrada en el frente. */
const DOOR_W = 1.5;
const DOOR_H = 2.1;
const DOOR_X0 = (TECH_FRONT.x0 + TECH_FRONT.x1) / 2 - DOOR_W / 2;
const DOOR_X1 = DOOR_X0 + DOOR_W;

/** Trampillas de 0,50 m en la cara norte de los ductos del shut. */
export function isTowerChuteHatch(o: { kind: string; ring: number[][] }) {
  if (o.kind !== "window?") return false;
  const xs = o.ring.map((p) => p[0]);
  const ys = o.ring.map((p) => p[1]);
  return Math.min(...ys) > 25.0 && Math.max(...ys) < 25.2 && Math.min(...xs) > 23.0 && Math.max(...xs) < 25.0;
}

/** Sólidos nuevos que detienen al caminante (frente técnico con su puerta cerrada). */
export const serviceCollisionRings = (): number[][][] => [rectRing(TECH_FRONT)];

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
  const F = TECH_FRONT;
  put("stucco", box(F.x0, z, F.y0, DOOR_X0, ceil, F.y1));
  put("stucco", box(DOOR_X1, z, F.y0, F.x1, ceil, F.y1));
  put("stucco", box(DOOR_X0, z + DOOR_H + 0.06, F.y0, DOOR_X1, ceil, F.y1));
  // marco de acero: jambas y cabezal, sobresaliendo 8 mm de cada cara
  const J = 0.05;
  const pr = 0.008;
  put("steelFire", box(DOOR_X0 - J, z, F.y0 - pr, DOOR_X0, z + DOOR_H + 0.06 + J, F.y1 + pr));
  put("steelFire", box(DOOR_X1, z, F.y0 - pr, DOOR_X1 + J, z + DOOR_H + 0.06 + J, F.y1 + pr));
  put("steelFire", box(DOOR_X0, z + DOOR_H, F.y0 - pr, DOOR_X1, z + DOOR_H + 0.06 + J, F.y1 + pr));
  // hojas cerradas, remetidas 2,5 cm respecto a la cara sur
  const lt = 0.022;
  const ly0 = F.y0 + 0.025;
  const ly1 = ly0 + 2 * lt;
  const mid = (DOOR_X0 + DOOR_X1) / 2;
  for (const [a, b] of [[DOOR_X0 + 0.004, mid - 0.003], [mid + 0.003, DOOR_X1 - 0.004]]) {
    put("steelFire", box(a, z + 0.012, ly0, b, z + DOOR_H - 0.004, ly1));
  }
  // tapajuntas sobre la junta central (cara del corredor)
  put("steelFire", box(mid - 0.018, z + 0.012, ly0 - 0.006, mid + 0.018, z + DOOR_H - 0.004, ly0));
  // rejillas de ventilación en la parte baja de cada hoja (cara del corredor)
  louvers(put, DOOR_X0 + 0.1, mid - 0.1, z, ly0, -1);
  louvers(put, mid + 0.1, DOOR_X1 - 0.1, z, ly0, -1);
  // palancas
  lever(put, mid - 0.09, z + 1.02, ly0, -1);
  lever(put, mid + 0.09, z + 1.02, ly0, -1);
  // bisagras en los cantos exteriores (cara del corredor)
  for (const hx of [DOOR_X0 + 0.012, DOOR_X1 - 0.012]) for (const hy of [0.25, 1.05, 1.85]) {
    put("steelBrush", box(hx - 0.01, z + hy, ly0 - 0.008, hx + 0.01, z + hy + 0.1, ly0));
  }

  // ---- guardaescobas (mismo roble y medidas que los muros vecinos)
  const bb = (x0: number, y0: number, x1: number, y1: number) => put("oak", box(x0, z, y0, x1, z + BASE_H, y1));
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
  // cara norte (interior del cuarto técnico)
  bb(F.x0, F.y1, DOOR_X0 - J, F.y1 + BASE_T);
  bb(DOOR_X1 + J, F.y1, F.x1, F.y1 + BASE_T);
  // remate del frente contra el muro oeste del cuarto
  void rectRing;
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
      m.name = `service-sign-tech-${id}`;
      out.push([id, m]);
      void yc;
    }
  }
  return out;
}
