/**
 * Terreno frontal y montañas verdes de Cocorná (t63): un solo campo de alturas en coordenadas
 * polares, centrado en la línea de la Calle 21 y limitado a y <= −2.11 (todo al frente; nada a
 * los costados ni detrás de Edificio Parque). Cerca: prado bajo las calles y el parque; a
 * 90–170 m lomas suaves; desde ~165 m el anillo de montañas andinas estratificadas, con la
 * bruma atmosférica pintada en los colores de vértice (verde bosque → verde azulado → cielo).
 */
import * as THREE from "three";
import type { Put } from "../core/geometry.ts";
import { L, fbm, smooth, stZ } from "./parqueKit.ts";
import { BASE_X0, BASE_X1 } from "../../site.ts";

const CX = 16;
const CY = L.northY;
export const TERRAIN_R = 390;
const BOTTOM = -9.6;

/** Terrain height at plan (x, y) (y <= CY). */
export function terrainZ(x: number, y: number) {
  const dx = x - CX;
  const dy = y - CY;
  const r = Math.hypot(dx, dy);
  const th = Math.atan2(dy, dx); // −π..0 on the park side
  const e = Math.max(0, Math.sin(-th)); // 0 at the straight edge, 1 due south
  const near = stZ(x) - 0.32;
  const foot = smooth(85, 175, r) * (2.5 + 9 * fbm(x * 0.018 + 3.1, y * 0.018 - 1.7)) * smooth(0, 0.25, e);
  const az = -th; // 0..π
  const ridgeA = 55 + 120 * fbm(az * 2.4 + 0.3, 4.1, 5);
  const local = 0.7 + 0.6 * fbm(x * 0.011 - 7, y * 0.011 + 2, 4);
  const mount = smooth(165, 335, r) * ridgeA * local * smooth(0.02, 0.4, e);
  const far = smooth(300, 380, r) * (35 + 70 * fbm(az * 4.2 - 2, 9.3, 4)) * smooth(0.05, 0.45, e);
  return near + foot + mount + far;
}

export function buildTerreno(put: Put) {
  const radii: number[] = [0.5];
  for (let r = 3; r <= 60; r += 3) radii.push(r);
  for (let r = 66; r <= 150; r += 6) radii.push(r);
  for (let r = 160; r <= TERRAIN_R; r += 10) radii.push(r);
  const NA = 200;
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const c = new THREE.Color();
  const grass = new THREE.Color().setRGB(0.42, 0.53, 0.27, THREE.SRGBColorSpace);
  const forest = new THREE.Color().setRGB(0.2, 0.33, 0.19, THREE.SRGBColorSpace);
  const upper = new THREE.Color().setRGB(0.29, 0.41, 0.25, THREE.SRGBColorSpace);
  const haze = new THREE.Color().setRGB(0.66, 0.73, 0.74, THREE.SRGBColorSpace);
  for (let i = 0; i < radii.length; i++) {
    for (let j = 0; j <= NA; j++) {
      const th = Math.PI + (j / NA) * Math.PI;
      const r = radii[i];
      const x = CX + r * Math.cos(th);
      const y = CY + Math.min(0, r * Math.sin(th));
      const h = terrainZ(x, y);
      pos.push(x, h, y);
      uv.push(x / 8, y / 8);
      const lift = h - (stZ(x) - 0.32);
      const t1 = smooth(2, 30, lift);
      const t2 = smooth(40, 140, lift);
      c.copy(grass).lerp(forest, t1).lerp(upper, t2 * 0.8);
      const n = fbm(x * 0.05, y * 0.05, 3);
      c.multiplyScalar(0.86 + 0.28 * n);
      c.lerp(haze, smooth(110, 390, r) * 0.6 + smooth(60, 160, lift) * 0.12);
      col.push(c.r, c.g, c.b);
    }
  }
  const ind: number[] = [];
  const row = NA + 1;
  for (let i = 0; i + 1 < radii.length; i++) {
    for (let j = 0; j < NA; j++) {
      const a = i * row + j;
      const b = a + 1;
      const d = a + row;
      const e = d + 1;
      // up-facing in the build frame (x, h, plan y)
      ind.push(a, d, b, b, d, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();
  // make sure the faces point up (winding depends on the polar sweep direction)
  const nrm = g.getAttribute("normal");
  let up = 0;
  for (let k = 0; k < nrm.count; k++) up += nrm.getY(k);
  if (up < 0) {
    for (let k = 0; k < ind.length; k += 3) [ind[k + 1], ind[k + 2]] = [ind[k + 2], ind[k + 1]];
    g.setIndex(ind);
    g.computeVertexNormals();
  }
  g.userData.uvDone = true;
  g.userData.keepColor = true;
  put("pkTerreno", g);

  // Faldón de tierra en el borde recto norte (fuera del ancho de la base): el entorno se lee como
  // una maqueta cortada, sin huecos al mirar desde los costados.
  const skirt = (sign: -1 | 1) => {
    const p: number[] = [];
    const rs = radii.filter((r) => (sign < 0 ? CX - r <= BASE_X0 - 0.01 : CX + r >= BASE_X1 + 0.01));
    for (let k = 0; k + 1 < rs.length; k++) {
      const xa = CX + sign * rs[k];
      const xb = CX + sign * rs[k + 1];
      const ha = terrainZ(xa, CY);
      const hb = terrainZ(xb, CY);
      const y = CY + 0.012;
      p.push(xa, ha, y, xb, hb, y, xb, BOTTOM, y, xa, ha, y, xb, BOTTOM, y, xa, BOTTOM, y);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    sg.computeVertexNormals();
    put("pkTierra", sg);
  };
  skirt(-1);
  skirt(1);
}
