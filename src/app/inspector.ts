/**
 * Inspector de elementos (Visualizar): un clic sin arrastre sobre el modelo muestra la ficha
 * de lo que hay bajo el puntero. Un local abre su ficha (app/locales.ts); una puerta, su
 * nombre y estado; cualquier otro elemento, su material, nivel, altura y posición en planta.
 */
import * as THREE from "three";
import geom from "../data/nivel1.geometry.json";
import { pointInRing } from "../collision";
import { fmtN } from "./presets.ts";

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
    const hits = ray.intersectObject(o.scene, true).filter((h) => {
      const m = h.object as THREE.Mesh;
      return m.isMesh && visible(m) && m.name !== "floorReflector" && !/glow|wash|halo/.test(m.name);
    });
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
  return { inspect };
}
