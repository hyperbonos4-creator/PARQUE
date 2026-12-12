/** Encuadres de verificación (fix2). node scripts/fix2-shots.mjs <url> <outdir> <poses.json> [force] */
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { chromium } from "playwright-core";
const url = process.argv[2] ?? "http://127.0.0.1:4199/";
const out = process.argv[3] ?? "/tmp/fix2";
const poses = JSON.parse(readFileSync(process.argv[4] ?? "/tmp/fix2-poses.json", "utf8"));
const only = process.argv[5] ? new RegExp(process.argv[5]) : null;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(url + (url.includes("?") ? "&" : "?") + "calidad=alta", { waitUntil: "domcontentloaded", timeout: 180000 });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 180000 });
await page.evaluate(() => { window.__parque.setQuality("high"); window.__parque.towerCut("P2"); });
for (const p of poses) {
  if (only && !only.test(p.file)) continue;
  await page.evaluate((q) => {
    for (const d of q.open ?? []) window.__parque.openDoor(d, true);
    window.__parque.cam(q.px, q.ph, q.py, q.tx, q.th, q.ty, q.fov);
    const amounts = window.__parque.doorAmounts();
    const { scene, renderer, camera } = window.__parque.three();
    scene.traverse((o) => { if (o.userData?.doorId && o.userData.leafSign != null) { const amt = amounts[o.userData.doorId] ?? 0; o.rotation.y = (o.userData.baseYaw ?? 0) - o.userData.leafSign * amt * (o.userData.swing ?? Math.PI / 2); } });
    renderer.render(scene, camera);
  }, p);
  await page.screenshot({ path: out + "/" + p.file + ".png", timeout: 90000, animations: "disabled" });
  process.stdout.write(p.file + " ");
}
console.log("\nconsole errors:", errors.length, errors.slice(0, 5).join(" | "));
await browser.close();
