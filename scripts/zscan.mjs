#!/usr/bin/env node
/**
 * Z-fighting scan (t48): loads the built viewer headless and runs window.__parque.zscan(), which
 * takes every opaque mesh triangle in world space, buckets them by plane (normal 1e-3, offset
 * 1 mm) and clips same-plane, same-facing triangles of different materials in the same depth
 * layer (src/app/renderer.ts Z_LAYERS polygonOffset) against each other. Faces buried inside another solid
 * (a point 2 mm in front of them is inside a solid) are ignored. Fails when any material pair
 * overlaps by more than 0.01 m², or when anything in the stair meshes overlaps at all.
 *
 *   npm run build && npx vite preview --port 4195 &   then
 *   node scripts/zscan.mjs [http://127.0.0.1:4195/]
 */
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:4195/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
await page.goto(url, { waitUntil: "commit", timeout: 120000 });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 240000 });
const r = await page.evaluate(() => window.__parque.zscan(2e-4, 200));
await browser.close();
const rows = r.top.map((t) => ({ t, area: Number(/ ([\d.]+) m²/.exec(t)?.[1] ?? 0) }));
const bad = rows.filter((q) => q.area > 0.01 || /stair/i.test(q.t));
console.log(`zscan: ${r.tris} triángulos, ${r.pairs} pares coplanares probados, ${bad.length} solapes visibles (> 0,01 m² o en escaleras); residuo ${rows.length - bad.length} pares < 0,01 m²`);
for (const q of rows) console.log(`  ${q.area > 0.01 || /stair/i.test(q.t) ? "✗" : "·"} ${q.t}`);
process.exit(bad.length ? 1 : 0);
