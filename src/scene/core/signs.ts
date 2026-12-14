/**
 * Señalética: salida de emergencia, shut, baños, cuarto técnico, numeración de locales.
 */
import * as THREE from "three";

function canvasTex(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  draw(g, w, h);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

/** ISO-style green 'SALIDA DE EMERGENCIA' sign with a running-man pictogram. */
function exitSign(x: number, y: number, z: number, nx: number, ny: number, w = 0.5, h = 0.22) {
  const map = canvasTex((g, W, H) => {
    g.fillStyle = "#00843d";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#ffffff";
    g.fillRect(10, 10, W - 20, H - 20);
    g.fillStyle = "#00843d";
    g.fillRect(16, 16, W * 0.34, H - 32);
    // running man (white on green)
    const ox = W * 0.17, oy = H * 0.5, s = H * 0.32;
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(ox + s * 0.15, oy - s * 0.72, s * 0.22, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = s * 0.2;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = "#ffffff";
    g.beginPath();
    g.moveTo(ox - s * 0.45, oy - s * 0.15);
    g.lineTo(ox, oy - s * 0.35);
    g.lineTo(ox + s * 0.35, oy + s * 0.05);
    g.stroke();
    g.beginPath();
    g.moveTo(ox, oy - s * 0.35);
    g.lineTo(ox - s * 0.15, oy + s * 0.7);
    g.stroke();
    g.beginPath();
    g.moveTo(ox, oy - s * 0.05);
    g.lineTo(ox + s * 0.55, oy + s * 0.55);
    g.stroke();
    // door jamb
    g.fillRect(ox + s * 0.7, oy - s * 0.85, s * 0.12, s * 1.6);
    g.fillRect(ox + s * 0.7, oy - s * 0.85, s * 0.45, s * 0.12);
    g.font = "700 42px system-ui, Arial, sans-serif";
    g.fillStyle = "#00843d";
    g.textAlign = "left";
    g.textBaseline = "middle";
    const tx = W * 0.42;
    g.fillText("SALIDA DE", tx, H * 0.38);
    g.fillText("EMERGENCIA", tx, H * 0.66);
  }, 1024, 448);
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.45,
    metalness: 0,
    emissive: "#ffffff",
    emissiveMap: map,
    emissiveIntensity: 0.4,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, ny);
  mesh.scale.x = -1;
  mesh.name = "exit-sign";
  return mesh;
}

/** Brushed-steel plate 'SHUT DE BASURAS' with a waste pictogram and a smaller caption. */
function chuteSign(x: number, y: number, z: number, nx: number, ny: number, w = 0.36, h = 0.16) {
  const map = canvasTex((g, W, H) => {
    g.fillStyle = "#c5c9ce";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#9aa0a6";
    g.fillRect(0, 0, W, 8);
    g.fillRect(0, H - 8, W, 8);
    g.fillStyle = "#2a2d31";
    // bin pictogram
    const bx = W * 0.14, by = H * 0.55, s = H * 0.38;
    g.beginPath();
    g.moveTo(bx - s * 0.45, by - s * 0.35);
    g.lineTo(bx + s * 0.45, by - s * 0.35);
    g.lineTo(bx + s * 0.35, by + s * 0.7);
    g.lineTo(bx - s * 0.35, by + s * 0.7);
    g.closePath();
    g.fill();
    g.fillRect(bx - s * 0.55, by - s * 0.5, s * 1.1, s * 0.12);
    g.fillRect(bx - s * 0.12, by - s * 0.72, s * 0.24, s * 0.22);
    g.strokeStyle = "#c5c9ce";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(bx, by - s * 0.2);
    g.lineTo(bx, by + s * 0.45);
    g.stroke();
    g.font = "700 52px system-ui, Arial, sans-serif";
    g.fillStyle = "#1c1e22";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("SHUT DE BASURAS", W * 0.28, H * 0.4);
    g.font = "600 32px system-ui, Arial, sans-serif";
    g.fillStyle = "#4a4e54";
    g.fillText("Bolsas cerradas", W * 0.28, H * 0.7);
  }, 1024, 448);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.55 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, ny);
  mesh.scale.x = -1;
  mesh.name = "chute-sign";
  return mesh;
}

