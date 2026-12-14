/**
 * (t83) Elementos del interior y bordes del Parque Principal de Cocorná según la vuelta completa
 * de fotos del cliente (ago-2025). Solo lo que aparece en las fotos:
 *  - jardineras elevadas de ladrillo a la vista (0.4–0.6 m) con remate de concreto, reja verde
 *    baja de barrotes verticales (~0.6 m), arbustos pequeños y cubresuelo;
 *  - senderos en adoquín de arcilla rojo/terracota y concreto gris;
 *  - letras 3D "COCORNÁ" en mosaico de colores sobre pedestal pintado amarillo/azul;
 *  - camas elásticas con malla negra (postes amarillos; postes rojos con pelotas; marco verde
 *    oscuro) y valla metálica blanca;
 *  - graderío escalonado de concreto gris hacia la iglesia;
 *  - puestos de venta en la esquina (carros inoxidables, toldos de lona blanca o de lámina,
 *    sombrillas azul y rojo/blanco, sillas plásticas) y conos naranja cerca de la iglesia;
 *  - postes de luz altos tipo "cuello de cisne" (poste gris con brazo curvo);
 *  - muchas motos en filas apretadas perpendiculares al andén y un par de camionetas blancas;
 *  - kiosquito / pérgola de techo verde en medio de los árboles.
 */
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import fontJson from "three/examples/fonts/helvetiker_bold.typeface.json" with { type: "json" };
import type { Put } from "../core/geometry.ts";
import { box, canvasTexture, cyl, limb, placer, rng, sector } from "./parqueKit.ts";
import { arbusto, carroInox, sillaPlastica } from "./frenteKit.ts";
import { cubresuelo } from "./arboles.ts";

const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

