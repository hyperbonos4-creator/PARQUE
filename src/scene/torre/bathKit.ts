/**
 * Piso 2 · aparatos de baño y zona de ropas de alto detalle (Luisa 11-dic-2026, fix3: «¿y ese nivel de detalle
 * tan feo?», «¿y dónde están los objetos del cuarto de ropas?»). Compartido por 201–210:
 *  - lavamanos de sobreponer hueco (LatheGeometry: pared curva, borde enrollado, taza rehundida, desagüe
 *    push-up metálico), grifería de latón (roseta, cuello alto, caño curvo con aireador y palanca lateral) y
 *    dispensador de jabón (frasco, collar metálico y bomba con boquilla);
 *  - sanitario de piso: pedestal hasta la cerámica, taza ovalada esculpida (torno + escala), aro y tapa con
 *    buña de sombra, tanque esbelto contra el muro y pulsador de doble descarga de latón;
 *  - espejo: bisel de latón de 1,5 cm, vidrio brillante (textura de reflejo cálido + brillo diagonal,
 *    rugosidad 0,06, metalicidad 0,85) y halo LED cálido detrás del marco;
 *  - zona de ropas: lavadora de carga frontal (o torre lavadora-secadora), lavadero hueco con
 *    restregadero acanalado y grifería de muro, repisa flotante de roble con toallas y detergentes.
 * Todo con mallas (sin luces nuevas). Coordenadas en planta (x, y) y alturas sobre el piso terminado.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { furnitureOf, plan, pointInRingT } from "../../torre.ts";
import { showroomKit } from "./showroom201.ts";
import type { TowerId } from "../../vertical.ts";

type Kit = ReturnType<typeof showroomKit>;
export type Side = "x0" | "x1" | "y0" | "y1";
type Face = "x+" | "x-" | "y+" | "y-";
type R4 = { x0: number; y0: number; x1: number; y1: number };

/** Lado del rectángulo pegado a un muro de A-MUROS (prefer: "short" para sanitarios, "long" para vanidades). */
export function wallSide(r: R4, prefer: "short" | "long" | "any" = "any", id: TowerId = "P2"): Side {
  const walls = plan(id).walls.filter((q) => !q.railing).map((q) => q.ring);
  const mx = (r.x0 + r.x1) / 2, my = (r.y0 + r.y1) / 2;
  const longX = r.x1 - r.x0 >= r.y1 - r.y0;
  const sides: Side[] = ["x0", "x1", "y0", "y1"];
  const ok = (s: Side) => prefer === "any" || (prefer === "long") === (s[0] === "y" ? longX : !longX);
  let best: Side | null = null, bestN = 0;
  for (const s of sides) {
    let n = 0;
    for (const e of [0.03, 0.06, 0.1, 0.15]) for (const t of [-0.3, 0, 0.3]) {
      const x = s === "x0" ? r.x0 - e : s === "x1" ? r.x1 + e : mx + t * (r.x1 - r.x0);
      const y = s === "y0" ? r.y0 - e : s === "y1" ? r.y1 + e : my + t * (r.y1 - r.y0);
      if (walls.some((w) => pointInRingT(x, y, w))) n++;
    }
    const score = n + (ok(s) ? 0.5 : 0);
    if (n > 0 && score > bestN) { bestN = score; best = s; }
  }
  return best ?? (longX ? "y0" : "x0");
}

