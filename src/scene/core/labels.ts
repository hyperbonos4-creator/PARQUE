/**
 * Rótulos de la planta, guías de niveles y cotas del frente.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import geom from "../../data/nivel1.geometry.json" with { type: "json" };
import { ENTRY, P0, P1, RAMP, STREET_Y, rampSlopeAt, rampZ } from "../../front.ts";
import { D, W } from "../../site.ts";
import { rectRing } from "./geometry.ts";
import { SLAB } from "./levels.ts";

function buildLabels() {
  const group = new THREE.Group();
  for (const room of geom.rooms) {
    const lines = [`LOCAL ${room.id}`, `${room.area.toFixed(2).replace(".", ",")} m²`];
    if (room.agro) lines.push("AGROPECUARIA");
    group.add(textPlate(lines.join("\n"), room.label[0], 0.08, room.label[1], 3.6));
  }
  const [px, pz] = geom.landmarks.plazoleta;
  group.add(textPlate("PLAZOLETA", px, 0.1, pz - 1.6, 3.2));
  // Plan view: poché the cut walls and columns dark, as on the sheet.
  const poche = new THREE.MeshBasicMaterial({ color: 0x2c2621 });
  const capRings = [
    ...geom.walls,
    ...geom.columns.map((c) => rectRing({ x0: c[0], y0: c[1], x1: c[2], y1: c[3] })),
  ];
  const caps = mergeGeometries(
    capRings.map((ring) => {
      const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map((q) => new THREE.Vector2(q[0], -q[1]))));
      g.rotateX(-Math.PI / 2);
      g.translate(0, SLAB + 0.03, 0);
      return g;
    }),
  );
  if (caps) group.add(new THREE.Mesh(caps, poche));
  return group;
}

function textPlate(text: string, x: number, y: number, z: number, width: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  g.clearRect(0, 0, 512, 256);
  g.fillStyle = "#3c342c";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const lines = text.split("\n");
  const size = lines.length > 2 ? 52 : 64;
  g.font = `600 ${size}px Georgia, "Times New Roman", serif`;
  lines.forEach((line, i) => {
    g.fillText(line, 256, 128 + (i - (lines.length - 1) / 2) * (size + 8));
  });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.5), mat);
  mesh.position.set(x, y, z);
  // Lying on the floor, text top towards plan +y (the world group mirrors z, see createScene).
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.y = -1;
  mesh.renderOrder = 2;
  return mesh;
}

function buildGuides() {
  const group = new THREE.Group();
  const marks: Array<[number, string]> = [
    [0, "N+0.00"],
    [-3, "N−3.00"],
    [-6, "N−6.00"],
    [-9, "N−9.00"],
    [4.2, "N+4.20"],
  ];
  for (const [z, label] of marks) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([-2, z, D + 12, W + 2, z, D + 12], 3));
    group.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: z < 0 ? "#8c3b2a" : "#2c3a4a" })));
    group.add(spriteLabel(label, W + 2.6, z, D + 12));
  }
  for (const g of geom.gates) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([g.mid, g.sill, D + 0.4, g.mid, g.sill, D + 7], 3));
    group.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: "#8c3b2a" })));
    group.add(spriteLabel(`${g.id}  ${g.sill.toFixed(2)}`, g.mid, g.sill + 0.35, D + 7.2));
  }
  addFrontDims(group);
  return group;
}

/** Dimension overlay of the park-front terrain (shown with the level guides): P-0, P-1, jambs, ramp, steps. */
function addFrontDims(group: THREE.Group) {
  const mat = new THREE.LineBasicMaterial({ color: "#b3261e", depthTest: false });
  const line = (pts: number[]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.Line(geo, mat);
    l.renderOrder = 10;
    group.add(l);
  };
  const lab = (t: string, x: number, y: number, z: number) => {
    const sp = spriteLabel(t, x, y, z);
    sp.material.depthTest = false;
    sp.renderOrder = 11;
    group.add(sp);
  };
  const yy = -0.06;
  // P-0 (high end) and P-1 (low end) with their heights
  line([P0.x, 0, yy, P0.x, 1.1, yy]);
  lab("P-0  N+0.00", P0.x, 1.3, yy);
  line([P1.x, -1, yy, P1.x, 1.1, yy]);
  lab("P-1  N−1.00", P1.x, 1.3, yy);
  line([P1.x, 0, yy, P0.x, 0, yy]); // N+0.00 reference along the facade
  line([P1.x, -1, yy - 0.8, P0.x, 0, yy - 0.8]); // sloped andén: 6.2 %
  lab(`andén ${((1 / 16.22) * 100).toFixed(1)} %`, 14.2, -0.1, yy - 0.8);
  // jambs of the arch: gap andén → floor
  for (const [x, h] of [
    [ENTRY.x0, ENTRY.gapLeft],
    [ENTRY.x1, ENTRY.gapRight],
  ] as const) {
    line([x, -h, yy - 0.05, x, 0, yy - 0.05]);
    lab(`${h.toFixed(2)}`, x + (x < 17 ? -0.35 : 0.35), -h / 2, yy - 0.05);
  }
  // ramp slope
  line([RAMP.x0, rampZ(RAMP.x0, RAMP.y0) + 0.01, RAMP.y0, RAMP.x0, 0, RAMP.y1]);
  line([RAMP.x1, rampZ(RAMP.x1, RAMP.y0) + 0.01, RAMP.y0, RAMP.x1, 0, RAMP.y1]);
  lab(`rampa ${(rampSlopeAt(RAMP.x0) * 100).toFixed(1)} %`, (RAMP.x0 + RAMP.x1) / 2, 0.5, (RAMP.y0 + RAMP.y1) / 2);
  lab("2 escalones", 22.5, -0.5, STREET_Y + 0.15);
}

function spriteLabel(text: string, x: number, y: number, z: number) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2d");
  ctx.fillStyle = "rgba(255,252,247,0.9)";
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = "#2c3a4a";
  ctx.strokeRect(1, 1, 254, 62);
  ctx.fillStyle = "#1d2430";
  ctx.font = "600 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 34);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
  s.position.set(x, y, z);
  s.scale.set(2.6, 0.65, 1);
  s.renderOrder = 5;
  return s;
}

export { buildLabels, buildGuides };
