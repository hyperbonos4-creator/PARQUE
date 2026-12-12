import { chromium } from "playwright-core";
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto("http://127.0.0.1:4199/?calidad=alta", { waitUntil: "domcontentloaded", timeout: 180000 });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 180000 });
for (const [k, re] of [["a", "^P2@tile$"], ["b", "bathTile"]]) {
  await page.evaluate(([re]) => {
    window.__parque.setQuality("high"); window.__parque.towerCut("P2");
    window.__parque.cam(3.9, 4.2 + 1.0, 42.4, 4.0, 4.2, 44.3, 60);
    const { scene, renderer, camera } = window.__parque.three();
    scene.traverse((o) => { if (o.isMesh) { if (o.userData.__h) { o.visible = true; o.userData.__h = false; } if (new RegExp(re).test(o.name || "")) { o.visible = false; o.userData.__h = true; } } });
    renderer.render(scene, camera);
  }, [re]);
  await page.screenshot({ path: "/tmp/fix3/sala-" + k + ".png" });
}
await browser.close();
