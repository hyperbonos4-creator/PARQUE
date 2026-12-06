/**
 * Recorrido guiado: fachada → ingreso → locales → circulación → sótanos, con transiciones
 * suaves (las del menú: deslizamiento o fundido) y controles reproducir/pausa, anterior,
 * siguiente y terminar. Cualquier arrastre sobre la vista lo pausa.
 */
import { $ } from "./dom.ts";
import type { Preset } from "./presets.ts";

export const TOUR_STEPS: Array<{ id: string; title: string; secs?: number }> = [
  { id: "parque", title: "Fachada al parque" },
  { id: "render", title: "La fachada en oblicuo" },
  { id: "acceso", title: "Ingreso por el parque" },
  { id: "plazoleta", title: "Plazuela" },
  { id: "planta", title: "Locales del Nivel 1", secs: 8 },
  { id: "escalera-comun", title: "Circulación: escalera común" },
  { id: "tunel-puertas", title: "Puerta de apartamento a distancia" },
  { id: "ascensor", title: "Circulación: ascensores" },
  { id: "posterior", title: "Calle posterior y accesos a sótanos" },
  { id: "sotano-S1", title: "Sótano 1 · N −3.00" },
  { id: "sotano-S3", title: "Sótano 3 · N −9.00" },
];

const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
};

export function createTour(opts: { presets: Preset[]; go: (p: Preset) => void; canvas: HTMLElement; onEnd: () => void }) {
  const bar = $<HTMLElement>("#tour");
  const stepEl = $<HTMLElement>("#tourStep");
  const titleEl = $<HTMLElement>("#tourTitle");
  const playBtn = $<HTMLButtonElement>("#tourPlay");
  const prog = $<HTMLElement>("#tourBar");
  const steps = TOUR_STEPS.filter((s) => opts.presets.some((p) => p.id === s.id));
  let i = -1;
  let playing = false;
  let t = 0;
  let active = false;

  function show(k: number) {
    i = (k + steps.length) % steps.length;
    t = 0;
    const s = steps[i];
    opts.go(opts.presets.find((p) => p.id === s.id)!);
    if (stepEl) stepEl.textContent = `${i + 1}/${steps.length}`;
    if (titleEl) titleEl.textContent = s.title;
  }
  function setPlaying(on: boolean) {
    playing = on;
    if (playBtn) {
      playBtn.innerHTML = on ? ICON.pause : ICON.play;
      playBtn.setAttribute("aria-label", on ? "Pausa" : "Reproducir");
    }
  }
  function start() {
    active = true;
    if (bar) bar.hidden = false;
    document.body.classList.add("touring");
    setPlaying(true);
    show(0);
  }
  function stop() {
    if (!active) return;
    active = false;
    setPlaying(false);
    if (bar) bar.hidden = true;
    document.body.classList.remove("touring");
    opts.onEnd();
  }
  $<HTMLButtonElement>("#tourPrev")?.addEventListener("click", () => show(i - 1));
  $<HTMLButtonElement>("#tourNext")?.addEventListener("click", () => show(i + 1));
  $<HTMLButtonElement>("#tourEnd")?.addEventListener("click", stop);
  playBtn?.addEventListener("click", () => setPlaying(!playing));
  opts.canvas.addEventListener("pointerdown", () => active && setPlaying(false));

  /** Per frame: advance the timer (wall-clock, not the clamped frame step) and the progress bar. */
  let last = performance.now();
  function update() {
    const now = performance.now();
    const dt = Math.min(0.5, (now - last) / 1000);
    last = now;
    if (!active) return;
    const dur = steps[i]?.secs ?? 7;
    if (playing) t += dt;
    if (prog) prog.style.width = `${Math.min(100, (t / dur) * 100)}%`;
    if (playing && t >= dur) {
      if (i === steps.length - 1) stop();
      else show(i + 1);
    }
  }
  return { start, stop, update, isActive: () => active };
}
