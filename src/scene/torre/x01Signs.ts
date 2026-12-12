/**
 * Rótulos de los espacios del Apto 201 (Luisa 11-dic-2026: «bien marcadas, bien identificadas»).
 * Cada espacio del plano lleva:
 *  - un rótulo en el piso (nombre + medidas de cara a cara de muro y área neta), legible en la vista
 *    en planta con los pisos de encima cortados;
 *  - una placa en la pared a 1,60 m, legible al recorrer a pie.
 * Se cuelgan del grupo del Piso 2, así siguen los cortes de piso. Los datos salen de apto201.ts.
 */
import * as THREE from "three";
import { X01_ROOMS, type X01Room } from "../../apto201.ts";
import { X02_ROOMS } from "../../apto202.ts";
import { X03_ROOMS } from "../../apto203.ts";
import { APTS_P2 } from "../../aptosP2.ts";
import { floorZ } from "../../torre.ts";
import type { TowerId } from "../../vertical.ts";
import { canvasTex } from "../core/signs.ts";

const fmt = (v: number) => v.toFixed(2).replace(".", ",");

function fitText(g: CanvasRenderingContext2D, text: string, px: number, weight: number, maxW: number) {
  let s = px;
  g.font = `${weight} ${s}px system-ui, Arial, sans-serif`;
  while (g.measureText(text).width > maxW && s > 12) {
    s -= 2;
    g.font = `${weight} ${s}px system-ui, Arial, sans-serif`;
  }
  return s;
}

function floorTex(r: X01Room, W: number, H: number) {
  return canvasTex((g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.86)";
    g.strokeStyle = "#1f3a5f";
    g.lineWidth = Math.max(6, h * 0.04);
    const rr = h * 0.12;
    g.beginPath();
    g.roundRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2, rr);
    g.fill();
    g.stroke();
    g.fillStyle = "#13253d";
    g.textAlign = "center";
    g.textBaseline = "middle";
    fitText(g, r.name.toUpperCase(), h * 0.36, 800, w * 0.88);
    g.fillText(r.name.toUpperCase(), w / 2, h * 0.4);
    g.fillStyle = "#3b5878";
    const dims = `${fmt(r.w)} × ${fmt(r.l)} m · ${fmt(r.area)} m²`;
    fitText(g, dims, h * 0.2, 600, w * 0.86);
    g.fillText(dims, w / 2, h * 0.74);
  }, W, H);
}

function plaqueTex(r: X01Room, apt: string) {
  return canvasTex((g, w, h) => {
    g.fillStyle = "#f6f4ef";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#1f3a5f";
    g.fillRect(0, 0, 18, h);
    g.strokeStyle = "#b9b4aa";
    g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = "#13253d";
    g.textAlign = "center";
    g.textBaseline = "middle";
    fitText(g, r.name, h * 0.4, 700, w * 0.84);
    g.fillText(r.name, w / 2 + 9, h * 0.4);
    g.fillStyle = "#5a6b7d";
    const sub = `Apto ${apt} · ${fmt(r.w)} × ${fmt(r.l)} m · ${fmt(r.area)} m²`;
    fitText(g, sub, h * 0.22, 600, w * 0.8);
    g.fillText(sub, w / 2 + 9, h * 0.76);
  }, 768, 256);
}

/** Rótulo de piso donde el plano deja piso libre (fuera de camas, sanitarios y mesones): x, y, ancho. */
const FLOOR_SPOT: Record<string, [number, number, number]> = {
  estudio: [22.52, 27.84, 1.3],
  hab1: [24.5, 30.0, 1.6],
  banoS: [24.1, 32.05, 1.2],
  banoP: [24.25, 33.43, 0.95],
  hab2: [24.3, 33.92, 1.3],
  hab3: [23.39, 38.5, 0.85],
  cocina: [24.3, 40.64, 1.5],
};

