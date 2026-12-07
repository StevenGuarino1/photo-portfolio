// Run city-layout.js on the real Sky City roads and print the checker's verdict.
import { readFileSync, writeFileSync } from "fs";
import { layoutCity } from "../city-layout.js";
const d = JSON.parse(readFileSync("roads.json", "utf8"));
const ID = { D: "down", G: "gate", O: "old", C: "canal", T: "terr", W: "works", H: "harb", P: "park" };
const at = (u, v) => { const r = d.grid[Math.floor((v + 1400) / 10)], c = r && r[Math.floor((u + 1400) / 10)]; return ID[c] || null; };
const t = Date.now();
let res;
try {
  res = layoutCity(d.roads, { seed: 7, districtAt: (u, v) => { const k = at(u, v); return k === "park" || !k ? "canal" : k; },
                              exclude: (u, v) => at(u, v) === "park" || Math.hypot(u, v) > d.R - 20 });
} catch (e) { console.log("THREW:", e.stack); process.exit(1); }
const c = res.check;
const kinds = {}; for (const p of c.problems) kinds[p.kind] = (kinds[p.kind] || 0) + 1;
console.log({ ms: Date.now() - t, streets: res.streets.length, junctions: res.junctions.length, blocks: res.blocks.length,
  lots: res.lots.length, buildings: res.buildings.length, alleys: res.blocks.reduce((a, b) => a + (b.alleys?.length || 0), 0),
  ok: c.ok, stats: c.stats, problemKinds: kinds });
const byD = {}; for (const l of res.lots) byD[l.district] = (byD[l.district] || 0) + 1; console.log("lots by district", byD);
writeFileSync("layout_out.json", JSON.stringify({ lots: res.lots.map(l => ({ p: l.poly, d: l.district })), b: res.buildings.map(b => b.footprint), problems: c.problems.slice(0, 400), streets: res.streets.map(s => s.sidewalks), alleys: res.blocks.flatMap(b => b.alleys || []) }));
