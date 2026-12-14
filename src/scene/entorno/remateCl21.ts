/**
 * (t86) Remate de la fila de la Cl. 21 frente al parque, después de E6 (balcones azules, el
 * edificio marcado con X por el cliente) hasta la esquina del fondo, según Street View (ago. 2025):
 *   R1 MOLINOS & PAN: 4 pisos; panadería abajo con letrero rojo de letras amarillas y blancas,
 *      balcón corrido con baranda de madera café en el piso 2, piso 3 crema con balconcito y
 *      ventanas, piso 4 blanco con terraza ancha de baranda blanca.
 *   R2 HOTEL LAS ACACIAS: 3 pisos; abajo frente abierto oscuro bajo la franja negra «DISCOTECA BAR
 *      LAS ACACIAS», arriba fachada blanca con ventanas y la franja negra «HOTEL LAS ACACIAS»,
 *      techo plano. Es el ÚLTIMO de la fila: su costado termina en la esquina, con andén y bordillo,
 *      y la calzada sigue abierta (nada construido en ella; la casa colonial de balcones verdes que
 *      está al otro lado de esa calle no se modela).
 * Delante sigue la terraza: sombrillas cuadradas crema/blancas y verdes, mesas y sillas de madera
 * oscura, materas de mosaico (azul/amarillo/verde) con plantas de flor roja; una camioneta plateada
 * parqueada en la Cl. 21. Mismo marco local que fondoCl21.ts (placer con a = π/2).
 */
import type { Put } from "../core/geometry.ts";
import { arbusto } from "./frenteKit.ts";
import { B, FH, type Hole, T, core, losa, lv, plane, rail, sombrilla, wallHoles, win } from "./fondoCl21.ts";
import { camioneta } from "./parqueProps.ts";
import { ESQ_CL21, FONDO, PEATONAL, box, parkZ, placer, rng, stZ } from "./parqueKit.ts";

/** Edificios del remate, de norte a sur (a continuación de E6). */
export const REMATE_SPEC = [
  { id: "R1", name: "MOLINOS & PAN", len: 6.0, floors: 4 },
  { id: "R2", name: "HOTEL LAS ACACIAS", len: FONDO.y1 - 6.0 - ESQ_CL21.yFin, floors: 3 },
] as const;
export const REMATE_Y0 = FONDO.y1;
export const REMATE_Y1 = REMATE_Y0 - REMATE_SPEC.reduce((s, e) => s + e.len, 0);

