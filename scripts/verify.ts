import { auditPlan, PLAN_SUMMARY, rooms, cores, gates, streetZ, walls, rearGap, passage } from "../src/data/plan.ts";

const issues = auditPlan();
console.log("shell m", PLAN_SUMMARY.X1.toFixed(2), "×", PLAN_SUMMARY.Y1.toFixed(2));
console.log("grade", (PLAN_SUMMARY.grade * 100).toFixed(1) + "%");
console.log("passage", passage.x0.toFixed(2), passage.x1.toFixed(2));
console.log("rear gap", rearGap.x0.toFixed(2), rearGap.x1.toFixed(2));
console.log(
  "gates",
  ["S1", "S2", "S3"]
    .map((k) => {
      const g = gates[k as "S1"];
      return `${k}@x${g.x.toFixed(2)} sill ${g.sill} street ${streetZ(g.x).toFixed(2)}`;
    })
    .join(" | "),
);
console.log("rooms", rooms.length, "cores", cores.map((c) => c.id).join(","), "walls", walls.length);
for (const r of rooms) {
  const w = r.x1 - r.x0;
  const h = r.y1 - r.y0;
  console.log(
    r.id.padStart(3),
    `w ${w.toFixed(2)}  d ${h.toFixed(2)}  A ${(w * h).toFixed(2)}  xy ${r.x0.toFixed(2)},${r.y0.toFixed(2)}`,
  );
}
for (const c of cores) {
  console.log(c.id, c.x0.toFixed(2), c.y0.toFixed(2), c.x1.toFixed(2), c.y1.toFixed(2));
}
if (issues.length) {
  for (const i of issues) console.log(i.level.toUpperCase(), i.message);
  if (issues.some((i) => i.level === "error")) process.exit(1);
}
console.log("audit ok");
