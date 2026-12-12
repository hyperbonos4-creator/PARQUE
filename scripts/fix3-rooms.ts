import { APTS_P2, P2_DOORS } from "../src/aptosP2.ts";
import { plan } from "../src/torre.ts";
const p = plan("P2");
const pat = new RegExp(process.argv[2] ?? "ropas");
const apts = (process.argv[3] ?? "205,206,207,208,209,210").split(",");
let o = "@@\n";
for (const a of APTS_P2) {
  if (!apts.includes(a.id)) continue;
  for (const r of a.rooms) {
    if (!pat.test(r.name)) continue;
    const xs = r.ring.map((q) => q[0]), ys = r.ring.map((q) => q[1]);
    const bb = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
    o += a.id + " " + r.name + " bb " + [bb.x0, bb.y0, bb.x1, bb.y1].map((v) => v.toFixed(3)).join(",") + " ring " + r.ring.map((q) => q[0].toFixed(3) + "," + q[1].toFixed(3)).join(" ") + "\n";
    for (const w of [...p.windows, ...p.glazing]) if (w.x0 < bb.x1 + 0.3 && w.x1 > bb.x0 - 0.3 && w.y0 < bb.y1 + 0.3 && w.y1 > bb.y0 - 0.3) o += "   win " + [w.x0, w.y0, w.x1, w.y1].map((v) => v.toFixed(3)).join(",") + " axis " + (w as any).axis + "\n";
    for (const d of P2_DOORS) if (d.apt === a.id) { const s = JSON.stringify(d); if (s.includes(r.name)) o += "   door " + s.slice(0, 300) + "\n"; }
  }
}
process.stdout.write(o);
