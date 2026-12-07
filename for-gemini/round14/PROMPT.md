Round 14: turn the Well Tower into a real luxury apartment building (attached: 33w-skywell.js, your round 13, as installed)

Owner's feedback: "It's good, but it sticks out like a sore thumb. I like where it is and that it faces the city - keep
that. Make it a general apartment building where I happen to have the best room: not the only building, not the only
room - various apartments, and mine is a very nice luxury apartment. It can be larger, significant."

The game now STARTS in the apartment (33g reads C.skyWell.tower = { u, v, y, a } and spawns 12 m in from the tower
centre toward the well at floor height y). Keep `tower` with the same meaning (u, v = where the apartment is,
y = its floor height in m, a = orientation), or update it consistently so the start still lands inside the apartment.

Please:
1. The building: same spot and orientation on the well rim, but a believable high-end residential tower that fits the
   district (same materials/palette family as its neighbours and the Downtown towers: glass, pale stone/concrete,
   warm timber accents; lightly futuristic, grounded). Balconies/terraces on many floors, varied window lighting,
   a few neighbouring residential buildings around it on the rim (so it reads as a residential cluster, not a lone
   landmark), and a proper ground lobby with the elevator.
2. Other apartments: the floors above and below are visibly lived in from outside (lit rooms with simple interiors
   behind the glass - furniture silhouettes, curtains, plants, people now and then - cheap: shader/parallax interiors
   or simple instanced props; not walkable). From the owner's balcony you should see neighbours' balconies nearby.
3. The owner's apartment: the best one - a high-floor luxury residence, larger than now (roughly 250-350 m2), with a
   double-height living room facing the well/city, open kitchen with island, dining table, a lounge with a big sofa,
   a bedroom and a study/office corner, a few art frames on the walls, rugs, warm lamps, plants, and a large terrace
   with the glass-floor section looking straight down into the well. Walkable everywhere inside, with collision.
   Night: warm interior lighting; day: bright and airy. Keep the elevator door to the lobby (E), as now.
4. Keep the view: from the living room and terrace you must still see into the well, through it to the clouds/Earth,
   and out over the city under the dome.
5. Performance: instancing/merged geometry, LOD for the other apartments' interiors, shared materials, farLayer + kU.

Reply format: only SEARCH/REPLACE blocks against the attached 33w-skywell.js, many SMALL ones; or if most of the
file changes, send the whole new file as `FILE: 33w-skywell.js (NEW)` + one ```js block (same exported function name
and signature, so 33g needs no change). GLSL #include/#define on their own lines. If you run long, stop at a block
boundary and write CONTINUED. End with a short summary, then END OF ROUND 14.
