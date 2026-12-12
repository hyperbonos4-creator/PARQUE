/**
 * Aptos 208 / 209 / 210 · showroom (Luisa 11-dic-2026: «inicia los detalles de todos los apartamentos hasta el
 * 210», etapa 2 de 2). Solo datos (sin imports de valor) para torre.ts, main.ts y scene/index.ts.
 *
 * Corredizas de los balcones del costado sur (muro y 0,01–0,15; balcón y −0,95–0,01), 2 hojas: fija al
 * occidente en el riel exterior, móvil al oriente en el riel interior; E/clic; cerrada la móvil es barrera,
 * abierta corre hacia el occidente detrás de la fija:
 *  - 208: vano *U152 x 11,296–14,296;  - 209: vano *U150 x 17,211–20,211;  - 210: vano *U151 x 22,108–24,608.
 */
import type { DoorDef } from "./doors.ts";
import type { Slider } from "./balcony203_207.ts";

type Rect = { x0: number; y0: number; x1: number; y1: number };
/** Muro del vano (sur): cara exterior y0, cara interior y1. */
export const SOUTH_WALL = { y0: 0.01, y1: 0.15 };
const mk = (apt: string, x0: number, x1: number): Slider => {
  const split = Math.round((x0 + (x1 - x0) / 2) * 1000) / 1000;
  return { apt, id: `P2-balcon-${apt}`, leaf: `P2-balcon-${apt}-slide`, x0, x1, yIn: 0.107, yOut: 0.043, split, slide: -Math.round((x1 - split - 0.1) * 1000) / 1000 };
};
export const SLIDERS_208_210: Slider[] = [mk("208", 11.298, 14.294), mk("209", 17.213, 20.209), mk("210", 22.11, 24.606)];
/** Terraza P5 (muro en y 3,30–3,45). Misma hoja que 208–210 para que toP2 encuentre el recorrido; el ancho y el riel son los del vano N5. */
const mkTerrace = (apt: string, x0: number, x1: number): Slider => {
  const split = Math.round((x0 + (x1 - x0) / 2) * 1000) / 1000;
  const y0 = 3.3;
  return { apt, id: `P2-balcon-${apt}`, leaf: `P2-balcon-${apt}-slide`, x0, x1, yIn: y0 + 0.075, yOut: y0 + 0.033, split, slide: -Math.round((x1 - split - 0.1) * 1000) / 1000 };
};
export const TERRACE_SLIDERS_P5: Slider[] = [mkTerrace("208", 11.59, 14.09), mkTerrace("209", 17.46, 19.96), mkTerrace("210", 22.27, 24.77)];
const terraceApt = (apt: string) => "5" + apt.slice(1);
export const TERRACE_P5_DOORS: DoorDef[] = TERRACE_SLIDERS_P5.map((s) => ({
  id: `P5-balcon-${terraceApt(s.apt)}`,
  kind: "aptInner" as const,
  label: `Apto ${terraceApt(s.apt)} · Terraza`,
  leaves: [{ id: `P5-balcon-${terraceApt(s.apt)}-slide`, pivot: [s.x1, s.yIn] as [number, number], baseYaw: 0, sign: 1, len: s.x1 - (s.split - 0.03), rect: { x0: s.split - 0.03, y0: s.yIn - 0.03, x1: s.x1, y1: s.yIn + 0.03 }, height: 2.3, swing: 0 }],
  center: [(s.split + s.x1) / 2, s.yIn] as [number, number],
}));
export const isTerraceSlider = (mx: number, my: number) => TERRACE_SLIDERS_P5.some((s) => Math.abs(mx - (s.x0 + s.x1) / 2) < 0.45 && Math.abs(my - 3.375) < 0.3);
export const terraceFixedP5 = (s: Slider): Rect => ({ x0: s.x0, y0: s.yOut - 0.03, x1: s.split + 0.04, y1: s.yOut + 0.03 });
export const sliderFixed208 = (s: Slider): Rect => ({ x0: s.x0, y0: s.yOut - 0.03, x1: s.split + 0.04, y1: s.yOut + 0.03 });
export const BALCONY_208_210_DOORS: DoorDef[] = SLIDERS_208_210.map((s) => ({
  id: s.id,
  kind: "aptInner",
  label: `Apto ${s.apt} · Balcón`,
  leaves: [{ id: s.leaf, pivot: [s.x1, s.yIn], baseYaw: 0, sign: 1, len: s.x1 - (s.split - 0.03), rect: { x0: s.split - 0.03, y0: s.yIn - 0.03, x1: s.x1, y1: s.yIn + 0.03 }, height: 2.3, swing: 0 }],
  center: [(s.split + s.x1) / 2, s.yIn],
}));
/** Corredizas: el vano no lleva la ventana genérica ni cortinas (scene/torre/index.ts, interiores.ts). */
export const isSliderWindow208 = (mx: number, my: number) => SLIDERS_208_210.some((s) => Math.abs(mx - (s.x0 + s.x1) / 2) < 0.3 && Math.abs(my - 0.08) < 0.2);

