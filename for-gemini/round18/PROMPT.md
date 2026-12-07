Round 18: a skill-based AIRPLANE flight model for "the Wedge" + a tuning lab page

three.js 0.187, ES modules (import map: "three" and "three/addons/"). No other files are attached on purpose; the
interfaces you need are below. Deliver THREE new files, in this order, each as `FILE: <name> (NEW)` + one code block:
1. `wedge-flight.js` - pure flight physics (no DOM, no scene; may import THREE for math).
2. `wedge-pilot.js`  - input (virtual stick, throttle lever), cameras, HUD gauges (one canvas), synthesized audio.
3. `wedge-flight-lab.html` - test stage + slider panel that uses 1 and 2.
Then a short summary and END OF ROUND 18. If you run long, stop at a clean point (end of a file) and write CONTINUED.
Files 1 and 2 will later be pasted into a game: keep them free of page globals; everything comes in through
arguments.

## What the owner wants (in his words, summarised)
"Forward-based, like an airplane or a glider. Punch the gas a little, or cut it completely. Fly upward, cut the gas,
and it falls over on itself and flips over; gas up a little and it straightens out. Acrobatic. It must take SKILL to
get around, and be enjoyable to get better at." GTA's planes are "too arcadey". No reference game - aim for an
"accessible sim": real energy management, stalls and spins, but readable and recoverable.

## The craft
"The Wedge": small lifting-body shuttle, 6.2 m long, 2.9 m wide, ~2,400 kg, nose = +Z in its model. Two modes:
- PLANE (default in the air): pure aerodynamics, below.
- VTOL hover (H toggles; engines swing over ~1.5 s, show it on the HUD): for take-off/landing on a 5 m pad. Hover
  is helicopter-like and still needs skill: throttle lever = collective (lift), stick tilts the craft to move,
  rudder yaws; light auto-stabilisation (levels itself slowly when the stick is centred). Never switch modes
  automatically (stalls must be able to happen in the air).
- Landing legs: down in VTOL below 8 m above ground, up otherwise (the game model has setLegsDown(bool)).

## 1. wedge-flight.js
```js
export const PARAMS = { ... };          // every tunable, with { value, min, max, step, group, label } per key
export function createFlight(params) {  // params = plain { key: number } built from PARAMS values
  return {
    state,           // { pos, vel, quat (THREE), angVel (body rad/s), throttle 0..1, mode 'plane'|'vtol',
                     //   modeBlend 0..1, airspeed, aoa, sideslip, gLoad, stalled, stallWarn 0..1, spinning,
                     //   grounded, legsDown, crashed }
    setParams(p),    // live tuning
    reset(pose),     // pose = { x, y, z, yaw } -> parked, VTOL mode, legs down, throttle 0
    step(dt, controls, env),  // runs a FIXED 120 Hz inner loop with an accumulator; dt can be anything
    events,          // array the caller drains: { type: 'scrape'|'bump'|'crash'|'stall'|'landed', speed, x, y, z }
  };
}
// controls = { pitch -1..1, roll -1..1, yaw -1..1 (rudder), throttle 0..1, boost bool, toggleMode bool (edge),
//              assist 0|1 }
// env = { hit(x,y,z,r) -> null|{x,y,z,nx,ny,nz,depth}  (sphere vs world; returns pushed-out centre + normal),
//         ground(x,z,y) -> height under the point (may be -Infinity over a hole),
//         wind(x,y,z, out) -> writes air velocity (m/s) into out (THREE.Vector3): updrafts, zero elsewhere }
```
Physics (body axes: +Z forward, +Y up, +X left... pick a convention and document it):
- Airspeed = vel - wind. Angle of attack and sideslip from airspeed in body axes. Air density 1.0 (domed city).
- Lift: CL(aoa) = slope*aoa up to CLmax at ~15 deg (param), then a stall: lift falls to ~45% and keeps falling,
  with a little randomness (buffet). Stalled state has hysteresis. Lift acts perpendicular to airspeed.
- Drag: CD0 + k*CL^2 (induced) + large extra when stalled/sideways. Lifting body: modest wing area; target stall
  speed ~24 m/s at 1 g, cruise ~50 m/s at ~60% throttle, ~75 m/s max level, dives can reach ~110+.
- Thrust along +Z body: throttle * maxThrust (~0.55 x weight, so a vertical climb bleeds speed -> hammerhead
  / tail-slide possible), boost adds ~+60% while held.
- Control moments scale with dynamic pressure q = 0.5*rho*v^2 (normalised at cruise), with a small floor
  (~8%, "RCS") so a stalled craft can still be coaxed back. Slow = mushy controls. Fast = crisp.
- Static stability: pitch and yaw "weathervane" moments push the nose toward the airspeed vector (scaled by q);
  gravity then swings the nose down after a stall at the top of a climb. Roll-yaw coupling (adverse yaw) small.
- Angular damping scaled by q plus a small constant.
- Spins: stalled + yaw rate above a threshold -> autorotation (one wing more stalled: coupled roll+yaw torque).
  Recovery: opposite rudder, stick forward, then pull out. Must be survivable with a few hundred metres.
