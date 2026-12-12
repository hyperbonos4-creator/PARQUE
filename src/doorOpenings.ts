/**
 * Apartment doors of the tower (P2–P7).
 *
 * The DWG block draws an arc of about 78° whose two ends are the leaf in the
 * opening and the leaf swung into the room. The committed geometry often stores
 * the swung-out end as "closed", so the model rested the leaf in the room and
 * a full 90° turn buried it in the wall. Here the closed leaf is the end that
 * runs along the host wall, the opening is cut out of that wall, and the other
 * end only names the free side the leaf swings toward.
 */
import type { Ring } from "./collision.ts";
import type { TowerDoor, TowerPlan, TowerWall } from "./torre.ts";
import { STAIR_CORES } from "./vertical.ts";
import { X01_DOORS, nearPt } from "./apto201.ts";
import { ENTRY_X02, X02_DOORS } from "./apto202.ts";
import { ENTRY_X03, X03_DOORS } from "./apto203.ts";
import { P2_DOORS, P2_ENTRIES } from "./aptosP2.ts";

const R = (v: number) => Math.round(v * 1000) / 1000;

function isStairDoor(d: TowerDoor) {
  return STAIR_CORES.some((c) => Math.abs(d.hinge[0] - c.x0) < 0.2 && d.hinge[1] > c.y0 - 0.1 && d.hinge[1] < c.y1 + 0.15);
}

/** Stair enclosure: never cut these walls (the only opening is the fire door). */
function isCoreWall(w: TowerWall) {
  const xs = w.ring.map((p) => p[0]);
  const ys = w.ring.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  return STAIR_CORES.some((c) => x1 > c.x0 - 0.25 && x0 < c.x1 + 0.35 && y1 > c.y0 - 0.25 && y0 < c.y1 + 0.7 && x1 - x0 < 5 && y1 - y0 < 5);
}

function markEntry(p: TowerPlan, d: TowerDoor) {
  const dx = d.closed[0] - d.hinge[0];
  const dy = d.closed[1] - d.hinge[1];
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const nx = -uy;
  const ny = ux;
  const mx = (d.hinge[0] + d.closed[0]) / 2;
  const my = (d.hinge[1] + d.closed[1]) / 2;
  const inn = (x: number, y: number) => p.apartments.some((a) => pointInRing(x, y, a.ring));
  d.entry = inn(mx + nx * 0.35, my + ny * 0.35) !== inn(mx - nx * 0.35, my - ny * 0.35);
}

function pointInRing(x: number, y: number, ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function area(ring: Ring) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % ring.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
}

/** Long direction of the wall face nearest the hinge (edges shorter than 0.4 m are jambs). */
function wallAxis(ring: Ring, hx: number, hy: number): [number, number] {
  let best = Infinity;
  let u: [number, number] = [1, 0];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = Math.hypot(dx, dy);
    if (L < 0.4) continue;
    const t = Math.max(0, Math.min(1, ((hx - a[0]) * dx + (hy - a[1]) * dy) / (L * L)));
    const dist = Math.hypot(hx - (a[0] + dx * t), hy - (a[1] + dy * t));
    if (dist < best) {
      best = dist;
      u = [dx / L, dy / L];
    }
  }
  return u;
}

function clip(poly: Ring, keep: (p: number[]) => boolean, at: (a: number[], b: number[]) => number[]): Ring {
  if (poly.length < 3) return [];
  const out: Ring = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const ka = keep(a);
    const kb = keep(b);
    if (ka && kb) out.push([b[0], b[1]]);
    else if (ka && !kb) out.push(at(a, b));
    else if (!ka && kb) {
      out.push(at(a, b));
      out.push([b[0], b[1]]);
    }
  }
  const dedup: Ring = [];
  for (const p of out) {
    const last = dedup[dedup.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 1e-4) dedup.push(p);
  }
  if (dedup.length > 2 && Math.hypot(dedup[0][0] - dedup[dedup.length - 1][0], dedup[0][1] - dedup[dedup.length - 1][1]) < 1e-4) dedup.pop();
  return dedup.length >= 3 && area(dedup) > 0.004 ? dedup : [];
}

