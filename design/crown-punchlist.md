# Crown punch list (Steven's notes; each round takes the top open items)

Names: Control Centre, Council Hall, Lift Hub, Hospital, Spine, Needle (tower A), Lattice (tower B),
Stack (tower C, hung blocks), Bridge (sky bridge), Mid-rise.

## Round 39: look + clipping (done 12-09; clipping 0 by the kit's own check)
- [x] Day glass back toward round 36 (light, see into rooms); night stays as round 38; day glass as settings
- [x] Remove the black bands on each floor (window texture: back to round 36 style)
- [x] Lattice: garden ceiling colour -> light stone, not wood
- [x] One plantTree() that checks headroom + room around; too small -> smaller tree -> shrub -> nothing
- [x] Fix all tree clipping (Control Centre, Council Hall roof, Lattice, Stack, everywhere)
- [x] Stack: bigger gaps between blocks (trees need height)
- [x] Council Hall: glass lantern clipping through the roof
- [x] Bridge: looks poor from above (path colour)
- [x] Self-check: kit reports clipping/clearance failures; lab shows the count (must be 0)

## Round 40: council hall redesign (done 12-09; clipping 0, 120 fps at 4K)
- [x] Amphitheatre (public seating stair facing the city, chamber under it behind glass) + small circular glowing lantern on the top rim (landmark at night)
- Later, maybe: lantern's bright top ring is hidden under its roof overhang; tiered shrubs are small lumps

## Round 41: structure (done 12-09; Spine fixed by Claude after: big misting fans, clear materials)
- [ ] Spine = the dome's tent pole (holds the dome crown) + air ducts, power/data trunks, water; fans at the top
- [ ] Sky-garden core = lift core (lift doors, lobby strip, exit door per floor); reusable liftCore()

## Round 42: CROWN LAYOUT IN THE GAME (prompt ready 12-09; Steven: get the world moving first)
- [ ] Crown district placed in the real game (33c-crown-district.js), Spine replaces Seven Spires, streamed near versions

## Round 43: fill
- [ ] Room furniture sets per building type: homes, offices, civic, hospital, control room
- [ ] Patio set (grill, tables, shade sail, benches, planters, fountain); reusable patioSet()

## Round 44: props system
- [ ] Dense props everywhere, instanced, streamed within ~150-300 m of the player; flyers see none up high

## Then
- [ ] Split crown-kit.js into a shared style library + one file per building (before it gets too big for Gemini)
- [ ] Style page (STYLE.md) + district settings cards; district rounds may not edit the library
- [ ] Crown layout (doors facing streets; full-district cost check at 4K)
- [ ] Judge final colours in the game's lighting, not only the lab's

## Approved (frozen with reference shots)
(none yet)

## Redesign wishlist (Steven, later; one building per round, after rounds 41-43)
- (add a line whenever a building bugs you)
- Lattice sky garden: big bare timber floor, needs benches/planters (props round)
