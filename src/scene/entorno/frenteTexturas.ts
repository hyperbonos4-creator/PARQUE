/**
 * (t74) Materiales procedurales (canvas) del frente del parque visto desde la entrada principal:
 * lámina ondulada oxidada / pintada vieja / galvanizada con manchas de óxido y chorreaduras,
 * pañete blanco, baranda de madera rojiza, baldosa de barro de las huellas, techo de madera
 * oscura, persianas oxidadas, tablas de casetas, canastas plásticas verdes, mantel a cuadros,
 * losa verde grisáceo, pies derechos ocre, hojas y flores de los arbustos de las materas y el
 * cuadro pintado bajo la escalera del kiosco.
 */
import * as THREE from "three";

type G = CanvasRenderingContext2D;

function hash(n: number) {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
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
function relief(w: number, h: number, draw: (g: G, height: boolean) => void, roughness: number, strength = 2, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const c = canvas(w, h, (g) => draw(g, false));
  const hc = canvas(w, h, (g) => draw(g, true));
  return new THREE.MeshStandardMaterial({ map: tex(c), normalMap: normalFrom(hc, strength), normalScale: new THREE.Vector2(0.7, 0.7), roughness, metalness: 0, ...extra });
}
function sign(w: number, h: number, draw: (g: G, w: number, h: number) => void, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ map: tex(canvas(w, h, (g) => draw(g, w, h)), true, false), roughness: 0.6, metalness: 0, ...extra });
}

/**
 * Lámina ondulada vieja: UV propias (u = través de la onda en m, v = a lo largo de la pendiente
 * en m; 1 repetición = 1.0 x 1.0 m). La onda es geometría real (frenteKit.corrugada); aquí solo
 * el color: óxido en manchas, chorreaduras a lo largo de la pendiente, bordes de traslapo.
 */
