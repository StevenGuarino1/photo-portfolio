// House generator from the Quaternius Medieval Village MegaKit (CC0).
// The kit is a 2 m grid with 3 m storeys; wall pieces span x -1..1 with their outside facing +z.
// makeHouse(kit, opts) returns a THREE.Group: footprint w x d modules (2 m each), centred on the
// origin, front door facing +z. kit(name) must return a fresh clone of that piece's scene.
import * as THREE from "three";

const M = 2, STOREY = 3.12;   // module width, storey height (wall pieces are 3.12 tall)
// Roof pieces that exist, by footprint in metres (width x depth): ridge runs along z.
const ROOFS = { 4: [4, 6, 8], 6: [4, 6, 8, 10, 12, 14], 8: [8, 10, 12, 14] };

export function rng(seed) {   // small seeded random, so a house id always builds the same house
  let s = seed >>> 0 || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0) / 4294967296);
}

export function houseSizes() {   // every footprint we have a roof for, in modules [w, d]
  return Object.entries(ROOFS).flatMap(([w, ds]) => ds.map(d => [w / M, d / M]));
}

export function makeHouse(kit, o = {}) {
  const R = rng(o.seed ?? 1), pick = a => a[Math.floor(R() * a.length)];
  const [w, d] = o.size ?? pick(houseSizes()), floors = o.floors ?? 2 + (R() < 0.45 ? 1 : 0);
  const W = w * M, D = d * M, g = new THREE.Group();
  const put = (name, x, y, z, ry = 0) => {
    const p = kit(name); if (!p) return; p.position.set(x, y, z); p.rotation.y = ry; g.add(p);
  };
  // One side of the house: n modules along its length; outside faces "out".
  const sides = [  // [modules, origin x, z, along-x, along-z, rotation]
    [w, -W / 2 + 1, D / 2, 1, 0, 0],            // front (+z)
    [w, W / 2 - 1, -D / 2, -1, 0, Math.PI],     // back
    [d, W / 2, D / 2 - 1, 0, -1, Math.PI / 2],  // right (+x)
    [d, -W / 2, -D / 2 + 1, 0, 1, -Math.PI / 2] // left
  ];
  const upperPlaster = R() < 0.5 ? "Plaster" : "Plaster";  // the free kit has plaster for upper floors
  const doorAt = Math.floor(w / 2 - (w % 2 ? 0 : R() < 0.5 ? 1 : 0)), roundy = R() < 0.5;
  const shutters = R() < 0.6, vines = R() < 0.5;
  for (let f = 0; f < floors; f++) {
    const y = f * STOREY, ground = f === 0;
    sides.forEach(([n, x0, z0, ax, az, ry], si) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + ax * i * M, z = z0 + az * i * M;
        let wall, insert = null;
        if (ground) {
          const door = si === 0 && i === doorAt;
          wall = door ? `Wall_UnevenBrick_Door_${roundy ? "Round" : "Flat"}`
            : R() < 0.55 ? `Wall_UnevenBrick_Window_${roundy ? "Wide_Round" : "Wide_Flat"}` : "Wall_UnevenBrick_Straight";
          if (door) insert = `Door_1_${roundy ? "Round" : "Flat"}`;
          else if (wall.includes("Window")) insert = roundy ? "Window_Wide_Round1" : "Window_Wide_Flat1";
        } else {
          const r = R();
          wall = r < 0.45 ? `Wall_${upperPlaster}_Window_Wide_Flat` : r < 0.6 ? `Wall_${upperPlaster}_Window_Thin_Round`
            : r < 0.85 ? `Wall_${upperPlaster}_WoodGrid` : `Wall_${upperPlaster}_Straight`;
          if (wall.includes("Wide_Flat")) insert = "Window_Wide_Flat1";
          if (wall.includes("Thin_Round")) insert = "Window_Thin_Round1";
        }
        put(wall, x, y, z, ry);
        if (insert) put(insert, x, y, z, ry);
        if (shutters && insert && insert.startsWith("Window_Wide_Flat")) put("WindowShutters_Wide_Flat_Open", x, y, z, ry);
      }
    });
    // timber or stone posts on the four corners
    for (const [cx, cz] of [[W / 2, D / 2], [-W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]])
      put(ground ? "Corner_Exterior_Brick" : "Corner_Exterior_Wood", cx, y, cz, Math.atan2(cx, cz) - Math.PI / 4);
  }
  // roof: tiled gable along z, with brick gable ends front and back
  const top = floors * STOREY;
  put(`Roof_RoundTiles_${W}x${D}`, 0, top, 0);
  {  // a few roof pieces are not centred on their origin: centre the roof on the footprint
    const roof = g.children[g.children.length - 1], b = new THREE.Box3().setFromObject(roof);
    roof.position.x -= (b.min.x + b.max.x) / 2; roof.position.z -= (b.min.z + b.max.z) / 2;
  }
  put(`Roof_Front_Brick${W}`, 0, top, D / 2);
  put(`Roof_Front_Brick${W}`, 0, top, -D / 2, Math.PI);
  if (R() < 0.8) put(R() < 0.5 ? "Prop_Chimney" : "Prop_Chimney2", (R() < 0.5 ? -1 : 1) * (W / 2 - 1), top + 1.2, -D / 2 + 1.5);
  if (vines) put(pick(["Prop_Vine1", "Prop_Vine2", "Prop_Vine4"]), -W / 2 + 1, 0.3, D / 2 + 0.12);
  g.userData = { w, d, floors, size: [W, top + W * 0.7, D] };
  return g;
}
