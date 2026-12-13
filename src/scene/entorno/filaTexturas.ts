/**
 * (t73) Materiales procedurales (canvas) de la fila comercial del fondo de nuestra calle
 * (fondoCl21.ts): enchapes con mapa de normales sutil (ladrillo a la vista, laja, tablas de
 * madera, estuco), persianas acanaladas, banderines, columnas a franjas, murales de las materas
 * y todos los letreros / pendones con texto legible. Texturas de 256–1024 px.
 */
import * as THREE from "three";

type G = CanvasRenderingContext2D;

function hash(n: number) {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function canvas(w: number, h: number, draw: (g: G) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  draw(g);
  return c;
}
function tex(c: HTMLCanvasElement, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = 8;
  return t;
}
/** Normal map (tangent space) from a grey height canvas (white = high). */
function normalFrom(hc: HTMLCanvasElement, strength = 2.0) {
  const w = hc.width;
  const h = hc.height;
  const src = hc.getContext("2d")!.getImageData(0, 0, w, h).data;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const og = out.getContext("2d")!;
  const img = og.createImageData(w, h);
  const H = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      img.data[i] = Math.round(((-dx / l) * 0.5 + 0.5) * 255);
      img.data[i + 1] = Math.round(((dy / l) * 0.5 + 0.5) * 255);
      img.data[i + 2] = Math.round(((1 / l) * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  og.putImageData(img, 0, 0);
  return tex(out, false);
}
const std = (color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

/** Material con color + relieve (mismo trazado dibujado dos veces: color y altura). */
function relief(w: number, h: number, draw: (g: G, height: boolean) => void, roughness: number, strength = 2) {
  const c = canvas(w, h, (g) => draw(g, false));
  const hc = canvas(w, h, (g) => draw(g, true));
  return new THREE.MeshStandardMaterial({ map: tex(c), normalMap: normalFrom(hc, strength), normalScale: new THREE.Vector2(0.6, 0.6), roughness, metalness: 0 });
}

const text = (g: G, s: string, x: number, y: number, px: number, color: string, weight = "bold", font = "Arial, Helvetica, sans-serif", align: CanvasTextAlign = "center") => {
  g.fillStyle = color;
  g.font = weight + " " + px + "px " + font;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillText(s, x, y);
};
/** Letrero / pendón: textura sin repetición (planos con UV propias). */
function sign(w: number, h: number, draw: (g: G, w: number, h: number) => void, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ map: tex(canvas(w, h, (g) => draw(g, w, h)), true, false), roughness: 0.55, metalness: 0, ...extra });
}
/** Plato de comida visto desde arriba (fotos de los letreros). */
function plate(g: G, cx: number, cy: number, r: number, seed: number) {
  const R = rng(seed);
  g.fillStyle = "#f6f3ec";
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#e3ddd0";
  g.beginPath();
  g.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
  g.fill();
  const foods = ["#c98a3a", "#8b3b1e", "#e8c45a", "#5f9a3a", "#d24a2a", "#f1e2b0", "#6b3a20"];
  for (let i = 0; i < 6; i++) {
    g.fillStyle = foods[Math.floor(R() * foods.length)];
    g.beginPath();
    g.ellipse(cx + (R() - 0.5) * r * 0.8, cy + (R() - 0.5) * r * 0.8, r * (0.18 + R() * 0.2), r * (0.12 + R() * 0.16), R() * 3, 0, Math.PI * 2);
    g.fill();
  }
}
/** Escudo/logo circular genérico. */
function roundLogo(g: G, cx: number, cy: number, r: number, bg: string, fg: string, letter: string, px: number) {
  g.fillStyle = bg;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  text(g, letter, cx, cy + px * 0.05, px, fg, "bold", "Georgia, serif");
}

/** Mural de matera: paisaje sencillo y distinto por semilla (cascada, río, montañas, aves, flores). */
function mural(seed: number) {
  const R = rng(seed * 977 + 13);
  return canvas(512, 512, (g) => {
    const skies = [["#7cc6f0", "#d8f1ff"], ["#f6b26b", "#fde6b8"], ["#5aa0e6", "#bfe4ff"], ["#9ad1c4", "#e9fbf4"]];
    const sk = skies[seed % skies.length];
    const grd = g.createLinearGradient(0, 0, 0, 300);
    grd.addColorStop(0, sk[0]);
    grd.addColorStop(1, sk[1]);
    g.fillStyle = grd;
    g.fillRect(0, 0, 512, 512);
    // sol
    g.fillStyle = "#ffd23f";
    g.beginPath();
    g.arc(80 + R() * 350, 70 + R() * 50, 26 + R() * 14, 0, Math.PI * 2);
    g.fill();
    // montañas en capas
    const greens = ["#2e7d32", "#43a047", "#1b5e20", "#66bb6a", "#2f6b4f"];
    for (let l = 0; l < 3; l++) {
      g.fillStyle = greens[(seed + l) % greens.length];
      g.beginPath();
      g.moveTo(0, 512);
      const base = 190 + l * 60;
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, base - 70 * Math.abs(Math.sin(x * 0.012 + seed + l * 1.7)) - R() * 18);
      g.lineTo(512, 512);
      g.fill();
    }
    // cascada o río
    if (seed % 2 === 0) {
      const x0 = 180 + R() * 120;
      const wg = g.createLinearGradient(x0, 0, x0 + 60, 0);
      wg.addColorStop(0, "#d9f3ff");
      wg.addColorStop(0.5, "#ffffff");
      wg.addColorStop(1, "#bfe6fb");
      g.fillStyle = wg;
      g.fillRect(x0, 170, 58, 220);
      g.fillStyle = "#4fb3e8";
      g.beginPath();
      g.ellipse(x0 + 29, 395, 120, 34, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillStyle = "#3fa7e0";
      g.beginPath();
      g.moveTo(230, 300);
      g.bezierCurveTo(300, 360, 120, 420, 260, 512);
      g.lineTo(420, 512);
      g.bezierCurveTo(260, 430, 420, 360, 270, 300);
      g.fill();
    }
    // aves
    g.strokeStyle = "#222";
    g.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const bx = 60 + R() * 400;
      const by = 60 + R() * 110;
      g.beginPath();
      g.moveTo(bx - 14, by);
      g.quadraticCurveTo(bx - 6, by - 10, bx, by);
      g.quadraticCurveTo(bx + 6, by - 10, bx + 14, by);
      g.stroke();
    }
    // flores de colores vivos en primer plano
    const fl = ["#e53935", "#fdd835", "#8e24aa", "#ff7043", "#ec407a", "#ffffff"];
    for (let i = 0; i < 26; i++) {
      const fx = R() * 512;
      const fy = 420 + R() * 90;
      g.fillStyle = "#2e7d32";
      g.fillRect(fx - 2, fy, 4, 30);
      g.fillStyle = fl[Math.floor(R() * fl.length)];
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.arc(fx + Math.cos(k * 1.256) * 9, fy + Math.sin(k * 1.256) * 9, 7, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#ffd23f";
      g.beginPath();
      g.arc(fx, fy, 5, 0, Math.PI * 2);
      g.fill();
    }
    // tucán o guacamaya (ave grande)
    const ax = 380 + R() * 80;
    const ay = 250 + R() * 60;
    g.fillStyle = seed % 3 === 0 ? "#d32f2f" : "#111";
    g.beginPath();
    g.ellipse(ax, ay, 22, 34, 0.3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = seed % 3 === 0 ? "#1e88e5" : "#ffb300";
    g.beginPath();
    g.ellipse(ax + 24, ay - 22, 24, 9, -0.2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 10;
    g.strokeRect(5, 5, 502, 502);
  });
}

/** QR de aspecto real (módulos aleatorios con los tres patrones de posición). */
function qr(g: G, x: number, y: number, s: number, seed: number) {
  const n = 25;
  const m = s / n;
  const R = rng(seed);
  g.fillStyle = "#ffffff";
  g.fillRect(x - m, y - m, s + 2 * m, s + 2 * m);
  g.fillStyle = "#000000";
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (R() > 0.52) g.fillRect(x + i * m, y + j * m, m, m);
  for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    g.fillStyle = "#000";
    g.fillRect(x + fx * m, y + fy * m, 7 * m, 7 * m);
    g.fillStyle = "#fff";
    g.fillRect(x + (fx + 1) * m, y + (fy + 1) * m, 5 * m, 5 * m);
    g.fillStyle = "#000";
    g.fillRect(x + (fx + 2) * m, y + (fy + 2) * m, 3 * m, 3 * m);
  }
}

export const MATERA_MURALS = 8;

export function filaMaterials(): Record<string, THREE.Material> {
  const out: Record<string, THREE.Material> = {};
  // ---------- enchapes con relieve
  out.fEstuco = relief(256, 256, (g, H) => {
    g.fillStyle = H ? "#808080" : "#f2efe8";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const v = hash(i * 3.1);
      g.fillStyle = H ? "rgba(" + (v > 0.5 ? "255,255,255" : "0,0,0") + ",0.25)" : "rgba(120,110,95," + (v * 0.06).toFixed(3) + ")";
      g.fillRect(hash(i + 1) * 256, hash(i + 2) * 256, 2, 2);
    }
  }, 0.9, 1.2);
  out.fEstucoArena = relief(256, 256, (g, H) => {
    g.fillStyle = H ? "#808080" : "#d9bf96";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const v = hash(i * 1.7);
      g.fillStyle = H ? "rgba(" + (v > 0.5 ? "255,255,255" : "0,0,0") + ",0.25)" : "rgba(110,80,50," + (v * 0.08).toFixed(3) + ")";
      g.fillRect(hash(i + 5) * 256, hash(i + 6) * 256, 2, 2);
    }
  }, 0.9, 1.2);
  // ladrillo rojo a la vista (soga, 0.25 x 0.065 m con junta de 1 cm): tile 1.0 x 0.5 m
  out.fLadrillo = relief(512, 256, (g, H) => {
    g.fillStyle = H ? "#202020" : "#b9ada0";
    g.fillRect(0, 0, 512, 256);
    const bw = 128;
    const bh = 32;
    for (let r = 0; r < 8; r++)
      for (let k = -1; k < 5; k++) {
        const n = hash(r * 41 + k * 7);
        const x = k * bw + (r % 2 ? bw / 2 : 0) + 3;
        if (H) g.fillStyle = "rgb(" + (200 + n * 40) + "," + (200 + n * 40) + "," + (200 + n * 40) + ")";
        else {
          const R0 = 150 + Math.floor(n * 45);
          g.fillStyle = "rgb(" + R0 + "," + Math.floor(R0 * 0.42) + "," + Math.floor(R0 * 0.3) + ")";
        }
        g.fillRect(x, r * bh + 3, bw - 6, bh - 6);
        if (!H) {
          g.fillStyle = "rgba(0,0,0,0.08)";
          g.fillRect(x, r * bh + bh - 8, bw - 6, 5);
        }
      }
  }, 0.88, 3);
  // laja / piedra café clara en hiladas irregulares: tile 1.2 x 0.6 m
  out.fLaja = relief(512, 256, (g, H) => {
    g.fillStyle = H ? "#151515" : "#6e5a45";
    g.fillRect(0, 0, 512, 256);
    let y = 0;
    let row = 0;
    while (y < 256) {
      const rh = 26 + Math.floor(hash(row * 9.1) * 26);
      let x = -Math.floor(hash(row * 3.3) * 80);
      let k = 0;
      while (x < 512) {
        const sw = 50 + Math.floor(hash(row * 17 + k * 5) * 110);
        const n = hash(row * 31 + k * 11);
        if (H) g.fillStyle = "rgb(" + Math.floor(170 + n * 80) + "," + Math.floor(170 + n * 80) + "," + Math.floor(170 + n * 80) + ")";
        else g.fillStyle = "rgb(" + Math.floor(176 + n * 40) + "," + Math.floor(150 + n * 34) + "," + Math.floor(116 + n * 28) + ")";
        g.fillRect(x + 2, y + 2, sw - 4, rh - 4);
        x += sw;
        k++;
      }
      y += rh;
      row++;
    }
  }, 0.85, 3);
  // tablas horizontales de madera café oscura (antepechos de E1): tile 1.0 x 0.5
  out.fTablas = relief(512, 256, (g, H) => {
    g.fillStyle = H ? "#101010" : "#2a1a10";
    g.fillRect(0, 0, 512, 256);
    for (let r = 0; r < 4; r++) {
      const y0 = r * 64 + 2;
      if (H) {
        const gr = g.createLinearGradient(0, y0, 0, y0 + 60);
        gr.addColorStop(0, "#c0c0c0");
        gr.addColorStop(0.5, "#ffffff");
        gr.addColorStop(1, "#a0a0a0");
        g.fillStyle = gr;
      } else g.fillStyle = "#4a2e1c";
      g.fillRect(0, y0, 512, 60);
      if (!H)
        for (let i = 0; i < 60; i++) {
          g.strokeStyle = "rgba(20,10,5," + (0.15 + hash(r * 70 + i) * 0.25).toFixed(2) + ")";
          g.lineWidth = 1;
          g.beginPath();
          const yy = y0 + hash(r * 13 + i) * 60;
          g.moveTo(0, yy);
          g.bezierCurveTo(170, yy + 3, 340, yy - 3, 512, yy + 1);
          g.stroke();
        }
    }
  }, 0.7, 2.5);
  // madera café oscura (carpinterías), naranja (vigas de E5), crema (estructura del hastial de E3)
  const veta = (base: [number, number, number]) =>
    new THREE.MeshStandardMaterial({
      roughness: 0.65,
      map: tex(
        canvas(128, 512, (g) => {
          g.fillStyle = "rgb(" + base.join(",") + ")";
          g.fillRect(0, 0, 128, 512);
          for (let i = 0; i < 90; i++) {
            g.strokeStyle = "rgba(0,0,0," + (0.05 + hash(i * 2.3 + base[0]) * 0.12).toFixed(2) + ")";
            g.beginPath();
            const x = hash(i * 7.7 + base[1]) * 128;
            g.moveTo(x, 0);
            g.bezierCurveTo(x + 6, 170, x - 6, 340, x + 2, 512);
            g.stroke();
          }
        }),
      ),
    });
  out.fMaderaOscura = veta([74, 44, 26]);
  out.fMaderaNaranja = veta([196, 110, 46]);
  out.fMaderaCrema = veta([232, 222, 196]);
  out.fMaderaPergola = veta([58, 36, 22]);
  // persianas acanaladas (azul de E2 y metálica gris)
  const persiana = (c: string, d: string) =>
    relief(128, 128, (g, H) => {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = H ? (i % 2 ? "#ffffff" : "#606060") : i % 2 ? c : d;
        g.fillRect(0, i * 8, 128, 8);
      }
    }, 0.45, 2.5);
  out.fPersianaAzul = persiana("#2f63b5", "#24508f");
  out.fPersianaGris = persiana("#b8bcbf", "#9a9fa3");
  // columnas a franjas verticales de colores (entrada de E2)
  out.fFranjas = new THREE.MeshStandardMaterial({
    roughness: 0.5,
    map: tex(canvas(160, 32, (g) => ["#e53935", "#fdd835", "#43a047", "#1e5bd6", "#8e24aa"].forEach((c, i) => ((g.fillStyle = c), g.fillRect(i * 32, 0, 32, 32))))),
  });
  // banderines (rombos y triángulos de colores sobre blanco) bajo los bordes de losa de E2
  out.fBanderines = new THREE.MeshStandardMaterial({
    roughness: 0.5,
    map: tex(
      canvas(512, 64, (g) => {
        g.fillStyle = "#ffffff";
        g.fillRect(0, 0, 512, 64);
        const cols = ["#e53935", "#fdd835", "#43a047", "#1e5bd6"];
        for (let i = 0; i < 16; i++) {
          g.fillStyle = cols[i % 4];
          const x = i * 32;
          if (i % 2) {
            g.beginPath();
            g.moveTo(x, 4);
            g.lineTo(x + 32, 4);
            g.lineTo(x + 16, 60);
            g.fill();
          } else {
            g.beginPath();
            g.moveTo(x + 16, 4);
            g.lineTo(x + 30, 32);
            g.lineTo(x + 16, 60);
            g.lineTo(x + 2, 32);
            g.fill();
          }
        }
      }),
    ),
  });
  // ---------- colores lisos
  Object.assign(out, {
    fBlancoLosa: std("#f7f6f2", 0.7),
    fInterior: std("#1c1916", 0.95),
    fVidrio: std("#26343a", 0.08, { metalness: 0.5, envMapIntensity: 1.2 }),
    fVidrioAzul: std("#1b3f9e", 0.12, { metalness: 0.35, envMapIntensity: 1.3 }),
    fNegro: std("#151515", 0.45, { metalness: 0.4 }),
    fAluminio: std("#a9adb1", 0.35, { metalness: 0.7 }),
    fTerracota: std("#a9542f", 0.8),
    fTejaBorde: std("#7a3a22", 0.7),
    fToldoVerde: std("#1f4d2b", 0.8, { side: THREE.DoubleSide }),
    fToldoOscuro: std("#2b2b30", 0.8, { side: THREE.DoubleSide }),
    fLamina: std("#e8efe9", 0.3, { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }),
    fLampara: std("#fff2c6", 0.4, { emissive: "#ffcf73", emissiveIntensity: 0.9 }),
    fConcretoMatera: std("#9b9a94", 0.9),
    fSombBlanca: std("#f5f3ee", 0.85, { side: THREE.DoubleSide }),
    fSombVerde: std("#bfe3a8", 0.85, { side: THREE.DoubleSide }),
    fSillaAmarilla: std("#f2c230", 0.6),
    fSillaVerde: std("#3c9c4a", 0.6),
    fSillaAzul: std("#2f6fc2", 0.6),
    fSillaRoja: std("#cf3b2e", 0.6),
    fFlorRoja: std("#d6202a", 0.7),
    fParabolica: std("#e9e9e6", 0.5, { side: THREE.DoubleSide }),
  });
  const rainbow = ["#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e5bd6", "#8e24aa"];
  rainbow.forEach((c, i) => (out["fArco" + i] = std(c, 0.45)));
  for (let i = 0; i < MATERA_MURALS; i++) out["fMatera" + i] = new THREE.MeshStandardMaterial({ map: tex(mural(i), true, false), roughness: 0.75 });

  // ---------- letreros y pendones
  out.sCoopicredito = sign(128, 1024, (g, w, h) => {
    g.fillStyle = "#0b6b3a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f4c21b";
    g.fillRect(0, 0, w, 10);
    g.fillRect(0, h - 10, w, 10);
    roundLogo(g, w / 2, 70, 44, "#ffffff", "#0b6b3a", "C", 56);
    const s = "COOPICREDITO";
    for (let i = 0; i < s.length; i++) text(g, s[i], w / 2, 160 + i * 70, 62, "#ffffff");
  });
  out.sTrapiche = sign(1024, 160, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#3b2416");
    gr.addColorStop(1, "#24150c");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = "rgba(0,0,0,0.25)";
      g.beginPath();
      const y = hash(i) * h;
      g.moveTo(0, y);
      g.lineTo(w, y + 4);
      g.stroke();
    }
    g.strokeStyle = "#c79a5a";
    g.lineWidth = 6;
    g.strokeRect(10, 10, w - 20, h - 20);
    text(g, "EL TRAPICHE", w / 2, h / 2 + 4, 104, "#9e1b1b", "bold", "Georgia, 'Times New Roman', serif");
    text(g, "EL TRAPICHE", w / 2 - 3, h / 2 + 1, 104, "#c22a22", "bold", "Georgia, 'Times New Roman', serif");
  });
  out.sCajero = sign(128, 256, (g, w, h) => {
    g.fillStyle = "#e7e7e7";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#c8102e";
    g.fillRect(0, 0, w, 50);
    text(g, "CAJERO", w / 2, 26, 26, "#ffffff");
    g.fillStyle = "#1d2a36";
    g.fillRect(20, 70, w - 40, 70);
    g.fillStyle = "#555";
    for (let i = 0; i < 9; i++) g.fillRect(28 + (i % 3) * 26, 160 + Math.floor(i / 3) * 22, 20, 16);
  });
  out.sPlanex = sign(384, 1152, (g, w, h) => {
    g.fillStyle = "#0d0d0d";
    g.fillRect(0, 0, w, h);
    // logo P blanco en anillo
    g.strokeStyle = "#ffffff";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(w / 2, 150, 82, 0, Math.PI * 2);
    g.stroke();
    text(g, "P", w / 2, 155, 120, "#ffffff", "bold", "Georgia, serif");
    text(g, "PLANEX", w / 2, 300, 86, "#ffffff", "bold");
    g.fillStyle = "#ffffff";
    g.fillRect(60, 350, w - 120, 4);
    const lines = ["Venta de lotes", "Diseño de proyectos", "inmobiliarios", "Diseño arquitectónico"];
    lines.forEach((s, i) => text(g, s, w / 2, 410 + i * 54, 34, "#e6e6e6", "normal"));
    text(g, "Cocorná · Antioquia", w / 2, 650, 28, "#bdbdbd", "normal");
    qr(g, w / 2 - 110, 720, 220, 42);
    text(g, "Escanéame", w / 2, 978, 28, "#ffffff", "normal");
    // logo L2C
    g.strokeStyle = "#ffffff";
    g.lineWidth = 4;
    g.strokeRect(w / 2 - 80, 1030, 160, 76);
    text(g, "L2C", w / 2, 1070, 54, "#ffffff", "bold");
  });
  out.sCascadas = sign(1024, 448, (g, w, h) => {
    // selva verde (foto)
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#1d4d24");
    gr.addColorStop(1, "#0f2e15");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    const R = rng(7);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = ["#2e7d32", "#388e3c", "#1b5e20", "#4caf50", "#66bb6a"][Math.floor(R() * 5)];
      g.beginPath();
      g.arc(R() * w, R() * h * 0.75, 20 + R() * 60, 0, Math.PI * 2);
      g.fill();
    }
    // camino de barro
    g.fillStyle = "#7a5634";
    g.beginPath();
    g.moveTo(0, h);
    g.bezierCurveTo(300, 300, 700, 340, w, 300);
    g.lineTo(w, h);
    g.fill();
    // cuatrimotos
    const quad = (x: number, y: number, s: number, c: string) => {
      g.fillStyle = "#111";
      for (const dx of [-38, 38]) {
        g.beginPath();
        g.arc(x + dx * s, y, 22 * s, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - 60 * s, y - 14 * s);
      g.lineTo(x + 60 * s, y - 14 * s);
      g.lineTo(x + 46 * s, y - 44 * s);
      g.lineTo(x - 50 * s, y - 40 * s);
      g.fill();
      g.fillStyle = "#f2d2b0";
      g.beginPath();
      g.arc(x - 4 * s, y - 78 * s, 14 * s, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#1e5bd6";
      g.fillRect(x - 16 * s, y - 66 * s, 26 * s, 26 * s);
    };
    quad(260, 380, 1.3, "#d32f2f");
    quad(520, 360, 1.0, "#f9a825");
    quad(720, 350, 0.85, "#1565c0");
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.fillRect(0, 0, w, 150);
    text(g, "CASCADAS", w / 2, 78, 120, "#ffffff", "bold");
    text(g, "Tours en cuatrimoto · Cocorná", w / 2, 160, 40, "#ffffff", "bold");
  });
  out.sFotosPlatos = sign(1024, 128, (g, w, h) => {
    g.fillStyle = "#3a2618";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) plate(g, 64 + i * 128, h / 2, 54, 100 + i);
  });
  out.sSaborM = sign(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#f6c21b";
    g.beginPath();
    g.arc(w / 2, h / 2, 124, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#8a1a12";
    g.lineWidth = 8;
    g.stroke();
    text(g, "M", w / 2, h / 2 - 8, 150, "#8a1a12", "bold", "Georgia, serif");
    text(g, "Sabor", w / 2, h / 2 + 82, 36, "#8a1a12", "bold");
  }, { transparent: true, alphaTest: 0.5 });
  out.sVenus = sign(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#f2662a");
    gr.addColorStop(1, "#c8261b");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    plate(g, 150, h / 2, 74, 5);
    plate(g, w - 150, h / 2, 74, 9);
    text(g, "RESTAURANTE", w / 2, 62, 56, "#ffffff", "bold");
    text(g, "SAZÓN CASERO", w / 2, 132, 66, "#ffe14a", "bold");
    text(g, "VENUS", w / 2, 205, 70, "#ffffff", "bold", "Georgia, serif");
  });
  out.sFlota = sign(1024, 96, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#1c4fa1";
    g.fillRect(0, h - 22, w, 22);
    g.fillRect(0, 0, w, 10);
    text(g, "FLOTA GRANADA S.A.", w / 2, 44, 50, "#1c4fa1", "bold");
  });
  out.sCastors = sign(256, 96, (g, w, h) => {
    g.fillStyle = "#1b1b1b";
    g.fillRect(0, 0, w, h);
    text(g, "Castor's", w / 2, h / 2 + 3, 52, "#f2d27a", "bold italic", "Georgia, serif");
  });
  out.sPipeBar = sign(1024, 128, (g, w, h) => {
    g.fillStyle = "#f07a14";
    g.fillRect(0, 0, w, h);
    text(g, "RESTAURANTE & BAR", w / 2, 40, 40, "#ffffff", "bold");
    text(g, "EL BALCÓN DE PIPE", w / 2, 92, 58, "#ffffff", "bold");
  });
  out.sRestLima = sign(1024, 224, (g, w, h) => {
    g.fillStyle = "#b8e23a";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#2f6d1a";
    g.lineWidth = 8;
    g.strokeRect(8, 8, w - 16, h - 16);
    text(g, "RESTAURANTE", (w - 190) / 2 + 10, h / 2 + 6, 100, "#c2181b", "bold");
    g.fillStyle = "#2f6d1a";
    g.fillRect(w - 170, 50, 140, 124);
    text(g, "2°", w - 100, 92, 54, "#ffffff", "bold");
    text(g, "Piso", w - 100, 146, 40, "#ffffff", "bold");
  });
  out.sRestBlanco = sign(1024, 128, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    text(g, "RESTAURANTE", w / 2 + 70, h / 2 + 4, 84, "#111111", "bold");
    roundLogo(g, 110, h / 2, 54, "#f07a14", "#ffffff", "P", 56);
    text(g, "El Balcón de Pipe", 110, h - 10, 16, "#111", "bold");
  });
  out.sRaices = sign(1024, 160, (g, w, h) => {
    g.fillStyle = "#c4161c";
    g.fillRect(0, 0, w, h);
    text(g, "RESTAURANTE", w / 2, 50, 54, "#ffe14a", "bold");
    text(g, "RAÍCES", w / 2, 116, 76, "#ffffff", "bold", "Georgia, serif");
  });
  out.sMerca = sign(1024, 160, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#d4161c";
    g.fillRect(0, 0, w, 26);
    g.fillRect(0, h - 26, w, 26);
    text(g, "MERCA BARATO", w / 2, h / 2 + 4, 96, "#d4161c", "bold");
  });
  out.sMenu = sign(256, 384, (g, w, h) => {
    g.fillStyle = "#1f2a24";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#8a6a44";
    g.lineWidth = 14;
    g.strokeRect(0, 0, w, h);
    text(g, "MENÚ", w / 2, 50, 46, "#ffffff", "bold", "Georgia, serif");
    ["Bandeja paisa", "Trucha frita", "Sancocho", "Jugos naturales", "Café"].forEach((s, i) => text(g, s, w / 2, 110 + i * 46, 26, "#f2e6c8", "normal"));
    text(g, "Almuerzo del día", w / 2, 350, 24, "#ffd54f", "bold");
  });
  return out;
}