// ---------------------------------------------------------------- R1 MOLINOS & PAN
function molinos(p: Put, len: number, b: number) {
  const D = 11;
  const L1 = lv(b, 1);
  const L2 = lv(b, 2);
  const L3 = lv(b, 3);
  const TOP = L3 + FH;
  core(p, "fEstuco", -len, 0, b - 1.5, L3, -T, D);
  core(p, "fEstuco", -len, 0, L3, TOP, -2.05, D);
  // planta baja: vitrina de la panadería con puerta, letrero rojo encima
  const sh: Hole = [-5.6, -0.4, b, b + 2.65];
  wallHoles(p, "rEstucoBlanco", -len, 0, b, L1, [sh]);
  win(p, sh[0], sh[1], sh[2], sh[3], { door: true, frame: "fAluminio", mull: 3, transom: b + 2.15, fw: 0.07 });
  B(p, "fInterior", sh[0] + 0.1, b + 0.05, -T + 0.06, sh[1] - 0.1, b + 0.9, -T + 0.065); // vitrina de panes (fondo)
  B(p, "rRojoTablero", -len + 0.08, b + 2.72, 0.0, -0.08, b + 3.42, 0.14);
  plane(p, "sMolinos", -len + 0.14, -0.14, b + 2.76, b + 3.38, 0.145);
  // piso 2: balcón corrido con baranda de madera café
  const p2: Hole[] = [[-5.1, -3.5, L1, L1 + 2.35], [-2.5, -0.9, L1, L1 + 2.35]];
  wallHoles(p, "rEstucoBlanco", -len, 0, L1, L2, p2);
  for (const o of p2) win(p, o[0], o[1], o[2], o[3], { door: true, frame: "rMaderaCafe", mull: 1, transom: L1 + 1.95 });
  losa(p, -len + 0.01, -0.01, L1, 0.95, 0.22);
  rail(p, -len + 0.1, -0.1, L1 + 0.02, 0.88, "u", "rMaderaCafe", { sp: 0.13, w: 0.045, railW: 0.09 });
  rail(p, 0.05, 0.84, L1 + 0.02, -len + 0.1, "v", "rMaderaCafe", { sp: 0.13, w: 0.045, railW: 0.09 });
  rail(p, 0.05, 0.84, L1 + 0.02, -0.1, "v", "rMaderaCafe", { sp: 0.13, w: 0.045, railW: 0.09 });
  // piso 3: crema, balconcito y ventanas
  const dr: Hole = [-2.45, -1.05, L2, L2 + 2.3];
  const wn: Hole = [-5.0, -3.6, L2 + 0.9, L2 + 2.2];
  wallHoles(p, "rEstucoCrema", -len, 0, L2, L3, [dr, wn]);
  win(p, dr[0], dr[1], dr[2], dr[3], { door: true, frame: "fAluminio", mull: 1, fw: 0.06 });
  win(p, wn[0], wn[1], wn[2], wn[3], { frame: "fAluminio", mull: 1, fw: 0.06 });
  losa(p, -2.95, -0.55, L2, 0.6, 0.18);
  rail(p, -2.88, -0.62, L2 + 0.02, 0.54, "u", "fNegro", { sp: 0.11, w: 0.022, railW: 0.05 });
  for (const u of [-2.88, -0.62]) rail(p, 0.04, 0.5, L2 + 0.02, u, "v", "fNegro", { sp: 0.11, w: 0.022, railW: 0.05 });
  // piso 4: blanco, terraza ancha con baranda blanca y volumen retirado
  losa(p, -len + 0.01, -0.01, L3, 0.12, 0.24, "fBlancoLosa", -2.05);
  B(p, "fTerracota", -len + 0.02, L3 + 0.02, -2.05, -0.02, L3 + 0.05, 0.1);
  rail(p, -len + 0.08, -0.08, L3 + 0.05, 0.03, "u", "fBlancoLosa", { sp: 0.15, w: 0.06, railW: 0.1 });
  const td: Hole = [-4.7, -1.3, L3 + 0.06, L3 + 2.4];
  wallHoles(p, "rEstucoBlanco", -len, 0, L3, TOP, [td], -2.05, -1.8);
  win(p, td[0], td[1], td[2], td[3], { vf: -1.8, door: true, frame: "fAluminio", mull: 2, fw: 0.06 });
  B(p, "fBlancoLosa", -len - 0.02, TOP, -2.25, 0.02, TOP + 0.22, -1.6);
  B(p, "fBlancoLosa", -len, TOP, -D, 0, TOP + 0.1, -2.25);
  // cornisas de entrepiso
  for (const h of [L1, L2]) B(p, "fBlancoLosa", -len + 0.01, h - 0.3, 0.0, -0.01, h - 0.22, 0.06);
}

