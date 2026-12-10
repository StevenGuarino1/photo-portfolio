# Rim notes (Steven, 2026-12-09, talk only, not a plan yet)

## Names (12-10: plain, functional names, nothing cheesy; Claude proposes, Steven picks)
- Rim Homes = the wall of homes. Edgewalk = the walkway at its foot. Veil = the lower glass over the Edgewalk.
- Dome ribs = the 10 iron meridians (crown to Edgewalk). Dome rings = any horizontal iron hoops.
- Sky streets = the open garden floors 11/21/31. Rim Shops = the bottom 3 floors. Hobby halls = third spaces
  (VR dome, workshops). Your apartment = the player home in each district.

## Open, in order (12-10)
1. SOON: dome strength. Down on the Edgewalk you can stand mid-bay and see no rib, just glass: it doesn't read as
   strong. Add 2 dome rings (horizontal iron across) and/or more ribs, still keeping the view mostly clear.
   (33d-dome.js already has 2 flanged bands behind ?hoops=1: try those first.)
2. Rim Homes cleanup BEFORE balconies: head-on, the facade reads as random blue/green noise; black frames around
   windows look like they go out to the balcony but cut through the rooms (near balcony geometry vs the round-A
   window layout). Everything must make sense up close.
3a. SEE THE EARTH from the Edgewalk (Steven 12-10: "the whole idea of this floating city is you can see the world
   below"). Under the Edgewalk the structure sits 30 m back (industry band at RG), so the view down is open at the
   glass; mid-walkway the deck edge hides it. Plan: outer 4-6 m of the Edgewalk = glass floor; the Veil wraps UNDER
   that strip (no hard edge, no iron line); keep the light blue bands near the glass foot (Steven likes them); a
   slim low glass curb marks solid-to-glass. Later maybe lookout bays poking past the Veil. Same round as item 3.
3. Gemini (promenade/Rim Shops round): the bright white strip low on the Veil at night, and the gap at the old
   ring (dome glass R = RG+43.5 meets the Veil top at RG+45: a 1.5 m step; the rib extensions have the same kink).
4. Rule: never too bright (Steven 12-10). Calm glows everywhere.
5. LIFE (Steven 12-10): a good amount of people bustling; simplified figures are fine. Edgewalk = real two-way flow,
   groups, window-shopping, busier evenings; sky streets/courts lighter; balconies 3-15%. Up close readable figures,
   far = moving dots. No loose dogs on the street. Own "life" round after balconies. Existing system: rim walkers
   (420 walking + 600 standing, vertex-shader) in 33r-rim.js.
6. RIM CUTOUTS (replaces the 15 identical rotundas, Steven 12-10): uneven, neighbourhood-first mix (~150-240 m deep,
   leaving the upper city surface untouched; everyday rim life only — schools, rec, malls, hobby halls, no offices/govt):
   - **Mall Canyon #1 — South Market INSTALLED (12-10)**: between Fin 29 & Fin 30 (`a = 29.5 * FIN_STEP`), stepped V-funnel
     opening 190 m -> 216 m -> 234 m wide curving 225 m back to an arched Rim Tram Station (2 live animated 3-car trams
     gliding across to tunnels heading inward to central underground malls). Futuristic Mediterranean x Singapore Garden
     blend: **10 full mall & eatery floors (33 m, 1/3 up the 99 m wall)** with 16 calm backlit shop signs, 4 nine-flight
     glass escalators, mid-canyon circular Reflecting Water Pavilion (floating travertine island, dual oak footbridges,
     bronze-and-glass oculus canopy with a hero garden tree rising through it), 6 raised oak dining terraces with
     cantilevered shade petals, table lamps & seated diners, 2 outer floating-wing food pavilions, real Rim Homes rooms &
     balconies on floors 10-29, 2 mouth sky-bridges + 3 arched footbridges, swaying trees & organic cascading vines,
     animated water shimmer, strolling crowd, and 4 slow-drifting high micro-drones. Walkable (`cutoutFloorAt` / `cutouts`).
   - NEXT cutouts (one type per round): 2nd Mall Canyon, Terraced Rec Parks (×2), School & Sports Commons (×2),
     and Small Neighbourhood Coves (×5, uneven spacing: night bazaar, hobby/VR hall, quiet clinic garden).
   - The black top band above the homes = future high-end homes. The small 3-floor plazas at each lift core stay as shop
     placeholders. Check shots: `gallery-3d/canyon_shots.py TAG [tier]`.

## Dome over the rim
- REMOVE the fins. They break the long view down the curving wall of homes; that sweep is the whole point.
- Redo the iron ribs. Keep them (they break up the dome and add depth), maybe a bit more of them.
  Not a "pinwheel hat". Ideas: lower the top compression ring, or add 1-2 more horizontal rings so the
  load reads as spread across the whole dome. Obstruction budget: 2-3x today's, no more. Needs tuning by eye.
- Glass doesn't read as glass (flat). Needs reflection, faint tint, edge/fresnel brightening, dirt/streaks
  near ribs, maybe visible mullions/panel seams. Check on Ultra too.

## Homes on the rim wall (to flesh out)
- Round A/B from projects.md still stand (rooms behind glass, balconies, night lights; promenade + shops).
- CORE RULE (Steven 12-09): visual storytelling through props and environment is the driving force of the
  whole game, not a layer on top. Every layout leaves room for it. Life density must be very high and varied
  (dogs in apartments, not loose on streets; people doing real things).
- Player apartment: big, decorated over time, great view; separate Gemini prompt.
- MOTION RULE (12-09): everywhere you look something moves gently, at layered speeds (slow/medium/
  rare quick), never in sync, driven by one shared breeze. Calm, not busy. Every prop round reuses it.
- Detail rule: never strip detail; up close rich, from far the silhouette must still read.
- Prompt split: 1 dome rework, 2 wall of homes (rooms/balconies/variety), 3 promenade layout + shop
  shells, 4 third spaces (deep hobbies: VR dome, workshops, studios, gym/climbing, music, gardens, classes),
  5 life & props density pass (people/pets/clutter, storytelling vignettes), 6 lobby + glass lift,
  7 apartment. Keep each small.
- Player apartment: one in each zone/district, later. Enter through the wall, ride an elevator/lift up,
  should feel interesting, pretty, lived-in. Must fit the rim's look.
