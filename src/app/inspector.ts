/**
 * Inspector de elementos (Visualizar): un clic sin arrastre sobre el modelo muestra la ficha
 * de lo que hay bajo el puntero. Un local abre su ficha (app/locales.ts); una puerta, su
 * nombre y estado; cualquier otro elemento, su material, nivel, altura y posición en planta.
 */
import * as THREE from "three";
import geom from "../data/nivel1.geometry.json" with { type: "json" };
import { pointInRing } from "../collision.ts";
import { fmtN } from "./presets.ts";
import { apartmentAt, furnitureOf, roomAt, type FurnitureKind } from "../torre.ts";
import { FLOOR_Z, isTower, type TowerId } from "../vertical.ts";

const FURNITURE_NAMES: Record<FurnitureKind, string> = {
  wc: "Sanitario",
  basin: "Lavamanos",
  showerScreen: "División de ducha",
  shower: "Ducha",
  bed: "Cama",
  sofa: "Sofá",
  fridge: "Nevera",
  sink: "Lavaplatos",
  cooktop: "Estufa",
  washer: "Lavadora / secadora",
  chair: "Silla",
  armchair: "Poltrona",
  counter: "Mesón",
  vanity: "Mueble de lavamanos",
  closet: "Closet",
  table: "Mesa",
};

type Room = (typeof geom.rooms)[number];

/** Readable names of the scene materials (mesh name after the last ":"). */
const MATERIAL_NAMES: Record<string, string> = {
  stucco: "Revoque pintado rosa palo",
  brick: "Ladrillo tolete",
  brickRing: "Sardinel de ladrillo",
  voussoir: "Dovelas de ladrillo",
  glass: "Vidrio de vitrina",
  frame: "Carpintería bronce",
  frameBlack: "Carpintería / hierro negro",
  wood: "Madera",
  woodDark: "Madera oscura",
  zocalo: "Zócalo rústico",
  stone: "Piedra",
  concrete: "Concreto",
  castConcrete: "Concreto vaciado claro",
  andenTile: "Andén",
  paver: "Adoquín del andén",
  adoquin: "Adoquín de concreto (parque)",
  asphalt: "Asfalto",
  porcelain: "Porcelanato pulido",
  plaza: "Porcelanato de la plazuela",
  slabEdge: "Canto de losa",
  roof: "Losa N+4.20",
  parkFloor: "Piso de concreto pulido",
  parkSlab: "Losa de concreto",
  parkWall: "Muro de concreto",
  parkCol: "Columna",
  hazard: "Banda de seguridad",
  parkRamp: "Rampa vehicular",
  gateSteel: "Portón enrollable",
  steelFire: "Puerta cortafuego / acero",
  railRed: "Pasamanos de emergencia",
  steelBrush: "Acero cepillado",
  foliage: "Vegetación",
  foliageFlower: "Vegetación con flor",
  frond: "Palma",
  leafy: "Planta de hoja grande",
  jasmine: "Enredadera",
  soil: "Tierra de jardinera",
  matera: "Matera",
  grass: "Prado",
  water: "Agua de la fuente",
  lamp: "Luminaria",
  tile: "Piso de los apartamentos",
  medianera: "Medianera (pañete de cemento)",
  ceramic: "Porcelana sanitaria",
  lacquer: "Marco / mueble lacado",
  oakDoor: "Puerta de madera",
  oak: "Madera de roble",
  walnut: "Madera nogal",
  cushion: "Tapizado",
  rattan: "Ratán",
  chrome: "Grifería cromada",
  mirror: "Espejo",
  stainless: "Acero inoxidable",
  dark: "Superficie oscura",
};

