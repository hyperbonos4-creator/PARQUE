/**
 * Aptos 208 / 209 / 210 · showroom del Piso 2 (Luisa 11-dic-2026, etapa 2 de 2, final). Mismo kit del
 * 201–207 (showroomKit: materiales, texturas, plantas botánicas de tallo curvo), sin luces nuevas (apliques y
 * colgantes son mallas emisivas), sin lámparas de pie. Los ayudantes (cama, mesita, sofá, comedor, espejo…) son
 * los del showroom 203–207. Cada cuadro se comprueba contra A-MUROS con solidWallFor (muro macizo detrás +
 * 0,25 m a cada lado, sin ventanas, vanos ni clósets); si no cumple no se cuelga (ART_REPORT_208 lo registra).
 * Muebles que detienen al caminante: balcony208_210.ts (SHOWROOM_208_210_BLOCKERS, X08_X10_BEDS).
 */
import * as THREE from "three";
import { WINDOW_HEAD, plan, pointInRingT, roomAt } from "../../torre.ts";
import { B210, BOX_208_210, SLIDERS_208_210, SOUTH_WALL, n5PlanY } from "../../balcony208_210.ts";
import type { Slider } from "../../balcony203_207.ts";
import type { Put } from "../core/geometry.ts";
import { facadeSlider } from "./balconySliderFacade.ts";
import { LAUNDRY_P2, type Side, bathKit, dwgBathFixtures, laundryRoom } from "./bathKit.ts";
import { showroomBed, showroomKit } from "./showroom201.ts";
import { solidWallFor } from "./showroom203_207.ts";
import { N3_ARCH } from "../fachadas/balcones.ts";
import { frontBalconies } from "../../showroomFloors.ts";
import type { TowerId } from "../../vertical.ts";

type Face = "x+" | "x-" | "y+" | "y-";
export const ART_REPORT_208: Array<{ apt: string; x: number; y: number; face: Face; w: number; ok: boolean; why?: string }> = [];

