/**
 * Parking fit-out checks: footprints, floor contact, and a 0.28 m walk from each ramp
 * to the lift lobby and both stairs. Run before the single project compile.
 */
import { auditFleet } from "../src/parkingFleet.ts";
import { measureFleet } from "../src/scene/sotanos/vehicles.ts";

const layout = auditFleet();
const mesh = measureFleet();
const errors = [...layout.errors, ...mesh.errors];
const report = {
  stalls: layout.stalls,
  cars: layout.cars,
  freeStalls: layout.freeStalls,
  carOccupancyPct: Number((layout.occupancy * 100).toFixed(1)),
  motoCells: layout.motoCells,
  motos: layout.motos,
  freeMotos: layout.freeMotos,
  wallboxes: layout.wallboxes,
  extinguishers: layout.extinguishers,
  ledMeters: Number(layout.ledMeters.toFixed(1)),
  mesh: mesh.summary,
  errors,
};
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exit(1);
