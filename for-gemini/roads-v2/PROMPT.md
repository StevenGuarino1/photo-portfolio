Round 2: the road network. Your city runs (it's in, behind ?city=gemini), but seen from above it's just
grids broken into portions. Attached: map-gemini-v1.png (yours) and map-claude-current.png (the old one).
White = building blocks, grey = roads, red dot = the landing pad. Both have the same problem:

- Every district is one stamped grid of identical rectangles, rotated, then cut into a pie slice.
- The districts are islands with wide empty strips between them; streets don't carry through.
- No road hierarchy you can feel, no curves, no diagonals, no T-junctions, no dead ends, no odd blocks.

I want it to look like a real city from the air. Please replace the layout with a procedural road
network, done the way games and CityEngine do it:

1. Road graph first, buildings second. Generate a planar graph of roads (nodes + edges, each edge with a
   class and width), then make blocks from its faces, then lots, then buildings.
2. Use a tensor-field street generator (Chen et al. 2008, "Interactive Procedural Street Modeling", as in
   probabletrain's MapGenerator) or a Parish & Muller style growth model. Tensor field ideas: grid fields
   at a few angles near districts, radial fields around the landmarks, a field that runs parallel to the
   rim near the edge, plus low-frequency noise so streets bend. Trace streamlines with separation
   distances per tier, join dangling ends to the nearest road, intersect everything into one graph.
3. Hierarchy (approx. widths): the Rim Skyway (keep it), 3-5 curving arterials (~24 m) that start at the
   Gate and reach the core and the far side, collector roads (~14 m), local streets (~9 m), alleys and
   lanes (~5 m) in the Old Quarter. Arterials should be continuous and readable from the air.
4. Blocks = faces of the graph, so they come in every shape (triangles where grids meet, curved blocks
   along the radial streets). Lots by recursive oriented-bounding-box splitting, every lot touching a
   street. Buildings fill lots: extruded footprints or boxes fitted to the lot. Keep parks, plazas and
   some empty lots.
5. Neighbourhoods, not grids. From above it should read like old Paris, Kyoto or an Italian hill town,
   not a US grid:
   - Every neighbourhood has a heart: a small square, a high street or a local landmark, with streets
     bending toward it.
   - Streets wander: they follow the hills, curve round landmarks, and have T-junctions, dead ends,
     little lanes and odd triangle plots.
   - Mixed scales: walking from a big avenue into smaller streets, then into tiny quiet alleys.
   - Keep clear borders between districts, but make each border a real thing: a boulevard, a canal,
     a park strip or tree line, an old wall or a rail line. Never an empty gap. Streets inside each
     district join onto the border road, so the whole city is one connected network.
6. Each district should feel different: Downtown a dense, slightly curved grid of big blocks; the Old
   Quarter organic and twisting with tiny blocks; the Terraces following the hill contours; the Harbour
   and Works long and industrial; Museum Park curving drives.

Keep these fixed (all in the city frame u, v; they are in C.layout in your file):
- The Gate and landing pad on the +u side (pad at u = C.R + 118, v = 0), the ramp and bridge in.
- Seven Spires at the centre with its plaza (r 190).
- Sky Well at (-546, 873), r 160. Engine Core bowl at (-468, -599), r 120-420.
- Clock Tower hill at (-891, 125). Garden Tower at (-1148, 351). Photo Museum at (1009, -788).
- Harbour pads at about v = -1160. Old hill at (485, 875). The canal polyline. The rim ring (r 1422-1438).

Technical:
- Deterministic (seeded RNG), generated at load in under ~300 ms, same files and entry points as before.
- Put the graph in C.roads = { nodes: [[u, v], ...], edges: [[a, b, width, class], ...] } and build the
  street surfaces, lane lines, kerbs, streetTris, lamps and trees from it.
- Update 34-citycar.js so the car drives on the new roads (ground, kerbs, colliders from C.roads), and the
  traffic and walkers follow the graph.
- Draw the graph into C.plan.cv (top-down: roads by class, blocks, landmarks) so I can check it.
- Keep it fast: instancing and merged geometry, as now.

IMPORTANT, your last answer was cut off at 1000 lines: send the code in numbered parts of at most 800
lines each, every part ending with "--- END OF PART n of N ---", and stop after each part until I say
"continue". Complete files only, no "rest unchanged" gaps.
