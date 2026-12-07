Round 17: flight code for "the Wedge" - ONE new file, no other files

You are writing `36c-wedge.js` for a three.js 0.187 web game (first-person walk-around world with a floating sky
city ~18 km up). All source files are concatenated into ONE ES module, so `THREE` and `mergeGeometries` are already in
scope; do not import anything. No other files are attached on purpose: everything you need is the interface below.
Reply with `FILE: 36c-wedge.js (NEW)` and the code in one ```js block, then a 5-line summary and END OF ROUND 17.
Target 600-900 lines. If you run long, stop at a clean point and write CONTINUED.

## What already exists (do not write these)
- `buildWedge(variant, opts)` -> THREE.Group. The finished model of a small 2-seat flyer (6.2 m long, 2.9 m wide,
  ~2.8 m tall on legs). Origin on the ground under the body; nose points +Z; landing pads touch y = 0 with legs down.
  `opts`: { boosters: false, legsDown: true, shuttersOpen: true, night: false }. `group.userData`:
  `update(dt)` (animates legs/shutters/clamps - call every frame you show it), `setLegsDown(bool)`,
  `setShutters(open)`, `setBoosters(bool)` (always false this round), `setNight(bool)`, `dispose()`,
  `eyePos` (THREE.Vector3, pilot eye in the group's local space, pilot sits left of centre), `lengthMeters`,
  `widthMeters`.
- `world` (from makeWedgeWorld) - coordinates are the game's world/lobby coordinates (y up, metres):
  - `world.hit(x, y, z, r)` -> `null` or `{ x, z, nx, nz, depth }`: a sphere of radius r against building walls,
    railings etc. (vertical walls only). Returns the pushed-out x/z and the wall normal. Cheap; call it a few times
    per frame (e.g. sub-steps or a few spheres along the hull).
  - `world.ground(x, z, y)` -> height of the walkable surface under (x, z) near height y (roofs, decks, streets,
    the pad). May return -Infinity over open sky (the city floats; below is a long fall to clouds).
  - `world.pad()` -> `{ x, y, z, yaw }`: the Wedge's landing pad beside the owner's apartment terrace, 152 m up a
    tower on the rim of a big circular hole ("the Sky Well"). Heading vector = (sin yaw, 0, cos yaw) points out
    over the well. Pad radius 5.2 m, low railing, open toward the terrace (walk-on side).
  - `world.cityTop`: approximate top of the tallest buildings (m).
- Game input, passed to `drive(dt, input)` each frame while the Wedge has the controls:
  `input = { steer: -1..1 (A/D), pedal: -1..1 (W/S), brake: bool (Space), down: bool (C), boost: bool (Shift),
  roll: -1..1 (Q/E), analog: bool (touch stick in use) }`.
  Mouse look arrives in `me.yaw` / `me.pitch` (radians, accumulated since last frame). While you have the
  controls, read them as look deltas and then set both back to 0 (exactly: `const lookX = -me.yaw, lookY =
  -me.pitch; me.yaw = 0; me.pitch = 0;`). When the player gets out, put them on their feet: set `me.x, me.y,
  me.z` (feet), `me.yaw` (facing), `me.pitch = 0`.
- `toast(title, text)` shows a short message. `night()` returns 0..1 darkness.

## What to write
```js
function makeWedge({ R, me, toast, world, night, variant = 'A' }) {
  // R.scene: add your root group here. Return:
  return {
    st,          // { pos: Vector3, vel: Vector3, q: Quaternion, flying: bool, seated: bool, near: bool,
                 //   grounded: bool, view: 0 cockpit | 1 chase, climb: 0 }   (game reads these)
    root,        // the THREE.Group you added
    ladder(),    // -> Vector3: the spot you board from (beside the cockpit door, on the pad side)
    label(),     // -> text for the on-screen action button: "Board the Wedge" / "Get out"
    board(),     // F key: get in when st.near (sit straight in the pilot seat), get out when grounded
    pose(t, dt), // every frame: place the model, call userData.update(dt), lights, sound
    drive(dt, input), // while seated: flight, return true; otherwise return false (game keeps walking)
    view(),      // while seated: -> { x, y, z, yaw, pitch, roll, fov } camera pose (fov is a multiplier, 1 = normal)
    hud(show),   // show/hide a small HUD (DOM, bottom centre): speed m/s, altitude above ground, ASSIST on/off
    reset(),     // R key: put the Wedge back on its pad, stopped, legs down
    onKey(code), // extra keys while seated: "KeyV" view toggle, "KeyR" reset, "KeyZ" assist toggle
  };
}
```
Start parked on `world.pad()`, legs down. `st.near` = player on foot within ~3.5 m of `ladder()` and within 2.5 m
height. Board = instant (no ladder animation) straight into the pilot seat, cockpit view.

## Flight feel (most important)
Heavy-but-easy hover flyer, helicopter-like, for zooming between skyscrapers. NOT a plane.
- Body: momentum + gravity (9.8). A main lift that holds altitude when assist is on.
- Mouse: yaw turns the ship (smoothed); pitch tilts the NOSE/camera for looking (ship tilts slightly forward/back
  with acceleration, max ~12 deg, purely visual + it follows thrust).
- W/S: forward/back thrust along the ship's heading (horizontal). A/D: strafe. Space: climb. C: descend.
  Shift: boost. Q/E: small extra yaw (keyboard turning).
- Speeds: cruise ~35 m/s, boost ~55 m/s, climb/descend ~14 m/s. Accel ~12 m/s^2, boost ~20.
- ASSIST ON (default): hold altitude, damp drift (velocity eases to the commanded one, time constant ~0.6 s),
  auto-level. ASSIST OFF (Z): raw momentum, only light drag, gravity unless you hold Space - for skilled play.
- Collisions: sub-step movement so you never tunnel (e.g. max 1.5 m per step). Test 3 spheres along the hull
  (nose, middle, tail, r ~1.4 m) with `world.hit`. On hit: push out, remove velocity into the wall, keep sliding,
  small camera shake proportional to impact speed. Ground: never go below `world.ground(...)` + leg height; if
  descending slowly near ground, land: grounded = true, stop, legs down. No damage this round.
- Legs: auto-retract above ~6 m off the ground, auto-deploy below ~5 m when slow (< 8 m/s).
- Max altitude: keep ~cityTop + 600 m (soft limit, gentle push back). Below the city there is nothing yet: if the
  Wedge falls more than 400 m below the pad height, call reset() with a toast "Lost the Wedge - back on the pad".

## Camera
- Cockpit (default): camera at `userData.eyePos` transformed by the ship. Mouse yaw turns the ship; mouse pitch
  tilts the view (clamp ±80 deg, so you can look down through the floor windows). Slight head sway with
  acceleration, no lag.
- Chase (V): behind and above (~10 m back, 3 m up), smoothed spring, looks a bit ahead of the ship.
- Speed feel: fov multiplier 1.0 at rest -> 1.18 at boost top speed (smoothed); tiny camera shake above 40 m/s.

## Sound (Web Audio, synthesized; create the AudioContext on first board() - it's a user gesture)
- Engine hum: two detuned oscillators through a lowpass; pitch and volume rise with thrust/speed.
- Wind: filtered noise, louder with speed, extra whoosh when a building wall is within ~8 m (use world.hit with a
  bigger radius as a proximity probe, at most every few frames).
- Thruster puffs: short noise bursts when starting to strafe/climb.
- Master gain ~0.25; ramp to 0 when you get out (keep a soft idle while parked if the player is within 25 m).

## Night
Call `userData.setNight(night() > 0.5)` when it changes.

## Rules
- Pure functions/closures, no globals except the one function `makeWedge`. No imports.
- Allocate vectors once (no per-frame `new THREE.Vector3`).
- Keep the HUD DOM tiny (one div, monospace, 13 px, semi-transparent dark background), hidden by `hud(false)`.
- Everything must work if `world.pad()` returns null for the first frames (wait until it is ready).
