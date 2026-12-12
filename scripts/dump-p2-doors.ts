
import { writeFileSync } from "node:fs";
import { aptBuiltOf } from "../src/apartmentDoors.ts";
const out = aptBuiltOf("P2").filter(b => /Apto 2(0[3-9]|10)/.test(b.def.label)).map(b => ({ id: b.def.id, label: b.def.label, entry: b.entry, c: b.def.center, n: [b.nx, b.ny], len: b.def.leaves[0].len }));
writeFileSync("/tmp/p2doors.json", JSON.stringify(out));
console.log(out.length, out.filter(o => o.entry).map(o => o.label + " " + o.len.toFixed(2)).join(" | "));