function repeatTex(t: THREE.Texture, srgb = true) {
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Mosaico de baldosín partido: teselas irregulares de color sobre fragua clara. */
function mosaico(seed: number, colors: string[]) {
  const r = rng(seed);
  return repeatTex(
    canvasTexture(256, 256, (g) => {
      g.fillStyle = "#e9e6dc";
      g.fillRect(0, 0, 256, 256);
      const cell = 16;
      for (let y = 0; y < 256; y += cell)
        for (let x = 0; x < 256; x += cell) {
          g.fillStyle = colors[Math.floor(r() * colors.length)];
          const j = () => (r() - 0.5) * 4;
          g.beginPath();
          g.moveTo(x + 1.5 + j(), y + 1.5 + j());
          g.lineTo(x + cell - 1.5 + j(), y + 1.5 + j());
          g.lineTo(x + cell - 1.5 + j(), y + cell - 1.5 + j());
          g.lineTo(x + 1.5 + j(), y + cell - 1.5 + j());
          g.closePath();
          g.fill();
          if (r() < 0.25) {
            g.fillStyle = "rgba(255,255,255,0.25)";
            g.fillRect(x + 3, y + 3, 4, 3);
          }
        }
      // motivos: flores / círculos de otro color
      for (let k = 0; k < 6; k++) {
        const cx = r() * 256;
        const cy = r() * 256;
        const c = colors[Math.floor(r() * colors.length)];
        for (let a = 0; a < 8; a++) {
          g.fillStyle = c;
          g.beginPath();
          g.arc(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18, 6, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#f3d23a";
        g.beginPath();
        g.arc(cx, cy, 8, 0, Math.PI * 2);
        g.fill();
      }
    }),
  );
}

export function propsMaterials(): Record<string, THREE.Material> {
  // adoquín de arcilla: hiladas trabadas de 20×10 cm, tonos terracota variados, juntas de arena
  const r = rng(5);
  const adoq = canvasTexture(256, 256, (g) => {
    g.fillStyle = "#b9a58a";
    g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 16; row++)
      for (let col = -1; col < 9; col++) {
        const x = col * 32 + (row % 2 ? 16 : 0);
        const y = row * 16;
        const t = r();
        const R = 150 + t * 50;
        g.fillStyle = "rgb(" + Math.round(R) + "," + Math.round(R * 0.46 + r() * 12) + "," + Math.round(R * 0.32) + ")";
        g.fillRect(x + 1.2, y + 1.2, 29.6, 13.6);
        g.fillStyle = "rgba(0,0,0," + (0.05 + r() * 0.12).toFixed(2) + ")";
        g.fillRect(x + 1.2, y + 10, 29.6, 4.8);
      }
  });
  const net = canvasTexture(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    g.strokeStyle = "rgba(10,10,10,1)";
    g.lineWidth = 5;
    g.strokeRect(0, 0, 64, 64);
  });
  const netT = repeatTex(net);
  return {
    ppAdoquinRojo: std("#ffffff", 0.88, { map: repeatTex(adoq) }),
    ppTierra: std("#3a2c21", 1),
    ppMos0: std("#ffffff", 0.35, { map: mosaico(1, ["#1f5fb8", "#2e86de", "#1b3f8f", "#5bb8f0", "#f2f2f2"]) }),
    ppMos1: std("#ffffff", 0.35, { map: mosaico(2, ["#2e9d43", "#62c25a", "#1f6d34", "#b8e05a", "#f3d23a"]) }),
    ppMos2: std("#ffffff", 0.35, { map: mosaico(3, ["#e64a9a", "#f27ab8", "#b8247a", "#f3d23a", "#ffffff"]) }),
    ppMos3: std("#ffffff", 0.35, { map: mosaico(4, ["#7b3fb3", "#a46cd8", "#4f2a8a", "#2e86de", "#f27ab8"]) }),
    ppMos4: std("#ffffff", 0.35, { map: mosaico(6, ["#f3c623", "#f5a623", "#ffe066", "#2e9d43", "#e64a9a"]) }),
    ppAmarillo: std("#e9c12b", 0.6),
    ppAzul: std("#2560b5", 0.55),
    ppNegro: std("#161616", 0.8),
    ppNet: new THREE.MeshStandardMaterial({ color: "#111", map: netT, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 }),
    ppPosteRojo: std("#c62420", 0.4, { metalness: 0.4 }),
    ppPosteAmarillo: std("#f0c419", 0.4, { metalness: 0.4 }),
    ppVerdeOscuro: std("#1f3b27", 0.45, { metalness: 0.35 }),
    ppAzulPad: std("#2152a6", 0.55),
    ppRojoPad: std("#b8231f", 0.55),
    ppGloboVerde: std("#3fae3a", 0.3),
    ppGloboRosa: std("#ee6fae", 0.3),
    ppGloboAzul: std("#2f7fe0", 0.3),
    ppVerdePad: std("#2f8a3a", 0.55),
    ppBola0: std("#e53935", 0.4),
    ppBola1: std("#fdd835", 0.4),
    ppBola2: std("#1e88e5", 0.4),
    ppBola3: std("#43a047", 0.4),
    ppBlancoMetal: std("#ecebe7", 0.35, { metalness: 0.4 }),
    ppGrisPoste: std("#8f9498", 0.45, { metalness: 0.55 }),
    ppLuz: std("#fff6dd", 0.3, { emissive: new THREE.Color("#fff1cc"), emissiveIntensity: 0.6 }),
    ppCono: std("#f0601a", 0.55),
    ppLona: std("#f1f0ea", 0.85, { side: THREE.DoubleSide }),
    ppSombAzul: std("#1f5fb0", 0.8, { side: THREE.DoubleSide }),
    ppSombRoja: std("#c9302c", 0.8, { side: THREE.DoubleSide }),
    ppSombBlanca: std("#f3f3ef", 0.8, { side: THREE.DoubleSide }),
    ppTechoVerde: std("#3d7a3c", 0.55, { metalness: 0.2, side: THREE.DoubleSide }),
    ppAutoBlanco: std("#eceeed", 0.3, { metalness: 0.35 }),
    ppVidrioAuto: std("#1d2328", 0.12, { metalness: 0.6 }),
    ppLlanta: std("#1a1a1a", 0.9),
    ppFaro: std("#f4f1e4", 0.2, { emissive: new THREE.Color("#3a3a30") }),
    ppStop: std("#b3201c", 0.3),
    ppMotoNegra: std("#151618", 0.32, { metalness: 0.45 }),
    ppMotoAzul: std("#1b4fa8", 0.3, { metalness: 0.45 }),
    ppMotoRoja: std("#b51f1c", 0.3, { metalness: 0.45 }),
    ppMotoBlanca: std("#e8e9e6", 0.3, { metalness: 0.35 }),
    ppMotoGris: std("#5d6266", 0.32, { metalness: 0.5 }),
  };
}
export const PROPS_MATERIALS = [
  "ppAdoquinRojo", "ppTierra", "ppMos0", "ppMos1", "ppMos2", "ppMos3", "ppMos4", "ppAmarillo", "ppAzul", "ppNegro", "ppNet",
  "ppPosteRojo", "ppPosteAmarillo", "ppVerdeOscuro", "ppAzulPad", "ppVerdePad", "ppRojoPad", "ppGloboVerde", "ppGloboRosa", "ppGloboAzul", "ppBola0", "ppBola1", "ppBola2", "ppBola3",
  "ppBlancoMetal", "ppGrisPoste", "ppLuz", "ppCono", "ppLona", "ppSombAzul", "ppSombRoja", "ppSombBlanca", "ppTechoVerde",
  "ppAutoBlanco", "ppVidrioAuto", "ppLlanta", "ppFaro", "ppStop", "ppMotoNegra", "ppMotoAzul", "ppMotoRoja", "ppMotoBlanca", "ppMotoGris",
];
export const PROPS_TILE: Record<string, number | [number, number]> = {
  ppAdoquinRojo: 1.6, ppMos0: 1.4, ppMos1: 1.4, ppMos2: 1.4, ppMos3: 1.4, ppMos4: 1.4,
};

// ------------------------------------------------------------------ jardineras elevadas
/** Altura de la jardinera elevada sobre el piso (m). */
export const JARD_H = 0.5;

function ellipse(g: THREE.BufferGeometry, x: number, y: number, k: number) {
  g.scale(1, 1, k);
  g.translate(x, 0, y);
  return g;
}

/** Reja verde baja de barrotes verticales sobre un contorno cerrado (pts en planta). */
export function rejaBarrotes(put: Put, pts: number[][], h: number, H = 0.6, step = 0.13) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    put("tRejaVerde", limb([a[0], h + H, a[1]], [b[0], h + H, b[1]], 0.018, 0.018, 5));
    put("tRejaVerde", limb([a[0], h + 0.08, a[1]], [b[0], h + 0.08, b[1]], 0.012, 0.012, 4));
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = Math.max(1, Math.round(L / step));
    for (let k = 0; k < m; k++) {
      const t = k / m;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      put("tRejaVerde", cyl(x, y, h, h + H, 0.009, 0.009, 3, true));
    }
    if (i % 3 === 0) put("tRejaVerde", box(a[0] - 0.022, h, a[1] - 0.022, a[0] + 0.022, h + H + 0.05, a[1] + 0.022));
  }
}

/**
 * Jardinera elevada redonda u ovalada de ladrillo a la vista con remate de concreto, reja verde,
 * tierra, arbustos y cubresuelo. rx/ry semiejes exteriores; hueco = radio libre para el tronco.
 */
