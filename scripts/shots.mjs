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
await page.keyboard.press("Escape");

// Interface (dic-2026): collapsed rail, open panel, level navigator, Recorrer HUD, guided tour,
// inspector. Wide desktop frame.
await page.setViewportSize({ width: 1600, height: 1000 });
await page.evaluate(() => window.__parque.preset("parque"));
await page.waitForTimeout(2500);
await page.screenshot({ path: join(out, "22-ui-panel-recogido.png") });
await page.click("#railMenu");
await page.waitForTimeout(3000); // CSS transitions advance per frame: slow under SwiftShader
await page.screenshot({ path: join(out, "23-ui-panel-abierto.png") });
await page.click("#secViews summary");
await page.click("#secLevels summary");
await page.click('#levelNav button[data-level="S1"]');
await page.waitForTimeout(3500);
await page.screenshot({ path: join(out, "24-ui-navegador-niveles.png") });
await page.click("#sideClose");
await page.evaluate(() => window.__parque.preset("plazoleta"));
await page.waitForTimeout(2500);
await page.mouse.move(800, 300);
await page.waitForTimeout(300);
await page.screenshot({ path: join(out, "25-ui-recorrer.png") });
await page.keyboard.press("Escape");
await page.evaluate(() => window.__parque.preset("render"));
await page.waitForTimeout(1500);
await page.click("#railTour");
await page.waitForTimeout(4000);
await page.screenshot({ path: join(out, "26-ui-recorrido-guiado.png") });
await page.click("#tourEnd");
await page.evaluate(() => window.__parque.preset("parque"));
await page.waitForTimeout(2000);
await page.mouse.click(1000, 470); // through the 102 shop window: opens its ficha
await page.waitForTimeout(1200);
const fichaTitle = await page.evaluate(() => document.querySelector("#panel h2")?.textContent ?? "");
console.log(`inspector: ${fichaTitle}`);
if (!/^Local /.test(fichaTitle)) errors.push(`inspector: a click on the shop window opened "${fichaTitle}"`);
await page.screenshot({ path: join(out, "27-ui-inspector.png") });
await page.close();

// Phone, walk mode with the joystick.
const phone = await open({ width: 390, height: 844 }, true);
await phone.evaluate(() => window.__parque.preset("acceso"));
await phone.waitForTimeout(2500);
await phone.screenshot({ path: join(out, "10-movil-recorrido.png") });
await phone.evaluate(() => window.__parque.preset("parque"));
await phone.waitForTimeout(2500);
await phone.screenshot({ path: join(out, "11-movil-fachada.png") });
await phone.click("#menuBtn");
await phone.waitForTimeout(3000);
await phone.screenshot({ path: join(out, "28-ui-movil-panel.png") });
await phone.close();

await browser.close();
if (errors.length) {
  console.error("errors:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("shots ok");
