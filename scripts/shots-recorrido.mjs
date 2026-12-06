/**
 * First-person captures of both stairs and piso 1 (P2).
 *   node scripts/shots-recorrido.mjs http://127.0.0.1:4178/ docs/verificacion/recorrido-escaleras-piso1/despues
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:4178/";
const out = process.argv[3] ?? "docs/verificacion/recorrido-escaleras-piso1/despues";
const pageUrl = url + (url.includes("?") ? "&" : "?") + "calidad=alta&debug=0";
mkdirSync(out, { recursive: true });
const poses = JSON.parse(readFileSync("/tmp/poses-recorrido.json", "utf8"));

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(pageUrl, { waitUntil: "load" });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 120000 });
await page.evaluate(() => window.__parque.setQuality("high"));
await page.waitForTimeout(400);

for (const p of poses) {
  if (existsSync(`${out}/${p.file}.png`)) {
    process.stdout.write(`(${p.file}) `);
    continue;
  }
  await page.evaluate((q) => {
    window.__parque.walkH(q.level, q.x, q.y, q.h, q.yaw, q.pitch);
    if (q.open) window.__parque.openDoor(q.open, true);
  }, p);
  await page.evaluate(() => window.__parque.advance(0.05));
  await page.waitForTimeout(180);
  await page.screenshot({ path: `${out}/${p.file}.png`, timeout: 90000, animations: "disabled" });
  if (p.open) await page.evaluate((id) => window.__parque.openDoor(id, false), p.open);
  process.stdout.write(p.file + " ");
}
console.log("\nerrors", errors.slice(0, 5));
await browser.close();
