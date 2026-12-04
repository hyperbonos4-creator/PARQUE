/**
 * Plazuela planters (client 3-dic-2026: "algo más sutil, más delicado y bonito"): low clipped
 * boxwood, mondo grass, soft ornamental grasses with plumes, lavender, white and blush
 * impatiens/begonias, small hydrangea heads (white, blush, lavender) and trailing jasmine, all
 * in the warm cream / oak / rattan palette. Fine alpha cards (leaves 1-3 cm wide, flower heads
 * 10-15 cm), staggered heights, a slight sway in the vertex shader. Procedural canvas textures,
 * no image assets and no large leaves.
 */
import * as THREE from "three";

type Put = (n: string, g: THREE.BufferGeometry) => void;
type Rect = { x0: number; y0: number; x1: number; y1: number };

const swayU = { value: 0 };
/** Time for the shared sway uniform (called from the scene's update). */
export const setSwayTime = (t: number) => {
  swayU.value = t;
};

function rngOf(seed: number) {
  let s = Math.floor(seed * 9301 + 49297) % 233280;
  if (s <= 0) s += 233280;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  return { c, g };
}

function toTex(c: HTMLCanvasElement, repeat = false) {
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

/** Tapered blade from (x0, y0) to a tip, bowed through a control point. */
function bladePath(g: CanvasRenderingContext2D, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number) {
  g.beginPath();
  g.moveTo(x0 - w / 2, y0);
  g.quadraticCurveTo(cx - w * 0.35, cy, x1, y1);
  g.quadraticCurveTo(cx + w * 0.35, cy, x0 + w / 2, y0);
  g.closePath();
}

function grassTex(kind: "mondo" | "sage") {
  const { c, g } = canvas(256, 256);
  const rnd = rngOf(kind === "mondo" ? 3 : 7);
  const n = kind === "mondo" ? 46 : 30;
  for (let i = 0; i < n; i++) {
    const bx = 128 + (rnd() - 0.5) * 46;
    const spread = (rnd() - 0.5) * (kind === "mondo" ? 250 : 190);
    const hgt = kind === "mondo" ? 70 + rnd() * 80 : 120 + rnd() * 128;
    const tx = bx + spread;
    const ty = 256 - hgt;
    const mx = bx + spread * 0.12;
    const my = ty + hgt * 0.5;
    const grad = g.createLinearGradient(0, 256, 0, ty);
    if (kind === "mondo") {
      grad.addColorStop(0, "#2c4527");
      grad.addColorStop(1, rnd() < 0.5 ? "#4d7343" : "#3d6137");
    } else {
      grad.addColorStop(0, "#6f8456");
      grad.addColorStop(0.65, "#9cae72");
      grad.addColorStop(1, "#d3c690");
    }
    g.fillStyle = grad;
    bladePath(g, bx, 258, mx, my, tx, ty, kind === "mondo" ? 4.5 : 5);
    g.fill();
  }
  return toTex(c);
}

function plumeTex() {
  const { c, g } = canvas(256, 256);
  const rnd = rngOf(11);
  for (let i = 0; i < 24; i++) {
    const bx = 128 + (rnd() - 0.5) * 40;
    const tx = bx + (rnd() - 0.5) * 200;
    const ty = 256 - (110 + rnd() * 90);
    const grad = g.createLinearGradient(0, 256, 0, ty);
    grad.addColorStop(0, "#6c8454");
    grad.addColorStop(1, "#a9b97c");
    g.fillStyle = grad;
    bladePath(g, bx, 258, bx + (tx - bx) * 0.1, ty + (256 - ty) * 0.5, tx, ty, 4.2);
    g.fill();
  }
  // plume stems with soft feathery heads
  for (let i = 0; i < 7; i++) {
    const bx = 128 + (rnd() - 0.5) * 30;
    const tx = bx + (rnd() - 0.5) * 190;
    const ty = 28 + rnd() * 70;
    const cx = bx + (tx - bx) * 0.25;
    const cy = ty + (256 - ty) * 0.35;
    g.strokeStyle = "#9aa878";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(bx, 256);
    g.quadraticCurveTo(cx, cy, tx, ty);
    g.stroke();
    const dx = tx - cx;
    const dy = ty - cy;
    const L = Math.hypot(dx, dy);
    const ux = dx / L;
    const uy = dy / L;
    for (let k = 0; k < 70; k++) {
      const t = rnd();
      const px = tx - ux * t * 46;
      const py = ty - uy * t * 46;
      const a = Math.atan2(uy, ux) + (rnd() - 0.5) * 1.5;
      const len = 7 + 9 * (1 - Math.abs(t - 0.4));
      g.strokeStyle = rnd() < 0.5 ? "rgba(240,226,206,0.95)" : "rgba(233,196,194,0.95)";
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
      g.stroke();
    }
  }
  return toTex(c);
}

function lavenderTex() {
  const { c, g } = canvas(256, 256);
  const rnd = rngOf(5);
  for (let i = 0; i < 12; i++) {
    const bx = 128 + (rnd() - 0.5) * 36;
    const tx = bx + (rnd() - 0.5) * 70;
    const L = 30 + rnd() * 60;
    const grad = g.createLinearGradient(0, 256, 0, 256 - L);
    grad.addColorStop(0, "#6d8068");
    grad.addColorStop(1, "#9bab94");
    g.fillStyle = grad;
    bladePath(g, bx, 258, bx + (tx - bx) * 0.2, 256 - L * 0.55, tx + (rnd() - 0.5) * 60, 256 - L, 3.5);
    g.fill();
  }
  for (let i = 0; i < 11; i++) {
    const bx = 128 + (rnd() - 0.5) * 26;
    const tx = bx + (rnd() - 0.5) * 150;
    const ty = 36 + rnd() * 70;
    const cx = bx + (tx - bx) * 0.3;
    const cy = ty + (256 - ty) * 0.4;
    g.strokeStyle = "#7f9378";
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(bx, 256);
    g.quadraticCurveTo(cx, cy, tx, ty);
    g.stroke();
    const a = Math.atan2(ty - cy, tx - cx);
    for (let k = 0; k < 15; k++) {
      const t = k / 14;
      const px = tx - Math.cos(a) * t * 50;
      const py = ty - Math.sin(a) * t * 50;
      for (const sd of [-1, 1]) {
        g.fillStyle = (k + (sd > 0 ? 1 : 0)) % 2 ? "#8c70c7" : "#a68ee0";
        g.beginPath();
        g.ellipse(px - Math.sin(a) * sd * 3.2, py + Math.cos(a) * sd * 3.2, 5.4 - t * 1.4, 3.4, a, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  return toTex(c);
}

type Tint = { petals: string[]; centre: string };
const TINTS: Record<string, Tint> = {
  white: { petals: ["#ffffff", "#f7f4ee", "#fbf9f3"], centre: "#f0cf6a" },
  blush: { petals: ["#f6c4cd", "#f2b3bf", "#f9d8dd"], centre: "#f5dc8a" },
  lav: { petals: ["#c9b9ec", "#b7a3e4", "#d9cdf3"], centre: "#f0e08e" },
};

function bloomTex(tint: keyof typeof TINTS) {
  const { c, g } = canvas(256, 256);
  const rnd = rngOf(tint === "white" ? 13 : tint === "blush" ? 17 : 19);
  // small fine leaves behind
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 30 + rnd() * 85;
    const x = 128 + Math.cos(a) * r;
    const y = 190 - Math.abs(Math.sin(a)) * r * 0.95 + 40;
    g.fillStyle = ["#355c33", "#44703c", "#2d4f2c"][i % 3];
    g.beginPath();
    g.ellipse(x, y, 11, 5.5, rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  const T = TINTS[tint];
  const flowers = 34;
  for (let i = 0; i < flowers; i++) {
    const a = Math.PI + rnd() * Math.PI;
    const r = Math.sqrt(rnd()) * 105;
    const x = 128 + Math.cos(a) * r * 1.05;
    const y = 218 + Math.sin(a) * r * 1.05;
    const pr = 9 + rnd() * 6;
    const rot = rnd() * 6;
    g.fillStyle = T.petals[i % T.petals.length];
    for (let p = 0; p < 5; p++) {
      const pa = rot + (p / 5) * Math.PI * 2;
      g.beginPath();
      g.ellipse(x + Math.cos(pa) * pr * 0.62, y + Math.sin(pa) * pr * 0.62, pr * 0.55, pr * 0.4, pa, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = T.centre;
    g.beginPath();
    g.arc(x, y, pr * 0.22, 0, Math.PI * 2);
    g.fill();
  }
  return toTex(c);
}

function hydrangeaTex(tint: keyof typeof TINTS) {
  const { c, g } = canvas(256, 256);
  const rnd = rngOf(tint === "white" ? 23 : tint === "blush" ? 29 : 31);
  const T = TINTS[tint];
  const R = 108;
  for (let i = 0; i < 230; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * (R - 10);
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    const pr = 7 + rnd() * 3;
    g.fillStyle = T.petals[i % T.petals.length];
    const rot = rnd() * 3;
    for (let p = 0; p < 4; p++) {
      const pa = rot + (p / 4) * Math.PI * 2;
      g.beginPath();
      g.ellipse(x + Math.cos(pa) * pr * 0.5, y + Math.sin(pa) * pr * 0.5, pr * 0.5, pr * 0.42, pa, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "rgba(120,140,100,0.55)";
    g.beginPath();
    g.arc(x, y, 1.6, 0, Math.PI * 2);
    g.fill();
  }
  return toTex(c);
}

function leafyTex() {
  const { c, g } = canvas(256, 256);
  const rnd = rngOf(37);
  for (let i = 0; i < 46; i++) {
    const a = Math.PI + rnd() * Math.PI;
    const r = 18 + rnd() * 100;
    const x = 128 + Math.cos(a) * r * 1.1;
    const y = 236 + Math.sin(a) * r * 1.5;
    const rot = a + (rnd() - 0.5) * 0.9;
    g.fillStyle = ["#3d683a", "#4e7c44", "#2f5530", "#5a8750"][i % 4];
    g.beginPath();
    g.ellipse(x, y, 17, 7.5, rot, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(190,215,160,0.55)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x - Math.cos(rot) * 15, y - Math.sin(rot) * 15);
    g.lineTo(x + Math.cos(rot) * 15, y + Math.sin(rot) * 15);
    g.stroke();
  }
  return toTex(c);
}

/** Trailing jasmine: three thin vines hanging from the top with paired leaves and small white stars. */
function jasmineTex() {
  const { c, g } = canvas(256, 256);
  const rnd = rngOf(41);
  for (let v = 0; v < 6; v++) {
    const x0 = 24 + v * 42 + (rnd() - 0.5) * 18;
    const len = 160 + rnd() * 90;
    const pts: Array<[number, number]> = [];
    for (let k = 0; k <= 12; k++) pts.push([x0 + Math.sin(k * 0.9 + v) * 11, (k / 12) * len]);
    g.strokeStyle = "#4b5f3a";
    g.lineWidth = 1.7;
    g.beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    pts.forEach(([x, y], k) => {
      if (k === 0) return;
      for (const sd of [-1, 1]) {
        g.fillStyle = k % 2 ? "#3c6a3c" : "#4c7a45";
        g.beginPath();
        g.ellipse(x + sd * 7, y + 2, 8, 3.4, sd * 0.5 + 0.2, 0, Math.PI * 2);
        g.fill();
      }
      if (k % 2 === 0) {
        g.fillStyle = "#ffffff";
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2 + k;
          g.beginPath();
          g.ellipse(x + 5 + Math.cos(pa) * 3.6, y - 3 + Math.sin(pa) * 3.6, 3.5, 1.8, pa, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#f3dc86";
        g.beginPath();
        g.arc(x + 5, y - 3, 1.2, 0, Math.PI * 2);
        g.fill();
      }
    });
  }
  return toTex(c);
}

function boxwoodTex() {
  const { c, g } = canvas(256, 256);
  g.fillStyle = "#2f5230";
  g.fillRect(0, 0, 256, 256);
  const rnd = rngOf(43);
  const greens = ["#3b6636", "#4a7a41", "#35602f", "#5a8c4c", "#2c4d2b", "#639655"];
  for (let i = 0; i < 1100; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    g.fillStyle = greens[i % greens.length];
    g.beginPath();
    g.ellipse(x, y, 6.5, 3.4, rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
    if (x < 8 || x > 248) {
      g.beginPath();
      g.ellipse(x + (x < 8 ? 256 : -256), y, 6.5, 3.4, rnd() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  }
  return toTex(c, true);
}

function swayed(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSway = swayU;
    sh.vertexShader =
      "uniform float uSway;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         float sw = uv.y * uv.y;
         transformed.x += sin(uSway * 1.6 + position.x * 9.0 + position.z * 6.0) * 0.011 * sw;
         transformed.z += cos(uSway * 1.2 + position.z * 8.0 - position.x * 5.0) * 0.011 * sw;`,
      );
  };
  return m;
}

/** Plant materials; names are the scene's material keys. */
export function gardenMaterials(): Record<string, THREE.Material> {
  const card = (map: THREE.Texture, rough = 0.8, sway = true) => {
    const m = new THREE.MeshStandardMaterial({ color: "#ffffff", map, roughness: rough, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
    return sway ? swayed(m) : m;
  };
  return {
    boxwood: new THREE.MeshStandardMaterial({ color: "#ffffff", map: boxwoodTex(), roughness: 0.7, metalness: 0 }),
    mondo: card(grassTex("mondo")),
    grassSage: card(grassTex("sage")),
    plume: card(plumeTex()),
    lavender: card(lavenderTex()),
    bloomWhite: card(bloomTex("white")),
    bloomBlush: card(bloomTex("blush")),
    bloomLav: card(bloomTex("lav")),
    hydWhite: card(hydrangeaTex("white")),
    hydBlush: card(hydrangeaTex("blush")),
    hydLav: card(hydrangeaTex("lav")),
    leafy: card(leafyTex()),
    jasmine: card(jasmineTex(), 0.8, false),
    stem: new THREE.MeshStandardMaterial({ color: "#6f8a52", roughness: 0.8 }),
  };
}

export const GARDEN_MATERIAL_NAMES = ["boxwood", "mondo", "grassSage", "plume", "lavender", "bloomWhite", "bloomBlush", "bloomLav", "hydWhite", "hydBlush", "hydLav", "leafy", "jasmine"];

// ------------------------------------------------------------------ geometry

/** Vertical card, base at (x, y, z), facing `yaw`, leaning forward by `lean` radians. uv.y = 0 at the base. */
function card(put: Put, mat: string, x: number, y: number, z: number, yaw: number, w: number, h: number, lean = 0, bend = 0) {
  const g = new THREE.PlaneGeometry(w, h, 1, 4);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < p.count; k++) {
    const v = (p.getY(k) + h / 2) / h; // 0 base .. 1 tip
    const fwd = Math.sin(lean) * v * h + bend * v * v * h;
    const up = Math.cos(lean) * v * h - (bend * v * v * h * 0.25);
    p.setXYZ(k, p.getX(k), up, fwd);
  }
  g.computeVertexNormals();
  g.rotateY(yaw);
  g.translate(x, y, z);
  g.userData.uvDone = true;
  put(mat, g);
}

function crossed(put: Put, mat: string, x: number, y: number, z: number, w: number, h: number, n: number, seed: number, lean = 0.12, bend = 0.15) {
  const rnd = rngOf(seed);
  const off = rnd() * 3;
  for (let i = 0; i < n; i++) card(put, mat, x, y, z, off + (i / n) * Math.PI, w, h, (rnd() - 0.5) * 2 * lean, bend);
}

function thinStem(put: Put, x: number, y0: number, z: number, y1: number) {
  put("stem", new THREE.CylinderGeometry(0.004, 0.005, y1 - y0, 4).translate(x, (y0 + y1) / 2, z));
}

/** Low clipped boxwood: a flat-bottomed lumpy dome with a fine leaf texture. */
function boxwood(put: Put, x: number, z: number, y0: number, rx: number, h: number, seed: number) {
  const rnd = rngOf(seed);
  const rz = rx * (0.85 + 0.3 * rnd());
  const g = new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let k = 0; k < p.count; k++) {
    const lump = 1 + 0.045 * Math.sin(p.getX(k) * 9 + seed) * Math.cos(p.getZ(k) * 8 - seed);
    p.setXYZ(k, p.getX(k) * rx * lump, p.getY(k) * h * lump, p.getZ(k) * rz * lump);
    uv.setXY(k, uv.getX(k) * 4, uv.getY(k) * 2);
  }
  g.computeVertexNormals();
  g.translate(x, y0 - 0.01, z);
  g.userData.uvDone = true;
  put("boxwood", g);
}

function hydrangea(put: Put, x: number, z: number, y0: number, h: number, tint: "hydWhite" | "hydBlush" | "hydLav", seed: number) {
  const rnd = rngOf(seed);
  // leaves round the base
  crossed(put, "leafy", x, y0, z, 0.2, 0.17, 3, seed + 1, 0.2, 0.2);
  const heads = 2 + Math.floor(rnd() * 2);
  for (let i = 0; i < heads; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 0.04 + rnd() * 0.05;
    const hx = x + Math.cos(a) * r;
    const hz = z + Math.sin(a) * r;
    const hh = h * (0.75 + 0.3 * rnd());
    const s = 0.12 + 0.05 * rnd();
    thinStem(put, hx, y0, hz, y0 + hh - s * 0.3);
    // a flower head: three crossed round cards read as a ball
    for (let k = 0; k < 3; k++) {
      const g = new THREE.PlaneGeometry(s * 2, s * 2);
      g.rotateY((k / 3) * Math.PI + a);
      g.translate(hx, y0 + hh, hz);
      g.userData.uvDone = true;
      put(tint, g);
    }
  }
}

function tuft(put: Put, mat: string, x: number, z: number, y0: number, h: number, seed: number, w = 1.5) {
  crossed(put, mat, x, y0, z, h * w, h, 3, seed, 0.1, 0.3);
}

function lavenderPlant(put: Put, x: number, z: number, y0: number, h: number, seed: number) {
  crossed(put, "lavender", x, y0, z, h * 0.95, h, 3, seed, 0.1, 0.12);
}

function bloomMound(put: Put, mat: "bloomWhite" | "bloomBlush" | "bloomLav", x: number, z: number, y0: number, r: number, seed: number) {
  crossed(put, mat, x, y0, z, r * 2.1, r * 1.4, 3, seed, 0.05, 0);
  // a flat crown so it also reads from above
  const g = new THREE.PlaneGeometry(r * 1.9, r * 1.9);
  g.rotateX(-Math.PI / 2);
  g.translate(x, y0 + r * 1.0, z);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), 0.45 + uv.getY(k) * 0.5);
  g.userData.uvDone = true;
  put(mat, g);
}

/**
 * Plant a planter bed: boxwood and mondo grass near the edges, lavender, blooms and small
 * hydrangeas in the middle band, taller soft grasses on the ridge, staggered by a jittered grid.
 */
export function gardenBed(put: Put, r: Rect, top: number, seed: number) {
  const rnd = rngOf(seed * 13 + 5);
  const w = r.x1 - r.x0;
  const d = r.y1 - r.y0;
  const half = Math.min(w, d) / 2;
  const step = 0.17;
  const nx = Math.max(1, Math.round(w / step));
  const nz = Math.max(1, Math.round(d / step));
  const BL: Array<"bloomWhite" | "bloomBlush" | "bloomLav"> = ["bloomWhite", "bloomBlush", "bloomLav"];
  const HY: Array<"hydWhite" | "hydBlush" | "hydLav"> = ["hydWhite", "hydBlush", "hydLav"];
  let nBox = 0;
  for (let i = 0; i < nx; i++) {
    for (let k = 0; k < nz; k++) {
      const x = r.x0 + ((i + 0.5 + (rnd() - 0.5) * 0.7) * w) / nx;
      const z = r.y0 + ((k + 0.5 + (rnd() - 0.5) * 0.7) * d) / nz;
      const s = Math.min(1, Math.min(x - r.x0, r.x1 - x, z - r.y0, r.y1 - z) / Math.max(0.08, half)); // 0 edge .. 1 centre
      const u = rnd();
      const sd = seed * 1000 + i * 37 + k * 11;
      if (s < 0.45) {
        if (u < 0.34 && nBox++ % 2 === 0) boxwood(put, x, z, top, 0.13 + 0.05 * rnd(), 0.1 + 0.05 * rnd(), sd);
        else if (u < 0.62) tuft(put, "mondo", x, z, top, 0.12 + 0.05 * rnd(), sd, 1.8);
        else if (u < 0.86) bloomMound(put, BL[(i + k) % 2 === 0 ? 0 : 1], x, z, top, 0.07 + 0.03 * rnd(), sd);
        else lavenderPlant(put, x, z, top, 0.2 + 0.08 * rnd(), sd);
      } else if (s < 0.78) {
        if (u < 0.27) lavenderPlant(put, x, z, top, 0.3 + 0.12 * rnd(), sd);
        else if (u < 0.5) bloomMound(put, BL[(i * 2 + k) % 3], x, z, top, 0.09 + 0.03 * rnd(), sd);
        else if (u < 0.7) tuft(put, "grassSage", x, z, top, 0.28 + 0.1 * rnd(), sd, 1.2);
        else if (u < 0.86) hydrangea(put, x, z, top, 0.3 + 0.1 * rnd(), HY[(i + k) % 3], sd);
        else tuft(put, "mondo", x, z, top, 0.14, sd, 1.8);
      } else {
        if (u < 0.45) tuft(put, "plume", x, z, top, 0.5 + 0.22 * rnd(), sd, 1.15);
        else if (u < 0.75) hydrangea(put, x, z, top, 0.4 + 0.14 * rnd(), HY[(i + 2 * k) % 3], sd);
        else lavenderPlant(put, x, z, top, 0.42 + 0.14 * rnd(), sd);
      }
    }
  }
}

/** Low planting strip of a planter-bench (rear half of the box): boxwood, mondo, lavender, white blooms. */
export function benchStrip(put: Put, x0: number, x1: number, z0: number, z1: number, top: number, seed: number) {
  const rnd = rngOf(seed * 7 + 3);
  const n = Math.max(2, Math.round((x1 - x0) / 0.19));
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
    const z = (z0 + z1) / 2 + (rnd() - 0.5) * (z1 - z0) * 0.4;
    const u = (i + Math.floor(rnd() * 2)) % 5;
    const sd = seed * 100 + i;
    if (u === 0) boxwood(put, x, z, top, 0.09, 0.09, sd);
    else if (u === 1) lavenderPlant(put, x, z, top, 0.3, sd);
    else if (u === 2) bloomMound(put, i % 2 ? "bloomLav" : "bloomWhite", x, z, top, 0.085, sd);
    else if (u === 3) bloomMound(put, i % 2 ? "bloomBlush" : "bloomWhite", x, z, top, 0.085, sd);
    else tuft(put, "grassSage", x, z, top, 0.32, sd, 1.1);
  }
}

/** Jasmine trailing over a planter face: a hanging card just outside the cladding. face = outward unit (nx, nz). */
export function jasmineHang(put: Put, cx: number, cz: number, nx: number, nz: number, w: number, topY: number, drop: number) {
  const g = new THREE.PlaneGeometry(w, drop);
  g.rotateY(Math.atan2(nx, nz));
  g.translate(cx + nx * 0.03, topY - drop / 2, cz + nz * 0.03);
  g.userData.uvDone = true;
  put("jasmine", g);
}
