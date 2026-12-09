Round 42: THE CROWN DISTRICT IN THE REAL GAME (layout pass: get the world moving)

Attached: gallery-3d/src/33g-skycity-gemini.js and gallery-3d/src/33t-towers.js (the game), and
crown-lab/crown-kit.js (READ-ONLY reference: the building library from rounds 36-41).
Steven's goal now: get the crown buildings standing in the real game so he can walk and fly through a living
centre. This is a GOOD-ENOUGH layout pass; polish comes later. Do not redesign any building.

## How the kit reaches the game (already done, do not change)
build.py appends crown-lab/crown-kit.js to the game module (export dropped), so `makeCrownKit(THREE, { seed })` is
callable anywhere in the game code. Never copy, paste or edit the kit. Use only its API: controlCentre(),
councilHall(), liftHub(depth), hospital(), spine(h), tower(variant 'a'|'b'|'c', h, seed), skyBridge(a, b),
midRise(seed), update(t, nightK). Each builder returns a THREE.Group with userData.far (far version group, same
local frame), userData.lodDist and userData.stats. Buildings sit on y = 0 with an 8 m plinth below.

## What to build
1. NEW FILE gallery-3d/src/33c-crown-district.js with `function crownDistrict(env)`, using the same env shape that
   skyTowers(env) gets in 33g (lots, e1, e2, H, toXZ, add, farLayer, kU, etc.; read 33t-towers.js for how lots,
   ground height, streaming and far swap work). Return { usedLots (a Set), update(camX, camZ, near, t, nightK) }.
2. LAYOUT (Downtown, around the city centre u = 0, v = 0):
   - THE SPINE at the exact centre, replacing the "Seven Spires" (skip building the Seven Spires when the crown
     district is on; keep the landmark entry, renamed "The Spine"). Its height must reach the dome: dome top is at
     the lip height + C.domeH; h = that minus the ground height at the centre minus 2 m (so the hub meets the glass).
   - The four civic buildings within ~120-350 m of the Spine, each on its own clear site taken from Downtown lots
     (big enough for its footprint: Control Centre ~92x78, Council Amphitheatre ~82x64, Lift Hub ~140 round,
     Hospital ~80x56): Lift Hub closest to the Spine (it is the vertical artery), Control Centre and Council facing
     each other across a street, Hospital on a quiet edge. Turn each so its front faces the nearest street.
   - 8-14 crown towers (mix of a, b, c, seeded, heights 150-450 m, tallest nearest the centre) on the largest
     Downtown lots within ~450 m; crown mid-rises on medium lots in between. All other Downtown lots stay with
     skyTowers (pass it a filter that skips usedLots).
   - 3-5 sky bridges between neighbouring crown towers 40-120 m apart, at the same height on both, never crossing
     another building.
   - Grounding: place each building at the LOWEST ground height under its footprint (the plinth covers the slope),
     never floating, never on a road.
3. PERFORMANCE (the game's check.py speed gate must still pass):
   - Far versions (userData.far) for everything, always cheap. Near versions only inside ~900 m of the camera,
     built lazily ONE building per frame (no frame spike), swapped with the same far/near logic skyTowers uses.
   - Warm up the kit's materials once during the title-screen warm-up (13-warmup.js pattern / WARMUP.compileObject)
     so the interior-glass shader never compiles mid-flight.
   - Call kit.update(t, nightK) once per frame. No new lights. No per-frame allocations.
4. HOOK-UP in 33g: create the crown district just before skyTowers (so its lots are excluded), call its update in
   the city update(), skip the Seven Spires geometry. Add `?crown=0` to switch back to the old centre for A/B tests.

## Rules
FOUNDATION as always. Stay inside Downtown; do not touch the terrain, rim, zones, streets or other files.
Reality: buildings must face streets, nothing floats or overlaps roads/other buildings.

## Format (STRICT: Steven installs your reply with a script)
- `NEWFILE: gallery-3d/src/33c-crown-district.js` then ONE ```js fence holding the whole new file.
- Changes to existing game files: `FILE: gallery-3d/src/33g-skycity-gemini.js` (or 33t-towers.js), then
  <<<<<<< SEARCH / ======= / >>>>>>> REPLACE blocks, each SEARCH 3-12 lines copied EXACTLY and unique.
- Keep the reply short: no restating the kit, no long explanations. Start with acceptance lines (where each civic
  building went, how many towers/mid-rises/bridges, the Spine height). End with the line END OF ROUND 42.
