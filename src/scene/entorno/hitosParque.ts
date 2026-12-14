/**
 * Referencias del fondo del Parque Principal de Cocorná (t66, foto aérea desde el techo de
 * Edificio Parque), siempre al otro lado del parque y nunca pegadas a Edificio Parque:
 *  - Iglesia de Cocorná AL FONDO, DE FRENTE a la fachada del edificio (centrada en x ≈ 17.7),
 *    detrás de los árboles y con la Cra. 20 pasando por delante: escalinata ancha de 9 peldaños
 *    que ocupa todo el frente, faroles negros, fachada blanca con molduras grises, tres accesos en
 *    arco, frontón, torre central con reloj, campanario en arcos, cúpula pequeña y cruz.
 *  - (t86, Street View ago. 2025) A los dos lados, pegadas muro con muro a la iglesia
 *    (iglesiaLados.ts): a la izquierda la casa colonial blanca larga de 2 pisos con zócalo de laja
 *    gris y balcones de madera rojo-oscura hasta la esquina de la Cl. 21; a la derecha la casa
 *    blanca de postigos naranja y el edificio amarillo «San Miguel» de 3 pisos.
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { carrosIglesiaDerecha, casaDerecha, casaIzquierda, sanMiguel } from "./iglesiaLados.ts";
import { farol } from "./mobiliario.ts";
import { FACADE_CX, L, alongX, alongY, archPath, archShape, beam, box, cyl, parkZ, placer } from "./parqueKit.ts";

/** Borde sur del andén de la Cra. 20 (calle del fondo, frente a la iglesia). */
export const BACK_Y = L.stY0 - L.walk - 0.5;
/** Iglesia en marco local (fachada en x = 0, nave hasta x1, ancho y0..y1). */
const CL = { fx: 0, x1: 30, y0: -7, y1: 7, stepN: 9, tread: 0.42, atrium: 2.4, tower: { y0: -3.2, y1: 3.2, front: -1.6 } };
/** Iglesia en planta: centro x, plano de fachada (y), pie de la escalinata, extremos. */
export const CHURCH = {
  cx: FACADE_CX,
  fy: BACK_Y - (CL.stepN * CL.tread + CL.atrium),
  foot: BACK_Y,
  x0: FACADE_CX + CL.y0 - 1.7,
  x1: FACADE_CX + CL.y1 + 1.7,
  back: BACK_Y - (CL.stepN * CL.tread + CL.atrium) - CL.x1,
};
/** Muros de la nave en planta (x) y plano de la fachada de la iglesia (cara delantera del cuerpo). */
export const NAVE = { x0: FACADE_CX + CL.y0, x1: FACADE_CX + CL.y1, front: CHURCH.fy + 0.35 };
/**
 * (t86) Casas pegadas a la iglesia (iglesiaLados.ts). La fachada de la casa va en la línea del andén
 * (BACK_Y) tocando la base de piedra de la escalinata (≤ 5 cm) y su culata sigue, detrás del plano de
 * la fachada de la iglesia, hasta los muros de la nave: de la acera al alero no queda prado ni cielo.
 * 3a izquierda (+x) hasta la esquina de la Cl. 21 (con la calzada abierta entre ella y LAS ACACIAS),
 * 3b derecha (−x) y, a continuación, San Miguel.
 */
export const CASA_IZQ = { x0: CHURCH.x1 + 0.02, x1: 56.5, fy: BACK_Y, depth: 12, flankX: NAVE.x1 + 0.02, flankY: CHURCH.fy + 0.3 };
export const CASA_DER = { x0: -7.0, x1: CHURCH.x0 - 0.02, fy: BACK_Y, depth: 12, flankX: NAVE.x0 - 0.02, flankY: CHURCH.fy + 0.3 };
export const SAN_MIGUEL = { x0: -21.5, x1: CASA_DER.x0, fy: BACK_Y, depth: 12 };

export function buildHitos(put: Put) {
  buildIglesia(put);
  casaIzquierda(put, CASA_IZQ);
  casaDerecha(put, CASA_DER);
  sanMiguel(put, SAN_MIGUEL);
  carrosIglesiaDerecha(put, BACK_Y, -1.5, -9.0, -16.0);
}

