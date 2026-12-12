/**
 * Aptos 203–207 · showroom del Piso 2 (Luisa 11-dic-2026, etapa 1 de 2). Mismo kit del 201/202
 * (showroomKit: materiales, texturas, plantas botánicas de tallo curvo y hojas esculpidas), sin luces
 * nuevas (los apliques y colgantes son mallas emisivas), sin lámparas de pie.
 *  - 203 / 204: el interiorismo del 202 trasladado (DX_203 / DX_204) con su propia paleta y arte, sin el
 *    balcón del 202 (su vano corre 0,32 m): balcón de 4,17 × 0,75 propio + corrediza propia.
 *  - 205 / 206 / 207: interiorismo a la medida de los polígonos del DWG (aptosP2.ts); los mesones,
 *    sanitarios, clósets y lavadoras del plano se conservan (interiores.ts) y aquí se visten.
 * Cuadros: cada uno se comprueba contra A-MUROS (muro macizo detrás en todo el ancho + 0,25 m a cada lado,
 * sin ventanas, vanos ni clósets); si no cumple no se cuelga (ART_REPORT lo registra).
 */
import * as THREE from "three";
import { WINDOW_HEAD, furnitureOf, plan, pointInRingT, roomAt } from "../../torre.ts";
import { BOX_205_207, DX_203, DX_204, SLIDERS_203_205, type Slider } from "../../balcony203_207.ts";
import { type Put, box } from "../core/geometry.ts";
import { LAUNDRY_P2, type Side, bathKit, dwgBathFixtures, laundryRoom } from "./bathKit.ts";
import { showroomKit } from "./showroom201.ts";
import { buildShowroom202 } from "./showroom202.ts";

type Face = "x+" | "x-" | "y+" | "y-";
/** Registro de los cuadros pedidos: colgado o rechazado (verificación). */
export const ART_REPORT: Array<{ apt: string; x: number; y: number; face: Face; w: number; ok: boolean; why?: string }> = [];

/** ¿Hay muro macizo de A-MUROS detrás de un cuadro centrado en (cx, cy), cara «face», ancho w (+0,25 m por lado)? */
export function solidWallFor(cx: number, cy: number, face: Face, w: number): string | null {
  const p = plan("P2");
  const walls = p.walls.filter((q) => !q.railing).map((q) => q.ring);
  const ax = face[0] === "x";
  const n = face[1] === "+" ? 1 : -1; // normal hacia el cuarto
  const half = w / 2 + 0.25;
  const holes = [...p.windows, ...p.glazing].map((q) => ({ x0: q.x0 - 0.02, y0: q.y0 - 0.02, x1: q.x1 + 0.02, y1: q.y1 + 0.02 }));
  for (let s = -half; s <= half + 1e-6; s += 0.05) {
    for (const d of [0.04, 0.08]) {
      const x = ax ? cx - n * d : cx + s;
      const y = ax ? cy + s : cy - n * d;
      if (!walls.some((r) => pointInRingT(x, y, r))) return "sin muro en " + x.toFixed(2) + "," + y.toFixed(2);
      if (holes.some((h) => x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1)) return "ventana en " + x.toFixed(2) + "," + y.toFixed(2);
    }
    for (const o of p.openings) {
      const x = ax ? cx - n * 0.06 : cx + s, y = ax ? cy + s : cy - n * 0.06;
      if (pointInRingT(x, y, o.ring)) return "vano";
    }
  }
  // frente libre de clósets (0,6 m delante del cuadro)
  const fr = ax ? { x0: Math.min(cx, cx + n * 0.6), x1: Math.max(cx, cx + n * 0.6), y0: cy - half, y1: cy + half } : { x0: cx - half, x1: cx + half, y0: Math.min(cy, cy + n * 0.6), y1: Math.max(cy, cy + n * 0.6) };
  if (furnitureOf("P2").some((f) => f.kind === "closet" && f.x0 < fr.x1 && f.x1 > fr.x0 && f.y0 < fr.y1 && f.y1 > fr.y0)) return "clóset";
  return null;
}

