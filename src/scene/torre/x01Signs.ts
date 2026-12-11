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

function plaqueTex(r: X01Room) {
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
    const sub = `Apto 201 · ${fmt(r.area)} m²`;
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

/** Rótulos del Apto 201 (solo Piso 2). */
export function x01RoomSigns(): Array<[TowerId, THREE.Object3D]> {
  const id: TowerId = "P2";
  const z = floorZ(id);
  const group = new THREE.Group();
  group.name = "apto201-rotulos";
  for (const r of X01_ROOMS) {
    // rótulo de piso: ancho según el espacio, proporción 3.2 : 1
    const spot = FLOOR_SPOT[r.key];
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
    fm.name = `apto201-rotulo-piso-${r.key}`;
    group.add(fm);
    // placa de pared
    const s = r.sign;
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), new THREE.MeshStandardMaterial({ map: plaqueTex(r), roughness: 0.5, metalness: 0.0, emissive: "#ffffff", emissiveMap: plaqueTex(r), emissiveIntensity: 0.12 }));
    pm.position.set(s.x + s.nx * 0.022, z + 1.6, s.y + s.ny * 0.022);
    pm.rotation.y = Math.atan2(s.nx, s.ny);
    pm.scale.x = -1;
    pm.name = `apto201-placa-${r.key}`;
    group.add(pm);
  }
  return [[id, group]];
}
