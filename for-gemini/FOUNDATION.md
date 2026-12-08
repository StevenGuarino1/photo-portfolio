# SKY CITY v2 - FOUNDATION (put this at the top of EVERY city v2 prompt)

You are adding one piece to a long-running project. Everything you write must slot into the foundation below
and still be usable months from now. Do not redesign what is locked here. If something here blocks your task,
say so at the top of your reply instead of working around it.

## The world (story, locked)
- Year ~2200. Earth below is ruined. Sky City is a floating domed refuge and a living MEMORY of today's cities.
- ~1 million people. ~250,000 wealthy live on the SURFACE (relaxed, secure, a real-city feel, not crammed).
  ~750,000 live in the RIM (the thick outer wall) and underground. The class split is the heart of the story.
- Vertical layers, top to bottom: dome | surface | service deck (metro, 2 mega malls, cistern, nightlife) |
  farm halls | industry | engines. The rim wraps all layers; rim homes face inward.
- The surface is NOT solid ground to infinity: it is a deck with floors underneath. Never build anything that
  assumes otherwise (e.g. lakes, the Sky Well and deep foundations must leave room for the layers below).
- Transport: small velomobile carts and small e-shuttles on narrow lanes, a metro on the service deck, lifts
  between layers (checkpoint only on the way UP to the surface). No normal cars. No hover plates anywhere.
- Look: today's cities, made a touch sharper and more futuristic; must read well up close AND from 5+ km away.
  ~45% of the surface is nature (forest valleys, a lake, parks, farms, grow towers).

## Size and coordinates (locked)
- Dome radius R = 6000 m (12 km across). One flat section, one divot, ridges with switchbacks, the Sky Well.
- Units = metres. Ground plane (u, v) from the city centre; +u points toward the Gate; y is up.
- `landscape-lab/sky-terrain.js` is the ONE source of ground truth: `SkyTerrain.make({ R, seed })` gives
  `height(u,v)`, `zone(u,v)`, the Sky Well shape, the viewpoints and stats. It is pure data (no three.js, no DOM).
  Everything you build asks it where the ground is and which zone a point is in. Never copy or re-invent terrain.

## Code rules (locked)
1. NEVER hard-code a distance or height that depends on the city's size. Scale it from R (`S = R / 3750` inside
   the terrain module) or ask the terrain module. (Lesson: going from 7.5 km to 12 km broke every fixed number:
   building caps, lake bounds, colour heights, the camera's far plane.)
2. One system = one file. Keep data/logic (pure JS, testable, seeded, deterministic) apart from drawing (three.js).
3. New systems are first proven on their own lab page (like `landscape-lab/`), then merged into the main build.
4. Reply with SEARCH/REPLACE blocks or whole NEW files only. Never rewrite the whole city. Touch only the files
   you were given.
5. Same seed = same city, every time. No Math.random() in placement; use the seeded generators.

## Performance gate (every round)
- Target 60+ fps on Steven's PC (RTX-class GPU). The 12 km terrain lab runs ~85-100 fps with ~80k boxes, 2M tris.
- No new freezes: no frame over 50 ms while flying. Build heavy things in chunks, not all on one frame.
- Use instancing and merged geometry; far things get cheaper versions (LOD). Report tris + draw calls added.

## Every reply must start with
1. The ACCEPTANCE CHECK from the prompt, with how your change meets each line.
2. Anything in this foundation your change conflicts with or would need changed later.
