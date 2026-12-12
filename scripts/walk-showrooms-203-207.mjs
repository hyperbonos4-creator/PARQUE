// Corredizas 203–205, luces, errores y capturas del showroom 203–207 (headless Chrome).
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
const url = process.argv[2], base = process.argv[3];
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
async function open(u) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(u + "?calidad=alta&debug=0", { waitUntil: "load", timeout: 240000 });
  await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 180000 });
  return { page, errors };
}
const lights = (page) => page.evaluate(() => { let n = 0; window.__parque.three().scene.traverse((o) => { if (o.isLight) n++; }); return n; });
if (base) { const b = await open(base); console.log("luces base", await lights(b.page)); await b.page.close(); }
const { page, errors } = await open(url);
console.log("luces nuevas", await lights(page));
const conv = await page.evaluate(() => { const P = window.__parque; const r = []; for (const yaw of [0, Math.PI / 2]) { P.walkLevel("P2", 17.21, 31.15, yaw); const a = P.position(); const s = P.simulate(1, 0, 0.4, yaw); r.push([s.x - a.x, s.y - a.y]); } return r; });
const n0 = conv.map(([x, y]) => { const L = Math.hypot(x, y) || 1; return [x / L, y / L]; });
const yawFor = (dx, dy) => { let best = 0, bd = -9; const L = Math.hypot(dx, dy); for (let k = 0; k < 360; k++) { const t = (k * Math.PI) / 180; const fx = Math.cos(t) * n0[0][0] + Math.sin(t) * n0[1][0], fy = Math.cos(t) * n0[0][1] + Math.sin(t) * n0[1][1]; const d = (fx * dx + fy * dy) / L; if (d > bd) { bd = d; best = t; } } return best; };
const sliders = [["203", 12.798, 15.399], ["204", 7.338, 9.939], ["205", 2.547, 4.948]];
let ok = 0;
for (const [apt, x0, x1] of sliders) {
  const split = x0 + (x1 - x0) / 2, sx = (split + x1) / 2 + 0.1, yaw = yawFor(0, 1);
  const r = await page.evaluate(({ id, sx, yaw }) => {
    const P = window.__parque;
    P.openDoor(id, false); P.advance(1.2); P.walkLevel("P2", sx, 43.75, yaw); const a = P.simulate(1, 0, 2.5, yaw);
    P.openDoor(id, true); P.advance(1.5); P.walkLevel("P2", sx, 43.75, yaw); const b = P.simulate(1, 0, 2.5, yaw);
    // y de regreso adentro con la hoja abierta
    const back = P.simulate(-1, 0, 2.5, yaw);
    const amt = P.doorAmounts()[id];
    P.openDoor(id, false); P.advance(1.2);
    return { closedY: a.y, openY: b.y, backY: back.y, amt };
  }, { id: "P2-balcon-" + apt, sx, yaw });
  const pass = r.closedY < 44.2 && r.openY > 44.55 && r.backY < 44.2;
  if (pass) ok++;
  console.log((pass ? "OK   " : "FAIL ") + "Apto " + apt + " · Balcón: cerrada y=" + r.closedY.toFixed(2) + " abierta y=" + r.openY.toFixed(2) + " regreso y=" + r.backY.toFixed(2) + " estado=" + JSON.stringify(r.amt));
}
console.log("corredizas ok", ok, "/", sliders.length);
mkdirSync("/workspace/PARQUE-entrega/ui", { recursive: true });
const shots = [
  ["showroom-203", 12.45, 41.75, 1, 1.1, -0.12],
  ["showroom-205", 4.75, 40.0, -0.45, 1, -0.16],
  ["showroom-206", 9.55, 28.75, -1, 0.25, -0.12],
  ["showroom-207", 9.55, 22.25, -1, 0.3, -0.12],
  ["showroom-205-hab", 3.9, 36.3, -1, -0.8, -0.12],
  ["showroom-207-hab", 6.95, 20.25, 1, -0.6, -0.15],
];
for (const [f, x, y, dx, dy, pitch] of shots) {
  await page.evaluate(({ x, y, yaw, pitch }) => { window.__parque.walkLevel("P2", x, y, yaw, pitch); window.__parque.advance(0.05); }, { x, y, yaw: yawFor(dx, dy), pitch });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/workspace/PARQUE-entrega/ui/" + f + ".png", timeout: 120000 });
}
console.log("errores", errors.length, JSON.stringify(errors.slice(0, 6)));
await browser.close();
