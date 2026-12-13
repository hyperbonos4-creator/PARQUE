/**
 * Referencias lejanas del Parque Principal de Cocorná (t63), siempre al otro lado del parque y
 * nunca pegadas a Edificio Parque:
 *  - Iglesia La Inmaculada Concepción, costado ORIENTE (izquierda desde los balcones), frente a
 *    la Carrera 20 mirando al parque: escalinata con pasamanos, fachada blanca con zócalo y
 *    pilastras de piedra, tres accesos en arco, ventanas en arco, cornisas, torre campanario
 *    central con reloj, arcos del campanario y cruz; nave con techo a dos aguas en teja.
 *  - Alcaldía / Casa de la Cultura, costado SUR al otro lado de la Calle 20: edificación colonial
 *    blanca de 3 pisos con zócalo terracota, balcones corridos de madera, teja de barro y el
 *    mural vertical de colores en el panel central.
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { L, alongX, alongY, archPath, archShape, beam, box, cyl, parkZ } from "./parqueKit.ts";

/** Iglesia: plano de fachada (x), ancho en y, cota del atrio. */
export const CHURCH = { fx: 66, x1: 94, y0: -43, y1: -23, tower: { y0: -36.2, y1: -29.8, front: 64.4 } };
/** Casa de la Cultura: plano de fachada (y), extremos en x. */
export const CASA = { fy: L.stY0 - L.walk - 0.5, depth: 11, x0: 2, x1: 44, mural: [20.5, 25.5] as [number, number] };

export function buildHitos(put: Put) {
  buildIglesia(put);
  buildCasaCultura(put);
}

