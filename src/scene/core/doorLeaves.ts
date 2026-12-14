/**
 * Hojas de puerta (cortafuego, técnica, posterior, baño, vitrina) y sus bisagras (doors.ts).
 */
import * as THREE from "three";
import { DOORS, type DoorLeaf } from "../../doors.ts";
import { SHOP_DOOR_HEAD, SHOP_DOOR_SILL, type ShopDoor } from "../../shopDoors.ts";
import { isChuteLeaf } from "../../walls.ts";
import { slat } from "../nivel1/plazuela.ts";
import { type Put, box } from "./geometry.ts";

/** The two *U805 stair doors of N1 (core west of the lifts, east by the toilets). */
function isStairDoor(d: { block?: string; bbox: number[] }) {
  return d.block === "*U805";
}

const isChuteHatch = isChuteLeaf;

/** The cuarto-técnico double door next to the bathrooms (two *U829 blocks). */
function isTechDoor(d: { block?: string; bbox: number[] }) {
  return d.block === "*U829";
}

/** Brushed-steel lever handle: round rose, neck and a slim arm pointing back to the hinge. `d` = +1/-1 outward side of the face at z. */
function lever(put: Put, x: number, y: number, z: number, d: number, slim = false) {
  const r = slim ? 0.022 : 0.028;
  put("steelBrush", box(x - r, y - r * 1.6, z, x + r, y + r * 1.6, z + d * 0.012));
  put("steelBrush", box(x - 0.011, y - 0.011, z, x + 0.011, y + 0.011, z + d * 0.04));
  put("steelBrush", box(x - 0.13, y - (slim ? 0.009 : 0.014), z + d * 0.028, x + 0.012, y + (slim ? 0.009 : 0.014), z + d * 0.046));
}

/**
 * Painted graphite steel fire door leaf (local frame: hinge at x = 0, free edge at x = len, swing
 * side z = +sign): flat leaf, horizontal panic bar and closer on the stair (push) face, lever on
 * the public face. Closed by default; opens with E.
 */
function fireLeaf(put: Put, leaf: DoorLeaf) {
  const L = leaf.len;
  const h = leaf.height;
  const s = leaf.sign;
  const T = 0.025;
  put("steelFire", box(0, 0.02, -T, L, h, T));
  const zf = -s * T; // push (stair) face, opposite to the swing
  put("steelBrush", box(0.12, 0.98, zf, L - 0.1, 1.08, zf - s * 0.04));
  put("steelBrush", box(0.1, 1.01, zf, 0.16, 1.05, zf - s * 0.056));
  put("steelBrush", box(L - 0.16, 1.01, zf, L - 0.1, 1.05, zf - s * 0.056));
  put("steelBrush", box(0.0, h - 0.06, zf, 0.1, h + 0.005, zf - s * 0.07)); // closer
  put("steelBrush", box(0.06, h - 0.045, zf - s * 0.07, L * 0.55, h - 0.03, zf - s * 0.062)); // closer arm
  lever(put, L - 0.1, 1.0, s * T, s); // pull lever on the public face
}

/** Cuarto técnico leaf: graphite steel with a brushed-steel lever on both faces. */
function techLeaf(put: Put, leaf: DoorLeaf) {
  const L = leaf.len;
  const h = leaf.height;
  const T = 0.025;
  put("steelFire", box(0, 0.02, -T, L, h, T));
  lever(put, L - 0.1, 1.0, T, 1);
  lever(put, L - 0.1, 1.0, -T, -1);
  if (leaf.astragal) put("steelFire", box(L - 0.03, 0.02, leaf.sign * T, L + 0.035, h, leaf.sign * (T + 0.01))); // (t49) meeting strip
}

/** Rear access leaf: bronze frame with a clear glass panel and a vertical steel pull on both faces. */
function rearLeaf(put: Put, leaf: DoorLeaf) {
  const L = leaf.len;
  const h = leaf.height;
  const T = 0.03;
  put("glass", box(0.06, 0.15, -0.006, L - 0.06, h - 0.08, 0.006));
  put("frame", box(0, 0.03, -T, 0.06, h, T));
  put("frame", box(L - 0.06, 0.03, -T, L, h, T));
  put("frame", box(0, 0.03, -T, L, 0.15, T));
  put("frame", box(0, h - 0.08, -T, L, h, T));
  for (const z of [-T, T]) put("steelBrush", box(L - 0.12, 0.9, z, L - 0.095, 1.3, z + Math.sign(z) * 0.035));
  // (t49) astragal: meeting strip on the swing face, 3.5 cm over the other leaf (no slit)
  if (leaf.astragal) put("frame", box(L - 0.03, 0.03, leaf.sign * T, L + 0.035, h, leaf.sign * (T + 0.012)));
}