function subtractInterval(poly: Ring, proj: (p: number[]) => number, s0: number, s1: number): Ring[] {
  const left = clip(
    poly,
    (p) => proj(p) <= s0 + 1e-4,
    (a, b) => {
      const sa = proj(a);
      const sb = proj(b);
      const t = (s0 - sa) / (sb - sa || 1e-9);
      return [R(a[0] + (b[0] - a[0]) * t), R(a[1] + (b[1] - a[1]) * t)];
    },
  );
  const right = clip(
    poly,
    (p) => proj(p) >= s1 - 1e-4,
    (a, b) => {
      const sa = proj(a);
      const sb = proj(b);
      const t = (s1 - sa) / (sb - sa || 1e-9);
      return [R(a[0] + (b[0] - a[0]) * t), R(a[1] + (b[1] - a[1]) * t)];
    },
  );
  return [left, right].filter((r) => r.length >= 3);
}

function hostWall(walls: TowerWall[], x: number, y: number): TowerWall | null {
  let hit: TowerWall | null = null;
  let best = 0.08;
  for (const w of walls) {
    if (w.railing) continue;
    if (pointInRing(x, y, w.ring)) return w;
    for (let i = 0; i < w.ring.length; i++) {
      const a = w.ring[i];
      const b = w.ring[(i + 1) % w.ring.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const L2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2));
      const dist = Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t));
      if (dist < best) {
        best = dist;
        hit = w;
      }
    }
  }
  return hit;
}

interface Oriented {
  hinge: [number, number];
  closed: [number, number];
  open: [number, number];
  gap: Ring;
  /** Wall to split, and the interval along its axis to remove. */
  cut: { wall: TowerWall; proj: (p: number[]) => number; s0: number; s1: number } | null;
}

/**
 * Entrada del apto x01 (Pisos 2–7): el DWG ya deja el vano libre en el muro x 21,56–21,71 entre
 * y 30,929 (fin del muro del corredor) y y 31,93 (arranque del muro medianero con el 202). La
 * bisagra del DWG cae dentro del primer muro, y `orient` recortaba la hoja a ese muro (0,42 m):
 * la hoja quedaba pegada al muro rosa y el resto del vano abierto. Aquí la hoja cubre el vano completo.
 */
const ENTRY_X01 = { x0: 21.56, x1: 21.71, y0: 30.929, y1: 31.93 };
function entryX01(d: TowerDoor): Oriented | null {
  const e = ENTRY_X01;
  if (Math.abs(d.hinge[0] - 21.59) > 0.06 || Math.abs(d.hinge[1] - 30.903) > 0.06) return null;
  const xm = R((e.x0 + e.x1) / 2);
  const hinge: [number, number] = [xm, e.y0];
  const closed: [number, number] = [xm, R(e.y0 + 0.98)];
  const open: [number, number] = [R(xm + 0.9), e.y0];
  const gap: Ring = [[e.x0, e.y0], [e.x1, e.y0], [e.x1, e.y1], [e.x0, e.y1]];
  return { hinge, closed, open, gap, cut: null };
}

/**
 * Puertas interiores del Apto x01 (Luisa 11-dic-2026). En esta planta todas las bisagras del DWG
 * caen dentro del muro perpendicular al vano (la esquina del muro vecino), y `orient` tomaba ese
 * muro como anfitrión: abría el vano en el muro equivocado (baño social ↔ hab 1, entre los dos
 * baños, estudio ↔ hab 1, hab principal ↔ hab 3 con dos hojas en el mismo punto, sala ↔ ropas) y
 * dejaba los vanos reales del plano abiertos y sin hoja. Aquí cada hoja va en su vano del DWG
 * (A-MUROS ya lo deja libre: no se corta ningún muro), bisagra en el extremo del bloque, abre
 * hacia el lado del arco del plano.
 */
