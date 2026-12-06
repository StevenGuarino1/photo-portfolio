Round 12: simplify the Sky City dome you built in round 11 (attached: 33d-dome.js, as installed)

The owner's verdict on round 11: the structure "obscures the sky completely" from inside. The dense geodesic frame
and panel mullions must go. He wants something unobtrusive: mostly open sky, but still clearly a built dome when
seen from the lookout / from outside.

New design (keep everything else you built that still fits: the glass shader look, fresnel/glint, far-layer uFarK
behaviour, uDoor gate hole + gate portal, ring beam at the base, night lighting, LODs, DoubleSide):
1. Remove: the geodesic/diagrid members, node hubs, secondary members, per-panel mullions/panel grid lines,
   catwalk rings and gantries.
2. Keep/add, all painted dark iron/steel (#3a4048-ish), matte with a little sheen:
   - The base ring beam (keep).
   - A CROWN RING at the top: a solid ring around the apex, about 1/6 of the dome radius across (an oculus look;
     the glass continues inside it).
   - TWO IRON BANDS running horizontally around the dome (latitude rings) at about 35% and 70% of the dome height.
     Chunky enough to read from 15 km away (a few metres deep), with small evenly spaced rivet/bolt bumps or
     plates only as a near-LOD detail.
   - 10 THIN RIBS (meridians) from the crown ring down to the base ring, much thinner than the bands.
   - Aircraft warning lights on the crown ring; soft lights along the two bands at night.
3. The glass between them: plain, very clear, only fresnel and sun glint (no visible grid), so the sky, Earth haze and
   clouds read through it. Slight darkening near the base is fine.
4. MOST IMPORTANT VIEW = FROM THE GROUND (owner: "it has to read good from the ground"). Standing in the streets
   (eye 1.7 m, the dome ~1.5 km above, edges 200 m to 1.5 km away), looking up and out: the bands and crown must
   read as heavy, real iron overhead (clear silhouette against bright sky, visible thickness/underside, a little
   perspective depth, not hairlines), ribs as fine but visible lines, and the sky must clearly dominate. At night
   the band and crown lights should trace the dome's shape from the ground. Check sizes for that viewing distance.
5. Must stay cheap (a few draw calls) and alias-free at 4K (thin ribs: fade or shader-line at distance).

Reply format: only SEARCH/REPLACE blocks against the attached 33d-dome.js, many SMALL ones (or, if it is simpler
because most of the file changes, send the whole new 33d-dome.js as `FILE: 33d-dome.js (NEW)` + one ```js block;
keep the same exported function name and signature so 33g-skycity-gemini.js needs no change).
GLSL #include/#define on their own lines. If you run long, stop at a block boundary and write CONTINUED.
End with a short summary, then END OF ROUND 12.
