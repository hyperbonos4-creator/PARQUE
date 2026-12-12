/**
 * Pisos con showroom (Luisa 12-dic-2026: «las 3 plantas TOTALMENTE IGUALES»): Pisos 2, 3 y 4 tienen la misma
 * planta interior (DWG, desfases de 1–14 mm), así que el showroom del Piso 2 es la única fuente y se construye
 * por piso (`id`). Solo datos (sin imports de valor de escena).
 *  - ids de puertas/hojas: «P2-balcon» (201) → «P3-balcon-301»; «P2-balcon-208» → «P3-balcon-308»;
 *  - rótulos: «Apto 208 · Balcón» → «Apto 308 · Balcón».
 */
import type { DoorDef } from "./doors.ts";
/** Baño social 502–504 (y el del 202 trasladado a 503/504): la puerta N5 tiene la bisagra al sur, así que el sanitario y la vanidad van contra el muro norte. */
export const P5_SOCIAL_BATH_BLOCKERS: Array<{ x0: number; y0: number; x1: number; y1: number }> = [0, -5.463, -10.919].flatMap((dx) => [
  { x0: 19.52 + dx, y0: 36.32, x1: 20.08 + dx, y1: 36.79 },
  { x0: 20.22 + dx, y0: 36.08, x1: 20.68 + dx, y1: 36.79 },
]);
/** Lavadora del 508: el N5 no dibuja el equipo de ropas; el showroom lo mantiene en el cuarto. */
export const P5_FRONT_BLOCKERS: Array<{ x0: number; y0: number; x1: number; y1: number }> = [
  { x0: 10.99, y0: 14.84, x1: 11.59, y1: 15.51 },
  // baño social 508 (el N5 no trae aparatos): ducha, sanitario y vanidad
  { x0: 10.38, y0: 11.18, x1: 11.43, y1: 12.04 },
  { x0: 10.3, y0: 12.16, x1: 10.74, y1: 12.6 },
  { x0: 10.3, y0: 12.74, x1: 10.76, y1: 13.3 },
  // baño social 509
  { x0: 15.96, y0: 11.18, x1: 17.1, y1: 12.04 },
  { x0: 15.88, y0: 12.16, x1: 16.32, y1: 12.6 },
  { x0: 15.88, y0: 12.74, x1: 16.34, y1: 13.3 },
];
import { BALCONY_201_DOOR } from "./balcony201.ts";
import { BALCONY_202_DOOR } from "./balcony202.ts";
import { BALCONY_203_205_DOORS } from "./balcony203_207.ts";
import { BALCONY_208_210_DOORS, TERRACE_P5_DOORS } from "./balcony208_210.ts";
import { n6BalconyDoors } from "./balconyN6.ts";
import type { TowerId } from "./vertical.ts";

export const SHOWROOM_FLOORS = ["P2", "P3", "P4", "P5", "P6", "P7"] as const;
export type ShowroomFloor = (typeof SHOWROOM_FLOORS)[number];
export const isShowroomFloor = (id: string): id is ShowroomFloor => (SHOWROOM_FLOORS as readonly string[]).includes(id);
/** Balcones del frente parque (208–210) y su showroom: solo Pisos 2–4. En el Piso 5 la fachada retrocede a y = 3,30. */
export const isParkShowroom = (id: string) => id === "P2" || id === "P3" || id === "P4";

/** Id de puerta / hoja del Piso 2 llevado al piso `id`. */
export function onFloor(name: string, id: TowerId): string {
  if (id === "P2") return name;
  const n = id.slice(1);
  return name.replace(/^P2-balcon(?=-slide$|$)/, "P2-balcon-201").replace(/^P2-balcon-2(\d\d)/, id + "-balcon-" + n + "$1");
}
/** Puerta del Piso 2 llevada al piso `id` (ids, hojas y rótulo). */
export function doorOnFloor(d: DoorDef, id: TowerId): DoorDef {
  if (id === "P2") return d;
  return { ...d, id: onFloor(d.id, id), label: d.label.replace(/Apto 2(\d\d)/, "Apto " + id.slice(1) + "$1"), leaves: d.leaves.map((l) => ({ ...l, id: onFloor(l.id, id) })) };
}
/** Hoja/puerta de cualquier piso showroom → su id en el Piso 2 (para buscar los datos de la corrediza). */
export function toP2(part: string): string | null {
  const m = part.match(/^P([2-7])-balcon(?:-([2-7])(\d\d))?(-slide)?$/);
  if (!m) return null;
  if (m[1] === "2") return part;
  if (!m[2]) return null;
  const tail = m[4] ?? "";
  return m[3] === "01" ? "P2-balcon" + tail : "P2-balcon-2" + m[3] + tail;
}

type Rect = { x0: number; y0: number; x1: number; y1: number };
/**
 * Balcones del frente (fachada parque) de 208–210 por piso. Piso 2: un solo balcón corrido (10,68–25,00);
 * Pisos 3 y 4: tres balcones separados de 1,00 m (DWG N3/N4, huecos de baranda 10,881–15,096,
 * 16,411–20,511, 21,61–25,061). Sin sofá: en 1,00 m no cabe. Las materas compactas están en
 * la esquina muro–extremo (fachadas/balcones.ts), por dentro de la baranda.
 */
export interface FrontBalcony { apt: "208" | "209" | "210"; deck: [number, number]; sconces: number[] }
/** Sin sofá ni butaca: en 1,00 m de fondo no caben sin atravesar la baranda. Las materas las pone fachadas/balcones.ts. */
export function frontBalconies(id: TowerId): FrontBalcony[] {
  if (!isParkShowroom(id)) return [];
  if (id === "P2")
    return [
      { apt: "208", deck: [10.685, 15.777], sconces: [15.2, 11.05] },
      { apt: "209", deck: [15.8, 21.632], sconces: [21.035, 16.885] },
      { apt: "210", deck: [21.64, 25.0], sconces: [24.8] },
    ];
  return [
    { apt: "208", deck: [10.9, 15.08], sconces: [14.75, 11.05] },
    { apt: "209", deck: [16.43, 20.49], sconces: [20.4, 16.95] },
    { apt: "210", deck: [21.63, 25.04], sconces: [24.8] },
  ];
}
/** Los balcones de 1,00 m no aportan obstáculos: el paso queda libre de punta a punta. */
export function frontBalconyBlockers(_id: TowerId): Rect[] {
  return [];
}

/** Corredizas de balcón del Piso 2 (201–205 calle posterior, 208–210 fachada parque). */
const P2_REAR_DOORS: DoorDef[] = [BALCONY_201_DOOR, BALCONY_202_DOOR, ...BALCONY_203_205_DOORS];
const P2_BALCONY_DOORS: DoorDef[] = [...P2_REAR_DOORS, ...BALCONY_208_210_DOORS];
/** Corredizas de un piso. P5: calle posterior (501–505) y terraza (508–510). */
export const balconyDoorsOf = (id: TowerId): DoorDef[] => {
  if (!isShowroomFloor(id)) return [];
  const rear = (isParkShowroom(id) ? P2_BALCONY_DOORS : P2_REAR_DOORS).map((d) => doorOnFloor(d, id));
  if (id === "P5") return [...rear, ...TERRACE_P5_DOORS];
  if (id === "P6" || id === "P7") return [...rear, ...n6BalconyDoors(id)];
  return rear;
};
/** Todas las corredizas de los pisos showroom. */
export const SHOWROOM_BALCONY_DOORS: DoorDef[] = SHOWROOM_FLOORS.flatMap((id) => balconyDoorsOf(id));