/**
 * Entrada del apto x02 (Pisos 2–7), mismo defecto que el x01: la bisagra del DWG (*U812) cae dentro
 * del muro del corredor y `orient` dejaba una hoja de 0,42 m pegada al muro. Aquí la hoja (0,98 m)
 * cubre el vano libre x 18,382–19,384, bisagra al oriente, abre hacia el hall (+y).
 */
function entryX02(d: TowerDoor, e: typeof ENTRY_X02 = ENTRY_X02): Oriented | null {
  if (!nearPt(e.dwgHinge, d.hinge)) return null;
  const ym = R((e.y0 + e.y1) / 2);
  const hinge: [number, number] = [e.x1, ym];
  const closed: [number, number] = [R(e.x1 - 0.98), ym];
  const open: [number, number] = [e.x1, R(ym + 0.9)];
  const gap: Ring = [[e.x0, e.y0], [e.x1, e.y0], [e.x1, e.y1], [e.x0, e.y1]];
  return { hinge, closed, open, gap, cut: null };
}

/** Puertas interiores de los aptos x01, x02 y x03 en sus vanos del DWG (apto201.ts / apto202.ts). */
function interiorX01(d: TowerDoor): (Oriented & { room: string }) | null {
  const x = [...X01_DOORS, ...X02_DOORS, ...X03_DOORS, ...P2_DOORS].find((q) => nearPt(q.dwgHinge, d.hinge));
  if (!x) return null;
  const cm = R((x.c0 + x.c1) / 2);
  const P = (s: number, c: number): [number, number] => (x.axis === "x" ? [R(s), R(c)] : [R(c), R(s)]);
  const sh = x.hingeAt === "s0" ? x.s0 : x.s1;
  const dir = x.hingeAt === "s0" ? 1 : -1;
  const wdt = x.s1 - x.s0;
  const hinge = P(sh, cm);
  const closed = P(sh + dir * (wdt - 0.02), cm);
  const open = P(sh, cm + x.swing * 0.9);
  const gap: Ring = [P(x.s0, x.c0), P(x.s1, x.c0), P(x.s1, x.c1), P(x.s0, x.c1)];
  return { hinge, closed, open, gap, cut: null, room: x.room };
}

/**
 * Accesos de los aptos x04–x10 (aptosP2.ts): mismo defecto del x01–x03 (la bisagra del DWG cae en el
 * muro y orient dejaba una hoja de 0,42 m). La hoja cubre el vano libre completo y abre hacia el apto.
 */
function entryP2(d: TowerDoor): Oriented | null {
  const x = P2_ENTRIES.find((q) => nearPt(q.dwgHinge, d.hinge));
  if (!x) return null;
  const cm = R((x.c0 + x.c1) / 2);
  const P = (s: number, c: number): [number, number] => (x.axis === "x" ? [R(s), R(c)] : [R(c), R(s)]);
  const sh = x.hingeAt === "s0" ? x.s0 : x.s1;
  const dir = x.hingeAt === "s0" ? 1 : -1;
  const hinge = P(sh, cm);
  const closed = P(sh + dir * (x.s1 - x.s0 - 0.02), cm);
  const open = P(sh, cm + x.swing * 0.9);
  const gap: Ring = [P(x.s0, x.c0), P(x.s1, x.c0), P(x.s1, x.c1), P(x.s0, x.c1)];
  return { hinge, closed, open, gap, cut: null };
}