export function jardineraElevada(put: Put, x: number, y: number, h: number, rx: number, ry: number, seed: number, hueco: number) {
  const k = ry / rx;
  const H = JARD_H;
  put("fLadrillo", ellipse(sector(0, 0, rx - 0.22, rx, 0, Math.PI * 2, h - 0.3, h + H - 0.06, 48), x, y, k));
  put("pkConcreto", ellipse(sector(0, 0, rx - 0.26, rx + 0.035, 0, Math.PI * 2, h + H - 0.06, h + H, 48), x, y, k));
  put("ppTierra", ellipse(cyl(0, 0, h - 0.3, h + H - 0.1, rx - 0.22, rx - 0.22, 36), x, y, k));
  const ring: number[][] = [];
  const n = Math.max(16, Math.round((2 * Math.PI * Math.max(rx, ry)) / 0.9));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    ring.push([x + (rx - 0.12) * Math.cos(a), y + (ry - 0.12) * Math.sin(a)]);
  }
  rejaBarrotes(put, ring, h + H);
  plantasJardinera(put, x, y, h + H - 0.1, rx - 0.45, ry - 0.45, seed, hueco);
}

/** Arbustos pequeños + cubresuelo dentro de una jardinera elíptica. */
function plantasJardinera(put: Put, x: number, y: number, g: number, ax: number, ay: number, seed: number, hueco: number) {
  const r = rng(seed);
  const area = Math.PI * ax * ay;
  const n = Math.min(4, Math.max(2, Math.round(area / 8)));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.6;
    const t = 0.55 + r() * 0.4;
    const px = x + Math.cos(a) * ax * t;
    const py = y + Math.sin(a) * ay * t;
    if (Math.hypot(px - x, py - y) < hueco + 0.4) continue;
    arbusto(put, px, py, g, 0.4 + r() * 0.2, 0.24 + r() * 0.1, seed * 7 + i, r() < 0.35, r() < 0.3);
  }
  cubresuelo(put, x, y, g, ax + 0.2, ay + 0.2, hueco, seed + 99);
}

/** Jardinera elevada alargada (rectangular de esquinas redondeadas). */
export function jardineraElevadaRect(put: Put, x0: number, y0: number, x1: number, y1: number, h: number, seed: number) {
  const H = JARD_H;
  const w = 0.22;
  for (const [a, b, c, d] of [
    [x0, y0, x1, y0 + w],
    [x0, y1 - w, x1, y1],
    [x0, y0 + w, x0 + w, y1 - w],
    [x1 - w, y0 + w, x1, y1 - w],
  ]) {
    put("fLadrillo", box(a, h - 0.3, b, c, h + H - 0.06, d));
    put("pkConcreto", box(a - 0.03, h + H - 0.06, b - 0.03, c + 0.03, h + H, d + 0.03));
  }
  put("ppTierra", box(x0 + w, h - 0.3, y0 + w, x1 - w, h + H - 0.1, y1 - w));
  const i = 0.11;
  rejaBarrotes(put, [[x0 + i, y0 + i], [x1 - i, y0 + i], [x1 - i, y1 - i], [x0 + i, y1 - i]], h + H);
  const r = rng(seed);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const L = Math.max(x1 - x0, y1 - y0);
  const n = Math.max(2, Math.round(L / 1.8));
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const px = x1 - x0 >= y1 - y0 ? x0 + 0.5 + (x1 - x0 - 1) * t : cx + (r() - 0.5) * 0.6;
    const py = x1 - x0 >= y1 - y0 ? cy + (r() - 0.5) * 0.6 : y0 + 0.5 + (y1 - y0 - 1) * t;
    arbusto(put, px, py, h + H - 0.1, 0.4 + r() * 0.2, 0.25 + r() * 0.1, seed * 5 + k, r() < 0.4, r() < 0.3);
  }
  cubresuelo(put, cx, cy, h + H - 0.1, (x1 - x0) / 2 - 0.25, (y1 - y0) / 2 - 0.25, 0, seed + 7, true);
}

// ------------------------------------------------------------------ letras COCORNÁ
const font = new FontLoader().parse(fontJson as never);

/** Espeja en X (el mundo está espejado) y corrige el sentido de giro de los triángulos. */
function mirrorX(g: THREE.BufferGeometry) {
  const geo = g.index ? g.toNonIndexed() : g;
  geo.scale(-1, 1, 1);
  for (const name of ["position", "normal", "uv"]) {
    const at = geo.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!at) continue;
    const s = at.itemSize;
    const arr = at.array as Float32Array;
    for (let t = 0; t < at.count; t += 3)
      for (let c = 0; c < s; c++) {
        const i1 = (t + 1) * s + c;
        const i2 = (t + 2) * s + c;
        const tmp = arr[i1];
        arr[i1] = arr[i2];
        arr[i2] = tmp;
      }
    at.needsUpdate = true;
  }
  return geo;
}

/**
 * Letras "COCORNÁ" de ~1.2 m de alto en mosaico de colores sobre pedestal bajo pintado
 * amarillo con franja azul. (x, y) centro; a = rumbo del frente (placer).
 */
export function letrasCocorna(put: Put, x: number, y: number, h: number, a: number, mirror = true) {
  const p = placer(put, x, y, h, a);
  const word = ["C", "O", "C", "O", "R", "N", "A"];
  const size = 1.2; // altura de las mayúsculas ≈ 1.25 m
  const geos: THREE.BufferGeometry[] = [];
  const widths: number[] = [];
  let capH = 0;
  for (const ch of word) {
    const g = new TextGeometry(ch, { font, size, depth: 0.32, curveSegments: 6, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 1 });
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    g.translate(-bb.min.x, -bb.min.y, -0.16);
    geos.push(g);
    widths.push(bb.max.x - bb.min.x);
    capH = Math.max(capH, bb.max.y - bb.min.y);
  }
  const gap = 0.12;
  const total = widths.reduce((s, w) => s + w, 0) + gap * (word.length - 1);
  const plinthH = 0.45;
  // pedestal amarillo con franja roja fina y remate azul
  p("ppAmarillo", box(-total / 2 - 0.35, 0, -0.5, total / 2 + 0.35, plinthH - 0.17, 0.5));
  p("ppRojoPad", box(-total / 2 - 0.36, plinthH - 0.17, -0.51, total / 2 + 0.36, plinthH - 0.12, 0.51));
  p("ppAzul", box(-total / 2 - 0.37, plinthH - 0.12, -0.52, total / 2 + 0.37, plinthH, 0.52));
  let cx = -total / 2;
  geos.forEach((g, i) => {
    g.translate(cx, plinthH, 0);
    const mat = "ppMos" + [0, 1, 2, 3, 4, 0, 2][i];
    const gg = mirror ? mirrorX(g) : g;
    p(mat, gg);
    if (i === word.length - 1) {
      // tilde de la Á (la fuente no la trae): cuña inclinada sobre la A
      const tilde = box(-0.07, 0, -0.14, 0.07, 0.28, 0.14);
      tilde.rotateZ(-0.75);
      const ax = cx + widths[i] * 0.62;
      tilde.translate(mirror ? -ax : ax, plinthH + capH + 0.06, 0);
      p("ppMos4", tilde);
    }
    cx += widths[i] + gap;
  });
}

