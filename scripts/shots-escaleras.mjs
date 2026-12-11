#!/usr/bin/env node
/**
 * Stair railing checks (Luisa 11-dic-2026): first-person captures at 1.65 m eye height looking into
 * both stair wells from the open door, floor by floor.
 *   node scripts/shots-escaleras.mjs http://127.0.0.1:4301/ /workspace/PARQUE-entrega/ui fix-escaleras
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:4178/";
const out = process.argv[3] ?? "/workspace/PARQUE-entrega/ui";
const prefix = process.argv[4] ?? "fix-escaleras";
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
mkdirSync(out, { recursive: true });
const E = { x0: 21.156, yDoorN1: 21.96, yDoorP2: 21.93, yDoorT: 23.38 };
const C = { x0: 11.651, yDoorN1: 28.23, yDoorP2: 28.2 };
// [file, level, feetH, x, y, yaw, pitch, door to open]
const east = (f, lv, h, y, door, dx = 1.2, pitch = -0.12, yaw = Math.PI / 2) => [f, lv, h, E.x0 - dx, y, yaw, pitch, door];
const core = (f, lv, h, y, door, dx = 1.2, pitch = -0.12, yaw = Math.PI / 2) => [f, lv, h, C.x0 - dx, y, yaw, pitch, door];
const poses = [
  east("emergencia-N1", "N1", 0, E.yDoorN1, "fire-2"),
  east("emergencia-N1-cerca", "N1", 0, E.yDoorN1, "fire-2", 0.4, -0.3),
  east("emergencia-P2", "P2", 4.2, E.yDoorP2, "P2-fire-2", 0.05),
  east("emergencia-P2-cerca", "P2", 4.2, E.yDoorP2, "P2-fire-2", -0.45, -0.3),
  east("emergencia-P3", "P3", 7.5, E.yDoorT, "P3-fire-2", 0.05),
  east("emergencia-P3-cerca", "P3", 7.5, E.yDoorT, "P3-fire-2", -0.45, -0.3),
  east("emergencia-P5", "P5", 14.1, E.yDoorT, "P5-fire-2", 0.05),
  east("emergencia-S1", "S1", -3, E.yDoorN1, "S1-fire-2"),
  east("emergencia-S2", "S2", -6, E.yDoorN1, "S2-fire-2"),
  core("comun-N1", "N1", 0, C.yDoorN1, "fire-1"),
  core("comun-N1-cerca", "N1", 0, C.yDoorN1, "fire-1", 0.4, -0.3),
  core("comun-P2", "P2", 4.2, C.yDoorP2, "", 0.05),
  core("comun-P2-cerca", "P2", 4.2, C.yDoorP2, "", -0.45, -0.3),
  core("comun-P3", "P3", 7.5, 29.65, "", 0.05),
  core("comun-S1", "S1", -3, C.yDoorN1, "S1-fire-1"),
];
// side views across the well (standing on a tread of flight B, looking at the profile of the other flight) and top-down at N1
const Re = 4.2 / 23;
const sideE = (f, lv, h, x, pitch = -0.12) => [f, lv, h, x, 23.61, Math.PI, pitch, ""];
const sideC = (f, lv, h, x, pitch = -0.12) => [f, lv, h, x, 29.88, Math.PI, pitch, ""];
poses.push(
  sideE("emergencia-lado-N1-P2", "N1", 16 * Re, 24.258 - 1.0, -0.65),
  sideE("emergencia-lado-S1-N1", "S1", -3 + 13 * 0.1875, 24.258 - 1.2),
  sideE("emergencia-lado-P2-P3", "P2", 4.2 + 13 * (3.3 / 16), 24.258 - 1.2),
  sideE("emergencia-lado-P3-P4", "P3", 7.5 + 13 * (3.3 / 16), 24.258 - 1.2),
  // Piso 2 arrival: from lane B at the top of the N1 -> P2 flight looking east/down, and from lane A looking across the level guard
  ["emergencia-P2-llegada", "P2", 4.2, 21.6, 23.2, Math.PI / 2 - 0.15, -0.5, ""],
  ["emergencia-P2-llegada-lado", "P2", 4.2, 21.86, 21.75, 0.35, -0.2, ""],
  ["emergencia-P2-eje", "P2", 4.2, 21.27, 22.2, Math.PI / 2, -0.2, ""],
  ["comun-P2-llegada", "P2", 4.2, 12.1, 29.5, Math.PI / 2 - 0.15, -0.5, ""],
  ["comun-P2-llegada-lado", "P2", 4.2, 12.35, 27.95, 0.35, -0.2, ""],
  ["emergencia-arriba-N1", "N1", Re, 21.95, 22.2, Math.PI / 2, -1.0, ""],
  ["emergencia-arriba-S1", "S1", -3, 22.0, 22.2, Math.PI / 2, -1.0, ""],
  sideC("comun-lado-N1-P2", "N1", 16 * Re, 14.8 - 1.0, -0.65),
  sideC("comun-lado-S1-N1", "S1", -3 + 13 * 0.1875, 14.8 - 1.2),
  ["comun-arriba-N1", "N1", Re, 12.4, 28.4, Math.PI / 2, -1.0, ""],
);
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(url + (url.includes("?") ? "&" : "?") + "calidad=alta&debug=0", { waitUntil: "load", timeout: 300000 });
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 300000 });
await page.evaluate(() => window.__parque.setQuality("high"));
await page.addStyleTag({ content: "#brand,#rail,#side,#tools,#levelBadge,#legend,#tour,#lockHint,#panel,#caption,#perf,#approx,#tags,#menuBtn,#doorHint{display:none!important}" });
await page.waitForTimeout(500);
for (const [file, level, h, x, y, yaw, pitch, door] of poses) {
  if (only && !only.test(file)) continue;
  await page.evaluate(([level, h, x, y, yaw, pitch, door]) => {
    const P = window.__parque;
    P.walkH(level, x, y, h, yaw, pitch);
    if (door) P.openDoor(door, true);
  }, [level, h, x, y, yaw, pitch, door]);
  await page.evaluate(() => window.__parque.advance(0.1));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/${prefix}-${file}.png`, timeout: 120000, animations: "disabled" });
  if (door) await page.evaluate((id) => window.__parque.openDoor(id, false), door);
  console.log("wrote", `${out}/${prefix}-${file}.png`);
}
console.log("errors", errors.slice(0, 5));
await browser.close();
