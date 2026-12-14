/**
 * Cuarto técnico del Nivel 1: racks, tablero, caja de telecomunicaciones, bandeja de cables.
 */
import * as THREE from "three";
import { TECH_RACKS, TECH_ROOM } from "../../plaza.ts";
import { type Put, box, pending } from "../core/geometry.ts";
import { canvasTex } from "../core/signs.ts";
import { ceilingLight } from "../fachadas/detalles.ts";

/**
 * Cuarto técnico (client 3-dic-2026): epoxy floor, two 42U network racks against the
 * north wall, a wall tablero, a telecom box, an overhead cable tray and a ceiling light.
 * Everything stays inside the DWG pocket, clear of the inward-open leaves.
 */
function buildTechRoom(put: Put) {
  const R = TECH_ROOM;
  put("epoxy", box(R.x0, 0.031, R.y0, R.x1, 0.048, R.y1));
  for (const r of TECH_RACKS) networkRack(put, r);
  // Tablero on the east wall, above the open leaf (leaf head is 2.10 m).
  electricalPanel(put, 25.54, 26.42, 26.82, 2.18, 2.68);
  // Telecom / fibre box on the west wall, also above the open leaf.
  telecomBox(put, 24.035, 26.44, 26.78, 2.22, 2.58);
  cableTray(put);
  ceilingLight(put, (R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2);
}

function rackFrontTex(): THREE.CanvasTexture {
  const W = 512;
  const H = 2048;
  return canvasTex((g) => {
    g.fillStyle = "#14161a";
    g.fillRect(0, 0, W, H);
    const uH = H / 42;
    const margin = 28;
    for (let u = 0; u < 42; u++) {
      const y = H - (u + 1) * uH;
      const kind =
        u >= 36 ? "patch" :
        u >= 34 ? "manager" :
        u >= 32 ? "switch" :
        u >= 28 ? "blank" :
        u >= 26 ? "manager" :
        u >= 24 ? "switch" :
        u >= 8 ? "blank" :
        u >= 5 ? "patch" :
        u >= 3 ? "manager" :
        "pdu";
      if (kind === "patch") {
        g.fillStyle = "#2a2d32";
        g.fillRect(margin, y + 2, W - margin * 2, uH - 4);
        g.fillStyle = "#1a1c20";
        const cols = 24;
        const pw = (W - margin * 2 - 16) / cols;
        for (let i = 0; i < cols; i++) {
          const group = Math.floor(i / 6);
          g.fillStyle = ["#3a6ea8", "#c45a12", "#2d8a4e", "#8a6a1a"][group];
          const px = margin + 8 + i * pw;
          g.fillRect(px + 1, y + uH * 0.28, pw - 2, uH * 0.48);
          g.fillStyle = "#0d0e10";
          g.fillRect(px + 2, y + uH * 0.36, pw - 4, uH * 0.22);
        }
        g.fillStyle = "#9aa0a6";
        g.font = "600 16px system-ui, Arial, sans-serif";
        g.textAlign = "left";
        g.fillText("PATCH 24", margin + 6, y + 14);
      } else if (kind === "switch") {
        g.fillStyle = "#0f1216";
        g.fillRect(margin, y + 2, W - margin * 2, uH - 4);
        g.fillStyle = "#1c2228";
        for (let i = 0; i < 24; i++) {
          const px = margin + 10 + i * ((W - margin * 2 - 20) / 24);
          g.fillRect(px, y + uH * 0.45, 12, uH * 0.35);
        }
        for (let i = 0; i < 24; i++) {
          const px = margin + 12 + i * ((W - margin * 2 - 20) / 24);
          g.fillStyle = i % 7 === 3 ? "#e09a20" : "#2ad866";
          g.beginPath();
          g.arc(px + 4, y + uH * 0.32, 3.2, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#9aa0a6";
        g.font = "600 16px system-ui, Arial, sans-serif";
        g.fillText("SWITCH 24G", margin + 6, y + 14);
      } else if (kind === "manager") {
        g.fillStyle = "#24282e";
        g.fillRect(margin, y + 3, W - margin * 2, uH - 6);
        g.fillStyle = "#3a3f46";
        for (let i = 0; i < 10; i++) {
          const px = margin + 16 + i * ((W - margin * 2 - 32) / 9);
          g.fillRect(px, y + uH * 0.2, 6, uH * 0.6);
        }
      } else if (kind === "pdu") {
        g.fillStyle = "#1e2228";
        g.fillRect(margin, y + 2, W - margin * 2, uH - 4);
        g.fillStyle = "#3d434c";
        for (let i = 0; i < 6; i++) {
          const px = margin + 20 + i * 70;
          g.beginPath();
          g.arc(px + 18, y + uH * 0.55, 11, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#9aa0a6";
        g.font = "600 16px system-ui, Arial, sans-serif";
        g.fillText("PDU 16A", margin + 6, y + 14);
      } else {
        g.fillStyle = "#1a1d22";
        g.fillRect(margin, y + 2, W - margin * 2, uH - 4);
        g.fillStyle = "#2a2e34";
        for (let i = 0; i < 8; i++) g.fillRect(margin + 20 + i * 54, y + uH * 0.35, 36, uH * 0.3);
      }
      // rack-unit screws and a faint U tick
      g.fillStyle = "#6a6e74";
      g.beginPath();
      g.arc(14, y + uH * 0.5, 3, 0, Math.PI * 2);
      g.arc(W - 14, y + uH * 0.5, 3, 0, Math.PI * 2);
      g.fill();
      if (u % 2 === 0) {
        g.fillStyle = "#555a60";
        g.font = "10px system-ui, Arial, sans-serif";
        g.textAlign = "center";
        g.fillText(String(u + 1), 14, y + uH - 3);
      }
    }
    // front rails
    g.fillStyle = "#2e3238";
    g.fillRect(0, 0, 22, H);
    g.fillRect(W - 22, 0, 22, H);
  }, W, H);
}

function networkRack(put: Put, r: { x0: number; y0: number; x1: number; y1: number }) {
  const x0 = r.x0, x1 = r.x1, z0 = r.y0, z1 = r.y1;
  const top = 2.0;
  const base = 0.08;
  // cabinet shell
  put("rackBlack", box(x0, 0.048, z0, x1, base, z1));
  put("rackBlack", box(x0, top - 0.04, z0, x1, top, z1));
  put("rackBlack", box(x0, base, z0, x0 + 0.022, top - 0.04, z1));
  put("rackBlack", box(x1 - 0.022, base, z0, x1, top - 0.04, z1));
  put("rackBlack", box(x0 + 0.018, base, z1 - 0.02, x1 - 0.018, top - 0.04, z1)); // rear
  // front vertical rails, slightly proud
  put("metal", box(x0 + 0.02, base, z0 + 0.012, x0 + 0.04, top - 0.04, z0 + 0.028));
  put("metal", box(x1 - 0.04, base, z0 + 0.012, x1 - 0.02, top - 0.04, z0 + 0.028));
  // 19" equipment face (canvas) looking south, into the room
  const map = rackFrontTex();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.2 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.08, top - base - 0.04), mat);
  face.position.set((x0 + x1) / 2, (base + top - 0.04) / 2, z0 + 0.03);
  face.rotation.y = Math.PI; // face south (plan -y); world.z is flipped by the root
  face.scale.x = -1;
  face.name = "rack-front";
  pending.push(face);
  // Emissive LEDs on the two switch rows (U 25-26 and 33-34, 0-based 24-25 / 32-33).
  const uH = (top - base - 0.04) / 42;
  const y0 = base;
  for (const u0 of [24, 32]) {
    const ly = y0 + (u0 + 0.7) * uH;
    for (let i = 0; i < 12; i++) {
      const lx = x0 + 0.07 + i * ((x1 - x0 - 0.14) / 11);
      const led = i % 7 === 3 ? "ledAmber" : "ledGreen";
      put(led, box(lx - 0.006, ly - 0.006, z0 + 0.028, lx + 0.006, ly + 0.006, z0 + 0.038));
    }
  }
  // short cable tails up into the tray
  const cx = (x0 + x1) / 2;
  put("cableOrange", box(cx - 0.04, top - 0.02, z0 + 0.18, cx - 0.02, 2.72, z0 + 0.21));
  put("cableBlue", box(cx + 0.0, top - 0.02, z0 + 0.22, cx + 0.02, 2.72, z0 + 0.25));
  put("cableYellow", box(cx + 0.04, top - 0.02, z0 + 0.26, cx + 0.06, 2.72, z0 + 0.29));
}

function electricalPanel(put: Put, wallX: number, y0: number, y1: number, z0: number, z1: number) {
  // wallX is the interior east face; the box hangs into the room (−x).
  const t = 0.12;
  put("panelGray", box(wallX - t, z0, y0, wallX, z1, y1));
  put("steelFire", box(wallX - t - 0.008, z0 - 0.012, y0 - 0.012, wallX - t + 0.004, z1 + 0.012, y1 + 0.012)); // door
  put("steelBrush", box(wallX - t - 0.03, (z0 + z1) / 2 - 0.02, y0 + 0.04, wallX - t - 0.008, (z0 + z1) / 2 + 0.02, y0 + 0.1));
  // small warning plate
  put("ledAmber", box(wallX - t - 0.01, z1 - 0.08, (y0 + y1) / 2 - 0.04, wallX - t - 0.002, z1 - 0.04, (y0 + y1) / 2 + 0.04));
}

function telecomBox(put: Put, wallX: number, y0: number, y1: number, z0: number, z1: number) {
  const t = 0.1;
  put("panelGray", box(wallX, z0, y0, wallX + t, z1, y1));
  put("steelFire", box(wallX + t - 0.004, z0 - 0.01, y0 - 0.01, wallX + t + 0.006, z1 + 0.01, y1 + 0.01));
  put("steelBrush", box(wallX + t + 0.006, (z0 + z1) / 2 - 0.015, (y0 + y1) / 2 - 0.04, wallX + t + 0.024, (z0 + z1) / 2 + 0.015, (y0 + y1) / 2 + 0.04));
}

function cableTray(put: Put) {
  // Ladder tray over the racks (east–west) at 2.70 m, plus a short spur along the east wall.
  const z = 2.7;
  const rail = 0.03;
  const w = 0.28;
  const yMid = 27.35;
  const x0 = 24.12, x1 = 25.42;
  put("steelBrush", box(x0, z, yMid - w / 2, x1, z + rail, yMid - w / 2 + 0.016));
  put("steelBrush", box(x0, z, yMid + w / 2 - 0.016, x1, z + rail, yMid + w / 2));
  for (let x = x0 + 0.08; x < x1; x += 0.16) {
    put("steelBrush", box(x, z, yMid - w / 2, x + 0.016, z + 0.012, yMid + w / 2));
  }
  // cables in the tray
  put("cableOrange", box(x0, z + 0.012, yMid - 0.06, x1, z + 0.028, yMid - 0.04));
  put("cableBlue", box(x0, z + 0.012, yMid - 0.02, x1, z + 0.028, yMid + 0.0));
  put("cableYellow", box(x0, z + 0.012, yMid + 0.03, x1, z + 0.028, yMid + 0.05));
  // east-wall spur down to the tablero
  const sx = 25.4;
  put("steelBrush", box(sx - w / 2, z, 26.55, sx - w / 2 + 0.016, z + rail, yMid - w / 2));
  put("steelBrush", box(sx + w / 2 - 0.016, z, 26.55, sx + w / 2, z + rail, yMid - w / 2));
  for (let y = 26.6; y < yMid; y += 0.16) {
    put("steelBrush", box(sx - w / 2, z, y, sx + w / 2, z + 0.012, y + 0.016));
  }
  put("cableOrange", box(sx - 0.04, z + 0.012, 26.55, sx - 0.02, z + 0.028, yMid));
  put("cableBlue", box(sx + 0.0, z + 0.012, 26.55, sx + 0.02, z + 0.028, yMid));
  // drop toward the tablero
  put("cableOrange", box(sx - 0.04, 2.68, 26.58, sx - 0.02, 2.68 + 0.02, 26.7));
  put("cableOrange", box(sx - 0.04, 2.55, 26.58, sx - 0.02, 2.7, 26.6));
}

export { buildTechRoom };