/** Cajas de los aptos 208–210 (P2): interiores.ts no repite camas, sofás, sillas, butacas ni mesas genéricas. */
export const BOX_208_210: Rect[] = [{ x0: 9.551, y0: -1.08, x1: 15.79, y1: 17.79 }, { x0: 15.79, y0: -1.08, x1: 21.64, y1: 17.79 }, { x0: 21.64, y0: -1.08, x1: 27.928, y1: 21.394 }];

/** Camas del DWG → camas del showroom (centro del bloque del DWG; el 210 trae bloques duplicados). */
const bedsOf = (dx: number) => [
  { room: "ppl", at: [14.71 + dx, 6.19], rect: { x0: 13.75 + dx, y0: 5.25, x1: 15.7 + dx, y1: 6.9 } },
  { room: "hab2", at: [14.71 + dx, 11.135], rect: { x0: 13.75 + dx, y0: 10.05, x1: 15.7 + dx, y1: 11.65 } },
  { room: "hab1", at: [14.71 + dx, 15.305], rect: { x0: 13.75 + dx, y0: 14.25, x1: 15.7 + dx, y1: 15.85 } },
];
export const B210 = { ppl: { x0: 24.9, y0: 18.03, x1: 26.6, y1: 20.0 }, hab1: { x0: 24.95, y0: 14.81, x1: 26.55, y1: 16.76 }, hab2: { x0: 24.6, y0: 11.49, x1: 26.2, y1: 13.44 } };
export const X08_X10_BEDS: Array<{ room: string; at: [number, number]; rect: Rect }> = [
  ...bedsOf(0), ...bedsOf(5.85),
  { room: "ppl", at: [26.43, 19.155], rect: B210.ppl }, { room: "ppl", at: [25.04, 19.565], rect: B210.ppl },
  { room: "hab1", at: [26.13, 15.905], rect: B210.hab1 }, { room: "hab1", at: [24.97, 16.58], rect: B210.hab1 },
  { room: "hab2", at: [25.81, 12.625], rect: B210.hab2 }, { room: "hab2", at: [24.51, 11.64], rect: B210.hab2 },
] as Array<{ room: string; at: [number, number]; rect: Rect }>;

const mv = (r: Rect, dx: number): Rect => ({ x0: r.x0 + dx, y0: r.y0, x1: r.x1 + dx, y1: r.y1 });
/** Muebles nuevos que detienen al caminante (P2). 209 = 208 corrido en x donde la planta coincide. */
const COMMON_208 = (dx: number, dxb: number): Rect[] => [
  mv({ x0: 15.34, y0: 1.15, x1: 15.69, y1: 2.85 }, dx), // consola de TV
  mv({ x0: 13.75, y0: 1.6, x1: 14.45, y1: 2.35 }, dx), // mesa de centro
  mv({ x0: 14.85, y0: 3.2, x1: 15.45, y1: 3.75 }, dx), // butaca
  mv({ x0: 15.3, y0: 4.85, x1: 15.68, y1: 5.2 }, dxb), // mesitas
  mv({ x0: 15.3, y0: 9.6, x1: 15.68, y1: 9.98 }, dxb),
  mv({ x0: 15.3, y0: 11.7, x1: 15.68, y1: 12.08 }, dxb),
  mv({ x0: 15.3, y0: 13.8, x1: 15.68, y1: 14.18 }, dxb),
  mv({ x0: 15.3, y0: 15.9, x1: 15.68, y1: 16.28 }, dxb),
];
export const SHOWROOM_208_210_BLOCKERS: Rect[] = [
  ...COMMON_208(0, 0),
  { x0: 10.7, y0: 1.4, x1: 11.6, y1: 3.2 }, // comedor 208
  { x0: 10.22, y0: 10.56, x1: 11.55, y1: 11.4 }, // ducha baño social 208
  { x0: 10.22, y0: 11.55, x1: 10.74, y1: 11.97 }, // sanitario
  { x0: 10.22, y0: 12.1, x1: 10.6, y1: 12.5 }, // vanidad
  ...COMMON_208(5.835, 5.85),
  { x0: 16.37, y0: 1.4, x1: 17.27, y1: 3.2 }, // comedor 209
  { x0: 15.9, y0: 10.56, x1: 17.2, y1: 11.4 },
  { x0: 15.89, y0: 11.55, x1: 16.41, y1: 11.97 },
  { x0: 15.89, y0: 12.1, x1: 16.27, y1: 12.5 },
  // 210
  { x0: 21.74, y0: 1.05, x1: 22.09, y1: 2.75 }, // consola TV
  { x0: 23.3, y0: 1.6, x1: 24.0, y1: 2.35 }, // mesa de centro
  { x0: 23.0, y0: 4.5, x1: 24.7, y1: 5.4 }, // comedor
  { x0: 22.9, y0: 10.0, x1: 23.3, y1: 11.4 }, // escritorio contra el muro oriente del estudio (paso libre ≥ 0,80 m)
  { x0: 22.55, y0: 10.45, x1: 22.95, y1: 10.95 }, // silla del escritorio
  { x0: 24.45, y0: 18.05, x1: 24.85, y1: 18.43 }, // mesitas
  { x0: 26.65, y0: 18.05, x1: 27.05, y1: 18.43 },
  { x0: 24.5, y0: 14.83, x1: 24.9, y1: 15.2 },
  { x0: 26.6, y0: 14.83, x1: 26.95, y1: 15.2 },
  { x0: 24.15, y0: 11.5, x1: 24.55, y1: 11.88 },
  { x0: 26.25, y0: 11.5, x1: 26.6, y1: 11.85 },
];