export const FILA_MATERIALS = [
  "fEstuco", "fEstucoArena", "fLadrillo", "fLaja", "fTablas", "fMaderaOscura", "fMaderaNaranja", "fMaderaCrema", "fMaderaPergola",
  "fPersianaAzul", "fPersianaGris", "fFranjas", "fBanderines", "fBlancoLosa", "fInterior", "fVidrio", "fVidrioAzul", "fNegro",
  "fAluminio", "fTerracota", "fTejaBorde", "fToldoVerde", "fToldoOscuro", "fLamina", "fLampara", "fConcretoMatera", "fSombBlanca",
  "fSombVerde", "fSillaAmarilla", "fSillaVerde", "fSillaAzul", "fSillaRoja", "fFlorRoja", "fParabolica",
  "fArco0", "fArco1", "fArco2", "fArco3", "fArco4", "fArco5",
  ...Array.from({ length: MATERA_MURALS }, (_, i) => "fMatera" + i),
  "sCoopicredito", "sTrapiche", "sCajero", "sPlanex", "sCascadas", "sFotosPlatos", "sSaborM", "sVenus", "sFlota", "sCastors",
  "sPipeBar", "sRestLima", "sRestBlanco", "sRaices", "sMerca", "sMenu",
];
/** m por repetición (UV de caja en mundo). */
export const FILA_TILE: Record<string, number | [number, number]> = {
  fEstuco: 1.6, fEstucoArena: 1.6, fLadrillo: [1.0, 0.5], fLaja: [1.2, 0.6], fTablas: [1.0, 0.5], fMaderaOscura: [0.25, 1.0],
  fMaderaNaranja: [0.25, 1.0], fMaderaCrema: [0.25, 1.0], fMaderaPergola: [0.25, 1.0], fPersianaAzul: [1.0, 0.6], fPersianaGris: [1.0, 0.6],
  fFranjas: [0.5, 0.5], fBanderines: [1.2, 0.15],
};
