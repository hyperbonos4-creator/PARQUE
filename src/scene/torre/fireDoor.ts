/**
 * Emergency-stair fire door on each tower floor: closed leaf (same DoorState / E
 * system as N1), steel frame sized to the leaf, and a solid wall from the 2.10 m
 * head up to the slab soffit so nothing of the stair is seen from the corridor.
 *
 * The DWG door gap is a skewed parallelogram (≈ 20.984–21.153 × 22.902–23.884)
 * larger than the leaf; we do not use that polygon as the opening. The enclosure
 * is a rectangular opening fitted to the leaf, with jambs, a head, and wall
 * continuing to the soffit on every side.
 */
import { ceilingZ, DOOR_HEAD, floorZ } from "../../torre.ts";
import type { TowerId } from "../../vertical.ts";
import { FIRE_OPEN_Y0, FIRE_OPEN_Y1, FIRE_WALL_X0, FIRE_WALL_X1, TOWER_FIRE_BY_FLOOR } from "../../towerDoors.ts";
import { fireLeaf } from "../core/doorLeaves.ts";
import { type Put, box } from "../core/geometry.ts";

/** DWG gap overshoot (south / north of the rectangular opening). */
const GAP_Y0 = 22.902;
const GAP_Y1 = 23.884;

export function buildTowerFireDoor(put0: Put, id: TowerId) {
  const z = floorZ(id);
  const ceil = ceilingZ(id);
  const def = TOWER_FIRE_BY_FLOOR[id];
  const leaf = def.leaves[0];
  const x0 = FIRE_WALL_X0;
  const x1 = FIRE_WALL_X1;
  const y0 = FIRE_OPEN_Y0;
  const y1 = FIRE_OPEN_Y1;
  const put: Put = (n, g) => put0(`${id}@${n}`, g);

  // Solid stucco: close the DWG overshoot south and north of the opening, floor to soffit,
  // and a continuous wall from the 2.10 m head up to the slab soffit (dintel + muro).
  put("stucco", box(x0, z, GAP_Y0, x1, ceil, y0));
  put("stucco", box(x0, z, y1, x1, ceil, GAP_Y1));
  put("stucco", box(x0, z + DOOR_HEAD, y0, x1, ceil, y1));

  // Steel frame with stops that overlap the leaf (~2.5 cm) so no slit of the stair shows.
  const stop = 0.025;
  const frame = 0.055;
  const head = DOOR_HEAD + 0.06;
  // corridor-face jambs + head (and a matching well-side frame)
  put("steelFire", box(x0 - 0.02, z, y0 - frame, x0 + stop, z + head, y0 + stop));
  put("steelFire", box(x0 - 0.02, z, y1 - stop, x0 + stop, z + head, y1 + frame));
  put("steelFire", box(x0 - 0.02, z + DOOR_HEAD, y0, x0 + stop, z + head, y1));
  put("steelFire", box(x1 - stop, z, y0 - frame, x1 + 0.02, z + head, y0 + stop));
  put("steelFire", box(x1 - stop, z, y1 - stop, x1 + 0.02, z + head, y1 + frame));
  put("steelFire", box(x1 - stop, z + DOOR_HEAD, y0, x1 + 0.02, z + head, y1));
  // threshold
  put("steelFire", box(x0, z, y0, x1, z + 0.02, y1));

  // leaf in the door system (unique part name so it is not merged and can swing)
  const lput: Put = (n, g) => put0(`${id}@${leaf.id}:${n}`, g);
  fireLeaf(lput, leaf);
}