function orient(d: TowerDoor, walls: TowerWall[]): Oriented | null {
  if (isStairDoor(d)) return null;
  // x03: mismo defecto (*U813, hoja de 0,42 m): hoja de 0,98 m en el vano x 12,922–13,921
  const fixed = entryX01(d) ?? entryX02(d) ?? entryX02(d, ENTRY_X03) ?? entryP2(d);
  if (fixed) return fixed;
  const inner = interiorX01(d);
  if (inner) {
    d.room = inner.room;
    d.entry = false;
    return inner;
  }
  const host = hostWall(walls, d.hinge[0], d.hinge[1]);
  if (!host) return null;
  const [ux, uy] = wallAxis(host.ring, d.hinge[0], d.hinge[1]);
  const nx = -uy;
  const ny = ux;
  const projS = (p: number[]) => p[0] * ux + p[1] * uy;
  const projN = (p: number[]) => p[0] * nx + p[1] * ny;
  const parallel = (e: [number, number]) => {
    const dx = e[0] - d.hinge[0];
    const dy = e[1] - d.hinge[1];
    const L = Math.hypot(dx, dy) || 1;
    return Math.abs((dx / L) * ux + (dy / L) * uy);
  };
  const buried = (end: [number, number]) => {
    let hit = 0;
    for (let i = 2; i <= 8; i++) {
      const t = i / 8;
      const x = d.hinge[0] + (end[0] - d.hinge[0]) * t;
      const y = d.hinge[1] + (end[1] - d.hinge[1]) * t;
      if (walls.some((w) => !w.railing && pointInRing(x, y, w.ring))) hit++;
    }
    return hit;
  };
  const inside = pointInRing(d.hinge[0], d.hinge[1], host.ring);
  // Hinge in a gap, or in the stair enclosure (that wall is not cut): rest the leaf
  // on the arc end that stays out of the walls.
  // and swing to the perpendicular side that is also clear (the plan's batiente when it is).
  if (!inside || isCoreWall(host)) {
    const closedEnd = buried(d.closed) <= buried(d.open) ? d.closed : d.open;
    const openEnd = closedEnd === d.closed ? d.open : d.closed;
    const dx = closedEnd[0] - d.hinge[0];
    const dy = closedEnd[1] - d.hinge[1];
    const L = Math.hypot(dx, dy) || 1;
    const cux = dx / L;
    const cuy = dy / L;
    const leaf = Math.max(0.42, Math.min(d.r || L, L) - 0.04);
    const hinge: [number, number] = [R(d.hinge[0]), R(d.hinge[1])];
    const closed: [number, number] = [R(hinge[0] + cux * leaf), R(hinge[1] + cuy * leaf)];
    const prefer = cux * (openEnd[1] - hinge[1]) - cuy * (openEnd[0] - hinge[0]) >= 0 ? 1 : -1;
    const clear = (sg: number) => {
      const ox = sg > 0 ? -cuy : cuy;
      const oy = sg > 0 ? cux : -cux;
      for (let i = 2; i <= 8; i++) {
        const s = (leaf * i) / 8;
        const x = hinge[0] + ox * s;
        const y = hinge[1] + oy * s;
        if (walls.some((w) => !w.railing && pointInRing(x, y, w.ring))) return false;
      }
      return true;
    };
    const sg = clear(prefer) ? prefer : clear(-prefer) ? -prefer : prefer;
    const ox = sg > 0 ? -cuy : cuy;
    const oy = sg > 0 ? cux : -cux;
    const open: [number, number] = [R(hinge[0] + ox * 0.9), R(hinge[1] + oy * 0.9)];
    const px = -cuy;
    const py = cux;
    const at = (s: number, t: number): [number, number] => [R(hinge[0] + cux * s + px * t), R(hinge[1] + cuy * s + py * t)];
    const gap: Ring = [at(0, -0.06), at(leaf, -0.06), at(leaf, 0.06), at(0, 0.06)];
    return { hinge, closed, open, gap, cut: null };
  }
  const closedEnd = parallel(d.closed) >= parallel(d.open) ? d.closed : d.open;
  const openEnd = closedEnd === d.closed ? d.open : d.closed;
  const along = projS(closedEnd) - projS(d.hinge);
  const sgn = along >= 0 ? 1 : -1;
  const width = Math.max(0.55, Math.min(d.r || Math.abs(along), Math.abs(along) || d.r || 0.8));
  const ns = host.ring.map(projN);
  const nMin = Math.min(...ns);
  const nMax = Math.max(...ns);
  if (nMax - nMin > 0.45 || nMax - nMin < 0.04) return null;
  const nMid = (nMin + nMax) / 2;
  const sH = projS(d.hinge);
  const ss = host.ring.map(projS);
  const sLo = Math.min(...ss);
  const sHi = Math.max(...ss);
  let s0 = Math.min(sH, sH + sgn * width);
  let s1 = Math.max(sH, sH + sgn * width);
  // a few centimetres of jamb left in the wall; the frame covers the cut
  s0 = Math.max(s0 - 0.02, sLo + 0.035);
  s1 = Math.min(s1 + 0.02, sHi - 0.035);
  // Keep the points where the ventiladero wall meets the plan wall (verify).
  const keep = [
    [10.31, 17.887],
    [11.64, 17.887],
    [15.81, 17.635],
    [17.31, 17.635],
  ];
  for (const pt of keep) {
    const s = projS(pt);
    const n = projN(pt);
    if (n < nMin - 0.04 || n > nMax + 0.04 || s <= s0 || s >= s1) continue;
    if (s - s0 < s1 - s) s0 = Math.min(s1 - 0.05, s + 0.025);
    else s1 = Math.max(s0 + 0.05, s - 0.025);
  }
  const hingeS = sgn > 0 ? s0 + 0.04 : s1 - 0.04;
  const hinge: [number, number] = [R(ux * hingeS + nx * nMid), R(uy * hingeS + ny * nMid)];
  const leaf = Math.max(0.42, Math.min(width - 0.04, s1 - s0 - 0.05));
  const closed: [number, number] = [R(hinge[0] + ux * sgn * leaf), R(hinge[1] + uy * sgn * leaf)];
  const nOpen = projN(openEnd);
  const swing = nOpen >= nMid ? 1 : -1;
  const open: [number, number] = [R(hinge[0] + nx * swing * 0.9), R(hinge[1] + ny * swing * 0.9)];
  const corner = (s: number, n: number): [number, number] => [R(ux * s + nx * n), R(uy * s + ny * n)];
  const gap: Ring = [corner(s0, nMin), corner(s1, nMin), corner(s1, nMax), corner(s0, nMax)];
  const cut = !isCoreWall(host) && s1 - s0 > 0.32 ? { wall: host, proj: projS, s0, s1 } : null;
  return { hinge, closed, open, gap, cut };
}

