/**
 * Balcones frontales de 608–610 / 708–710 (planta N6 = N7).
 * Fachada en y = 4,56–4,71; baranda en y = 3,30–3,45; fondo 1,26 m.
 * Las hojas usan el id del Piso 2 para que toP2 encuentre el recorrido; el vano y el riel son los de N6.
 */
import type { DoorDef } from "./doors.ts";
import type { Slider } from "./balcony203_207.ts";
import type { TowerId } from "./vertical.ts";

type Rect = { x0: number; y0: number; x1: number; y1: number };
/** Muro del vano N6/N7 (sur y0, norte y1). El interior empieza en y = 4,71. */
export const N6_FACADE = { y0: 4.56, y1: 4.71 };
/** Por debajo de este plano el cielo raso no entra al balcón. */
export const N6_CEIL_Y = 4.9;

const mk = (apt: string, x0: number, x1: number): Slider => {
  const split = Math.round((x0 + (x1 - x0) / 2) * 1000) / 1000;
  const y0 = N6_FACADE.y0;
  return { apt, id: `P2-balcon-${apt}`, leaf: `P2-balcon-${apt}-slide`, x0, x1, yIn: y0 + 0.075, yOut: y0 + 0.033, split, slide: -Math.round((x1 - split - 0.1) * 1000) / 1000 };
};
/** Vanos reales de N6 (ventanas y 4,566–4,710). */
export const N6_SLIDERS: Slider[] = [mk("208", 11.582, 14.113), mk("209", 17.458, 19.989), mk("210", 22.265, 24.796)];
export const isN6Slider = (mx: number, my: number) => N6_SLIDERS.some((s) => Math.abs(mx - (s.x0 + s.x1) / 2) < 0.5 && Math.abs(my - 4.638) < 0.28);
export const n6Fixed = (s: Slider): Rect => ({ x0: s.x0, y0: s.yOut - 0.03, x1: s.split + 0.04, y1: s.yOut + 0.03 });

const aptNo = (id: TowerId, apt: string) => id.slice(1) + apt.slice(1);
export function n6BalconyDoors(id: TowerId): DoorDef[] {
  return N6_SLIDERS.map((s) => {
    const apt = aptNo(id, s.apt);
    return {
      id: `${id}-balcon-${apt}`,
      kind: "aptInner" as const,
      label: `Apto ${apt} · Balcón`,
      leaves: [{ id: `${id}-balcon-${apt}-slide`, pivot: [s.x1, s.yIn] as [number, number], baseYaw: 0, sign: 1, len: s.x1 - (s.split - 0.03), rect: { x0: s.split - 0.03, y0: s.yIn - 0.03, x1: s.x1, y1: s.yIn + 0.03 }, height: 2.3, swing: 0 }],
      center: [(s.split + s.x1) / 2, s.yIn] as [number, number],
    };
  });
}

const box = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
/**
 * Cajas del showroom 608–610 en coordenadas N6 (también 708–710: misma planta).
 * Sin comedor en la sala de x10. Las sillas no montan el mesón del DWG ni el paso a la corrediza.
 */
export const N6_SHOWROOM_BLOCKERS: Rect[] = [
  // 608 sala: sofá contra el muro norte (y = 6,88); mesa de centro al sur, paso ≥ 0,70 m a la fachada
  box(13.3, 6.15, 15.4, 6.8),
  box(13.7, 5.5, 14.4, 6.02),
  // sillas del mesón de la cocina (el mesón 10,86–11,66 × 5,29–6,49 es el del DWG)
  box(10.42, 5.55, 10.78, 6.2),
  box(11.0, 6.57, 11.4, 6.95),
  // 608 camas (la principal termina en y = 8,85: 1,15 m libres hasta el baño en y = 10,00)
  box(13.98, 7.25, 15.55, 8.85),
  box(15.31, 8.89, 15.69, 9.27), // (t86) mesitas junto al cabecero (muro x ≈ 15,71), no al pie
  box(13.98, 12.15, 15.55, 13.7),
  box(15.31, 11.71, 15.69, 12.11),
  box(13.98, 15.3, 15.55, 16.8),
  box(15.31, 14.86, 15.69, 15.26),
  // baño principal 608: ducha al oeste, sanitario al norte, vanidad al este
  box(13.43, 10.2, 14.22, 11.26),
  box(14.36, 10.74, 14.83, 11.28),
  box(15.21, 10.88, 15.69, 11.28),
  // 609 (habitaciones +5,85 m; sala corrida a su muro)
  box(19.0, 6.15, 21.15, 6.8),
  box(19.4, 5.5, 20.1, 6.02),
  box(16.15, 5.55, 16.52, 6.2),
  box(16.75, 6.57, 17.15, 6.95),
  box(19.83, 7.25, 21.4, 8.85),
  box(21.16, 8.89, 21.54, 9.27),
  box(19.83, 12.15, 21.4, 13.7),
  box(21.16, 11.71, 21.54, 12.11),
  box(19.83, 15.3, 21.4, 16.8),
  box(21.16, 14.86, 21.54, 15.26),
  box(19.28, 10.2, 20.07, 11.26),
  box(20.21, 10.74, 20.68, 11.28),
  box(21.06, 10.88, 21.54, 11.28),
  // 610: sala corta, sin comedor. Sofá al oeste de la corrediza; la hoja queda libre al oriente
  box(21.82, 4.95, 22.7, 6.5),
  box(23.0, 5.5, 23.58, 6.02),
  box(22.92, 10.0, 23.3, 11.4),
  box(22.48, 10.5, 22.84, 10.98),
  box(24.9, 18.03, 26.6, 20.0),
  box(24.42, 18.1, 24.82, 18.48),
  box(26.68, 18.1, 27.08, 18.48),
  box(24.95, 14.85, 26.55, 16.7),
  box(24.48, 14.82, 24.87, 15.19),
  box(26.63, 14.82, 27.0, 15.19),
  box(24.6, 11.55, 26.2, 13.2),
  box(24.12, 11.7, 24.52, 12.08),
  box(26.28, 11.7, 26.64, 12.06),
  // duchas 610 (mampara en el lado abierto; la caja es el plato)
  box(23.05, 15.1, 24.15, 15.86),
  box(21.74, 20.05, 22.5, 21.24),
];
