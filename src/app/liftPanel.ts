/** Lift UI: arrival chime, on-screen car panel (keys 1–7, 8 9 0) and the 3D button handler. */
import { FLOORS, LIFT_BUTTONS, type FloorId, type LiftSim } from "../vertical.ts";
import { LIFT_KEYS, applyLanding } from "./liftAim.ts";
import type { buildLifts } from "../scene/circulacion/liftScene.ts";

export interface LiftPanelCtx {
  lifts: LiftSim[];
  liftView: ReturnType<typeof buildLifts>;
  isWalking: () => boolean;
  /** Lift car the walker stands in (null outside). */
  carAt: () => LiftSim | null;
  walkX: () => number;
}

export function createLiftPanel(ctx: LiftPanelCtx) {
  const { lifts, liftView, isWalking, carAt, walkX } = ctx;
  let chimeCtx: AudioContext | null = null;
  /** Arrival gong (two soft tones), only after a user gesture. */
  function chime() {
    try {
      chimeCtx ??= new AudioContext();
      const t0 = chimeCtx.currentTime;
      for (const [f, dt] of [[880, 0], [698.5, 0.28]] as const) {
        const o = chimeCtx.createOscillator();
        const g = chimeCtx.createGain();
        o.frequency.value = f;
        o.type = "sine";
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(0.18, t0 + dt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.9);
        o.connect(g).connect(chimeCtx.destination);
        o.start(t0 + dt);
        o.stop(t0 + dt + 1);
      }
    } catch {
      /* no audio */
    }
  }
  for (const l of lifts) l.onArrive = () => {
    if (isWalking() && (carAt() === l || Math.abs(walkX() - l.car.cx) < 3)) chime();
  };
  function liftButton(d: { lift: number; floor?: FloorId; action?: string; disabled?: boolean }) {
    const l = lifts[d.lift];
    if (!l) return;
    if (d.disabled) {
      flashLiftNote("Botón sin parada");
      return;
    }
    if (d.action === "landing") applyLanding(l, d.floor as FloorId);
    else if (d.action === "open") l.open();
    else if (d.action === "close") l.close();
    else if (d.floor) l.press(d.floor);
    liftView.refresh();
  }
  const keyOf = (f: FloorId) => Object.entries(LIFT_KEYS).find(([, v]) => v === f)?.[0] ?? "";
  // On-screen panel while inside a car (same buttons as the car panel; keys 1–4).
  const liftPanel = document.createElement("div");
  liftPanel.id = "liftPanel";
  liftPanel.hidden = true;
  liftPanel.innerHTML = `<b>Ascensor</b><span class="lp-disp"></span><div class="lp-grid">${LIFT_BUTTONS.map((q) => `<button data-floor="${q.floor ?? ""}" ${q.floor ? "" : "disabled"}>${q.label}${q.floor && /^S/.test(q.floor) ? `<small>${keyOf(q.floor)}</small>` : ""}</button>`).join("")}<button data-act="open">◀▶</button><button data-act="close">▶◀</button></div><em class="lp-note"></em>`;
  document.body.appendChild(liftPanel);
  const lpStyle = document.createElement("style");
  lpStyle.textContent = `#liftPanel{position:fixed;right:16px;top:50%;transform:translateY(-50%);z-index:30;background:rgba(24,27,31,.88);color:#fff;border-radius:12px;padding:10px 12px;font:600 13px system-ui,sans-serif;display:flex;flex-direction:column;gap:6px;align-items:center;box-shadow:0 6px 24px rgba(0,0,0,.35)}#liftPanel[hidden]{display:none}#liftPanel .lp-disp{font:700 26px system-ui;color:#ffb000;min-width:70px;text-align:center;background:#0b0d10;border-radius:6px;padding:2px 8px}#liftPanel .lp-grid{display:grid;grid-template-columns:repeat(2,48px);gap:6px}#liftPanel button{position:relative;height:44px;border-radius:50%;border:3px solid #d9dde1;background:#2a2e33;color:#fff;font:700 15px system-ui;cursor:pointer}#liftPanel button.lit{border-color:#ffb000;color:#ffb000}#liftPanel button:disabled{opacity:.35;cursor:not-allowed}#liftPanel small{position:absolute;right:-4px;bottom:-4px;font:600 10px system-ui;background:#555;border-radius:4px;padding:0 3px;color:#fff}#liftPanel .lp-note{font:500 11px system-ui;color:#ccc;max-width:120px;text-align:center;min-height:12px}`;
  document.head.appendChild(lpStyle);
  let noteTimer = 0;
  function flashLiftNote(t: string) {
    const n = liftPanel.querySelector<HTMLElement>(".lp-note");
    if (n) n.textContent = t;
    noteTimer = 3;
  }
  liftPanel.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest("button");
    const car = carAt();
    if (!b || !car) return;
    const i = lifts.indexOf(car);
    if (b.dataset.act) liftButton({ lift: i, action: b.dataset.act });
    else if (b.dataset.floor) liftButton({ lift: i, floor: b.dataset.floor as FloorId });
  });
  function updateLiftPanel() {
    const car = isWalking() ? carAt() : null;
    liftPanel.hidden = !car;
    if (noteTimer > 0) {
      noteTimer -= 0.016;
      if (noteTimer <= 0) {
        const n = liftPanel.querySelector<HTMLElement>(".lp-note");
        if (n) n.textContent = "";
      }
    }
    if (!car) return;
    const disp = liftPanel.querySelector<HTMLElement>(".lp-disp");
    const f = FLOORS.find((q) => q.id === car.nearest())!;
    const txt = `${car.dir > 0 ? "▲ " : car.dir < 0 ? "▼ " : ""}${f.label}`;
    if (disp && disp.textContent !== txt) disp.textContent = txt;
    liftPanel.querySelectorAll<HTMLButtonElement>("button[data-floor]").forEach((b) => {
      const fl = b.dataset.floor as FloorId;
      b.classList.toggle("lit", Boolean(fl) && car.lit(fl));
    });
  }
  return { liftButton, updateLiftPanel };
}