/** Closed leaf in the opening, swing into the free side, doorway cut out of the wall. */
export function withDoorOpenings(p: TowerPlan): TowerPlan {
  const walls: TowerWall[] = p.walls.map((w) => ({ ...w, ring: w.ring.map((q) => [q[0], q[1]]) }));
  const doors: TowerDoor[] = p.doors.map((d) => ({ ...d, hinge: [d.hinge[0], d.hinge[1]], closed: [d.closed[0], d.closed[1]], open: [d.open[0], d.open[1]] }));
  const cuts: Array<{ wall: TowerWall; proj: (pt: number[]) => number; s0: number; s1: number }> = [];
  const kept: TowerDoor[] = [];
  for (const d of doors) {
    if (isStairDoor(d)) {
      kept.push(d);
      continue;
    }
    markEntry(p, d);
    kept.push(d);
    const o = orient(d, walls);
    if (!o) continue;
    d.hinge = o.hinge;
    d.closed = o.closed;
    d.open = o.open;
    d.gap = o.gap;
    if (o.cut) cuts.push(o.cut);
  }
  const byWall = new Map<TowerWall, typeof cuts>();
  for (const c of cuts) {
    const list = byWall.get(c.wall) ?? [];
    list.push(c);
    byWall.set(c.wall, list);
  }
  const next: TowerWall[] = [];
  for (const w of walls) {
    const list = byWall.get(w);
    if (!list?.length) {
      next.push(w);
      continue;
    }
    let parts: Ring[] = [w.ring];
    for (const c of list) {
      const out: Ring[] = [];
      for (const part of parts) out.push(...subtractInterval(part, c.proj, c.s0, c.s1));
      if (out.length) parts = out;
    }
    if (!parts.length) {
      next.push(w);
      continue;
    }
    for (const ring of parts) next.push({ ...w, ring, holes: undefined });
  }
  return { ...p, walls: next, doors: kept };
}
