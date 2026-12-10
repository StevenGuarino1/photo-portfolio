You are working on gallery-3d/src/33r-rim.js (Three.js, WebGL2), the RIM of "Sky City": a ring-shaped
wall of homes under a glass dome canopy, with a promenade at the base. This round is ONLY the dome
canopy and its iron structure. Do not touch the homes, shops, promenade props or the crown/hub.

GOAL
Standing on the promenade, you should see the wall of homes sweep all the way around the curve without
anything cutting the view. The dome above should read as real glass held by a light iron shell that
spreads its weight evenly, not as a hat with spokes.

1. REMOVE THE 32 BULKHEAD FINS (N_FINS)
- Delete the fin geometry and anything that only exists to support it.
- Keep fin 1 (the airlock) as an airlock, but slim it into a gate set INTO the wall line, so it no longer
  sticks out across the view.
- The 32 recessed plazas and lift cores were placed at fin angles. Keep the plazas and lift cores at the
  same angles, but sunk into the wall face, not standing out from it.
- Fix everything that keys off fin positions: secTex, the prop gap logic (nearFin, the 14 m and 38 m
  skip zones) and the seam lines. Props may now run continuously, except at the airlock, the 3 valley
  lookouts and the waterfall gap.

2. REBUILD THE IRON STRUCTURE
- Today the ribs come down from the top of the dome into a ring that the fins hold up. Replace this with
  a shell:
  - Meridian ribs, about 2x the current count, thinner, tapering as they rise.
  - 2-3 horizontal compression rings partway down the dome. Lower the topmost ring from where it sits now.
  - Together they make a gentle grid of panels that get larger toward the top.
- The ribs must land on the wall top and the lip directly; nothing hangs in mid-air.
- Obstruction budget: at most 2-3x the sky the current iron blocks, measured from promenade eye height
  (1.7 m) looking along the curve. Thin dark iron with a slight highlight on top, plus small rivet/joint
  nodes where ribs cross rings. Give each joint a faint warm light at night, so the shell reads as
  structure after dark.
- Keep draw calls low: build the whole shell as one merged mesh, or instance it.

3. MAKE THE GLASS READ AS GLASS
Rewrite the canopy shader (the onBeforeCompile block around "glassCol"):
- Fresnel: nearly clear when looking straight through, strongly reflective at grazing angles. Reflect
  the sky color and a soft blur of the city lights; use the scene environment map if one exists.
- Faint green-blue tint that thickens at grazing angles.
- Panel seams/mullions follow the new iron grid instead of the generic 10 m grid. Thin, slightly bright
  edge on each pane.
- Light grime and rain streaks gathered just below each ring and along the ribs. Keep it subtle and
  procedural; no textures needed.
- A sun glint: a few panes flash as the camera moves (per-pane random normal tilt).
- At night: darker, with reflections of the lit homes visible on the glass.
- Keep it cheap. It must hold frame rate on High and Ultra.

CHECKS
- Screenshots from the promenade looking along the curve, by day and at night, before and after.
- A screenshot from above, outside the dome.
- No z-fighting where the ribs meet the glass. No gaps at the airlock.
- Report the draw call and triangle change.
