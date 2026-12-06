/** Predefined views of the menu (and of the screenshot hooks), plus level/grade formatters. */
import type { LevelId } from "../parking.ts";
import { LEVELS } from "../parking.ts";
import { apartments } from "../torre.ts";
import { FLOOR_Z, TOWER_IDS, type TowerId } from "../vertical.ts";
import { D, W } from "../site";

export type Preset = {
  id: string;
  label: string;
  caption: string;
  pos?: [number, number, number];
  target?: [number, number, number];
  plan?: boolean;
  levels?: boolean;
  walk?: boolean;
  /** Only reachable from the screenshot hooks (render comparisons). */
  hidden?: boolean;
  /** Vertical field of view (default 48°); the render presets match the renders' lens. */
  fov?: number;
  /** Vertical lens shift as a share of the frame height (architectural shift lens: straight verticals). */
  shift?: number;
  /**
   * Panel section: "vistas" (default, Vistas predefinidas), "plantas" (Plantas y niveles: plan,
   * section), "circulacion" (Escaleras y ascensores) or "nivel" (not listed: the level navigator
   * uses the basement cutaways, and the walks in from the rear street stay for the hooks).
   */
  group?: "vistas" | "plantas" | "circulacion" | "nivel";
  /** Basement cutaway: hide Nivel 1 and the levels above this one. */
  cut?: LevelId;
  /** Tower cutaway: the floors above this one and the roof are hidden. */
  towerCut?: TowerId;
  /** Walk mode starts on this level (a basement or a tower floor). */
  level?: LevelId | TowerId;
  /** Walk look pitch (radians; positive looks up). */
  pitch?: number;
};