/** Slim white acrylic plate with a toilet pictogram and 'BAÑO' (steel standoffs are added by the caller). */
function bathSign(x: number, y: number, z: number, nx: number, ny: number, w = 0.34, h = 0.16) {
  const map = canvasTex((g, W, H) => {
    g.fillStyle = "#f6f3ec";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "#b9bcbf";
    g.lineWidth = 6;
    g.strokeRect(5, 5, W - 10, H - 10);
    g.fillStyle = "#2b2d31";
    // pictogram: standing figure and a seated WC bowl side by side
    const cx = W * 0.2;
    g.beginPath();
    g.arc(cx, H * 0.27, 17, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.roundRect(cx - 17, H * 0.4, 34, H * 0.34, 8);
    g.fill();
    g.fillRect(cx - 13, H * 0.7, 11, H * 0.22);
    g.fillRect(cx + 2, H * 0.7, 11, H * 0.22);
    g.fillRect(W * 0.34, 14, 3, H - 28);
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.font = "600 74px system-ui, Arial, sans-serif";
    g.fillText("BAÑO", W * 0.4, H * 0.52);
  }, 512, 240);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.3, metalness: 0.0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, ny);
  mesh.scale.x = -1;
  mesh.name = "bath-sign";
  return mesh;
}

/** Safety-blue plate 'CUARTO TÉCNICO' with a smaller authorised-personnel line. */
/** Plate with text lines ([text, px, weight]) on a coloured ground, slightly emissive. */
function textSign(lines: Array<[string, number, number?]>, bg: string, fg: string, x: number, y: number, z: number, nx: number, ny: number, w: number, h: number) {
  const PW = 1024;
  const PH = Math.round((PW * h) / w);
  const map = canvasTex((g, W, H) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = fg;
    g.lineWidth = 8;
    g.strokeRect(12, 12, W - 24, H - 24);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const total = lines.reduce((a, l) => a + l[1] * 1.15, 0);
    let yy = (H - total) / 2;
    for (const [t, px, wt] of lines) {
      g.font = `${wt ?? 700} ${px}px system-ui, Arial, sans-serif`;
      g.fillText(t, W / 2, yy + px * 0.6, W - 40);
      yy += px * 1.15;
    }
  }, PW, PH);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.05, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.2 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, ny);
  mesh.scale.x = -1;
  mesh.name = "text-sign";
  return mesh;
}

function techSign(x: number, y: number, z: number, nx: number, ny: number, w = 0.52, h = 0.2) {
  const map = canvasTex((g, W, H) => {
    g.fillStyle = "#0057b8";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 10;
    g.strokeRect(14, 14, W - 28, H - 28);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 72px system-ui, Arial, sans-serif";
    g.fillText("CUARTO TÉCNICO", W / 2, H * 0.42);
    g.font = "600 36px system-ui, Arial, sans-serif";
    g.fillText("Solo personal autorizado", W / 2, H * 0.72);
  }, 1024, 400);
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.4,
    metalness: 0.05,
    emissive: "#ffffff",
    emissiveMap: map,
    emissiveIntensity: 0.18,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, ny);
  mesh.scale.x = -1;
  mesh.name = "tech-sign";
  return mesh;
}

function numberPlate(text: string, x: number, y: number, z: number, w = 0.36) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d");
  g.fillStyle = "#4a352d";
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = "#b08d6d";
  g.lineWidth = 5;
  g.strokeRect(10, 10, 236, 108);
  g.fillStyle = "#ecd9c3";
  g.font = '600 78px Georgia, "Times New Roman", serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 68);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, w / 2),
    new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.4 }),
  );
  mesh.rotation.y = Math.PI;
  mesh.scale.x = -1;
  mesh.position.set(x, y, z);
  mesh.name = "plate";
  return mesh;
}

export { canvasTex, exitSign, chuteSign, bathSign, textSign, techSign, numberPlate };
