/**
 * Aptos 203–207 · showroom (Luisa 11-dic-2026: «inicia los detalles de todos los apartamentos hasta el
 * 210», etapa 1: 203–207). Solo datos (sin imports de valor) para torre.ts, main.ts y scene/index.ts.
 *
 * Puertas corredizas de los balcones (2 hojas: fija al occidente en el riel exterior, móvil al oriente en
 * el riel interior; E/clic; cerrada la móvil es barrera, abierta corre hacia el occidente detrás de la fija):
 *  - 203: vano *U177 x 12,796–15,427 (muro y 44,239–44,389);
 *  - 204: vano *U177 x 7,336–9,967;
 *  - 205: vano *U176 x 2,545–4,976.
 * 203 y 204 llevan el interiorismo del 202 trasladado (planta del DWG = la del 202 corrida al occidente).
 */
import type { DoorDef } from "./doors.ts";
import { SHOWROOM_202_BLOCKERS, X02_BEDS } from "./balcony202.ts";

type Rect = { x0: number; y0: number; x1: number; y1: number };
export interface Slider { apt: string; id: string; leaf: string; x0: number; x1: number; yIn: number; yOut: number; split: number; slide: number }
const mk = (apt: string, x0: number, x1: number): Slider => {
  const split = Math.round((x0 + (x1 - x0) / 2) * 1000) / 1000;
  return { apt, id: `P2-balcon-${apt}`, leaf: `P2-balcon-${apt}-slide`, x0, x1, yIn: 44.282, yOut: 44.346, split, slide: -Math.round((x1 - split - 0.1) * 1000) / 1000 };
};
/** Corredizas 203, 204, 205 (mismo perfil que la del 202). */
export const SLIDERS_203_205: Slider[] = [mk("203", 12.798, 15.399), mk("204", 7.338, 9.939), mk("205", 2.547, 4.948)];
export const sliderFixed = (s: Slider): Rect => ({ x0: s.x0, y0: s.yOut - 0.03, x1: s.split + 0.04, y1: s.yOut + 0.03 });
export const sliderDoor = (s: Slider): DoorDef => ({
  id: s.id,
  kind: "aptInner",
  label: `Apto ${s.apt} · Balcón`,
  leaves: [{ id: s.leaf, pivot: [s.x1, s.yIn], baseYaw: 0, sign: 1, len: s.x1 - (s.split - 0.03), rect: { x0: s.split - 0.03, y0: s.yIn - 0.03, x1: s.x1, y1: s.yIn + 0.03 }, height: 2.3, swing: 0 }],
  center: [(s.split + s.x1) / 2, s.yIn],
});
export const BALCONY_203_205_DOORS: DoorDef[] = SLIDERS_203_205.map(sliderDoor);
/** Corredizas: el vano no lleva la ventana genérica (scene/torre/index.ts). */
export const isSliderWindow = (mx: number, my: number) => SLIDERS_203_205.some((s) => Math.abs(mx - (s.x0 + s.x1) / 2) < 0.3 && Math.abs(my - 44.317) < 0.2);

/** Traslado del interiorismo del 202 (planta x02 → x03 → x04). */
export const DX_203 = -5.463;
export const DX_204 = -10.919;
const mv = (r: Rect, dx: number): Rect => ({ x0: r.x0 + dx, y0: r.y0, x1: r.x1 + dx, y1: r.y1 });
/** Camas de hab 1 / hab 2 del 203 y 204 = las del 202 trasladadas (la de la hab 3 ya está en X03_BEDS / X04_BEDS). */
export const X03_X04_BEDS: Array<{ room: string; at: [number, number]; rect: Rect }> = [DX_203, DX_204].flatMap((dx) =>
  X02_BEDS.filter((b) => b.room !== "hab3").map((b) => ({ room: b.room, at: [b.at[0] + dx, b.at[1]] as [number, number], rect: mv(b.rect, dx) })),
);
/** Ficus de la esquina muro de TV – corrediza del 203/204 (más al oriente que en el 202: el vano corre 0,32 m). */
export const FICUS_203_204 = (dx: number) => ({ x: 21.27 + DX_203 + (dx - DX_203) + 0.0 - 0.0, y: 43.93, bd: mv({ x0: 15.55, y0: 43.72, x1: 16.07, y1: 44.16 }, dx - DX_203) });

