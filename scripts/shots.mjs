#!/usr/bin/env node
/**
 * Headless screenshots of every predefined view.
 *
 *   npm run build && npx vite preview --port 4178 &
 *   npm i --no-save playwright-core
 *   node scripts/shots.mjs [http://127.0.0.1:4178/] [outDir]
 *
 * Uses Chrome/Chromium with SwiftShader (no GPU needed). Set CHROME=/path/to/chrome.
 */
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const url = process.argv[2] ?? "http://127.0.0.1:4178/";
// Fixed "alta" quality: under SwiftShader the auto ladder would step down (fewer shadows, no
// reflection) in the middle of the captures.
const pageUrl = url + (url.includes("?") ? "&" : "?") + "calidad=alta";
const out = process.argv[3] ?? join(root, "docs", "verificacion");
mkdirSync(out, { recursive: true });

const views = [
  ["01-fachada-parque", "parque"],
  ["02-calle-posterior", "posterior"],
  ["03-plazoleta", "plazoleta"],
  ["04-planta-nivel1", "planta"],
  ["05-corte-calles", "corte"],
  ["07-vista-general", "general"],
  ["08-ingreso-parque", "acceso"],
];

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const errors = [];
async function open(viewport, mobile = false) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(pageUrl, { waitUntil: "load" });
  await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  return page;
}

const page = await open({ width: 1600, height: 1000 });
for (const [file, id] of views) {
  await page.evaluate((v) => window.__parque.preset(v), id);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: join(out, `${file}.png`) });
  console.log("shot", file);
}

// Walk mode: Esc must return to orbit.
await page.evaluate(() => window.__parque.preset("plazoleta"));
await page.waitForTimeout(500);
const before = await page.evaluate(() => window.__parque.mode());
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
const after = await page.evaluate(() => window.__parque.mode());
console.log(`esc: ${before} -> ${after}`);
if (before !== "walk" || after !== "orbit") errors.push(`Esc did not exit walk mode (${before} -> ${after})`);

// Walk into the 101 shop front from the park andén: must stop at the glass.
await page.evaluate(() => window.__parque.walkTo(13.4, -1.2, 0));
await page.keyboard.down("KeyW");
await page.waitForTimeout(2500);
await page.keyboard.up("KeyW");
const p = await page.evaluate(() => window.__parque.position());
console.log(`walk into 101 front from y=-1.2: stopped at y=${p.y.toFixed(2)}`);
if (p.y > 0) errors.push(`walked through the 101 front to y=${p.y}`);

// Local panel.
await page.evaluate(() => window.__parque.preset("general"));
await page.evaluate(() => window.__parque.openLocal("101"));
await page.waitForTimeout(1200);
await page.screenshot({ path: join(out, "09-ficha-local.png") });
await page.close();

// Phone, walk mode with the joystick.
const phone = await open({ width: 390, height: 844 }, true);
await phone.evaluate(() => window.__parque.preset("acceso"));
await phone.waitForTimeout(2500);
await phone.screenshot({ path: join(out, "10-movil-recorrido.png") });
await phone.evaluate(() => window.__parque.preset("parque"));
await phone.waitForTimeout(2500);
await phone.screenshot({ path: join(out, "11-movil-fachada.png") });
await phone.close();

await browser.close();
if (errors.length) {
  console.error("errors:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("shots ok");
