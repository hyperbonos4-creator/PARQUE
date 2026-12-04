/** Locales 101–118: floating tags over the plan (occlusion + no overlap) and the info panel. */
import * as THREE from "three";
import geom from "../data/nivel1.geometry.json";
import { pointInRing } from "../collision";

export type Room = (typeof geom.rooms)[number];

export interface LocalesCtx {
  scene: THREE.Scene;
  persp: THREE.PerspectiveCamera;
  panel: HTMLElement | null;
  tagsEl: HTMLElement | null;
  tagsChk: HTMLInputElement | null;
  /** Tags are shown (orbit mode, perspective camera). */
  canShow: () => boolean;
  /** "Ver este local desde la planta". */
  goPlan: () => void;
}

export function createLocales(ctx: LocalesCtx) {
  const { scene, persp, panel, tagsEl, tagsChk, canShow, goPlan } = ctx;
  const fmt = (n: number) => n.toFixed(2).replace(".", ",");
  const tagEls: Array<{ el: HTMLButtonElement; room: Room; pos: THREE.Vector3 }> = [];
  let selected: Room | null = null;

  function frontageOf(room: Room) {
    const sides = new Set<string>();
    const ring = room.polygon;
    const near = (f: { x0: number; y0: number; x1: number; y1: number }) => {
      const cx = (f.x0 + f.x1) / 2;
      const cy = (f.y0 + f.y1) / 2;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((cx - a[0]) * dx + (cy - a[1]) * dy) / (dx * dx + dy * dy)));
        if (Math.hypot(cx - a[0] - t * dx, cy - a[1] - t * dy) < 0.4) return true;
      }
      return false;
    };
    for (const f of geom.fronts) {
      if (!near(f)) continue;
      sides.add(f.edge === "park" ? "parque" : f.edge === "rear" ? "calle posterior" : "pasaje / plazuela");
    }
    return [...sides];
  }

  function openPanel(room: Room) {
    if (!panel) return;
    selected = room;
    tagEls.forEach((t) => t.el.classList.toggle("sel", t.room === room));
    const fr = frontageOf(room);
    const cols = geom.columns.filter((c) => pointInRing((c[0] + c[2]) / 2, (c[1] + c[3]) / 2, room.polygon)).length;
    panel.innerHTML = `
      <button type="button" class="x" aria-label="Cerrar ficha">×</button>
      <h2>Local ${room.id}</h2>
      <div class="chips"><span class="chip">${room.agro ? "Agropecuaria" : "Comercial"}</span><span class="chip ok">Nivel 1 · N+0.00</span></div>
      <dl>
        <dt>Área rotulada</dt><dd>${fmt(room.area)} m²</dd>
        <dt>Área del polígono</dt><dd>${fmt(room.measured)} m²</dd>
        <dt>Vitrina hacia</dt><dd>${fr.length ? fr.join(", ") : "—"}</dd>
        <dt>Columnas dentro</dt><dd>${cols}</dd>
        <dt>Altura libre</dt><dd>${fmt(geom.levels.soffit)} m</dd>
      </dl>
      <p>Polígono de área del DWG (capa PS-ARQ-ÁREAS). La altura libre usa una losa supuesta de ${fmt(geom.levels.slabThickness)} m.</p>
      <button type="button" class="btn w" id="goRoom">Ver este local desde la planta</button>`;
    panel.classList.add("show");
    document.body.classList.add("panel-open");
    panel.querySelector<HTMLButtonElement>(".x")?.addEventListener("click", closePanel);
    panel.querySelector<HTMLButtonElement>("#goRoom")?.addEventListener("click", () => goPlan());
    panel.querySelector<HTMLButtonElement>(".x")?.focus({ preventScroll: true });
  }
  function closePanel() {
    selected = null;
    panel?.classList.remove("show");
    document.body.classList.remove("panel-open");
    tagEls.forEach((t) => t.el.classList.remove("sel"));
  }

  for (const room of geom.rooms) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = `tag${room.agro ? " agro" : ""}`;
    el.innerHTML = `<i></i><span>${room.id}</span><em>${fmt(room.area)} m²</em>`;
    el.setAttribute("aria-label", `Local ${room.id}, ${fmt(room.area)} metros cuadrados`);
    el.addEventListener("click", () => (selected === room ? closePanel() : openPanel(room)));
    tagsEl?.appendChild(el);
    tagEls.push({ el, room, pos: new THREE.Vector3(room.label[0], 1.9, -room.label[1]) });
  }

  const proj = new THREE.Vector3();
  // Tags hide behind opaque walls (glass and the slab do not count) and never overlap:
  // nearer tags win. Occlusion is re-tested a few times a second, not every frame.
  const tagRay = new THREE.Raycaster();
  let occluders: THREE.Object3D[] = [];
  let lastOcclusion = 0;
  const tagHidden = new Set<HTMLButtonElement>();
  function refreshOccluders() {
    occluders = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.userData.roof || !m.visible || m.name === "glow") return;
      const mat = m.material as THREE.Material;
      if (Array.isArray(mat) || mat.transparent) return;
      occluders.push(m);
    });
  }
  function updateTags() {
    const show = canShow() && (tagsChk?.checked ?? true);
    if (tagsEl) tagsEl.style.display = show ? "" : "none";
    if (!show) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const now = performance.now();
    if (now - lastOcclusion > 250) {
      lastOcclusion = now;
      if (!occluders.length) refreshOccluders();
      tagHidden.clear();
      // Aerial views read the tags as an overview; only eye-level views test occlusion.
      const aerial = persp.position.y > 7;
      const dir = new THREE.Vector3();
      for (const t of aerial ? [] : tagEls) {
        const dist = persp.position.distanceTo(t.pos);
        dir.copy(t.pos).sub(persp.position).normalize();
        tagRay.set(persp.position, dir);
        tagRay.far = dist - 0.3;
        if (tagRay.intersectObjects(occluders, false).length) tagHidden.add(t.el);
      }
    }
    const order = tagEls
      .map((t) => ({ t, d: persp.position.distanceTo(t.pos) }))
      .sort((a, b) => a.d - b.d);
    const placed: Array<[number, number]> = [];
    for (const { t, d } of order) {
      proj.copy(t.pos).project(persp);
      let visible = proj.z < 1 && Math.abs(proj.x) < 1.05 && Math.abs(proj.y) < 1.05 && d < 75 && !tagHidden.has(t.el);
      const sx = ((proj.x + 1) / 2) * w;
      const sy = ((1 - proj.y) / 2) * h;
      if (visible && placed.some(([px, py]) => Math.abs(px - sx) < 52 && Math.abs(py - sy) < 24)) visible = false;
      if (visible) placed.push([sx, sy]);
      t.el.style.display = visible ? "" : "none";
      if (visible) t.el.style.transform = `translate(${sx}px, ${sy}px)`;
    }
  }
  return { openPanel, closePanel, updateTags, tagEls };
}
