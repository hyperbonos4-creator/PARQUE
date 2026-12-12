
import { readFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
const url = process.argv[2];
const doors = JSON.parse(readFileSync("/tmp/p2doors.json", "utf8"));
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(url + "?calidad=alta&debug=0", { waitUntil: "load", timeout: 240000 });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 180000 });
// yaw convention: displacement for yaw 0 and pi/2 at the lobby
const conv = await page.evaluate(() => {
  const P = window.__parque; const r = [];
  for (const yaw of [0, Math.PI / 2]) { P.walkLevel("P2", 17.21, 31.15, yaw); const a = P.position(); const s = P.simulate(1, 0, 0.4, yaw); r.push([s.x - a.x, s.y - a.y]); }
  return r;
});
console.log("conv", JSON.stringify(conv));
// yaw for direction (dx,dy): forward(yaw) = cos(yaw)*f0 + sin(yaw)*f90 ; solve numerically
const n0 = conv.map(([x, y]) => { const L = Math.hypot(x, y) || 1; return [x / L, y / L]; });
const yawFor = (dx, dy) => { let best = 0, bd = -9; for (let k = 0; k < 360; k++) { const t = (k * Math.PI) / 180; const fx = Math.cos(t) * n0[0][0] + Math.sin(t) * n0[1][0], fy = Math.cos(t) * n0[0][1] + Math.sin(t) * n0[1][1]; const d = fx * dx + fy * dy; if (d > bd) { bd = d; best = t; } } return best; };
const res = [];
for (const d of doors) {
  const [cx, cy] = d.c, [nx, ny] = d.n;
  // start on the hinge-free side opposite to the swing (corridor for entries), walk through
  const st = d.label.includes("Baño") && !d.entry ? 0.5 : 0.75; const sx = cx - nx * st, sy = cy - ny * st, yaw = yawFor(nx, ny);
  const r = await page.evaluate(({ id, sx, sy, yaw, nx, ny, cx, cy }) => {
    const P = window.__parque;
    P.openDoor(id, false); P.advance(0.8); P.walkLevel("P2", sx, sy, yaw); const a = P.simulate(1, 0, 2.0, yaw);
    const closedPass = (a.x - cx) * nx + (a.y - cy) * ny;
    P.openDoor(id, true); P.advance(0.8); P.walkLevel("P2", sx, sy, yaw); const b = P.simulate(1, 0, 2.0, yaw);
    const openPass = (b.x - cx) * nx + (b.y - cy) * ny;
    P.openDoor(id, false);
    return { closedPass, openPass };
  }, { id: d.id, sx, sy, yaw, nx, ny, cx, cy });
  res.push({ label: d.label, entry: d.entry, ...r, ok: r.closedPass < 0.05 && r.openPass > 0.3 });
}
for (const r of res) if (!r.ok || r.entry) console.log((r.ok ? "OK  " : "FAIL") + " " + r.label + " cerrada " + r.closedPass.toFixed(2) + " abierta " + r.openPass.toFixed(2));
console.log("doors", res.length, "ok", res.filter(r => r.ok).length);
mkdirSync("/workspace/PARQUE-entrega/ui", { recursive: true });
const shots = [
  ["fix-p2-204", 7.96, 32.5, 0, 1],
  ["fix-p2-205", 3.0, 39.0, 0, 1],
  ["fix-p2-208", 11.2, 1.2, 0, 1],
  ["fix-p2-210", 23.0, 1.4, 0, 1],
];
for (const [f, x, y, dx, dy] of shots) {
  await page.evaluate(({ x, y, yaw }) => { window.__parque.walkLevel("P2", x, y, yaw, -0.32); window.__parque.advance(0.05); }, { x, y, yaw: yawFor(dx, dy) });
  await page.waitForTimeout(300);
  await page.screenshot({ path: "/workspace/PARQUE-entrega/ui/" + f + ".png", timeout: 120000 });
}
console.log("errors", JSON.stringify(errors.slice(0, 6)));
await browser.close();