export function buildShowroom208_210(put0: Put, id: TowerId = "P2") {
  // P6/P7: el frente es el de N6 (showroomN6Front). Aquí solo vive la planta de P2–P5.
  if (id === "P6" || id === "P7") return;
  if (id === "P5") {
    const raw = put0;
    // Nada del interior puede quedar al sur de la fachada (y = 3,30): cortinas, tapetes y plantas
    // que caigan enteros sobre la terraza se descartan; un borde que apenas asoma se mete adentro.
    put0 = (name, g) => {
      g.computeBoundingBox();
      const bb = g.boundingBox;
      if (bb) {
        const x = (bb.min.x + bb.max.x) / 2;
        const y = (bb.min.z + bb.max.z) / 2;
        const ny = n5PlanY(x, y);
        if (Math.abs(ny - y) > 1e-3) g.translate(0, 0, ny - y);
        g.computeBoundingBox();
        const b2 = g.boundingBox;
        if (b2 && x > 9.4 && x < 28 && b2.min.z < 3.3) {
          const depth = b2.max.z - b2.min.z;
          const over = 3.3 - b2.min.z;
          if (b2.max.z <= 3.32 || over > Math.max(0.15, depth * 0.45)) return;
          g.translate(0, 0, over + 0.02);
        }
      }
      raw(name, g);
    };
  }
  const K = showroomKit(put0, id);
  const BK = bathKit(K);
  const { Z, CEIL, put, B, RB, CY, PANEL, DOWN, PLANT, BOOKS, nightstand } = K;
  let apt = "";
  const ART = (m: string, cx: number, cy: number, face: Face, w: number, h0: number, h1: number) => {
    const why = solidWallFor(cx, id === "P5" ? n5PlanY(cx, cy) : cy, face, w, id);
    ART_REPORT_208.push({ apt, x: cx, y: cy, face, w, ok: !why, why: why ?? undefined });
    if (why) {
      if (import.meta.env?.DEV) console.warn("[showroom " + apt + "] cuadro no colgado:", cx, cy, face, why);
      return;
    }
    K.ART(m, cx, cy, face, w, h0, h1);
  };

  /** Cama de lujo: base flotante, cabecero tapizado alto con LED, duvet, almohadas en capas y pie de cama. */
  const bed = (x0: number, y0: number, x1: number, y1: number, head: "x0" | "x1" | "y0" | "y1", master: boolean, art: string, accent = "srSage", artOk = true) => {
    showroomBed(id, x0, y0, x1, y1, head);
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
      const walls = plan(id).walls.filter((q) => !q.railing).map((q) => q.ring);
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
    const inBath = (x: number, y: number) => /baño|bano/i.test(roomAt(id, x, y) ?? "");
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
  const dining = (x0: number, y0: number, x1: number, y1: number) => {
    RB("srWalnut", x0, y0, x1, y1, 0.72, 0.76, 0.02);
    for (const [px, py] of [[x0 + 0.08, y0 + 0.08], [x1 - 0.12, y0 + 0.08], [x0 + 0.08, y1 - 0.12], [x1 - 0.12, y1 - 0.12]]) B("srBlack", px, py, px + 0.04, py + 0.04, 0, 0.72);
    const cx = (x0 + x1) / 2;
    for (const sx of [cx - 0.3, cx + 0.3]) for (const s of [-1, 1]) {
      const yy = s < 0 ? y0 - 0.42 : y1 + 0.04;
      RB("srBoucle", sx - 0.2, yy, sx + 0.2, yy + 0.38, 0.42, 0.48, 0.03);
      const by = s < 0 ? yy : yy + 0.34;
      RB("srBoucle", sx - 0.2, by, sx + 0.2, by + 0.04, 0.48, 0.86, 0.02);
      for (const [dx, dy] of [[-0.17, 0.02], [0.15, 0.02], [-0.17, 0.33], [0.15, 0.33]]) B("srBlack", sx + dx, yy + dy, sx + dx + 0.02, yy + dy + 0.02, 0, 0.42);
    }
    CY("srCeramic", cx, (y0 + y1) / 2, 0.08, 0.06, 0.76, 0.9, 20);
    for (let i = 0; i < 3; i++) CY("srTravertine", cx - 0.06 + i * 0.06, (y0 + y1) / 2 + 0.1, 0.025, 0.025, 0.9, 0.95, 10);
    pendant(cx - 0.3, (y0 + y1) / 2, 0.85, 0.14);
    pendant(cx + 0.3, (y0 + y1) / 2, 0.85, 0.14);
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


  /** Butaca tapizada (respaldo en el borde «back»). */
  const armchair = (x0: number, y0: number, x1: number, y1: number, back: "x0" | "x1" | "y0" | "y1", m = "srBoucle") => {
    RB(m, x0, y0, x1, y1, 0.1, 0.42, 0.05);
    const t = 0.14;
    const bk = back === "x0" ? [x0, y0, x0 + t, y1] : back === "x1" ? [x1 - t, y0, x1, y1] : back === "y0" ? [x0, y0, x1, y0 + t] : [x0, y1 - t, x1, y1];
    RB(m, bk[0], bk[1], bk[2], bk[3], 0.42, 0.8, 0.05);
    const along = back[0] === "y";
    for (const e of [0, 1]) {
      const q = along ? [e ? x1 - 0.1 : x0, y0, e ? x1 : x0 + 0.1, y1] : [x0, e ? y1 - 0.1 : y0, x1, e ? y1 : y0 + 0.1];
      RB(m, q[0], q[1], q[2], q[3], 0.42, 0.6, 0.04);
    }
    for (const [px, py] of [[x0 + 0.05, y0 + 0.05], [x1 - 0.08, y0 + 0.05], [x0 + 0.05, y1 - 0.08], [x1 - 0.08, y1 - 0.08]]) B("srWalnut", px, py, px + 0.03, py + 0.03, 0, 0.1);
  };
  /** Comedor de nogal para 6: 2 sillas por lado largo + cabeceras, 2 colgantes esculturales. */
  const dining6 = (x0: number, y0: number, x1: number, y1: number) => {
    const ax = x1 - x0 > y1 - y0; // lado largo
    RB("srWalnut", x0, y0, x1, y1, 0.72, 0.76, 0.02);
    B("srWalnut", x0 + 0.12, y0 + 0.12, x1 - 0.12, y1 - 0.12, 0.66, 0.72);
    for (const [px, py] of [[x0 + 0.1, y0 + 0.1], [x1 - 0.16, y0 + 0.1], [x0 + 0.1, y1 - 0.16], [x1 - 0.16, y1 - 0.16]]) B("srWalnut", px, py, px + 0.06, py + 0.06, 0, 0.66);
    const chair = (cx: number, cy: number, back: "x0" | "x1" | "y0" | "y1") => {
      const s = 0.2;
      RB("srBoucle", cx - s, cy - s, cx + s, cy + s, 0.42, 0.48, 0.03);
      const bk = back === "x0" ? [cx - s, cy - s, cx - s + 0.04, cy + s] : back === "x1" ? [cx + s - 0.04, cy - s, cx + s, cy + s] : back === "y0" ? [cx - s, cy - s, cx + s, cy - s + 0.04] : [cx - s, cy + s - 0.04, cx + s, cy + s];
      RB("srBoucle", bk[0], bk[1], bk[2], bk[3], 0.48, 0.88, 0.02);
      for (const [dx, dy] of [[-0.17, -0.17], [0.15, -0.17], [-0.17, 0.15], [0.15, 0.15]]) B("srBlack", cx + dx, cy + dy, cx + dx + 0.02, cy + dy + 0.02, 0, 0.42);
    };
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, L = ax ? x1 - x0 : y1 - y0;
    for (const t of [-L / 4, L / 4]) {
      if (ax) { chair(cx + t, y0 - 0.22, "y0"); chair(cx + t, y1 + 0.22, "y1"); }
      else { chair(x0 - 0.22, cy + t, "x0"); chair(x1 + 0.22, cy + t, "x1"); }
    }
    if (ax) { chair(x0 - 0.2, cy, "x0"); chair(x1 + 0.2, cy, "x1"); } else { chair(cx, y0 - 0.2, "y0"); chair(cx, y1 + 0.2, "y1"); }
    // centro de mesa: bandeja de travertino, florero y velas
    RB("srTravertine", cx - (ax ? 0.3 : 0.12), cy - (ax ? 0.12 : 0.3), cx + (ax ? 0.3 : 0.12), cy + (ax ? 0.12 : 0.3), 0.76, 0.78, 0.02);
    CY("srCeramic", cx, cy, 0.07, 0.05, 0.78, 0.98, 20);
    PLANT("lirio", cx, cy, 0.05, 0.02, 0.22, { x0: cx - 0.15, y0: cy - 0.15, x1: cx + 0.15, y1: cy + 0.15 }, 0.96);
    for (const t of [-0.22, 0.22]) CY("srCream", ax ? cx + t : cx, ax ? cy : cy + t, 0.02, 0.02, 0.78, 0.9, 10);
    for (const t of [-L / 4, L / 4]) pendant(ax ? cx + t : cx, ax ? cy : cy + t, 0.85, 0.17);
  };
  /** Taburete de barra (asiento de bouclé, base de bronce). */
  const stool = (x: number, y: number) => {
    CY("srBoucle", x, y, 0.17, 0.17, 0.66, 0.72, 20);
    CY("srBronze", x, y, 0.018, 0.018, 0.0, 0.66, 8);
    CY("srBronze", x, y, 0.15, 0.15, 0.0, 0.015, 20);
    put("srBronze", new THREE.TorusGeometry(0.13, 0.008, 6, 20).rotateX(Math.PI / 2).translate(x, Z + 0.3, y));
  };
  /** Salpicadero de mármol en un muro paralelo a y (x = cara del muro, n = hacia el cuarto) + tabla y frutero. */
  const backsplashY = (x: number, y0: number, y1: number, n: 1 | -1) => {
    B("srMarble", Math.min(x, x + n * 0.012), y0, Math.max(x, x + n * 0.012), y1, 0.93, 1.5);
    B("srOak", Math.min(x + n * 0.04, x + n * 0.06), y0 + 0.15, Math.max(x + n * 0.04, x + n * 0.06), y0 + 0.5, 0.92, 1.25);
    CY("srBlackGlass", x + n * 0.14, y0 + 0.62, 0.035, 0.035, 0.92, 1.2, 12);
  };
  const fruit = (x: number, y: number, h = 0.92) => {
    CY("srTravertine", x, y, 0.13, 0.09, h, h + 0.07, 24);
    for (const [dx, m] of [[-0.05, "srTerracotta"], [0.04, "srSage"], [0.0, "srCream"]] as Array<[number, string]>) put(m, new THREE.SphereGeometry(0.04, 12, 8).translate(x + dx, Z + h + 0.1, y + dx * 0.6));
  };
  const deck = (x0: number, x1: number) => {
    for (let x = x0; x < x1 - 0.01; x += 0.14) B("srDeck", x, -0.94, Math.min(x1, x + 0.13), SOUTH_WALL.y0, 0.03, 0.055);
  };
  /** Aplique exterior (malla emisiva) en la fachada del balcón. */
  const sconce = (x: number) => {
    B("srBlack", x - 0.05, SOUTH_WALL.y0 - 0.04, x + 0.05, SOUTH_WALL.y0, 1.85, 2.15);
    B("srGlobe", x - 0.035, SOUTH_WALL.y0 - 0.05, x + 0.035, SOUTH_WALL.y0 - 0.04, 1.88, 2.12);
  };

  // ---- corredizas de balcón (208, 209, 210): bronce + vidrio templado, hoja móvil animada en −x
  void dining; // ayudantes del 203–207 que aquí no se usan
  void kitchenAccents;
  // fix5: carpintería de la fachada parque (madera oscura cuadriculada 3 × 4 como el Piso 4) en el grupo P2, visible desde afuera
  // Piso 3: la hoja corrediza llega al arranque del arco; arco, montantes curvos y vidrio del arco fijos (balcones.ts archTransom)
  const slider = (S: Slider) => facadeSlider(put0, S, SOUTH_WALL, "parque", "x1", Z, id, id === "P3" ? WINDOW_HEAD - N3_ARCH.rise : WINDOW_HEAD);
  if (id !== "P5") for (const S of SLIDERS_208_210) slider(S);

  // ======================= APTOS 208 y 209 (planta hermana; 209 = 208 corrido +5,835 m en la sala y +5,85 m en las habitaciones)
  for (const [a, dx, dxb] of [["208", 0, 0], ["209", 5.835, 5.85]] as Array<[string, number, number]>) {
    apt = a;
    const is209 = a === "209";
    const S = SLIDERS_208_210.find((q) => q.apt === a)!;
    const p5 = id === "P5";
    // sala: en P5 el sofá y la mesa quedan al norte de la corrediza (y origen 2,00–3,70 → 4,30 tras n5PlanY)
    sofa(is209 ? 18.58 : 12.79, p5 ? 2.0 : 1.07, is209 ? 19.2 : 13.41, p5 ? 3.7 : 2.87, "x0", is209 ? "srSage" : "srTerracotta");
    RB("srLinen", (is209 ? 18.62 : 12.83), p5 ? 3.15 : 2.35, (is209 ? 19.0 : 13.21), p5 ? 3.6 : 2.8, 0.43, 0.47, 0.02); // manta
    rug(13.55 + dx, p5 ? 1.85 : 0.75, 15.35 + dx, p5 ? 3.9 : 3.15, "srBoucle");
    coffee(13.75 + dx, p5 ? 2.5 : 1.6, 14.45 + dx, p5 ? 3.2 : 2.35);
    tvWall(15.721 + dx, 2.0, "x-", 1.8);
    armchair(14.85 + dx, 3.2, 15.45 + dx, 3.75, "y1", is209 ? "srTerracotta" : "srSage");
    // en P5 (n5PlanY) ese tramo del muro de la sala no existe: sin cuadro allí
    if (!p5) ART(is209 ? "srArt0" : "srArt2", 13.9 + dx, 3.89, "y-", 0.9, 1.15, 1.8);
    if (!p5) drapes(S.x0, S.x1, SOUTH_WALL.y1, 1);
    DOWN(14.1 + dx, 2.0, 1.0);
    // P5: el comedor va al sur del mesón, contra el muro del cuadro, con ≥ 0,45 m al sofá y al mesón.
    // Origen y 1,85–3,45 (banda +2,30) → y 4,15–5,75. Las sillas no tocan el muro ni el sofá.
    const tx = p5 ? (is209 ? 16.506 : 10.92) : is209 ? 16.37 : 10.7;
    dining6(tx, p5 ? 1.85 : 1.4, tx + 0.9, p5 ? 3.45 : 3.2);
    if (is209) ART("srArt1", 15.856, 2.3, "x+", 1.0, 1.2, 1.85);
    if (!p5) PLANT("ficus", is209 ? 16.15 : 10.35, 0.5, 0.13, 0.4, 1.5, { x0: is209 ? 15.9 : 10.08, y0: 0.2, x1: is209 ? 16.45 : 10.62, y1: 0.8 });
    // P5: el N5 no tiene isla (solo el mesón lineal contra el muro). Sin taburetes, frutero ni colgantes sueltos.
    if (!p5) {
      backsplashY(is209 ? 15.856 : 10.045, 5.55, 8.5, 1);
      const ix = is209 ? 15.86 : 9.99;
      for (const x of [0.75, 1.4]) pendant(ix + x, 5.17, 0.8, 0.13);
      for (const x of [0.43, 0.91, 1.37]) stool(ix + x, 4.66);
      fruit(ix + 1.25, 5.2);
    }
    ART(is209 ? "srArt2" : "srArt1", is209 ? 18.376 : 12.721, 5.6, "x-", 0.8, 1.15, 1.75);
    // Balcón de 1,00 m: solo deck y apliques. Sin sofá ni butaca (no caben sin atravesar la baranda).
    // Las materas compactas van en la esquina muro–extremo (fachadas/balcones.ts).
    if (id !== "P5") {
      const FB = frontBalconies(id).find((q) => q.apt === a)!;
      deck(FB.deck[0], FB.deck[1]);
      for (const x of FB.sconces) sconce(x);
    }
    // habitación principal (cabecero contra la medianera oriente)
    // P5 209: el clóset queda delante del cabecero → sin cuadro sobre la cama principal
    bed(13.75 + dxb, 5.25, 15.7 + dxb, 6.9, "x1", true, "srArt0", "srTerracotta", !(p5 && is209));
    bedside(15.3 + dxb, 4.85, 15.68 + dxb, 5.2);
    // En P5 la mesita norte no puede entrar en los 0,70 m libres frente a la puerta del baño (muro y = 9,60):
    // (t86) antes se montaba sobre el cabecero (y 6,72–6,95 con la cama hasta 6,90); queda solo la del sur.
    if (!p5) nightstand(15.45 + dxb, 6.95, 15.7 + dxb, 7.18, true);
    RB("srBoucle", 13.3 + dxb, 5.4, 13.68 + dxb, 6.75, 0.0, 0.45, 0.04); // banca al pie de la cama
    // habitación 2 y 1
    bed(13.75 + dxb, 10.05, 15.7 + dxb, 11.65, "x1", false, "srArt1", "srSage");
    bedside(15.3 + dxb, 9.6, 15.68 + dxb, 9.98);
    bedside(15.3 + dxb, 11.7, 15.68 + dxb, 12.08);
    bed(13.75 + dxb, 14.25, 15.7 + dxb, 15.85, "x1", false, "srArt2", is209 ? "srTerracotta" : "srSage");
    bedside(15.3 + dxb, 13.8, 15.68 + dxb, 14.18);
    bedside(15.3 + dxb, 15.9, 15.68 + dxb, 16.28);
    // baño principal: en P5 el espejo va en showroomP5Front, sobre el lavamanos N5 (aquí y=9,33 se corre fuera del cuarto)
    if (!p5) mirror(15.415 + dxb, 9.33, "y-", 0.4);
    // baño social (el DWG de P2–P4 no dibuja los aparatos). En P5 los pone dwgBathFixtures en el vano N5.
    if (id !== "P5") {
      const bx = is209 ? 15.86 : 10.2;
      shower(bx + (is209 ? 0.04 : 0.02), 10.56, is209 ? 17.2 : 11.55, 11.4, "y1");
      wc(bx + (is209 ? 0.03 : 0.02), 11.55, bx + (is209 ? 0.55 : 0.54), 11.97, "x0");
      vanity(bx + (is209 ? 0.03 : 0.02), 12.1, bx + (is209 ? 0.41 : 0.4), 12.5, "x0");
      mirror(is209 ? 15.861 : 10.186, 12.3, "x+", 0.36);
    }
  }

  // ======================= APTO 210 (98,02 m²)
  apt = "210";
  {
    const S = SLIDERS_208_210.find((q) => q.apt === "210")!;
    const p5 = id === "P5";
    sofa(24.7, p5 ? 2.0 : 1.07, 25.33, p5 ? 3.7 : 2.87, "x1", "srSage");
    rug(22.6, p5 ? 1.85 : 0.75, 24.6, p5 ? 3.9 : 3.1, "srBoucle");
    coffee(23.3, p5 ? 2.5 : 1.6, 24.0, p5 ? 3.2 : 2.35);
    tvWall(21.71, 1.9, "x+", 1.8);
    // En P5 la mesa de centro se corrió al norte y montaba esta butaca. La butaca queda al occidente, con paso.
    armchair(p5 ? 22.35 : 23.6, 2.85, p5 ? 22.95 : 24.2, 3.35, "y1", "srTerracotta");
    if (!p5) drapes(S.x0, S.x1, SOUTH_WALL.y1, 1);
    DOWN(23.4, 1.9, 1.0);
    // P5: la sala acortada no cabe comedor; la mesa montaba el sofá, la butaca y la isla.
    if (!p5) dining6(23.0, 4.5, 24.7, 5.4);
    ART("srArt0", 21.71, 5.0, "x+", 1.0, 1.2, 1.85);
    // cocina: salpicadero en el muro oriente, isla con taburetes y colgantes (fogón y campana en y 8,84–9,42)
    backsplashY(26.088, 6.9, 8.75, -1);
    for (const y of [7.35, 8.35]) pendant(24.24, y, 0.8, 0.13);
    for (const y of [7.36, 7.84, 8.3]) stool(23.72, y);
    fruit(24.24, 7.85);
    // estudio: escritorio de nogal, silla, repisas flotantes con libros y planta de mesa (paso libre al pasillo)
    // (Luisa 11-dic-2026: el escritorio contra la fachada cerraba el paso pasillo → cocina a 0,53 m; ahora va
    // contra el muro oriente del estudio, x 23,311, y el paso queda de 0,80 m)
    B("srWalnut", 22.9, 10.0, 23.3, 11.4, 0.72, 0.76);
    B("srWalnut", 22.9, 10.0, 23.3, 10.05, 0.0, 0.72);
    B("srWalnut", 22.9, 11.35, 23.3, 11.4, 0.0, 0.72);
    B("srOak", 22.94, 10.05, 23.28, 10.5, 0.45, 0.72);
    PANEL("srBlackGlass", 23.311, 10.75, "x-", 0.6, 0.95, 1.3, 0.03);
    CY("srCeramic", 23.0, 11.2, 0.04, 0.05, 0.76, 0.95, 14);
    CY("srSheer", 23.0, 11.2, 0.08, 0.1, 0.95, 1.1, 20);
    put("srGlobe", new THREE.SphereGeometry(0.03, 10, 8).translate(23.0, Z + 1.0, 11.2));
    armchair(22.55, 10.45, 22.95, 10.95, "x0", "srLinen");
    for (const h of [1.45, 1.8]) {
      B("srWalnut", 23.05, 10.05, 23.311, 11.35, h, h + 0.03);
      BOOKS(10.3, 23.18, h + 0.03, 4, false, 0.18);
      BOOKS(10.95, 23.18, h + 0.03, 3, false, 0.18);
    }
    PLANT("lirio", 23.16, 11.2, 0.05, 0.06, 0.22, { x0: 23.04, y0: 11.07, x1: 23.29, y1: 11.33 }, 1.48);
    ART("srArt1", 21.71, 15.0, "x+", 1.0, 1.2, 1.85);
    if (id !== "P5") {
      const FB = frontBalconies(id).find((q) => q.apt === "210")!;
      deck(FB.deck[0], FB.deck[1]);
      for (const x of FB.sconces) sconce(x);
    }
    // habitación principal (cabecero contra el muro sur)
    const P_ = B210.ppl, H1 = B210.hab1, H2 = B210.hab2;
    bed(P_.x0, P_.y0, P_.x1, P_.y1, "y0", true, "srArt2", "srTerracotta");
    bedside(24.45, 18.05, 24.85, 18.43);
    bedside(26.65, 18.05, 27.05, 18.43);
    bed(H1.x0, H1.y0, H1.x1, H1.y1, "y0", false, "srArt0", "srSage");
    bedside(24.5, 14.83, 24.9, 15.2);
    bedside(26.6, 14.83, 26.95, 15.2);
    bed(H2.x0, H2.y0, H2.x1, H2.y1, "y0", false, "srArt1", "srSage");
    bedside(24.15, 11.5, 24.55, 11.88);
    bedside(26.25, 11.5, 26.6, 11.85);
    mirror(24.23, 13.88, "x-", 0.36);
    mirror(23.715, 19.91, "y+", 0.4);
  }
  // fix3: sanitarios y lavamanos del DWG (208–210) con el kit de alto detalle; zonas de ropas amobladas
  if (id !== "P5") dwgBathFixtures(BK, BOX_208_210, id);
  for (const L of LAUNDRY_P2.filter((q) => ["208", "209", "210"].includes(q.apt))) laundryRoom(BK, L);
}
