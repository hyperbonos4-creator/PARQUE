/**
 * Corredizas de balcón del Piso 2 con la carpintería de la fachada (Luisa 12-dic-2026, Fachada parque:
 * «abajo quitaste los marcos que van como los de arriba»).
 *
 * Las corredizas de 201–205 (calle posterior) y 208–210 (fachada parque) viven en el grupo del piso (P2),
 * no en el interior (P2i), que solo se muestra al ver o recorrer el Piso 2: desde afuera los vanos quedaban
 * vacíos. La ventana estática de fachada sigue sin construirse en esos vanos (002e23a), así que hay una sola
 * capa: el marco perimetral fijo + las hojas corredizas, que llevan los montantes y travesaños de la fachada.
 *  - fachada parque: ventana francesa de madera oscura cuadriculada 3 × 4 (gridWindow de fachadas/balcones.ts);
 *  - calle posterior: marco «frame» con un montante central (windowFrame de torre/index.ts).
 * Al abrir (E/clic) la hoja móvil corre detrás de la fija con su marco, montantes y vidrio.
 */
import { WINDOW_HEAD } from "../../torre.ts";
import { type Put, box } from "../core/geometry.ts";
import { onFloor } from "../../showroomFloors.ts";
import type { TowerId } from "../../vertical.ts";

export interface FacadeSlider {
  x0: number;
  x1: number;
  yIn: number;
  yOut: number;
  split: number;
  leaf: string;
}

/**
 * @param put0 salida de la escena (nombres «grupo@material» / «grupo@pieza:material»)
 * @param wall cara exterior / interior del muro del vano
 * @param style "parque" (cuadriculada café) o "posterior" (marco oscuro con montante central)
 * @param moving lado de la hoja móvil: "x1" (oriente, corre −x) o "x0" (occidente, corre +x, 201)
 */
export function facadeSlider(put0: Put, S: FacadeSlider, wall: { y0: number; y1: number }, style: "parque" | "posterior", moving: "x0" | "x1", Z: number, id: TowerId = "P2", head = WINDOW_HEAD) {
  const put: Put = (m, g) => put0(id + "@" + m, g);
  const leaf: Put = (m, g) => put0(id + "@" + onFloor(S.leaf, id) + ":" + m, g);
  const c = (wall.y0 + wall.y1) / 2;
  const H = head; // Piso 3 fachada parque: hasta el arranque del arco (el arco queda fijo encima)
  const park = style === "parque";
  const M = park ? "woodDark" : "frame";
  const F = park ? 0.07 : 0.06;
  const t = park ? 0.08 : 0.07;
  const sill = park ? 0.1 : F;
  // marco perimetral fijo (igual al de la ventana de fachada)
  const P = (a: number, q0: number, b: number, q1: number, mat = M, th = t) => put(mat, box(a, Z + q0, c - th / 2, b, Z + q1, c + th / 2));
  P(S.x0, 0, S.x0 + F, H);
  P(S.x1 - F, 0, S.x1, H);
  P(S.x0 + F, H - F, S.x1 - F, H);
  P(S.x0 + F, 0, S.x1 - F, sill);

  const fixedA = moving === "x1" ? S.x0 : S.split - 0.04;
  const fixedB = moving === "x1" ? S.split + 0.04 : S.x1;
  const moveA = moving === "x1" ? S.split - 0.03 : S.x0;
  const moveB = moving === "x1" ? S.x1 : S.split + 0.03;
  const thirds = [S.x0 + (S.x1 - S.x0) / 3, S.x0 + (2 * (S.x1 - S.x0)) / 3];

  const panel = (pm: Put, a: number, b: number, y: number, isMoving: boolean) => {
    const L = (m: string, xa: number, xb: number, h0: number, h1: number, th: number) => pm(m, box(xa, Z + h0, y - th / 2, xb, Z + h1, y + th / 2));
    const tf = 0.05;
    // montantes de la hoja: el del lado del muro queda detrás de la jamba; el del encuentro, en el centro
    const meetA = moving === "x1" ? isMoving : !isMoving; // el borde a es el encuentro entre hojas
    const sa = meetA ? 0.03 : 0.035;
    const sb = meetA ? 0.035 : 0.03;
    // fachada parque: sin montante en el encuentro de las hojas (la cuadrícula 3 × 4 solo lleva los tercios)
    if (!(park && meetA)) L(M, a, sa * 2 > b - a ? b : a + sa, 0.02, H - F + 0.01, tf);
    if (!(park && !meetA)) L(M, b - sb, b, 0.02, H - F + 0.01, tf);
    L(M, a, b, 0.02, sill, tf);
    L(M, a, b, H - F - 0.05, H - F + 0.01, tf);
    if (park) {
      // montantes interiores de la cuadrícula (tercios del vano) que caen en esta hoja
      for (const x of thirds) if (x > a + 0.1 && x < b - 0.1) L(M, x - 0.035, x + 0.035, sill, H - F, tf - 0.005);
      // travesaños: 3 por calle, entre montantes
      const cuts = [meetA ? a : a + sa, ...thirds.filter((x) => x > a + 0.1 && x < b - 0.1), meetA ? b - sb : b].sort((p, q) => p - q);
      for (let j = 1; j < 4; j++) {
        const h = sill + ((H - F - sill) * j) / 4;
        for (let i = 0; i + 1 < cuts.length; i++) L(M, cuts[i], cuts[i + 1], h - 0.016, h + 0.016, 0.04);
      }
    }
    L("glazing", a + 0.02, b - 0.02, sill, H - F, 0.016);
    if (isMoving) {
      // tirador vertical interior
      const hx = moving === "x1" ? a + 0.03 : b - 0.03;
      const s = y > c ? 1 : -1;
      pm("srBlack", box(hx - 0.012, Z + 0.85, y + s * 0.04 - 0.012, hx + 0.012, Z + 1.45, y + s * 0.04 + 0.012));
    }
  };
  panel(put, fixedA, fixedB, S.yOut, false);
  panel(leaf, moveA, moveB, S.yIn, true);
}
