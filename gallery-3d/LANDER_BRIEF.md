# Task: a bigger lander you can walk around in

The project is a three.js walk-through photo gallery, built into one page by `build.py`, which joins `src/*` in order.
The lander lives in `src/30-lobby.js`, in the block that starts at `// ---------- The lander ----------` (around line
2615) and ends at `})();` just before `function floor(`. You can fly it from the lobby to the sky city's landing pad
(`buildCityPad` in `src/33-skycity.js`), about 15 km away and high up.

How it plugs in:
- `10-core.js` `controls()` gives `{steer, pedal, brake (Space), boost (Shift), roll (Q/E)}`. The mouse moves `me.yaw`
  and `me.pitch`.
- The lobby api's `drive(dt, input)` returns true while the lander has the controls. Its `view()` returns the camera
  `{x, y, z, yaw, pitch, roll}` in the lobby's own coordinates (Euler order YXZ).
- The api's `onKey(code)` and `action` handle F (board/exit) and V (view). Keys already taken: W A S D Q E F V R G
  H M Z T Y C (C = down while flying free).
- In the per-frame update, the `const ls = lander.st` block handles the "near" check, the action-button label, the
  welcome on the pad and `PAD.approach`.

What Steven asked for (his words, 2026-12-04):
"The lander needs a faster travel mode... we need a bigger ship, one you can walk around in, set an automated
flight, that kind of thing, like it can take off VTOL but then you can set it to cruise forward and walk around the
ship. I like the design of what we have, I just want it bigger, not just scaled up but maybe two rooms connected and
a few windows, make it taller as well, it's much too close to the ground."

So:
- Keep the current look (cream drum cabin, gold-foil lower stage, brass-ringed round windows, legs on round pads),
  but with two connected rooms, more windows and longer legs.
- VTOL take-off as now, then a cruise mode (fast, holds altitude) and an autopilot to the sky city's pad and back.
- Get up from the seat in flight and walk around inside while it flies itself; sit back down; climb out once landed.
