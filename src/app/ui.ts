/**
 * Interfaz del visor (index.html): riel de iconos y panel bajo demanda, secciones plegables,
 * selector Visualizar / Recorrer, indicador de modo y de nivel, pantalla completa, leyenda,
 * fps de depuración, minimapa y la interfaz que se retira sola durante el recorrido.
 * main.ts conserva la cámara y la escena; aquí sólo hay DOM.
 */
import { LEVEL_BY_ID } from "../parking.ts";
import { FLOOR_Z, isTower, type FloorId } from "../vertical.ts";
import { $ } from "./dom.ts";
import { fmtN, type Preset } from "./presets.ts";

export type Level = FloorId;

export type UiApi = {
  presets: Preset[];
  /** Apply a preset with a transition (camera glide or a short fade). */
  go: (p: Preset) => void;
  mode: () => "orbit" | "walk";
  setMode: (m: "orbit" | "walk") => void;
  enterWalk: () => void;
  /** Level the camera is on: the walker's level, the cutaway or Nivel 1. */
  level: () => Level;
  /** Go to a level: its lift lobby when walking, its cutaway (or the general view) in Visualizar. */
  goLevel: (l: Level) => void;
  /** Glide over a shop and open its ficha. */
  goLocal: (id: string) => void;
  locales: Array<{ id: string; label: string }>;
};

/**
 * Levels of the navigator, top to bottom: the six floors of apartments (torre, AR_03–AR_05),
 * Nivel 1 and the three sótanos. `tower` floors are drawn narrower in the section icon.
 */
export const NAV_LEVELS: Array<{ id: Level | null; name: string; z?: number; future?: boolean; tower?: boolean }> = [
  ...([7, 6, 5, 4, 3, 2] as const).map((n) => ({ id: `P${n}` as Level, name: `Piso ${n}`, z: FLOOR_Z[`P${n}` as Level], tower: true })),
  { id: "N1", name: "Nivel 1", z: 0 },
  { id: "S1", name: "Sótano 1", z: -3 },
  { id: "S2", name: "Sótano 2", z: -6 },
  { id: "S3", name: "Sótano 3", z: -9 },
];

/** Points of interest of "Ir a…" (preset ids). */
const POI = [
  ["acceso", "Ingreso por el parque"],
  ["plazoleta", "Plazuela"],
  ["banos", "Baños"],
  ["escalera-comun", "Escalera común"],
  ["tunel-puertas", "Túnel · puerta a distancia"],
  ["escalera-emergencia", "Escalera de emergencia"],
  ["ascensor", "Ascensores"],
  ["posterior", "Calle posterior y accesos a sótanos"],
] as const;

const body = document.body;

export function levelName(l: Level) {
  if (l === "N1") return { name: "Nivel 1", n: "N +0.00" };
  if (isTower(l)) return { name: `Piso ${l.slice(1)}`, n: fmtN(FLOOR_Z[l]).replace(/^N/, "N ") };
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

  // ---------------------------------------------------------------- level navigator
  const navEl = $<HTMLElement>("#levelNav");
  const lvButtons = new Map<Level, HTMLButtonElement>();
  const sectRects = new Map<Level, SVGRectElement>();
  if (navEl) {
    const list = document.createElement("div");
    list.className = "lv";
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", "Niveles");
    for (const l of NAV_LEVELS) {
      if (!l.id) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.level = l.id;
      b.innerHTML = `${l.name} <span>${levelName(l.id).n}</span>`;
      const id = l.id;
      b.addEventListener("click", () => {
        api.goLevel(id);
        afterPick();
      });
      lvButtons.set(id, b);
      list.appendChild(b);
    }
    // small building section: future floors dashed, ground line at N+0.00
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "sect");
    svg.setAttribute("viewBox", "0 0 64 176");
    svg.setAttribute("aria-hidden", "true");
    let y = 4;
    for (const l of NAV_LEVELS) {
      const h = l.future ? 11 : l.tower ? 12 : l.id === "N1" ? 22 : 18;
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("x", l.future || l.tower ? "14" : "8");
      r.setAttribute("width", l.future || l.tower ? "36" : "48");
      r.setAttribute("y", String(y));
      r.setAttribute("height", String(h - 2));
      r.setAttribute("rx", "1.5");
      r.setAttribute("fill", l.future ? "none" : "rgba(255,255,255,0.10)");
      r.setAttribute("stroke", l.future ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.28)");
      if (l.future) r.setAttribute("stroke-dasharray", "2 2");
      svg.appendChild(r);
      if (l.id) {
        const id = l.id;
        r.style.cursor = "pointer";
        r.addEventListener("click", () => api.goLevel(id));
        sectRects.set(id, r);
      }
      y += h;
      if (l.id === "N1") {
        const g = document.createElementNS(NS, "line");
        g.setAttribute("x1", "0");
        g.setAttribute("x2", "64");
        g.setAttribute("y1", String(y - 1));
        g.setAttribute("y2", String(y - 1));
        g.setAttribute("stroke", "#8fc7a8");
        g.setAttribute("stroke-width", "1.2");
        svg.appendChild(g);
        y += 2;
      }
    }
    navEl.append(list, svg);
  }
  function markLevel(lv: Level) {
    for (const [id, b] of lvButtons) {
      b.classList.toggle("cur", id === lv);
      b.setAttribute("aria-current", id === lv ? "true" : "false");
    }
    for (const [id, r] of sectRects) {
      r.setAttribute("fill", id === lv ? "rgba(217,164,124,0.85)" : "rgba(255,255,255,0.10)");
      r.setAttribute("stroke", id === lv ? "#ecd2b4" : "rgba(255,255,255,0.28)");
    }
  }

  // ---------------------------------------------------------------- Ir a…
  const poiEl = $<HTMLElement>("#poi");
  if (poiEl) {
    const list = document.createElement("div");
    list.className = "list";
    for (const [id, label] of POI) {
      const p = api.presets.find((q) => q.id === id);
      if (!p) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.textContent = label;
      b.addEventListener("click", () => {
        api.go(p);
        afterPick();
      });
      list.appendChild(b);
    }
    const row = document.createElement("label");
    row.className = "fld";
    row.innerHTML = `<span>Local</span>`;
    const sel = document.createElement("select");
    sel.id = "poiLocal";
    sel.innerHTML = `<option value="">Elegir un local…</option>` + api.locales.map((r) => `<option value="${r.id}">${r.label}</option>`).join("");
    sel.addEventListener("change", () => {
      if (!sel.value) return;
      api.goLocal(sel.value);
      sel.value = "";
      afterPick();
    });
    row.appendChild(sel);
    poiEl.append(list, row);
  }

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
      markLevel(lv);
    }
    const idle = mode === "walk" && (document.pointerLockElement !== null || performance.now() - lastActive > 3000);
    if (idle !== body.classList.contains("idle")) body.classList.toggle("idle", idle);
  }

  return { update, setSide, sideOpen, toggleMini, wake };
}
