/**
 * (t86) Casas a los dos lados de la iglesia, pegadas muro con muro a ella (Street View, ago. 2025):
 *  - 3a IZQUIERDA (entre la iglesia y la esquina de la Cl. 21): casa colonial blanca de 2 pisos,
 *    teja de barro y alero profundo con canecillos de madera; arriba 5 vanos de madera rojo-oscura
 *    (4 puertas-ventana con balcón de balaustres torneados y un balcón largo en el extremo junto a
 *    la iglesia); zócalo alto de laja gris oscura (≈ 1.2 m); puertas y locales abajo; motos
 *    parqueadas en el bordillo y un cafecito con sombrillas blancas y tablero rojo junto a la iglesia.
 *  - 3b DERECHA: casa colonial blanca de 2 pisos con teja, 5 postigos altos de madera naranja-rojiza
 *    arriba, zócalo pintado de naranja (≈ 1 m) y puertas con marco naranja, letrerito verde; y a
 *    continuación el edificio amarillo de 3 pisos «San Miguel» con molduras verdes y un balcón.
 * Marco local de cada casa: placer(put, 0, fy, 0, 0) → u = x de planta, v = salida de la fachada
 * hacia el parque (v = y − fy), h = cota. Las culatas (flancos) rellenan el hueco hasta los muros
 * de la nave: ni prado ni cielo entre la casa y la iglesia.
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { cafeCuadrada } from "./casetas.ts";
import { B, type Hole, T, carro, plane, wallHoles, win } from "./fondoCl21.ts";
import { camioneta, filaMotos } from "./parqueProps.ts";
import { alongX, box, parkZ, placer, stZ } from "./parqueKit.ts";

export type CasaLado = {
  x0: number;
  x1: number;
  fy: number;
  depth: number;
  /** culata contra la nave: de flankX a la casa, desde flankY (plano de la fachada de la iglesia) hacia atrás. */
  flankX?: number;
  flankY?: number;
};

const bAt = (x: number) => parkZ(x) + 0.05;

/** Techo de teja a dos aguas a lo largo de x; clip: arranca en esa y (faldón trasero) en vez del alero delantero. */
function techo(put: Put, x0: number, x1: number, yF: number, yB: number, eave: number, rise: number, e: number, fill: [number, number, string], clip?: number) {
  const ym = (yF + yB) / 2;
  const half = (yF - yB) / 2 + e;
  const under = (y: number) => eave - 0.1 + (rise + 0.1) * (1 - Math.abs(y - ym) / half);
  const ys: number[] = [];
  const y0 = clip === undefined ? yF + e : clip;
  ys.push(y0);
  if (y0 > ym) ys.push(ym);
  ys.push(yB - e);
  const s = new THREE.Shape();
  s.moveTo(-ys[0], under(ys[0]));
  for (const y of ys.slice(1)) s.lineTo(-y, under(y));
  for (const y of [...ys].reverse()) s.lineTo(-y, under(y) + 0.22);
  put("pkTeja", alongX(s, x0, x1));
  // relleno bajo la cubierta (culatas / tímpanos) entre los muros
  const yA = clip === undefined ? yF : clip;
  const g = new THREE.Shape();
  g.moveTo(-yA, eave - 1.0);
  g.lineTo(-yA, under(yA) - 0.01);
  if (yA > ym) g.lineTo(-ym, under(ym) - 0.01);
  g.lineTo(-yB, under(yB) - 0.01);
  g.lineTo(-yB, eave - 1.0);
  put(fill[2], alongX(g, fill[0] + 0.005, fill[1] - 0.005));
  return under;
}

/** Balaustre torneado de madera (perfil de torno). */
const BAL = (() => {
  const pts = [[0.04, 0], [0.04, 0.05], [0.024, 0.09], [0.03, 0.2], [0.046, 0.36], [0.032, 0.5], [0.022, 0.58], [0.03, 0.66], [0.03, 0.74]].map(
    ([r, y]) => new THREE.Vector2(r, y),
  );
  return new THREE.LatheGeometry(pts, 6);
})();
function balaustrada(p: Put, m: string, a0: number, a1: number, h: number, c: number, axis: "u" | "v", sp = 0.13) {
  const n = Math.max(1, Math.round((a1 - a0) / sp));
  for (let i = 1; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const g = BAL.clone();
    g.translate(axis === "u" ? a : c, h + 0.08, axis === "u" ? c : a);
    p(m, g);
  }
  const lo = Math.min(a0, a1);
  const hi = Math.max(a0, a1);
  if (axis === "u") {
    B(p, m, lo, h + 0.02, c - 0.04, hi, h + 0.08, c + 0.04);
    B(p, m, lo, h + 0.82, c - 0.055, hi, h + 0.9, c + 0.055);
  } else {
    B(p, m, c - 0.04, h + 0.02, lo, c + 0.04, h + 0.08, hi);
    B(p, m, c - 0.055, h + 0.82, lo, c + 0.055, h + 0.9, hi);
  }
}