export function bathKit(K: Kit) {
  const { Z, put, PANEL } = K;
  /** Coloca una geometría armada en marco local (x lateral, y arriba, z hacia el cuarto) con la espalda en (bx, by). */
  const place = (m: string, g: THREE.BufferGeometry, bx: number, by: number, nx: number, ny: number, h = 0) => {
    const X = new THREE.Vector3(ny, 0, -nx), Y = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(nx, 0, ny);
    const M = new THREE.Matrix4().makeBasis(X, Y, N).setPosition(bx, Z + h, by);
    g.applyMatrix4(M);
    g.userData.uvDone = true;
    put(m, g);
  };
  const normalOf = (s: Side): [number, number] => (s === "x0" ? [1, 0] : s === "x1" ? [-1, 0] : s === "y0" ? [0, 1] : [0, -1]);
  /** Centro de la espalda, ancho y fondo de un rectángulo con la espalda en «side». */
  const frame = (r: R4, s: Side) => {
    const [nx, ny] = normalOf(s);
    const bx = s === "x0" ? r.x0 : s === "x1" ? r.x1 : (r.x0 + r.x1) / 2;
    const by = s === "y0" ? r.y0 : s === "y1" ? r.y1 : (r.y0 + r.y1) / 2;
    const w = s[0] === "x" ? r.y1 - r.y0 : r.x1 - r.x0;
    const d = s[0] === "x" ? r.x1 - r.x0 : r.y1 - r.y0;
    return { nx, ny, bx, by, w, d };
  };
  const rbox = (w: number, h: number, d: number, r: number, x: number, y: number, z: number) =>
    new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)).translate(x, y, z);
  const lbox = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 24) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y, z);
  const lathe = (pts: Array<[number, number]>, seg = 48) => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg);

  /** Lavamanos de sobreponer hueco con desagüe; R radio, centro local (0, h, zc). */
  const vessel = (P: (m: string, g: THREE.BufferGeometry) => void, R: number, h: number, zc: number) => {
    const k = R / 0.17;
    const prof: Array<[number, number]> = [[0.0, 0.0], [0.07, 0.0], [0.1, 0.008], [0.14, 0.035], [0.163, 0.075], [0.17, 0.11], [0.172, 0.122], [0.168, 0.13], [0.16, 0.131], [0.155, 0.124], [0.15, 0.1], [0.135, 0.06], [0.1, 0.03], [0.05, 0.02], [0.0, 0.018]];
    P("srCeramic", lathe(prof.map(([r, y]) => [Math.max(r * k, 0.0005), y] as [number, number]), 56).translate(0, h, zc));
    // desagüe push-up: disco de acero satinado con anillo oscuro
    P("srBlack", cyl(0.026, 0.026, 0.003, 0, h + 0.0195, zc, 28));
    P("srSteel", cyl(0.021, 0.021, 0.004, 0, h + 0.021, zc, 28));
    P("srSteel", new THREE.SphereGeometry(0.008, 12, 6).scale(1, 0.4, 1).translate(0, h + 0.023, zc));
  };
  /** Grifería alta de latón: roseta, cuello, caño curvo hasta zTip, aireador y palanca lateral. */
  const faucet = (P: (m: string, g: THREE.BufferGeometry) => void, h: number, zb: number, zTip: number, H = 0.3) => {
    P("srBrass", cyl(0.03, 0.03, 0.012, 0, h + 0.006, zb, 32));
    P("srBrass", cyl(0.022, 0.019, 0.025, 0, h + 0.024, zb, 24));
    P("srBrass", cyl(0.014, 0.013, H - 0.03, 0, h + 0.036 + (H - 0.06) / 2, zb, 20));
    const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(0, h + H - 0.04, zb), new THREE.Vector3(0, h + H + 0.035, zb), new THREE.Vector3(0, h + H + 0.035, zTip), new THREE.Vector3(0, h + H - 0.03, zTip));
    P("srBrass", new THREE.TubeGeometry(curve, 24, 0.012, 14, false));
    P("srBrass", cyl(0.0125, 0.0125, 0.018, 0, h + H - 0.039, zTip, 16));
    P("srBlack", cyl(0.009, 0.009, 0.004, 0, h + H - 0.0495, zTip, 14));
    // palanca lateral
    P("srBrass", cyl(0.012, 0.012, 0.03, 0.02, h + 0.17, zb, 14).rotateZ(0));
    const lever = new THREE.CylinderGeometry(0.0055, 0.0045, 0.085, 10);
    lever.rotateZ(Math.PI / 2 - 0.25);
    P("srBrass", lever.translate(0.07, h + 0.19, zb));
    P("srBrass", cyl(0.016, 0.016, 0.02, 0.03, h + 0.17, zb, 16).rotateZ(0));
  };
  /** Dispensador de jabón: frasco, collar metálico, bomba con boquilla inclinada. */
  const soap = (P: (m: string, g: THREE.BufferGeometry) => void, x: number, h: number, z: number) => {
    P("srBlackGlass", lathe([[0, 0], [0.03, 0], [0.033, 0.01], [0.033, 0.1], [0.028, 0.115], [0.014, 0.12], [0, 0.12]], 28).translate(x, h, z));
    P("srBrass", cyl(0.016, 0.016, 0.016, x, h + 0.128, z, 20));
    P("srBrass", cyl(0.006, 0.006, 0.03, x, h + 0.15, z, 10));
    P("srBrass", rbox(0.022, 0.012, 0.022, 0.004, x, h + 0.168, z));
    const noz = new THREE.CylinderGeometry(0.004, 0.004, 0.045, 8);
    noz.rotateX(Math.PI / 2 - 0.25);
    P("srBrass", noz.translate(x, h + 0.172, z + 0.025));
  };

  /** Vanidad flotante de nogal + cubierta de mármol + lavamanos hueco + grifería de latón + jabón. */
  const vanity = (r: R4, s: Side = wallSide(r, "long", K.id), opts: { cabinet?: boolean; top?: number; mat?: string } = {}) => {
    const { nx, ny, bx, by, w, d } = frame(r, s);
    const P = (m: string, g: THREE.BufferGeometry) => place(m, g, bx, by, nx, ny);
    const top = opts.top ?? 0.84;
    if (opts.cabinet !== false) {
      P("srWalnut", lbox(w, 0.35, d - 0.01, 0, top - 0.04 - 0.175, d / 2 - 0.005));
      P("srBlack", lbox(w - 0.04, 0.006, 0.004, 0, top - 0.04 - 0.175, d - 0.008));
      P("srBrass", rbox(0.14, 0.012, 0.014, 0.004, 0, top - 0.04 - 0.1, d - 0.002));
      P("srLed", lbox(w - 0.04, 0.008, d - 0.06, 0, top - 0.04 - 0.354, d / 2));
      P(opts.mat ?? "srMarble", lbox(w + 0.01, 0.04, d + 0.012, 0, top - 0.02, d / 2 + 0.001));
    }
    const R = Math.max(0.11, Math.min(0.17, (d - 0.12) / 2, (w - 0.1) / 2));
    const zc = d - 0.03 - R;
    vessel(P, R, top, zc);
    const zb = Math.max(0.045, zc - R - 0.04);
    faucet(P, top, zb, zc - R * 0.3, 0.3);
    if (w > 2 * R + 0.14) soap(P, w / 2 - 0.06 > R + 0.05 ? -(w / 2 - 0.055) : -(R + 0.06), top, Math.min(zb + 0.02, d - 0.05));
  };

  /** Sanitario de piso: pedestal, taza ovalada esculpida, aro + tapa cerrada, tanque esbelto y pulsador doble. */
  const toilet = (r: R4, s: Side = wallSide(r, "short", K.id)) => {
    const { nx, ny, bx, by, w, d } = frame(r, s);
    const P = (m: string, g: THREE.BufferGeometry) => place(m, g, bx, by, nx, ny);
    const D = Math.min(Math.max(d, 0.5), 0.68); // fondo total
    const W = Math.min(0.38, w - 0.02);
    const ks = W / 0.38;
    const tankD = 0.16;
    const bowlL = D - tankD + 0.02; // largo de la taza
    const rz = bowlL / 2, rx = 0.175 * ks;
    const zc = tankD - 0.02 + rz;
    // tanque esbelto contra el muro con tapa y pulsador de doble descarga de latón
    P("srCeramic", rbox(W, 0.4, tankD, 0.03, 0, 0.42 + 0.2, tankD / 2 + 0.005));
    P("srCeramic", rbox(W + 0.012, 0.025, tankD + 0.012, 0.01, 0, 0.832, tankD / 2 + 0.005));
    P("srBrass", rbox(0.11, 0.008, 0.06, 0.003, 0, 0.848, tankD / 2 + 0.005));
    P("srBlack", lbox(0.004, 0.004, 0.06, 0, 0.851, tankD / 2 + 0.005));
    P("srBrass", rbox(0.05, 0.006, 0.05, 0.003, -0.026, 0.853, tankD / 2 + 0.005));
    P("srBrass", rbox(0.05, 0.006, 0.05, 0.003, 0.026, 0.853, tankD / 2 + 0.005));
    // pedestal hasta el piso (oval, se estrecha hacia la taza) y zócalo de sombra
    const ped = lathe([[0, 0], [0.13, 0], [0.135, 0.01], [0.12, 0.05], [0.1, 0.16], [0.105, 0.25], [0.13, 0.3], [0, 0.3]], 40);
    ped.scale(ks, 1, (bowlL * 0.72) / 0.27);
    P("srCeramic", ped.translate(0, 0, zc - 0.02));
    P("srBlack", cyl(0.125, 0.125, 0.003, 0, 0.0015, 0, 32).scale(ks, 1, (bowlL * 0.72) / 0.25).translate(0, 0, zc - 0.02));
    // taza esculpida (torno escalado a óvalo): pared exterior curva y taza interior hueca
    const bowl = lathe([[0.0, 0.0], [0.12, 0.0], [0.155, 0.03], [0.172, 0.07], [0.176, 0.1], [0.172, 0.108], [0.16, 0.108], [0.15, 0.09], [0.12, 0.04], [0.06, 0.012], [0.0, 0.008]], 48);
    bowl.scale(rx / 0.176, 1, rz / 0.176);
    P("srCeramic", bowl.translate(0, 0.3, zc));
    // agua al fondo de la taza
    P("water2", cyl(0.06, 0.06, 0.002, 0, 0.315, zc + 0.03, 24).scale(rx / 0.176, 1, rz / 0.176 * 0.9));
    // aro (con buña de sombra) y tapa cerrada con bisel
    const seat = new THREE.TorusGeometry(0.15, 0.016, 10, 48);
    seat.rotateX(Math.PI / 2).scale(rx / 0.176, 0.8, rz / 0.176);
    P("srCeramic", seat.translate(0, 0.42, zc));
    const lid = lathe([[0, 0], [0.165, 0], [0.17, 0.006], [0.166, 0.016], [0.15, 0.022], [0, 0.024]], 48);
    lid.scale(rx / 0.176, 1, rz / 0.176);
    P("srCeramic", lid.translate(0, 0.432, zc));
    // bisagras de acero
    for (const sx of [-0.07, 0.07]) P("srSteel", cyl(0.012, 0.012, 0.025, sx * ks, 0.432, tankD + 0.015, 14).rotateZ(0));
  };

  /** Espejo: halo LED cálido detrás, bisel de latón de 1,5 cm y vidrio brillante. (cx, cy) en la cara del muro. */
  const mirror = (cx: number, cy: number, face: Face, w = 0.5, h0 = 1.1, h1 = 1.82) => {
    const ax = face[0] === "x", n = face[1] === "+" ? 1 : -1;
    const at = (d: number): [number, number] => (ax ? [cx + n * d, cy] : [cx, cy + n * d]);
    let [x, y] = at(0.006);
    PANEL("srLed", x, y, face, w + 0.08, h0 - 0.045, h1 + 0.045, 0.006);
    [x, y] = at(0.026);
    PANEL("srBrass", x, y, face, w + 0.03, h0 - 0.015, h1 + 0.015, 0.03);
    [x, y] = at(0.043);
    PANEL("srMirrorGlass", x, y, face, w, h0, h1, 0.006);
  };

  // ---------------------------------------------------------------- zona de ropas
  /** Lavadora de carga frontal (stack: con secadora encima). Espalda en el lado «s» del rectángulo. */
  const washer = (r: R4, s: Side, stack = false) => {
    const { nx, ny, bx, by, w } = frame(r, s);
    const P = (m: string, g: THREE.BufferGeometry) => place(m, g, bx, by, nx, ny);
    const W = Math.min(0.6, w - 0.01), Dp = 0.58;
    const unit = (h0: number, dryer: boolean) => {
      const H = 0.84;
      P("srCeramic", rbox(W, H, Dp, 0.025, 0, h0 + H / 2, Dp / 2 + 0.01));
      // panel de control: cajón de detergente, perilla, LEDs
      P("srSteel", lbox(W - 0.04, 0.11, 0.006, 0, h0 + H - 0.075, Dp + 0.012));
      P("srCeramic", rbox(0.18, 0.085, 0.02, 0.006, -W / 2 + 0.12, h0 + H - 0.075, Dp + 0.02));
      P("srBlack", lbox(0.07, 0.008, 0.004, -W / 2 + 0.12, h0 + H - 0.09, Dp + 0.031));
      const dial = new THREE.CylinderGeometry(0.03, 0.032, 0.025, 28);
      dial.rotateX(Math.PI / 2);
      P("srSteel", dial.translate(W / 2 - 0.12, h0 + H - 0.075, Dp + 0.025));
      P("srBlack", lbox(0.004, 0.022, 0.004, W / 2 - 0.12, h0 + H - 0.065, Dp + 0.039));
      P("srBlackGlass", lbox(0.09, 0.035, 0.004, 0.02, h0 + H - 0.075, Dp + 0.017));
      for (const dx of [-0.02, 0.0, 0.02]) P("srLed", lbox(0.008, 0.008, 0.004, 0.02 + dx, h0 + H - 0.04, Dp + 0.017));
      // puerta redonda: aro cromado, vidrio ahumado rehundido, manija
      const cy = h0 + (H - 0.12) / 2;
      const ring = new THREE.TorusGeometry(0.19, 0.028, 14, 56);
      P("srSteel", ring.translate(0, cy, Dp + 0.03));
      const glass = new THREE.CylinderGeometry(0.17, 0.17, 0.012, 48);
      glass.rotateX(Math.PI / 2);
      P("srBlackGlass", glass.translate(0, cy, Dp + 0.018));
      const back = new THREE.CylinderGeometry(0.2, 0.2, 0.01, 48);
      back.rotateX(Math.PI / 2);
      P("srBlack", back.translate(0, cy, Dp + 0.012));
      P("srSteel", rbox(0.03, 0.09, 0.03, 0.01, 0.2, cy, Dp + 0.05));
      if (dryer) P("srSteel", lbox(W - 0.1, 0.004, 0.004, 0, h0 + 0.05, Dp + 0.012));
      P("srBlack", lbox(W - 0.06, 0.02, 0.006, 0, h0 + 0.02, Dp + 0.008));
    };
    unit(0.01, false);
    if (stack) unit(0.87, true);
  };
  /** Lavadero hueco con restregadero acanalado y grifería de muro. */
  const lavadero = (r: R4, s: Side) => {
    const { nx, ny, bx, by, w, d } = frame(r, s);
    const P = (m: string, g: THREE.BufferGeometry) => place(m, g, bx, by, nx, ny);
    const top = 0.88, t = 0.03, depth = 0.24;
    // mueble de nogal con puertas y zócalo
    P("srBlack", lbox(w - 0.06, 0.08, d - 0.08, 0, 0.04, (d - 0.08) / 2));
    P("srWalnut", lbox(w, top - depth - 0.08, d, 0, 0.08 + (top - depth - 0.08) / 2, d / 2));
    P("srBlack", lbox(0.004, top - depth - 0.12, 0.004, 0, 0.08 + (top - depth - 0.08) / 2, d + 0.002));
    for (const sx of [-1, 1]) P("srBrass", lbox(0.012, 0.12, 0.014, sx * 0.03, 0.42, d + 0.006));
    // poceta: fondo y 4 paredes (hueca)
    P("srCeramic", lbox(w, t, d, 0, top - depth + t / 2, d / 2));
    P("srCeramic", rbox(w, depth, t, 0.008, 0, top - depth / 2, t / 2));
    P("srCeramic", rbox(w, depth, t, 0.008, 0, top - depth / 2, d - t / 2));
    P("srCeramic", rbox(t, depth, d, 0.008, -w / 2 + t / 2, top - depth / 2, d / 2));
    P("srCeramic", rbox(t, depth, d, 0.008, w / 2 - t / 2, top - depth / 2, d / 2));
    P("srSteel", cyl(0.025, 0.025, 0.004, w * 0.2, top - depth + t + 0.002, d * 0.55, 24));
    // restregadero inclinado con estrías (mitad trasera)
    const L = Math.hypot(d * 0.45, depth - t - 0.03);
    const ang = Math.atan2(depth - t - 0.03, d * 0.45);
    const slope = new THREE.Group();
    void slope;
    for (let i = 0; i < 9; i++) {
      const g = new THREE.BoxGeometry(w - 2 * t - 0.01, 0.012, L / 9 - 0.006);
      g.translate(0, 0, -L / 2 + (i + 0.5) * (L / 9));
      g.rotateX(ang);
      g.translate(-0.0, top - depth + t + (depth - t - 0.03) / 2, t + (d * 0.45) / 2);
      P(i % 2 ? "srCeramic" : "srPebble", g);
    }
    // grifería de muro: roseta, caño horizontal y aireador
    const fh = top + 0.2;
    const rose = new THREE.CylinderGeometry(0.032, 0.032, 0.012, 28);
    rose.rotateX(Math.PI / 2);
    P("srBrass", rose.translate(0, fh, 0.006));
    const sp = new THREE.CylinderGeometry(0.012, 0.012, d * 0.55, 16);
    sp.rotateX(Math.PI / 2);
    P("srBrass", sp.translate(0, fh, d * 0.275 + 0.01));
    P("srBrass", cyl(0.013, 0.013, 0.04, 0, fh - 0.02, d * 0.55, 16));
    P("srBlack", cyl(0.009, 0.009, 0.004, 0, fh - 0.042, d * 0.55, 12));
    const lev = new THREE.CylinderGeometry(0.006, 0.005, 0.08, 10);
    lev.rotateZ(Math.PI / 2);
    P("srBrass", lev.translate(0.045, fh + 0.03, 0.03));
    P("srBrass", cyl(0.014, 0.014, 0.03, 0, fh + 0.03, 0.03, 14));
    // jabón de barra y cepillo sobre el borde
    P("srCream", rbox(0.08, 0.025, 0.05, 0.01, w / 2 - 0.08, top + 0.0125, d - 0.06));
  };
  /** Repisa flotante de roble (alto h) con toallas dobladas y 2 frascos de detergente. */
  const shelf = (r: R4, s: Side, h = 1.62) => {
    const { nx, ny, bx, by, w } = frame(r, s);
    const P = (m: string, g: THREE.BufferGeometry) => place(m, g, bx, by, nx, ny);
    const D = 0.28;
    P("srOak", lbox(w, 0.035, D, 0, h, D / 2));
    P("srLed", lbox(w - 0.06, 0.006, 0.01, 0, h - 0.02, D - 0.03));
    for (const sx of [-w / 2 + 0.12, w / 2 - 0.12]) P("srBrass", lbox(0.02, 0.06, D - 0.04, sx, h - 0.045, (D - 0.04) / 2));
    // toallas dobladas
    const stack = (x: number, cols: string[]) => cols.forEach((c, i) => P(c, rbox(0.26, 0.055, 0.22, 0.022, x, h + 0.0175 + 0.028 + i * 0.057, D / 2)));
    stack(-w / 2 + 0.17, ["srCream", "srLinen", "srCream"]);
    if (w > 0.75) stack(-w / 2 + 0.45, ["srLinen", "srCream"]);
    // detergentes
    const bottle = (x: number, m: string, H: number) => {
      P(m, rbox(0.11, H, 0.075, 0.02, x, h + 0.0175 + H / 2, D / 2));
      P("srCeramic", cyl(0.02, 0.02, 0.035, x + 0.025, h + 0.0175 + H + 0.017, D / 2, 16));
      P("srCeramic", rbox(0.02, 0.05, 0.05, 0.008, x - 0.035, h + 0.0175 + H - 0.04, D / 2));
    };
    bottle(w / 2 - 0.1, "srSage", 0.24);
    bottle(w / 2 - 0.23, "srTerracotta", 0.2);
  };
  /** Canasto de ropa tejido. */
  const basket = (x: number, y: number) => {
    K.CY("srOak", x, y, 0.15, 0.17, 0.0, 0.44, 28);
    K.CY("srLinen", x, y, 0.15, 0.15, 0.44, 0.47, 28);
  };
  return { vanity, toilet, mirror, washer, lavadero, shelf, basket, wallSide };
}

