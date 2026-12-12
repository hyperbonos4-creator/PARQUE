/**
 * Apto 202 · SHOWROOM (Luisa 11-dic-2026: «ve con el nivel de detalle como en el 201 … déjalo listo
 * y abriendo y cerrando el balcón»). Mismo lenguaje «Warm Contemporary Luxury» del 201 y el MISMO kit
 * (showroomKit de showroom201.ts): mismos materiales, texturas de canvas y plantas botánicas, sin
 * luces dinámicas nuevas, sin lámpara de pie. Solo en el Piso 2 (columna x02).
 *
 * Cotas: apto202.ts / DWG (caras interiores de muro). Camas re-ubicadas y muebles que detienen al
 * caminante: balcony202.ts (X02_BEDS, SHOWROOM_202_BLOCKERS). Paso libre ≥ 0,80 m a cada puerta.
 */
import * as THREE from "three";
import { WINDOW_HEAD } from "../../torre.ts";
import { BALCONY_202, BALCONY_202_LEAF, X02_BEDS } from "../../balcony202.ts";
import { type Put, box } from "../core/geometry.ts";
import { showroomKit } from "./showroom201.ts";

/** Opciones (aptos 203/204): dx traslada todo en x, skipBalcony omite balcón/corrediza/cortinas/ficus del vano, remap cambia materiales (paleta y arte). Sin opciones: el 202 tal cual. */
export function buildShowroom202(put0: Put, o: { dx?: number; skipBalcony?: boolean; remap?: Record<string, string> } = {}) {
  if (o.dx || o.remap) {
    const orig = put0, dx = o.dx ?? 0, rm = o.remap ?? {};
    put0 = (n, g) => {
      const i = Math.max(n.lastIndexOf("@"), n.lastIndexOf(":"));
      const m = n.slice(i + 1);
      orig(n.slice(0, i + 1) + (rm[m] ?? m), dx ? g.translate(dx, 0, 0) : g);
    };
  }
  const { Z, CEIL, put, B, RB, CY, SP, PANEL, ART, DOWN, PLANT, BOOKS, nightstand, closet } = showroomKit(put0);
  const bedRect = (room: "hab1" | "hab2" | "hab3") => X02_BEDS.find((b) => b.room === room)!.rect;

  /** Cama con cabecero en el borde `head` (x0 / x1 / y0). hw: cuánto sobresale el cabecero a los lados. */
  const bed = (x0: number, y0: number, x1: number, y1: number, head: "x0" | "x1" | "y0", master = false, hw = 0.05, art = "srArt1") => {
    const ax = head[0] === "x";
    const sg = head === "x1" ? -1 : 1;
    const h = head === "x0" ? x0 : head === "x1" ? x1 : y0;
    const L = ax ? x1 - x0 : y1 - y0;
    const c0 = ax ? y0 : x0, c1 = ax ? y1 : x1, cm = (c0 + c1) / 2;
    const at = (d: number) => h + sg * d;
    const R = (m: string, d0: number, d1: number, s0: number, s1: number, h0: number, h1: number, r?: number) => {
      const a = Math.min(at(d0), at(d1)), b = Math.max(at(d0), at(d1));
      if (ax) r == null ? B(m, a, s0, b, s1, h0, h1) : RB(m, a, s0, b, s1, h0, h1, r);
      else r == null ? B(m, s0, a, s1, b, h0, h1) : RB(m, s0, a, s1, b, h0, h1, r);
    };
    const hb = master ? 1.25 : 1.15;
    // base flotante con LED, bastidor de nogal, colchón, duvet, pie de cama, almohadas en capas
    R("srBlack", 0.26, L - 0.1, c0 + 0.1, c1 - 0.1, 0.0, 0.12);
    R("srLed", 0.24, L - 0.08, c0 + 0.08, c1 - 0.08, 0.02, 0.03);
    R("srWalnut", 0.14, L, c0, c1, 0.12, 0.3, 0.02);
    R("bedFabric", 0.16, L - 0.02, c0 + 0.02, c1 - 0.02, 0.3, 0.52, 0.06);
    R("duvet", 0.62, L + 0.01, c0 - 0.01, c1 + 0.01, 0.5, 0.58, 0.05);
    R("srLinen", L - 0.5, L - 0.05, c0 - 0.02, c1 + 0.02, 0.57, 0.62, 0.02);
    const n = 2, w = (c1 - c0 - 0.12) / n;
    for (let i = 0; i < n; i++) {
      R("srCream", 0.2, 0.54, c0 + 0.06 + i * w, c0 + 0.06 + (i + 1) * w - 0.03, 0.52, 0.72, 0.07);
      R("srBoucle", 0.52, 0.66, c0 + 0.12 + i * w, c0 + 0.06 + (i + 1) * w - 0.1, 0.52, 0.8, 0.06);
    }
    R(master ? "srTerracotta" : "srSage", 0.64, 0.74, cm - 0.22, cm + 0.22, 0.54, 0.78, 0.05);
    // cabecero tapizado + LED cálido en el canto; principal: listones de roble de piso a techo
    R("srBoucle", 0.035, 0.13, c0 - hw, c1 + hw, 0.3, hb, 0.04);
    R("srLed", 0.13, 0.145, c0 - hw, c1 + hw, hb, hb + 0.01);
    if (master) {
      for (let s = c0 - hw - 0.3; s < c1 + hw + 0.3; s += 0.07) R("srOak", 0.0, 0.03, s, s + 0.045, 0.0, CEIL);
      R("srWalnut", 0.0, 0.005, c0 - hw - 0.3, c1 + hw + 0.3, 0.0, CEIL);
      R("srLed", 0.03, 0.035, c0 - hw - 0.3, c1 + hw + 0.3, CEIL - 0.04, CEIL - 0.03);
    }
    const face = ax ? (sg > 0 ? "x+" : "x-") : "y+";
    const wall = at(master ? 0.032 : 0.0);
    ART(art, ax ? wall : cm, ax ? cm : wall, face, master ? 0.9 : 0.7, hb + 0.18, Math.min(CEIL - 0.25, hb + 0.78));
  };
  /** Cortinas de lino + visillo sobre un vidrio interior (privacidad de alcoba), paralelas a y en x. */
  const curtainsX = (x: number, dir: 1 | -1, ya: number, yb: number) => {
    if (x > -1e9) return; // sin cortinas sobre vidrios interiores (Luisa 11-dic-2026)
    const xa = x + dir * 0.005, xb = x + dir * 0.025;
    B("srBlack", Math.min(xa, xb), ya - 0.05, Math.max(xa, xb), yb + 0.05, WINDOW_HEAD + 0.06, WINDOW_HEAD + 0.08);
    for (const [a, b] of [[ya - 0.05, ya + 0.18], [yb - 0.18, yb + 0.05]]) B("srLinen", Math.min(x + dir * 0.03, x + dir * 0.075), a, Math.max(x + dir * 0.03, x + dir * 0.075), b, 0.02, WINDOW_HEAD + 0.06);
    B("srSheer", Math.min(x + dir * 0.015, x + dir * 0.025), ya + 0.18, Math.max(x + dir * 0.015, x + dir * 0.025), yb - 0.18, 0.02, WINDOW_HEAD + 0.06);
  };
  const curtainsY = (y: number, dir: 1 | -1, xa: number, xb: number) => {
    if (y > -1e9) return;
    const ya = y + dir * 0.005, yb = y + dir * 0.025;
    B("srBlack", xa - 0.05, Math.min(ya, yb), xb + 0.05, Math.max(ya, yb), WINDOW_HEAD + 0.06, WINDOW_HEAD + 0.08);
    for (const [a, b] of [[xa - 0.05, xa + 0.18], [xb - 0.18, xb + 0.05]]) B("srLinen", a, Math.min(y + dir * 0.03, y + dir * 0.075), b, Math.max(y + dir * 0.03, y + dir * 0.075), 0.02, WINDOW_HEAD + 0.06);
    B("srSheer", xa + 0.18, Math.min(y + dir * 0.015, y + dir * 0.025), xb - 0.18, Math.max(y + dir * 0.015, y + dir * 0.025), 0.02, WINDOW_HEAD + 0.06);
  };
  const faucetX = (x: number, y: number, h: number, dir: 1 | -1) => {
    // grifería gooseneck negro mate: base en x, caño hacia x + dir·0,2
    CY("srBlack", x, y, 0.016, 0.016, h, h + 0.33, 12);
    const neck = new THREE.TorusGeometry(0.1, 0.011, 8, 20, Math.PI);
    put("srBlack", neck.translate(x + dir * 0.1, Z + h + 0.33, y));
    CY("srBlack", x + dir * 0.2, y, 0.011, 0.011, h + 0.22, h + 0.33, 10);
  };

  // ======================= HALL DE ACCESO (18.382–19.384 × 32.079–35.499)
  {
    // consola flotante acanalada (fuera del barrido de la puerta de acceso, antes del vidrio de la hab 1)
    const x0 = 18.382, x1 = 18.54, y0 = 32.66, y1 = 33.06;
    B("srOak", x0, y0, x1 - 0.01, y1, 0.55, 0.84);
    for (let y = y0 + 0.02; y < y1 - 0.02; y += 0.045) CY("srOak", x1 - 0.008, y + 0.02, 0.014, 0.014, 0.56, 0.83, 10);
    B("srMarble", x0, y0 - 0.015, x1 + 0.02, y1 + 0.015, 0.84, 0.87);
    B("srLed", x0 + 0.02, y0 + 0.03, x1 - 0.03, y1 - 0.03, 0.535, 0.545);
    B("srBrass", 18.41, 32.7, 18.52, 32.86, 0.87, 0.882);
    CY("srCeramic", 18.47, 32.97, 0.04, 0.065, 0.87, 1.1, 24);
    for (let i = 0; i < 3; i++) CY("trunk", 18.47 + (i - 1) * 0.015, 32.97, 0.003, 0.003, 1.1, 1.42 + i * 0.05, 5);
    SP("srTravertine", 18.465, 32.78, 0.915, 0.035);
    // espejo redondo retroiluminado sobre la consola
    const mir = new THREE.CylinderGeometry(0.19, 0.19, 0.012, 48);
    mir.rotateZ(Math.PI / 2);
    put("mirror", mir.translate(18.396, Z + 1.5, 32.86));
    const halo = new THREE.TorusGeometry(0.2, 0.01, 8, 64);
    halo.rotateY(Math.PI / 2);
    put("srLed", halo.translate(18.389, Z + 1.5, 32.86));
    // galería de arte entre los vidrios y las puertas de las alcobas
    ART("srArt2", 18.382, 34.28, "x+", 0.26, 1.15, 1.75);
    ART("srArt1", 19.384, 34.28, "x-", 0.26, 1.15, 1.75);
    // tapete corredor
    B("srLinen", 18.52, 33.2, 19.25, 35.35, 0.028, 0.042);
    DOWN(18.88, 32.95, 0.8);
    DOWN(18.88, 34.6, 0.8);
  }
  // ======================= PASILLO (18.382–19.384 × 37.699–38.619)
  {
    ART("srArt0", 18.88, 38.619, "y-", 0.55, 1.15, 1.85);
    DOWN(18.88, 38.15, 0.8);
  }

  // ======================= ESTUDIO (17.766–19.384 × 35.499–37.699): nicho de trabajo al occidente
  {
    B("srWalnut", 17.766, 35.62, 18.29, 37.0, 0.735, 0.77);
    B("srOak", 17.776, 35.62, 17.81, 37.0, 0.0, 0.735);
    B("srOak", 17.776, 35.62, 18.28, 35.655, 0.0, 0.735);
    B("srOak", 17.776, 36.965, 18.28, 37.0, 0.0, 0.735);
    B("srWalnut", 17.81, 36.45, 18.25, 36.96, 0.55, 0.735); // cajonera
    B("srBrass", 18.25, 36.6, 18.262, 36.82, 0.63, 0.645);
    // monitor ultrawide + soporte
    PANEL("srBlackGlass", 17.84, 36.12, "x+", 0.82, 0.9, 1.26, 0.03);
    PANEL("srMonitor", 17.857, 36.12, "x+", 0.78, 0.92, 1.24, 0.006);
    B("srSteel", 17.8, 36.09, 17.83, 36.15, 0.77, 0.96);
    B("srSteel", 17.78, 36.02, 17.95, 36.22, 0.77, 0.78);
    // teclado, mouse, portátil
    B("srBlack", 18.0, 35.9, 18.13, 36.34, 0.77, 0.785);
    RB("srBlack", 18.02, 36.44, 18.1, 36.5, 0.77, 0.795, 0.015);
    B("srSteel", 17.9, 36.6, 18.18, 36.92, 0.77, 0.785);
    PANEL("srMonitor", 17.915, 36.76, "x+", 0.3, 0.785, 0.97, 0.008);
    // lámpara de escritorio de latón
    CY("srBrass", 17.86, 35.75, 0.055, 0.055, 0.77, 0.785);
    CY("srBrass", 17.86, 35.75, 0.008, 0.008, 0.785, 1.18, 8);
    CY("shade", 17.9, 35.75, 0.085, 0.05, 1.1, 1.22, 20);
    SP("srGlobe", 17.9, 35.75, 1.11, 0.028);
    // silla escultórica en bouclé (metida bajo el escritorio: 0,82 m libres hacia el pasillo)
    RB("srBoucle", 18.16, 36.05, 18.52, 36.45, 0.42, 0.52, 0.06);
    RB("srBoucle", 18.48, 36.04, 18.56, 36.46, 0.5, 0.92, 0.04);
    CY("srBlack", 18.34, 36.25, 0.022, 0.022, 0.08, 0.42, 10);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566;
      B("srBlack", Math.min(18.34, 18.34 + Math.cos(a) * 0.2), Math.min(36.25, 36.25 + Math.sin(a) * 0.2) - 0.01, Math.max(18.34, 18.34 + Math.cos(a) * 0.2) + 0.02, Math.max(36.25, 36.25 + Math.sin(a) * 0.2) + 0.01, 0.05, 0.08);
    }
    // repisas flotantes de nogal con libros y planta (muro occidental, sobre el monitor)
    for (const hh of [1.42, 1.78]) B("srWalnut", 17.766, 35.62, 17.98, 36.95, hh, hh + 0.035);
    BOOKS(35.66, 17.87, 1.455, 9, false, 0.16);
    BOOKS(36.3, 17.87, 1.815, 6, false, 0.16);
    PLANT("lirio", 17.88, 36.65, 0.055, 0.1, 0.2, { x0: 17.8, y0: 36.4, x1: 18.1, y1: 36.92 }, 1.455);
    ART("srArt0", 18.05, 35.499, "y+", 0.4, 1.2, 1.75);
    B("srLinen", 17.82, 35.75, 18.95, 37.45, 0.028, 0.042);
    DOWN(18.1, 36.3, 0.8);
    DOWN(18.9, 36.6, 0.9);
  }

  // ======================= HABITACIÓN 1 (16.246–18.262 × 32.079–35.379)
  {
    const r = bedRect("hab1");
    bed(16.246, r.y0, r.x1, r.y1, "x0", false, 0.05, "srArt2");
    nightstand(16.27, 32.5, 16.64, 32.86);
    curtainsX(18.262, -1, 33.079, 34.079);
    closet(16.246, 34.881, 17.454, 35.379, -1);
    B("srLinen", 16.75, 32.75, 18.0, 34.3, 0.028, 0.042);
    DOWN(17.4, 32.5, 0.8);
    DOWN(17.7, 34.55, 0.8);
  }
  // ======================= HABITACIÓN 2 (19.504–21.559 × 32.079–35.379)
  {
    const r = bedRect("hab2");
    bed(r.x0, 32.079, r.x1, r.y1, "y0", false, 0.05, "srArt0");
    nightstand(19.86, 32.1, 20.24, 32.44);
    curtainsX(19.504, 1, 33.079, 34.079);
    closet(20.351, 34.881, 21.559, 35.379, -1);
    B("srLinen", 20.0, 32.6, 21.45, 34.3, 0.028, 0.042);
    DOWN(19.95, 33.6, 0.8);
    DOWN(20.9, 34.45, 0.8);
  }
  // ======================= HABITACIÓN 3 · PRINCIPAL (L: 16.246–19.384 × 37.819–41.339)
  {
    const r = bedRect("hab3");
    bed(r.x0, r.y0, 19.384, r.y1, "x1", true, 0.0, "srArt1");
    nightstand(18.95, 40.32, 19.38, 40.7);
    // TV delgado + repisa flotante + planta (muro occidental, frente a la cama)
    B("srWalnut", 16.246, 39.0, 16.45, 40.05, 0.6, 0.64);
    B("srLed", 16.26, 39.02, 16.44, 40.03, 0.59, 0.6);
    PANEL("srBlackGlass", 16.27, 39.53, "x+", 0.95, 1.05, 1.6, 0.025);
    PANEL("srTV", 16.284, 39.53, "x+", 0.91, 1.07, 1.58, 0.004);
    PLANT("lirio", 16.35, 39.15, 0.05, 0.1, 0.2, { x0: 16.3, y0: 38.95, x1: 16.6, y1: 39.35 }, 0.64);
    BOOKS(39.7, 16.35, 0.64, 5, false, 0.16);
    // clóset de piso a techo en roble con tiradores de latón
    closet(16.246, 40.841, 18.246, 41.339, -1);
    // cortinas sobre el vidrio hacia la sala
    curtainsY(41.339, -1, 18.384, 19.384);
    B("srLinen", 17.1, 38.95, 18.9, 40.6, 0.028, 0.042);
    DOWN(16.7, 38.3, 0.9);
    DOWN(17.9, 38.3, 0.8);
    DOWN(17.0, 40.0, 0.9);
  }

  // ======================= BAÑO SOCIAL (19.504–21.559 × 35.499–36.799)
  {
    const yN = 35.499, yS = 36.799;
    B("srMarble", 19.504, yN, 20.15, yN + 0.012, 0.0, 2.3);
    B("srTravertine", 20.84, yN, 21.559, yN + 0.012, 0.0, 2.3);
    B("srTravertine", 21.547, yN, 21.559, yN + 0.72, 0.0, 2.3);
    // vanidad flotante de nogal + piedra + lavamanos de sobreponer
    B("srWalnut", 19.52, yN + 0.012, 20.06, yN + 0.45, 0.42, 0.8);
    B("srBrass", 19.64, yN + 0.45, 19.94, yN + 0.46, 0.7, 0.712);
    B("srLed", 19.54, yN + 0.03, 20.04, yN + 0.43, 0.41, 0.42);
    B("srTravertine", 19.514, yN + 0.012, 20.07, yN + 0.46, 0.8, 0.83);
    CY("srCeramic", 19.79, yN + 0.26, 0.15, 0.11, 0.83, 0.95, 36);
    CY("water2", 19.79, yN + 0.26, 0.12, 0.12, 0.935, 0.94, 30);
    CY("srBlack", 19.79, yN + 0.06, 0.013, 0.013, 0.83, 1.18, 12);
    B("srBlack", 19.78, yN + 0.06, 19.8, yN + 0.19, 1.16, 1.18);
    CY("srCeramic", 19.98, yN + 0.12, 0.028, 0.028, 0.83, 0.98, 14);
    CY("srBlack", 19.98, yN + 0.12, 0.008, 0.008, 0.98, 1.02, 8);
    B("srLed", 19.54, yN + 0.012, 20.04, yN + 0.02, 1.06, 1.94);
    B("mirror", 19.56, yN + 0.02, 20.02, yN + 0.035, 1.08, 1.92);
    // sanitario de una pieza con placa de doble descarga
    RB("srCeramic", 20.29, yN + 0.02, 20.63, yN + 0.2, 0.3, 0.8, 0.04);
    RB("srCeramic", 20.29, yN + 0.12, 20.63, yN + 0.72, 0.0, 0.4, 0.12);
    RB("srCeramic", 20.28, yN + 0.12, 20.64, yN + 0.74, 0.4, 0.43, 0.08);
    B("srBlack", 20.39, yN + 0.012, 20.53, yN + 0.02, 1.0, 1.1);
    B("srBrass", 20.41, yN + 0.02, 20.455, yN + 0.024, 1.02, 1.08);
    B("srBrass", 20.465, yN + 0.02, 20.51, yN + 0.024, 1.02, 1.08);
    // ducha: mampara templada con perfil negro, regadera tipo lluvia, teléfono, nicho LED, rejilla
    B("srGlass", 20.815, yN + 0.012, 20.827, yN + 0.72, 0.02, 2.0);
    B("srBlack", 20.81, yN + 0.012, 20.832, yN + 0.03, 0.02, 2.0);
    B("srBlack", 20.81, yN + 0.7, 20.832, yN + 0.72, 0.02, 2.0);
    B("srBlack", 20.81, yN + 0.012, 20.832, yN + 0.72, 1.98, 2.0);
    B("srBlack", 21.27, yN + 0.012, 21.29, yN + 0.35, 2.12, 2.14);
    B("srBlack", 21.13, yN + 0.22, 21.43, yN + 0.52, 2.1, 2.115);
    CY("srBlack", 21.46, yN + 0.03, 0.012, 0.012, 0.9, 1.5, 8);
    B("srBlack", 21.44, yN + 0.012, 21.48, yN + 0.05, 1.0, 1.04);
    B("srLed", 21.52, yN + 0.3, 21.547, yN + 0.62, 1.2, 1.5);
    B("srWalnut", 21.5, yN + 0.3, 21.547, yN + 0.62, 1.19, 1.2);
    for (const [y, c] of [[yN + 0.38, "srCream"], [yN + 0.47, "srBlack"], [yN + 0.55, "srSage"]] as Array<[number, string]>) CY(c, 21.515, y, 0.022, 0.022, 1.2, 1.37, 12);
    B("srBlack", 20.88, yN + 0.62, 21.5, yN + 0.66, 0.028, 0.032);
    B("srSteel", 20.89, yN + 0.625, 21.49, yN + 0.655, 0.032, 0.034);
    // toallero con toallas dobladas (muro sur) y tapete
    B("srBlack", 20.9, yS - 0.07, 21.45, yS - 0.05, 1.2, 1.22);
    RB("srCream", 20.94, yS - 0.09, 21.17, yS - 0.03, 0.8, 1.24, 0.02);
    RB("srSage", 21.2, yS - 0.09, 21.42, yS - 0.03, 0.85, 1.24, 0.02);
    RB("srLinen", 20.88, yN + 0.76, 21.42, yN + 1.12, 0.028, 0.043, 0.005);
    DOWN(20.3, 36.25, 0.7);
    DOWN(21.19, 35.85, 0.6);
  }
  // ======================= BAÑO PRINCIPAL (16.246–17.646 × 35.499–37.699), entrada por la hab 3
  {
    const yN = 35.499, yG = 36.3; // ducha al norte, mampara en y 36,30 con paso al occidente
    B("srTravertine", 16.246, yN, 17.646, yN + 0.012, 0.0, 2.3);
    B("srTravertine", 16.246, yN, 16.258, yG, 0.0, 2.3);
    B("srTravertine", 17.634, yN, 17.646, yG, 0.0, 2.3);
    B("srGlass", 16.95, yG - 0.006, 17.634, yG + 0.006, 0.02, 2.0);
    B("srBlack", 16.94, yG - 0.011, 16.96, yG + 0.011, 0.02, 2.0);
    B("srBlack", 16.94, yG - 0.011, 17.634, yG + 0.011, 1.98, 2.0);
    B("srBlack", 16.94, yG - 0.011, 17.634, yG + 0.011, 0.0, 0.03);
    // regadera tipo lluvia desde el techo, teléfono, nicho LED con frascos, rejilla lineal
    CY("srBlack", 16.95, 35.9, 0.012, 0.012, 2.12, CEIL, 8);
    B("srBlack", 16.8, 35.75, 17.1, 36.05, 2.1, 2.115);
    CY("srBlack", 16.275, 35.75, 0.012, 0.012, 0.9, 1.5, 8);
    B("srBlack", 16.258, 35.73, 16.29, 35.77, 1.0, 1.04);
    B("srLed", 17.2, yN + 0.012, 17.52, yN + 0.04, 1.2, 1.5);
    B("srWalnut", 17.2, yN + 0.012, 17.52, yN + 0.06, 1.19, 1.2);
    for (const [x, c] of [[17.27, "srCream"], [17.36, "srBlack"], [17.45, "srSage"]] as Array<[number, string]>) CY(c, x, yN + 0.035, 0.022, 0.022, 1.2, 1.37, 12);
    B("srBlack", 16.3, 36.18, 17.6, 36.22, 0.028, 0.032);
    B("srSteel", 16.31, 36.185, 17.59, 36.215, 0.032, 0.034);
    // sanitario de una pieza contra el muro oriental (mira al occidente: 0,74 m libres)
    B("srMarble", 17.634, 36.3, 17.646, 37.69, 0.0, 2.3);
    RB("srCeramic", 17.45, 36.43, 17.63, 36.77, 0.3, 0.8, 0.04);
    RB("srCeramic", 17.03, 36.43, 17.55, 36.77, 0.0, 0.4, 0.12);
    RB("srCeramic", 17.01, 36.42, 17.55, 36.78, 0.4, 0.43, 0.08);
    B("srBlack", 17.626, 36.53, 17.634, 36.67, 1.0, 1.1);
    B("srBrass", 17.622, 36.54, 17.626, 36.595, 1.02, 1.08);
    B("srBrass", 17.622, 36.605, 17.626, 36.66, 1.02, 1.08);
    // vanidad flotante de nogal + piedra + lavamanos de sobreponer + espejo retroiluminado
    B("srWalnut", 17.19, 36.9, 17.634, 37.6, 0.42, 0.8);
    B("srBrass", 17.18, 37.1, 17.19, 37.4, 0.7, 0.712);
    B("srLed", 17.21, 36.92, 17.62, 37.58, 0.41, 0.42);
    B("srTravertine", 17.18, 36.89, 17.634, 37.61, 0.8, 0.83);
    CY("srCeramic", 17.38, 37.25, 0.15, 0.11, 0.83, 0.95, 36);
    CY("water2", 17.38, 37.25, 0.12, 0.12, 0.935, 0.94, 30);
    CY("srBlack", 17.59, 37.25, 0.013, 0.013, 0.83, 1.18, 12);
    B("srBlack", 17.46, 37.24, 17.59, 37.26, 1.16, 1.18);
    CY("srCeramic", 17.54, 37.5, 0.028, 0.028, 0.83, 0.98, 14);
    B("srLed", 17.626, 36.97, 17.634, 37.53, 1.06, 1.9);
    B("mirror", 17.611, 36.99, 17.626, 37.51, 1.08, 1.88);
    // toallero (muro occidental, fuera del barrido de la puerta) y tapete frente a la ducha
    B("srBlack", 16.246, 36.42, 16.266, 36.84, 1.2, 1.22);
    RB("srCream", 16.226, 36.46, 16.286, 36.62, 0.8, 1.24, 0.02);
    RB("srSage", 16.226, 36.65, 16.286, 36.8, 0.85, 1.24, 0.02);
    RB("srLinen", 16.32, 36.36, 16.88, 36.74, 0.028, 0.043, 0.005);
    DOWN(16.6, 37.05, 0.7);
    DOWN(16.95, 36.6, 0.5);
  }

  // ======================= COCINA (19.504–21.559 × 36.919–41.459) abierta a la sala
  {
    // --- barra de desayuno contra el muro norte: frente acanalado de roble, Calacatta, 3 butacos
    B("srWalnut", 19.558, 36.93, 21.55, 37.36, 0.1, 0.9);
    B("srBlack", 19.56, 37.0, 21.55, 37.34, 0.0, 0.1);
    for (let x = 19.575; x < 21.53; x += 0.05) B("srOak", x, 37.36, x + 0.03, 37.38, 0.12, 0.88);
    B("srLed", 19.575, 37.38, 21.53, 37.39, 0.1, 0.11);
    B("srMarble", 19.504, 36.919, 21.559, 37.62, 0.9, 0.94);
    B("srMarble", 19.504, 36.919, 21.559, 36.934, 0.94, 1.5);
    CY("srTravertine", 19.78, 37.15, 0.12, 0.07, 0.94, 1.0, 24);
    for (let i = 0; i < 5; i++) SP(i % 2 ? "srTerracotta" : "srSage", 19.74 + (i % 3) * 0.04, 37.12 + (i % 2) * 0.05, 1.03, 0.035, 1, 1);
    for (const x of [20.1, 20.58, 21.04]) {
      RB("srBoucle", x - 0.19, 37.64, x + 0.19, 37.94, 0.64, 0.72, 0.05);
      RB("srBoucle", x - 0.18, 37.89, x + 0.18, 37.94, 0.72, 0.92, 0.02);
      for (const dx of [-0.15, 0.15]) B("srBrass", x + dx - 0.01, 37.66, x + dx + 0.01, 37.68, 0, 0.64);
      for (const dx of [-0.15, 0.15]) B("srBrass", x + dx - 0.01, 37.88, x + dx + 0.01, 37.9, 0, 0.64);
      B("srBrass", x - 0.16, 37.66, x + 0.16, 37.68, 0.25, 0.262);
      for (const dx of [-0.15, 0.15]) B("srBrass", x + dx - 0.008, 37.66, x + dx + 0.008, 37.9, 0.25, 0.262);
    }
    // colgantes: globos de vidrio cálido + lineal de latón sobre la barra
    for (const x of [19.95, 21.15]) {
      CY("srBrass", x, 37.27, 0.003, 0.003, 1.72, CEIL, 6);
      SP("srGlobe", x, 37.27, 1.62, 0.12, 1, 3);
      CY("srBrass", x, 37.27, 0.03, 0.03, 1.72, 1.75, 16);
    }
    B("srBrass", 20.2, 37.25, 20.9, 37.29, 1.68, 1.72);
    B("srGlobe", 20.22, 37.255, 20.88, 37.285, 1.665, 1.68);
    for (const x of [20.25, 20.85]) CY("srBrass", x, 37.27, 0.002, 0.002, 1.72, CEIL, 4);

    // --- tramo occidental (DWG 19.504–20.002 × 38.619–41.459): lavaplatos + inducción
    const xw = 20.002;
    B("srBlack", 19.52, 38.63, xw - 0.04, 41.45, 0, 0.1);
    for (let i = 0; i < 6; i++) {
      const u0 = 38.619 + i * 0.473, u1 = u0 + 0.47;
      B("srWalnut", 19.504, u0 + 0.004, xw, u1 - 0.004, 0.1, 0.86);
      for (const hh of [0.48, 0.66]) B("srBlack", xw, u0 + 0.004, xw + 0.005, u1 - 0.004, hh, hh + 0.006);
      if (!(u0 < 41.13 && u1 > 40.555)) B("srBrass", xw + 0.005, (u0 + u1) / 2 - 0.12, xw + 0.02, (u0 + u1) / 2 + 0.12, 0.8, 0.812);
    }
    PANEL("srBlackGlass", xw + 0.007, 40.84, "x+", 0.56, 0.18, 0.74, 0.01);
    B("srSteel", xw + 0.01, 40.58, xw + 0.03, 41.1, 0.69, 0.705);
    B("srMarble", 19.504, 38.619, xw + 0.03, 41.459, 0.86, 0.9);
    B("srMarble", 19.504, 38.619, 19.519, 41.459, 0.9, 1.5);
    for (let i = 0; i < 6; i++) {
      const u0 = 38.619 + i * 0.473, u1 = u0 + 0.47;
      if (u1 > 40.5 && u0 < 41.18) continue;
      B("srOak", 19.519, u0 + 0.004, 19.86, u1 - 0.004, 1.5, 2.3);
      B("srBlack", 19.86, (u0 + u1) / 2 - 0.004, 19.875, (u0 + u1) / 2 + 0.004, 1.56, 1.76);
      B("srLed", 19.62, u0 + 0.02, 19.8, u1 - 0.02, 1.49, 1.5);
    }
    // campana slim de acero + chimenea, cubierta de inducción de vidrio negro
    B("srSteel", 19.519, 40.53, 19.98, 41.15, 1.55, 1.62);
    B("srLed", 19.65, 40.58, 19.9, 41.1, 1.545, 1.55);
    B("srSteel", 19.519, 40.72, 19.76, 40.96, 1.62, CEIL);
    B("srBlackGlass", 19.573, 40.555, 19.974, 41.13, 0.9, 0.906);
    for (const [dx, dy, r] of [[-0.09, -0.14, 0.08], [-0.09, 0.14, 0.07], [0.1, -0.14, 0.07], [0.1, 0.14, 0.09]]) {
      const t = new THREE.TorusGeometry(r, 0.003, 4, 32);
      t.rotateX(Math.PI / 2);
      put("srSteel", t.translate(19.77 + dx, Z + 0.908, 40.84 + dy));
    }
    // lavaplatos bajo cubierta + gooseneck negro mate
    B("stainless", 19.58, 39.33, 19.93, 39.78, 0.72, 0.89);
    B("water2", 19.6, 39.35, 19.91, 39.76, 0.74, 0.745);
    faucetX(19.545, 39.555, 0.9, 1);
    // tabla de cortar, cafetera espresso, canecas de cerámica
    RB("srOak", 19.6, 39.9, 19.88, 40.25, 0.9, 0.92, 0.01);
    RB("srSteel", 19.54, 40.28, 19.8, 40.47, 0.9, 1.22, 0.03);
    B("srBlack", 19.79, 40.3, 19.82, 40.45, 1.05, 1.15);
    CY("srBlack", 19.85, 40.375, 0.025, 0.025, 0.96, 1.0, 12);
    for (const [y, hh] of [[38.72, 0.2], [38.82, 0.16], [38.91, 0.13]]) CY("srCeramic", 19.56, y, 0.045, 0.045, 0.9, 0.9 + hh, 20);

    // --- tramo oriental: nevera French-door (DWG 20.877–21.531 × 38.632–39.282) + mesón 21.053–21.552
    RB("srSteel", 20.88, 38.64, 21.53, 39.28, 0.0, 1.85, 0.02);
    B("srBlack", 20.865, 38.955, 20.88, 38.965, 0.95, 1.84);
    B("srBlack", 20.865, 38.64, 20.88, 39.28, 0.9, 0.91);
    for (const y of [38.91, 39.0]) B("srBrass", 20.835, y, 20.865, y + 0.015, 1.05, 1.6);
    B("srBrass", 20.835, 38.72, 20.865, 39.2, 0.78, 0.795);
    B("srOak", 20.877, 38.62, 21.559, 39.3, 1.9, CEIL);
    PANEL("srBlackGlass", 20.872, 38.96, "x-", 0.5, 1.95, 2.25, 0.01);
    const xe = 21.053;
    B("srBlack", xe + 0.04, 39.33, 21.55, 41.44, 0, 0.1);
    for (let i = 0; i < 4; i++) {
      const u0 = 39.318 + i * 0.5315, u1 = u0 + 0.53;
      B("srWalnut", xe, u0 + 0.004, 21.552, u1 - 0.004, 0.1, 0.86);
      for (const hh of [0.48, 0.66]) B("srBlack", xe - 0.005, u0 + 0.004, xe, u1 - 0.004, hh, hh + 0.006);
      B("srBrass", xe - 0.02, (u0 + u1) / 2 - 0.12, xe - 0.005, (u0 + u1) / 2 + 0.12, 0.8, 0.812);
      B("srOak", 21.2, u0 + 0.004, 21.544, u1 - 0.004, 1.5, 2.3);
      B("srBlack", 21.185, (u0 + u1) / 2 - 0.004, 21.2, (u0 + u1) / 2 + 0.004, 1.56, 1.76);
      B("srLed", 21.26, u0 + 0.02, 21.44, u1 - 0.02, 1.49, 1.5);
    }
    B("srMarble", xe - 0.03, 39.318, 21.559, 41.444, 0.86, 0.9);
    B("srMarble", 21.544, 39.318, 21.559, 41.444, 0.9, 1.5);
    CY("srTravertine", 21.3, 40.9, 0.12, 0.08, 0.9, 0.97, 24);
    for (let i = 0; i < 4; i++) SP(i % 2 ? "srTerracotta" : "srSage", 21.27 + (i % 2) * 0.05, 40.87 + (i % 3) * 0.03, 1.0, 0.035, 1, 1);
    PLANT("lirio", 21.38, 39.55, 0.06, 0.11, 0.24, { x0: 21.2, y0: 39.35, x1: 21.5, y1: 39.8 }, 0.9);
    DOWN(20.5, 38.1, 0.9);
    DOWN(20.5, 40.3, 0.9);
  }

  // ======================= SALA · COMEDOR (17.571–21.559 × 41.459–44.239)
  {
    // sofá DWG 17.601–18.226 × 42.313–44.113 (mira a +x): bouclé, cojines en capas, manta
    const sx0 = 17.601, sx1 = 18.226, sy0 = 42.313, sy1 = 44.113;
    B("srBlack", sx0 + 0.05, sy0 + 0.05, sx1 - 0.05, sy1 - 0.05, 0.0, 0.06);
    RB("srBoucle", sx0, sy0, sx1, sy1, 0.06, 0.4, 0.06);
    RB("srBoucle", sx0, sy0, sx1, sy0 + 0.16, 0.3, 0.62, 0.07);
    RB("srBoucle", sx0, sy1 - 0.16, sx1, sy1, 0.3, 0.62, 0.07);
    RB("srBoucle", sx0, sy0 + 0.1, sx0 + 0.2, sy1 - 0.1, 0.36, 0.84, 0.08);
    for (let i = 0; i < 3; i++) {
      const a = sy0 + 0.16 + (i * (sy1 - sy0 - 0.32)) / 3, b = a + (sy1 - sy0 - 0.32) / 3;
      RB("srBoucle", sx0 + 0.16, a + 0.008, sx1 - 0.01, b - 0.008, 0.38, 0.5, 0.06);
      RB("srBoucle", sx0 + 0.15, a + 0.02, sx0 + 0.3, b - 0.02, 0.48, 0.8, 0.07);
    }
    RB("srTerracotta", 17.81, 42.52, 17.93, 42.92, 0.5, 0.86, 0.06);
    RB("srSage", 17.82, 43.54, 17.94, 43.9, 0.5, 0.82, 0.06);
    RB("srLinen", 17.79, 43.19, 17.91, 43.49, 0.5, 0.78, 0.06);
    RB("srLinen", 17.84, 43.64, 18.23, 43.99, 0.5, 0.53, 0.01);
    B("srLinen", 18.21, 43.64, 18.24, 43.99, 0.2, 0.53);
    // tapete tejido + mesa de centro redonda Calacatta/nogal con libros de arte y bandeja de espresso
    B("srLinen", 18.29, 42.3, 20.6, 44.05, 0.028, 0.042);
    CY("srWalnut", 18.95, 43.2, 0.3, 0.3, 0.0, 0.3, 48);
    CY("srMarble", 18.95, 43.2, 0.34, 0.34, 0.3, 0.34, 48);
    B("srInk", 18.77, 43.0, 19.05, 43.22, 0.34, 0.37);
    B("srCream", 18.79, 43.02, 19.03, 43.2, 0.37, 0.39);
    B("srBrass", 19.0, 43.25, 19.2, 43.45, 0.34, 0.35);
    for (const [x, y] of [[19.05, 43.3], [19.14, 43.38]]) CY("srCeramic", x, y, 0.03, 0.035, 0.35, 0.42, 16);
    SP("srTravertine", 18.9, 43.42, 0.42, 0.06, 1.3);
    // muro de TV (x 21.559): listones de roble de piso a techo, LED indirecto, credenza flotante
    for (let y = 41.5; y < 44.2; y += 0.06) B("srOak", 21.515, y, 21.559, y + 0.04, 0.0, CEIL);
    B("srWalnut", 21.51, 41.5, 21.525, 44.2, 0.0, CEIL);
    B("srLed", 21.495, 41.5, 21.505, 44.2, CEIL - 0.04, CEIL - 0.03);
    B("srWalnut", 21.2, 42.2, 21.51, 43.7, 0.2, 0.6);
    for (let i = 0; i < 3; i++) B("srOak", 21.195, 42.22 + i * 0.5, 21.2, 42.68 + i * 0.5, 0.22, 0.58);
    B("srLed", 21.25, 42.25, 21.47, 43.65, 0.19, 0.2);
    B("srHalo", 21.5, 42.15, 21.505, 43.75, 0.9, 1.85);
    PANEL("srBlackGlass", 21.485, 42.95, "x-", 1.3, 1.0, 1.74, 0.03);
    PANEL("srTV", 21.469, 42.95, "x-", 1.26, 1.02, 1.72, 0.004);
    B("srBlack", 21.41, 42.55, 21.49, 43.35, 0.62, 0.69);
    CY("srCeramic", 21.33, 43.55, 0.05, 0.07, 0.6, 0.85, 20);
    BOOKS(42.28, 21.33, 0.6, 5, false, 0.2);
    // arte sobre el sofá
    ART("srArt0", 17.571, 43.2, "x+", 0.9, 1.15, 1.85);
    if (!o.skipBalcony) {
    // ficus lyrata en matera estriada de travertino (esquina muro de TV – corrediza)
    PLANT("ficus", 21.27, 44.0, 0.13, 0.4, 1.5, { x0: 20.7, y0: 43.72, x1: 21.45, y1: 44.12 });
    // cortinas de lino + visillo enmarcando la corrediza
    for (const [a, b] of [[17.6, 17.95], [20.55, 20.95]]) {
      B("srLinen", a, 44.12, b, 44.18, 0.02, WINDOW_HEAD + 0.05);
      B("srSheer", a - 0.03, 44.19, b + 0.03, 44.21, 0.02, WINDOW_HEAD + 0.05);
    }
    B("srBlack", 17.6, 44.15, 20.98, 44.17, WINDOW_HEAD + 0.06, WINDOW_HEAD + 0.08);
    }
    DOWN(18.95, 42.3, 1.0);
    DOWN(19.9, 43.5, 1.0);
    DOWN(20.8, 42.4, 0.9);
  }

  // ======================= ZONA DE ROPAS (16.246–17.451 × 41.459–43.254)
  {
    // torre lavadora-secadora de carga frontal (DWG 16.246–16.869 × 42.097–42.764), mira a +x
    for (const [h0, h1] of [[0.02, 0.86], [0.88, 1.72]]) {
      RB("srCeramic", 16.26, 42.14, 16.86, 42.74, h0, h1, 0.02);
      const door = new THREE.CylinderGeometry(0.2, 0.2, 0.02, 40);
      door.rotateZ(Math.PI / 2);
      put("srBlackGlass", door.translate(16.868, Z + (h0 + h1) / 2 - 0.04, 42.44));
      const rim = new THREE.TorusGeometry(0.205, 0.015, 8, 40);
      rim.rotateY(Math.PI / 2);
      put("srSteel", rim.translate(16.875, Z + (h0 + h1) / 2 - 0.04, 42.44));
      B("srBlack", 16.86, 42.17, 16.875, 42.71, h1 - 0.12, h1 - 0.03);
      B("srLed", 16.875, 42.6, 16.878, 42.68, h1 - 0.09, h1 - 0.07);
    }
    // lavadero con grifería (DWG 16.257–16.628 × 41.507–42.065)
    B("srWalnut", 16.246, 41.5, 16.62, 42.07, 0.0, 0.86);
    B("srMarble", 16.246, 41.49, 16.64, 42.08, 0.86, 0.9);
    B("srCeramic", 16.3, 41.56, 16.58, 42.0, 0.89, 0.905);
    faucetX(16.265, 41.78, 0.9, 1);
    for (const [y, c] of [[41.55, "srSage"], [41.63, "srCream"]] as Array<[number, string]>) CY(c, 16.58, y, 0.03, 0.03, 0.9, 1.1, 14);
    // gabinete superior de roble + persiana de ventilación
    B("srOak", 16.246, 41.5, 16.6, 42.76, 1.95, CEIL);
    B("srBlack", 16.6, 41.5, 16.61, 42.76, 1.95, 1.96);
    for (let i = 0; i < 5; i++) B("srBlack", 16.246, 42.9 + i * 0.06, 16.262, 42.94 + i * 0.06, 2.15, 2.4);
    // canasto de ropa
    CY("srOak", 17.15, 43.02, 0.14, 0.16, 0.0, 0.42, 20);
    CY("srLinen", 17.15, 43.02, 0.13, 0.13, 0.42, 0.46, 20);
    DOWN(16.9, 42.6, 0.8);
  }

  if (!o.skipBalcony) {
  // ======================= BALCÓN (17.491–20.884 × 44.389–45.139)
  {
    for (let x = 17.495; x < 20.88; x += 0.14) B("srDeck", x, 44.395, Math.min(20.88, x + 0.13), 45.135, 0.03, 0.055);
    // baranda de vidrio templado + pasamanos negro mate en los tres bordes
    B("srGlass", 17.495, 45.1, 20.88, 45.115, 0.1, 1.05);
    B("srBlack", 17.46, 45.09, 20.92, 45.14, 1.05, 1.09);
    for (const x of [17.495, 20.865]) {
      B("srGlass", x, 44.39, x + 0.015, 45.1, 0.1, 1.05);
      B("srBlack", x - 0.01, 44.39, x + 0.025, 45.14, 1.05, 1.09);
    }
    // mesa bistró + 2 sillas (detrás de la hoja fija)
    CY("srBlack", 18.58, 44.78, 0.18, 0.18, 0.0, 0.02, 24);
    CY("srBlack", 18.58, 44.78, 0.02, 0.02, 0.02, 0.7, 10);
    CY("srTravertine", 18.58, 44.78, 0.22, 0.22, 0.7, 0.73, 32);
    CY("srCeramic", 18.55, 44.75, 0.03, 0.03, 0.73, 0.82, 12);
    for (const x of [18.23, 18.93]) {
      RB("srBoucle", x - 0.16, 44.6, x + 0.16, 44.95, 0.42, 0.5, 0.04);
      RB("srBlack", x - 0.16, 44.92, x + 0.16, 44.96, 0.5, 0.85, 0.015);
      for (const [dx, dy] of [[-0.13, 0], [0.13, 0], [-0.13, 0.31], [0.13, 0.31]]) B("srBlack", x + dx - 0.01, 44.62 + dy - 0.01, x + dx + 0.01, 44.62 + dy + 0.01, 0, 0.42);
    }
    PLANT("strelitzia", 17.72, 44.8, 0.16, 0.5, 1.45, { x0: 17.52, y0: 44.47, x1: 18.02, y1: 45.08 });
    PLANT("lirio", 20.71, 44.95, 0.12, 0.3, 0.5, { x0: 20.55, y0: 44.72, x1: 20.86, y1: 45.1 });
    // aplique exterior cálido
    B("srBlack", 20.68, 44.389, 20.78, 44.43, 1.85, 2.15);
    B("srGlobe", 20.695, 44.43, 20.765, 44.44, 1.88, 2.12);
  }

  // ======================= PUERTA CORREDIZA DEL BALCÓN (aluminio bronce + vidrio templado)
  {
    const S = BALCONY_202;
    const yw0 = 44.245, yw1 = 44.389, H = WINDOW_HEAD;
    B("srBronze", S.x0 - 0.03, yw0, S.x0 + 0.005, yw1, 0, H);
    B("srBronze", S.x1 - 0.005, yw0, S.x1 + 0.03, yw1, 0, H);
    B("srBronze", S.x0 - 0.03, yw0, S.x1 + 0.03, yw1, H - 0.06, H);
    B("srBronze", S.x0, yw0, S.x1, yw1, 0, 0.012);
    for (const y of [S.yIn, S.yOut]) B("srSteel", S.x0, y - 0.004, S.x1, y + 0.004, 0.012, 0.026);
    const panel = (pm: Put, a: number, b: number, y: number, pull: number) => {
      const P = (m: string, x0: number, x1: number, h0: number, h1: number, t = 0.025) => pm(m, box(x0, Z + h0, y - t, x1, Z + h1, y + t));
      P("srBronze", a, a + 0.06, 0.03, H - 0.07);
      P("srBronze", b - 0.06, b, 0.03, H - 0.07);
      P("srBronze", a, b, 0.03, 0.12);
      P("srBronze", a, b, H - 0.13, H - 0.07);
      P("srGlass", a + 0.06, b - 0.06, 0.12, H - 0.13, 0.005);
      if (pull) {
        const hx = pull > 0 ? a + 0.03 : b - 0.03;
        for (const s of [-1, 1]) pm("srBlack", box(hx - 0.012, Z + 0.85, y + s * 0.045 - 0.012, hx + 0.012, Z + 1.45, y + s * 0.045 + 0.012));
      }
    };
    // hoja fija (riel exterior, occidente)
    panel(put, S.x0, S.split + 0.04, S.yOut, 0);
    // hoja corrediza (riel interior, oriente): malla propia animada en −x (scene/index.ts)
    const leaf: Put = (m, g) => put0(`P2i@${BALCONY_202_LEAF}:${m}`, g);
    panel(leaf, S.split - 0.03, S.x1, S.yIn, -1);
  }
  }
}
