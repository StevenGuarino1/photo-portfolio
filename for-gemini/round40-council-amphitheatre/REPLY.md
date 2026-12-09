# Round 40 reply (Gemini, 12-09) - installed

Gemini replaced councilHall() with the Council Amphitheatre + Lantern:
12-tier stone-and-timber bowl (~79 m across, 13.2 m rise), 5 aisles, open forum + speaker's platform,
curved interior-mapped glass chamber under the bowl, top rim promenade with glass rail + 8 trees,
circular lantern (12.4 m wide, 8 m tall) on the back rim, new matLantern (emissive only, no lights).
Near 6 draw calls / ~14k tris, far 2 / ~1.4k. Lab entry renamed, Street Eye stands in the forum.

Claude's tweak on install: lantern night glow 1.55 -> 2.6 and top ring texture to white (was too soft at night).
Check: kit.report clips [] ; 120 fps at 1600x900 and 4K. Shots in shots/ (gitignored),
contact sheet design/refs/crown-kit-r40-council.png. Full code is in crown-lab/crown-kit.js.