// ------------------------------------------------------------------ camas elásticas
function malla(R: number, h0: number, h1: number) {
  const g = new THREE.CylinderGeometry(R, R, h1 - h0, 40, 1, true);
  g.translate(0, (h0 + h1) / 2, 0);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ((2 * Math.PI * R) / 0.09), uv.getY(i) * ((h1 - h0) / 0.09));
  g.userData.uvDone = true;
  return g;
}
function mallaPlano(w: number, hgt: number) {
  const g = new THREE.PlaneGeometry(w, hgt);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / 0.09), uv.getY(i) * (hgt / 0.09));
  g.userData.uvDone = true;
  return g;
}
function pelotas(put: Put, x: number, y: number, h: number, ax: number, ay: number, n: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const s = new THREE.SphereGeometry(0.085, 7, 5);
    s.translate(x + Math.cos(a) * ax * d, h + 0.08 + (r() < 0.2 ? 0.16 : 0), y + Math.sin(a) * ay * d);
    put("ppBola" + Math.floor(r() * 4), s);
  }
}

/** Cama elástica redonda con malla negra; poste/marco/protector según la foto. */
export function trampolinRedondo(put: Put, x: number, y: number, h: number, R: number, poste: string, marco: string, pad: string, bolas: number, seed: number, globos = false) {
  const p = placer(put, x, y, h, 0);
  const top = 0.78;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const a2 = a + 0.35;
    p(marco, limb([R * Math.cos(a), 0, R * Math.sin(a)], [R * Math.cos(a), top, R * Math.sin(a)], 0.022, 0.022, 6));
    p(marco, limb([R * Math.cos(a2), 0, R * Math.sin(a2)], [R * Math.cos(a2), top, R * Math.sin(a2)], 0.022, 0.022, 6));
    p(marco, limb([R * Math.cos(a), 0.02, R * Math.sin(a)], [R * Math.cos(a2), 0.02, R * Math.sin(a2)], 0.02, 0.02, 5));
  }
  const fr = new THREE.TorusGeometry(R, 0.028, 6, 48);
  fr.rotateX(Math.PI / 2);
  fr.translate(0, top, 0);
  p(marco, fr);
  p(pad, sector(0, 0, R - 0.32, R + 0.04, 0, Math.PI * 2, top - 0.01, top + 0.05, 48));
  p("ppNegro", cyl(0, 0, top - 0.03, top, R - 0.32, R - 0.32, 40));
  const np = 8;
  for (let k = 0; k < np; k++) {
    const a = (k / np) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    p(poste, limb([R * c, top, R * s], [R * c, 2.35, R * s], 0.024, 0.024, 6));
    p(poste, limb([R * c, 2.35, R * s], [(R - 0.12) * c, 2.68, (R - 0.12) * s], 0.024, 0.024, 6));
    p("ppNegro", limb([R * c, top + 0.05, R * s], [R * c, 1.5, R * s], 0.04, 0.04, 6)); // espuma
    if (globos) {
      // globos de colores (verde, rosa, azul) sobre la punta de cada poste
      const gl = new THREE.SphereGeometry(0.17, 10, 8);
      gl.scale(1, 1.15, 1);
      gl.translate((R - 0.12) * c, 2.68 + 0.19, (R - 0.12) * s);
      p(["ppGloboVerde", "ppGloboRosa", "ppGloboAzul"][k % 3], gl);
    }
  }
  p("ppNet", malla(R - 0.03, top + 0.05, 2.62));
  const ring = new THREE.TorusGeometry(R - 0.12, 0.012, 4, 48);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, 2.66, 0);
  p("ppNegro", ring);
  if (bolas) pelotas(p, 0, 0, top, R - 0.5, R - 0.5, bolas, seed);
}

