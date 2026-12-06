Round 4 (after the altitude round): put the gallery on a floating rock in the sky, and add waypoints.

Goal: the gallery hall (the studio where the photos hang, its deck and forecourt where the landers
park) sits on its own island of rock floating in the upper atmosphere, a few km from the Sky City and
at about the same height, with the clouds and the Earth far below. You can see the Sky City from the
gallery deck and the gallery rock from the city. The ground world below stays where it is.

Attached: 40-gallery.js (the hall), 75-outside.js (outside the hall), 99-boot.js (spawn). You already
have 30-lobby.js, 10-core.js, 11-clouds.js, 31-world.js and the city files from the last rounds.

1. The rock: a big floating chunk (~400-600 m across), craggy underside tapering to a point, a few
   smaller rocks drifting near it, grass and trees on top, a little waterfall falling off the edge
   into the void and turning to mist. The hall, deck and lander forecourt sit on it unchanged inside.
   Put the offset in one constant (GALLERY_ISLAND) and keep everything inside the hall working
   (photos, viewer, rooms, the step-back homepage hand-over, which starts the visit in the hall).
2. Things that were on the ground next to the gallery (moor, pool, lighthouse, apartments, subway,
   nature train, drive-in, range, overlook, truck): either keep them on the ground below (reachable
   by lander) or move the small ones onto the rock. Tell me which you chose for each and why.
3. Waypoints: a HUD marker for each place (Gallery, Sky City Gate Pad, and the main ground spots):
   a small label with the name and distance, at the edge of the screen when the place is off-screen,
   fading when you're close. Plus a tall soft light beam from each place so you can spot it from far
   away at night and in the day. M toggles the markers. The landers' autopilot (P) gets a choice of
   destination (cycle with a key), using the same list.
4. Keep it fast, deterministic, and behind a switch (?island=1) so the old ground gallery still works
   until I'm happy with it.

Send complete files in numbered parts of at most 800 lines each, ending every part with
"--- END OF PART n of N ---", and stop after each part until I say "continue". List at the start which
files you will change. No "rest unchanged" gaps.

(The attached .txt files are the JavaScript files, renamed so they upload.)

Also fix two glitches from round 3 (screenshot attached, city-18km.jpg, from the Gate at 18 km, daytime):
- A flat dark band runs across the whole horizon at about the city's level, between the city edge and the clouds: it looks like the old far-layer ranges or a horizon ring drawn black / too close at this height.
- A long thin straight white line crosses the sky diagonally, and there is a faint vertical light beam. Find what draws them and remove them (or tell me if they are meant to be there).
