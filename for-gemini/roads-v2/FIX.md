Round 2 is in and runs (no errors, builds in ~0.8 s). The backbone is great: the curving arterials,
ring boulevards, border boulevards and squares read beautifully from the air. But the minor streets
failed. Attached: map-gemini-v2.png (your plan canvas as it renders now). Numbers from the live build:

- C.roads: 3093 nodes, 2827 edges. Node degrees: 799 dead ends (degree 1), 2072 degree 2, only 178
  T-junctions and 43 crossings. So the collector/local/alley streamlines are mostly short isolated dashes
  floating inside the blocks (you can see them on the map) instead of streets that run from road to road.
- Because of that, the face extraction found only 18 blocks. (I also had to raise your face-walk limit
  from 56 to 900 steps and the max face area from 95,000 to 600,000 m2, and the lot split depth from 5 to
  10, or it found 3 blocks and 22 lots; now 559 lots. Keep those raised.)

Please fix the street tracing so the minor streets form a real connected grid inside each block:
1. Streamlines should keep going until they hit another road, then end ON it (T-junction). Only the
   Old Quarter alleys and a few residential lanes may end as dead ends (aim for under 10% dead ends).
2. Seed them from the arterials/collectors and trace both directions; the separation test must not
   kill a street just because it starts next to the road it grew from (skip the parent segment and
   anything within ~1.5 steps of the start).
3. Drop stubs shorter than ~60 m that don't connect at both ends.
4. Then the blocks: target roughly 400-900 faces across the city (small in the Old Quarter, big in the
   Works/Harbour), each split into lots, so the city is full of buildings again.
5. Print to the console on build: node degree counts, number of faces, lots, polyLots, and build time,
   so I can check it.

Send only the changed functions or the full 33g file in parts (max 800 lines, "--- END OF PART n of N ---",
stop after each part until I say "continue").