/** Cama elástica rectangular de postes rojos con pelotas de colores. */
export function trampolinRect(put: Put, x: number, y: number, h: number, a: number, w: number, d: number, bolas: number, seed: number, poste = "ppPosteRojo", pad = "ppAzulPad") {
  const p = placer(put, x, y, h, a);
  const top = 0.8;
  const hw = w / 2;
  const hd = d / 2;
  const corners = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
  for (const [cx, cz] of corners) p(poste, limb([cx, 0, cz], [cx, top, cz], 0.03, 0.03, 6));
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i];
    const [bx, bz] = corners[(i + 1) % 4];
    p(poste, limb([ax, top, az], [bx, top, bz], 0.035, 0.035, 6));
    p(poste, limb([ax, 0.03, az], [bx, 0.03, bz], 0.025, 0.025, 5));
  }
  p(pad, box(-hw - 0.05, top - 0.01, -hd - 0.05, hw + 0.05, top + 0.06, -hd + 0.25));
  p(pad, box(-hw - 0.05, top - 0.01, hd - 0.25, hw + 0.05, top + 0.06, hd + 0.05));
  p(pad, box(-hw - 0.05, top - 0.01, -hd + 0.25, -hw + 0.25, top + 0.06, hd - 0.25));
  p(pad, box(hw - 0.25, top - 0.01, -hd + 0.25, hw + 0.05, top + 0.06, hd - 0.25));
  p("ppNegro", box(-hw + 0.25, top - 0.03, -hd + 0.25, hw - 0.25, top, hd - 0.25));
  const posts = [[-hw, -hd], [0, -hd], [hw, -hd], [hw, hd], [0, hd], [-hw, hd]];
  for (const [cx, cz] of posts) p(poste, limb([cx, top, cz], [cx, 2.6, cz], 0.028, 0.028, 6));
  for (const [ax, az, bx, bz] of [[-hw, -hd, hw, -hd], [-hw, hd, hw, hd], [-hw, -hd, -hw, hd], [hw, -hd, hw, hd]])
    p(poste, limb([ax, 2.6, az], [bx, 2.6, bz], 0.022, 0.022, 5));
  const sides: Array<[number, number, number, number]> = [
    [0, -hd, w, 0],
    [0, hd, w, 0],
    [-hw, 0, d, Math.PI / 2],
    [hw, 0, d, Math.PI / 2],
  ];
  for (const [cx, cz, L, rot] of sides) {
    const g = mallaPlano(L, 2.6 - top - 0.05);
    g.rotateY(rot);
    g.translate(cx, (2.6 + top + 0.05) / 2, cz);
    p("ppNet", g);
  }
  if (bolas) pelotas(p, 0, 0, top, hw - 0.4, hd - 0.4, bolas, seed);
}

/** Valla metálica blanca de contención (tramos de 2 m sobre patas planas). */
export function vallaBlanca(put: Put, x0: number, y0: number, x1: number, y1: number, h: number) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  const a = Math.atan2(y1 - y0, x1 - x0);
  const n = Math.max(1, Math.round(L / 2.05));
  for (let s = 0; s < n; s++) {
    const t0 = (s / n) * L;
    const sl = L / n - 0.05;
    const p = placer(put, x0 + Math.cos(a) * t0, y0 + Math.sin(a) * t0, h, a);
    for (const u of [0.05, sl - 0.05]) {
      p("ppBlancoMetal", limb([u, 0.02, 0], [u, 1.05, 0], 0.017, 0.017, 6));
      p("ppBlancoMetal", box(u - 0.03, 0, -0.3, u + 0.03, 0.03, 0.3));
    }
    p("ppBlancoMetal", limb([0.05, 1.05, 0], [sl - 0.05, 1.05, 0], 0.017, 0.017, 6));
    p("ppBlancoMetal", limb([0.05, 0.12, 0], [sl - 0.05, 0.12, 0], 0.017, 0.017, 6));
    for (let k = 1; k < 17; k++) {
      const u = 0.05 + ((sl - 0.1) * k) / 17;
      p("ppBlancoMetal", box(u - 0.006, 0.12, -0.006, u + 0.006, 1.05, 0.006));
    }
  }
}

// ------------------------------------------------------------------ graderío
/** Graderío escalonado de concreto gris; sube hacia la cara y0 (frente hacia y1). */
export function graderio(put: Put, x0: number, x1: number, yFront: number, yBack: number, h: number, steps = 4) {
  const tread = (yFront - yBack) / steps;
  const rise = 0.42;
  for (let k = 0; k < steps; k++) {
    const yA = yFront - k * tread;
    put("pkConcreto", box(x0, h - 0.05, yBack, x1, h + rise * (k + 1), yA));
    put("ppNegro", box(x0, h + rise * (k + 1) - 0.004, yA - 0.04, x1, h + rise * (k + 1) + 0.002, yA + 0.004));
  }
  // muros laterales
  for (const xx of [x0 - 0.2, x1]) put("pkConcreto", box(xx, h - 0.05, yBack, xx + 0.2, h + rise * steps + 0.1, yFront));
}

// ------------------------------------------------------------------ puestos de venta
export function sombrillaVendedor(put: Put, x: number, y: number, h: number, R: number, matA: string, matB: string) {
  put("ppGrisPoste", cyl(x, y, h, h + 2.3, 0.022, 0.022, 6));
  put("ppNegro", cyl(x, y, h, h + 0.08, 0.25, 0.28, 10));
  const n = 8;
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2;
    const a1 = ((k + 1) / n) * Math.PI * 2;
    const g = new THREE.BufferGeometry();
    const tip = [x, h + 2.5, y];
    const A = [x + R * Math.cos(a0), h + 2.05, y + R * Math.sin(a0)];
    const B = [x + R * Math.cos(a1), h + 2.05, y + R * Math.sin(a1)];
    g.setAttribute("position", new THREE.Float32BufferAttribute([...tip, ...A, ...B], 3));
    g.computeVertexNormals();
    put(k % 2 ? matB : matA, g);
  }
}
/** Toldo de lona blanca de cuatro aguas sobre armazón metálico con mesa. */
export function toldoLona(put: Put, x: number, y: number, h: number, a: number, w: number) {
  const p = placer(put, x, y, h, a);
  const hw = w / 2;
  for (const [cx, cz] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) p("ppGrisPoste", limb([cx, 0, cz], [cx, 2.2, cz], 0.022, 0.022, 6));
  const tip = [0, 2.85, 0];
  const c = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.BufferGeometry();
    const A = c[i];
    const B = c[(i + 1) % 4];
    g.setAttribute("position", new THREE.Float32BufferAttribute([...tip, A[0], 2.2, A[1], B[0], 2.2, B[1]], 3));
    g.computeVertexNormals();
    p("ppLona", g);
    p("ppLona", box(Math.min(A[0], B[0]) - 0.01, 2.0, Math.min(A[1], B[1]) - 0.01, Math.max(A[0], B[0]) + 0.01, 2.2, Math.max(A[1], B[1]) + 0.01));
  }
  p("tPlastico", box(-hw + 0.2, 0.72, -0.35, hw - 0.2, 0.76, 0.35));
  for (const cx of [-hw + 0.3, hw - 0.3]) p("ppGrisPoste", limb([cx, 0, 0], [cx, 0.72, 0], 0.015, 0.015, 4));
}
/** Puesto con techo de lámina galvanizada y mostrador inoxidable. */
export function puestoLamina(put: Put, x: number, y: number, h: number, a: number) {
  const p = placer(put, x, y, h, a);
  for (const [cx, cz] of [[-1.1, -0.8], [1.1, -0.8], [1.1, 0.8], [-1.1, 0.8]]) p("ppGrisPoste", box(cx - 0.03, 0, cz - 0.03, cx + 0.03, cz > 0 ? 2.25 : 2.45, cz + 0.03));
  const roof = box(-1.3, 0, -1.05, 1.3, 0.025, 1.05);
  roof.rotateX(-0.1);
  roof.translate(0, 2.37, 0);
  p("tLaminaGalv", roof);
  p("tInox", box(-1.05, 0, -0.75, 1.05, 0.95, -0.2));
  p("tInox", box(-1.1, 0.95, -0.8, 1.1, 0.99, -0.15));
  p("tGasGris", box(-1.0, 0.99, -0.7, 0.2, 1.25, -0.3));
}
/** Cono de tránsito naranja con franja reflectiva. */
export function cono(put: Put, x: number, y: number, h: number) {
  put("ppNegro", box(x - 0.18, h, y - 0.18, x + 0.18, h + 0.03, y + 0.18));
  put("ppCono", cyl(x, y, h + 0.03, h + 0.72, 0.025, 0.14, 12));
  put("ppBlancoMetal", cyl(x, y, h + 0.36, h + 0.47, 0.08, 0.095, 12));
}

