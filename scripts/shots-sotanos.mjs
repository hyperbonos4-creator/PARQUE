#!/usr/bin/env node
/**
 * Screenshots of the basements S1–S3 (parq-*):
 *   - parq-<L>-aereo.png       cutaway of each level from above (Nivel 1 and the levels above hidden)
 *   - parq-<L>-planta.png      exact orthographic top view, 40 px/m over x -1..29, y -1..46
 *   - parq-<L>-calle.png       walk mode on the rear street in front of the opening
 *   - parq-<L>-rampa.png       walk mode on the ramp (half way)
 *   - parq-<L>-interior.png    walk mode inside the level, just past the rolling door
 * then scripts/overlay-sotanos.py puts the plan sheet next to / over each parq-<L>-planta.png.
 *
 *   npm run build && npx vite preview --port 4178 &
 *   node scripts/shots-sotanos.mjs [http://127.0.0.1:4178/] [outDir]
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:4178/";
// Fixed "alta" quality: under SwiftShader the auto ladder would step down (fewer shadows, no
// reflection) in the middle of the captures.
const pageUrl = url + (url.includes("?") ? "&" : "?") + "calidad=alta";
const out = (process.argv[3] ?? "/workspace/parque-shots") + "/";
mkdirSync(out, { recursive: true });
const D = 44.389;
const PX = 40; // px per metre of the top views
const TOP = [-1, -1, 29, 46];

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
const shot = async (name, wait = 2500) => {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: out + name });
  console.log("wrote", out + name);
};
const levels = await page.evaluate(() => ["S1", "S2", "S3"]);
const ramps = { S1: [17.256, 21.256, 39.889], S2: [6.329, 10.329, 39.889], S3: [1.459, 5.029, 39.888] };
for (const L of levels) {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.evaluate((id) => window.__parque.preset(`sotano-${id}`), L);
  await shot(`parq-${L}-aereo.png`, 3500);
  await page.setViewportSize({ width: (TOP[2] - TOP[0]) * PX, height: (TOP[3] - TOP[1]) * PX });
  await page.evaluate(([id, b]) => window.__parque.topView(id, ...b), [L, TOP]);
  await shot(`parq-${L}-planta.png`, 3500);
  await page.setViewportSize({ width: 1400, height: 900 });
  const [x0, x1, y0] = ramps[L];
  const mx = (x0 + x1) / 2;
  await page.evaluate(([x, y]) => window.__parque.walkLevel("N1", x, y, Math.PI, -0.12), [mx, D + 5.5]);
  await shot(`parq-${L}-calle.png`);
  // walk in with the same physics as the keys (collisions, ground, level switch)
  const r = await page.evaluate(() => window.__parque.simulate(1, 0, 4.5, Math.PI));
  console.log(L, "calle → nivel", JSON.stringify({ x: +r.x.toFixed(2), y: +r.y.toFixed(2), level: r.level, ground: +r.ground.toFixed(2) }));
  await page.evaluate(([id, x, y]) => window.__parque.walkLevel(id, x, y, Math.PI, -0.1), [L, mx, (y0 + D) / 2 + 0.6]);
  await shot(`parq-${L}-rampa.png`);
  await page.evaluate(([id, x, y]) => window.__parque.walkLevel(id, x, y, Math.PI, -0.04), [L, mx, y0 - 2.2]);
  await shot(`parq-${L}-interior.png`);
}
console.log("errors", JSON.stringify(errors));
await browser.close();
