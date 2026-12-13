/**
 * What E does on a lift (t75): pure functions, no three.js or DOM, shared by the HUD prompt, the E
 * key and scripts/verify.ts. The target is chosen by main.ts from the crosshair raycast (nearest hit
 * wins, doors and lifts together); here only the action and its words.
 */
import { FLOORS, type FloorId, type LiftSim } from "../vertical.ts";

/** Car keys: 1 = Nivel 1, 2–7 = pisos 2–7 (the panel labels), 8 / 9 / 0 = S1 / S2 / S3. */
export const LIFT_KEYS: Record<string, FloorId> = { "1": "N1", "2": "P2", "3": "P3", "4": "P4", "5": "P5", "6": "P6", "7": "P7", "8": "S1", "9": "S2", "0": "S3" };
export const LIFT_KEY_HELP = "Teclas 1–7 = pisos · 8 · 9 · 0 = S1 · S2 · S3";

export type LiftVerb = "call" | "open" | "close" | "wait";

/** E in front of the landing doors of `floor`: call the car, open its doors, or close them. */
export function landingVerb(sim: LiftSim, floor: FloorId): LiftVerb {
  if (sim.at() !== floor) return sim.lit(floor) ? "wait" : "call";
  return sim.state === "open" || sim.state === "opening" ? "close" : "open";
}
export function applyLanding(sim: LiftSim, floor: FloorId): LiftVerb {
  const v = landingVerb(sim, floor);
  if (v === "call") sim.press(floor);
  else if (v === "open") sim.open();
  else if (v === "close") sim.close();
  return v;
}
export const landingText = (sim: LiftSim, floor: FloorId): string => {
  const n = `ascensor ${sim.car.id}`;
  const v = landingVerb(sim, floor);
  return v === "call" ? `llamar ${n}` : v === "open" ? `abrir ${n}` : v === "close" ? `cerrar ${n}` : `${n} en camino`;
};

/** E inside the car, not aimed at a button: doors. */
export function cabVerb(sim: LiftSim): "open" | "close" | "wait" {
  if (sim.state === "moving" || sim.at() === null) return "wait";
  return sim.state === "open" || sim.state === "opening" ? "close" : "open";
}
export function applyCab(sim: LiftSim) {
  const v = cabVerb(sim);
  if (v === "open") sim.open();
  else if (v === "close") sim.close();
  return v;
}
export function cabText(sim: LiftSim): string {
  const v = cabVerb(sim);
  if (v === "wait") {
    const t = sim.target ? FLOORS.find((f) => f.id === sim.target)?.name : null;
    return t ? `ascensor ${sim.car.id} en marcha → ${t}` : `ascensor ${sim.car.id}`;
  }
  return v === "close" ? "cerrar puertas del ascensor" : "abrir puertas del ascensor";
}

/** Text of an aimed car-panel button (userData of the ray targets in liftScene.ts). */
export function panelButtonText(d: { floor?: FloorId; action?: string; disabled?: boolean }): string | null {
  if (d.disabled) return null;
  if (d.action === "open") return "abrir puertas";
  if (d.action === "close") return "cerrar puertas";
  const f = d.floor ? FLOORS.find((q) => q.id === d.floor) : null;
  return f ? `ir a ${f.name}` : null;
}