function lamina(base: [number, number, number], rust: number, seed: number, galv = false) {
  const W = 512;
  return canvas(W, W, (g) => {
    g.fillStyle = "rgb(" + base.join(",") + ")";
    g.fillRect(0, 0, W, W);
    // variación ancha (pintura gastada)
    for (let i = 0; i < 140; i++) {
      const x = hash(seed + i * 1.3) * W;
      const y = hash(seed + i * 2.7) * W;
      const r = 20 + hash(seed + i * 3.1) * 90;
      const k = hash(seed + i * 5.3);
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      const c = galv ? (k > 0.5 ? "200,204,206" : "120,124,126") : k > 0.55 ? "150,70,40" : k > 0.25 ? "96,44,26" : "184,96,58";
      grd.addColorStop(0, "rgba(" + c + "," + (0.18 + rust * 0.25).toFixed(2) + ")");
      grd.addColorStop(1, "rgba(" + c + ",0)");
      g.fillStyle = grd;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    // chorreaduras de óxido (a lo largo de v = pendiente)
    for (let i = 0; i < 90 * rust; i++) {
      const x = hash(seed * 7 + i) * W;
      const y0 = hash(seed * 11 + i) * W;
      const L = 40 + hash(seed * 13 + i) * 260;
      const wdt = 2 + hash(seed * 17 + i) * 7;
      const grd = g.createLinearGradient(0, y0, 0, y0 + L);
      grd.addColorStop(0, "rgba(110,48,22," + (0.45 * rust).toFixed(2) + ")");
      grd.addColorStop(1, "rgba(110,48,22,0)");
      g.fillStyle = grd;
      g.fillRect(x, y0, wdt, L);
      g.fillRect(x - W, y0, wdt, L);
      g.fillRect(x, y0 - W, wdt, L);
    }
    // picaduras
    for (let i = 0; i < 3000 * rust; i++) {
      const k = hash(seed + i * 0.77);
      g.fillStyle = k > 0.6 ? "rgba(70,30,16,0.5)" : "rgba(170,90,50,0.4)";
      g.fillRect(hash(seed + i * 1.91) * W, hash(seed + i * 2.33) * W, 1 + k * 2, 1 + k * 2);
    }
    // traslapo horizontal de láminas (cada 1.0 m) y línea de tornillos
    g.fillStyle = "rgba(40,20,10,0.35)";
    g.fillRect(0, W - 6, W, 6);
    for (let x = 8; x < W; x += 39) {
      g.fillStyle = "rgba(30,20,15,0.8)";
      g.beginPath();
      g.arc(x, 24, 3, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** Piedra gris irregular (calles y plaza, Street View): hiladas de alturas variables, piezas de
 *  anchos variables con aristas redondeadas, juntas oscuras; relieve por mapa de normales. */
function piedraGris(seed: number, rowMin: number, rowVar: number, wMin: number, wVar: number, base: number, spread: number) {
  const S = 512;
  type Stone = { x: number; y: number; w: number; h: number; v: number };
  const stones: Stone[] = [];
  let y = 0;
  let row = 0;
  const rows: number[] = [];
  while (y < S) {
    let rh = rowMin + Math.floor(hash(seed + row * 7.7) * rowVar);
    if (S - (y + rh) < rowMin) rh = S - y;
    rows.push(rh);
    let x = -Math.floor(hash(seed + row * 3.1) * wMin);
    const x0 = x;
    let k = 0;
    while (x < x0 + S) {
      let sw = wMin + Math.floor(hash(seed + row * 17 + k * 5.3) * wVar);
      if (x0 + S - (x + sw) < wMin) sw = x0 + S - x;
      stones.push({ x, y, w: sw, h: rh, v: hash(seed + row * 31 + k * 11) });
      x += sw;
      k++;
    }
    y += rh;
    row++;
  }
  const draw = (g: G, H: boolean) => {
    g.fillStyle = H ? "#000000" : "#5e5d59";
    g.fillRect(0, 0, S, S);
    for (const s of stones) {
      for (const ox of [0, S, -S]) {
        const x = s.x + ox + 2 + (hash(s.v * 99) - 0.5) * 1.5;
        const yy = s.y + 2;
        const w = s.w - 4;
        const h = s.h - 4;
        const rr = Math.min(w, h) * 0.3;
        g.beginPath();
        g.moveTo(x + rr, yy);
        g.lineTo(x + w - rr, yy);
        g.quadraticCurveTo(x + w, yy, x + w, yy + rr);
        g.lineTo(x + w, yy + h - rr);
        g.quadraticCurveTo(x + w, yy + h, x + w - rr, yy + h);
        g.lineTo(x + rr, yy + h);
        g.quadraticCurveTo(x, yy + h, x, yy + h - rr);
        g.lineTo(x, yy + rr);
        g.quadraticCurveTo(x, yy, x + rr, yy);
        g.closePath();
        if (H) {
          const grd = g.createRadialGradient(x + w / 2, yy + h / 2, 1, x + w / 2, yy + h / 2, Math.max(w, h) * 0.62);
          grd.addColorStop(0, "#ffffff");
          grd.addColorStop(1, "#707070");
          g.fillStyle = grd;
        } else {
          const v = base + Math.floor(s.v * spread);
          const warm = hash(s.v * 77) > 0.7 ? 6 : 0;
          g.fillStyle = "rgb(" + (v + warm) + "," + (v + warm / 2) + "," + (v - 4) + ")";
        }
        g.fill();
      }
    }
    if (!H) {
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = "rgba(40,40,36," + (hash(seed + i * 1.37) * 0.18).toFixed(3) + ")";
        g.fillRect(hash(seed + i * 2.11) * S, hash(seed + i * 3.07) * S, 1.5, 1.5);
      }
      for (let i = 0; i < 40; i++) {
        const x = hash(seed + i * 9.1) * S;
        const yy = hash(seed + i * 4.3) * S;
        const r = 20 + hash(seed + i * 6.7) * 60;
        const grd = g.createRadialGradient(x, yy, 0, x, yy, r);
        grd.addColorStop(0, "rgba(50,48,40,0.10)");
        grd.addColorStop(1, "rgba(50,48,40,0)");
        g.fillStyle = grd;
        g.fillRect(x - r, yy - r, 2 * r, 2 * r);
      }
    }
  };
  void rows;
  return relief(S, S, draw, 0.9, 2.2);
}
/** (t74) Calles: adoquín / piedra gris irregular pequeña. */
export function adoquinPiedra() {
  return piedraGris(21, 26, 12, 26, 26, 150, 40);
}
/** (t74) Plaza: losas de piedra gris claro irregulares, más grandes. */
export function plazaPiedra() {
  return piedraGris(57, 46, 26, 48, 50, 178, 32);
}

export function frenteMaterials(): Record<string, THREE.Material> {
  const out: Record<string, THREE.Material> = {};
  // ondas (13 por metro) en el mapa de normales: la onda geométrica se lee también de lejos
  const ondas = normalFrom(
    canvas(512, 8, (g) => {
      for (let x = 0; x < 512; x++) {
        const v = Math.round(128 + 120 * Math.sin((x / 512) * Math.PI * 2 * 13));
        g.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
        g.fillRect(x, 0, 1, 8);
      }
    }),
    3,
  );
  const lam = (c: HTMLCanvasElement, rough: number, metal: number) =>
    new THREE.MeshStandardMaterial({ map: tex(c), normalMap: ondas, normalScale: new THREE.Vector2(0.5, 0.5), roughness: rough, metalness: metal, side: THREE.DoubleSide });
  out.tLaminaOxido = lam(lamina([132, 58, 34], 1.0, 3), 0.85, 0.15);
  out.tLaminaRoja = lam(lamina([160, 54, 40], 0.6, 7), 0.7, 0.18);
  out.tLaminaCafe = lam(lamina([104, 62, 42], 0.85, 11), 0.85, 0.12);
  out.tLaminaGalv = lam(lamina([158, 162, 164], 0.35, 19, true), 0.45, 0.55);

  out.tPanete = relief(256, 256, (g, H) => {
    g.fillStyle = H ? "#808080" : "#f0ede6";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i++) {
      const v = hash(i * 2.3);
      g.fillStyle = H ? "rgba(" + (v > 0.5 ? "255,255,255" : "0,0,0") + ",0.22)" : "rgba(120,110,95," + (v * 0.05).toFixed(3) + ")";
      g.fillRect(hash(i + 9) * 256, hash(i + 4) * 256, 2, 2);
    }
    if (!H) {
      // suciedad al pie (la textura se repite cada 1.6 m: mancha suave abajo)
      const grd = g.createLinearGradient(0, 200, 0, 256);
      grd.addColorStop(0, "rgba(90,80,60,0)");
      grd.addColorStop(1, "rgba(90,80,60,0.10)");
      g.fillStyle = grd;
      g.fillRect(0, 200, 256, 56);
    }
  }, 0.9, 1.2);
  out.tBaranda = relief(64, 256, (g, H) => {
    g.fillStyle = H ? "#808080" : "#7a3324";
    g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = H ? "rgba(0,0,0,0.2)" : "rgba(60,20,12,0.25)";
      g.fillRect(hash(i) * 64, 0, 1 + hash(i + 3) * 2, 256);
    }
  }, 0.5, 1.0);
  out.tBarandaRoja = std("#a8392c", 0.5);
  out.tMaderaPoste = std("#5a2e1f", 0.6);
  out.tTerracotaPiso = relief(256, 256, (g, H) => {
    g.fillStyle = H ? "#202020" : "#8e5a40";
    g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 2; r++)
      for (let k = 0; k < 2; k++) {
        const n = hash(r * 7 + k * 3);
        if (H) g.fillStyle = "#e0e0e0";
        else g.fillStyle = "rgb(" + Math.floor(168 + n * 30) + "," + Math.floor(86 + n * 18) + "," + Math.floor(56 + n * 12) + ")";
        g.fillRect(k * 128 + 4, r * 128 + 4, 120, 120);
        if (!H) {
          for (let i = 0; i < 300; i++) {
            g.fillStyle = "rgba(60,25,15," + (hash(i + r * 999 + k * 77) * 0.15).toFixed(3) + ")";
            g.fillRect(k * 128 + 4 + hash(i * 3 + k) * 120, r * 128 + 4 + hash(i * 5 + r) * 120, 2, 2);
          }
        }
      }
  }, 0.75, 2.5);
  // (t74, foto ago-2025) losa volada verde grisáceo claro con canto pálido; pies derechos ocre
  out.tLosaVerdeGris = std("#aebaa8", 0.8);
  out.tPosteOcre = std("#b19a42", 0.6);
  out.tTechoMadera = relief(256, 256, (g, H) => {
    g.fillStyle = H ? "#202020" : "#3a2216";
    g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 8; k++) {
      const n = hash(k * 13);
      g.fillStyle = H ? "#d0d0d0" : "rgb(" + Math.floor(70 + n * 22) + "," + Math.floor(42 + n * 12) + "," + Math.floor(28 + n * 8) + ")";
      g.fillRect(k * 32 + 1, 0, 30, 256);
    }
  }, 0.75, 2, { side: THREE.DoubleSide });
  out.tInox = std("#c9ccce", 0.32, { metalness: 0.75 });
  out.tGasNaranja = std("#e0701e", 0.45, { metalness: 0.2 });
  out.tGasBlanco = std("#e9e9e4", 0.45, { metalness: 0.15 });
  out.tGasGris = std("#9a9fa3", 0.45, { metalness: 0.3 });
  out.tRejaVerde = std("#2c6a3c", 0.45, { metalness: 0.35 });
  out.tPlastico = std("#f2f2ee", 0.42);
  out.tPlasticoRojo = std("#c3241f", 0.45);
  out.tInteriorCaseta = std("#1d1814", 0.95);
  out.tCanasta = relief(128, 128, (g, H) => {
    g.fillStyle = H ? "#e0e0e0" : "#1f7a3a";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = H ? "#202020" : "#0f3f1c";
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) g.fillRect(k * 21 + 4, r * 30 + 7, 13, 18);
    if (!H) {
      g.fillStyle = "#2a8f47";
      g.fillRect(0, 0, 128, 5);
    }
  }, 0.5, 2.5);
  out.tMantel = new THREE.MeshStandardMaterial({
    roughness: 0.75,
    side: THREE.DoubleSide,
    map: tex(
      canvas(128, 128, (g) => {
        g.fillStyle = "#f4f1ea";
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = "rgba(200,30,36,0.85)";
        for (let k = 0; k < 8; k++) {
          g.fillRect(k * 16, 0, 8, 128);
          g.fillRect(0, k * 16, 128, 8);
        }
      }),
    ),
  });
  out.tPersianaOxido = relief(256, 128, (g, H) => {
    g.fillStyle = H ? "#808080" : "#8c8f8e";
    g.fillRect(0, 0, 256, 128);
    for (let r = 0; r < 8; r++) {
      const grd = g.createLinearGradient(0, r * 16, 0, r * 16 + 16);
      grd.addColorStop(0, H ? "#ffffff" : "#a5a8a6");
      grd.addColorStop(0.7, H ? "#909090" : "#7d807f");
      grd.addColorStop(1, H ? "#000000" : "#4a4c4b");
      g.fillStyle = grd;
      g.fillRect(0, r * 16, 256, 16);
    }
    if (!H)
      for (let i = 0; i < 70; i++) {
        g.fillStyle = "rgba(120,60,30," + (0.1 + hash(i) * 0.3).toFixed(2) + ")";
        g.fillRect(hash(i * 3) * 256, hash(i * 5) * 128, 3 + hash(i * 7) * 30, 2 + hash(i * 9) * 10);
      }
  }, 0.6, 2, { metalness: 0.3 });
  const tablas = (base: [number, number, number], seed: number) =>
    relief(256, 256, (g, H) => {
      g.fillStyle = H ? "#101010" : "rgb(" + base.map((v) => Math.floor(v * 0.45)).join(",") + ")";
      g.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 6; k++) {
        const n = hash(seed + k * 13);
        const x = Math.floor((k * 256) / 6);
        const w = Math.floor(256 / 6) - 3;
        if (H) g.fillStyle = "rgb(" + Math.floor(190 + n * 50) + "," + Math.floor(190 + n * 50) + "," + Math.floor(190 + n * 50) + ")";
        else g.fillStyle = "rgb(" + base.map((v) => Math.min(255, Math.floor(v * (0.82 + n * 0.3)))).join(",") + ")";
        g.fillRect(x + 1, 0, w, 256);
        if (!H) {
          for (let i = 0; i < 26; i++) {
            g.fillStyle = "rgba(40,25,15," + (hash(seed + k * 31 + i) * 0.22).toFixed(3) + ")";
            g.fillRect(x + 1 + hash(seed + i * 7 + k) * w, 0, 1, 256);
          }
          // pintura descascarada y sucio
          for (let i = 0; i < 18; i++) {
            g.fillStyle = "rgba(90,70,50," + (hash(seed + i * 9 + k * 5) * 0.35).toFixed(2) + ")";
            g.fillRect(x + hash(seed + i * 3 + k) * w, hash(seed + i * 11 + k) * 256, 4 + hash(i + k) * 10, 3 + hash(i * 2 + k) * 16);
          }
        }
      }
    }, 0.88, 2.5);
  out.tTablasCafe = tablas([150, 108, 70], 1);
  out.tTablasAzul = tablas([84, 128, 160], 2);
  out.tTablasVerde = tablas([96, 140, 92], 3);
  out.tTablasCrema = tablas([214, 196, 160], 4);
  out.tBanRojo = std("#d12b26", 0.6, { side: THREE.DoubleSide });
  out.tBanAmarillo = std("#f2c230", 0.6, { side: THREE.DoubleSide });
  out.tBanBlanco = std("#f6f4ee", 0.6, { side: THREE.DoubleSide });
  out.tBanAzul = std("#2453a8", 0.6, { side: THREE.DoubleSide });
  out.tCuadro = sign(256, 192, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#8fc7e8");
    grd.addColorStop(0.55, "#e7f2f6");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    const greens = ["#2f6b3a", "#3f8a45", "#5aa451"];
    greens.forEach((c, l) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, 70 + l * 30 - 40 * Math.abs(Math.sin(x * 0.02 + l * 1.3)));
      g.lineTo(w, h);
      g.fill();
    });
    // iglesia blanca y río
    g.fillStyle = "#f7f3ea";
    g.fillRect(150, 100, 40, 40);
    g.fillRect(162, 74, 16, 30);
    g.fillStyle = "#b63b2a";
    g.beginPath();
    g.moveTo(146, 100);
    g.lineTo(170, 86);
    g.lineTo(194, 100);
    g.fill();
    g.strokeStyle = "#6fb6d8";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(0, 170);
    g.bezierCurveTo(80, 140, 150, 190, 256, 160);
    g.stroke();
    g.strokeStyle = "#6b4528";
    g.lineWidth = 16;
    g.strokeRect(0, 0, w, h);
  });
  out.tCaja1 = std("#c8312a", 0.6);
  out.tCaja2 = std("#e8b830", 0.6);
  out.tCaja3 = std("#2a6fb5", 0.6);
  out.tCaja4 = std("#e9772a", 0.6);
  out.tCaja5 = std("#3d9b46", 0.6);
  out.tCaja6 = std("#7b3f98", 0.6);
  out.tHoja1 = std("#2d5a26", 0.7, { side: THREE.DoubleSide });
  out.tHoja2 = std("#3e7631", 0.7, { side: THREE.DoubleSide });
  out.tHoja3 = std("#578c37", 0.68, { side: THREE.DoubleSide });
  out.tHoja4 = std("#79a446", 0.66, { side: THREE.DoubleSide });
  out.tHojaAmarilla = std("#a9a43a", 0.66, { side: THREE.DoubleSide });
  out.tHojaVino = std("#7b2c2a", 0.66, { side: THREE.DoubleSide });
  out.tFlorRoja = std("#d11f2a", 0.6, { side: THREE.DoubleSide });
  out.tFlorCentro = std("#f0c43a", 0.6, { side: THREE.DoubleSide });
  out.tTallo = std("#4d4a2a", 0.8);
  out.tSombPalida = std("#d3e8bd", 0.82, { side: THREE.DoubleSide });
  out.tSombCrema = std("#efe6cf", 0.82, { side: THREE.DoubleSide });
  out.tMaderaNaranja = std("#a35a2c", 0.62);
  out.tCeleste = std("#8fc4e6", 0.6);
  out.tJardinBorde = std("#3f8a45", 0.7);
  out.tBotella = std("#5b2a12", 0.25, { transparent: true, opacity: 0.85 });
  return out;
}