/**
 * P4 → N5 para 508/509 (la fachada retrocede a y = 3,30). El corte en 3,85 deja el sofá, la mesa de
 * centro y la butaca en la misma banda; el comedor queda entero por encima. En 510 (x ≥ 21,5) solo
 * la sala se corre; de y 6,5 hacia el norte la planta coincide con P4.
 */
export function n5PlanY(x: number, y: number) {
  if (x >= 21.5) {
    if (y < 3.85) return y + 2.5;
    if (y < 6.5) return y + 1.15;
    return y;
  }
  if (y < 3.85) return y + 2.3;
  if (y < 9.5) return y + 1.8;
  if (y < 14.5) return y + 0.7;
  if (y < 17.2) return y + 0.2;
  return y;
}
const movedN5 = (r: Rect): Rect => {
  const cy = (r.y0 + r.y1) / 2;
  const dy = n5PlanY((r.x0 + r.x1) / 2, cy) - cy;
  return { x0: r.x0, x1: r.x1, y0: r.y0 + dy, y1: r.y1 + dy };
};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
/** Piezas de P4 que en P5 no se dibujan (baño social) o se reubican (sala, comedor). */
const skipN5 = (r: Rect) =>
  (near(r.y0, 1.6) && near(r.y1, 2.35) && r.x1 - r.x0 < 0.8) ||
  (near(r.y0, 1.4) && near(r.y1, 3.2) && r.x1 - r.x0 < 1.1) ||
  (near(r.x0, 10.22) && r.y0 >= 10.5 && r.y0 <= 12.1) ||
  (near(r.x0, 15.9) && near(r.y0, 10.56)) ||
  (near(r.x0, 15.89) && r.y0 >= 11.5 && r.y0 <= 12.1);
const stoolAt = (x: number, y: number): Rect => ({ x0: x - 0.17, y0: y - 0.17, x1: x + 0.17, y1: y + 0.17 });
/**
 * Muebles del showroom 508–510 en su sitio final (después de n5PlanY). El sofá y la mesa de centro
 * quedan al norte de la corrediza (y ≥ 4,30); las camas, mesas y taburetes coinciden con lo dibujado.
 */
export const P5_SHOWROOM_BLOCKERS: Rect[] = [
  ...SHOWROOM_208_210_BLOCKERS.filter((r) => !skipN5(r)).map(movedN5),
  ...[
    { x0: 12.79, y0: 2.0, x1: 13.41, y1: 3.7 },
    { x0: 18.58, y0: 2.0, x1: 19.2, y1: 3.7 },
    { x0: 24.7, y0: 2.0, x1: 25.33, y1: 3.7 },
    { x0: 13.75, y0: 2.5, x1: 14.45, y1: 3.2 },
    { x0: 19.585, y0: 2.5, x1: 20.285, y1: 3.2 },
    { x0: 23.3, y0: 2.5, x1: 24.0, y1: 3.2 },
    { x0: 11.15, y0: 4.55, x1: 12.05, y1: 6.15 },
    { x0: 16.8, y0: 4.55, x1: 17.7, y1: 6.15 },
    { x0: 13.75, y0: 5.25, x1: 15.7, y1: 6.9 },
    { x0: 13.75, y0: 10.05, x1: 15.7, y1: 11.65 },
    { x0: 13.75, y0: 14.25, x1: 15.7, y1: 15.85 },
    { x0: 19.6, y0: 5.25, x1: 21.55, y1: 6.9 },
    { x0: 19.6, y0: 10.05, x1: 21.55, y1: 11.65 },
    { x0: 19.6, y0: 14.25, x1: 21.55, y1: 15.85 },
    B210.ppl, B210.hab1, B210.hab2,
    stoolAt(11.72, 2.45), stoolAt(11.72, 2.75), stoolAt(11.72, 3.05),
    stoolAt(17.39, 2.45), stoolAt(17.39, 2.75), stoolAt(17.39, 3.05),
    stoolAt(23.72, 7.36), stoolAt(23.72, 7.84), stoolAt(23.72, 8.3),
  ].map(movedN5),
].filter((r) => r.y0 >= 3.3);
