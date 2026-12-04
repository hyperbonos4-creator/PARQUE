#!/usr/bin/env node
/**
 * Screenshots of the stairs and lifts (parq-escalera-*, parq-ascensor-*):
 *   parq-escalera-<core>-<L>.png   inside each stair well on every level (walk mode)
 *   parq-escalera-<core>-puerta-N1.png   the door from the plazoleta side (signage)
 *   parq-ascensor-N1-rellano.png   landing at Nivel 1 (doors, indicators, call buttons)
 *   parq-ascensor-cabina-panel.png inside car A: panel and on-screen panel
 *   parq-ascensor-viaje.png        car A travelling down (indicator)
 *   parq-ascensor-llegada-S3.png   car A arriving at S3, doors opening
 *
 *   node scripts/shots-vertical.mjs [http://127.0.0.1:4178/] [outDir]
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:4178/";
// Fixed "alta" quality: under SwiftShader the auto ladder would step down (fewer shadows, no
// reflection) in the middle of the captures.
const pageUrl = url + (url.includes("?") ? "&" : "?") + "calidad=alta";
const out = (process.argv[3] ?? "/workspace/parque-shots") + "/";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const errors = [];
const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(pageUrl, { waitUntil: "load" });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 240000 });
await page.waitForTimeout(1500);
await page.addStyleTag({ content: "#brand,#rail,#side,#tools,#levelBadge,#legend,#tour,#lockHint,#panel,#caption,#perf,#approx,#tags,#menuBtn,#doorHint{display:none!important}" });
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const shot = async (name, wait = 2500) => {
  if (only && !only.test(name)) return;
  await page.waitForTimeout(wait);
  await page.screenshot({ path: out + name });
  console.log("wrote", out + name);
};
const H = (fn, ...a) => page.evaluate(([f, args]) => window.__parque[f](...args), [fn, a]);
const cores = {
  comun: { x0: 11.651, n0: 12.7, n7: 14.8, x1: 15.801, y0: 27.729, yd: 28.929, y1: 30.129, door: "fire-1", out: [10.6, 28.23] },
  emergencia: { x0: 21.156, n0: 22.158, n7: 24.258, x1: 25.256, y0: 21.459, yd: 22.659, y1: 23.859, door: "fire-2", out: [20.2, 21.96] },
};
for (const [name, c] of Object.entries(cores)) {
  for (const L of ["N1", "S1", "S2", "S3"]) {
    // floor landing on the door side, looking along the flights (down flight B on the right / up flight A)
    const x = c.x0 + 0.4;
    const y = (c.y0 + c.yd) / 2 + 0.1;
    const tx = c.x1 - 0.3;
    const ty = L === "S3" ? (c.y0 + c.yd) / 2 : c.y1 - 0.3;
    await H("walkLevel", L, x, y, Math.atan2(tx - x, ty - y), L === "S3" ? 0.05 : -0.32);
    await shot(`parq-escalera-${name}-${L}.png`);
  }
  await H("walkLevel", "N1", c.x0 - (name === "comun" ? 1.85 : 3.2), c.out[1] + 0.25, Math.PI / 2 - 0.12, 0.1);
  await shot(`parq-escalera-${name}-puerta-N1.png`);
}
// lifts
await H("walkLevel", "N1", 18.25, 32.6, Math.PI, 0.02);
await shot("parq-ascensor-N1-rellano.png");
await H("walkLevel", "N1", 17.21, 31.3, Math.PI, 0);
await H("pressE");
await H("advance", 2.5);
await page.evaluate(() => {
  const p = window.__parque;
  for (let i = 0; i < 12; i++) p.simulate(1, 0, 0.2, Math.PI);
});
const inCar = await page.evaluate(() => ({ ...window.__parque.position(), h: window.__parque.feet() }));
console.log("in car", JSON.stringify(inCar));
await H("walkLevel", "N1", 16.75, 28.75, Math.atan2(18.13 - 16.75, 29.62 - 28.75), -0.12);
await H("liftPress", 0, "S3");
await H("advance", 0.2);
await shot("parq-ascensor-cabina-panel.png", 1500);
await H("advance", 4.5);
await H("walkLevel", "S2", 17.2, 28.6, 0, -0.05);
await shot("parq-ascensor-viaje.png", 800);
// arrival at S3 seen from the S3 lobby: send car A back up, then call it from S3
await H("advance", 15);
await H("liftPress", 0, "N1");
await H("advance", 14);
await H("walkLevel", "S3", 17.6, 33.2, Math.PI - 0.12, 0.0);
await H("liftPress", 0, "S3");
for (let i = 0; i < 40; i++) {
  const l = (await H("lifts"))[0];
  if (l.at === "S3" && l.door > 0.55) break;
  await H("advance", 0.25);
}
console.log("arrival", JSON.stringify((await H("lifts"))[0]));
await shot("parq-ascensor-llegada-S3.png", 600);
console.log("errors", JSON.stringify(errors));
await browser.close();