export function createInspector(o: {
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  camera: () => THREE.Camera;
  enabled: () => boolean;
  panel: HTMLElement | null;
  openRoom: (r: Room) => void;
  closePanel: () => void;
  doorLabel: (id: string) => string | undefined;
  doorOpen: (id: string) => boolean;
}) {
  const ray = new THREE.Raycaster();
  let down: { x: number; y: number; t: number } | null = null;
  o.canvas.addEventListener("pointerdown", (e) => {
    down = e.button === 0 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
  });
  o.canvas.addEventListener("pointerup", (e) => {
    if (!down || !o.enabled()) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const quick = performance.now() - down.t < 450;
    down = null;
    if (moved > 4 || !quick) return;
    inspect(e.clientX, e.clientY);
  });

  function visible(obj: THREE.Object3D | null) {
    for (let q = obj; q; q = q.parent) if (!q.visible) return false;
    return true;
  }

  function inspect(cx: number, cy: number) {
    const r = o.canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), o.camera());
    // only what is drawn: hidden subtrees (P2–P7 interiors, basements…) are pruned before the
    // triangle tests instead of being intersected and filtered afterwards (1,8 M triangles)
    const drawn: THREE.Object3D[] = [];
    const collect = (q: THREE.Object3D) => {
      if (!q.visible) return;
      const m = q as THREE.Mesh;
      if (m.isMesh && m.name !== "floorReflector" && !/glow|wash|halo/.test(m.name)) drawn.push(m);
      for (const c of q.children) collect(c);
    };
    collect(o.scene);
    const hits = ray.intersectObjects(drawn, false).filter((h) => visible(h.object));
    // a shop window opens its shop; other glass and light cards are looked through
    for (const h of hits) {
      const shop = /(?:^|@)shop-(\d+)/.exec(h.object.name);
      const room = shop && geom.rooms.find((q) => q.id === shop[1]);
      if (room) return o.openRoom(room);
      if (!(h.object as THREE.Mesh & { material: THREE.Material }).material.transparent) break;
      // just behind the glass: inside a shop?
      const q = h.point.clone().addScaledVector(ray.ray.direction, 0.4);
      const behind = q.y > -0.2 && q.y < 4 && geom.rooms.find((rr) => pointInRing(q.x, -q.z, rr.polygon as [number, number][]));
      if (behind) return o.openRoom(behind);
    }
    const hit = hits.find((h) => !(h.object as THREE.Mesh & { material: THREE.Material }).material.transparent) ?? hits[0];
    if (!hit) return o.closePanel();
    const mesh = hit.object;
    const px = hit.point.x;
    const py = -hit.point.z;
    const h = hit.point.y;
    const doorId = mesh.userData.doorId as string | undefined;
    if (!doorId && h > -0.2 && h < 4.0) {
      const room = geom.rooms.find((q) => pointInRing(px, py, q.polygon as [number, number][]));
      if (room) return o.openRoom(room);
    }
    const name = mesh.name || "";
    const tw = /^(P[2-7])i?@/.exec(name);
    if (tw && isTower(tw[1]) && o.panel) return towerSheet(tw[1] as TowerId, name, px, py, h);
    const at = name.indexOf("@");
    const level = at > 0 ? name.slice(0, at) : h < -0.3 ? "Calle / exterior" : "Nivel 1";
    const key = name.slice(name.lastIndexOf(":") + 1);
    const part = (at > 0 ? name.slice(at + 1) : name).split(":")[0];
    const title = doorId ? (o.doorLabel(doorId) ?? `Puerta ${doorId}`) : (MATERIAL_NAMES[key] ?? (key || "Elemento"));
    const levelChip = /^S\d/.test(level) ? `Sótano ${level.slice(1, 2)}` : level;
    if (!o.panel) return;
    o.panel.innerHTML = `
      <button type="button" class="x" aria-label="Cerrar ficha">×</button>
      <h2>${title}</h2>
      <div class="chips"><span class="chip">${doorId ? "Puerta" : "Elemento"}</span><span class="chip ok">${levelChip}</span></div>
      <dl>
        ${doorId ? `<dt>Id</dt><dd>${doorId}</dd><dt>Estado</dt><dd>${o.doorOpen(doorId) ? "abierta" : "cerrada"}</dd>` : `<dt>Material</dt><dd>${key || "—"}</dd>${part && part !== key ? `<dt>Grupo</dt><dd>${part}</dd>` : ""}`}
        <dt>Altura del punto</dt><dd>${fmtN(h)}</dd>
        <dt>Planta (x, y)</dt><dd>${px.toFixed(2)} · ${py.toFixed(2)} m</dd>
      </dl>
      <p>${doorId ? "En Recorrer, E abre o cierra esta puerta." : "Clic en un local para ver su ficha; Esc cierra."}</p>`;
    o.panel.classList.add("show");
    document.body.classList.add("panel-open");
    o.panel.querySelector<HTMLButtonElement>(".x")?.addEventListener("click", o.closePanel);
  }
  /** Tower floors: the apartment (number, sheet area, space) or the common corridor, and the piece. */
  function towerSheet(fid: TowerId, name: string, px: number, py: number, h: number) {
    if (!o.panel) return;
    const key = name.slice(name.indexOf("@") + 1);
    const apt = apartmentAt(fid, px, py);
    const room = roomAt(fid, px, py);
    const f = name.includes("i@") ? furnitureOf(fid).find((q) => px > q.x0 - 0.05 && px < q.x1 + 0.05 && py > q.y0 - 0.05 && py < q.y1 + 0.05) : undefined;
    const piece = f ? FURNITURE_NAMES[f.kind] : key === "oakDoor" ? "Puerta" : (MATERIAL_NAMES[key] ?? key);
    const floor = `Piso ${fid.slice(1)} · ${fmtN(FLOOR_Z[fid])}`;
    const area = apt ? (apt.sheetArea ?? apt.area).toFixed(2).replace(".", ",") : "";
    o.panel.innerHTML = `
      <button type="button" class="x" aria-label="Cerrar ficha">×</button>
      <h2>${apt ? `Apartamento ${apt.id}` : "Circulación común"}</h2>
      <div class="chips"><span class="chip">${apt ? "Apartamento" : "Zona común"}</span><span class="chip ok">${floor}</span></div>
      <dl>
        ${apt ? `<dt>Área (lámina)</dt><dd>${area} m²</dd>` : ""}
        ${room ? `<dt>Espacio</dt><dd>${room}</dd>` : ""}
        <dt>Elemento</dt><dd>${piece}</dd>
        <dt>Altura del punto</dt><dd>${fmtN(h)}</dd>
        <dt>Planta (x, y)</dt><dd>${px.toFixed(2)} · ${py.toFixed(2)} m</dd>
      </dl>
      <p>Datos del DWG (plantas N2–N7). Esc cierra.</p>`;
    o.panel.classList.add("show");
    document.body.classList.add("panel-open");
    o.panel.querySelector<HTMLButtonElement>(".x")?.addEventListener("click", o.closePanel);
  }
  return { inspect };
}
