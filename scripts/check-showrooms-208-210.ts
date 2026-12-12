// Verificación del showroom 208–210 (Luisa 11-dic-2026, etapa 2): cuadros sobre muro macizo, sin lámparas de pie,
// muebles fuera de los giros de puerta, de los muros y de los clósets; camas del showroom sin choques.
import { buildShowroom208_210, ART_REPORT_208 } from "../src/scene/torre/showroom208_210.ts";
import { SHOWROOM_208_210_BLOCKERS, X08_X10_BEDS } from "../src/balcony208_210.ts";
import { aptBuiltOf, aptSwingHits } from "../src/apartmentDoors.ts";
import { towerCollision, pointInRingT, furnitureOf } from "../src/torre.ts";
const names = new Set<string>();
let n = 0;
buildShowroom208_210((name, g) => { names.add(name.replace(/^.*[@:]/, "")); n++; g.dispose(); });
const bad = ART_REPORT_208.filter((a) => !a.ok);
console.log("piezas", n, "cuadros", ART_REPORT_208.length, "colgados", ART_REPORT_208.length - bad.length, "rechazados (flotantes evitados)", bad.length);
for (const b of bad) console.log("  rechazado", b.apt, b.x, b.y, b.face, b.why);
console.log("materiales con lámpara de pie:", [...names].filter((m) => /floorlamp|lampara|lamp/i.test(m)).length);
const rects = [...SHOWROOM_208_210_BLOCKERS, ...X08_X10_BEDS.map((b) => b.rect)];
let hits = 0;
for (const r of rects) for (const b of aptBuiltOf("P2")) if (aptSwingHits(b, r.x0, r.y0, r.x1, r.y1, 0.0)) { hits++; console.log("  giro de puerta", b.def.label, JSON.stringify(r)); }
console.log("muebles en giros de puerta:", hits);
const col = towerCollision("P2");
let inWall = 0;
for (const r of rects) for (const c of [[r.x0 + 0.02, r.y0 + 0.02], [r.x1 - 0.02, r.y0 + 0.02], [r.x0 + 0.02, r.y1 - 0.02], [r.x1 - 0.02, r.y1 - 0.02], [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]]) if (col.walls.some((w) => pointInRingT(c[0], c[1], w))) { inWall++; console.log("  dentro de muro", JSON.stringify(r), c); break; }
console.log("muebles dentro de muros:", inWall);
let cl = 0;
const closets = furnitureOf("P2").filter((f) => f.kind === "closet" || f.kind === "counter" || f.kind === "wc" || f.kind === "basin" || f.kind === "washer" || f.kind === "fridge");
for (const r of SHOWROOM_208_210_BLOCKERS) for (const f of closets) if (r.x0 < f.x1 - 0.01 && r.x1 > f.x0 + 0.01 && r.y0 < f.y1 - 0.01 && r.y1 > f.y0 + 0.01) { cl++; console.log("  choca con", f.kind, JSON.stringify(r)); }
console.log("muebles sobre clósets/mesones/aparatos:", cl);
