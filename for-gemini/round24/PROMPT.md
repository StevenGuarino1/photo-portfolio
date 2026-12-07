Round 24: NEW Wedge model - a canard pusher city flyer (attach: asset-lab/wedge-model.js)

You are rebuilding the 3D model of the "Wedge", a small one-seat aircraft for a three.js game. It flies between
skyscrapers inside a glass-domed city floating 18 km above the Earth. The attached `wedge-model.js` is the CURRENT
model (a lifting-body shuttle). We are replacing its SHAPE completely, but keep its code style, its interface and
the parts listed under "Reuse".

## What to output
ONE complete file: `wedge-model.js` (ES module). Label it `FILE: wedge-model.js`. Nothing else: no HTML page,
no test page, no explanations beyond short code comments. If you run out of room, stop at the end of a function
and write `CONTINUE` so I can ask for the rest.

## Hard rules
- Same imports as the attached file: `import * as THREE from 'three'` and `mergeGeometries`. No other files, no textures from disk.
- Same export: `export function buildWedge(variant = 'B', opts = {})` returning a THREE.Group.
- Units = metres. Y is up. The NOSE points +Z (cameras look down -Z, so +Z is the front). Origin = on the ground
  under the craft with the landing gear down, like the current file (keep its groundY handling).
- All faces must face OUTWARD (the old model had wing skins and a tail cap facing inward and rendering black).
- Under 25,000 triangles total. Merge static parts per material like the current file does.
- Must not throw. No page globals.

## The new shape (canard pusher, like a Rutan VariEze, but finished and beautiful)
- Size: about 6.0 m long, about 7.5 m wingspan (it must fit a 9 m city street with room to spare).
- Fuselage: slim, smooth, tapered teardrop, widest at the cockpit, narrowing to the tail.
- Canard: a small forward wing near the nose, below the cockpit line, with small elevator flaps.
- Main wing: swept back, mounted at the rear of the fuselage, with upturned winglets that double as the tail fins
  (VariEze style, small rudders on the winglets). Ailerons on the main wing.
- Engine: ONE modest pusher propeller at the very tail, 3 blades, inside a thin ring shroud. It is clearly the only
  engine and looks small and quiet, not powerful. NO rockets, NO boosters, NO jet nozzles, NO lift fans.
- Landing gear: tricycle (nose leg + two main legs), retracts into the fuselage/wing roots.
- Nav lights on the wingtips (red left, green right), white strobe on the tail. Keep the night lighting behavior.
- Look: cream hull with big staggered panels and one rivet line per seam (REUSE the current skin/material set),
  dark grey accents, one orange accent stripe along each side. Premium industrial design, not a toy, not a fighter.

## Cockpit (REUSE)
- Keep the current helicopter cockpit: Variant B faceted wraparound glass with thin pale curved struts, chin windows
  under the pilot's feet, the seat, pedals, stick, the centre instrument pod and overhead panel.
- Make it a ONE-SEATER and about 15% smaller, so it fits the slim nose. Keep a human-size pilot (1.8 m person).
- Keep `eyePos` correct for the new pilot head position.

## Re-entry heat shield (build it now, it gets used later)
- The whole belly is dark heat-shield tiles (small square tiles, slight colour variation).
- The chin windows get a FOLDING cover: two triangular heat-shield plates, one per side, hinged along the lower hull
  just behind the cockpit. Stowed = folded flat against the lower hull sides, flush, with visible seams and hinge lines.
  Closed = they swing down and forward and meet at one centre seam under the nose, fully covering the chin glass,
  with small latch details at the seam. Simple flat plates (rigid origami), no compartment.
- Keep the existing top-glass shutters if they still fit the smaller canopy; otherwise drop them.
- Both are driven by `setShutters(open)`: open = shield stowed + shutters open; closed = everything sealed.

## Booster docking (the booster itself is a later round)
- Remove the dorsal docking port and the old booster pylons/hooks. The Wedge now rides IN a cradle on top of a big
  booster, belly down. Put 3 recessed clamp sockets on the belly (one forward under the cockpit, two under the wing
  roots) with small yellow/black rims. The CLAMPS live on the booster, not on the Wedge.
- `userData.dockPort` becomes the belly docking point: `{ position: Vector3 (centre between the 3 sockets, on the
  belly skin), normal: Vector3(0, -1, 0), sockets: [Vector3, Vector3, Vector3] }`.

## userData interface (the flight lab calls these; keep every name)
variant, lengthMeters, widthMeters, widthWithBoostersMeters (= wingspan now), wingSpanMeters, wingAreaM2, eyePos,
dockPort, setBoosters(attached) (keep, does nothing visible now), setLegsDown(down), setShutters(open),
setNight(isNight), update(dt), dispose().
NEW: `setThrottle(t)` with t 0..1: the propeller spins with throttle (idle slow spin at 0, blurred disc look at 1),
animated in update(dt). Control surfaces may stay fixed.

## Check before you answer
Nose is +Z; no inward faces; under 25k triangles; one seat; propeller is the only engine; belly fully tiled;
triangle plates meet under the nose when closed; every userData name above exists.
