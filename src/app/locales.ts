/** Locales 101–118: floating tags over the plan (occlusion + no overlap) and the info panel. */
import * as THREE from "three";
import geom from "../data/nivel1.geometry.json" with { type: "json" };
import { pointInRing } from "../collision.ts";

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
  // nearer tags win.
  //
  // Performance (Luisa 11-dic-2026, 3 fps on an RTX 4070 Ti): the occluders used to be every
  // opaque mesh of the scene with mesh.visible set (2 425 meshes, 1,81 M triangles: the hidden
  // P2–P7 interiors, the showrooms' botanical plants, the basements…) and 18 unindexed rays
  // were cast against them every 250 ms (85–146 ms stalls, 4×/s). The tags are N1 storefronts
  // at 1,9 m: only the Nivel 1 architecture (walls, frames, canopies, door leaves outside the
  // level-* groups) can hide them. Each cycle also re-checks the effective visibility (object
  // and every ancestor), tests a few tags at a time and does nothing while the camera is still.
  const tagRay = new THREE.Raycaster();
  const OCCLUDER_MAT = /^(stucco|brick|mortar|concrete|creamConcrete|castConcrete|stone|voussoir|frame|frameBlack|canopy|tile|hpl|panelGray|steelBrush|steelFire|oakDoor|wood|woodDark|lacquer|metal|dark)$/;
  let occluders: THREE.Mesh[] = [];
  let occluderTris = 0;
  const effectivelyVisible = (o: THREE.Object3D | null) => {
    for (let q = o; q; q = q.parent) if (!q.visible) return false;
    return true;
  };
  function refreshOccluders() {
    occluders = [];
    occluderTris = 0;
    const visit = (o: THREE.Object3D) => {
      // basements, tower floors (P2–P7, their interiors and details, roof), labels, guides
      if (/^level-|^labels$|^guides$|^floorReflector$/.test(o.name)) return;
      const m = o as THREE.Mesh;
      if (m.isMesh && !m.userData.roof) {
        const mat = m.material as THREE.Material;
        const matName = m.name.includes(":") ? m.name.split(":")[1] : m.name;
        if (!Array.isArray(mat) && !mat.transparent && OCCLUDER_MAT.test(matName)) {
          occluders.push(m);
          const g = m.geometry;
          occluderTris += (g.index ? g.index.count : g.attributes.position.count) / 3;
        }
      }
      for (const c of o.children) visit(c);
    };
    visit(scene);
  }
  // Static occluders go into a plan grid of world-space triangles (built once): a tag ray walks
  // only the cells it crosses and stops at the FIRST hit (Raycaster.intersectObjects tests every
  // triangle of the big merged meshes, which span the whole site, and sorts all hits). Moving
  // occluders (door leaves) are few and small: plain Raycaster on them.
  const CELL = 2;
  let tri = new Float32Array(0);
  let triMesh = new Uint16Array(0);
  let grid = new Map<number, number[]>();
  let dynamic: THREE.Mesh[] = [];
  let stamp = new Uint32Array(0);
  let stampN = 0;
  const cellKey = (i: number, j: number) => (i + 512) * 1024 + (j + 512);
  function buildIndex() {
    dynamic = occluders.filter((m) => m.userData.doorId);
    const fixed = occluders.filter((m) => !m.userData.doorId);
    let n = 0;
    for (const m of fixed) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    tri = new Float32Array(n * 9);
    triMesh = new Uint16Array(n);
    stamp = new Uint32Array(n);
    grid = new Map();
    const v = new THREE.Vector3();
    let t = 0;
    fixed.forEach((m, mi) => {
      m.updateWorldMatrix(true, false);
      const pos = m.geometry.attributes.position;
      const idx = m.geometry.index;
      const count = idx ? idx.count : pos.count;
      for (let k = 0; k < count; k += 3, t++) {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let c = 0; c < 3; c++) {
          v.fromBufferAttribute(pos, idx ? idx.getX(k + c) : k + c).applyMatrix4(m.matrixWorld);
          tri[t * 9 + c * 3] = v.x;
          tri[t * 9 + c * 3 + 1] = v.y;
          tri[t * 9 + c * 3 + 2] = v.z;
          x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z);
        }
        triMesh[t] = mi;
        for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
          for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
            const key = cellKey(i, j);
            const list = grid.get(key);
            if (list) list.push(t);
            else grid.set(key, [t]);
          }
      }
    });
    fixedMeshes = fixed;
  }
  let fixedMeshes: THREE.Mesh[] = [];
  let fixedVisible: boolean[] = [];
  /** Möller–Trumbore, both faces, hit strictly inside (0, far). */
  function rayHitsTri(t: number, o: THREE.Vector3, d: THREE.Vector3, far: number) {
    const b = t * 9;
    const e1x = tri[b + 3] - tri[b], e1y = tri[b + 4] - tri[b + 1], e1z = tri[b + 5] - tri[b + 2];
    const e2x = tri[b + 6] - tri[b], e2y = tri[b + 7] - tri[b + 1], e2z = tri[b + 8] - tri[b + 2];
    const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-10) return false;
    const inv = 1 / det;
    const sx = o.x - tri[b], sy = o.y - tri[b + 1], sz = o.z - tri[b + 2];
    const u = (sx * px + sy * py + sz * pz) * inv;
    if (u < 0 || u > 1) return false;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
    const w = (d.x * qx + d.y * qy + d.z * qz) * inv;
    if (w < 0 || u + w > 1) return false;
    const dist = (e2x * qx + e2y * qy + e2z * qz) * inv;
    return dist > 0 && dist < far;
  }
  /** Any visible occluder between o and o + d·far (d normalized)? */
  function blocked(o: THREE.Vector3, d: THREE.Vector3, far: number) {
    if (++stampN === 0xffffffff) { stamp.fill(0); stampN = 1; }
    // walk the plan cells along the segment (half-cell steps cover every crossed cell)
    const steps = Math.ceil(far / (CELL * 0.5)) + 1;
    let pi = NaN, pj = NaN;
    for (let s = 0; s <= steps; s++) {
      const l = Math.min(far, (s * far) / steps);
      const x = o.x + d.x * l, z = o.z + d.z * l;
      const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
      for (let di = -1; di <= 1; di++)
        for (let dj = -1; dj <= 1; dj++) {
          const i = ci + di, j = cj + dj;
          // neighbours only at the first step or when the cell changed (diagonal crossings)
          if ((di || dj) && i === pi && j === pj) continue;
          const list = grid.get(cellKey(i, j));
          if (!list) continue;
          for (const t of list) {
            if (stamp[t] === stampN) continue;
            stamp[t] = stampN;
            if (fixedVisible[triMesh[t]] && rayHitsTri(t, o, d, far)) return true;
          }
        }
      pi = ci; pj = cj;
    }
    if (dynamic.length) {
      const live = dynamic.filter(effectivelyVisible);
      if (live.length) {
        tagRay.set(o, d);
        tagRay.far = far;
        if (tagRay.intersectObjects(live, false).length) return true;
      }
    }
    return false;
  }
  /** Tags tested per occlusion cycle (18 tags: a full sweep in 3 cycles). */
  const TAGS_PER_CYCLE = 6;
  const OCCLUSION_MS = 200;
  let lastOcclusion = 0;
  let cursor = 0;
  /** Tags still to test since the camera last moved (0 = sweep complete, camera still). */
  let pending = 0;
  /** A still camera still re-sweeps now and then (a door leaf or the roof may have changed). */
  const RESWEEP_MS = 1500;
  let lastSweepStart = 0;
  const lastPos = new THREE.Vector3(Infinity, 0, 0);
  const lastQuat = new THREE.Quaternion();
  const tagHidden = new Set<HTMLButtonElement>();
  const dir = new THREE.Vector3();
  let lastSweepMs = 0;
  function testTag(t: (typeof tagEls)[number]) {
    const dist = persp.position.distanceTo(t.pos);
    dir.copy(t.pos).sub(persp.position).normalize();
    if (blocked(persp.position, dir, Math.max(0.01, dist - 0.3))) tagHidden.add(t.el);
    else tagHidden.delete(t.el);
  }
  function syncVisibility() {
    if (!occluders.length) {
      refreshOccluders();
      buildIndex();
    }
    fixedVisible = fixedMeshes.map(effectivelyVisible);
  }
  function updateOcclusion(now: number) {
    // camera moved or turned since the last check: re-test every tag (spread over cycles)
    if (lastPos.distanceToSquared(persp.position) > 1e-6 || 1 - Math.abs(lastQuat.dot(persp.quaternion)) > 1e-7) {
      lastPos.copy(persp.position);
      lastQuat.copy(persp.quaternion);
      pending = tagEls.length;
    } else if (!pending && now - lastSweepStart > RESWEEP_MS) pending = tagEls.length;
    if (pending === tagEls.length) lastSweepStart = now;
    if (!pending || now - lastOcclusion < OCCLUSION_MS) return;
    lastOcclusion = now;
    // Aerial views read the tags as an overview; only eye-level views test occlusion.
    if (persp.position.y > 7) {
      tagHidden.clear();
      pending = 0;
      return;
    }
    const t0 = performance.now();
    syncVisibility();
    const n = Math.min(TAGS_PER_CYCLE, pending);
    for (let i = 0; i < n; i++) {
      testTag(tagEls[cursor % tagEls.length]);
      cursor = (cursor + 1) % tagEls.length;
    }
    pending -= n;
    lastSweepMs = performance.now() - t0;
  }
  /** Occluder set and the cost of one occlusion cycle (headless checks, scripts). */
  function occluderStats() {
    syncVisibility();
    const live = occluders.filter(effectivelyVisible);
    const t0 = performance.now();
    for (const t of tagEls) testTag(t);
    const fullSweepMs = performance.now() - t0;
    // reference: the same sweep with Raycaster.intersectObjects over the same meshes
    const r0 = performance.now();
    let refHidden = 0;
    let mismatch = 0;
    for (const t of tagEls) {
      const dist = persp.position.distanceTo(t.pos);
      dir.copy(t.pos).sub(persp.position).normalize();
      tagRay.set(persp.position, dir);
      tagRay.far = Math.max(0.01, dist - 0.3);
      const hid = tagRay.intersectObjects(live, false).length > 0;
      if (hid) refHidden++;
      if (hid !== tagHidden.has(t.el)) mismatch++;
    }
    const raycasterSweepMs = performance.now() - r0;
    let liveTris = 0;
    for (const m of live) liveTris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    return { meshes: occluders.length, tris: Math.round(occluderTris), liveMeshes: live.length, liveTris: Math.round(liveTris), fullSweepMs: +fullSweepMs.toFixed(2), raycasterSweepMs: +raycasterSweepMs.toFixed(2), hidden: tagHidden.size, refHidden, mismatch, gridCells: grid.size, dynamic: dynamic.length, lastCycleMs: +lastSweepMs.toFixed(2) };
  }
  function updateTags() {
    const show = canShow() && (tagsChk?.checked ?? true);
    if (tagsEl) tagsEl.style.display = show ? "" : "none";
    if (!show) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    updateOcclusion(performance.now());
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
  return { openPanel, closePanel, updateTags, tagEls, occluderStats };
}
