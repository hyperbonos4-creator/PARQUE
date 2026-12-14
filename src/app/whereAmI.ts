/** "Where am I" of the walk mode: local, plazuela, stair core, lift car, basement stall… */
import geom from "../data/nivel1.geometry.json" with { type: "json" };
import { pointInRing } from "../collision.ts";
import { LEVEL_BY_ID, levelGround, rampZ, stallAt } from "../parking.ts";
import { apartmentAt, roomAt } from "../torre.ts";
import { D, sampleGround, sideStairZ } from "../site.ts";
import { FLOORS, FLOOR_Z, coreAt, isTower, type FloorId, type LiftSim } from "../vertical.ts";
import { LIFT_KEY_HELP } from "./liftAim.ts";
import { fmtN, pct } from "./presets.ts";

export interface WhereCtx {
  level: FloorId;
  feetH: () => number;
  liftOf: (x: number, y: number) => LiftSim | null;
}

/** Place name and level of a plan point (walk-mode header). */
export function whereAmI(x: number, y: number, ctx: WhereCtx): [string, string] {
  const { feetH, liftOf } = ctx;
  const core = coreAt(x, y);
  if (core) {
    const h = feetH();
    const f = FLOORS.find((q) => Math.abs(q.z - h) < 0.02);
    return [core.name, f ? `${f.name} · ${fmtN(h)}` : `${fmtN(h)} · ${h > 0.5 ? "Nivel 1 ↔ Piso 7" : core.kind === "emergency" ? "salida ↑ Nivel 1" : "Nivel 1 ↔ S3"}`];
  }
  const car = liftOf(x, y);
  if (car) {
    const f = FLOORS.find((q) => q.id === car.nearest())!;
    return [`Ascensor ${car.car.id}`, `${f.name}${car.dir > 0 ? " ↑" : car.dir < 0 ? " ↓" : ""} · ${LIFT_KEY_HELP}`];
  }
  if (isTower(ctx.level)) {
    const lv = ctx.level;
    const n = `Piso ${lv.slice(1)} · ${fmtN(FLOOR_Z[lv])}`;
    const apt = apartmentAt(lv, x, y);
    if (apt) {
      const room = roomAt(lv, x, y);
      return [`Apartamento ${apt.id}${room ? ` · ${room}` : ""}`, `${n} · ${(apt.sheetArea ?? apt.area).toFixed(2).replace(".", ",")} m²`];
    }
    return [`Circulación · Piso ${lv.slice(1)}`, `${n} · vacío sobre la plazuela`];
  }
  if (ctx.level !== "N1") {
    const l = LEVEL_BY_ID[ctx.level];
    const rz = rampZ(l, x, y);
    if (rz !== null && y < D) {
      // (t51) level side to side, constant grade between the two vertical curves
      const slope = -l.ramp.grade;
      return [`${l.label} · rampa`, `${fmtN(rz)} · ${slope > 0 ? "sube" : "baja"} hacia el sótano ${pct(Math.abs(slope))}`];
    }
    if (y >= D) return ["Puerta del sótano", `${l.label} · ${fmtN(levelGround(l, x, y))}`];
    const s = stallAt(l, x, y);
    if (s) return [`${l.label} · parqueadero ${s.n}`, fmtN(l.z)];
    if (l.motos.some((m) => Math.hypot(m[0] - x, m[1] - y) < 2.5)) return [`${l.label} · motos`, fmtN(l.z)];
    return [l.label, `${fmtN(l.z)} · ${l.stalls.length} parqueaderos`];
  }
  for (const r of geom.rooms) if (pointInRing(x, y, r.polygon)) return [`Local ${r.id}`, "N+0.00"];
  const [px] = geom.landmarks.plazoleta;
  if (Math.abs(x - px) < 6 && y > 17.8 && y < 27.6) return ["Plazuela", "N+0.00 · fuente"];
  if (y < 0 && y > -2) return ["Andén del parque", "N+0.00"];
  if (y < 0) return y < -1.97 ? ["Parque", "Calle del parque"] : ["Parque", "Andén de la fachada"];
  const st = sideStairZ(x, y);
  if (st !== null) return ["Escalera posterior", `N${st >= 0 ? "+" : "−"}${Math.abs(st).toFixed(2)}`];
  if (y > D) {
    const z = sampleGround(x, y);
    return ["Calle posterior", `N${z >= 0 ? "+" : "−"}${Math.abs(z).toFixed(2)}`];
  }
  if (x > 9.6 && x < 21.8 && y < 27.6) return ["Pasaje", "N+0.00"];
  return ["Nivel 1", "N+0.00"];
}