// ------------------------------------------------------------------ poste cuello de cisne
export function posteCisne(put: Put, x: number, y: number, h: number, a: number) {
  const p = placer(put, x, y, h, a);
  p("ppGrisPoste", box(-0.18, 0, -0.18, 0.18, 0.5, 0.18));
  p("ppGrisPoste", limb([0, 0.5, 0], [0, 7.4, 0], 0.1, 0.065, 10));
  const R = 0.9;
  let prev = [0, 7.4, 0];
  for (let k = 1; k <= 8; k++) {
    const t = (k / 8) * Math.PI * 0.62;
    const pt = [R - R * Math.cos(t), 7.4 + R * Math.sin(t), 0];
    p("ppGrisPoste", limb(prev, pt, 0.055, 0.055, 7));
    prev = pt;
  }
  const end = prev;
  p("ppGrisPoste", limb(end, [end[0] + 0.55, end[1] - 0.12, 0], 0.05, 0.05, 7));
  const hx = end[0] + 0.85;
  const hy = end[1] - 0.2;
  const head = new THREE.SphereGeometry(0.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  head.scale(1.5, 0.45, 0.85);
  head.translate(hx, hy, 0);
  p("ppGrisPoste", head);
  const lens = new THREE.CircleGeometry(0.28, 12);
  lens.rotateX(Math.PI / 2);
  lens.scale(1.5, 1, 0.85);
  lens.translate(hx, hy - 0.005, 0);
  p("ppLuz", lens);
}

// ------------------------------------------------------------------ motos y camionetas
/** Moto de detalle medio (~1000 triángulos) para las filas largas. Eje a lo largo de x local (+x = adelante). */
export function motoFila(put: Put, x: number, y: number, h: number, a: number, paint: string, seed: number) {
  const r = rng(seed);
  const p0 = placer(put, x, y, h, a);
  const lean = 0.07 + r() * 0.05;
  const p: Put = (n, g) => {
    g.rotateX(lean);
    p0(n, g);
  };
  const scooter = r() < 0.28;
  const wr = scooter ? 0.23 : 0.29;
  const wy = wr + 0.05;
  const fx = scooter ? 0.62 : 0.68;
  const bx = scooter ? -0.6 : -0.64;
  for (const wx of [fx, bx]) {
    const t = new THREE.TorusGeometry(wr, 0.058, 4, 12);
    t.translate(wx, wy, 0);
    p("ppLlanta", t);
    const rim = new THREE.TorusGeometry(wr - 0.06, 0.012, 3, 10);
    rim.translate(wx, wy, 0);
    p("tInox", rim);
    const disc = cyl(0, 0, -0.02, 0.02, wr - 0.07, wr - 0.07, 9);
    disc.rotateX(Math.PI / 2);
    disc.translate(wx, wy, 0);
    p("ppNegro", disc);
    const hub = cyl(0, 0, -0.07, 0.07, 0.055, 0.055, 8);
    hub.rotateX(Math.PI / 2);
    hub.translate(wx, wy, 0);
    p("tInox", hub);
  }
  // horquilla, manubrio, espejos, farola con carenado
  const top = [fx - 0.2, scooter ? 1.0 : 0.98];
  for (const s of [-0.075, 0.075]) p("tInox", limb([fx, wy, s], [top[0], top[1], s], 0.022, 0.027, 4));
  p("ppNegro", limb([top[0] - 0.03, top[1] + 0.03, -0.36], [top[0] - 0.03, top[1] + 0.03, 0.36], 0.014, 0.014, 4));
  for (const s of [-1, 1]) {
    p("ppNegro", limb([top[0] - 0.03, top[1] + 0.03, s * 0.3], [top[0] - 0.05, top[1] + 0.03, s * 0.39], 0.02, 0.02, 4));
    p("ppNegro", limb([top[0] - 0.03, top[1] + 0.04, s * 0.2], [top[0] - 0.08, top[1] + 0.27, s * 0.27], 0.006, 0.006, 3));
    const m = new THREE.SphereGeometry(0.045, 6, 3);
    m.scale(0.4, 1, 1.3);
    m.translate(top[0] - 0.08, top[1] + 0.29, s * 0.28);
    p("ppNegro", m);
  }
  const cow = new THREE.SphereGeometry(0.13, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.62);
  cow.rotateZ(-Math.PI / 2);
  cow.scale(0.9, 1, 1.1);
  cow.translate(top[0] + 0.07, top[1] - 0.06, 0);
  p(paint, cow);
  const lens = new THREE.CircleGeometry(0.075, 12);
  lens.rotateY(Math.PI / 2);
  lens.translate(top[0] + 0.19, top[1] - 0.06, 0);
  p("ppFaro", lens);
  // guardabarros delantero
  const ff = new THREE.TorusGeometry(wr + 0.03, 0.06, 4, 10, Math.PI * 0.6);
  ff.scale(1, 1, 0.8);
  ff.rotateZ(Math.PI * 0.18);
  ff.translate(fx, wy, 0);
  p(scooter ? paint : "ppNegro", ff);
  if (scooter) {
    // escudo frontal curvo, piso y carrocería trasera redondeada
    const sh = new THREE.CylinderGeometry(0.3, 0.3, 0.72, 12, 1, true, -Math.PI * 0.35, Math.PI * 0.7);
    sh.rotateY(Math.PI / 2);
    sh.scale(0.55, 1, 1);
    sh.translate(0.32, 0.66, 0);
    p(paint, sh);
    p("ppNegro", box(-0.15, 0.24, -0.17, 0.32, 0.3, 0.17));
    const body = new THREE.CapsuleGeometry(0.2, 0.55, 3, 8);
    body.rotateZ(Math.PI / 2);
    body.scale(1, 0.95, 1);
    body.translate(-0.42, 0.6, 0);
    p(paint, body);
    const seat = new THREE.CapsuleGeometry(0.15, 0.5, 2, 6);
    seat.rotateZ(Math.PI / 2);
    seat.scale(1, 0.45, 1);
    seat.translate(-0.36, 0.84, 0);
    p("ppNegro", seat);
    p("tGasGris", box(-0.62, 0.22, 0.06, -0.15, 0.38, 0.18));
    p("tInox", limb([-0.4, 0.3, 0.2], [-0.82, 0.38, 0.2], 0.045, 0.05, 6));
  } else {
    const tank = new THREE.SphereGeometry(0.21, 9, 6);
    tank.scale(1.3, 0.65, 0.8);
    tank.translate(0.2, 0.86, 0);
    p(paint, tank);
    for (const s of [-1, 1]) {
      const shroud = box(0, 0, -0.012, 0.32, 0.16, 0.012);
      shroud.rotateZ(-0.35);
      shroud.translate(0.22, 0.74, s * 0.15);
      p(paint, shroud);
    }
    const seat = new THREE.CapsuleGeometry(0.115, 0.48, 2, 6);
    seat.rotateZ(Math.PI / 2);
    seat.scale(1, 0.55, 1);
    seat.translate(-0.28, 0.88, 0);
    p("ppNegro", seat);
    const side = new THREE.CapsuleGeometry(0.1, 0.24, 2, 6);
    side.rotateZ(Math.PI / 2);
    side.scale(1, 0.9, 1.25);
    side.translate(-0.2, 0.7, 0);
    p(paint, side);
    const tail = box(-0.42, 0, -0.08, 0, 0.09, 0.08);
    tail.rotateZ(0.2);
    tail.translate(-0.42, 0.8, 0);
    p(paint, tail);
    // parrilla trasera
    p("ppNegro", box(-0.86, 0.9, -0.12, -0.5, 0.92, 0.12));
    for (const s of [-0.11, 0.11]) p("ppNegro", limb([-0.86, 0.9, s], [-0.55, 0.78, s], 0.008, 0.008, 3));
    // motor, culata con aletas, cadena, exhosto
    p("tGasGris", box(-0.14, 0.27, -0.12, 0.2, 0.55, 0.12));
    const head = cyl(0, 0, -0.1, 0.1, 0.1, 0.1, 8);
    head.rotateX(Math.PI / 2);
    head.translate(0.03, 0.42, 0.14);
    p("tInox", head);
    for (let k = 0; k < 4; k++) p("tInox", box(0.16, 0.44 + k * 0.035, -0.1, 0.32, 0.455 + k * 0.035, 0.1));
    p("ppNegro", limb([0.46, 0.86, 0], [0.06, 0.58, 0], 0.03, 0.03, 4));
    p("ppNegro", limb([0.06, 0.58, 0], [-0.55, 0.62, 0], 0.025, 0.025, 4));
    for (const s of [-0.1, 0.1]) p("ppNegro", limb([bx, wy, s], [-0.08, 0.38, s], 0.018, 0.018, 4));
    for (const s of [-0.1, 0.1]) p("tInox", limb([bx + 0.08, wy + 0.03, s], [-0.45, 0.78, s], 0.024, 0.024, 4));
    p("ppNegro", box(-0.6, 0.33, -0.15, -0.08, 0.4, -0.11));
    p("tInox", limb([0.25, 0.36, 0.08], [0.0, 0.22, 0.17], 0.02, 0.02, 4));
    p("tInox", limb([0.0, 0.22, 0.17], [-0.38, 0.3, 0.18], 0.02, 0.02, 4));
    p("tInox", limb([-0.38, 0.3, 0.18], [-0.8, 0.42, 0.18], 0.045, 0.052, 6));
  }
  p("ppStop", box(-0.88, 0.78, -0.06, -0.83, 0.86, 0.06));
  p("ppAmarillo", box(-0.9, 0.6, -0.1, -0.885, 0.74, 0.1)); // placa amarilla
  for (const s of [-1, 1]) p("ppNegro", box(-0.02, 0.28, s * 0.12, 0.08, 0.31, s * 0.22));
  p("ppNegro", limb([-0.05, 0.3, -0.12], [-0.15, 0.0, -0.32], 0.012, 0.012, 3));
  if (r() < 0.3) {
    const c = new THREE.SphereGeometry(0.15, 8, 5);
    c.scale(1.1, 1, 0.95);
    c.translate(top[0] - 0.06, top[1] + 0.1, 0.36);
    p(r() < 0.5 ? "ppMotoBlanca" : "ppNegro", c);
  }
}

/** Camioneta / pick-up blanca de doble cabina. Eje a lo largo de x local. */
export function camioneta(put: Put, x: number, y: number, h: number, a: number, platon = true, pintura = "ppAutoBlanco") {
  const p = placer(put, x, y, h, a);
  const W = 0.92;
  p(pintura, box(-2.65, 0.45, -W, 2.65, 1.05, W));
  p(pintura, box(1.5, 1.05, -W + 0.03, 2.65, 1.12, W - 0.03)); // capó
  const cab = platon ? [-0.55, 1.45] : [-2.4, 1.45];
  p(pintura, box(cab[0], 1.05, -W + 0.05, cab[1], 1.85, W - 0.05));
  p("ppVidrioAuto", box(cab[0] + 0.1, 1.15, -W + 0.04, cab[1] - 0.15, 1.75, W - 0.04));
  const ws = box(-0.03, 0, -W + 0.12, 0.03, 0.7, W - 0.12);
  ws.rotateZ(-0.55);
  ws.translate(cab[1] + 0.08, 1.4, 0);
  p("ppVidrioAuto", ws);
  if (platon) {
    p(pintura, box(-2.65, 1.05, -W, -0.6, 1.5, -W + 0.06));
    p(pintura, box(-2.65, 1.05, W - 0.06, -0.6, 1.5, W));
    p(pintura, box(-2.65, 1.05, -W, -2.59, 1.5, W));
    p("ppNegro", box(-2.59, 1.0, -W + 0.06, -0.6, 1.06, W - 0.06));
  }
  p("ppGrisPoste", box(2.62, 0.4, -W + 0.01, 2.75, 0.7, W - 0.01));
  p("ppGrisPoste", box(-2.75, 0.4, -W + 0.01, -2.62, 0.7, W - 0.01));
  p("ppNegro", box(2.63, 0.72, -0.6, 2.66, 0.95, 0.6));
  for (const s of [-1, 1]) {
    p("ppFaro", box(2.6, 0.82, s * 0.62, 2.67, 0.95, s * 0.86));
    p("ppStop", box(-2.68, 0.95, s * 0.7, -2.62, 1.3, s * 0.88));
  }
  for (const wx of [1.75, -1.7])
    for (const s of [-1, 1]) {
      const t = cyl(0, 0, -0.14, 0.14, 0.38, 0.38, 14);
      t.rotateX(Math.PI / 2);
      t.translate(wx, 0.38, s * (W - 0.08));
      p("ppLlanta", t);
      const rim = cyl(0, 0, -0.01, 0.01, 0.22, 0.22, 10);
      rim.rotateX(Math.PI / 2);
      rim.translate(wx, 0.38, s * (W + 0.065));
      p("tInox", rim);
    }
}

// ------------------------------------------------------------------ kiosquito de techo verde
export function pergolaVerde(put: Put, x: number, y: number, h: number, w: number) {
  const hw = w / 2;
  put("pkConcreto", box(x - hw - 0.3, h - 0.05, y - hw - 0.3, x + hw + 0.3, h + 0.12, y + hw + 0.3));
  for (const [cx, cy] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) put("ppVerdeOscuro", box(x + cx - 0.06, h + 0.12, y + cy - 0.06, x + cx + 0.06, h + 2.6, y + cy + 0.06));
  for (const [ax, ay, bx, by] of [[-hw, -hw, hw, -hw], [hw, -hw, hw, hw], [hw, hw, -hw, hw], [-hw, hw, -hw, -hw]])
    put("ppVerdeOscuro", box(x + Math.min(ax, bx) - 0.06, h + 2.48, y + Math.min(ay, by) - 0.06, x + Math.max(ax, bx) + 0.06, h + 2.62, y + Math.max(ay, by) + 0.06));
  const R = hw + 0.55;
  const c = [[-R, -R], [R, -R], [R, R], [-R, R]];
  for (let i = 0; i < 4; i++) {
    const A = c[i];
    const B = c[(i + 1) % 4];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([x, h + 3.55, y, x + A[0], h + 2.6, y + A[1], x + B[0], h + 2.6, y + B[1]], 3));
    g.computeVertexNormals();
    put("ppTechoVerde", g);
  }
  put("ppVerdeOscuro", cyl(x, y, h + 3.5, h + 3.8, 0.02, 0.07, 8));
  // banca perimetral baja de concreto
  for (const [x0, y0, x1, y1] of [[-hw + 0.1, -hw + 0.1, hw - 0.1, -hw + 0.45], [-hw + 0.1, hw - 0.45, hw - 0.1, hw - 0.1]])
    put("pkConcreto", box(x + x0, h + 0.12, y + y0, x + x1, h + 0.55, y + y1));
}

export const MOTO_PAINTS = ["ppMotoNegra", "ppMotoNegra", "ppMotoAzul", "ppMotoRoja", "ppMotoBlanca", "ppMotoNegra", "ppMotoGris", "ppMotoRoja", "ppMotoAzul"];
/** Fila de motos perpendiculares al andén. */
export function filaMotos(put: Put, pts: Array<[number, number, number]>, a: number, seed: number) {
  const r = rng(seed);
  pts.forEach(([x, y, h], i) => motoFila(put, x, y, h, a + (r() - 0.5) * 0.22, MOTO_PAINTS[Math.floor(r() * MOTO_PAINTS.length)], seed + i * 13));
}
export { sillaPlastica, carroInox };
