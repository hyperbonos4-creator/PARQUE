/** Walk-mode minimap (Nivel 1 or the current basement). */
import geom from "../data/nivel1.geometry.json" with { type: "json" };
import { LEVEL_BY_ID } from "../parking.ts";
import { TOWER_VOID, apartments, plan } from "../torre.ts";
import { FLOOR_Z, isTower, type FloorId } from "../vertical.ts";
import { D, W } from "../site.ts";
import { $ } from "./dom.ts";
import { fmtN } from "./presets.ts";

const mini = $<HTMLCanvasElement>("#mini");
const miniBase = document.createElement("canvas");
const MINI = { pad: 14, sx: 0, ox: 0, oy: 0 };
/** Static layer of the minimap: Nivel 1 plan or the stalls/walls of a basement. */
export function drawMiniBase(miniLevel: FloorId = "N1") {
  if (!mini) return;
  miniBase.width = mini.width;
  miniBase.height = mini.height;
  const g = miniBase.getContext("2d");
  if (!g) return;
  const sx = Math.min((mini.width - MINI.pad * 2) / (W + 4), (mini.height - MINI.pad * 2) / (D + 8));
  MINI.sx = sx;
  MINI.ox = (mini.width - W * sx) / 2;
  MINI.oy = mini.height - MINI.pad - 3 * sx;
  const P = (x: number, y: number): [number, number] => [MINI.ox + x * sx, MINI.oy - y * sx];
  g.clearRect(0, 0, mini.width, mini.height);
  const poly = (ring: number[][]) => {
    g.beginPath();
    ring.forEach((p, i) => (i ? g.lineTo(...P(p[0], p[1])) : g.moveTo(...P(p[0], p[1]))));
    g.closePath();
  };
  if (isTower(miniLevel)) {
    // tower floor: apartments, walls, the void
    const p = plan(miniLevel);
    g.fillStyle = "rgba(242,197,143,0.12)";
    for (const a of apartments(miniLevel)) {
      poly(a.ring);
      g.fill();
    }
    g.fillStyle = "#e8e2d6";
    for (const w of p.walls) {
      poly(w.ring);
      g.fill();
    }
    g.strokeStyle = "rgba(143,199,168,0.7)";
    const v = TOWER_VOID;
    const [vx0, vy0] = P(v.x0, v.y1);
    const [vx1, vy1] = P(v.x1, v.y0);
    g.strokeRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
    g.fillStyle = "#9aa3ad";
    g.font = "600 9px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText(`PISO ${miniLevel.slice(1)} ${fmtN(FLOOR_Z[miniLevel])}`, mini.width / 2, mini.height - 3);
    g.fillText("CALLE POSTERIOR", mini.width / 2, 10);
    return;
  }
  if (miniLevel !== "N1") {
    // basement: stalls, walls and columns of the level
    const l = LEVEL_BY_ID[miniLevel];
    g.strokeStyle = "rgba(255,255,255,0.55)";
    g.lineWidth = 1;
    for (const s of l.stalls) {
      const [x0, y0] = P(s.rect[0], s.rect[3]);
      const [x1, y1] = P(s.rect[2], s.rect[1]);
      g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    }
    g.fillStyle = "#e8e2d6";
    for (const ring of [...l.walls, ...l.columns.map((c) => [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]])]) {
      g.beginPath();
      ring.forEach((p, i) => (i ? g.lineTo(...P(p[0], p[1])) : g.moveTo(...P(p[0], p[1]))));
      g.closePath();
      g.fill();
    }
    g.fillStyle = "#f2c200";
    const r = l.ramp;
    const [rx0, ry0] = P(r.x0, r.y1);
    const [rx1, ry1] = P(r.x1, r.y0);
    g.fillRect(rx0, ry0, rx1 - rx0, ry1 - ry0);
    g.fillStyle = "#9aa3ad";
    g.font = "600 9px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText(`${l.label.toUpperCase()} ${fmtN(l.z)}`, mini.width / 2, mini.height - 3);
    g.fillText("CALLE POSTERIOR", mini.width / 2, 10);
    return;
  }
  g.fillStyle = "rgba(242,197,143,0.12)";
  for (const r of geom.rooms) {
    g.beginPath();
    r.polygon.forEach((p, i) => (i ? g.lineTo(...P(p[0], p[1])) : g.moveTo(...P(p[0], p[1]))));
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#e8e2d6";
  for (const ring of geom.walls) {
    g.beginPath();
    ring.forEach((p, i) => (i ? g.lineTo(...P(p[0], p[1])) : g.moveTo(...P(p[0], p[1]))));
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#8fb3c2";
  for (const f of geom.fronts) {
    const [x0, y0] = P(f.x0, f.y1);
    const [x1, y1] = P(f.x1, f.y0);
    g.fillRect(x0, y0, Math.max(1.5, x1 - x0), Math.max(1.5, y1 - y0));
  }
  g.fillStyle = "#9aa3ad";
  g.font = "600 9px system-ui, sans-serif";
  g.textAlign = "center";
  g.fillText("PARQUE", mini.width / 2, mini.height - 3);
  g.fillText("CALLE POSTERIOR", mini.width / 2, 10);
}
drawMiniBase();

/** Minimap with the walker (position + view cone). */
export function drawMini(walk: { x: number; y: number; yaw: number }) {
  if (!mini) return;
  const g = mini.getContext("2d");
  if (!g) return;
  g.clearRect(0, 0, mini.width, mini.height);
  g.drawImage(miniBase, 0, 0);
  const px = MINI.ox + walk.x * MINI.sx;
  const py = MINI.oy - walk.y * MINI.sx;
  const a = Math.atan2(Math.cos(walk.yaw), Math.sin(walk.yaw));
  g.save();
  g.translate(px, py);
  g.rotate(-a);
  g.fillStyle = "rgba(224,135,90,0.28)";
  g.beginPath();
  g.moveTo(0, 0);
  g.arc(0, 0, 26, -0.55, 0.55);
  g.closePath();
  g.fill();
  g.fillStyle = "#e0875a";
  g.beginPath();
  g.arc(0, 0, 4.5, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
