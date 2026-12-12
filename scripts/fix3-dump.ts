import { furnitureOf, apartmentAt, roomAt } from "../src/torre.ts";
const f = furnitureOf("P2");
const out: string[] = [];
for (const it of f) {
  if (!["wc","basin","washer","shower","closet","bed","sink"].includes(it.kind as string)) continue;
  const x = (it.x0+it.x1)/2, y=(it.y0+it.y1)/2;
  out.push([apartmentAt("P2", x, y)?.id ?? "-", it.kind, roomAt("P2", x, y) ?? "-", [it.x0,it.y0,it.x1,it.y1].map(v=>v.toFixed(3)).join(",")].join(" | "));
}
out.sort();
process.stdout.write("@@\n" + out.join("\n") + "\n");