/** Balcón volado de madera con balaustres torneados delante de un vano (u0..u1), piso en h. */
function balconMadera(p: Put, m: string, u0: number, u1: number, h: number, proj: number) {
  B(p, m, u0, h - 0.12, 0.0, u1, h + 0.05, proj);
  B(p, m, u0 + 0.03, h - 0.18, proj - 0.06, u1 - 0.03, h - 0.12, proj); // tapa del canto
  for (const u of [u0 + 0.12, u1 - 0.12]) {
    // ménsulas talladas
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(proj - 0.08, 0);
    s.quadraticCurveTo(0.12, -0.08, 0.02, -0.5);
    s.lineTo(0, -0.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
    g.rotateY(-Math.PI / 2);
    g.translate(u + 0.04, h - 0.12, 0);
    // after rotateY(−π/2): shape x → +z (v) and extrusion z → +x
    p(m, g);
  }
  for (const u of [u0 + 0.05, u1 - 0.05]) B(p, m, u - 0.05, h + 0.05, proj - 0.1, u + 0.05, h + 0.98, proj);
  balaustrada(p, m, u0 + 0.1, u1 - 0.1, h + 0.05, proj - 0.05, "u");
  balaustrada(p, m, 0.02, proj - 0.1, h + 0.05, u0 + 0.05, "v");
  balaustrada(p, m, 0.02, proj - 0.1, h + 0.05, u1 - 0.05, "v");
}

/** Alero profundo con canecillos de madera y tabla de cielo raso. */
function alero(p: Put, u0: number, u1: number, eave: number, e: number) {
  // 1 cm adentro de los extremos de la cubierta: sin caras coplanares con las tapas del tejado
  u0 += 0.01;
  u1 -= 0.01;
  B(p, "rMaderaCafe", u0, eave - 0.04, 0.0, u1, eave + 0.0, e - 0.06);
  for (let u = u0 + 0.25; u < u1 - 0.1; u += 0.55) B(p, "rMaderaRoja", u - 0.05, eave - 0.24, -0.05, u + 0.05, eave - 0.04, e + 0.05);
  B(p, "rMaderaRoja", u0, eave - 0.1, e - 0.05, u1, eave + 0.12, e + 0.012); // tabla de remate, 12 mm delante de la teja
}

/** Vanos con la puerta hasta el andén (en pendiente): bottom local. */
type Vano = { c: number; w: number; tipo: "puerta" | "local" };

// ---------------------------------------------------------------- 3a izquierda
export function casaIzquierda(put: Put, o: CasaLado) {
  const p = placer(put, 0, o.fy, 0, 0);
  const { x0, x1, depth } = o;
  const b = Math.max(bAt(x0), bAt(x1));
  const L1 = b + 3.4;
  const eave = b + 6.9;
  const e = 1.1;
  // núcleo y culata contra la nave
  B(p, "rEstucoBlanco", x0, b - 1.5, -depth, x1, eave, -T);
  // vanos: abajo puertas y locales; arriba balcón largo junto a la iglesia y 4 puertas-ventana
  const abajo0: Vano[] = [
    { c: 29.8, w: 3.2, tipo: "local" },
    { c: 32.6, w: 1.2, tipo: "puerta" },
    { c: 37.2, w: 1.2, tipo: "puerta" },
    { c: 42.0, w: 2.6, tipo: "local" },
    { c: 46.8, w: 1.2, tipo: "puerta" },
    { c: 51.6, w: 2.6, tipo: "local" },
  ];
  const abajo: Vano[] = abajo0.map((v) => ({ ...v, c: x0 + (v.c - 26.42) * ((x1 - x0) / (56.5 - 26.42)) }));
  const arriba = [28.6, 32.2, 37.2, 42.0, 46.8, 51.6].map((c) => x0 + (c - 26.42) * ((x1 - x0) / (56.5 - 26.42)));
  const gfHoles: Hole[] = abajo.map((v) => [v.c - v.w / 2, v.c + v.w / 2, bAt(v.c), b + (v.tipo === "local" ? 2.75 : 2.6)]);
  wallHoles(p, "rEstucoBlanco", x0, x1, b - 1.5, L1, gfHoles.map((h) => [h[0], h[1], h[2] - 0.6, h[3]] as Hole));
  // zócalo alto de laja gris oscura (≈ 1.2 m) entre vanos y en la esquina de la calle
  const zs = [x0, ...gfHoles.flatMap((h) => [h[0] - 0.12, h[1] + 0.12]), x1];
  for (let i = 0; i < zs.length; i += 2) if (zs[i + 1] - zs[i] > 0.05) B(p, "rLajaGris", zs[i], b - 0.6, 0.0, zs[i + 1], b + 1.2, 0.05);
  B(p, "rLajaGris", x1, b - 0.6, -depth + 0.3, x1 + 0.05, b + 1.2, 0.05);
  for (const [v, h] of abajo.map((v, i) => [v, gfHoles[i]] as const)) {
    // marco de madera rojo-oscura con dintel
    const m = "rMaderaRoja";
    B(p, m, h[0] - 0.12, h[2], 0.0, h[0], h[3] + 0.12, 0.07);
    B(p, m, h[1], h[2], 0.0, h[1] + 0.12, h[3] + 0.12, 0.07);
    B(p, m, h[0], h[3], 0.0, h[1], h[3] + 0.12, 0.07);
    if (v.tipo === "puerta") {
      // puerta de dos hojas con tableros
      B(p, m, h[0], h[2], -T, h[1], h[3], -T + 0.06);
      const mid = (h[0] + h[1]) / 2;
      B(p, m, mid - 0.02, h[2], -T + 0.06, mid + 0.02, h[3], -T + 0.09);
      for (const [a, c] of [[h[0] + 0.1, mid - 0.08], [mid + 0.08, h[1] - 0.1]])
        for (const [z0, z1] of [[h[2] + 0.2, h[2] + 1.1], [h[2] + 1.3, h[3] - 0.2]]) B(p, "rMaderaCafe", a, z0, -T + 0.06, c, z1, -T + 0.085);
    } else {
      // local abierto: fondo oscuro, persiana enrollada arriba y mostrador
      B(p, "fInterior", h[0], h[2], -T, h[1], h[3], -T + 0.03);
      B(p, "fPersianaGris", h[0], h[3] - 0.35, -T + 0.02, h[1], h[3], -T + 0.08);
      B(p, "pkGris", h[0], h[2] - 0.05, -T + 0.03, h[1], h[2] + 0.01, 0.0);
    }
  }
  // piso alto: vanos de madera, postigos abiertos contra el muro y balcones de balaustres torneados
  const up: Hole[] = [];
  arriba.forEach((c) => up.push([c - 0.6, c + 0.6, L1 + 0.05, L1 + 2.45]));
  wallHoles(p, "rEstucoBlanco", x0, x1, L1, eave, up);
  for (const h of up) {
    win(p, h[0], h[1], h[2], h[3], { door: true, frame: "rMaderaRoja", mull: 1, transom: h[2] + 1.95, fw: 0.08 });
    B(p, "rMaderaRoja", h[0] - 0.62, h[2], 0.0, h[0] - 0.02, h[3], 0.05);
    B(p, "rMaderaRoja", h[1] + 0.02, h[2], 0.0, h[1] + 0.62, h[3], 0.05);
    for (const [a, c] of [[h[0] - 0.56, h[0] - 0.08], [h[1] + 0.08, h[1] + 0.56]])
      for (let z = h[2] + 0.15; z < h[3] - 0.2; z += 0.55) B(p, "rMaderaCafe", a, z, 0.05, c, z + 0.4, 0.07);
    B(p, "rMaderaRoja", h[0] - 0.1, h[3], 0.0, h[1] + 0.1, h[3] + 0.14, 0.08);
  }
  // balcón largo junto a la iglesia (dos primeros vanos) y 4 balcones de puerta-ventana
  balconMadera(p, "rMaderaRoja", up[0][0] - 0.35, up[1][1] + 0.35, L1 + 0.05, 0.8);
  for (const h of up.slice(2)) balconMadera(p, "rMaderaRoja", h[0] - 0.35, h[1] + 0.35, L1 + 0.05, 0.62);
  // entrepiso: cornisa fina
  B(p, "rEstucoBlanco", x0, L1 - 0.14, 0.0, x1 + 0.05, L1 - 0.02, 0.08);
  // alero y techo de teja (sin vuelo del lado de la iglesia: la culata sigue hasta la nave)
  alero(p, x0, x1 + 0.35, eave, e);
  techo(put, x0, x1 + 0.35, o.fy, o.fy - depth, eave, 2.3, e, [x0, x1, "rEstucoBlanco"]);
  if (o.flankX !== undefined && o.flankY !== undefined) {
    // culata contra la nave: muro, cubierta del faldón trasero y alero
    const fy = o.flankY;
    const s = new THREE.Shape();
    s.moveTo(-fy, b - 1.5);
    s.lineTo(-fy, eave - 0.5);
    s.lineTo(-(o.fy - depth), eave - 0.5);
    s.lineTo(-(o.fy - depth), b - 1.5);
    put("rEstucoBlanco", alongX(s, o.flankX, x0));
    techo(put, o.flankX, x0, o.fy, o.fy - depth, eave, 2.3, e, [o.flankX, x0, "rEstucoBlanco"], fy);
  }
  // cafecito junto a la iglesia: sombrillas blancas de mercado y tablero rojo de pie
  const yS = o.fy + 1.45;
  for (const x of [x0 + 2.2, x0 + 5.0]) cafeCuadrada(put, x, yS, bAt(x), 0, false, { tela: "rSombBlanca", madera: "pkMadera" });
  tablero(put, x0 + 6.6, o.fy + 2.3, bAt(x0 + 6.6));
  // fila de ~10 motos parqueadas contra el bordillo, frente a la casa
  const pts: Array<[number, number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const x = x0 + 9.0 + i * 0.92;
    pts.push([x, o.fy + 3.9, stZ(x)]);
  }
  filaMotos(put, pts, Math.PI / 2, 8601);
}

/** Tablero de pie (caballete) rojo, sin texto legible en las fotos. */
function tablero(put: Put, x: number, y: number, h: number) {
  const p = placer(put, x, y, h, 0.3);
  for (const sg of [-1, 1]) {
    const g = new THREE.BoxGeometry(0.62, 1.05, 0.035);
    g.rotateX(sg * 0.17);
    g.translate(0, 0.52, sg * 0.1);
    p("rRojoTablero", g);
    const f = new THREE.BoxGeometry(0.5, 0.82, 0.01);
    f.rotateX(sg * 0.17);
    f.translate(0, 0.56, sg * 0.122);
    p("fBlancoLosa", f);
  }
}

// ---------------------------------------------------------------- 3b derecha
export function casaDerecha(put: Put, o: CasaLado) {
  const p = placer(put, 0, o.fy, 0, 0);
  const { x0, x1, depth } = o;
  const b = Math.max(bAt(x0), bAt(x1));
  const L1 = b + 3.3;
  const eave = b + 6.8;
  const e = 1.0;
  B(p, "rEstucoBlanco", x0, b - 1.5, -depth, x1, eave, -T);
  const W = x1 - x0;
  const cs = [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => x0 + t * W);
  // planta baja: puertas con marco naranja y un local con letrerito verde
  const abajo: Vano[] = [
    { c: cs[0], w: 1.15, tipo: "puerta" },
    { c: (cs[1] + cs[2]) / 2, w: 2.5, tipo: "local" },
    { c: cs[3], w: 1.15, tipo: "puerta" },
    { c: cs[4], w: 1.15, tipo: "puerta" },
  ];
  const gfHoles: Hole[] = abajo.map((v) => [v.c - v.w / 2, v.c + v.w / 2, bAt(v.c), b + 2.6]);
  wallHoles(p, "rEstucoBlanco", x0, x1, b - 1.5, L1, gfHoles.map((h) => [h[0], h[1], h[2] - 0.6, h[3]] as Hole));
  // zócalo pintado de naranja (≈ 1 m)
  const zs = [x0, ...gfHoles.flatMap((h) => [h[0] - 0.14, h[1] + 0.14]), x1];
  for (let i = 0; i < zs.length; i += 2) if (zs[i + 1] - zs[i] > 0.05) B(p, "rNaranjaPintura", zs[i], b - 0.6, 0.0, zs[i + 1], b + 1.0, 0.03);
  abajo.forEach((v, i) => {
    const h = gfHoles[i];
    const m = "rNaranjaPintura";
    B(p, m, h[0] - 0.14, h[2], 0.0, h[0], h[3] + 0.14, 0.06);
    B(p, m, h[1], h[2], 0.0, h[1] + 0.14, h[3] + 0.14, 0.06);
    B(p, m, h[0], h[3], 0.0, h[1], h[3] + 0.14, 0.06);
    if (v.tipo === "puerta") {
      B(p, "rMaderaCafe", h[0], h[2], -T, h[1], h[3], -T + 0.06);
      const mid = (h[0] + h[1]) / 2;
      B(p, "rMaderaRoja", mid - 0.02, h[2], -T + 0.06, mid + 0.02, h[3], -T + 0.09);
    } else {
      B(p, "fInterior", h[0], h[2], -T, h[1], h[3], -T + 0.03);
      B(p, "pkGris", h[0], h[2] - 0.05, -T + 0.03, h[1], h[2] + 0.01, 0.0);
      // letrerito verde sobre el local
      B(p, "rVerdeLetrero", v.c - 0.8, h[3] + 0.22, 0.0, v.c + 0.8, h[3] + 0.62, 0.05);
      B(p, "fBlancoLosa", v.c - 0.7, h[3] + 0.3, 0.05, v.c + 0.7, h[3] + 0.54, 0.055);
      B(p, "rVerdeLetrero", v.c - 0.62, h[3] + 0.34, 0.055, v.c + 0.62, h[3] + 0.5, 0.06);
    }
  });
  // piso alto: 5 vanos altos con postigos de madera naranja-rojiza y balconcito
  const up: Hole[] = cs.map((c) => [c - 0.62, c + 0.62, L1 + 0.05, L1 + 2.55]);
  wallHoles(p, "rEstucoBlanco", x0, x1, L1, eave, up);
  for (const h of up) {
    const mid = (h[0] + h[1]) / 2;
    B(p, "fInterior", h[0], h[2], -T, h[1], h[3], -T + 0.02);
    // dos hojas de postigo cerradas, de tablas con tableros en relieve
    for (const [a, c] of [[h[0] + 0.02, mid - 0.01], [mid + 0.01, h[1] - 0.02]]) {
      B(p, "rMaderaNaranja", a, h[2] + 0.02, -T + 0.02, c, h[3] - 0.02, -T + 0.07);
      for (const [z0, z1] of [[h[2] + 0.15, h[2] + 1.0], [h[2] + 1.15, h[3] - 0.15]]) B(p, "rMaderaNaranja", a + 0.07, z0, -T + 0.07, c - 0.07, z1, -T + 0.095);
    }
    B(p, "rMaderaNaranja", h[0] - 0.1, h[2], 0.0, h[0], h[3] + 0.1, 0.05);
    B(p, "rMaderaNaranja", h[1], h[2], 0.0, h[1] + 0.1, h[3] + 0.1, 0.05);
    B(p, "rMaderaNaranja", h[0], h[3], 0.0, h[1], h[3] + 0.1, 0.05);
    B(p, "rMaderaNaranja", h[0] - 0.2, h[2] - 0.1, 0.0, h[1] + 0.2, h[2] + 0.04, 0.4);
    balaustrada(p, "rMaderaNaranja", h[0] - 0.15, h[1] + 0.15, h[2] + 0.04, 0.34, "u", 0.12);
  }
  B(p, "rEstucoBlanco", x0, L1 - 0.14, 0.0, x1, L1 - 0.02, 0.08);
  alero(p, x0, x1, eave, e);
  techo(put, x0, x1, o.fy, o.fy - depth, eave, 2.2, e, [x0, x1, "rEstucoBlanco"]);
  if (o.flankX !== undefined && o.flankY !== undefined) {
    const fy = o.flankY;
    const s = new THREE.Shape();
    s.moveTo(-fy, b - 1.5);
    s.lineTo(-fy, eave - 0.5);
    s.lineTo(-(o.fy - depth), eave - 0.5);
    s.lineTo(-(o.fy - depth), b - 1.5);
    put("rEstucoBlanco", alongX(s, x1, o.flankX));
    techo(put, x1, o.flankX, o.fy, o.fy - depth, eave, 2.2, e, [x1, o.flankX, "rEstucoBlanco"], fy);
  }
}

// ---------------------------------------------------------------- San Miguel (amarillo, 3 pisos)
export function sanMiguel(put: Put, o: CasaLado) {
  const p = placer(put, 0, o.fy, 0, 0);
  const { x0, x1, depth } = o;
  const b = Math.max(bAt(x0), bAt(x1));
  const L1 = b + 3.4;
  const L2 = L1 + 3.0;
  const eave = L2 + 3.2;
  const e = 0.9;
  B(p, "rEstucoAmarillo", x0, b - 1.5, -depth, x1, eave, -T);
  const W = x1 - x0;
  // planta baja con molduras verdes: tres locales
  const gf: Hole[] = [0.2, 0.5, 0.8].map((t) => [x0 + t * W - 1.25, x0 + t * W + 1.25, b, b + 2.7]);
  wallHoles(p, "rEstucoAmarillo", x0, x1, b - 1.5, L1, gf.map((h) => [h[0], h[1], h[2] - 0.6, h[3]] as Hole));
  B(p, "rVerdeMoldura", x0, b - 0.6, 0.002, x1, b + 0.6, 0.03);
  for (const h of gf) {
    for (const [a, c] of [[h[0] - 0.15, h[0]], [h[1], h[1] + 0.15]]) B(p, "rVerdeMoldura", a, b + 0.6, 0.0, c, h[3] + 0.15, 0.05);
    B(p, "rVerdeMoldura", h[0], h[3], 0.0, h[1], h[3] + 0.15, 0.05);
    B(p, "fInterior", h[0], h[2], -T, h[1], h[3], -T + 0.03);
    B(p, "pkGris", h[0], h[2] - 0.05, -T + 0.03, h[1], h[2] + 0.01, 0.0);
    B(p, "fPersianaGris", h[0], h[3] - 0.3, -T + 0.02, h[1], h[3], -T + 0.08);
  }
  B(p, "rVerdeMoldura", x0, L1 - 0.16, 0.0, x1, L1 - 0.02, 0.1);
  // pisos 2 y 3: ventanas; balcón en el piso 2 (centro)
  for (const [h0, h1] of [[L1, L2], [L2, eave]]) {
    const ws: Hole[] = [0.14, 0.38, 0.62, 0.86].map((t) => [x0 + t * W - 0.6, x0 + t * W + 0.6, h0 + (h0 === L1 ? 0.05 : 0.8), h0 + 2.3]);
    wallHoles(p, "rEstucoAmarillo", x0, x1, h0, h1, ws);
    for (const h of ws) win(p, h[0], h[1], h[2], h[3], { door: h0 === L1, frame: "rMaderaCafe", mull: 1, fw: 0.07 });
  }
  const bu0 = x0 + 0.38 * W - 1.0;
  const bu1 = x0 + 0.62 * W + 1.0;
  B(p, "fBlancoLosa", bu0, L1 - 0.1, 0.0, bu1, L1 + 0.06, 0.85);
  balaustrada(p, "rVerdeMoldura", bu0 + 0.06, bu1 - 0.06, L1 + 0.06, 0.8, "u", 0.12);
  balaustrada(p, "rVerdeMoldura", 0.04, 0.78, L1 + 0.06, bu0 + 0.06, "v", 0.12);
  balaustrada(p, "rVerdeMoldura", 0.04, 0.78, L1 + 0.06, bu1 - 0.06, "v", 0.12);
  B(p, "rEstucoAmarillo", x0, L2 - 0.14, 0.0, x1, L2 - 0.02, 0.08);
  // letras «San Miguel» en lo alto de la fachada
  plane(p, "sSanMiguel", x0 + W / 2 - 3.0, x0 + W / 2 + 3.0, eave - 0.85, eave - 0.1, 0.03);
  alero(p, x0, x1, eave, e);
  techo(put, x0 - 0.3, x1, o.fy, o.fy - depth, eave, 2.0, e, [x0, x1, "rEstucoAmarillo"]);
  // carros parqueados al frente: taxi amarillo, carrito blanco y camioneta blanca
}

/** Taxi amarillo, carro pequeño blanco y camioneta blanca parqueados frente a 3b / San Miguel. */
export function carrosIglesiaDerecha(put: Put, fy: number, xTaxi: number, xCarro: number, xCamioneta: number) {
  const y = fy + 4.1;
  carro(put, xTaxi, y, stZ(xTaxi), 0, "rTaxi");
  {
    // letrero TAXI en el techo
    const h = stZ(xTaxi);
    put("rTaxi", box(xTaxi - 0.25, h + 1.45, y - 0.12, xTaxi + 0.25, h + 1.62, y + 0.12));
  }
  carro(put, xCarro, y, stZ(xCarro), 0, "ppAutoBlanco");
  camioneta(put, xCamioneta, y, stZ(xCamioneta), Math.PI);
}