/** Muebles nuevos que detienen al caminante (P2). */
export const SHOWROOM_203_207_BLOCKERS: Rect[] = [
  // 203 / 204: los del 202 trasladados (sin el ficus ni los del balcón, que cambian) + ficus + balcón propio
  ...[DX_203, DX_204].flatMap((dx) => [
    ...SHOWROOM_202_BLOCKERS.filter((_, i) => i !== 2 && i < SHOWROOM_202_BLOCKERS.length - 3).map((r) => mv(r, dx)),
    mv({ x0: 15.67, y0: 43.8, x1: 16.07, y1: 44.08 }, dx - DX_203), // ficus
    mv({ x0: 12.06, y0: 44.82, x1: 13.62, y1: 45.11 }, dx - DX_203), // banca de teca del balcón
    mv({ x0: 15.62, y0: 44.55, x1: 16.17, y1: 45.11 }, dx - DX_203), // ave del paraíso + mesa auxiliar (oriente)
  ]),
  // 205
  { x0: 2.33, y0: 42.55, x1: 2.75, y1: 43.95 }, // consola de TV
  { x0: 3.05, y0: 42.95, x1: 3.75, y1: 43.55 }, // mesa de centro
  { x0: 2.3, y0: 44.45, x1: 3.45, y1: 45.1 }, // bistró del balcón
  { x0: 4.98, y0: 44.55, x1: 5.26, y1: 45.1 }, // matera del balcón
  { x0: 3.72, y0: 33.74, x1: 4.02, y1: 34.12 }, // mesitas hab 2 · principal (cama corrida al oriente, sin banca)
  { x0: 1.38, y0: 33.74, x1: 1.76, y1: 34.12 },
  { x0: 3.27, y0: 30.95, x1: 3.67, y1: 31.35 }, // mesita hab 1
  { x0: 2.84, y0: 36.74, x1: 3.14, y1: 37.1 }, // mesita hab 3
  { x0: 0.28, y0: 30.9, x1: 1.48, y1: 31.77 }, // ducha baño principal
  { x0: 0.88, y0: 31.88, x1: 1.49, y1: 32.36 }, // sanitario baño principal
  { x0: 1.1, y0: 32.42, x1: 1.49, y1: 32.82 }, // vanidad baño principal
  { x0: 0.86, y0: 39.15, x1: 2.19, y1: 39.97 }, // ducha baño
  { x0: 0.95, y0: 40.08, x1: 1.55, y1: 40.5 }, // sanitario baño
  { x0: 1.0, y0: 40.92, x1: 1.38, y1: 41.33 }, // vanidad baño
  { x0: 1.6, y0: 42.33, x1: 2.198, y1: 42.93 }, // fix3: torre lavadora-secadora zona de ropas 205
  { x0: 1.065, y0: 41.5, x1: 1.47, y1: 42.05 }, // fix3: lavadero zona de ropas 205
  { x0: 1.19, y0: 42.91, x1: 1.53, y1: 43.25 }, // fix3: canasto
  // 206
  { x0: 4.1, y0: 28.18, x1: 5.6, y1: 28.56 }, // consola TV
  { x0: 4.0, y0: 29.3, x1: 4.7, y1: 29.72 }, // mesa de centro (paso de 0,74 m frente a la consola)
  { x0: 5.23, y0: 29.95, x1: 6.77, y1: 30.69 }, // comedor para 2 contra la fachada (mesa + sillas)
  { x0: 9.62, y0: 25.9, x1: 10.0, y1: 26.26 }, // mesita hab 1 (fix3: junto al cabecero oriente, fuera del paso)
  { x0: 7.15, y0: 24.47, x1: 7.45, y1: 24.77 }, // lirio hab 1
  { x0: 5.88, y0: 24.43, x1: 6.28, y1: 24.8 }, // mesita hab 2
  // 207
  { x0: 4.1, y0: 21.72, x1: 5.6, y1: 22.1 }, // consola TV
  { x0: 4.0, y0: 22.843, x1: 4.7, y1: 23.263 }, // mesa de centro (paso de 0,74 m frente a la consola)
  { x0: 5.23, y0: 23.493, x1: 6.77, y1: 24.233 }, // comedor para 2 contra la fachada (mesa + sillas)
  { x0: 4.07, y0: 19.32, x1: 4.45, y1: 19.7 }, // mesita hab 2
];

/** Cama de la hab 2 · principal del 205 corrida al oriente: paso al baño principal entre el clóset y la cama. */
export const X05_BEDS: Array<{ room: string; at: [number, number]; rect: Rect }> = [
  { room: "hab2ppl", at: [2.332, 34.699], rect: { x0: 1.8, y0: 33.7, x1: 3.7, y1: 35.7 } },
  // fix3 (Luisa 11-dic-2026, 206 hab 1: «no hay espacio entre la cama y el cajón»): cabecero al oriente, paso de 0,96 m
  { room: "206hab1", at: [8.11, 25.176], rect: { x0: 8.05, y0: 24.46, x1: 10.0, y1: 25.86 } },
  // 207 hab 1 (gemela): cama corrida al occidente, 0,76 m libres frente al clóset
  { room: "207hab1", at: [8.406, 18.987], rect: { x0: 6.99, y0: 17.95, x1: 8.84, y1: 19.35 } },
];

/** Sofás de 206/207 compactos (1,56 m, x 3,62–5,18): sin chocar con el ficus de la esquina ni con la silla del comedor. */
export const SOFAS_206_207: Array<{ at: [number, number]; rect: Rect }> = [
  { at: [4.11, 30.405], rect: { x0: 3.62, y0: 30.093, x1: 5.18, y1: 30.718 } },
  { at: [4.743, 23.948], rect: { x0: 3.62, y0: 23.635, x1: 5.18, y1: 24.26 } },
  // 205: sofá de 1,40 m (antes 1,80) para dejar 0,92 m libres entre la isla (y 41,84) y el sofá (Luisa 11-dic-2026)
  { at: [4.835, 43.26], rect: { x0: 4.52, y0: 42.76, x1: 5.15, y1: 44.16 } },
];

/** Cajas de los aptos 203–207 (P2) para que interiores.ts no repita camas, sofás, sillas ni mesas genéricas. */
export const BOX_203_204 = [{ x0: 10.59, y0: 31.85, x1: 16.1, y1: 45.2 }, { x0: 5.13, y0: 31.85, x1: 10.64, y1: 45.2 }];
export const BOX_205_207 = [{ x0: -0.052, y0: 30.649, x1: 5.17, y1: 45.269 }, { x0: 2.796, y0: 24.43, x1: 10.243, y1: 30.959 }, { x0: 2.518, y0: 17.689, x1: 10.243, y1: 24.42 }];