function buildIglesia(put: Put) {
  const { fx, x1, y0, y1, tower } = CHURCH;
  const g = parkZ(L.stX1 + 1);
  const stepN = 12;
  const riser = 0.2;
  const AT = g + stepN * riser; // atrio
  const xs0 = L.stX1 + L.walk; // pie de la escalinata
  const tread = 0.48;
  const xAtr = xs0 + stepN * tread;
  // andén al pie y escalinata en piedra
  put("pkPiedra", box(xs0, g - 1.2, y0 - 1, fx + 0.5, g, y1 + 1));
  for (let i = 0; i < stepN; i++) {
    put("pkPiedraClara", box(xs0 + i * tread, g, y0 + 1.6, fx, g + (i + 1) * riser, y1 - 1.6));
  }
  put("pkPiedraClara", box(xAtr, g, y0 - 1, fx + 0.5, AT, y1 + 1));
  // pretiles laterales de la escalinata
  for (const [ya, yb] of [[y0 - 1, y0 + 1.6], [y1 - 1.6, y1 + 1]]) {
    const s = new THREE.Shape();
    s.moveTo(-ya, g);
    s.lineTo(-yb, g);
    s.lineTo(-yb, g + 0.5);
    s.lineTo(-ya, g + 0.5);
    put("pkPiedra", alongX(s, xs0, xAtr));
    put("pkPiedra", beam([xs0, g + 0.25, (ya + yb) / 2], [xAtr, AT + 0.25, (ya + yb) / 2], 0.6, yb - ya));
  }
  // pasamanos metálicos (4)
  for (const yy of [y0 + 1.75, (y0 + y1) / 2 - 2.2, (y0 + y1) / 2 + 2.2, y1 - 1.75]) {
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

  // Nave: muros blancos, zócalo de piedra, techo a dos aguas en teja.
  const WALL_H = 12;
  put("pkBlanco", box(fx, g - 1, y0, x1, AT + WALL_H, y1));
  put("pkPiedra", box(fx - 0.06, g - 1, y0 - 0.06, x1 + 0.06, AT + 1.3, y1 + 0.06));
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
      put("pkPiedraClara", alongY(fr, yy + (d > 0 ? 0 : -0.1), yy + (d > 0 ? 0.1 : 0)));
    }
  }

  // Fachada principal (cara oeste, x = fx): cuerpo blanco con pilastras y cornisas.
  const F = fx - 0.35;
  put("pkBlanco", box(F, AT, y0 - 0.4, fx, AT + 11.2, y1 + 0.4));
  put("pkPiedra", box(F - 0.08, AT, y0 - 0.48, fx, AT + 1.4, y1 + 0.48));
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
  for (const py of [y0 - 0.2, y0 + 3.6, tower.y0 - 0.35, tower.y1 + 0.35, y1 - 3.6, y1 + 0.2]) {
    put("pkPiedra", box(F - 0.3, AT, py - 0.45, F, AT + 1.6, py + 0.45));
    put("pkBlanco", box(F - 0.22, AT + 1.6, py - 0.38, F, AT + 10.9, py + 0.38));
  }
  // tres accesos en arco con portones oscuros
  const doors: Array<[number, number, number]> = [
    [(y0 + y1) / 2, 1.5, 4.6],
    [y0 + 5.8, 1.15, 3.6],
    [y1 - 5.8, 1.15, 3.6],
  ];
  for (const [yc, hw, spring] of doors) {
    // the central door is on the face of the tower, which stands proud of the facade
    const fz = yc > tower.y0 && yc < tower.y1 ? tower.front : F;
    const d = archShape(-(yc + hw), -(yc - hw), AT, AT + spring);
    put("pkMadera", alongX(d, fz - 0.06, fz + 0.02));
    const fr = archShape(-(yc + hw + 0.35), -(yc - hw - 0.35), AT, AT + spring);
    fr.holes.push(archPath(-(yc + hw), -(yc - hw), AT + 0.001, AT + spring));
    put("pkPiedraClara", alongX(fr, fz - 0.2, fz + 0.02));
  }
  // ventanas en arco del segundo cuerpo
  for (const yc of [y0 + 5.8, y1 - 5.8]) {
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
  put("pkBlanco", box(tx0, AT, ty0, tx1, AT + 18.2, ty1));
  // cornisas de la torre
  for (const [h, o] of [[11.6, 0.3], [18.2, 0.35], [24.4, 0.35]] as const) put("pkBlanco", box(tx0 - o, AT + h, ty0 - o, tx1 + o, AT + h + 0.4, ty1 + o));
  // reloj circular (cara al parque)
  {
    const face = new THREE.CircleGeometry(1.25, 40);
    face.rotateY(-Math.PI / 2);
    face.translate(tx0 - 0.02, AT + 15.4, tcy);
    face.userData.uvDone = true;
    put("pkReloj", face);
    const rim = new THREE.TorusGeometry(1.3, 0.09, 6, 40);
    rim.rotateY(Math.PI / 2);
    rim.translate(tx0 - 0.04, AT + 15.4, tcy);
    put("pkPiedraClara", rim);
  }
  // campanario: pilares de esquina con arcos en las cuatro caras
  const B0 = AT + 18.6;
  const B1 = AT + 24.4;
  const P = 1.1;
  for (const [ax, ay] of [[tx0, ty0], [tx1 - P, ty0], [tx0, ty1 - P], [tx1 - P, ty1 - P]]) put("pkBlanco", box(ax, B0, ay, ax + P, B1, ay + P));
  put("pkInterior", box(tx0 + 0.5, B0, ty0 + 0.5, tx1 - 0.5, B1, ty1 - 0.5));
  {
    // arcos (enjutas) sobre las aberturas en x y en y
    const uA = -(ty1 - P);
    const uB = -(ty0 + P);
    const sp = B0 + 3.6;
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
  // cuerpo superior octogonal, cúpula / chapitel y cruz
  put("pkBlanco", cyl(tcx, tcy, AT + 24.8, AT + 27.4, 2.3, 2.5, 8, false, Math.PI / 8));
  put("pkBlanco", cyl(tcx, tcy, AT + 27.4, AT + 27.75, 2.65, 2.65, 8, false, Math.PI / 8));
  put("pkTejaGris", cyl(tcx, tcy, AT + 27.75, AT + 31.6, 0.2, 2.4, 8, false, Math.PI / 8));
  put("pkBlanco", cyl(tcx, tcy, AT + 31.4, AT + 32.0, 0.25, 0.3, 8));
  put("pkHierro", box(tcx - 0.07, AT + 32.0, tcy - 0.07, tcx + 0.07, AT + 34.4, tcy + 0.07));
  put("pkHierro", box(tcx - 0.07, AT + 33.4, tcy - 0.7, tcx + 0.07, AT + 33.55, tcy + 0.7));
  // ventana en arco de la torre sobre el portón
  {
    const w = archShape(-(tcy + 0.75), -(tcy - 0.75), AT + 6.6, AT + 9.3);
    put("pkVidrioOscuro", alongX(w, tx0 - 0.04, tx0 + 0.02));
    const fr = archShape(-(tcy + 1.0), -(tcy - 1.0), AT + 6.35, AT + 9.3);
    fr.holes.push(archPath(-(tcy + 0.75), -(tcy - 0.75), AT + 6.6, AT + 9.3));
    put("pkPiedraClara", alongX(fr, tx0 - 0.16, tx0 + 0.02));
  }
}

function buildCasaCultura(put: Put) {
  const { fy, depth, x0, x1, mural } = CASA;
  const by = fy - depth;
  // andén frente a la casa (sobre la Calle 20)
  const blocks: Array<[number, number]> = [
    [x0, (x0 + x1) / 2],
    [(x0 + x1) / 2, x1],
  ];
  for (const [xa, xb] of blocks) {
    const b = Math.max(parkZ(xa), parkZ(xb)) + 0.05;
    const F = [0, 3.7, 7.1, 10.4];
    const eave = b + F[3];
    // muros blancos
    put("pkBlanco", box(xa, b - 2.5, by, xb, eave, fy));
    // zócalo terracota (siguiendo el andén)
    put("pkTerracota", box(xa, b - 2.5, fy - 0.0, xb, b + 0.95, fy + 0.07));
    // entrepisos (cornisa fina)
    for (const f of [F[1], F[2]]) put("pkBlanco", box(xa, b + f - 0.12, fy, xb, b + f + 0.05, fy + 0.12));
    // alero y techo de teja a dos aguas
    {
      const e = 1.0;
      const ym = (fy + by) / 2;
      const s = new THREE.Shape();
      s.moveTo(-(fy + e), eave - 0.1);
      s.lineTo(-ym, eave + 2.3);
      s.lineTo(-(by - e), eave - 0.1);
      s.lineTo(-(by - e), eave + 0.12);
      s.lineTo(-ym, eave + 2.52);
      s.lineTo(-(fy + e), eave + 0.12);
      put("pkTeja", alongX(s, xa - 0.4, xb + 0.4));
      const gable = new THREE.Shape();
      gable.moveTo(-fy, eave);
      gable.lineTo(-ym, eave + 2.25);
      gable.lineTo(-by, eave);
      put("pkBlanco", alongX(gable, xa, xb));
      // canecillos de madera bajo el alero
      for (let x = xa + 0.3; x < xb; x += 0.9) put("pkMadera", box(x - 0.06, eave - 0.25, fy, x + 0.06, eave - 0.05, fy + 0.95));
    }
    // vanos: puertas en planta baja, puertas-ventana con balcón corrido en pisos 2 y 3
    const bay = 3.0;
    const n = Math.floor((xb - xa) / bay);
    for (let i = 0; i < n; i++) {
      const cx = xa + (xb - xa - n * bay) / 2 + (i + 0.5) * bay;
      if (cx > mural[0] - 0.8 && cx < mural[1] + 0.8) continue;
      put("pkMadera", box(cx - 0.65, b + 0.0, fy - 0.02, cx + 0.65, b + 2.75, fy + 0.04));
      put("pkMaderaClara", box(cx - 0.55, b + 0.12, fy + 0.04, cx + 0.55, b + 2.65, fy + 0.06));
      put("pkBlanco", box(cx - 0.8, b + 2.75, fy, cx + 0.8, b + 2.95, fy + 0.08));
      for (const f of [F[1], F[2]]) {
        put("pkMadera", box(cx - 0.6, b + f + 0.12, fy - 0.02, cx + 0.6, b + f + 2.45, fy + 0.04));
        put("pkVidrioOscuro", box(cx - 0.48, b + f + 1.0, fy + 0.04, cx + 0.48, b + f + 2.3, fy + 0.055));
      }
    }
    // balcones corridos de madera (pisos 2 y 3), interrumpidos por el mural
    for (const f of [F[1], F[2]]) {
      const spans: Array<[number, number]> = [];
      if (xb <= mural[0] || xa >= mural[1]) spans.push([xa + 0.4, xb - 0.4]);
      else {
        if (xa < mural[0] - 0.6) spans.push([xa + 0.4, mural[0] - 0.4]);
        if (xb > mural[1] + 0.6) spans.push([mural[1] + 0.4, xb - 0.4]);
      }
      for (const [sa, sb] of spans) {
        const h = b + f;
        put("pkMadera", box(sa, h - 0.12, fy, sb, h + 0.05, fy + 1.0));
        put("pkMadera", box(sa, h + 0.95, fy + 0.92, sb, h + 1.05, fy + 1.02));
        put("pkMadera", box(sa, h + 0.12, fy + 0.94, sb, h + 0.18, fy + 1.0));
        for (let x = sa; x <= sb + 1e-6; x += 0.15) put("pkMadera", box(x - 0.022, h + 0.05, fy + 0.95, x + 0.022, h + 0.95, fy + 0.99));
        for (let x = sa; x <= sb + 1e-6; x += 3.0) put("pkMadera", box(x - 0.06, h + 0.05, fy + 0.9, x + 0.06, h + 1.05, fy + 1.02));
        // ménsulas
        for (let x = sa + 0.5; x < sb; x += 1.5) put("pkMadera", box(x - 0.05, h - 0.45, fy, x + 0.05, h - 0.12, fy + 0.6));
      }
    }
  }
  // mural vertical de colores en el panel central
  {
    const b = parkZ(mural[1]) + 0.05;
    const top = Math.max(parkZ(x0), parkZ(x1)) + 0.05 + 10.1;
    const g = new THREE.PlaneGeometry(mural[1] - mural[0], top - (b + 1.0));
    g.translate((mural[0] + mural[1]) / 2, (top + b + 1.0) / 2, fy + 0.09);
    g.userData.uvDone = true;
    put("pkMural", g);
    put("pkBlanco", box(mural[0] - 0.2, b + 0.95, fy, mural[0], top + 0.1, fy + 0.14));
    put("pkBlanco", box(mural[1], b + 0.95, fy, mural[1] + 0.2, top + 0.1, fy + 0.14));
  }
  // portón principal en arco (entrada de la Alcaldía) bajo el mural
  {
    const cx = (mural[0] + mural[1]) / 2;
    const b = parkZ(cx) + 0.05;
    put("pkMadera", box(cx - 1.0, b - 0.3, fy + 0.06, cx + 1.0, b + 0.95, fy + 0.1));
  }
}
