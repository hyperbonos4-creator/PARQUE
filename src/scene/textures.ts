import * as THREE from "three";

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeatX = 1, repeatY = 1) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("canvas");
  draw(g);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  // Scene UVs are world metres / tile size, so the repeat stays at 1.
  void repeatX;
  void repeatY;
  tex.anisotropy = 8;
  return tex;
}

function hash(i: number) {
  const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function makeTextures() {
  const stucco = canvasTex(256, 256, (g) => {
    g.fillStyle = "#f4efe6";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const x = hash(i) * 256;
      const y = hash(i + 3) * 256;
      const v = 220 + Math.floor(hash(i + 9) * 30);
      g.fillStyle = `rgba(${v},${v - 6},${v - 14},0.18)`;
      g.fillRect(x, y, 2, 2);
    }
  }, 3, 3);

  const plaster = canvasTex(256, 256, (g) => {
    g.fillStyle = "#fbf7f1";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(230,222,208,${0.15 + hash(i) * 0.2})`;
      g.fillRect(hash(i + 1) * 256, hash(i + 2) * 256, 2, 2);
    }
  }, 2, 2);

  const brick = canvasTex(512, 512, (g) => {
    g.fillStyle = "#d9cfc3";
    g.fillRect(0, 0, 512, 512);
    const bh = 512 / 12;
    const bw = 128;
    const mortar = 7;
    for (let row = 0; row < 12; row++) {
      const off = row % 2 === 0 ? 0 : bw / 2;
      for (let col = -1; col < 5; col++) {
        const x = col * bw + off + mortar / 2;
        const y = row * bh + mortar / 2;
        const n = hash(row * 17 + col * 3);
        const r = 156 + Math.floor(n * 40);
        const gg = 78 + Math.floor(hash(row + col) * 28);
        const b = 58 + Math.floor(n * 16);
        g.fillStyle = `rgb(${r},${gg},${b})`;
        g.fillRect(x, y, bw - mortar, bh - mortar);
        g.fillStyle = "rgba(255,255,255,0.05)";
        g.fillRect(x, y, bw - mortar, 3);
      }
    }
  }, 2.2, 1.4);

  const paver = canvasTex(512, 512, (g) => {
    g.fillStyle = "#c4a27a";
    g.fillRect(0, 0, 512, 512);
    const bw = 64;
    const bh = 32;
    for (let row = 0; row < 18; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let col = -1; col < 10; col++) {
        const n = hash(row * 9 + col);
        const r = 176 + Math.floor(n * 36);
        const gg = 132 + Math.floor(hash(col + 4) * 30);
        const b = 92 + Math.floor(n * 18);
        g.fillStyle = `rgb(${r},${gg},${b})`;
        const x = col * bw + off + 2;
        const y = row * bh + 2;
        g.fillRect(x, y, bw - 4, bh - 4);
      }
    }
  }, 6, 6);

  const stone = canvasTex(512, 512, (g) => {
    g.fillStyle = "#d9d2c6";
    g.fillRect(0, 0, 512, 512);
    const s = 86;
    for (let row = 0; row < 7; row++) {
      const off = row % 2 ? s / 2 : 0;
      for (let col = -1; col < 8; col++) {
        const n = hash(row * 13 + col * 5);
        const v = 196 + Math.floor(n * 36);
        g.fillStyle = `rgb(${v},${v - 6},${v - 16})`;
        g.fillRect(col * s + off + 3, row * s + 3, s - 6, s - 6);
        g.strokeStyle = "rgba(120,108,92,0.35)";
        g.strokeRect(col * s + off + 3.5, row * s + 3.5, s - 7, s - 7);
      }
    }
  }, 4, 4);

  const asphalt = canvasTex(256, 256, (g) => {
    g.fillStyle = "#3c4044";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2500; i++) {
      const v = 50 + Math.floor(hash(i) * 40);
      g.fillStyle = `rgba(${v},${v},${v},0.35)`;
      g.fillRect(hash(i + 2) * 256, hash(i + 4) * 256, 1.4, 1.4);
    }
  }, 8, 4);

  const concrete = canvasTex(256, 128, (g) => {
    g.fillStyle = "#c9c3b8";
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = "rgba(90,86,78,0.28)";
    for (let y = 16; y < 128; y += 18) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y + 1);
      g.stroke();
    }
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(80,76,70,${hash(i) * 0.15})`;
      g.fillRect(hash(i + 1) * 256, hash(i + 2) * 128, 2, 2);
    }
  }, 1, 2);

  const shutter = canvasTex(64, 256, (g) => {
    g.fillStyle = "#5c6560";
    g.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 8) {
      g.fillStyle = y % 16 === 0 ? "#3e4642" : "#6d7670";
      g.fillRect(0, y, 64, 5);
      g.fillStyle = "rgba(255,255,255,0.12)";
      g.fillRect(0, y, 64, 1);
    }
  }, 1, 1);

  // Warm cedar planks of the arched entry door (render (3)): 12 cm vertical boards.
  const wood = canvasTex(128, 256, (g) => {
    g.fillStyle = "#9b6644";
    g.fillRect(0, 0, 128, 256);
    for (let x = 0; x < 128; x += 13) {
      g.fillStyle = `rgba(${120 + hash(x) * 40},${70 + hash(x + 1) * 25},40,0.35)`;
      g.fillRect(x, 0, 13, 256);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = `rgba(60,32,16,${0.08 + hash(x * 7 + k) * 0.12})`;
        g.fillRect(x + 1 + hash(x + k * 3) * 10, 0, 1, 256);
      }
      g.fillStyle = "rgba(35,18,8,0.75)";
      g.fillRect(x, 0, 1.2, 256);
    }
  }, 1, 1);

  const grass = canvasTex(256, 256, (g) => {
    g.fillStyle = "#6d7a4e";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2000; i++) {
      const v = hash(i);
      g.strokeStyle = v > 0.5 ? "rgba(90,110,60,0.45)" : "rgba(120,130,70,0.35)";
      const x = hash(i + 1) * 256;
      const y = hash(i + 2) * 256;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 1, y - 4);
      g.stroke();
    }
  }, 10, 10);

  // Adoquín of the park: grey-beige concrete pavers, stretcher bond (0.20 x 0.10 m at 1.6 m per tile).
  const adoquin = canvasTex(512, 512, (g) => {
    g.fillStyle = "#8f8578";
    g.fillRect(0, 0, 512, 512);
    const bw = 64;
    const bh = 32;
    for (let row = 0; row < 16; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let col = -1; col < 9; col++) {
        const n = hash(row * 31 + col * 7);
        const v = 168 + Math.floor(n * 34);
        g.fillStyle = `rgb(${v},${v - 8},${v - 20})`;
        g.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
        g.fillStyle = "rgba(255,255,255,0.06)";
        g.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, 3);
      }
    }
  });

  // Andén: 0.40 m concrete tiles.
  const andenTile = canvasTex(256, 256, (g) => {
    g.fillStyle = "#cfc8bc";
    g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const v = 200 + Math.floor(hash(r * 4 + c) * 18);
        g.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
        g.fillRect(c * 64 + 1.5, r * 64 + 1.5, 61, 61);
      }
    }
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `rgba(90,84,76,${hash(i) * 0.12})`;
      g.fillRect(hash(i + 1) * 256, hash(i + 2) * 256, 1.5, 1.5);
    }
  });

  return { stucco, plaster, brick, paver, stone, asphalt, concrete, shutter, wood, grass, adoquin, andenTile };
}

