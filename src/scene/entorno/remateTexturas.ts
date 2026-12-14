/**
 * (t86) Materiales procedurales (canvas) del remate de la fila de la Cl. 21 (MOLINOS & PAN, HOTEL
 * LAS ACACIAS) y de las casas a los lados de la iglesia: zócalo de laja gris oscura, estucos de cal,
 * madera rojo-oscura de balcones, postigos naranja, mosaico de las materas, pinturas de los carros
 * y los letreros con texto legible (Street View, ago. 2025).
 */
import * as THREE from "three";
import { type G, canvas, hash, relief, rng, sign, tex, text } from "./filaTexturas.ts";

const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

/** Estuco de cal con grano y manchas suaves. */
function estuco(base: string, seed: number) {
  return relief(256, 256, (g, H) => {
    g.fillStyle = H ? "#808080" : base;
    g.fillRect(0, 0, 256, 256);
    const R = rng(seed);
    for (let i = 0; i < 2400; i++) {
      const v = R();
      g.fillStyle = H ? (v > 0.5 ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.18)") : v > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(60,50,40,0.05)";
      g.fillRect(R() * 256, R() * 256, 1 + R() * 3, 1 + R() * 3);
    }
    if (!H) {
      for (let i = 0; i < 6; i++) {
        const gr = g.createRadialGradient(R() * 256, R() * 256, 4, R() * 256, R() * 256, 60 + R() * 60);
        gr.addColorStop(0, "rgba(90,80,60,0.05)");
        gr.addColorStop(1, "rgba(90,80,60,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, 256, 256);
      }
    }
  }, 0.9, 1.2);
}

/** Madera con veta vertical (tablas de balcón, postigos y puertas). */
function madera(base: [number, number, number], seed: number, tablas = 4) {
  return relief(128, 256, (g, H) => {
    const R = rng(seed);
    const w = 128 / tablas;
    for (let k = 0; k < tablas; k++) {
      const n = 0.86 + R() * 0.22;
      g.fillStyle = H ? "#8a8a8a" : "rgb(" + base.map((v) => Math.min(255, Math.floor(v * n))).join(",") + ")";
      g.fillRect(k * w, 0, w, 256);
      for (let i = 0; i < 26; i++) {
        const x = k * w + R() * w;
        g.strokeStyle = H ? "rgba(0,0,0,0.25)" : "rgba(0,0,0," + (0.05 + R() * 0.12) + ")";
        g.lineWidth = 0.6 + R() * 1.4;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + (R() - 0.5) * 6, 90, x + (R() - 0.5) * 6, 170, x + (R() - 0.5) * 4, 256);
        g.stroke();
      }
      g.fillStyle = H ? "#202020" : "rgba(0,0,0,0.45)";
      g.fillRect(k * w, 0, 1.5, 256);
    }
  }, 0.62, 1.6);
}

/** Mosaico de baldosín partido (materas de la terraza): azul, amarillo y verde con junta gris. */
function mosaico(seed: number) {
  const R = rng(seed);
  const cols = ["#1f5fbf", "#2a7de1", "#f4c518", "#f7d84a", "#2e9e46", "#57b85a", "#ffffff", "#1d3f8f"];
  return canvas(256, 256, (g: G) => {
    g.fillStyle = "#b9b4aa";
    g.fillRect(0, 0, 256, 256);
    const s = 16;
    for (let y = 0; y < 256; y += s)
      for (let x = 0; x < 256; x += s) {
        g.fillStyle = cols[Math.floor(R() * cols.length)];
        const j = () => (R() - 0.5) * 3;
        g.beginPath();
        g.moveTo(x + 1.5 + j(), y + 1.5 + j());
        g.lineTo(x + s - 1.5 + j(), y + 1.5 + j());
        g.lineTo(x + s - 1.5 + j(), y + s - 1.5 + j());
        g.lineTo(x + 1.5 + j(), y + s - 1.5 + j());
        g.closePath();
        g.fill();
        g.fillStyle = "rgba(255,255,255,0.18)";
        g.fillRect(x + 3, y + 3, 4, 2);
      }
  });
}

