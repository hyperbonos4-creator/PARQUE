/**
 * Interfaz del visor (index.html): riel de iconos y panel bajo demanda, secciones plegables,
 * selector Visualizar / Recorrer, indicador de modo y de nivel, pantalla completa, leyenda,
 * fps de depuración, minimapa y la interfaz que se retira sola durante el recorrido.
 * main.ts conserva la cámara y la escena; aquí sólo hay DOM.
 */
import type { LevelId } from "../parking.ts";
import { LEVEL_BY_ID } from "../parking.ts";
import { $ } from "./dom.ts";
import { fmtN, type Preset } from "./presets.ts";

export type Level = "N1" | LevelId;

export type UiApi = {
  presets: Preset[];
  /** Apply a preset with a transition (camera glide or a short fade). */
  go: (p: Preset) => void;
  mode: () => "orbit" | "walk";
  setMode: (m: "orbit" | "walk") => void;
  enterWalk: () => void;
  /** Level the camera is on: the walker's level, the cutaway or Nivel 1. */
  level: () => Level;
};

const body = document.body;

export function levelName(l: Level) {
  if (l === "N1") return { name: "Nivel 1", n: "N +0.00" };
  const L = LEVEL_BY_ID[l];
  return { name: L.label, n: fmtN(L.z).replace(/^N/, "N ") };
}

export function createUi(api: UiApi) {
  const side = $<HTMLElement>("#side");
  const menuBtn = $<HTMLButtonElement>("#menuBtn");
  const railMenu = $<HTMLButtonElement>("#railMenu");
  const params = new URLSearchParams(location.search);

  // ---------------------------------------------------------------- panel and rail
  function setSide(open: boolean, focus = true) {
    body.classList.toggle("side-open", open);
    menuBtn?.setAttribute("aria-expanded", String(open));
    railMenu?.setAttribute("aria-expanded", String(open));
    if (open && focus) side?.querySelector<HTMLElement>("summary, button")?.focus({ preventScroll: true });
  }
  const sideOpen = () => body.classList.contains("side-open");
  menuBtn?.addEventListener("click", () => setSide(!sideOpen()));
  railMenu?.addEventListener("click", () => setSide(!sideOpen()));
  $<HTMLButtonElement>("#sideClose")?.addEventListener("click", () => setSide(false));
  document.querySelectorAll<HTMLButtonElement>("#rail [data-open]").forEach((b) =>
    b.addEventListener("click", () => {
      const sec = document.getElementById(b.dataset.open!) as HTMLDetailsElement | null;
      if (!sec) return;
      sec.open = true;
      setSide(true, false);
      sec.scrollIntoView({ block: "nearest" });
      sec.querySelector<HTMLElement>("summary")?.focus({ preventScroll: true });
    }),
  );
  $<HTMLButtonElement>("#railWalk")?.addEventListener("click", () => (api.mode() === "walk" ? api.setMode("orbit") : api.enterWalk()));
  /** On a phone the panel covers the view: close it after a choice. */
  const afterPick = () => {
    if (window.matchMedia("(max-width: 760px)").matches) setSide(false);
  };

  // ---------------------------------------------------------------- preset lists
  const lists: Record<string, HTMLElement | null> = {
    vistas: $("#presets"),
    plantas: $("#presetsPlantas"),
    circulacion: $("#presetsCirc"),
  };
  api.presets.forEach((p, i) => {
    const list = lists[p.group ?? "vistas"];
    if (p.hidden || !list) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn";
    b.dataset.id = p.id;
    b.setAttribute("aria-pressed", "false");
    b.textContent = p.label;
    if (i < 9) {
      // number keys select the first nine presets (main.ts keydown)
      const k = document.createElement("span");
      k.className = "k";
      k.setAttribute("aria-hidden", "true");
      k.textContent = String(i + 1);
      b.appendChild(k);
      b.setAttribute("aria-keyshortcuts", String(i + 1));
    }
    b.addEventListener("click", () => {
      api.go(p);
      afterPick();
    });
    list.appendChild(b);
  });

  // ---------------------------------------------------------------- floating tools
  const fsBtn = $<HTMLButtonElement>("#fsBtn");
  fsBtn?.addEventListener("click", () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  });
  if (!document.fullscreenEnabled && fsBtn) fsBtn.hidden = true;

  const legend = $<HTMLElement>("#legend");
  const legendChk = $<HTMLInputElement>("#tLegend");
  legendChk?.addEventListener("change", () => legend && (legend.hidden = !legendChk.checked));

  // fps: debug only (toggle in Ajustes or ?debug=1)
  const perf = $<HTMLElement>("#perf");
  const fpsChk = $<HTMLInputElement>("#tFps");
  if (params.has("debug") && fpsChk) fpsChk.checked = true;
  const syncFps = () => perf && (perf.hidden = !fpsChk?.checked);
  fpsChk?.addEventListener("change", syncFps);
  syncFps();

  // minimap while walking (toggle or M)
  const miniChk = $<HTMLInputElement>("#tMini");
  const syncMini = () => body.classList.toggle("no-mini", !(miniChk?.checked ?? true));
  miniChk?.addEventListener("change", syncMini);
  function toggleMini() {
    if (!miniChk) return;
    miniChk.checked = !miniChk.checked;
    syncMini();
  }

  // ---------------------------------------------------------------- walk: UI steps aside
  let lastActive = performance.now();
  const wake = () => {
    lastActive = performance.now();
    body.classList.remove("idle");
  };
  window.addEventListener("pointermove", () => {
    if (!document.pointerLockElement) wake();
  });
  window.addEventListener("pointerdown", wake);
  document.addEventListener("pointerlockchange", wake);

  // ---------------------------------------------------------------- per-frame state
  const chip = $<HTMLElement>("#modeChip span");
  const badge = $<HTMLElement>("#levelBadge");
  const railWalk = $<HTMLButtonElement>("#railWalk");
  let shown = "";
  function update() {
    const mode = api.mode();
    const lv = api.level();
    const key = `${mode}|${lv}`;
    if (key !== shown) {
      shown = key;
      if (chip) chip.textContent = mode === "walk" ? "Recorrer · a pie" : "Visualizar";
      const { name, n } = levelName(lv);
      if (badge) badge.innerHTML = `<b>${name}</b> · ${n}`;
      railWalk?.classList.toggle("on", mode === "walk");
      if (mode === "walk") setSide(false, false);
    }
    const idle = mode === "walk" && (document.pointerLockElement !== null || performance.now() - lastActive > 3000);
    if (idle !== body.classList.contains("idle")) body.classList.toggle("idle", idle);
  }

  return { update, setSide, sideOpen, toggleMini, wake };
}
