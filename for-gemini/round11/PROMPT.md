Round 11: a real, believable structure for the Sky City dome (three.js 0.187; your road-network city 33g)

Attached below as text: 33g-skycity-gemini.js. The dome is in the "Geodesic Dome & Pad Beacon" section: a
hemisphere SphereGeometry(C.R - 3) (C.R = 1500 m, so ~3 km across, ~1.5 km tall) with a ShaderMaterial that
draws thin lat/long "lines()" webbing, fresnel and a sun glint, a hole for the landing-pad gate (uDoor), and
vertices scaled by uFarK (the far-layer trick: positions are cameraPosition + (w - cameraPosition) / uFarK).

The owner: "that webbing looks like a placeholder. I want to role-play that we're actually inside a dome. Real
stuff - maybe iron and rivets, but I don't know if that makes sense for such a large structure. Whatever it is,
make it make sense."

What I'd like: an engineered megastructure you can believe, seen from the streets, the rim, the towers' tops and
from outside/far away. Think real large-span glazed domes scaled up: a steel/composite geodesic or diagrid space
frame (Montreal Biosphere, Eden Project, big airport/stadium roofs), deep enough to read at this scale:
- Primary ribs (big trusses / box members) on a geodesic (icosahedral) or diagrid layout, secondary members
  between them, node hubs where members meet (bolted/welded cast nodes, not rivets at this size).
- Glazing: large panels (glass or ETFE cushions) with slim mullions inside each cell; slight variation in tint
  and reflection per panel so it isn't uniform; subtle dirt/streaks near the bottom; panels catch the sun.
- Maintenance details that sell the scale: catwalk rings on a few levels with small lights, a few service gantries,
  aircraft warning lights near the top, light fixtures along primary ribs that glow at night.
- The base: a proper ring beam where the dome meets the city edge, and the existing gate opening framed by a
  heavy arch/portal instead of a plain hole.
- It must still be mostly transparent: the sky, Earth haze and clouds must read clearly through it; members
  darker/heavier near the base, lighter toward the top.

Constraints:
- Cheap: one or a few draw calls. A good approach: keep the glass as the shader (procedural panel grid on the
  sphere with correct anti-aliasing via fwidth, no shimmer at 4K), and draw the structural members as instanced or
  merged geometry with 2 LODs (real 3D members near you, shader lines far away / at grazing angles). Your call.
- Keep the uFarK far-layer behaviour, the uDoor gate hole, uNight / uSun, and DoubleSide viewing (inside and
  outside). Night: rib lights and catwalk lights glow softly; day: steel reads as painted light-grey/white steel.
- IMPORTANT: 30-lobby.js (not attached) patches the dome shader after build with these exact string replaces;
  if you change those lines, also give me a SEARCH/REPLACE for 30-lobby.js removing this block, so it can't
  silently fail:

      if (C.domeM?.fragmentShader) {
        C.domeM.fragmentShader = C.domeM.fragmentShader
          .replace("g * (0.35 + uNight * 0.15)", "g * (0.20 + uNight * 0.10)")
          .replace("g * (0.8 - 0.6 * uNight)", "g * (0.34 - 0.18 * uNight)");
        C.domeM.needsUpdate = true;
      }

Reply format (important; the file is big and your output is limited):
- Only SEARCH/REPLACE blocks, many SMALL ones (each SEARCH just a few lines, enough to be unique). A NEW file may be
  sent whole as `FILE: name.js (NEW)` + one ```js block (e.g. 33d-dome.js with a function the city calls).

  FILE: 33g-skycity-gemini.js
  <<<<<<< SEARCH
  (exact lines from the attached file)
  =======
  (the new lines)
  >>>>>>> REPLACE

- SEARCH text must match exactly (same indentation); a script applies it. GLSL #include/#define on their own lines.
- If you run long, stop at a block boundary and write CONTINUED.
- End with a short summary, then END OF ROUND 11.
