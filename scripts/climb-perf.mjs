#!/usr/bin/env node
/**
 * Stair-climb hitch probe: walks (KeyW held, real tick loop) up a stair well from N1 to a target
 * floor, logging each frame's time, renderer.render() time, shader program count and level.
 *   npx vite preview --port 4190 --base ./ &   node scripts/climb-perf.mjs [url] [core] [toLevel] [down]
 */
import { chromium } from "playwright-core";
const url = process.argv[2] ?? "http://127.0.0.1:4190/";
const coreId = process.argv[3] ?? "east";
const toLevel = process.argv[4] ?? "P4";
const down = process.argv[5] === "down";
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: Number(process.env.W ?? 640), height: Number(process.env.H ?? 400) } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
const tLoad = Date.now();
await page.goto(url, { waitUntil: "load", timeout: 300000 });
console.error("load ms", Date.now() - tLoad);
await page.waitForFunction(() => window.__PARQUE_READY === true, null, { timeout: 600000 });
console.error("ready ms", Date.now() - tLoad);
await page.waitForTimeout(2000);
if (process.env.TIER) await page.evaluate((t) => window.__parque.setTier?.(t), Number(process.env.TIER));
const res = await page.evaluate(
  async ({ coreId, toLevel, down }) => {
    const P = window.__parque;
    const { renderer } = P.three();
    const c = P.cores().find((q) => q.id === coreId);
    const yA = (c.y0 + c.yd) / 2, yB = (c.yd + c.y1) / 2;
    const xa = c.x0 + 0.35, xb = c.x1 - 0.35;
    // up: lane A eastward, cross at the far landing, lane B westward, cross at the floor landing
    const up = [[xb, yA], [xb, yB], [xa, yB], [xa, yA]];
    const wps = down ? [[xa, yB], [xb, yB], [xb, yA], [xa, yA]] : up;
    if (down) P.walkAt(xa, yA, toLevel.h, Math.PI / 2); else P.walkAt(xa, yA, 0, Math.PI / 2);
    const w = P.walkRef();
    await new Promise((r) => setTimeout(r, 1500));
    const orig = renderer.render.bind(renderer);
    const frames = [];
    let rt = 0;
    renderer.render = (s, cam) => { const t = performance.now(); orig(s, cam); rt += performance.now() - t; };
    const known = new Set(renderer.info.programs.map((q) => q.id));
    const newProgs = [];
    let i = 0, after = 0, last = performance.now();
    const t0 = last;
    const target = down ? "N1" : toLevel.id;
    P.key("KeyW", true);
    await new Promise((resolve) => {
      const step = () => {
        const now = performance.now();
        const [tx, ty] = wps[i % 4];
        if (Math.hypot(tx - w.x, ty - w.y) < 0.25) i++;
        const [nx, ny] = wps[i % 4];
        w.yaw = Math.atan2(nx - w.x, ny - w.y);
        w.pitch = 0;
        frames.push({ t: +(now - t0).toFixed(0), dt: +(now - last).toFixed(1), render: +rt.toFixed(1), level: w.level, h: +P.feet().toFixed(2), programs: renderer.info.programs.length, x: +w.x.toFixed(2), y: +w.y.toFixed(2) });
        for (const q of renderer.info.programs) if (!known.has(q.id)) {
          known.add(q.id);
          const a = q.cacheKey.split(",");
          let best = null, bd = 1e9;
          for (const o of renderer.info.programs) { if (o === q) continue; const b = o.cacheKey.split(","); if (b.length !== a.length) continue; const d = a.filter((x, j) => x !== b[j]).length; if (d < bd) { bd = d; best = b; } }
          const diff = best ? a.map((x, j) => (x !== best[j] ? `${j}:${best[j]}->${x}` : null)).filter(Boolean).slice(0, 6) : ["len" + a.length];
          const lc = {};
          P.three().scene.traverseVisible((o) => { if (o.isLight) lc[o.type] = (lc[o.type] ?? 0) + 1; });
          newProgs.push({ lights: JSON.stringify(lc), level: w.level, h: +P.feet().toFixed(2), name: q.name, diff, refl: P.three().scene.getObjectByProperty("isReflector", true)?.visible });
        }
        rt = 0;
        last = now;
        if (w.level === target) after++;
        if (after > 15 || now - t0 > 400000 || i > 80) return resolve();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    P.key("KeyW", false);
    renderer.render = orig;
    return { frames, newProgs, startPrograms: renderer.info.programs.length };
  },
  { coreId, toLevel: { id: toLevel, h: { P2: 4.2, P3: 7.5, P4: 10.8, P5: 14.1, P6: 17.4, P7: 20.7 }[toLevel] ?? 10.8 }, down },
);
const f = res.frames.slice(2);
const med = [...f].map((q) => q.dt).sort((a, b) => a - b)[Math.floor(f.length / 2)];
const trans = [];
for (let k = 1; k < f.length; k++) if (f[k].level !== f[k - 1].level) trans.push({ from: f[k - 1].level, to: f[k].level, k });
const around = trans.map((tr) => {
  const win = f.slice(Math.max(0, tr.k - 3), tr.k + 6);
  return { ...tr, maxDt: Math.max(...win.map((q) => q.dt)), maxRender: Math.max(...win.map((q) => q.render)), programsBefore: f[Math.max(0, tr.k - 1)].programs, programsAfter: win.at(-1).programs };
});
const worst = [...f].sort((a, b) => b.dt - a.dt).slice(0, 5);
console.log(JSON.stringify({ core: coreId, down, frames: f.length, medianDt: med, programsStart: f[0]?.programs, programsEnd: f.at(-1)?.programs, endLevel: f.at(-1)?.level, endH: f.at(-1)?.h, transitions: around, worst, newPrograms: res.newProgs, errors }, null, 1));
await browser.close();