/** Textura del vidrio de espejo: reflejo arquitectónico suave (resplandor cálido del techo + brillo diagonal). */
export function mirrorGlassTex(canvasTex: (draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) => THREE.Texture) {
  return canvasTex((g, w, h) => {
    const base = g.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, "#f4efe6");
    base.addColorStop(0.18, "#d9d8d3");
    base.addColorStop(0.55, "#b9bfc3");
    base.addColorStop(1, "#9ea6ac");
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    // reflejo de muro y puerta del baño (planos tenues)
    g.fillStyle = "rgba(222,214,200,0.35)";
    g.fillRect(w * 0.06, h * 0.32, w * 0.34, h * 0.68);
    g.fillStyle = "rgba(120,96,74,0.18)";
    g.fillRect(w * 0.6, h * 0.4, w * 0.28, h * 0.6);
    // brillo diagonal
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-0.5);
    const sh = g.createLinearGradient(-w * 0.25, 0, w * 0.25, 0);
    sh.addColorStop(0, "rgba(255,255,255,0)");
    sh.addColorStop(0.45, "rgba(255,255,255,0.55)");
    sh.addColorStop(0.55, "rgba(255,255,255,0.55)");
    sh.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = sh;
    g.fillRect(-w * 0.25, -h, w * 0.5, h * 2);
    g.fillStyle = "rgba(255,255,255,0.28)";
    g.fillRect(w * 0.18, -h, w * 0.05, h * 2);
    g.restore();
    // resplandor cálido del LED en el borde
    const e = g.createLinearGradient(0, 0, 0, h * 0.08);
    e.addColorStop(0, "rgba(255,210,150,0.6)");
    e.addColorStop(1, "rgba(255,210,150,0)");
    g.fillStyle = e;
    g.fillRect(0, 0, w, h * 0.08);
  }, 256, 512);
}

