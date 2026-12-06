/** Encuadres libres de alcobas, baños y cocinas. Lee /tmp/poses-cuartos.json */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:4178/";
const out = process.argv[3] ?? "docs/verificacion/recorrido-escaleras-piso1/cuartos";
const poses = JSON.parse(readFileSync(process.argv[4] ?? "/tmp/poses-cuartos.json", "utf8"));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(url + (url.includes("?") ? "&" : "?") + "calidad=alta", { waitUntil: "load" });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 120000 });
await page.evaluate(() => {
  window.__parque.setQuality("high");
  window.__parque.towerCut("P2");
});
for (const p of poses) {
  const dest = `${out}/${p.file}.png`;
  if (existsSync(dest)) {
    process.stdout.write(`(${p.file}) `);
    continue;
  }
  await page.evaluate((q) => {
    if (q.open) window.__parque.openDoor(q.open, true);
    window.__parque.cam(q.px, q.ph, q.py, q.tx, q.th, q.ty, q.fov);
    const amounts = window.__parque.doorAmounts();
    const { scene, renderer, camera } = window.__parque.three();
    scene.traverse((o) => {
      if (o.userData?.doorId && o.userData.leafSign != null) {
        const amt = amounts[o.userData.doorId] ?? 0;
        o.rotation.y = (o.userData.baseYaw ?? 0) - o.userData.leafSign * amt * (o.userData.swing ?? Math.PI / 2);
      }
    });
    renderer.render(scene, camera);
  }, p);
  await page.screenshot({ path: dest, timeout: 90000, animations: "disabled" });
  if (p.open) await page.evaluate((id) => window.__parque.openDoor(id, false), p.open);
  process.stdout.write(p.file + " ");
}
console.log("\ndone", poses.length);
await browser.close();
