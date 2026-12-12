// Verificación del showroom 203–207 (Luisa 11-dic-2026): cuadros sobre muro macizo, muebles fuera de los giros de puerta.
import { buildShowroom203_207, ART_REPORT } from "../src/scene/torre/showroom203_207.ts";
import { SHOWROOM_203_207_BLOCKERS } from "../src/balcony203_207.ts";
import { aptBuiltOf, aptSwingHits } from "../src/apartmentDoors.ts";
import { towerCollision, pointInRingT } from "../src/torre.ts";
const names = new Set<string>();
let n = 0;
buildShowroom203_207((name, g) => { names.add(name.replace(/^.*[@:]/, "")); n++; g.dispose(); });
const bad = ART_REPORT.filter((a) => !a.ok);
console.log("piezas", n, "cuadros", ART_REPORT.length, "colgados", ART_REPORT.length - bad.length, "rechazados", bad.length);
for (const b of bad) console.log("  rechazado", b.apt, b.x, b.y, b.face, b.why);
console.log("materiales con lámpara de pie:", [...names].filter((m) => /floorlamp|lampara|lamp/i.test(m)).length, "| materiales:", [...names].sort().join(","));
let hits = 0;
for (const r of SHOWROOM_203_207_BLOCKERS) for (const b of aptBuiltOf("P2")) if (aptSwingHits(b, r.x0, r.y0, r.x1, r.y1, 0.0)) { hits++; console.log("  giro de puerta", b.def.label, JSON.stringify(r)); }
console.log("muebles en giros de puerta:", hits);
const col = towerCollision("P2");
let inWall = 0;
for (const r of SHOWROOM_203_207_BLOCKERS) { const c = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]; if (col.walls.some((w) => pointInRingT(c[0], c[1], w))) { inWall++; console.log("  dentro de muro", JSON.stringify(r)); } }
console.log("muebles dentro de muros:", inWall);