export function remateMaterials(): Record<string, THREE.Material> {
  const out: Record<string, THREE.Material> = {
    rEstucoBlanco: estuco("#f3f0e8", 11),
    rEstucoCrema: estuco("#e6d3ad", 23),
    rEstucoAmarillo: estuco("#efc53c", 37),
    rMaderaRoja: madera([92, 38, 28], 5),
    rMaderaNaranja: madera([214, 86, 38], 9, 3),
    rMaderaCafe: madera([112, 70, 40], 13),
    rNaranjaPintura: std("#e2702c", 0.6),
    rVerdeMoldura: std("#2f7d3f", 0.55),
    rPiedraCafe: relief(128, 128, (g, H) => {
      g.fillStyle = H ? "#7a7a7a" : "#7b5a40";
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 900; i++) {
        const v = hash(i * 3.1);
        g.fillStyle = H ? (v > 0.5 ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)") : v > 0.5 ? "rgba(255,230,200,0.08)" : "rgba(30,15,5,0.12)";
        g.fillRect(hash(i) * 128, hash(i + 0.5) * 128, 2 + v * 4, 2 + v * 3);
      }
      g.strokeStyle = H ? "#202020" : "rgba(40,25,15,0.7)";
      g.lineWidth = 2;
      g.strokeRect(1, 1, 126, 62);
      g.strokeRect(-63, 65, 126, 62);
      g.strokeRect(65, 65, 126, 62);
    }, 0.85, 2.2),
    rTaxi: std("#f2c418", 0.3, { metalness: 0.35 }),
    rPlata: std("#b7bcc1", 0.28, { metalness: 0.6 }),
    rSombBlanca: std("#f4f2ec", 0.85, { side: THREE.DoubleSide }),
    rRojoTablero: std("#c3241e", 0.5),
    rVerdeLetrero: std("#1f8a3c", 0.5),
  };
  // zócalo de laja gris oscura (pizarra) en hiladas de piezas irregulares
  out.rLajaGris = relief(256, 256, (g, H) => {
    g.fillStyle = H ? "#202020" : "#3e4244";
    g.fillRect(0, 0, 256, 256);
    const R = rng(77);
    let y = 0;
    while (y < 256) {
      const rh = 22 + Math.floor(R() * 18);
      let x = -Math.floor(R() * 40);
      while (x < 256) {
        const w = 34 + Math.floor(R() * 46);
        const n = 0.75 + R() * 0.45;
        g.fillStyle = H ? "rgb(" + Math.floor(150 + R() * 70) + ",0,0)".replace(",0,0", "," + Math.floor(150 + R() * 70) + "," + Math.floor(150 + R() * 70)) : "rgb(" + [70, 76, 80].map((v) => Math.floor(v * n)).join(",") + ")";
        g.fillRect(x + 2, y + 2, w - 3, rh - 3);
        if (!H) {
          for (let k = 0; k < 6; k++) {
            g.fillStyle = "rgba(0,0,0," + (0.05 + R() * 0.1) + ")";
            g.fillRect(x + 2 + R() * (w - 6), y + 2 + R() * (rh - 6), 2 + R() * 10, 1);
          }
        }
        x += w;
      }
      y += rh;
    }
  }, 0.7, 2.5);
  out.rMosaico0 = new THREE.MeshStandardMaterial({ map: tex(mosaico(3)), roughness: 0.35 });
  out.rMosaico1 = new THREE.MeshStandardMaterial({ map: tex(mosaico(8)), roughness: 0.35 });

  // ---------- letreros
  out.sMolinos = sign(1024, 160, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#d3201c");
    gr.addColorStop(1, "#a8130f");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.fillRect(0, 8, w, 4);
    g.fillRect(0, h - 12, w, 4);
    // espiga de trigo junto al nombre
    const wheat = (cx: number) => {
      g.strokeStyle = "#f6c932";
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(cx, h - 26);
      g.lineTo(cx, 30);
      g.stroke();
      g.fillStyle = "#f6c932";
      for (let i = 0; i < 6; i++) {
        for (const s of [-1, 1]) {
          g.beginPath();
          g.ellipse(cx + s * 11, 40 + i * 15, 11, 5, s * 0.6, 0, Math.PI * 2);
          g.fill();
        }
      }
    };
    wheat(70);
    wheat(w - 70);
    text(g, "MOLINOS", w / 2 - 120, h / 2 + 4, 92, "#f6c932", "bold", "Georgia, 'Times New Roman', serif");
    text(g, "& PAN", w / 2 + 230, h / 2 + 4, 92, "#ffffff", "bold", "Georgia, 'Times New Roman', serif");
  });
  out.sDiscoteca = sign(1024, 128, (g, w, h) => {
    g.fillStyle = "#0e0e0e";
    g.fillRect(0, 0, w, h);
    text(g, "DISCOTECA BAR LAS ACACIAS", w / 2, h / 2 + 3, 70, "#ffffff", "bold");
  });
  out.sHotel = sign(1024, 128, (g, w, h) => {
    g.fillStyle = "#0e0e0e";
    g.fillRect(0, 0, w, h);
    text(g, "HOTEL LAS ACACIAS", w / 2, h / 2 + 3, 84, "#ffffff", "bold");
  });
  out.sSanMiguel = sign(1024, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    text(g, "San Miguel", w / 2 + 3, h / 2 + 5, 120, "rgba(0,0,0,0.25)", "bold italic", "Georgia, 'Times New Roman', serif");
    text(g, "San Miguel", w / 2, h / 2 + 2, 120, "#7a3e17", "bold italic", "Georgia, 'Times New Roman', serif");
  }, { transparent: true, alphaTest: 0.5 });
  return out;
}

export const REMATE_MATERIALS = [
  "rEstucoBlanco", "rEstucoCrema", "rEstucoAmarillo", "rMaderaRoja", "rMaderaNaranja", "rMaderaCafe", "rNaranjaPintura", "rVerdeMoldura",
  "rPiedraCafe", "rTaxi", "rPlata", "rSombBlanca", "rRojoTablero", "rVerdeLetrero", "rLajaGris", "rMosaico0", "rMosaico1",
  "sMolinos", "sDiscoteca", "sHotel", "sSanMiguel",
];
/** m por repetición (UV de caja en mundo). */
export const REMATE_TILE: Record<string, number | [number, number]> = {
  rEstucoBlanco: 1.6, rEstucoCrema: 1.6, rEstucoAmarillo: 1.6, rMaderaRoja: [0.4, 1.0], rMaderaNaranja: [0.45, 1.0], rMaderaCafe: [0.4, 1.0],
  rPiedraCafe: [0.6, 0.6], rLajaGris: [1.1, 1.1], rMosaico0: [0.5, 0.5], rMosaico1: [0.5, 0.5],
};