function buildIglesia(put0: Put) {
  // Marco local: fachada en x = 0 mirando a −x, nave hacia +x; rotado para que la fachada mire
  // al parque (+y) en plan y = CHURCH.fy, centrada en x = CHURCH.cx (frente a Edificio Parque).
  const put = placer(put0, CHURCH.cx, CHURCH.fy, 0, -Math.PI / 2);
  const { fx, x1, y0, y1, tower } = CL;
  const g = Math.max(parkZ(CHURCH.x0), parkZ(CHURCH.x1)); // sin hundirse en el andén en pendiente
  const stepN = CL.stepN;
  const riser = 0.2;
  const AT = g + stepN * riser; // atrio
  const tread = CL.tread;
  const xs0 = -(stepN * tread + CL.atrium); // pie de la escalinata (borde del andén de la Cra. 20)
  const xAtr = xs0 + stepN * tread;
  // andén al pie y escalinata en piedra
  put("pkGris", box(xs0 + 0.01, g - 1.2, y0 - 1.7, fx + 0.5, g, y1 + 1.7));
  // escalinata ancha que ocupa todo el frente
  for (let i = 0; i < stepN; i++) {
    put("pkGrisClaro", box(xs0 + i * tread, g - 1.2, y0 - 0.6, fx, g + (i + 1) * riser, y1 + 0.6));
  }
  put("pkGrisClaro", box(xAtr, g, y0 - 1.6, fx + 0.5, AT, y1 + 1.6));
  // pretiles laterales de la escalinata
  for (const [ya, yb] of [[y0 - 1.595, y0 - 0.6], [y1 + 0.6, y1 + 1.595]]) {
    const s = new THREE.Shape();
    s.moveTo(-ya, g);
    s.lineTo(-yb, g);
    s.lineTo(-yb, g + 0.5);
    s.lineTo(-ya, g + 0.5);
    put("pkGris", alongX(s, xs0, xAtr));
    put("pkGris", beam([xs0, g + 0.25, (ya + yb) / 2], [xAtr, AT + 0.25, (ya + yb) / 2], 0.6, yb - ya));
  }
  // pasamanos metálicos (4)
  for (const yy of [y0 - 0.45, (y0 + y1) / 2 - 2.2, (y0 + y1) / 2 + 2.2, y1 + 0.45]) {
    const a = [xs0 + 0.1, g + 1.0, yy];
    const b = [xAtr, AT + 0.95, yy];
    put("pkHierro", beam(a, b, 0.05));
    put("pkHierro", beam([xAtr, AT + 0.95, yy], [xAtr + 1.2, AT + 0.95, yy], 0.05));
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const px = a[0] + (b[0] - a[0]) * t;
      const ph = a[1] + (b[1] - a[1]) * t;
      put("pkHierro", box(px - 0.02, ph - 1.0, yy - 0.02, px + 0.02, ph, yy + 0.02));
    }
  }

  // faroles de hierro negro delante de la escalinata, sobre el arranque de los pretiles (t86: las
  // casas vecinas van pegadas a la iglesia, ya no queda andén a los lados)
  farol(put, xs0 + 0.3, y0 - 1.1, g + 0.55);
  farol(put, xs0 + 0.3, y1 + 1.1, g + 0.55);
  // Nave: muros blancos, zócalo de piedra, techo a dos aguas en teja.
  const WALL_H = 12;
  put("pkBlanco", box(fx, g - 1, y0, x1, AT + WALL_H, y1));
  put("pkGris", box(fx - 0.06, g - 1, y0 - 0.06, x1 + 0.06, AT + 1.3, y1 + 0.06));
  {
    const ym = (y0 + y1) / 2;
    const s = new THREE.Shape();
    const e = 0.9;
    s.moveTo(-(y0 - e), AT + WALL_H - 0.4);
    s.lineTo(-ym, AT + WALL_H + 5.2);
    s.lineTo(-(y1 + e), AT + WALL_H - 0.4);
    s.lineTo(-(y1 + e), AT + WALL_H - 0.15);
    s.lineTo(-ym, AT + WALL_H + 5.45);
    s.lineTo(-(y0 - e), AT + WALL_H - 0.15);
    put("pkTeja", alongX(s, fx + 0.6, x1 + 0.8));
    const gable = new THREE.Shape();
    gable.moveTo(-y0, AT + WALL_H);
    gable.lineTo(-ym, AT + WALL_H + 5.1);
    gable.lineTo(-y1, AT + WALL_H);
    put("pkBlanco", alongX(gable, fx + 0.6, x1));
  }
  // ventanas en arco de los costados de la nave
  for (let x = fx + 4; x < x1 - 2; x += 5) {
    for (const [yy, d] of [[y0, -1], [y1, 1]] as const) {
      const sh = archShape(x - 0.7, x + 0.7, AT + 4.2, AT + 7.0);
      const gw = alongY(sh, yy + (d > 0 ? 0 : -0.04), yy + (d > 0 ? 0.04 : 0));
      put("pkVidrioOscuro", gw);
      const fr = archShape(x - 0.95, x + 0.95, AT + 3.9, AT + 7.0);
      fr.holes.push(archPath(x - 0.7, x + 0.7, AT + 4.2, AT + 7.0));
      put("pkGrisClaro", alongY(fr, yy + (d > 0 ? 0 : -0.1), yy + (d > 0 ? 0.1 : 0)));
    }
  }

  // Fachada principal (cara oeste, x = fx): cuerpo blanco con pilastras y cornisas.
  const F = fx - 0.35;
  put("pkBlanco", box(F, AT, y0 - 0.4, fx, AT + 11.2, y1 + 0.4));
  put("pkGris", box(F - 0.08, AT, y0 - 0.48, fx, AT + 1.4, y1 + 0.48));
  // cornisas moldeadas
  put("pkBlanco", box(F - 0.35, AT + 5.6, y0 - 0.7, fx, AT + 5.95, y1 + 0.7));
  put("pkBlanco", box(F - 0.22, AT + 5.4, y0 - 0.55, fx, AT + 5.6, y1 + 0.55));
  put("pkBlanco", box(F - 0.45, AT + 11.2, y0 - 0.8, fx, AT + 11.6, y1 + 0.8));
  put("pkBlanco", box(F - 0.25, AT + 10.9, y0 - 0.6, fx, AT + 11.2, y1 + 0.6));
  // frontón (fuera de la torre)
  {
    const s = new THREE.Shape();
    s.moveTo(-(y0 - 0.4), AT + 11.6);
    s.lineTo(-(y1 + 0.4), AT + 11.6);
    s.lineTo(-((y0 + y1) / 2), AT + 14.4);
    put("pkBlanco", alongX(s, F, fx));
  }
  // pilastras (base de piedra, cuerpo blanco)
  for (const py of [y0 - 0.2, tower.y0 - 0.35, tower.y1 + 0.35, y1 + 0.2]) {
    put("pkGris", box(F - 0.308, AT, py - 0.45, F, AT + 1.6, py + 0.45)); // (t86) 8 mm delante del marco de los portones laterales
    put("pkBlanco", box(F - 0.22, AT + 1.6, py - 0.38, F, AT + 10.9, py + 0.38));
  }
  // tres accesos en arco con portones oscuros
  const doors: Array<[number, number, number]> = [
    [(y0 + y1) / 2, 1.5, 4.6],
    [y0 + 2.0, 0.95, 3.4],
    [y1 - 2.0, 0.95, 3.4],
  ];
  for (const [yc, hw, spring] of doors) {
    // the central door is on the face of the tower, which stands proud of the facade
    const fz = yc > tower.y0 && yc < tower.y1 ? tower.front : F - 0.1; // laterales delante del zócalo
    const d = archShape(-(yc + hw), -(yc - hw), AT, AT + spring);
    put("pkMadera", alongX(d, fz - 0.06, fz + 0.02));
    const fr = archShape(-(yc + hw + 0.345), -(yc - hw - 0.345), AT, AT + spring);
    fr.holes.push(archPath(-(yc + hw), -(yc - hw), AT + 0.001, AT + spring));
    put("pkGrisClaro", alongX(fr, fz - 0.2, fz + 0.02));
    // (t86) basas de piedra café a los lados del portón
    for (const sg of [-1, 1]) {
      const za = yc + sg * (hw + 0.02);
      const zb = yc + sg * (hw + 0.45);
      put("rPiedraCafe", box(fz - 0.28, AT, Math.min(za, zb), fz - 0.0, AT + 1.05, Math.max(za, zb)));
      put("rPiedraCafe", box(fz - 0.32, AT + 1.05, Math.min(za, zb) - 0.03, fz - 0.0, AT + 1.15, Math.max(za, zb) + 0.03));
    }
  }
  // ventanas en arco del segundo cuerpo
  for (const yc of [y0 + 2.0, y1 - 2.0]) {
    const w = archShape(-(yc + 0.8), -(yc - 0.8), AT + 6.8, AT + 8.9);
    put("pkVidrioOscuro", alongX(w, F - 0.04, F + 0.02));
    const fr = archShape(-(yc + 1.05), -(yc - 1.05), AT + 6.55, AT + 8.9);
    fr.holes.push(archPath(-(yc + 0.8), -(yc - 0.8), AT + 6.8, AT + 8.9));
    put("pkBlanco", alongX(fr, F - 0.16, F + 0.02));
  }

  // Torre campanario central (blanca) con reloj, campanario en arcos y cruz.
  const tx0 = tower.front;
  const tx1 = tx0 + 6.4;
  const ty0 = tower.y0;
  const ty1 = tower.y1;
  const tcx = (tx0 + tx1) / 2;
  const tcy = (ty0 + ty1) / 2;
  put("pkBlanco", box(tx0, AT, ty0, tx1, AT + 15.0, ty1));
  // cornisas de la torre
  for (const [h, o] of [[11.6, 0.3], [15.0, 0.35], [19.6, 0.35]] as const) put("pkBlanco", box(tx0 - o, AT + h, ty0 - o, tx1 + o, AT + h + 0.4, ty1 + o));
  // reloj circular (cara al parque)
  {
    const face = new THREE.CircleGeometry(1.25, 40);
    face.rotateY(-Math.PI / 2);
    face.translate(tx0 - 0.02, AT + 13.2, tcy);
    face.userData.uvDone = true;
    put("pkReloj", face);
    const rim = new THREE.TorusGeometry(1.3, 0.09, 6, 40);
    rim.rotateY(Math.PI / 2);
    rim.translate(tx0 - 0.04, AT + 13.2, tcy);
    put("pkGrisClaro", rim);
  }
  // campanario: pilares de esquina con arcos en las cuatro caras
  const B0 = AT + 15.4;
  const B1 = AT + 19.6;
  const P = 1.1;
  for (const [ax, ay] of [[tx0, ty0], [tx1 - P, ty0], [tx0, ty1 - P], [tx1 - P, ty1 - P]]) put("pkBlanco", box(ax, B0, ay, ax + P, B1, ay + P));
  put("pkInterior", box(tx0 + 0.5, B0, ty0 + 0.5, tx1 - 0.5, B1, ty1 - 0.5));
  {
    // arcos (enjutas) sobre las aberturas en x y en y
    const uA = -(ty1 - P);
    const uB = -(ty0 + P);
    const sp = B0 + 2.6;
    const spandX = new THREE.Shape();
    spandX.moveTo(uA, sp);
    spandX.lineTo(uA, B1);
    spandX.lineTo(uB, B1);
    spandX.lineTo(uB, sp);
    spandX.absarc((uA + uB) / 2, sp, (uB - uA) / 2, 0, Math.PI, false);
    put("pkBlanco", alongX(spandX, tx0, tx0 + 0.5));
    put("pkBlanco", alongX(spandX.clone(), tx1 - 0.5, tx1));
    const xa = tx0 + P;
    const xb = tx1 - P;
    const spandY = new THREE.Shape();
    spandY.moveTo(xa, sp);
    spandY.lineTo(xa, B1);
    spandY.lineTo(xb, B1);
    spandY.lineTo(xb, sp);
    spandY.absarc((xa + xb) / 2, sp, (xb - xa) / 2, 0, Math.PI, false);
    put("pkBlanco", alongY(spandY, ty0, ty0 + 0.5));
    put("pkBlanco", alongY(spandY.clone(), ty1 - 0.5, ty1));
    // barandas del campanario
    put("pkBlanco", box(tx0 - 0.05, B0, ty0 + P, tx0 + 0.4, B0 + 0.9, ty1 - P));
  }
  // tambor octogonal, cúpula pequeña y cruz
  put("pkBlanco", cyl(tcx, tcy, AT + 20.0, AT + 21.6, 2.0, 2.2, 8, false, Math.PI / 8));
  put("pkGris", cyl(tcx, tcy, AT + 21.6, AT + 21.85, 2.35, 2.35, 8, false, Math.PI / 8));
  {
    const dome = new THREE.SphereGeometry(1.95, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.translate(tcx, AT + 21.85, tcy);
    put("pkCupula", dome);
  }
  put("pkBlanco", cyl(tcx, tcy, AT + 23.7, AT + 24.1, 0.18, 0.26, 8));
  put("pkHierro", box(tcx - 0.07, AT + 24.1, tcy - 0.07, tcx + 0.07, AT + 26.0, tcy + 0.07));
  put("pkHierro", box(tcx - 0.07, AT + 25.1, tcy - 0.6, tcx + 0.07, AT + 25.25, tcy + 0.6));
  // ventana en arco de la torre sobre el portón
  {
    const w = archShape(-(tcy + 0.75), -(tcy - 0.75), AT + 6.6, AT + 9.3);
    put("pkVidrioOscuro", alongX(w, tx0 - 0.04, tx0 + 0.02));
    const fr = archShape(-(tcy + 1.0), -(tcy - 1.0), AT + 6.35, AT + 9.3);
    fr.holes.push(archPath(-(tcy + 0.75), -(tcy - 0.75), AT + 6.6, AT + 9.3));
    put("pkGrisClaro", alongX(fr, tx0 - 0.16, tx0 + 0.02));
  }
}