// ---------------------------------------------------------------- R2 HOTEL LAS ACACIAS
function acacias(p: Put, len: number, b: number) {
  const D = 11;
  const L1 = lv(b, 1);
  const L2 = lv(b, 2);
  const L3 = lv(b, 3);
  const TOP = L3 + 0.95;
  // frente abierto: el núcleo de la planta baja retrocede 2.6 m (local oscuro, sin vitrina)
  core(p, "fEstuco", -len, 0, b - 1.5, L1, -2.6, D);
  core(p, "fEstuco", -len, 0, L1, TOP, -T, D);
  const op: Hole = [-len + 0.35, -0.35, b, b + 2.9];
  wallHoles(p, "rEstucoBlanco", -len, 0, b - 1.5, L1, [[op[0], op[1], b - 1.5, op[3]]], -2.6, 0);
  B(p, "fInterior", op[0], b, -2.6, op[1], op[3], -2.56);
  B(p, "pkGris", op[0], b - 0.05, -2.56, op[1], b + 0.01, 0.0);
  B(p, "fInterior", op[0], op[3] - 0.02, -2.56, op[1], op[3], 0.0); // cielo raso oscuro del local
  B(p, "fPersianaGris", op[0], op[3] - 0.32, -0.12, op[1], op[3] - 0.02, -0.06); // persiana enrollada arriba
  // franja negra DISCOTECA BAR LAS ACACIAS
  B(p, "fNegro", -len + 0.04, b + 2.95, 0.0, -0.04, b + 3.42, 0.12);
  plane(p, "sDiscoteca", -len + 0.12, -0.12, b + 2.99, b + 3.38, 0.125);
  // pisos 2 y 3: fachada blanca con ventanas
  for (const h of [L1, L2]) {
    const ws: Hole[] = [-5.0, -3.1, -1.2].map((c) => [c - 0.6, c + 0.6, h + 0.9, h + 2.3] as Hole).filter((w) => w[0] > -len + 0.3);
    wallHoles(p, "rEstucoBlanco", -len, 0, h, h === L1 ? L2 : L3, ws);
    for (const o of ws) win(p, o[0], o[1], o[2], o[3], { frame: "fAluminio", mull: 1, fw: 0.06 });
    B(p, "fBlancoLosa", -len + 0.01, h - 0.12, 0.0, -0.01, h + 0.04, 0.08);
  }
  // franja negra HOTEL LAS ACACIAS y techo plano
  B(p, "fNegro", -len, L3, -T, 0, TOP - 0.05, 0.1);
  plane(p, "sHotel", -len + 0.2, -0.2, L3 + 0.1, TOP - 0.15, 0.105);
  B(p, "fBlancoLosa", -len - 0.02, TOP - 0.05, -T - 0.02, 0.02, TOP + 0.03, 0.14);
  B(p, "pkConcreto", -len, TOP, -D, 0, TOP + 0.05, -T - 0.02);
  // costado sobre la esquina: muro liso con dos ventanas por piso
  for (const h of [L1, L2]) for (const v of [-3.0, -7.0]) {
    B(p, "fAluminio", -len - 0.06, h + 0.9, v - 0.6, -len + 0.0, h + 2.2, v + 0.6);
    B(p, "fVidrio", -len - 0.08, h + 0.98, v - 0.52, -len - 0.06, h + 2.12, v + 0.52);
  }
}

/** Matera cuadrada enchapada en mosaico de baldosín (azul, amarillo y verde) con plantas de flor roja. */
function materaMosaico(put: Put, x: number, y: number, h: number, i: number) {
  const s = 0.62;
  put("rMosaico" + (i % 2), box(x - s, h, y - s, x + s, h + 0.85, y + s));
  put("fConcretoMatera", box(x - s - 0.03, h + 0.85, y - s - 0.03, x + s + 0.03, h + 0.91, y + s + 0.03));
  put("pkTierraMatera", box(x - s + 0.05, h + 0.9, y - s + 0.05, x + s - 0.05, h + 0.92, y + s - 0.05));
  const R = rng(8600 + i * 7);
  ([[-0.28, -0.25], [0.27, -0.2], [0.0, 0.28]] as Array<[number, number]>).forEach(([ox, oy], k) =>
    arbusto(put, x + ox, y + oy, h + 0.9, 0.55 + R() * 0.3, 0.27 + R() * 0.08, 8700 + i * 31 + k, true),
  );
}

export function buildRemateCl21(put: Put) {
  const b = parkZ(PEATONAL.rowX) + 0.05;
  const builders = [molinos, acacias];
  let y = REMATE_Y0;
  REMATE_SPEC.forEach((e, i) => {
    builders[i](placer(put, PEATONAL.rowX, y, 0, Math.PI / 2), e.len, b);
    y -= e.len;
  });
  // la terraza sigue delante del remate (sin pasar la esquina)
  const hz = parkZ(PEATONAL.rowX) + 0.005;
  let k = 0;
  for (let yy = REMATE_Y0 - 1.6; yy > REMATE_Y1 + 1.7; yy -= 3.75) sombrilla(put, PEATONAL.rowX - 4.3, yy, hz, k++ % 2 === 1, 4600 + k, true);
  let m = 0;
  for (let yy = REMATE_Y0 - 3.4; yy > REMATE_Y1 + 1.0; yy -= 5.2) materaMosaico(put, PEATONAL.rowX - 7.6, yy, hz - 0.005, m++);
  // camioneta plateada parqueada en la Cl. 21
  const xc = PEATONAL.x1 - 1.3;
  camioneta(put, xc, REMATE_Y0 - 4.5, stZ(xc) + 0.005, Math.PI / 2, true, "rPlata");
}
