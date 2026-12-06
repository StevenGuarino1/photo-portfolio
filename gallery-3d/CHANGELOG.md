# Gallery changelog

Every major change to the 3D gallery, newest first. One entry per change: what it is, who made it
(Claude / Gemini round N / Qwen / an asset pack), where it lives (files, URL switches), and what it replaced.
Small fixes stay in `git log`. **Rule:** whoever installs a change adds its line here in the same commit.

Sources: AI Studio chats are `aistudio.google.com/prompts/<id>`. Gemini prompts and raw replies are in
`for-gemini/<round>/` (PROMPT.md, reply/turnN.md). API rounds (10+) save to `for-gemini/roundN/reply-api/`.
Apply with `python for-gemini/apply_sr.py <reply.md> --dry` first.

## 2026-12-06

- **In progress: Gemini rounds 10 + 11 (via API, `for-gemini/gemini_round.py`).** Round 10: speed for High/Ultra at 4K
  (lower-res volumetrics + upscale, cheaper AA than 8x MSAA, lighter shadows), Auto rebuilt around 60 fps with dynamic
  resolution, FPS counter (F3). Round 11: a real dome structure (steel ribs, nodes, glass panels, catwalks, ring
  beam, gate arch). Rule given: High/Ultra must not look worse.
- **Gemini API runner** (Claude): `for-gemini/gemini_round.py` sends prompt + files, auto-continues cut-off replies,
  dry-runs the result; key in the user env var GEMINI_API_KEY; spend cap `--max-tokens` (1M per round).
  Replaces driving the AI Studio chat in Chrome (Steven: save Claude's usage, code goes to Gemini).
- **Gemini round 9: towers from far away** (chat `1hxx-HCIe06QjVbTMLikNZdOprOTbLjfn`, 2 turns, 17 blocks):
  real-tower distance by tier (medium 280 m, high 900 m, ultra 1700 m) instead of a fixed ~250 m, a cheap mid
  LOD past ~350 m, distance anti-aliasing for thin geometry and window shaders (towers and far boxes).
  `33t-towers.js`, `33g-skycity-gemini.js`.
- **Gemini round 8: real Downtown skyscrapers** (chat `1KR1LTm4xCdIkZiJ3f8sVC9yqQ7GE7yIJ`, 2 turns): new
  `33t-towers.js` (skyTowers: podium / 5 shaft types / crowns, sky bridges, beacons), streamed near you like the kit
  houses, Bayer-dither swap to the old boxes. Style brief: "lightly futuristic, grounded". `?towers=0` = old boxes.
- **Ring ("donut") city test - REJECTED** (Claude): `?hole=1` cut a 550 m open middle so you could see Earth and
  clouds from inside. Steven: "just a ring around the center". Removed the same day. Halo (standing wheel) also
  rejected on paper (upside-down at the top with real gravity). Seeing Earth from inside: still open.
- **Taller Downtown** (Claude, Steven's numbers): base 8-18 storeys (was 5-13), centre towers +25%
  (tallest ~425 m, was ~340 m). Same random sequence, so every other lot is unchanged. `33g` lot heights.
- **Start screen** (Claude): no name, no "Photographs", no title; just an outlined ENTER button; hint text on dark
  panels; background blurred while loading, blur dissolves on Enter; "Loading <room>" chip hidden until Enter.
  `00-head.html`, `10-core.js`.
- **Gemini round 7: Ultra tier** (chat `1H-k5XMd_8mdRvGobsSmxx-H0LDAd1SuD`): opt-in only (settings or
  `?quality=ultra`): 8192 shadows, 8x MSAA, full-res GTAO, 40-step cloud deck. Looks great, ~1-9 fps (-> round 10).
- **Clouds: round-6 swirling deck is the default** (Claude tweak: slab 2300 m, 16 steps, darker bases).
  Gemini round 6b's puffy cumulus kept at `?clouds=puff` (Steven preferred round 6). Tag `clouds-round6`.
- **Gemini round 6: Earth + cloud deck** (chat `1G_Ig0SdLFx_j1CpyEO_-yGgkzr5S7dEv`): readable Earth from 18 km
  (fields, rivers, coast, mountains, towns) and a raymarched cloud deck at 2-3.6 km with shadows.
- **Start screen waits until warm** (Claude): "Getting ready" + gold progress bar; mouse looks without click.
- **Gemini's road-network city is THE city** (Steven: "do whatever you think is better"): `?city=classic` = the old
  grid city (`33-skycity.js`). Old Quarter kit houses ported onto its rect + polygon lots.
- **Gemini round 5: island + Earth** (chat `1DKKcHwAUxRxOpD9zg7yycIHA9gLOVCbC`, first SEARCH/REPLACE round):
  textured floating rock, gallery centred on it, cloud sea, smooth hazy Earth.
- **Old Quarter real houses** (Claude): Quaternius Medieval Village MegaKit (CC0, free Standard pack) packed by
  `kit_pack.py` to `kit/medieval/`; `33k-kithouses.js` builds half-timbered houses, streamed within 120 m
  (`?kit=0` = boxes). Replaced Qwen-made houses (Steven: "look AI made"); Qwen now does street props only.
- **Gemini round 4: gallery on a floating rock** (chat `17ruerr5UDqYbyeAQ4BhSQzKjFdl1mbb0`): `?island=1`, waypoints
  (M) and beams, autopilot targets (N). Last part cut off by a rate limit; our old lobby-audio ending kept.

## 2026-12-05

- **Gemini round 3: Sky City at 18 km** (`CITY_ALT`), clouds and curved Earth below, sky colour by altitude.
- **Gemini rounds 1-2: road-graph city** behind `?city=gemini` (tensor-field streets, 578 blocks, ~3,700 buildings;
  Claude raised the face-walk and split limits). Prompts in `for-gemini/roads-v2/`.
- **Prop lab** (Claude + local Qwen): parts-list prop builder, viewer (`prop-lab/`, `?night=1`), overnight factory
  (`llm/props`). Props are for streets; not in the city yet.

## 2026-12-03 to 12-04 (Claude, unless marked)

- **Gemini's lander** placed beside ours to compare (12-04); our lander became a walk-round ship with cruise (C) and
  autopilot (P).
- **Look-and-feel passes 1-10**: Gate portal and cable bridge, landing pad lights, coupe car with sounds and
  interior, walking people, lit Seven Spires, the city's underside, lander cockpit.
- **City car** (Rapier ray-cast vehicle, F to get in). **Real streets** with kerbs and lane lines.
- **Takram volumetric clouds** in the gallery (high tier). **three.js 0.165 -> 0.187** (needed for Takram).
- **CC0 ambientCG textures** (brick, plaster, concrete, asphalt, grass) on walls and ground.
- **Sky City**: a city in a glass bubble west of the lookout, then full size (3 km, 15 km out), walkable streets,
  8 districts with their own heights, Sky Well, rim road, fly mode (G). Moved to its own file `33-skycity.js`.
- **Lander** to fly to the city (thrust and tilt, cockpit view, landing pad).
- **The lobby on a cliff**: terrain, forest, lake 900 m down, mountains to 42 km, Preetham sky, weather (rain,
  storms, lightning, rainbow), night garden, fire pit, rowboat, dragon, light shafts, rain on glass.

## Before 12-03

- Oct-Nov: the photo rooms and themed rooms (Moor, Apartments, Gathering, Pool, Lighthouse, Overlook, Outside road
  with the race truck, Subway, Nature Train, Drive-in, Range), lobby, dashboard screen. See `git log` for detail.