/** Sanitarios y lavamanos del DWG dentro de las cajas (205–210): interiores.ts ya no los dibuja (cajas planas). */
export function dwgBathFixtures(BK: ReturnType<typeof bathKit>, boxes: R4[], id: TowerId = "P2") {
  const inB = (x: number, y: number) => boxes.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
  for (const f of furnitureOf(id)) {
    if (f.kind !== "wc" && f.kind !== "basin") continue;
    const cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2;
    if (!inB(cx, cy)) continue;
    // 505: el showroom ya viste el baño principal (puerta desde la hab 2). El DWG trae los mismos aparatos.
    if (id === "P5" && cx > 0.15 && cx < 1.7 && cy > 30.8 && cy < 33.4) continue;
    if (f.kind === "wc") BK.toilet(f, wallSide(f, "short", id));
    else BK.vanity(f, wallSide(f, "any", id));
  }
}

/** Zona de ropas: lavadora (o torre lavadora-secadora), lavadero y repisa de roble; canasto opcional. */
export function laundryRoom(BK: ReturnType<typeof bathKit>, o: { washer: R4; wSide: Side; stack?: boolean; sink: R4; sSide: Side; shelf: R4; shSide: Side; basket?: [number, number] }) {
  BK.washer(o.washer, o.wSide, o.stack ?? true);
  BK.lavadero(o.sink, o.sSide);
  BK.shelf(o.shelf, o.shSide);
  if (o.basket) BK.basket(o.basket[0], o.basket[1]);
}

