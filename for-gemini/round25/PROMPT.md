Round 25: the BOOSTER (dive sled) for the Wedge (attach: the NEW asset-lab/wedge-model.js from round 24)

Do this round only after round 24's new Wedge model works. The attached `wedge-model.js` is the small canard pusher
flyer. Build the big booster it docks into for trips down to Earth and back up.

## What to output
ONE complete file: `booster-model.js` (ES module), labelled `FILE: booster-model.js`. Nothing else. If you run out of
room, stop at the end of a function and write `CONTINUE`.

## Hard rules
- Same imports and style as `wedge-model.js` (`three` + `mergeGeometries`, procedural materials, no files from disk).
- `export function buildBooster(opts = {})` returning a THREE.Group. Metres, Y up, nose +Z, origin on the ground
  under the booster standing on its landing legs. All faces outward. Under 30,000 triangles. Must not throw.

## What it is
A heavy, matched partner to the Wedge: same cream panels and rivet seams, dark grey, the same orange accent stripe,
so the two look like one designed set. The Wedge alone is weak (one small propeller); the booster is the only thing
that makes it fast. It is used for: a powered dive from the city (18 km up) down to Earth, fast enough that the
belly glows, and a steep climb (zoom climb) back up to the city.

## Shape
- About 14 m long, about 4 m wide, a flattened lifting shape that flies belly-first on the way down.
- On its BACK: a recessed cradle shaped to the Wedge's belly. The Wedge sits in it belly down, nose forward.
- Three clamps in the cradle that line up with the Wedge's 3 belly sockets (`wedge.userData.dockPort.sockets`).
  Clamps open (folded down into the cradle) or closed (raised and gripping).
- Heat shield: the booster's whole underside is dark heat-shield tiles. Two long side shield wings, hinged along the
  booster's upper edges, fold UP and inward around the docked Wedge to cover its sides and its wings, and a hinged
  nose cap at the front of the cradle folds up and back over the Wedge's cockpit glass. When all are closed the Wedge
  is fully enclosed. Simple flat plates (rigid origami) with visible seams and small latches where they meet.
- Engines: 3 large rocket engine bells at the rear with a glowing exhaust that scales with throttle.
- RCS thruster clusters at the four corners. Four folding landing legs.

## userData interface
lengthMeters, widthMeters, cradle: { position: Vector3 (where the Wedge's dockPort.position goes when docked),
quaternion: Quaternion }, setClamps(closed), setShield(closed), setThrottle(t 0..1), setLegsDown(down),
setNight(isNight), update(dt) (animates clamps, shield, legs, exhaust), dispose().

## Check before you answer
The cradle matches the Wedge's belly; clamps line up with the 3 sockets; closed shield fully encloses the Wedge;
nose is +Z; no inward faces; under 30k triangles; every userData name exists.
