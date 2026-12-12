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
];
import { BALCONY_201_DOOR } from "./balcony201.ts";
import { BALCONY_202_DOOR } from "./balcony202.ts";
import { BALCONY_203_205_DOORS } from "./balcony203_207.ts";
import { BALCONY_208_210_DOORS } from "./balcony208_210.ts";
import type { TowerId } from "./vertical.ts";

export const SHOWROOM_FLOORS = ["P2", "P3", "P4", "P5"] as const;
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
  const m = part.match(/^P([2-5])-balcon(?:-([2-5])(\d\d))?(-slide)?$/);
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
 * 16,411–20,511, 21,61–25,061). Los muebles quedan dentro de la baranda de madera (que en el muro entra 0,14 m)
 * y libres de las materas de fachada (balcones.ts, a 0,30 m de cada extremo).
 */
export interface FrontBalcony { apt: "208" | "209" | "210"; deck: [number, number]; sofa?: Rect; aux?: [number, number]; bird: [number, number]; chairs?: Rect[]; sconces: number[] }
/**
 * Banda de mobiliario contra la baranda (y −0,97…−0,78). El balcón mide 1,00 m y el cuerpo
 * del caminante 0,56 m: un sofá de 0,55 m dejaba el paso junto al vidrio por debajo del radio.
 * La franja interior (y −0,78 hasta el muro) queda libre de punta a punta.
 */
const RAIL_Y0 = -0.97;
const RAIL_Y1 = -0.78;
export function frontBalconies(id: TowerId): FrontBalcony[] {
  if (!isParkShowroom(id)) return [];
  if (id === "P2")
    return [
      { apt: "208", deck: [10.685, 15.777], sofa: { x0: 14.45, y0: RAIL_Y0, x1: 15.7, y1: RAIL_Y1 }, aux: [14.2, -0.87], bird: [10.96, -0.87], sconces: [15.2, 11.05] },
      { apt: "209", deck: [15.8, 21.632], sofa: { x0: 20.285, y0: RAIL_Y0, x1: 21.535, y1: RAIL_Y1 }, aux: [20.035, -0.87], bird: [16.795, -0.87], sconces: [21.035, 16.885] },
      { apt: "210", deck: [21.64, 25.0], chairs: [{ x0: 21.75, y0: RAIL_Y0, x1: 22.3, y1: RAIL_Y1 }, { x0: 22.4, y0: RAIL_Y0, x1: 22.95, y1: RAIL_Y1 }], bird: [24.77, -0.87], sconces: [24.8] },
    ];
  // Pisos 3/4: materas de fachada pegadas a la baranda. Sofá frente a la hoja fija; el paso de la hoja móvil queda libre.
  return [
    { apt: "208", deck: [10.9, 15.08], sofa: { x0: 11.35, y0: RAIL_Y0, x1: 12.6, y1: RAIL_Y1 }, bird: [14.45, -0.87], sconces: [14.75, 11.05] },
    { apt: "209", deck: [16.43, 20.49], sofa: { x0: 16.9, y0: RAIL_Y0, x1: 18.15, y1: RAIL_Y1 }, bird: [19.88, -0.87], sconces: [20.4, 16.95] },
    { apt: "210", deck: [21.63, 25.04], chairs: [{ x0: 22.1, y0: RAIL_Y0, x1: 22.65, y1: RAIL_Y1 }, { x0: 22.75, y0: RAIL_Y0, x1: 23.3, y1: RAIL_Y1 }], bird: [24.47, -0.87], sconces: [24.8] },
  ];
}
/** Lo que detiene al caminante en esos balcones (sofá, mesa auxiliar, ave del paraíso, butacas), solo en la banda de la baranda. */
export function frontBalconyBlockers(id: TowerId): Rect[] {
  return frontBalconies(id).flatMap((b) => [
    ...(b.sofa ? [b.sofa] : []),
    ...(b.aux ? [{ x0: b.aux[0] - 0.11, y0: b.aux[1] - 0.1, x1: b.aux[0] + 0.11, y1: Math.min(b.aux[1] + 0.1, RAIL_Y1) }] : []),
    ...(b.chairs ?? []),
    { x0: b.bird[0] - 0.16, y0: b.bird[1] - 0.1, x1: b.bird[0] + 0.16, y1: Math.min(b.bird[1] + 0.1, RAIL_Y1) },
  ]);
}

/** Corredizas de balcón del Piso 2 (201–205 calle posterior, 208–210 fachada parque). */
const P2_REAR_DOORS: DoorDef[] = [BALCONY_201_DOOR, BALCONY_202_DOOR, ...BALCONY_203_205_DOORS];
const P2_BALCONY_DOORS: DoorDef[] = [...P2_REAR_DOORS, ...BALCONY_208_210_DOORS];
/** Corredizas de un piso showroom. El Piso 5 solo lleva las de la calle posterior (501–505): el frente es terraza. */
export const balconyDoorsOf = (id: TowerId): DoorDef[] => (isShowroomFloor(id) ? (isParkShowroom(id) ? P2_BALCONY_DOORS : P2_REAR_DOORS).map((d) => doorOnFloor(d, id)) : []);
/** Todas las corredizas de los pisos showroom. */
export const SHOWROOM_BALCONY_DOORS: DoorDef[] = SHOWROOM_FLOORS.flatMap((id) => balconyDoorsOf(id));