/** Zonas de ropas de 205–210 (planta; los lados son el muro de espalda). Bloqueos en balcony203_207.ts / DWG. */
export const LAUNDRY_P2: Array<{ apt: string; washer: R4; wSide: Side; sink: R4; sSide: Side; shelf: R4; shSide: Side; basket?: [number, number] }> = [
  { apt: "205", washer: { x0: 1.6, y0: 42.33, x1: 2.198, y1: 42.93 }, wSide: "x1", sink: { x0: 1.065, y0: 41.5, x1: 1.47, y1: 42.05 }, sSide: "x0", shelf: { x0: 1.065, y0: 41.48, x1: 1.345, y1: 42.3 }, shSide: "x0", basket: [1.36, 43.08] },
  { apt: "206", washer: { x0: 3.53, y0: 24.84, x1: 4.126, y1: 25.44 }, wSide: "x1", sink: { x0: 3.7, y0: 25.5, x1: 4.126, y1: 26.05 }, sSide: "x1", shelf: { x0: 3.846, y0: 25.46, x1: 4.126, y1: 26.1 }, shSide: "x1" },
  { apt: "207", washer: { x0: 3.33, y0: 18.5, x1: 3.928, y1: 19.1 }, wSide: "x1", sink: { x0: 3.5, y0: 19.19, x1: 3.928, y1: 19.74 }, sSide: "x1", shelf: { x0: 3.648, y0: 19.15, x1: 3.928, y1: 19.8 }, shSide: "x1" },
  { apt: "208", washer: { x0: 10.99, y0: 14.86, x1: 11.6, y1: 15.46 }, wSide: "x1", sink: { x0: 11.18, y0: 14.4, x1: 11.6, y1: 14.84 }, sSide: "x1", shelf: { x0: 11.32, y0: 14.37, x1: 11.6, y1: 14.85 }, shSide: "x1", basket: [10.55, 15.75] },
  { apt: "209", washer: { x0: 16.65, y0: 14.86, x1: 17.256, y1: 15.46 }, wSide: "x1", sink: { x0: 16.83, y0: 14.4, x1: 17.256, y1: 14.84 }, sSide: "x1", shelf: { x0: 16.976, y0: 14.37, x1: 17.256, y1: 14.85 }, shSide: "x1", basket: [16.2, 15.75] },
  { apt: "210", washer: { x0: 23.43, y0: 9.95, x1: 24.03, y1: 10.55 }, wSide: "x0", sink: { x0: 23.43, y0: 10.65, x1: 23.86, y1: 11.2 }, sSide: "x0", shelf: { x0: 23.43, y0: 10.6, x1: 23.71, y1: 11.3 }, shSide: "x0" },
];
