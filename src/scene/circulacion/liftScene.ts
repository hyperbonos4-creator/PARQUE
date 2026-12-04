/**
 * Lift cars, landing doors, panels and indicators (three.js side of src/vertical.ts LiftSim).
 * Everything is built in plan coordinates inside the "world" group (x, height, plan y).
 * The cars stop at every floor (S3–Piso 7). Each landing has sliding doors, frame, sill,
 */
import * as THREE from "three";
import { FLOORS, LIFT_BUTTONS, LIFT_DOOR_HALF, LIFT_FRONT_Y0, LIFT_FRONT_Y1, isTower, type FloorId, type LiftSim } from "../../vertical.ts";

const CAR_H = 2.4;
const DOOR_H = 2.1;

function tex(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { c, g: c.getContext("2d") as CanvasRenderingContext2D, t };
}

function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

/** A plane at plan (x, h, y) facing plan direction (nx, ny), text readable from that side. */
function plate(mat: THREE.Material, w: number, h: number, x: number, hh: number, y: number, nx: number, ny: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, hh, y);
  m.rotation.y = Math.atan2(nx, ny);
  m.scale.x = -1;
  return m;
}

export interface LiftView {
  update(dt: number): void;
  /** Ray targets: userData { lift: index, floor?: FloorId, action?: "open" | "close" | "call" } */
  targets: THREE.Object3D[];
  /** Redraw the panels (lit buttons) */
  refresh(): void;
}