export const FRENTE_MATERIALS = [
  "tLaminaOxido", "tLaminaRoja", "tLaminaCafe", "tLaminaGalv", "tPanete", "tBaranda", "tBarandaRoja", "tMaderaPoste", "tTerracotaPiso",
  "tLosaVerdeGris", "tPosteOcre", "tTechoMadera", "tInox", "tGasNaranja", "tGasBlanco", "tGasGris", "tRejaVerde", "tPlastico", "tPlasticoRojo",
  "tInteriorCaseta", "tCanasta", "tMantel", "tPersianaOxido", "tTablasCafe", "tTablasAzul", "tTablasVerde", "tTablasCrema",
  "tBanRojo", "tBanAmarillo", "tBanBlanco", "tBanAzul", "tCuadro", "tHoja1", "tHoja2", "tHoja3", "tHoja4", "tHojaAmarilla", "tHojaVino", "tFlorRoja", "tFlorCentro", "tTallo",
  "tCaja1", "tCaja2", "tCaja3", "tCaja4", "tCaja5", "tCaja6", "tSombPalida", "tSombCrema", "tMaderaNaranja", "tCeleste", "tJardinBorde", "tBotella",
];
/** m por repetición (UV de caja en mundo) de los materiales que no traen UV propias. */
export const FRENTE_TILE: Record<string, number | [number, number]> = {
  tPanete: 1.6, tBaranda: [0.1, 0.4], tTerracotaPiso: 0.6, tTechoMadera: [1.2, 1.2], tCanasta: [0.45, 0.3], tMantel: 0.4,
  tPersianaOxido: [1.0, 0.5], tTablasCafe: [1.2, 1.2], tTablasAzul: [1.2, 1.2], tTablasVerde: [1.2, 1.2], tTablasCrema: [1.2, 1.2],
};
