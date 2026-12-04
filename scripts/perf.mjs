#!/usr/bin/env node
/**
 * Headless performance probe: draw calls, triangles and frame time of the main views.
 *
 *   npm run build && npx vite preview --port 4178 &
 *   node scripts/perf.mjs [http://127.0.0.1:4178/] [out.json]
 *
 * Chrome + SwiftShader (CPU rendering): the frame times are only comparable between runs on
 * the same machine; draw calls and triangles are exact (renderer.info, shadow and reflection
 * passes included). Query string extras (e.g. "?calidad=rapida") can go in the URL.
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:4178/";
const outFile = process.argv[3];
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: Number(process.env.DPR ?? 1) });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(url, { waitUntil: "load" });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 240000 });
await page.waitForTimeout(1500);
// Same conditions as before the quality ladder existed: tier 1 (old "auto": shadows 2048²,
// reflection 0.7×) pinned, so the auto ladder does not step down during the measurement.
await page.evaluate(() => window.__parque.setTier?.(1));
const views = [
  ["general", () => window.__parque.preset("general")],
  ["parque", () => window.__parque.preset("parque")],
  ["plazoleta", () => window.__parque.preset("plazoleta")],
  ["posterior", () => window.__parque.preset("posterior")],
  ["recorrido-plazuela", () => window.__parque.walkTo(13.2, 13.2, 0.15)],
  ["recorrido-S2", () => window.__parque.walkLevel("S2", 14, 20, 0)],
];
const result = {};
for (const [name, fn] of views) {
  await page.evaluate(fn);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => window.__parque.bench(8));
  // worst case (only where the hook exists): shadow map redrawn every frame, e.g. a door swinging
  const worst = await page.evaluate(() => (window.__parque.quality ? window.__parque.bench(8, true) : null));
  result[name] = worst ? { ...r, shadowRedraw: { ms: worst.ms, calls: worst.calls, triangles: worst.triangles } } : r;
  console.log(name.padEnd(20), JSON.stringify(result[name]));
}
// Tiers of the quality ladder on the overview (where available), at the device pixel ratio
// passed as DPR=… (default 1; DPR=2 approximates a phone/retina screen).
if (await page.evaluate(() => Boolean(window.__parque.setTier))) {
  result.tiers = {};
  await page.evaluate(() => window.__parque.preset("general"));
  for (let t = 0; t <= 4; t++) {
    const label = await page.evaluate((n) => window.__parque.setTier(n), t);
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => window.__parque.bench(6));
    result.tiers[label] = r;
    console.log(`tier ${label}`.padEnd(20), JSON.stringify(r));
  }
}
if (outFile) writeFileSync(outFile, JSON.stringify(result, null, 2));
if (errors.length) console.error("page errors:", errors);
await browser.close();