/**
 * Bathroom door (commercial building): slim 40 mm leaf in light oak veneer with vertical grain,
 * brushed-steel kick plate, three steel hinges, slim lever on both faces and an occupied/free
 * indicator lock on the corridor face (green = libre). Swings into the cabin.
 */
function bathLeaf(put: Put, leaf: DoorLeaf, seed: number) {
  const L = leaf.len;
  const h = leaf.height;
  const s = leaf.sign;
  const T = 0.02;
  slat(put, "oakDoor", 0.0, 0.015, -T, L, h - 0.01, T, seed * 7);
  const zc = -s * T; // corridor face (opposite to the swing)
  const zi = s * T; // cabin face
  put("steelBrush", box(0.0, 0.015, zc, L, 0.135, zc - s * 0.002)); // kick plate (corridor face)
  put("steelBrush", box(0.0, 0.015, zi, L, 0.135, zi + s * 0.002));
  for (const y of [0.22, 1.05, 1.85]) put("steelBrush", new THREE.CylinderGeometry(0.0095, 0.0095, 0.1, 10).translate(-0.004, y, 0));
  lever(put, L - 0.07, 0.98, zc, -s, true);
  lever(put, L - 0.07, 0.98, zi, s, true);
  // occupied / free indicator lock above the lever (corridor face)
  const ix = L - 0.07;
  put("steelBrush", box(ix - 0.04, 1.1, zc, ix + 0.04, 1.14 + 0.012, zc - s * 0.008));
  put("ledGreen", box(ix - 0.03, 1.108, zc - s * 0.008, ix + 0.0, 1.142, zc - s * 0.0095));
  put("ledRed", box(ix + 0.004, 1.108, zc - s * 0.008, ix + 0.03, 1.142, zc - s * 0.0095));
  put("steelBrush", new THREE.CylinderGeometry(0.014, 0.014, 0.014, 14).rotateX(Math.PI / 2).translate(ix, 1.12, zi + s * 0.008)); // thumb-turn inside
}

/**
 * Proposed 0.90 m glass door leaf (propuesta, no está en el plano): dark aluminum frame
 * matching the vitrina mullions, a single glass pane and a pull handle. Built in local
 * coordinates along +x (or −x if leafDir is −1) so a yaw of 0 lies in an axis-x front;
 * axis-y fronts add a π/2 base yaw. Inward swing uses the same sign convention as the park door.
 */
function shopLeaf(put: Put, d: ShopDoor, frameMat = "frame") {
  const len = d.width;
  // Leaf is always built along local +x from the hinge; hinge, base yaw and swing sign come
  // from doors.ts (one system for every door).
  const T = 0.02; // half thickness
  const F = 0.045; // stile / rail width
  const P = (mat: string, a: number, y0: number, b: number, y1: number, dd = T) => {
    put(`${d.id}:${mat}`, box(a, y0, -dd, b, y1, dd));
  };
  const y0 = SHOP_DOOR_SILL;
  const y1 = SHOP_DOOR_HEAD;
  P(frameMat, 0, y0, F, y1); // hinge stile
  P(frameMat, len - F, y0, len, y1); // meeting stile
  P(frameMat, F, y0, len - F, y0 + F); // bottom rail
  P(frameMat, F, y1 - F, len - F, y1); // top rail
  P("glass", F, y0 + F, len - F, y1 - F, 0.008);
  // vertical pull on the meeting stile, proud of both faces
  const hxPull = len - F / 2;
  put(`${d.id}:lamp`, box(hxPull - 0.012, 0.95, -T - 0.03, hxPull + 0.012, 1.25, T + 0.03));
}

/** Hinges of the two park-door leaves [plan x, plan y, sign, leaf length]; animated meshes. */
const DOOR_HINGES: Record<string, [number, number, number, number, number?]> = Object.fromEntries(
  DOORS.flatMap((d) => d.leaves.map((l) => [l.id, [l.pivot[0], l.pivot[1], l.sign, l.len, l.baseYaw] as [number, number, number, number, number]])),
);


/**
 * Apartment leaf, after Edificio Almendra (leafGeo in interior.js): a 42 mm paneled
 * wood (or lacquer) slab, three hinges on the pivot edge, and a lever on both faces.
 * `entry` uses a warmer oak with two raised panels; interior doors are painted lacquer.
 * Built in local +x from the hinge, same convention as every other leaf.
 */
