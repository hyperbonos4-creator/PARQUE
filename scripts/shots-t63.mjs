#!/usr/bin/env node
// t63: capturas del Parque Principal de Cocorná (balcón, fachada desde la calle, aérea).
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
const url = (process.argv[2] ?? "http://127.0.0.1:4191/") + "?calidad=alta";
const out = process.argv[3] ?? "/workspace/parque-shots/t63";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(url, { waitUntil: "domcontentloaded", timeout: 180000 });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 180000 });
await page.waitForTimeout(1500);
const views = JSON.parse(process.env.VIEWS ?? "null") ?? [
  ["balcon-vista-parque", [17.5, 9.15, -0.55, 30, 4.0, -40, 70]],
  ["fachada-calle-adoquin", [24, 2.4, -36, 15, 8.5, 8, 62]],
  ["aerea-parque-completo", [-70, 75, -115, 22, 0, -22, 50]],
];
for (const [name, c] of views) {
  await page.evaluate((c) => window.__parque.cam(...c), c);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: join(out, name + ".png") });
  console.log("shot", name);
}
console.log("errors", JSON.stringify(errors.slice(0, 10)));
await browser.close();