export function buildLifts(world: THREE.Object3D, sims: LiftSim[]): LiftView {
  const steel = new THREE.MeshStandardMaterial({ color: "#c9ced3", metalness: 0.85, roughness: 0.32 });
  const steelDark = new THREE.MeshStandardMaterial({ color: "#8d949b", metalness: 0.8, roughness: 0.38 });
  const mirror = new THREE.MeshStandardMaterial({ color: "#e8edf2", metalness: 1, roughness: 0.06 });
  const floorMat = new THREE.MeshStandardMaterial({ color: "#5d6064", roughness: 0.3, metalness: 0.1 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: "#f1f1ef", roughness: 0.6 });
  const ledMat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff6e8", emissiveIntensity: 1.6 });
  const targets: THREE.Object3D[] = [];
  const parts: Array<{
    car: THREE.Group;
    carL: THREE.Mesh;
    carR: THREE.Mesh;
    landing: Array<{ f: FloorId; L: THREE.Mesh; R: THREE.Mesh }>;
    disp: ReturnType<typeof tex>;
    panel: ReturnType<typeof tex>;
    calls: Array<{ f: FloorId; t: ReturnType<typeof tex> }>;
    last: string;
  }> = [];

  sims.forEach((sim, li) => {
    const c = sim.car;
    const g = new THREE.Group();
    g.name = `lift-${c.id}`;
    const a = c.cx - LIFT_DOOR_HALF;
    const b = c.cx + LIFT_DOOR_HALF;
    const add = (geo: THREE.BufferGeometry, m: THREE.Material) => {
      const mesh = new THREE.Mesh(geo, m);
      g.add(mesh);
      return mesh;
    };
    add(box(c.x0, -0.096, c.y0, c.x1, 0.0, c.y1), floorMat); // (t48) underside 4 mm above the sill's: not coplanar
    add(box(c.x0, 0, c.y0, c.x1, CAR_H, c.y0 + 0.06), steel);
    add(box(c.x0 + 0.2, 0.95, c.y0 + 0.06, c.x1 - 0.2, 2.15, c.y0 + 0.065), mirror);
    add(box(c.x0, 0, c.y0, c.x0 + 0.06, CAR_H, c.y1), steel);
    add(box(c.x1 - 0.06, 0, c.y0, c.x1, CAR_H, c.y1), steel);
    add(box(c.x0, 0, c.y1 - 0.06, a, CAR_H, c.y1), steel);
    add(box(b, 0, c.y1 - 0.06, c.x1, CAR_H, c.y1), steel);
    add(box(a, DOOR_H, c.y1 - 0.06, b, CAR_H, c.y1), steel);
    add(box(c.x0, CAR_H, c.y0, c.x1, CAR_H + 0.08, c.y1), ceilMat);
    add(box(c.x0 + 0.35, CAR_H - 0.012, c.y0 + 0.35, c.x1 - 0.35, CAR_H, c.y1 - 0.35), ledMat);
    // hand rail on the back wall and kick plates
    add(box(c.x0 + 0.25, 0.88, c.y0 + 0.1, c.x1 - 0.25, 0.92, c.y0 + 0.14), steelDark);
    add(box(c.x0 + 0.06, 0, c.y0 + 0.06, c.x1 - 0.06, 0.1, c.y0 + 0.07), steelDark);
    // car sill out to the shaft front wall, door returns and fascia over the door: the 0.13 m
    // between the car front (DWG block y1) and the landing wall is closed, no shaft is seen
    // through the open doors (t45)
    const front = LIFT_FRONT_Y0 - 0.004;
    add(box(a - 0.02, -0.1, c.y1 - 0.08, b + 0.02, 0.004, front), steelDark);
    add(box(a - 0.08, 0, c.y1, a, CAR_H, front), steel);
    add(box(b, 0, c.y1, b + 0.08, CAR_H, front), steel);
    add(box(a - 0.08, DOOR_H, c.y1, b + 0.08, CAR_H, front), steel);
    // toe guard under the sill
    add(box(a - 0.02, -0.8, front - 0.01, b + 0.02, -0.1, front), steelDark);
    const carL = add(box(a, 0.004, c.y1 - 0.045, c.cx, DOOR_H, c.y1 - 0.02), steel);
    const carR = add(box(c.cx, 0.004, c.y1 - 0.045, b, DOOR_H, c.y1 - 0.02), steel);
    const light = new THREE.PointLight("#fff4e6", 7, 4.5, 2);
    light.position.set(c.cx, CAR_H - 0.25, (c.y0 + c.y1) / 2);
    g.add(light);
    // indicator over the door (inside) + COP panel on the side wall by the door
    const disp = tex(256, 128);
    const dispMat = new THREE.MeshBasicMaterial({ map: disp.t, toneMapped: false });
    g.add(plate(dispMat, 0.3, 0.15, c.cx, 2.25, c.y1 - 0.065, 0, -1));
    const panel = tex(256, 640);
    const panelMat = new THREE.MeshStandardMaterial({ map: panel.t, emissive: "#ffffff", emissiveMap: panel.t, emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.35 });
    const px = c.x1 - 0.065;
    const py = c.y1 - 0.38;
    g.add(plate(panelMat, 0.24, 0.6, px, 1.2, py, -1, 0));
    // ray targets of the buttons (2 columns x 7 rows; see drawPanel)
    const cell = (i: number) => ({ col: i % 2, row: Math.floor(i / 2) });
    const items: Array<{ floor?: FloorId | null; action?: "open" | "close" }> = [...LIFT_BUTTONS.map((q) => ({ floor: q.floor })), { action: "open" }, { action: "close" }];
    items.forEach((it, i) => {
      const { col, row } = cell(i);
      const u = (col === 0 ? 0.3 : 0.7) * 0.24 - 0.12; // across the panel (plan -y to +y as seen)
      const v = 1.5 - ((106 + row * 75) / 640) * 0.6;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.06), new THREE.MeshBasicMaterial({ visible: false }));
      m.position.set(px - 0.002, v, py - u);
      m.rotation.y = -Math.PI / 2;
      m.userData = { lift: li, floor: it.floor ?? undefined, action: it.action, disabled: it.floor === null };
      g.add(m);
      targets.push(m);
    });
    world.add(g);

    // landing doors, indicators and call buttons on every stop
    const landing: Array<{ f: FloorId; L: THREE.Mesh; R: THREE.Mesh }> = [];
    const calls: Array<{ f: FloorId; t: ReturnType<typeof tex> }> = [];
    for (const f of FLOORS) {
      const z = f.z;
      const y = LIFT_FRONT_Y1;
      const L = new THREE.Mesh(box(a, z + 0.03, y - 0.06, c.cx, z + DOOR_H, y - 0.02), steel);
      const R = new THREE.Mesh(box(c.cx, z + 0.03, y - 0.06, b, z + DOOR_H, y - 0.02), steel);
      L.name = R.name = `lift-landing-${c.id}-${f.id}`;
      world.add(L, R);
      landing.push({ f: f.id, L, R });
      // sill, display and call button of this stop (named per floor: the tower floors follow
      // their floor's visibility, main.ts syncTower)
      const stop = new THREE.Group();
      stop.name = `lift-stop-${c.id}-${f.id}`;
      world.add(stop);
      // landing sill in the wall opening
      stop.add(new THREE.Mesh(box(a - 0.03, z - 0.12, LIFT_FRONT_Y0, b + 0.03, z + 0.004, y + 0.06), steelDark));
      // tower floors: stainless jambs and header (N1 and the basements already draw these)
      if (isTower(f.id)) {
        const F = LIFT_DOOR_HALF + 0.1;
        stop.add(new THREE.Mesh(box(c.cx - F, z, y - 0.02, a, z + DOOR_H + 0.1, y + 0.04), steel));
        stop.add(new THREE.Mesh(box(b, z, y - 0.02, c.cx + F, z + DOOR_H + 0.1, y + 0.04), steel));
        stop.add(new THREE.Mesh(box(c.cx - F, z + DOOR_H, y - 0.02, c.cx + F, z + DOOR_H + 0.1, y + 0.04), steel));
      }
      // indicator housing on the header, flush with the landing wall
      stop.add(new THREE.Mesh(box(c.cx - 0.17, z + 2.26, y - 0.01, c.cx + 0.17, z + 2.46, y + 0.03), steelDark));
      stop.add(plate(dispMat, 0.3, 0.15, c.cx, z + 2.36, y + 0.032, 0, 1));
      // call panel in a steel housing on the wall beside the door (not floating)
      const wx = b + 0.22;
      stop.add(new THREE.Mesh(box(wx - 0.07, z + 0.95, y - 0.01, wx + 0.07, z + 1.28, y + 0.03), steelDark));
      const ct = tex(128, 256);
      const cm = new THREE.MeshStandardMaterial({ map: ct.t, emissive: "#ffffff", emissiveMap: ct.t, emissiveIntensity: 0.4, metalness: 0.5, roughness: 0.35 });
      const call = plate(cm, 0.09, 0.18, wx, z + 1.115, y + 0.032, 0, 1);
      call.userData = { lift: li, floor: f.id, action: "call" };
      stop.add(call);
      targets.push(call);
      calls.push({ f: f.id, t: ct });
    }
    parts.push({ car: g, carL, carR, landing, disp, panel, calls, last: "" });
  });

  function drawPanel(li: number) {
    const sim = sims[li];
    const { g, c, t } = parts[li].panel;
    g.fillStyle = "#9aa1a8";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#14171a";
    g.fillRect(28, 20, 200, 60);
    g.fillStyle = "#ffb000";
    g.font = "700 40px system-ui, Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(FLOORS.find((f) => f.id === sim.nearest())!.label, 128, 52);
    const items = [...LIFT_BUTTONS.map((q) => ({ label: q.label, floor: q.floor })), { label: "◀▶", floor: undefined }, { label: "▶◀", floor: undefined }];
    items.forEach((it, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = col === 0 ? 77 : 179;
      const y = 106 + row * 75;
      const disabled = it.floor === null;
      const lit = it.floor ? sim.lit(it.floor) : false;
      g.beginPath();
      g.arc(x, y, 28, 0, Math.PI * 2);
      g.fillStyle = disabled ? "#6c7278" : "#2a2e33";
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = lit ? "#ffb000" : disabled ? "#5a6066" : "#d9dde1";
      g.stroke();
      g.fillStyle = lit ? "#ffb000" : disabled ? "#9097a0" : "#ffffff";
      g.font = `700 ${it.label.length > 2 ? 22 : 28}px system-ui, Arial`;
      g.fillText(it.label, x, y + 1);
    });
    t.needsUpdate = true;
  }
  function drawDisplay(li: number) {
    const sim = sims[li];
    const { g, c, t } = parts[li].disp;
    g.fillStyle = "#0b0d10";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#ff9d00";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 84px system-ui, Arial";
    g.fillText(FLOORS.find((f) => f.id === sim.nearest())!.label, 150, 68);
    if (sim.dir !== 0) {
      g.beginPath();
      const up = sim.dir > 0;
      g.moveTo(40, up ? 34 : 94);
      g.lineTo(70, up ? 94 : 34);
      g.lineTo(10, up ? 94 : 34);
      g.closePath();
      g.fill();
    }
    t.needsUpdate = true;
    for (const q of parts[li].calls) {
      const cg = q.t.g;
      cg.fillStyle = "#a3a9af";
      cg.fillRect(0, 0, 128, 256);
      cg.beginPath();
      cg.arc(64, 128, 40, 0, Math.PI * 2);
      cg.fillStyle = "#24282c";
      cg.fill();
      cg.lineWidth = 7;
      cg.strokeStyle = sim.lit(q.f) ? "#ffb000" : "#e1e4e7";
      cg.stroke();
      cg.fillStyle = sim.lit(q.f) ? "#ffb000" : "#ffffff";
      cg.beginPath();
      cg.moveTo(64, 104);
      cg.lineTo(84, 136);
      cg.lineTo(44, 136);
      cg.closePath();
      cg.fill();
      q.t.t.needsUpdate = true;
    }
  }
  const refresh = () => sims.forEach((_, i) => {
    drawPanel(i);
    drawDisplay(i);
  });
  refresh();

  return {
    targets,
    refresh,
    update() {
      sims.forEach((sim, i) => {
        const p = parts[i];
        p.car.position.y = sim.z;
        const o = sim.door * (LIFT_DOOR_HALF - 0.03);
        p.carL.position.x = -o;
        p.carR.position.x = o;
        const at = sim.at();
        for (const q of p.landing) {
          const lo = at === q.f ? o : 0;
          q.L.position.x = -lo;
          q.R.position.x = lo;
        }
        const key = `${sim.nearest()}|${sim.dir}|${sim.queue.join()}|${sim.target}`;
        if (key !== p.last) {
          p.last = key;
          drawPanel(i);
          drawDisplay(i);
        }
      });
    },
  };
}