- assist 1 ("training wheels"): limits AoA just below stall by easing the nose down, kills spins, but never flies
  for you. assist 0: nothing.
- VTOL mode: thrust vector blends from +Z to +Y with modeBlend; collective = throttle; hover stabilisation as above.
- Collisions: three spheres along the hull (nose/middle/tail, r ~1.3 m) through env.hit each inner step.
  Glancing (< 12 m/s into the normal): slide, lose speed, 'scrape' event. 12-25: bounce (restitution 0.3), 'bump'.
  > 25 m/s into a surface: 'crash' event, crashed = true, freeze (caller fades and resets).
  Ground: below env.ground: same rules; a gentle VTOL touchdown (< 3 m/s down, legs down) -> grounded, 'landed'.
- Fixed 120 Hz substeps, no allocations per step.

## 2. wedge-pilot.js
```js
export function createPilot({ dom, params }) {   // dom = element to attach the HUD canvas to
  return {
    controls,        // the controls object the flight model reads (updated by update())
    update(dt, flightState),  // reads keys/mouse, writes controls; animates the stick
    onMouseMove(dx, dy),      // caller forwards pointer-lock mouse deltas (pixels)
    onKey(code, down),        // caller forwards key events
    camera(mode, flightState, modelEyeLocal, out),   // mode 'cockpit'|'chase' -> out = { pos, quat, fov } (THREE)
    hud(flightState),         // draws gauges
    audio(flightState),       // updates sound (create AudioContext on first key/click)
    setParams(p), dispose(),
  };
}
```
- VIRTUAL STICK (mouse): mouse movement pushes a stick (x = roll, y = pitch) inside a unit circle; it springs back
  to centre (time constant param, ~0.3 s) when the mouse is still. Sensitivity param. "Invert pitch" option (default:
  mouse forward = nose DOWN, like a real stick). Show the stick as a small dot in a ring, centre-bottom of the HUD.
- Keys: W/S move the THROTTLE LEVER up/down (~0.6 per s, stays where left). A/D rudder. Q/E roll (keyboard
  alternative). Shift boost. H VTOL toggle. Z assist toggle. V camera. R reset. X cut throttle to 0.
- Cameras: chase = behind/above, spring-lagged, leans into turns, looks slightly ahead along the velocity;
  cockpit = at the model eye point, head turns a little toward the turn (yaw rate) and toward the horizon in rolls;
  FOV widens with airspeed (param); G-load vignette (dark edges above ~3.5 g, red tint below -1.5 g).
- HUD gauges (one canvas, small, legible, warm cream on dark): airspeed (dial or tape), altimeter, artificial
  horizon with pitch ladder, throttle bar, AoA bar with stall zone, G meter, vertical speed, mode (PLANE/VTOL +
  transition), assist level, stick dot. Stall light flashes with stallWarn.
- Audio (Web Audio, synthesized): engine note follows throttle (+ boost layer), wind/whistle follows airspeed,
  stall horn when stallWarn > 0.6, low buffet rumble when stalled, thump on bump/crash events, scrape hiss.

## 3. wedge-flight-lab.html
Load the model with `import { buildWedge } from './wedge-model.js';` (exists; returns a THREE.Group; origin on the
ground under the body, nose +Z, pads at y=0 with legs down; `group.userData`: `update(dt)`, `setLegsDown(bool)`,
`setBoosters(false)`, `setShutters(true)`, `eyePos` (Vector3 local), `dispose()`).
Stage (matches the real city's proportions):
- City disc 3 km across (radius 1450 m) at y = 0, inside a glass DOME: hemisphere radius 1500 m centred at the
  origin, with an open oculus at the top (radius 125 m), two iron bands (at 35% and 70% height) and 10 ribs. The
  dome is solid: hit() must include it (inside surface). Leaving through the oculus = fine (soft ceiling 2.5 km).
- Downtown: ~80 towers (instanced boxes, 25-50 m footprints, 60-280 m tall) around the centre on a street grid
  (9 m side streets, 14 m main streets); lower blocks (10-40 m) elsewhere; a few thin spires.
- The Sky Well: a circular hole radius 260 m centred at (700, 0, -400): no ground (fall -> reset), and a strong
  UPDRAFT column from it (wind.y = 9 m/s at the centre, fading to 0 at r = 320 m, up to 900 m high) so you can
  climb engine-off like a glider.
- The pad: a 5.2 m disc on top of a 150 m tower on the well's rim; start there, VTOL, legs down.
- env.hit for towers/blocks (boxes), the dome; env.ground; env.wind as above.
- A collapsible SLIDER PANEL (right side) generated from PARAMS, grouped; live. Buttons: Save preset 1/2/3
  (localStorage), Load 1/2/3, Reset defaults, "Copy numbers" (JSON of the current values to the clipboard).
  Toggles: invert pitch, assist, show vectors (velocity + lift arrows).
- Pointer lock on click; Esc releases. A small help line with the keys.
- Crash: fade to black 0.6 s, reset to the pad. Scrape: a few orange spark sprites.
- Keep it light: instancing, no shadows on the city (shadow only on the Wedge), fog to hide the far edge.
