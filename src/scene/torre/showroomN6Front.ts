/**
 * Showroom del frente N6/N7 (608–610 y 708–710).
 * La fachada está en y = 4,56–4,71 y el balcón mide 1,26 m hasta la baranda (y = 3,30).
 * Los muebles usan las caras reales: nada al sur de y = 4,71, sin isla, sin comedor en x10
 * y con la ducha apoyada en un muro (mampara en el lado abierto).
 */
import { N6_FACADE, N6_SLIDERS } from "../../balconyN6.ts";
import { LAUNDRY_P2, bathKit, dwgBathFixtures, laundryRoom } from "./bathKit.ts";
import { facadeSlider } from "./balconySliderFacade.ts";
import { showroomBed, showroomKit } from "./showroom201.ts";
import type { Put } from "../core/geometry.ts";
import type { TowerId } from "../../vertical.ts";

export function buildShowroomN6Front(put0: Put, id: TowerId) {
  const K = showroomKit(put0, id);
  const BK = bathKit(K);
  const { B, RB, CY, PANEL, PLANT, nightstand } = K;
  for (const S of N6_SLIDERS) facadeSlider(put0, S, N6_FACADE, "parque", "x1", K.Z, id);

  const deck = (x0: number, x1: number) => {
    for (let x = x0; x < x1 - 0.02; x += 0.12) B("srDeck", x, 3.5, Math.min(x1, x + 0.11), 4.5, 0, 0.05);
  };
  deck(10.08, 15.62);
  deck(15.98, 21.46);
  deck(21.82, 25.2);
  // Matera compacta en la esquina fachada–muro, a 0,55 m de la baranda (y = 3,45). Sin banca.
  for (const [x, y] of [[10.4, 4.12], [15.28, 4.12], [16.28, 4.12], [21.15, 4.12], [22.15, 4.12], [24.85, 4.12]] as Array<[number, number]>) {
    PLANT("lirio", x, y, 0.09, 0.2, 0.3, { x0: x - 0.11, y0: y - 0.11, x1: x + 0.11, y1: y + 0.11 }, 0.05);
  }

  const drape = (x0: number, x1: number) => {
    const y = 4.8;
    B("blackMatte", x0, y - 0.012, x1, y + 0.012, 2.42, 2.48);
    B("linen", x0, y - 0.02, x0 + 0.16, y + 0.03, 0.05, 2.42);
    B("linen", x1 - 0.16, y - 0.02, x1, y + 0.03, 0.05, 2.42);
  };
  for (const S of N6_SLIDERS) drape(S.x0 + 0.04, S.x1 - 0.04);

  const sofa = (x0: number, y0: number, x1: number, y1: number, back: "x0" | "y1", pillow: string) => {
    B("srWalnut", x0 + 0.06, y0 + 0.04, x1 - 0.06, y1 - 0.04, 0, 0.08);
    RB("srBoucle", x0, y0, x1, y1, 0.08, 0.42, 0.05);
    const t = 0.16;
    const bk = back === "x0" ? [x0, y0, x0 + t, y1] : [x0, y1 - t, x1, y1];
    RB("srBoucle", bk[0], bk[1], bk[2], bk[3], 0.42, 0.78, 0.05);
    RB(pillow, x0 + 0.08, y0 + 0.08, x1 - 0.08, y1 - 0.08, 0.4, 0.52, 0.04);
  };
  const coffee = (x0: number, y0: number, x1: number, y1: number) => {
    B("srWalnut", x0, y0, x1, y1, 0.32, 0.36);
    B("srBlack", x0 + 0.04, y0 + 0.04, x0 + 0.08, y0 + 0.08, 0, 0.32);
    B("srBlack", x1 - 0.08, y0 + 0.04, x1 - 0.04, y0 + 0.08, 0, 0.32);
    B("srBlack", x0 + 0.04, y1 - 0.08, x0 + 0.08, y1 - 0.04, 0, 0.32);
    B("srBlack", x1 - 0.08, y1 - 0.08, x1 - 0.04, y1 - 0.04, 0, 0.32);
  };
  const chair = (x0: number, y0: number, x1: number, y1: number) => {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    CY("srWalnut", cx, cy, 0.015, 0.015, 0, 0.42, 8);
    CY("srBoucle", cx, cy, 0.16, 0.16, 0.42, 0.48, 16);
  };
  const shower = (x0: number, y0: number, x1: number, y1: number, screen: "x1" | "y0" | "y1") => {
    B("srMarble", x0, y0, x1, y1, 0.0, 0.035);
    const s = screen === "x1" ? [x1 - 0.012, y0, x1, y1] : screen === "y0" ? [x0, y0, x1, y0 + 0.012] : [x0, y1 - 0.012, x1, y1];
    B("srGlass", s[0], s[1], s[2], s[3], 0.06, 2.0);
    B("srBrass", s[0], s[1], s[2], s[3], 2.0, 2.02);
    B("srBrass", s[0], s[1], s[2], s[3], 0.06, 0.075);
    const ax = screen[0] === "x";
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const wv = ax ? x0 : screen === "y0" ? y1 : y0;
    const n = ax ? 1 : screen === "y0" ? -1 : 1;
    const at = (d: number, u: number, h0: number, h1: number, du = 0.02, dd = 0.02, m = "srBrass") => {
      const p0 = wv + n * d, p1 = wv + n * (d + dd);
      if (ax) B(m, Math.min(p0, p1), cy + u - du / 2, Math.max(p0, p1), cy + u + du / 2, h0, h1);
      else B(m, cx + u - du / 2, Math.min(p0, p1), cx + u + du / 2, Math.max(p0, p1), h0, h1);
    };
    at(0, 0, 0.98, 1.16, 0.16, 0.012);
    at(0.012, 0, 1.06, 1.08, 0.025, 0.07);
    at(0.005, 0, 1.16, 2.06, 0.022, 0.022);
    const reach = Math.max(0.18, (ax ? x1 - x0 : y1 - y0) / 2 - 0.02);
    at(0.005, 0, 2.04, 2.065, 0.022, reach);
    const hx = ax ? wv + n * reach : cx, hy = ax ? cy : wv + n * reach;
    CY("srBrass", hx, hy, 0.11, 0.11, 2.02, 2.04, 24);
    at(0.08, 0, 0.035, 0.04, Math.min(0.5, (ax ? y1 - y0 : x1 - x0) - 0.1), 0.04, "srSteel");
  };

  // ---- 608 y 609: sala al sur del muro y = 6,88. Sin isla ni frutero.
  const bay = (x0: number, x1: number, cx0: number, cx1: number, wall: number, pillow: string) => {
    sofa(x0, 6.15, x1, 6.8, "y1", pillow);
    coffee(cx0, 5.5, cx1, 6.02);
    PANEL("srTV", wall, 5.7, "x-", 0.9, 1.15, 1.7, 0.02);
  };
  bay(13.3, 15.4, 13.7, 14.4, 15.71, "srTerracotta");
  bay(19.0, 21.15, 19.4, 20.1, 21.56, "srSage");
  chair(10.42, 5.55, 10.78, 6.2);
  chair(11.0, 6.57, 11.4, 6.95);
  chair(16.15, 5.55, 16.52, 6.2);
  chair(16.75, 6.57, 17.15, 6.95);
  B("srMarble", 10.06, 7.2, 10.072, 10.05, 0.9, 1.45);
  B("srMarble", 15.86, 7.2, 15.872, 10.05, 0.9, 1.45);

  const beds = (dx: number) => {
    const bed = (x0: number, y0: number, x1: number, y1: number, master: boolean) => {
      showroomBed(id, x0, y0, x1, y1, "x1");
      for (const [x, y] of [[x0 + 0.08, y0 + 0.08], [x1 - 0.08, y0 + 0.08], [x0 + 0.08, y1 - 0.08], [x1 - 0.08, y1 - 0.08]]) B("srWalnut", x - 0.02, y - 0.02, x + 0.02, y + 0.02, 0, 0.12);
      RB("srWalnut", x0, y0, x1, y1, 0.12, 0.32, 0.03);
      RB("bedFabric", x0 + 0.04, y0 + 0.04, x1 - 0.04, y1 - 0.04, 0.32, 0.5, 0.04);
      RB("srBoucle", x1 - 0.14, y0, x1, y1, 0.32, master ? 1.15 : 1.0, 0.04);
    };
    // (t86) Las mesitas estaban al PIE de la cama (x ≈ 13,55–13,9), atravesadas en el paso. Van junto al
    // cabecero, contra su muro (cara x ≈ 15,71): solo cabe una por cuarto, del lado −y (el otro lado
    // queda a < 0,26 m del muro / closet / del clóset de la habitación).
    bed(13.98 + dx, 7.25, 15.55 + dx, 8.85, true);
    nightstand(15.31 + dx, 8.89, 15.69 + dx, 9.27, true); // hab. principal: −y a 0,25 m del muro sur → lado +y
    bed(13.98 + dx, 12.15, 15.55 + dx, 13.7, false);
    nightstand(15.31 + dx, 11.71, 15.69 + dx, 12.11, true);
    bed(13.98 + dx, 15.3, 15.55 + dx, 16.8, false);
    nightstand(15.31 + dx, 14.86, 15.69 + dx, 15.26, true);
  };
  beds(0);
  beds(5.85);

  // Baño principal: columna en el muro oeste, mampara al oriente (lado abierto). Espejo en el muro este.
  const master = (xW: number, xE: number) => {
    shower(xW + 0.02, 10.2, xW + 0.81, 11.26, "x1");
    BK.toilet({ x0: xW + 0.95, y0: 10.74, x1: xW + 1.42, y1: 11.28 }, "y1");
    BK.vanity({ x0: xE - 0.5, y0: 10.88, x1: xE - 0.02, y1: 11.28 }, "x1");
    BK.mirror(xE, 11.08, "x-", 0.36);
  };
  master(13.41, 15.71);
  master(19.26, 21.56);

  // Baño social (mismo vano que N5): grifería en el muro sur, mampara al norte.
  const social = (x0: number, wallX = x0) => {
    const y0 = 11.139;
    const y1 = 13.439;
    shower(x0 + 0.06, y0, x0 + 1.02, y0 + 0.86, "y1");
    BK.toilet({ x0, y0: y0 + 1.05, x1: x0 + 0.46, y1: y0 + 1.48 }, "x0");
    // En 608 el muro oeste es inclinado: a la altura de la vanidad la cara está en x = 10,06, no en 10,276.
    BK.vanity({ x0: wallX, y0: y1 - 0.68, x1: wallX + 0.48, y1: y1 - 0.14 }, "x0");
    BK.mirror(wallX, y1 - 0.41, "x+", 0.4);
  };
  social(10.276, 10.06);
  social(15.862);

  // ---- 610: la sala no da para comedor. Sofá al occidente de la corrediza.
  sofa(21.82, 4.95, 22.7, 6.5, "x0", "srSage");
  coffee(23.0, 5.5, 23.58, 6.02);
  PANEL("srTV", 21.72, 5.7, "x+", 0.7, 1.15, 1.65, 0.02);
  B("srWalnut", 22.92, 10.0, 23.3, 11.4, 0.72, 0.76);
  CY("srWalnut", 22.66, 10.74, 0.02, 0.02, 0, 0.42, 8);
  CY("srBoucle", 22.66, 10.74, 0.16, 0.16, 0.42, 0.48, 16);
  PANEL("srBlackGlass", 23.311, 10.7, "x-", 0.55, 0.95, 1.28, 0.02);
  const bed10 = (x0: number, y0: number, x1: number, y1: number, head: "y0" | "x1") => {
    showroomBed(id, x0, y0, x1, y1, head);
    for (const [x, y] of [[x0 + 0.08, y0 + 0.08], [x1 - 0.08, y0 + 0.08], [x0 + 0.08, y1 - 0.08], [x1 - 0.08, y1 - 0.08]]) B("srWalnut", x - 0.02, y - 0.02, x + 0.02, y + 0.02, 0, 0.12);
    RB("srWalnut", x0, y0, x1, y1, 0.12, 0.32, 0.03);
    RB("bedFabric", x0 + 0.04, y0 + 0.04, x1 - 0.04, y1 - 0.04, 0.32, 0.5, 0.04);
    if (head === "y0") RB("srBoucle", x0, y0, x1, y0 + 0.14, 0.32, 1.05, 0.04);
    else RB("srBoucle", x1 - 0.14, y0, x1, y1, 0.32, 1.05, 0.04);
  };
  bed10(24.9, 18.03, 26.6, 20.0, "y0");
  nightstand(24.42, 18.1, 24.82, 18.48, false);
  nightstand(26.68, 18.1, 27.08, 18.48, false);
  bed10(24.95, 14.85, 26.55, 16.7, "y0");
  // (t86) pegadas al muro del cabecero (y ≈ 14,80), a cada lado
  nightstand(24.48, 14.82, 24.87, 15.19, true);
  nightstand(26.63, 14.82, 27.0, 15.19, true);
  bed10(24.6, 11.55, 26.2, 13.2, "y0");
  nightstand(24.12, 11.7, 24.52, 12.08, true);
  nightstand(26.28, 11.7, 26.64, 12.06, true);
  // Duchas de 610: social con columna en el muro norte y mampara al sur; principal con columna al oeste.
  shower(23.05, 15.1, 24.15, 15.86, "y0");
  BK.mirror(24.1, 15.884, "y-", 0.42);
  shower(21.74, 20.05, 22.5, 21.24, "x1");
  BK.mirror(23.7, 21.309, "y-", 0.4);
  dwgBathFixtures(BK, [{ x0: 21.55, y0: 9.4, x1: 28, y1: 21.5 }], id);
  B("srMarble", 26.08, 6.95, 26.092, 9.55, 0.9, 1.45);
  CY("srBronze", 25.84, 8.2, 0.03, 0.12, K.CEIL - 0.7, K.CEIL - 0.56, 20);
  CY("srBlack", 25.84, 8.2, 0.004, 0.004, K.CEIL - 0.56, K.CEIL, 6);

  for (const L of LAUNDRY_P2.filter((q) => q.apt === "208" || q.apt === "209" || q.apt === "210")) laundryRoom(BK, L);
}