export const presets: Preset[] = [
  {
    id: "parque",
    label: "Fachada parque",
    caption: "Fachada al parque en N+0.00: dos ventanas en arco, vitrinas de un solo vidrio hasta el piso y el ingreso en arco con puerta de madera (AR_06 y decisión del cliente, 3-dic-2026).",
    pos: [17.6, 2.1, -19],
    target: [17.4, 2.0, 2],
  },
  {
    id: "posterior",
    label: "Calle posterior",
    caption: "Calle posterior en pendiente fuerte (N−1,70 a N−7,94, 19–28 %) con los vanos de S1, S2 y S3 y la escalera lateral de 1,70 m al descanso de N+0.00.",
    pos: [-5, 0.4, D + 14],
    target: [18, -2.2, D - 1],
  },
  {
    id: "plazoleta",
    label: "Plazuela",
    caption: "Recorrido por la plazuela: piso de porcelanato pulido con reflejo, fuente, bancas-jardinera, jardineras, mesas bistró, sombrillas, galería cubierta y las vitrinas de los locales. Esc vuelve a Visualizar.",
    pos: [18.3, 1.65, 18.7],
    target: [15.2, 1.45, 24.6],
    walk: true,
  },
  {
    id: "banos",
    label: "Baños",
    caption: "Baños del Nivel 1 según AR_02 y el DWG: dos cabinas con sanitario (puertas de 0,80 m abiertas como en el plano) y el mesón de lavamanos junto a los shuts de basura.",
    pos: [22.33, 1.65, 25.3],
    target: [22.33, 1.2, 27.5],
    walk: true,
  },
  {
    id: "planta",
    label: "Planta nivel 1",
    caption: "Planta del Nivel 1 sin losa: 72 muros, 31 vitrinas y 40 columnas, registrados sobre la lámina AR_02.",
    plan: true,
    group: "plantas",
  },
  {
    id: "corte",
    label: "Corte calles",
    caption: "Niveles N+4.20 a N−9.00 contra la calle posterior y los umbrales de las tres puertas.",
    pos: [-8, 1.5, D + 16],
    target: [16, -4, D - 1],
    levels: true,
    group: "plantas",
  },
  {
    id: "general",
    label: "Vista general",
    caption: "Vista aérea del edificio completo: Nivel 1 y la torre de los pisos 2–7 con su cubierta, entre el parque (abajo) y la calle posterior.",
    pos: [-27, 36, -30],
    target: [W * 0.52, 8, D * 0.45],
  },
  {
    id: "acceso",
    label: "Ingreso parque",
    caption: "Recorrido desde el ingreso del parque: el zaguán, el pasaje cubierto y al fondo la plazuela.",
    pos: [17.7, 1.65, -1.3],
    target: [17.7, 1.5, 12],
    walk: true,
  },
  {
    id: "render",
    label: "Como el render",
    caption: "Mismo encuadre que el render de la arquitecta (fachada al parque, Nivel 1, en oblicuo).",
    pos: [8.2, 1.5, -6.6],
    target: [17.2, 2.5, -0.6],
    fov: 55,
  },
  {
    id: "render-frontal",
    label: "Render frontal",
    caption: "Encuadre del render frontal de la fachada al parque.",
    pos: [19.9, 1.45, -12.6],
    target: [17.4, 1.45, 0],
    fov: 44,
    shift: 0.2,
    hidden: true,
  },
  {
    id: "render-posterior",
    label: "Render posterior",
    caption: "Encuadre del render de la fachada posterior.",
    pos: [30, 1.0, D + 11.6],
    target: [8, 1.6, D - 1],
    fov: 55,
    hidden: true,
  },
  ...LEVELS.map((l): Preset => ({
    id: `sotano-${l.id}`,
    label: `${l.label} ${fmtN(l.z)}`,
    caption: `${l.label} (${fmtN(l.z)}): ${l.stalls.length} parqueaderos de 5,00 × 2,50 m numerados y 2 zonas de motos según el DWG; rampa de ${l.ramp.run.toFixed(2)} m que ${l.ramp.dir} desde la calle posterior (${pct(Math.abs(l.ramp.grade))}, a nivel de lado a lado). Vista sin los niveles de encima.`,
    pos: [W * 0.5 - 13, l.z + 26, -12],
    target: [W * 0.5, l.z, D * 0.5],
    cut: l.id,
    group: "nivel",
  })),
  ...TOWER_IDS.map((id): Preset => {
    const apts = apartments(id);
    const z = FLOOR_Z[id];
    const areas = apts.map((a) => a.sheetArea ?? a.area);
    const fmt = (v: number) => v.toFixed(2).replace(".", ",");
    return {
      id: `piso-${id}`,
      label: `Piso ${id.slice(1)} ${fmtN(z)}`,
      caption: `Piso ${id.slice(1)} (${fmtN(z)}): ${apts.length} apartamentos (${apts.map((a) => a.id).join(", ")}) de ${fmt(Math.min(...areas))} a ${fmt(Math.max(...areas))} m² según la planta del DWG, el vacío sobre la plazuela, escalera común, escalera de emergencia y ascensores. Vista sin los pisos de encima.`,
      pos: [W * 0.5 - 14, z + 24, -10],
      target: [W * 0.5, z, D * 0.52],
      towerCut: id,
      group: "nivel",
    };
  }),
  {
    id: "tunel-puertas",
    label: "Túnel · puerta a distancia",
    caption: "Desde el descanso de la escalera común se ve la puerta del apartamento al fondo (varios metros): hoja maciza, sin ranura de luz y sin que el muro tape el vano.",
    pos: [14.55, 5.85, 29.45],
    target: [10.15, 8.55, 28.65],
    walk: true,
    level: "P2",
    pitch: 0.12,
    fov: 40,
    group: "circulacion",
  },
  {
    id: "escalera-comun",
    label: "Escalera común",
    caption: "Escalera común junto a los ascensores (AR_02): de la plazoleta baja por el mismo núcleo a S1, S2 y S3, 16 contrahuellas de 0,1875 por piso. E abre la puerta.",
    pos: [10.75, 0, 28.23],
    target: [14, 0, 28.23],
    walk: true,
    group: "circulacion",
  },
  {
    id: "escalera-emergencia",
    label: "Escalera de emergencia",
    caption: "Escalera de emergencia a la entrada de los baños (AR_02): puerta cortafuego, señalización de salida, pasamanos rojos y narices amarillas hasta S3. E abre la puerta.",
    pos: [20.3, 0, 21.96],
    target: [24, 0, 21.96],
    walk: true,
    group: "circulacion",
  },
  {
    id: "ascensor",
    label: "Ascensores · 1 · S1 · S2 · S3",
    caption: "Ascensores: E llama la cabina, adentro el panel (clic o teclas 1 = Nivel 1, 2 = S1, 3 = S2, 4 = S3) lleva al piso, de S3 al piso 7.",
    pos: [17.21, 0, 31.5],
    target: [17.21, 0, 28.5],
    walk: true,
    group: "circulacion",
  },
  ...LEVELS.map((l): Preset => ({
    id: `rampa-${l.id}`,
    label: `Entrar a ${l.id} a pie`,
    caption: `Desde la calle posterior por la puerta de ${l.label}: la rampa ${l.ramp.dir} ${pct(Math.abs(l.ramp.grade))} hasta ${fmtN(l.z)}. W para avanzar, Esc vuelve a Visualizar.`,
    pos: [l.street.x, 0, l.street.y],
    target: [l.street.x, 0, l.street.y - 5],
    walk: true,
    group: "nivel",
  })),
];

export function fmtN(z: number) {
  return `N${z >= 0 ? "+" : "−"}${Math.abs(z).toFixed(2)}`;
}
export function pct(v: number) {
  return `${(v * 100).toFixed(1).replace(".", ",")} %`;
}