export function buildShowroom203_207(put0: Put) {
  // ---- 203 / 204: interiorismo del 202 trasladado, paletas propias
  buildShowroom202(put0, { dx: DX_203, skipBalcony: true, remap: { srTerracotta: "srSage", srSage: "srTerracotta", srArt0: "srArt2", srArt1: "srArt0", srArt2: "srArt1" } });
  buildShowroom202(put0, { dx: DX_204, skipBalcony: true, remap: { srArt0: "srArt1", srArt1: "srArt2", srArt2: "srArt0", srTerracotta: "srInk", srCream: "srLinen" } });

  const K = showroomKit(put0);
  const BK = bathKit(K);
  const { Z, CEIL, put, B, RB, CY, PANEL, DOWN, PLANT, BOOKS, nightstand } = K;
  let apt = "";
  const ART = (m: string, cx: number, cy: number, face: Face, w: number, h0: number, h1: number) => {
    const why = solidWallFor(cx, cy, face, w);
    ART_REPORT.push({ apt, x: cx, y: cy, face, w, ok: !why, why: why ?? undefined });
    if (why) {
      console.warn("[showroom " + apt + "] cuadro no colgado:", cx, cy, face, why);
      return;
    }
    K.ART(m, cx, cy, face, w, h0, h1);
  };

  /** Cama de lujo: base flotante, cabecero tapizado alto con LED, duvet, almohadas en capas y pie de cama. */
  const bed = (x0: number, y0: number, x1: number, y1: number, head: "x0" | "x1" | "y0" | "y1", master: boolean, art: string, accent = "srSage", artOk = true) => {
    const ax = head[0] === "x";
    const sg = head[1] === "1" ? -1 : 1;
    const h = head === "x0" ? x0 : head === "x1" ? x1 : head === "y0" ? y0 : y1;
    const L = ax ? x1 - x0 : y1 - y0;
    const c0 = ax ? y0 : x0, c1 = ax ? y1 : x1, cm = (c0 + c1) / 2;
    const at = (d: number) => h + sg * d;
    const R = (m: string, d0: number, d1: number, s0: number, s1: number, h0: number, h1: number, r?: number) => {
      const a = Math.min(at(d0), at(d1)), b = Math.max(at(d0), at(d1));
      if (ax) r == null ? B(m, a, s0, b, s1, h0, h1) : RB(m, a, s0, b, s1, h0, h1, r);
      else r == null ? B(m, s0, a, s1, b, h0, h1) : RB(m, s0, a, s1, b, h0, h1, r);
    };
    const hb = master ? 1.3 : 1.15;
    R("srBlack", 0.26, L - 0.1, c0 + 0.1, c1 - 0.1, 0.0, 0.12);
    R("srLed", 0.24, L - 0.08, c0 + 0.08, c1 - 0.08, 0.02, 0.03);
    R("srWalnut", 0.14, L, c0, c1, 0.12, 0.3, 0.02);
    R("bedFabric", 0.16, L - 0.02, c0 + 0.02, c1 - 0.02, 0.3, 0.52, 0.06);
    R("duvet", 0.62, L + 0.01, c0 - 0.01, c1 + 0.01, 0.5, 0.58, 0.05);
    R("srLinen", L - 0.5, L - 0.05, c0 - 0.02, c1 + 0.02, 0.57, 0.62, 0.02);
    const n = 2, w = (c1 - c0 - 0.12) / n;
    for (let i = 0; i < n; i++) {
      R("srCream", 0.2, 0.54, c0 + 0.06 + i * w, c0 + 0.06 + (i + 1) * w - 0.03, 0.52, 0.72, 0.07);
      R("srBoucle", 0.52, 0.66, c0 + 0.12 + i * w, c0 + 0.06 + (i + 1) * w - 0.1, 0.52, 0.8, 0.06);
    }
    R(accent, 0.64, 0.74, cm - 0.2, cm + 0.2, 0.54, 0.76, 0.05);
    // cabecero tapizado acolchado en 3 paneles + LED cálido en el canto
    const pw = (c1 - c0 + 0.1) / 3;
    for (let i = 0; i < 3; i++) R("srBoucle", 0.035, 0.13, c0 - 0.05 + i * pw + 0.005, c0 - 0.05 + (i + 1) * pw - 0.005, 0.3, hb, 0.04);
    R("srLed", 0.13, 0.145, c0 - 0.05, c1 + 0.05, hb, hb + 0.01);
    if (artOk) {
      const face: Face = ax ? (sg > 0 ? "x+" : "x-") : sg > 0 ? "y+" : "y-";
      // cara real del muro detrás del cabecero (la cama del DWG queda a unos cm)
      const walls = plan("P2").walls.filter((q) => !q.railing).map((q) => q.ring);
      let wf = h;
      for (let d = 0; d <= 0.2; d += 0.005) {
        const p = h - sg * (d + 0.004);
        if (walls.some((r) => pointInRingT(ax ? p : cm, ax ? cm : p, r))) { wf = h - sg * d; break; }
      }
      ART(art, ax ? wf : cm, ax ? cm : wf, face, master ? 0.9 : 0.7, hb + 0.18, Math.min(CEIL - 0.25, hb + 0.75));
    }
  };
  /** Mesita de noche con lámpara de mesa (pantalla de lino, base de cerámica). */
  const bedside = (x0: number, y0: number, x1: number, y1: number) => {
    nightstand(x0, y0, x1, y1, x1 - x0 < 0.36 || y1 - y0 < 0.36);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    CY("srCeramic", cx, cy, 0.05, 0.065, 0.55, 0.8, 18);
    CY("srBrass", cx, cy, 0.008, 0.008, 0.8, 0.86, 8);
    CY("srSheer", cx, cy, 0.09, 0.12, 0.84, 1.02, 24);
    put("srGlobe", new THREE.SphereGeometry(0.035, 12, 8).translate(cx, Z + 0.9, cy));
  };
  /** Colgante (malla emisiva, sin luz): cable, campana de bronce y globo. */
  const pendant = (x: number, y: number, drop = 0.75, r = 0.16) => {
    CY("srBlack", x, y, 0.004, 0.004, CEIL - drop + 0.12, CEIL, 6);
    CY("srBronze", x, y, 0.03, r, CEIL - drop, CEIL - drop + 0.14, 28);
    put("srGlobe", new THREE.SphereGeometry(r * 0.45, 16, 10).translate(x, Z + CEIL - drop + 0.01, y));
  };
  /** Espejo retroiluminado + accesorios sobre el lavamanos (cara del muro «face»). */
  const mirror = (cx: number, cy: number, face: Face, w = 0.5) => {
    const ax = face[0] === "x", n = face[1] === "+" ? 1 : -1;
    // por delante de la pintura del muro (placa de 1 cm a 3 mm de la cara): antes el espejo quedaba tapado
    // fix3: bisel de latón de 1,5 cm, vidrio brillante y halo LED cálido detrás del marco
    BK.mirror(cx, cy, face, w);
    // toallero de aro: solo donde el punto queda dentro del mismo baño (antes atravesaba el tabique al pasillo del 210)
    const inBath = (x: number, y: number) => /baño|bano/i.test(roomAt("P2", x, y) ?? "");
    for (const sd of [1, -1]) {
      const along = sd * (w / 2 + 0.17);
      const rx = cx + (ax ? n * 0.02 : along), ry = cy + (ax ? along : n * 0.02);
      const ok = [0, 0.12, -0.12].every((e) => inBath(rx + (ax ? n * 0.08 : e), ry + (ax ? e : n * 0.08)));
      if (!ok) continue;
      const ring = new THREE.TorusGeometry(0.09, 0.008, 8, 24);
      if (ax) ring.rotateY(Math.PI / 2);
      put("srBrass", ring.translate(rx, Z + 1.2, ry));
      B("srBrass", rx - (ax ? 0 : 0.015), ry - (ax ? 0.015 : 0), rx + (ax ? 0 : 0.015), ry + (ax ? 0.015 : 0), 1.29, 1.33);
      break;
    }
  };
  /** Sanitario suspendido, vanidad flotante de nogal con lavamanos de piedra y ducha de vidrio (205: el DWG no los dibuja). */
  // fix3: sanitario de piso esculpido (pedestal, taza ovalada, aro + tapa, tanque y pulsador doble) y vanidad con
  // lavamanos hueco de torno, grifería de latón y dispensador (Luisa 11-dic-2026: «ese nivel de detalle tan feo»)
  const wc = (x0: number, y0: number, x1: number, y1: number, side?: Side) => BK.toilet({ x0, y0, x1, y1 }, side);
  const vanity = (x0: number, y0: number, x1: number, y1: number, side?: Side) => BK.vanity({ x0, y0, x1, y1 }, side);
  const shower = (x0: number, y0: number, x1: number, y1: number, screen: "x0" | "x1" | "y0" | "y1") => {
    // plato de mármol con bordillo, rejilla lineal, mampara con perfil, mezclador + brazo + regadera de lluvia,
    // teléfono y nicho LED en el muro opuesto a la mampara (Luisa 11-dic-2026: «baños incompletos»)
    B("srMarble", x0, y0, x1, y1, 0.0, 0.035);
    const s = screen === "x0" ? [x0, y0, x0 + 0.012, y1] : screen === "x1" ? [x1 - 0.012, y0, x1, y1] : screen === "y0" ? [x0, y0, x1, y0 + 0.012] : [x0, y1 - 0.012, x1, y1];
    B("srMarble", s[0] - 0.02, s[1] - 0.02, s[2] + 0.02, s[3] + 0.02, 0.0, 0.06);
    B("srGlass", s[0], s[1], s[2], s[3], 0.06, 2.0);
    B("srBrass", s[0], s[1], s[2], s[3], 2.0, 2.02);
    B("srBrass", s[0], s[1], s[2], s[3], 0.06, 0.075);
    const ax = screen[0] === "x"; // mampara paralela a y → muro de grifería en x opuesto
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const wv = ax ? (screen === "x0" ? x1 : x0) : (screen === "y0" ? y1 : y0);
    const n = ax ? (screen === "x0" ? -1 : 1) : (screen === "y0" ? -1 : 1); // hacia el interior desde el muro
    const at = (d: number, u: number, h0: number, h1: number, du = 0.02, dd = 0.02, m = "srBrass") => {
      const p0 = wv + n * d, p1 = wv + n * (d + dd);
      if (ax) B(m, Math.min(p0, p1), cy + u - du / 2, Math.max(p0, p1), cy + u + du / 2, h0, h1);
      else B(m, cx + u - du / 2, Math.min(p0, p1), cx + u + du / 2, Math.max(p0, p1), h0, h1);
    };
    at(0, 0, 0.98, 1.16, 0.16, 0.012); // placa del mezclador
    at(0.012, 0, 1.06, 1.08, 0.025, 0.07); // manija
    at(0.075, 0.03, 1.06, 1.08, 0.07, 0.015);
    at(0.005, 0, 1.16, 2.06, 0.022, 0.022); // columna a la regadera
    const reach = Math.max(0.18, (ax ? Math.abs(x1 - x0) : Math.abs(y1 - y0)) / 2 - 0.02);
    at(0.005, 0, 2.04, 2.065, 0.022, reach); // brazo
    const hx = ax ? wv + n * reach : cx, hy = ax ? cy : wv + n * reach;
    CY("srBrass", hx, hy, 0.12, 0.12, 2.025, 2.045, 28); // regadera de lluvia
    CY("srSteel", hx, hy, 0.11, 0.11, 2.02, 2.026, 28);
    at(0.005, 0.22 * (ax ? 1 : 1), 0.9, 1.5, 0.018, 0.02); // barra del teléfono
    at(0.02, 0.22, 1.32, 1.5, 0.04, 0.04);
    at(0, -0.25, 1.2, 1.5, 0.3, 0.006, "srLed"); // nicho
    at(0.006, -0.25, 1.2, 1.205, 0.3, 0.09, "srWalnut");
    // rejilla lineal junto al muro
    at(0.08, 0, 0.035, 0.04, Math.min(0.6, (ax ? y1 - y0 : x1 - x0) - 0.1), 0.05, "srSteel");
  };
  /** Sofá de bouclé con cojines (respaldo en el borde «back»). */
  const sofa = (x0: number, y0: number, x1: number, y1: number, back: "x0" | "x1" | "y0" | "y1", pillow = "srSage") => {
    RB("srBoucle", x0, y0, x1, y1, 0.08, 0.42, 0.05);
    const t = 0.18;
    const bk = back === "x0" ? [x0, y0, x0 + t, y1] : back === "x1" ? [x1 - t, y0, x1, y1] : back === "y0" ? [x0, y0, x1, y0 + t] : [x0, y1 - t, x1, y1];
    RB("srBoucle", bk[0], bk[1], bk[2], bk[3], 0.42, 0.82, 0.06);
    const along = back[0] === "y";
    for (const e of [0, 1]) {
      const a = along ? [e ? x1 - 0.16 : x0, y0, e ? x1 : x0 + 0.16, y1] : [x0, e ? y1 - 0.16 : y0, x1, e ? y1 : y0 + 0.16];
      RB("srBoucle", a[0], a[1], a[2], a[3], 0.42, 0.62, 0.05);
    }
    const L = along ? x1 - x0 : y1 - y0;
    for (let i = 0; i < 3; i++) {
      const c = (along ? x0 : y0) + 0.35 + (i * (L - 0.7)) / 2;
      const d0 = back === "x0" || back === "y0" ? (along ? y0 : x0) + 0.17 : (along ? y1 : x1) - 0.3;
      const m = i === 1 ? pillow : "srCream";
      if (along) RB(m, c - 0.2, d0, c + 0.2, d0 + 0.13, 0.42, 0.78, 0.05);
      else RB(m, d0, c - 0.2, d0 + 0.13, c + 0.2, 0.42, 0.78, 0.05);
    }
    for (const [px, py] of [[x0 + 0.06, y0 + 0.06], [x1 - 0.1, y0 + 0.06], [x0 + 0.06, y1 - 0.1], [x1 - 0.1, y1 - 0.1]]) B("srBlack", px, py, px + 0.04, py + 0.04, 0, 0.08);
  };
  const rug = (x0: number, y0: number, x1: number, y1: number, m = "srLinen") => {
    B(m, x0, y0, x1, y1, 0.012, 0.02);
    B("srCream", x0 + 0.06, y0 + 0.06, x1 - 0.06, y1 - 0.06, 0.02, 0.022);
  };
  const coffee = (x0: number, y0: number, x1: number, y1: number) => {
    RB("srTravertine", x0, y0, x1, y1, 0.0, 0.36, 0.05);
    CY("srCeramic", x0 + 0.18, (y0 + y1) / 2, 0.06, 0.05, 0.36, 0.52, 18);
    BOOKS(x1 - 0.32, (y0 + y1) / 2, 0.36, 3, true, 0.16);
  };
  /** Mueble de TV flotante + muro de listones de nogal; la TV de vidrio negro al centro. */
  const tvWall = (cx: number, cy: number, face: Face, len: number) => {
    const ax = face[0] === "x", n = face[1] === "+" ? 1 : -1;
    const a = (ax ? cy : cx) - len / 2;
    for (let s = a; s < a + len - 0.04; s += 0.07) {
      if (ax) B("srWalnut", Math.min(cx, cx + n * 0.03), s, Math.max(cx, cx + n * 0.03), s + 0.045, 0.0, CEIL);
      else B("srWalnut", s, Math.min(cy, cy + n * 0.03), s + 0.045, Math.max(cy, cy + n * 0.03), 0.0, CEIL);
    }
    const d = 0.38;
    if (ax) {
      B("srOak", Math.min(cx + n * 0.03, cx + n * d), cy - len / 2 + 0.1, Math.max(cx + n * 0.03, cx + n * d), cy + len / 2 - 0.1, 0.2, 0.6);
      B("srLed", Math.min(cx + n * 0.03, cx + n * d), cy - len / 2 + 0.1, Math.max(cx + n * 0.03, cx + n * d), cy + len / 2 - 0.1, 0.19, 0.2);
    } else {
      B("srOak", cx - len / 2 + 0.1, Math.min(cy + n * 0.03, cy + n * d), cx + len / 2 - 0.1, Math.max(cy + n * 0.03, cy + n * d), 0.2, 0.6);
      B("srLed", cx - len / 2 + 0.1, Math.min(cy + n * 0.03, cy + n * d), cx + len / 2 - 0.1, Math.max(cy + n * 0.03, cy + n * d), 0.19, 0.2);
    }
    const off = 0.035;
    PANEL("srBlackGlass", ax ? cx + n * off : cx, ax ? cy : cy + n * off, face, 1.25, 0.95, 1.68, 0.03);
    PANEL("srTV", ax ? cx + n * (off + 0.016) : cx, ax ? cy : cy + n * (off + 0.016), face, 1.21, 0.97, 1.66, 0.004);
    CY("srCeramic", ax ? cx + n * 0.2 : cx + len / 2 - 0.3, ax ? cy + len / 2 - 0.3 : cy + n * 0.2, 0.05, 0.07, 0.6, 0.86, 20);
  };
  /** Comedor de nogal con 4 sillas tapizadas y 2 colgantes (mesa a lo largo de x). */
  /** Mesa de comedor para 2 contra el muro (lado largo en y), sillas a oriente y occidente, un colgante. */
  const bistro = (x0: number, y0: number, x1: number, y1: number) => {
    RB("srWalnut", x0, y0, x1, y1, 0.72, 0.76, 0.02);
    for (const [px, py] of [[x0 + 0.06, y0 + 0.06], [x1 - 0.1, y0 + 0.06], [x0 + 0.06, y1 - 0.1], [x1 - 0.1, y1 - 0.1]]) B("srBlack", px, py, px + 0.04, py + 0.04, 0, 0.72);
    const cy = (y0 + y1) / 2;
    for (const s of [-1, 1]) {
      const xx = s < 0 ? x0 - 0.42 : x1 + 0.04;
      RB("srBoucle", xx, cy - 0.2, xx + 0.38, cy + 0.2, 0.42, 0.48, 0.03);
      const bx = s < 0 ? xx : xx + 0.34;
      RB("srBoucle", bx, cy - 0.2, bx + 0.04, cy + 0.2, 0.48, 0.86, 0.02);
      for (const [dx, dy] of [[0.02, -0.17], [0.02, 0.15], [0.33, -0.17], [0.33, 0.15]]) B("srBlack", xx + dx, cy + dy, xx + dx + 0.02, cy + dy + 0.02, 0, 0.42);
    }
    CY("srCeramic", (x0 + x1) / 2, cy, 0.07, 0.05, 0.76, 0.9, 20);
    pendant((x0 + x1) / 2, cy, 0.85, 0.14);
  };
  /** Cocina: salpicadero de mármol, tabla, frutero y botella sobre el mesón. */
  const kitchenAccents = (x0: number, x1: number, y: number, n: 1 | -1, items = true) => {
    B("srMarble", x0, Math.min(y, y + n * 0.012), x1, Math.max(y, y + n * 0.012), 0.93, 1.5);
    if (!items) return;
    B("srOak", x0 + 0.1, Math.min(y + n * 0.04, y + n * 0.06), x0 + 0.42, Math.max(y + n * 0.04, y + n * 0.06), 0.92, 1.25);
    CY("srTravertine", x1 - 0.35, y + n * 0.3, 0.13, 0.09, 0.92, 0.99, 24);
    for (const [dx, m] of [[-0.05, "srTerracotta"], [0.04, "srSage"], [0.0, "srCream"]] as Array<[number, string]>) put(m, new THREE.SphereGeometry(0.04, 12, 8).translate(x1 - 0.35 + dx, Z + 1.02, y + n * (0.3 + dx)));
    CY("srBlackGlass", x1 - 0.12, y + n * 0.12, 0.035, 0.035, 0.92, 1.2, 12);
  };
  /** Cortinas de lino + visillo enmarcando un vano en un muro paralelo a x (cara hacia n). */
  const drapes = (a: number, b: number, y: number, n: 1 | -1) => {
    for (const [p, q] of [[a - 0.35, a], [b, b + 0.35]]) {
      B("srLinen", p, Math.min(y + n * 0.12, y + n * 0.06), q, Math.max(y + n * 0.12, y + n * 0.06), 0.02, WINDOW_HEAD + 0.05);
      B("srSheer", p - 0.03, Math.min(y + n * 0.05, y + n * 0.03), q + 0.03, Math.max(y + n * 0.05, y + n * 0.03), 0.02, WINDOW_HEAD + 0.05);
    }
    B("srBlack", a - 0.38, Math.min(y + n * 0.08, y + n * 0.1), b + 0.38, Math.max(y + n * 0.08, y + n * 0.1), WINDOW_HEAD + 0.06, WINDOW_HEAD + 0.08);
  };

  // ---- corredizas de balcón (203, 204, 205): bronce + vidrio templado, hoja móvil animada en −x
  const slider = (S: Slider) => {
    const yw0 = 44.245, yw1 = 44.389, H = WINDOW_HEAD;
    B("srBronze", S.x0 - 0.03, yw0, S.x0 + 0.005, yw1, 0, H);
    B("srBronze", S.x1 - 0.005, yw0, S.x1 + 0.03, yw1, 0, H);
    B("srBronze", S.x0 - 0.03, yw0, S.x1 + 0.03, yw1, H - 0.06, H);
    B("srBronze", S.x0, yw0, S.x1, yw1, 0, 0.012);
    for (const y of [S.yIn, S.yOut]) B("srSteel", S.x0, y - 0.004, S.x1, y + 0.004, 0.012, 0.026);
    const panel = (pm: Put, a: number, b: number, y: number, pull: number) => {
      const P = (m: string, xa: number, xb: number, h0: number, h1: number, t = 0.025) => pm(m, box(xa, Z + h0, y - t, xb, Z + h1, y + t));
      P("srBronze", a, a + 0.06, 0.03, H - 0.07);
      P("srBronze", b - 0.06, b, 0.03, H - 0.07);
      P("srBronze", a, b, 0.03, 0.12);
      P("srBronze", a, b, H - 0.13, H - 0.07);
      P("srGlass", a + 0.06, b - 0.06, 0.12, H - 0.13, 0.005);
      if (pull) {
        const hx = pull > 0 ? a + 0.03 : b - 0.03;
        for (const s of [-1, 1]) pm("srBlack", box(hx - 0.012, Z + 0.85, y + s * 0.045 - 0.012, hx + 0.012, Z + 1.45, y + s * 0.045 + 0.012));
      }
    };
    panel(put, S.x0, S.split + 0.04, S.yOut, 0);
    const leaf: Put = (m, g) => put0("P2i@" + S.leaf + ":" + m, g);
    panel(leaf, S.split - 0.03, S.x1, S.yIn, -1);
  };
  for (const S of SLIDERS_203_205) slider(S);

  // ---- 203 / 204: ficus, cortinas y balcón de 4,17 × 0,75 (x 12,031–16,196 en el 203)
  for (const [a, dx] of [["203", 0], ["204", DX_204 - DX_203]] as Array<[string, number]>) {
    apt = a;
    const S = SLIDERS_203_205.find((q) => q.apt === a)!;
    PLANT("ficus", 15.87 + dx, 43.94, 0.13, 0.4, 1.5, { x0: 15.45 + dx, y0: 43.7, x1: 16.07 + dx, y1: 44.14 });
    drapes(S.x0, S.x1, 44.239, -1);
    for (let x = 12.035 + dx; x < 16.19 + dx; x += 0.14) B("srDeck", x, 44.395, Math.min(16.19 + dx, x + 0.13), 45.135, 0.03, 0.055);
    // banca de teca con cojines de lino (occidente, detrás de la hoja fija)
    B("srOak", 12.08 + dx, 44.84, 13.6 + dx, 45.1, 0.38, 0.44);
    for (const x of [12.12, 13.48]) B("srBlack", x + dx, 44.86, x + 0.04 + dx, 45.08, 0.05, 0.38);
    RB("srLinen", 12.12 + dx, 44.86, 13.56 + dx, 45.08, 0.44, 0.5, 0.03);
    for (const [x, m] of [[12.35, "srCream"], [12.75, a === "203" ? "srSage" : "srTerracotta"], [13.3, "srCream"]] as Array<[number, string]>) RB(m, x - 0.16 + dx, 44.97, x + 0.16 + dx, 45.08, 0.5, 0.8, 0.05);
    // ave del paraíso (esquina oriente) + mesa auxiliar de travertino
    PLANT("strelitzia", 15.95 + dx, 44.86, 0.16, 0.5, 1.45, { x0: 15.7 + dx, y0: 44.5, x1: 16.17 + dx, y1: 45.1 });
    CY("srTravertine", 15.72 + dx, 44.62, 0.09, 0.12, 0.05, 0.5, 24);
    PLANT("lirio", 12.2 + dx, 44.6, 0.12, 0.3, 0.5, { x0: 12.05 + dx, y0: 44.42, x1: 12.6 + dx, y1: 44.8 });
    B("srBlack", 15.9 + dx, 44.389, 16.0 + dx, 44.43, 1.85, 2.15);
    B("srGlobe", 15.915 + dx, 44.43, 15.985 + dx, 44.44, 1.88, 2.12);
  }

  // ======================= APTO 205 (58,72 m²)
  apt = "205";
  {
    sofa(4.52, 42.76, 5.15, 44.16, "x1", "srTerracotta");
    ART("srArt2", 5.178, 43.46, "x-", 0.8, 1.05, 1.7);
    rug(2.95, 42.6, 4.42, 43.95, "srBoucle");
    coffee(3.05, 42.95, 3.75, 43.55);
    tvWall(2.318, 43.25, "x+", 1.5);
    drapes(2.547, 4.948, 44.239, -1);
    // cocina abierta: colgantes sobre la isla, taburetes, salpicadero de mármol y accesorios
    // colgantes sobre el tramo libre de la isla, lejos del fogón y su campana (x 3,83–4,41) (Luisa 11-dic-2026)
    for (const x of [3.2, 3.58]) pendant(x, 41.49, 0.8, 0.13);
    for (const x0 of [3.13, 3.59, 4.05]) {
      CY("srBoucle", x0 + 0.17, 41.92, 0.17, 0.17, 0.66, 0.72, 20);
      CY("srBronze", x0 + 0.17, 41.92, 0.018, 0.018, 0.0, 0.66, 8);
      CY("srBronze", x0 + 0.17, 41.92, 0.15, 0.15, 0.0, 0.015, 20);
      put("srBronze", new THREE.TorusGeometry(0.13, 0.008, 6, 20).rotateX(Math.PI / 2).translate(x0 + 0.17, Z + 0.3, 41.92));
    }
    kitchenAccents(2.34, 3.46, 39.739, 1);
    // balcón: deck, bistró detrás de la hoja fija, matera con ave del paraíso
    for (let x = 2.262; x < 5.27; x += 0.14) B("srDeck", x, 44.405, Math.min(5.27, x + 0.13), 45.135, 0.03, 0.055);
    CY("srBlack", 2.85, 44.78, 0.18, 0.18, 0.0, 0.02, 24);
    CY("srBlack", 2.85, 44.78, 0.02, 0.02, 0.02, 0.7, 10);
    CY("srTravertine", 2.85, 44.78, 0.22, 0.22, 0.7, 0.73, 32);
    for (const x of [2.5, 3.2]) {
      RB("srBoucle", x - 0.16, 44.6, x + 0.16, 44.95, 0.42, 0.5, 0.04);
      RB("srBlack", x - 0.16, 44.92, x + 0.16, 44.96, 0.5, 0.85, 0.015);
      for (const [dx, dy] of [[-0.13, 0], [0.13, 0], [-0.13, 0.31], [0.13, 0.31]]) B("srBlack", x + dx - 0.01, 44.62 + dy - 0.01, x + dx + 0.01, 44.62 + dy + 0.01, 0, 0.42);
    }
    PLANT("strelitzia", 5.12, 44.83, 0.13, 0.45, 1.35, { x0: 4.96, y0: 44.52, x1: 5.27, y1: 45.1 });
    // hab 2 · principal
    // cama corrida al oriente (antes x 1,27): paso de 0,67 m entre el clóset y la cama hacia el baño principal;
    // sin banca al pie (cerraba la franja de la puerta)
    bed(1.8, 33.7, 3.7, 35.7, "y0", true, "srArt0", "srTerracotta");
    bedside(3.72, 33.74, 4.02, 34.12);
    bedside(1.38, 33.74, 1.76, 34.12);
    // baño principal (sin rótulo en el DWG)
    shower(0.28, 30.9, 1.48, 31.77, "y1");
    wc(0.95, 31.9, 1.47, 32.34, "x1");
    vanity(1.1, 32.42, 1.48, 32.82, "x1");
    mirror(1.498, 32.62, "x-", 0.36);
    // hab 1
    bed(1.85, 30.95, 3.25, 32.9, "y0", false, "srArt1", "srSage");
    bedside(3.27, 30.95, 3.67, 31.35);
    // hab 3
    bed(0.82, 36.89, 2.82, 39.02, "y0", false, "srArt2", "srSage");
    bedside(2.84, 36.74, 3.14, 37.1);
    PLANT("lirio", 3.82, 38.0, 0.12, 0.3, 0.6, { x0: 3.55, y0: 37.75, x1: 4.04, y1: 38.4 });
    // baño
    shower(0.86, 39.15, 2.19, 39.96, "y1");
    wc(1.0, 40.08, 1.52, 40.5, "x0");
    vanity(1.0, 40.93, 1.38, 41.33, "y1");
    mirror(1.19, 41.339, "y-", 0.36);
    DOWN(3.7, 43.25, 1.0);
    DOWN(3.8, 41.4, 0.9);
  }

  // ======================= APTOS 206 y 207 (planta gemela, 207 = 206 corrida −6,457 m en y)
  for (const [a, dy] of [["206", 0], ["207", -6.457]] as Array<[string, number]>) {
    apt = a;
    const Y = (y: number) => y + dy;
    const is207 = a === "207";
    sofa(3.62, Y(30.09), 5.18, Y(30.72), "y1", is207 ? "srSage" : "srTerracotta");
    ART(is207 ? "srArt1" : "srArt0", 4.4, Y(30.736), "y-", 0.9, 1.05, 1.7);
    rug(3.75, Y(28.75), 5.3, Y(29.95), "srBoucle");
    // mesa de centro hacia el sofá: paso de 0,74 m frente a la consola de TV hacia el baño social y la zona de ropas
    coffee(4.0, Y(29.3), 4.7, Y(29.72));
    tvWall(4.85, Y(28.176), "y+", 1.5);
    PLANT("ficus", 3.3, Y(30.35), 0.13, 0.4, 1.4, { x0: 3.05, y0: Y(29.95), x1: 3.6, y1: Y(30.7) });
    // comedor compacto contra la fachada, entre la sala y el mesón (antes 4 puestos atravesados en el paso)
    bistro(5.65, Y(29.95), 6.35, Y(30.69));
    kitchenAccents(6.79, 8.95, Y(30.736), -1);
    if (is207) {
      // fix3: cabecero contra el muro occidente: 0,99 m libres entre la cama y el muro sur (entrada) y
      // 0,67 m frente al clóset (x 9,514); antes quedaban 0,40 m entre la cama y el clóset
      bed(6.99, 17.95, 8.84, 19.35, "x0", true, "srArt2", "srTerracotta");
      bed(4.15, 17.95, 6.05, 19.3, "x0", false, "srArt0", "srSage");
      bedside(4.07, 19.32, 4.45, 19.7);
    } else {
      // fix3 (Luisa 11-dic-2026: «no hay espacio entre la cama y el cajón»): cabecero contra el muro oriente;
      // la mesita ya no tapa la entrada: franja libre de 0,96 m (x 7,09–8,05) desde la puerta hasta el fondo
      bed(8.05, 24.46, 10.0, 25.86, "x1", true, "srArt2", "srTerracotta");
      bedside(9.62, 25.9, 10.0, 26.26);
      PLANT("lirio", 7.3, 24.62, 0.12, 0.3, 0.6, { x0: 7.1, y0: 24.43, x1: 7.6, y1: 24.9 });
      bed(4.51, 24.42, 5.86, 26.22, "y0", false, "srArt1", "srSage");
      bedside(5.88, 24.43, 6.28, 24.8);
    }
    mirror(is207 ? 4.125 : 4.325, Y(26.916), "y+", 0.36);
    mirror(8.28, Y(26.916), "y+", 0.36);
    DOWN(4.4, Y(29.3), 1.0);
  }
  // fix3: sanitarios y lavamanos del DWG (206/207) con el kit de alto detalle; zonas de ropas amobladas (205–207)
  dwgBathFixtures(BK, BOX_205_207);
  for (const L of LAUNDRY_P2.filter((q) => ["205", "206", "207"].includes(q.apt))) laundryRoom(BK, L);
}
