#!/usr/bin/env node
/**
 * Fingerprint of the built scene (refactor guard): for every mesh, its name, material type,
 * flags, world matrix and a checksum of its vertex positions / indices. Two builds with the same
 * fingerprint draw the same geometry.
 *
 *   npm run build && npx vite preview --port 4178 &
 *   node scripts/scene-hash.mjs [http://127.0.0.1:4178/] [out.json]
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:4178/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
await page.goto(url, { waitUntil: "load" });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 240000 });
const res = await page.evaluate(() => {
  const root = window.__parque.reflector.parent;
  root.updateMatrixWorld(true);
  const rows = [];
  const sum = (arr) => {
    let a = 0;
    let b = 0;
    for (let i = 0; i < arr.length; i++) {
      const v = Math.round(arr[i] * 1e4);
      a = (a + v) | 0;
      b = (b * 31 + v) | 0;
    }
    return `${a}:${b}`;
  };
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry;
    const pos = g.getAttribute("position");
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const path = [];
    for (let p = o; p; p = p.parent) path.unshift(p.name || p.type);
    rows.push([
      path.join("/"),
      mats.map((m) => `${m.type}|${m.color?.getHexString?.() ?? ""}|${m.transparent}|${m.side}`).join(","),
      `${o.castShadow}|${o.receiveShadow}|${o.visible}`,
      o.name === "jet" ? "animated" : sum(o.matrixWorld.elements), // the fountain jet pulses with time
      pos ? `${pos.count}:${sum(pos.array)}` : "-",
      g.index ? `${g.index.count}:${sum(g.index.array)}` : "-",
      o.isInstancedMesh ? `inst${o.count}:${sum(o.instanceMatrix.array)}` : "",
    ].join(" "));
  });
  rows.sort();
  return rows;
});
const out = process.argv[3];
if (out) writeFileSync(out, res.join("\n") + "\n");
console.log(`${res.length} meshes`);
await browser.close();