function aptLeaf(put: Put, leaf: DoorLeaf, entry: boolean, plate?: string) {
  const L = leaf.len;
  const h = leaf.height;
  const T = 0.021;
  const mat = entry ? "oakDoor" : "lacquer";
  const panel = entry ? "walnut" : "hpl";
  const ST = 0.1;
  const RB = 0.16;
  const RT = 0.14;
  const RM = 0.12;
  const mid = 1.02;
  const wood = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, seed: number) => {
    if (entry) slat(put, mat, x0, y0, z0, x1, y1, z1, seed);
    else put(mat, box(x0, y0, z0, x1, y1, z1));
  };
  // stile-and-rail slab (open panel cavities — panels are not buried in a solid leaf)
  wood(0.01, 0.015, -T, ST, h - 0.008, T, 11);
  wood(L - ST, 0.015, -T, L - 0.004, h - 0.008, T, 17);
  wood(ST, 0.015, -T, L - ST, RB, T, 23);
  wood(ST, mid - RM / 2, -T, L - ST, mid + RM / 2, T, 29);
  wood(ST, h - 0.008 - RT, -T, L - ST, h - 0.008, T, 31);
  const PT = 0.008;
  put(panel, box(ST + 0.01, RB + 0.01, -PT, L - ST - 0.01, mid - RM / 2 - 0.01, PT));
  put(panel, box(ST + 0.01, mid + RM / 2 + 0.01, -PT, L - ST - 0.01, h - 0.008 - RT - 0.01, PT));
  // applied molding, 3 mm proud of each face
  for (const face of [1, -1] as const) {
    const za = face * T;
    const zb = face * (T + 0.003);
    const z0 = Math.min(za, zb);
    const z1 = Math.max(za, zb);
    const openings: Array<[number, number, number, number]> = [
      [ST, RB, L - ST, mid - RM / 2],
      [ST, mid + RM / 2, L - ST, h - 0.008 - RT],
    ];
    const m = 0.018;
    for (const [x0, y0, x1, y1] of openings) {
      put(panel, box(x0, y0, z0, x1, y0 + m, z1));
      put(panel, box(x0, y1 - m, z0, x1, y1, z1));
      put(panel, box(x0, y0, z0, x0 + m, y1, z1));
      put(panel, box(x1 - m, y0, z0, x1, y1, z1));
    }
  }
  for (const y of [0.2, 1.05, 1.86]) put("steelBrush", box(0.001, y, -T - 0.004, 0.018, y + 0.1, T + 0.004));
  lever(put, L - 0.1, 1.0, T, 1);
  lever(put, L - 0.1, 1.0, -T, -1);
  if (entry && plate) numberPlate(put, L / 2, 1.6, T, plate);
}

// 7-segment digits: a b c d e f g
const SEG7: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd" };
function numberPlate(put: Put, cx: number, cy: number, T: number, text: string) {
  const digits = text.replace(/\D/g, "").slice(0, 4);
  const W = 0.2;
  const H = 0.11;
  for (const face of [1, -1] as const) {
    const z0 = face * (T + 0.003);
    const z1 = face * (T + 0.009);
    const zz = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)] as const;
    const [pa, pb] = zz(z0, z1);
    put("blackMatte", box(cx - W / 2, cy - H / 2, pa, cx + W / 2, cy + H / 2, pb));
    const [da, db] = zz(z1, face * (T + 0.012));
    // "APTO" bar above the digits
    put("steelBrush", box(cx - 0.07, cy + 0.032, da, cx + 0.07, cy + 0.04, db));
    const dw = 0.03;
    const dh = 0.05;
    const gap = 0.012;
    const total = digits.length * dw + (digits.length - 1) * gap;
    // digits are mirrored on the back face so each reads correctly from its side
    for (let i = 0; i < digits.length; i++) {
      const k = face < 0 ? i : digits.length - 1 - i;
      const x0 = cx - total / 2 + k * (dw + gap);
      const y0 = cy - 0.038;
      const th = 0.006;
      const segs = SEG7[digits[i]] ?? "";
      const flip = (a: number, b: number): [number, number] => (face < 0 ? [x0 + a, x0 + b] : [x0 + dw - b, x0 + dw - a]);
      const S = (c: string, a: number, b: number, ya: number, yb: number) => {
        if (!segs.includes(c)) return;
        const [u0, u1] = flip(a, b);
        put("steelBrush", box(u0, y0 + ya, da, u1, y0 + yb, db));
      };
      S("a", 0, dw, dh - th, dh);
      S("g", 0, dw, dh / 2 - th / 2, dh / 2 + th / 2);
      S("d", 0, dw, 0, th);
      S("f", 0, th, dh / 2, dh);
      S("e", 0, th, 0, dh / 2);
      S("b", dw - th, dw, dh / 2, dh);
      S("c", dw - th, dw, 0, dh / 2);
    }
  }
}

export { isStairDoor, isChuteHatch, isTechDoor, fireLeaf, techLeaf, rearLeaf, bathLeaf, shopLeaf, aptLeaf, DOOR_HINGES };
