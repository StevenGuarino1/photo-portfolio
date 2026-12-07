Round 15: 3D look test for a new flyer - models only, on a standalone viewer page (no flight code yet)

Project: a three.js 0.187 web gallery (ES modules via an import map from esm.sh / unpkg is fine). The owner wants to
judge the in-game look of a new personal flyer BEFORE any flight code is written.

Deliver ONE new self-contained file: `FILE: wedge-lab.html (NEW)` - a page with OrbitControls, a ground disc, soft sky
light + sun with shadows, and buttons to switch between 3 variants (A/B/C) and toggle "boosters attached", "landing legs
down/up", "day/night". All geometry procedural (no external models/textures; canvas textures are fine). Export the model
builder as a plain function `buildWedge(variant, opts)` returning a THREE.Group, written so it can later be pasted into
the game unchanged (no page globals inside it, one shared material set, merged geometry where sensible, < 60k triangles).

The flyer - "the Wedge": a small 1-2 person lifting-body mini shuttle, ~9 m long, Outer Wilds spirit: hand-built and
functional, everything visible and with a job. Must have: riveted cream/off-white hull panels with a couple of
mismatched patch panels; an exposed cylindrical fuel tank strapped on top with metal bands; small four-nozzle RCS
thruster clusters at nose and tail corners; a whip antenna with an orange tip light; three sturdy landing legs with
pads (animated fold); a dark ceramic heat-shield belly; a framed cockpit window at the front (visible seat + dash
inside); a small tail fin; one main engine bell at the rear with a glowing throat. Warm, slightly worn, lovable - not
military, not sleek sci-fi. Variants: A = chunky/rounded, B = flatter and wider lifting body, C = taller with a
bigger canopy. Same parts, different proportions.

Boosters: two orange cylindrical boosters (~7 m long), one on each side, held by heavy hinged clamp arms that swing
out from the hull (animate the clamp closing when "boosters attached" is toggled), with their own engine bells,
hazard stripes and a few exposed pipes/valves.

Lighting/materials must look good in a real-time WebGL scene (MeshStandardMaterial, modest roughness/metalness, a
little edge wear via vertex colours or a canvas texture). Night toggle: cockpit glow, nav lights (red/green), antenna
light, engine throat glow.

Reply: just the one file in a ```html block after `FILE: wedge-lab.html (NEW)`, then a short summary and the line
END OF ROUND 15. If you run long, stop and write CONTINUED.