export type TexSet = ReturnType<typeof makeTextures>;

/** Tileable PBR sets generated by scripts/make-textures.py from the project references. */
export interface PBR {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap?: THREE.Texture;
}

const loader = new THREE.TextureLoader();
let pending = 0;
let resolveReady: () => void = () => {};
export const texturesReady = new Promise<void>((r) => (resolveReady = r));

function loadTex(url: string, srgb: boolean) {
  pending++;
  const t = loader.load(
    url,
    () => {
      if (--pending === 0) resolveReady();
    },
    undefined,
    () => {
      if (--pending === 0) resolveReady();
    },
  );
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function pbr(name: string, rough = true): PBR {
  const base = `${import.meta.env.BASE_URL}tex/${name}`;
  return {
    map: loadTex(`${base}_albedo.jpg`, true),
    normalMap: loadTex(`${base}_normal.jpg`, false),
    roughnessMap: rough ? loadTex(`${base}_rough.jpg`, false) : undefined,
  };
}

export function makePBR() {
  // Commercial porcelain (referencia Andrea 3-dic-2026): one normal/roughness set, three colours.
  const porcelano = pbr("porcelano");
  const base = `${import.meta.env.BASE_URL}tex/porcelano`;
  const variant = (suffix: string): PBR => ({
    map: loadTex(`${base}_${suffix}_albedo.jpg`, true),
    normalMap: porcelano.normalMap,
    roughnessMap: porcelano.roughnessMap,
  });
  return {
    porcelano,
    porcelanoBorde: variant("borde"),
    porcelanoSalvia: variant("salvia"),
    ladrillo: pbr("ladrillo"),
    sardinel: pbr("sardinel"),
    zocalo: pbr("zocalo"),
    estuco: pbr("estuco", false),
    adoquin: pbr("adoquin"),
    anden: pbr("anden", false),
    asfalto: pbr("asfalto", false),
    concreto: pbr("concreto", false),
    plaza: pbr("plaza"),
    borde: pbr("borde"),
  };
}

export type PBRSet = ReturnType<typeof makePBR>;

