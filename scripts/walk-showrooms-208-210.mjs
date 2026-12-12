// Corredizas 208–210, luces, errores y capturas del showroom 208–210 (headless Chrome).
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
const url = process.argv[2];
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(url + "?calidad=alta&debug=0", { waitUntil: "load", timeout: 240000 });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 180000 });
console.log("luces", await page.evaluate(() => { let n = 0; window.__parque.three().scene.traverse((o) => { if (o.isLight) n++; }); return n; }));
const conv = await page.evaluate(() => { const P = window.__parque; const r = []; for (const yaw of [0, Math.PI / 2]) { P.walkLevel("P2", 17.21, 31.15, yaw); const a = P.position(); const s = P.simulate(1, 0, 0.4, yaw); r.push([s.x - a.x, s.y - a.y]); } return r; });
const n0 = conv.map(([x, y]) => { const L = Math.hypot(x, y) || 1; return [x / L, y / L]; });
const yawFor = (dx, dy) => { let best = 0, bd = -9; const L = Math.hypot(dx, dy); for (let k = 0; k < 360; k++) { const t = (k * Math.PI) / 180; const fx = Math.cos(t) * n0[0][0] + Math.sin(t) * n0[1][0], fy = Math.cos(t) * n0[0][1] + Math.sin(t) * n0[1][1]; const d = (fx * dx + fy * dy) / L; if (d > bd) { bd = d; best = t; } } return best; };
const sliders = [["208", 11.298, 14.294], ["209", 17.213, 20.209], ["210", 22.11, 24.606]];
let ok = 0;
for (const [apt, x0, x1] of sliders) {
  const split = x0 + (x1 - x0) / 2, sx = (split + x1) / 2 + 0.1, yaw = yawFor(0, -1);
  const r = await page.evaluate(({ id, sx, yaw }) => {
    const P = window.__parque;
    P.openDoor(id, false); P.advance(1.2); P.walkLevel("P2", sx, 0.75, yaw); const a = P.simulate(1, 0, 2.5, yaw);
    P.openDoor(id, true); P.advance(1.5); P.walkLevel("P2", sx, 0.75, yaw); const b = P.simulate(1, 0, 2.5, yaw);
    const back = P.simulate(-1, 0, 2.5, yaw);
    const amt = P.doorAmounts()[id];
    P.openDoor(id, false); P.advance(1.2);
    return { closedY: a.y, openY: b.y, backY: back.y, amt };
  }, { id: "P2-balcon-" + apt, sx, yaw });
  const pass = r.closedY > 0.15 && r.openY < -0.4 && r.backY > 0.2;
  if (pass) ok++;
  console.log((pass ? "OK   " : "FAIL ") + "Apto " + apt + " · Balcón: cerrada y=" + r.closedY.toFixed(2) + " abierta y=" + r.openY.toFixed(2) + " regreso y=" + r.backY.toFixed(2) + " estado=" + JSON.stringify(r.amt));
}
console.log("corredizas ok", ok, "/", sliders.length);
mkdirSync("/workspace/PARQUE-entrega/ui", { recursive: true });
const shots = JSON.parse(process.argv[3] || "[]");
for (const [f, x, y, dx, dy, pitch] of shots) {
  await page.evaluate(({ x, y, yaw, pitch }) => { window.__parque.walkLevel("P2", x, y, yaw, pitch); window.__parque.advance(0.05); }, { x, y, yaw: yawFor(dx, dy), pitch });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/workspace/PARQUE-entrega/ui/" + f + ".png", timeout: 120000 });
}
console.log("errores", errors.length, JSON.stringify(errors.slice(0, 6)));
await browser.close();