/** Rótulos de un apto del Piso 2 (nombre, medidas DWG y m² en el piso; placa en la pared a 1,60 m). */
function unitSigns(apt: string, rooms: X01Room[], spots: Record<string, [number, number, number]>): Array<[TowerId, THREE.Object3D]> {
  const id: TowerId = "P2";
  const z = floorZ(id);
  const group = new THREE.Group();
  group.name = `apto${apt}-rotulos`;
  for (const r of rooms) {
    // rótulo de piso: ancho según el espacio, proporción 3.2 : 1
    const spot = spots[r.key];
    const fw = spot ? spot[2] : Math.min(r.w - 0.25, 1.7);
    const fh = Math.min(fw / 3.2, r.l - 0.2);
    const [lx, ly] = spot ? [spot[0], spot[1]] : r.label;
    const ft = floorTex(r, 1024, Math.round((1024 * fh) / fw));
    const fm = new THREE.Mesh(
      new THREE.PlaneGeometry(fw, fh),
      new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    );
    fm.rotation.x = -Math.PI / 2;
    fm.scale.y = -1; // el mundo va espejado en z (world.scale.z = -1): el texto queda derecho, arriba = fondo (+y)
    fm.position.set(lx, z + 0.05, ly);
    fm.renderOrder = 2;
    fm.name = `apto${apt}-rotulo-piso-${r.key}`;
    group.add(fm);
    // placa de pared
    const s = r.sign;
    const tex = plaqueTex(r, apt);
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.15), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.0, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.12 }));
    pm.position.set(s.x + s.nx * 0.022, z + 1.6, s.y + s.ny * 0.022);
    pm.rotation.y = Math.atan2(s.nx, s.ny);
    pm.scale.x = -1;
    pm.name = `apto${apt}-placa-${r.key}`;
    group.add(pm);
  }
  return [[id, group]];
}

/** Rótulos del Apto 201 (solo Piso 2; hoy apagados: el 201 es showroom). */
export function x01RoomSigns(): Array<[TowerId, THREE.Object3D]> {
  return unitSigns("201", X01_ROOMS, FLOOR_SPOT);
}

/** Rótulo de piso del 202 donde queda piso libre (fuera de camas, sanitarios, mesones y lavadora): x, y, ancho. */
const FLOOR_SPOT_202: Record<string, [number, number, number]> = {
  hall: [18.88, 33.75, 0.9],
  estudio: [19.02, 36.55, 0.68],
  pasillo: [18.88, 38.18, 0.9],
  hab1: [17.25, 33.4, 1.6],
  hab2: [20.53, 33.4, 1.6],
  banoS: [20.62, 36.6, 0.9],
  banoP: [16.95, 36.75, 1.0],
  hab3: [16.82, 38.6, 1.0],
  cocina: [20.42, 38.05, 0.8],
  sala: [19.7, 42.75, 1.7],
  ropas: [16.85, 43.02, 0.95],
  balcon: [19.2, 44.76, 1.6],
};

/** Rótulos temporales de verificación del Apto 202 (solo Piso 2). */
export function x02RoomSigns(): Array<[TowerId, THREE.Object3D]> {
  return unitSigns("202", X02_ROOMS, FLOOR_SPOT_202);
}

/** Rótulo de piso del 203 donde queda piso libre (fuera de camas, sanitarios, mesones y lavadora): x, y, ancho. */
const FLOOR_SPOT_203: Record<string, [number, number, number]> = {
  hall: [13.42, 33.75, 0.9],
  estudio: [13.56, 36.55, 0.68],
  pasillo: [13.42, 38.18, 0.9],
  hab1: [11.79, 34.75, 1.6],
  hab2: [15.07, 34.4, 1.6],
  banoS: [15.16, 36.6, 0.9],
  banoP: [11.49, 36.75, 1.0],
  hab3: [11.36, 38.45, 1.0],
  cocina: [14.96, 38.05, 0.8],
  sala: [14.2, 42.75, 1.7],
  ropas: [11.39, 43.02, 0.95],
  balcon: [14.11, 44.76, 1.6],
};

/** Rótulos temporales de verificación del Apto 203 (solo Piso 2). */
export function x03RoomSigns(): Array<[TowerId, THREE.Object3D]> {
  return unitSigns("203", X03_ROOMS, FLOOR_SPOT_203);
}

/** Aptos ya en showroom (sin rótulos temporales). Etapa 1: 203–207; etapa 2: 208, 209 y 210 → Piso 2 completo. */
export const P2_SHOWROOM_DONE = new Set(["204", "205", "206", "207", "208", "209", "210"]);
/** Rótulos temporales de verificación de los aptos 204–210 aún sin showroom (solo Piso 2). */
export function p2RoomSigns(): Array<[TowerId, THREE.Object3D]> {
  return APTS_P2.filter((a) => !P2_SHOWROOM_DONE.has(a.id)).flatMap((a) => unitSigns(a.id, a.rooms, a.id === "204" ? FLOOR_SPOT_204 : {}));
}
const FLOOR_SPOT_204: Record<string, [number, number, number]> = Object.fromEntries(Object.entries(FLOOR_SPOT_203).map(([k, v]) => [k, [Math.round((v[0] - 5.456) * 1000) / 1000, v[1], v[2]]]));
