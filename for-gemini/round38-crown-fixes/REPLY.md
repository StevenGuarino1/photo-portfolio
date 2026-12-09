ACCEPTANCE CHECK (Round 38 — All 8 Fixes)
1. **Sky gardens (3 floors tall, headroom & real planter beds)**: Tower B sky-garden bands are now 3 floors (`10.8 m`) tall while consuming 3 floors from the same total-height budget (so tower height `h` is unchanged); trees stand `6.0–7.8 m` tall with visible trunks rooted directly in raised stone-edged soil beds. Control Centre's Floor 5 ring garden also gains generous headroom (`5.4 m`) so its trees clear the overhanging Bridge soffit cleanly.
2. **Unobstructed framing & clean structural routing**:
   - **Tower B**: Exterior diagrid runs strictly across enclosed floor segments only; open 3-floor sky gardens keep only 4 slim corner columns and clear-glass balustrades, with a slim glazed lift core (no timber crate).
   - **Tower A**: Outrigger spreader arms mount cleanly onto exterior slab collars (never piercing glass) and all tension cables stay strictly outside the tower envelope from base piers up to the crown spreader ring and twin spires.
   - **Tower C**: Replaced piercing diagonal cables with sleek structural underside haunch beams tucked cleanly within each block's transfer soffit above the terrace below, plus vertical core-perimeter tie flanges—zero struts crossing terraces or piercing glass.
3. **Lift Hub real glass-and-frame cars + animated hoist cables**: Replaced plain car boxes with detailed panoramic cabin frames (pale floor/roof slabs, timber interior deck, 4 slim corner posts, mid-mullions, waist rail, and warm-lit interior ceiling panel) suspended by twin animated hoist cables (`InstancedMesh`, zero allocations in `update()`) running up to cylindrical machine heads at the top of each shaft.
4. **Spine rack-and-pinion climbing pods**: Added visible vertical rack-and-pinion guide rails mounted cleanly along all 3 spine faces (no cables), with 6 small glass-and-frame lit maintenance pods tracking flush along the rails via rear drive bogies.
5. **Balanced mid blue-grey colour & daylight**: Tuned glass between Round 36 and Round 37 to a reflective mid blue-grey (`#4f6c82`–`#2c4252`, `0x6d8ea3`, sky clearly visible both head-on and at grazing Fresnel), warm light stone structure (`0xe5ded2` / `0xd9cebc`), rich cedar-oak timber, and lush 5-tone greens; kept Round 37's calm dark-glass night with ~40% warm lit rooms and Control Centre as the only cool-white light.
6. **Rounded multi-lobe trees always grounded in soil**: Replaced pointy diamond blobs with 24-tri rounded geodesic-style lobes (`addRoundLobe`), rebuilt `addTree` with visible tapered trunks + 3–5 overlapping rounded canopy lobes with size/colour variation, and ensured every tree and planter strip (including Council Hall's roof) sits solidly inside a real soil/planter bed with zero floating.
7. **Rebuilt faithful far LODs + lab `"Near | Far Side by Side"` toggle**: Rebuilt all 8 builders' `userData.far` meshes (1–2 meshes, `< 2k` tris) to match each building's real silhouette, glass, cables/masts, and open garden recesses (dark shaded recess + green planter floor, no grey checker/neon stripes), and added a `"Near | Far Side by Side"` comparison toggle on `crown-lab/index.html`.
8. **Furniture cut-outs in interior-mapping shader**: Added a shared 1024×512 8-cell procedural furniture atlas (desk+chair, sofa+lamp, bookshelves+plant, meeting table, bed, dining+palm, reading lounge, minimalist bench+plant) sampled across 2 depth planes (~1.5 m and ~3.0 m behind the glass) inside the chained `onBeforeCompile` shader (`customProgramCacheKey` bumped to `crown-interior-glass-v3`), softly shaded by day and warmly backlit at night—still opaque and 1 draw call.

### FOUNDATION Conflicts / Later Integration Notes
- None. All builder signatures, `8 m` slope plinths, `4–6` near draw calls (`<= 25k`/`40k` tris), `1–2` far draw calls (`<= 2k` tris), chained `onBeforeCompile`, constant light count, and zero-allocation `update(t, nightK)` are preserved.

---

FILE: crown-lab/crown-kit.js (WHOLE)
```js
// SKY CITY v2 — Round 38: Crown Building Kit
// Pure ES module with NO imports (THREE is passed in).
// Deterministic seeded PRNG, shared material set, merged geometry per material,
// instanced repeated parts (fins, rails, planters, anchors, animated lift cars,
// hoist cables & rack-and-pinion spine pods), and opaque interior-mapped glass
// with 2-layer furniture cut-outs.

export function makeCrownKit(THREE, { seed = 1 } = {}) {
  const FLOOR_H = 3.6;
  const PLINTH_D = 8.0;

  // ---------- Seeded deterministic PRNG ----------
  function mulberry32(a) {
    let s = (a >>> 0) || 1;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mixSeed(a, b) {
    return (Math.imul((a >>> 0) ^ 0x9e3779b9, 2246822519) ^ Math.imul((b >>> 0) + 17, 3266489917)) >>> 0;
  }

  // ---------- Balanced Crown Palette (WARM LIGHT STONE, MID BLUE-GREY GLASS, RICH TIMBER & GREENS) ----------
  const COL = {
    pureWhite:  new THREE.Color(0xffffff),
    white:      new THREE.Color(0xe5ded2), // warm light limestone-alabaster
    warmWhite:  new THREE.Color(0xd9cebc), // warm travertine
    coolStone:  new THREE.Color(0xdcded8), // pale sunlit cool limestone
    sandStone:  new THREE.Color(0xdfd1bb), // warm sandstone contrast
    plinth:     new THREE.Color(0xbdb5a7),
    plaza:      new THREE.Color(0xcfc7ba),
    plazaDark:  new THREE.Color(0xaea698),
    timber:     new THREE.Color(0xb8844e), // warm cedar-oak
    timberDark: new THREE.Color(0x916134),
    fin:        new THREE.Color(0xede7dc), // crisp pale fins
    finWarm:    new THREE.Color(0xe0d5c3),
    metal:      new THREE.Color(0xc8c4bc),
    metalMid:   new THREE.Color(0x959189),
    metalDark:  new THREE.Color(0x5c5b57),
    frameDark:  new THREE.Color(0x4a4843),
    recessDark: new THREE.Color(0x28323b), // shaded sky-garden recess for far LODs
    farGlassCol:new THREE.Color(0x4c687c), // mid blue-grey glass tint for single-mesh far LODs
    solar:      new THREE.Color(0x2d4052),
    padDeck:    new THREE.Color(0xbdbab1),
    padAccent:  new THREE.Color(0x3b8070),
    green1:     new THREE.Color(0x346935), // deep lush emerald
    green2:     new THREE.Color(0x4d843f), // sunlit vibrant leaf
    green3:     new THREE.Color(0x26542a), // rich shaded canopy
    green4:     new THREE.Color(0x6b9847), // fresh warm crown highlight
    green5:     new THREE.Color(0x3b744c), // botanical sage-emerald
    soil:       new THREE.Color(0x4c3d30),
    bark:       new THREE.Color(0x5b4634),
    planter:    new THREE.Color(0xd8cfc1),
    cabinGlow:  new THREE.Color(0xfff1d6),
  };

  // ---------- Shared Window Canvas Textures (mid blue-grey reflective glass + night emissive mask) ----------
  function createWindowTextures() {
    const W = 256, H = 256;
    const cCol = document.createElement('canvas');
    cCol.width = W; cCol.height = H;
    const ctx = cCol.getContext('2d');

    // Mid blue-grey architectural glazing (between R36 light & R37 dark)
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.0, '#557389');
    grad.addColorStop(0.52, '#415d72');
    grad.addColorStop(1.0, '#2e4658');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Crisp floor-edge spandrel bands
    ctx.fillStyle = '#3a4248';
    ctx.fillRect(0, 0, W, 15);
    ctx.fillRect(0, H - 20, W, 20);
    // Fine dark sub-mullions & transom
    ctx.fillStyle = 'rgba(20, 26, 32, 0.62)';
    ctx.fillRect(0, 0, 5, H);
    ctx.fillRect(W - 5, 0, 5, H);
    ctx.fillRect(W * 0.5 - 2, 0, 4, H);
    ctx.fillRect(0, Math.floor(H * 0.28), W, 3);

    const cEm = document.createElement('canvas');
    cEm.width = W; cEm.height = H;
    const ectx = cEm.getContext('2d');
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, W, H);
    const eGrad = ectx.createLinearGradient(0, 20, 0, H - 26);
    eGrad.addColorStop(0.0, '#ffedc4');
    eGrad.addColorStop(0.38, '#f6be68');
    eGrad.addColorStop(1.0, '#966128');
    ectx.fillStyle = eGrad;
    ectx.fillRect(9, 20, W - 18, H - 46);
    ectx.fillStyle = '#000000';
    ectx.fillRect(W * 0.5 - 3, 0, 6, H);
    ectx.fillRect(0, Math.floor(H * 0.28), W, 4);

    const texCol = new THREE.CanvasTexture(cCol);
    texCol.wrapS = THREE.RepeatWrapping;
    texCol.wrapT = THREE.RepeatWrapping;
    texCol.colorSpace = THREE.SRGBColorSpace;
    texCol.anisotropy = 4;

    const texEm = new THREE.CanvasTexture(cEm);
    texEm.wrapS = THREE.RepeatWrapping;
    texEm.wrapT = THREE.RepeatWrapping;
    texEm.colorSpace = THREE.SRGBColorSpace;
    texEm.anisotropy = 4;

    return { texCol, texEm };
  }

  // ---------- Shared Furniture Silhouette Atlas (1024x512, 4x2 = 8 clean interior cells) ----------
  function createFurnitureAtlas() {
    const W = 1024, H = 512;
    const cw = 256, ch = 256;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    // Clean warm architectural interior silhouette palette
    const wood  = '#7e5a39';
    const woodL = '#a37b52';
    const dark  = '#3b3c40';
    const soft  = '#9c9589';
    const stone = '#c8bfb0';
    const leaf  = '#386839';
    const leafL = '#4e8344';
    const shade = '#dfd5c0';

    function drawPlant(ox, oy, px, py, sc = 1) {
      // Pale planter pot
      ctx.fillStyle = stone;
      ctx.fillRect(ox + px - 13 * sc, oy + py - 24 * sc, 26 * sc, 24 * sc);
      // Rounded foliage cluster
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.arc(ox + px, oy + py - 42 * sc, 18 * sc, 0, Math.PI * 2);
      ctx.arc(ox + px - 12 * sc, oy + py - 34 * sc, 13 * sc, 0, Math.PI * 2);
      ctx.arc(ox + px + 13 * sc, oy + py - 35 * sc, 13 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = leafL;
      ctx.beginPath();
      ctx.arc(ox + px + 4 * sc, oy + py - 48 * sc, 11 * sc, 0, Math.PI * 2);
      ctx.fill();
    }

    function cellOrigin(idx) {
      return { ox: (idx % 4) * cw, oy: Math.floor(idx / 4) * ch };
    }

    // Cell 0: Office desk + monitor + ergonomic chair + corner plant
    {
      const { ox, oy } = cellOrigin(0);
      const fl = 238;
      // Desk
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 44, oy + fl - 62, 132, 9);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 52, oy + fl - 53, 8, 53);
      ctx.fillRect(ox + 160, oy + fl - 53, 8, 53);
      // Slim monitor + desk lamp
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 90, oy + fl - 94, 40, 24);
      ctx.fillRect(ox + 107, oy + fl - 70, 6, 8);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 56, oy + fl - 84, 16, 8);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 62, oy + fl - 76, 3, 14);
      // Chair silhouette
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 122, oy + fl - 76, 26, 34);
      ctx.fillRect(ox + 132, oy + fl - 42, 6, 42);
      ctx.fillRect(ox + 118, oy + fl - 6, 34, 6);
      drawPlant(ox, oy, 212, fl, 1.05);
    }

    // Cell 1: Lounge sofa + coffee table + tall floor lamp
    {
      const { ox, oy } = cellOrigin(1);
      const fl = 238;
      // Floor lamp
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 38, oy + fl - 134, 4, 134);
      ctx.fillRect(ox + 26, oy + fl - 6, 28, 6);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 24, oy + fl - 156, 32, 24);
      // Low wide sofa
      ctx.fillStyle = soft;
      ctx.fillRect(ox + 72, oy + fl - 58, 134, 40);
      ctx.fillRect(ox + 66, oy + fl - 48, 14, 38);
      ctx.fillRect(ox + 198, oy + fl - 48, 14, 38);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 76, oy + fl - 18, 126, 8);
      ctx.fillRect(ox + 78, oy + fl - 10, 8, 10);
      ctx.fillRect(ox + 190, oy + fl - 10, 8, 10);
      // Low timber coffee table
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 102, oy + fl - 28, 72, 7);
      ctx.fillRect(ox + 108, oy + fl - 21, 6, 21);
      ctx.fillRect(ox + 162, oy + fl - 21, 6, 21);
      // Wall art frame above sofa
      ctx.fillStyle = stone;
      ctx.fillRect(ox + 104, oy + fl - 144, 68, 44);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 110, oy + fl - 138, 56, 32);
    }

    // Cell 2: Bookshelves + credenza + trailing green plants
    {
      const { ox, oy } = cellOrigin(2);
      const fl = 238;
      // Tall open timber shelving unit
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 34, oy + fl - 168, 8, 168);
      ctx.fillRect(ox + 132, oy + fl - 168, 8, 168);
      ctx.fillRect(ox + 83, oy + fl - 168, 6, 168);
      for (let s = 0; s < 5; s++) {
        const sy = oy + fl - 30 - s * 34;
        ctx.fillStyle = woodL;
        ctx.fillRect(ox + 34, sy, 106, 6);
        // Book blocks & ceramics
        ctx.fillStyle = s % 2 === 0 ? dark : soft;
        ctx.fillRect(ox + 46, sy - 20, 26, 20);
        ctx.fillStyle = stone;
        ctx.fillRect(ox + 96, sy - 16, 24, 16);
      }
      drawPlant(ox, oy, 186, fl, 1.25);
      // Hanging pendant
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 186, oy + 12, 3, 52);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 172, oy + 62, 30, 14);
    }

    // Cell 3: Meeting / studio table + slim chairs + pendant light bar
    {
      const { ox, oy } = cellOrigin(3);
      const fl = 238;
      // Suspended light bar
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 76, oy + 12, 3, 54);
      ctx.fillRect(ox + 176, oy + 12, 3, 54);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 64, oy + 64, 128, 10);
      // Chairs behind table
      ctx.fillStyle = dark;
      for (const cx of [70, 114, 158]) {
        ctx.fillRect(ox + cx, oy + fl - 74, 24, 34);
        ctx.fillRect(ox + cx + 9, oy + fl - 40, 6, 40);
      }
      // Long sleek conference table
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 44, oy + fl - 56, 168, 10);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 64, oy + fl - 46, 9, 46);
      ctx.fillRect(ox + 182, oy + fl - 46, 9, 46);
    }

    // Cell 4: Bedroom — low platform bed + headboard + bedside lamp + plant
    {
      const { ox, oy } = cellOrigin(4);
      const fl = 238;
      // Headboard
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 58, oy + fl - 84, 130, 42);
      // Mattress & bedding
      ctx.fillStyle = stone;
      ctx.fillRect(ox + 56, oy + fl - 48, 134, 24);
      ctx.fillStyle = soft;
      ctx.fillRect(ox + 66, oy + fl - 56, 42, 12);
      ctx.fillRect(ox + 124, oy + fl - 56, 42, 12);
      // Timber platform base
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 52, oy + fl - 24, 142, 12);
      ctx.fillRect(ox + 60, oy + fl - 12, 8, 12);
      ctx.fillRect(ox + 178, oy + fl - 12, 8, 12);
      // Bedside table + warm lamp
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 20, oy + fl - 40, 28, 40);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 24, oy + fl - 68, 20, 20);
      drawPlant(ox, oy, 224, fl, 0.95);
    }

    // Cell 5: Dining / cafe table + 2 chairs + tall indoor tree plant
    {
      const { ox, oy } = cellOrigin(5);
      const fl = 238;
      // Pendant dome
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 110, oy + 12, 3, 62);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(ox + 111, oy + 80, 18, Math.PI, 0);
      ctx.fill();
      // Left & right chairs
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 44, oy + fl - 74, 10, 74);
      ctx.fillRect(ox + 44, oy + fl - 38, 30, 7);
      ctx.fillRect(ox + 66, oy + fl - 38, 8, 38);
      ctx.fillRect(ox + 166, oy + fl - 74, 10, 74);
      ctx.fillRect(ox + 146, oy + fl - 38, 30, 7);
      ctx.fillRect(ox + 146, oy + fl - 38, 8, 38);
      // Table
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 74, oy + fl - 58, 74, 9);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 107, oy + fl - 49, 8, 49);
      ctx.fillRect(ox + 90, oy + fl - 6, 42, 6);
      drawPlant(ox, oy, 218, fl, 1.3);
    }

    // Cell 6: Quiet reading lounge — armchair + side table + tall plant
    {
      const { ox, oy } = cellOrigin(6);
      const fl = 238;
      // Armchair
      ctx.fillStyle = soft;
      ctx.fillRect(ox + 58, oy + fl - 68, 58, 48);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 62, oy + fl - 20, 8, 20);
      ctx.fillRect(ox + 104, oy + fl - 20, 8, 20);
      // Round side table + lamp
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 132, oy + fl - 42, 30, 7);
      ctx.fillRect(ox + 144, oy + fl - 35, 6, 35);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 138, oy + fl - 66, 18, 18);
      drawPlant(ox, oy, 204, fl, 1.15);
    }

    // Cell 7: Minimalist airy room (low timber bench + single corner plant)
    {
      const { ox, oy } = cellOrigin(7);
      const fl = 238;
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 54, oy + fl - 30, 96, 8);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 64, oy + fl - 22, 7, 22);
      ctx.fillRect(ox + 132, oy + fl - 22, 7, 22);
      drawPlant(ox, oy, 198, fl, 0.9);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // ---------- Shared Cabin Emissive Mask (uv.y < 0.5 matte frame, uv.y >= 0.5 warm interior ceiling glow) ----------
  function createCabinEmissiveTexture() {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 16;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 4, 8); // top of canvas -> v > 0.5 when flipY=true? Wait: flipY=true maps canvas y=0 to v=1!
    ctx.fillStyle = '#ffd590';
    ctx.fillRect(0, 0, 4, 8); // canvas y=0..7 -> v = 0.5..1.0 (WARM GLOW!)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 8, 4, 8); // canvas y=8..15 -> v = 0.0..0.5 (MATTE FRAME!)
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  const { texCol: winColorTex, texEm: winEmissiveTex } = createWindowTextures();
  const furnAtlasTex = createFurnitureAtlas();
  const cabinEmTex = createCabinEmissiveTexture();

  // ---------- Shared Kit Materials ----------
  const sharedUniforms = {
    uNightK: { value: 0.0 },
    uRoomSize: { value: new THREE.Vector3(4.2, FLOOR_H, 5.2) },
    uFurnAtlas: { value: furnAtlasTex },
  };

  const matArch = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.76,
    metalness: 0.04,
  });

  const matMetal = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.62,
  });

  const matGreen = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.0,
  });

  const matFinInst = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.06,
  });

  // Animated detailed Lift Cars & Spine Pods: matte pale frame + timber deck + warm lit interior ceiling
  const matCarCabin = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0xffd288),
    emissiveMap: cabinEmTex,
    emissiveIntensity: 0.65,
    roughness: 0.42,
    metalness: 0.22,
  });

  // Opaque interior-mapped glass (mid blue-grey reflective glazing + 3D parallax rooms + 2-layer furniture cut-outs)
  const matGlass = new THREE.MeshStandardMaterial({
    color: 0x6d8ea3,
    map: winColorTex,
    emissive: new THREE.Color(0xffcf82),
    emissiveMap: winEmissiveTex,
    emissiveIntensity: 1.0,
    roughness: 0.07,
    metalness: 0.28,
    envMapIntensity: 1.85,
  });

  const prevGlassCompile = matGlass.onBeforeCompile;
  matGlass.onBeforeCompile = (shader, renderer) => {
    if (prevGlassCompile) prevGlassCompile(shader, renderer);
    shader.uniforms.uNightK = sharedUniforms.uNightK;
    shader.uniforms.uRoomSize = sharedUniforms.uRoomSize;
    shader.uniforms.uFurnAtlas = sharedUniforms.uFurnAtlas;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vImWorldPos;
        varying vec3 vImNormal;
        varying vec2 vImUv;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 imWPos = modelMatrix * vec4( position, 1.0 );
        vImWorldPos = imWPos.xyz;
        vImNormal = normalize( mat3( modelMatrix ) * normal );
        vImUv = uv;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uNightK;
        uniform vec3 uRoomSize;
        uniform sampler2D uFurnAtlas;
        varying vec3 vImWorldPos;
        varying vec3 vImNormal;
        varying vec2 vImUv;

        float imHash( vec2 p ) {
          p = fract( p * vec2( 123.34, 456.21 ) );
          p += dot( p, p + 45.32 );
          return fract( p.x * p.y );
        }

        vec4 imSampleFurn( vec2 p, float cellIdx, float flip ) {
          if ( p.x <= 0.02 || p.x >= 0.98 || p.y <= 0.02 || p.y >= 0.98 ) return vec4( 0.0 );
          float lx = flip > 0.5 ? ( 1.0 - p.x ) : p.x;
          float col = mod( cellIdx, 4.0 );
          float row = floor( cellIdx * 0.25 );
          // Canvas y=0 (row 0) maps to texture v = 0.5..1.0 because Three.js CanvasTexture uses flipY=true
          vec2 uv = vec2( ( col + lx ) * 0.25, ( ( 1.0 - row ) + p.y ) * 0.5 );
          return texture2D( uFurnAtlas, uv );
        }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec3 imN = normalize( vImNormal );
          vec3 imUp = vec3( 0.0, 1.0, 0.0 );
          vec3 imT = abs( imN.y ) > 0.98 ? vec3( 1.0, 0.0, 0.0 ) : normalize( cross( imUp, imN ) );
          vec3 imB = normalize( cross( imN, imT ) );

          vec3 imV = normalize( vImWorldPos - cameraPosition );
          float ndotv = max( dot( imN, -imV ), 0.02 );
          float imFresnel = mix( 0.12, 0.94, pow( 1.0 - ndotv, 3.4 ) );

          // Crisp sky + neighbour reflection (mid blue-grey glass by day, midnight navy by night)
          vec3 reflDir = reflect( imV, imN );
          float skyUp = smoothstep( -0.20, 0.50, reflDir.y );
          float nbBand = 0.86 + 0.14 * sin( reflDir.x * 13.0 + reflDir.z * 8.0 );
          vec3 reflDay = mix( vec3( 0.34, 0.43, 0.50 ) * nbBand, vec3( 0.66, 0.81, 0.95 ), skyUp );
          vec3 reflNight = mix( vec3( 0.02, 0.03, 0.05 ), vec3( 0.06, 0.10, 0.18 ), skyUp );
          vec3 envRefl = mix( reflDay, reflNight, uNightK );

          vec2 cell = floor( vImUv );
          vec2 fuv = fract( vImUv );

          vec3 rd = vec3(
            dot( imV, imT ) / uRoomSize.x,
            dot( imV, imB ) / uRoomSize.y,
            max( 0.06, dot( imV, -imN ) ) / uRoomSize.z
          );

          float tx = ( ( rd.x >= 0.0 ? 1.0 : 0.0 ) - fuv.x ) / ( rd.x + ( rd.x >= 0.0 ? 1e-5 : -1e-5 ) );
          float ty = ( ( rd.y >= 0.0 ? 1.0 : 0.0 ) - fuv.y ) / ( rd.y + ( rd.y >= 0.0 ? 1e-5 : -1e-5 ) );
          float tz = 1.0 / rd.z;

          float tHit = min( tz, min( tx, ty ) );
          vec3 hit = vec3( fuv, 0.0 ) + rd * tHit;

          float hLit   = imHash( cell );
          float hTint  = imHash( cell + vec2( 19.7, 53.1 ) );
          float hBlind = imHash( cell + vec2( 71.3, 11.9 ) );
          float hFurn1 = imHash( cell + vec2( 37.2, 89.4 ) );
          float hFurn2 = imHash( cell + vec2( 113.5, 29.3 ) );

          vec3 wallBase = mix(
            vec3( 0.80, 0.75, 0.67 ),
            vec3( 0.67, 0.72, 0.71 ),
            smoothstep( 0.55, 0.95, hTint )
          );
          vec3 floorCol = mix( vec3( 0.48, 0.36, 0.25 ), vec3( 0.58, 0.53, 0.45 ), hBlind );
          vec3 ceilCol  = vec3( 0.90, 0.87, 0.82 );

          vec3 roomCol = wallBase;
          float surfLight = 0.80;
          if ( ty <= tx && ty <= tz ) {
            if ( rd.y > 0.0 ) {
              float strip = smoothstep( 0.18, 0.30, hit.x ) * ( 1.0 - smoothstep( 0.70, 0.82, hit.x ) )
                          * smoothstep( 0.22, 0.38, hit.z ) * ( 1.0 - smoothstep( 0.70, 0.86, hit.z ) );
              roomCol = ceilCol;
              surfLight = 0.96 + 0.65 * strip;
            } else {
              roomCol = floorCol;
              surfLight = 0.64;
            }
          } else if ( tz <= tx ) {
            float dado = smoothstep( 0.30, 0.36, hit.y );
            roomCol = wallBase * mix( 0.66, 0.94, dado );
            surfLight = 0.78;
          } else {
            roomCol = wallBase * 0.80;
            surfLight = 0.72;
          }

          float depthAO = mix( 0.96, 0.34, clamp( hit.z, 0.0, 1.0 ) );
          float spandrel = smoothstep( 0.06, 0.11, fuv.y ) * ( 1.0 - smoothstep( 0.92, 0.97, fuv.y ) );
          float blindDrop = hBlind > 0.72 ? mix( 0.72, 0.88, fract( hBlind * 7.3 ) ) : 1.04;
          float isBlind = smoothstep( blindDrop - 0.02, blindDrop + 0.02, fuv.y );

          // Base day & night room colours before furniture cut-outs
          vec3 interiorDay = roomCol * surfLight * depthAO * 0.30;

          // Keep Round 37 calm night (~40% lit warm amber-gold, ~60% dark glass)
          float litMask = smoothstep( 0.59, 0.62, hLit );
          float litStrength = litMask * mix( 0.52, 1.28, fract( hLit * 17.3 ) );
          float paneEdge = smoothstep( 0.03, 0.12, fuv.x ) * ( 1.0 - smoothstep( 0.88, 0.97, fuv.x ) )
                         * smoothstep( 0.07, 0.18, fuv.y ) * ( 1.0 - smoothstep( 0.86, 0.96, fuv.y ) );
          float softFalloff = mix( 0.42, 1.0, paneEdge ) * mix( 1.0, 0.40, clamp( hit.z, 0.0, 1.0 ) );
          vec3 warmTone = mix( vec3( 1.0, 0.68, 0.30 ), vec3( 1.0, 0.87, 0.58 ), hTint );
          vec3 interiorNight = roomCol * warmTone * surfLight * softFalloff * litStrength * 1.42;

          // Furniture cut-out Layer 2 (~3.0 m behind glass = z 0.58)
          float tL2 = 0.58 / rd.z;
          if ( tL2 < tHit && hFurn2 > 0.20 ) {
            vec2 p2 = fuv + rd.xy * tL2;
            float idx2 = floor( fract( hFurn2 * 9.7 ) * 8.0 );
            vec4 f2 = imSampleFurn( p2, idx2, step( 0.5, fract( hFurn2 * 23.1 ) ) );
            if ( f2.a > 0.15 ) {
              vec3 fDay2 = f2.rgb * 0.25;
              vec3 fNight2 = f2.rgb * warmTone * litStrength * 0.68;
              interiorDay = mix( interiorDay, fDay2, f2.a );
              interiorNight = mix( interiorNight, fNight2, f2.a );
            }
          }

          // Furniture cut-out Layer 1 (~1.5 m behind glass = z 0.29)
          float tL1 = 0.29 / rd.z;
          if ( tL1 < tHit && hFurn1 > 0.34 ) {
            vec2 p1 = fuv + rd.xy * tL1;
            float idx1 = floor( fract( hFurn1 * 13.3 ) * 8.0 );
            vec4 f1 = imSampleFurn( p1, idx1, step( 0.5, fract( hFurn1 * 31.7 ) ) );
            if ( f1.a > 0.15 ) {
              vec3 fDay1 = f1.rgb * 0.33;
              vec3 fNight1 = f1.rgb * warmTone * litStrength * 0.52; // slightly darker backlit foreground silhouette
              interiorDay = mix( interiorDay, fDay1, f1.a );
              interiorNight = mix( interiorNight, fNight1, f1.a );
            }
          }

          interiorDay = mix( interiorDay, vec3( 0.64, 0.61, 0.56 ) * 0.32, isBlind * 0.65 );
          interiorNight = mix( interiorNight, interiorNight * 0.24, isBlind );

          // Mid blue-grey reflective glass by day; deep dark unlit glass by night
          vec3 glassBase = diffuseColor.rgb * mix( 0.72, 0.16, uNightK );
          diffuseColor.rgb = mix( glassBase, interiorDay * 0.82, ( 1.0 - imFresnel ) * spandrel * ( 1.0 - uNightK * 0.90 ) );

          vec3 dayGlow = interiorDay * spandrel * ( 1.0 - imFresnel ) * 0.26
                       + envRefl * spandrel * ( 0.26 + imFresnel * 0.66 );
          vec3 nightGlow = interiorNight * spandrel * ( 1.0 - imFresnel * 0.62 )
                         + totalEmissiveRadiance * litStrength * 0.24
                         + envRefl * imFresnel * spandrel * 0.26;
          totalEmissiveRadiance = mix( dayGlow, nightGlow, uNightK );
        }`
      );
  };
  matGlass.customProgramCacheKey = () => 'crown-interior-glass-v3';

  // Real transparency ONLY on see-through elements (lift shafts, control floor, canopies, sky-garden balustrades)
  const matClearGlass = new THREE.MeshStandardMaterial({
    color: 0xa8cad8,
    roughness: 0.06,
    metalness: 0.18,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.65,
  });

  // Control Centre ONLY: calm cool-white illuminated bridge interior
  const matCoolLight = new THREE.MeshStandardMaterial({
    color: 0xd2ebfc,
    emissive: new THREE.Color(0x96d5ff),
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.1,
  });

  // Warm illuminated accents (hospital landing beacons)
  const matWarmGlow = new THREE.MeshStandardMaterial({
    color: 0xf4e8d4,
    emissive: new THREE.Color(0xffc978),
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.15,
  });

  // Far-LOD shared material (opaque vertex-colored)
  const matFar = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.14,
  });

  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);

  // ---------- Lightweight Geometry Accumulator (zero external imports) ----------
  const _va = new THREE.Vector3();
  const _vb = new THREE.Vector3();
  const _vc = new THREE.Vector3();
  const _vd = new THREE.Vector3();
  const _vn = new THREE.Vector3();
  const _vu = new THREE.Vector3();
  const _vv = new THREE.Vector3();
  const _ve1 = new THREE.Vector3();
  const _ve2 = new THREE.Vector3();

  class GeoBucket {
    constructor(withColors = true) {
      this.withColors = withColors;
      this.pos = [];
      this.norm = [];
      this.uv = [];
      this.col = [];
      this.idx = [];
      this.vCount = 0;
    }

    pushVert(x, y, z, nx, ny, nz, u, v, c) {
      this.pos.push(x, y, z);
      this.norm.push(nx, ny, nz);
      this.uv.push(u, v);
      if (this.withColors) {
        const cc = c || COL.white;
        this.col.push(cc.r, cc.g, cc.b);
      }
      return this.vCount++;
    }

    addTri(ax, ay, az, bx, by, bz, cx, cy, cz, c, u0 = 0, v0 = 0, u1 = 1, v1 = 0, u2 = 0, v2 = 1) {
      _ve1.set(bx - ax, by - ay, bz - az);
      _ve2.set(cx - ax, cy - ay, cz - az);
      _vn.crossVectors(_ve1, _ve2);
      const len = _vn.length();
      if (len < 1e-8) return;
      _vn.divideScalar(len);
      const i0 = this.pushVert(ax, ay, az, _vn.x, _vn.y, _vn.z, u0, v0, c);
      const i1 = this.pushVert(bx, by, bz, _vn.x, _vn.y, _vn.z, u1, v1, c);
      const i2 = this.pushVert(cx, cy, cz, _vn.x, _vn.y, _vn.z, u2, v2, c);
      this.idx.push(i0, i1, i2);
    }

    addQuad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, c, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
      _ve1.set(bx - ax, by - ay, bz - az);
      _ve2.set(dx - ax, dy - ay, dz - az);
      _vn.crossVectors(_ve1, _ve2);
      const len = _vn.length();
      if (len < 1e-8) return;
      _vn.divideScalar(len);
      const i0 = this.pushVert(ax, ay, az, _vn.x, _vn.y, _vn.z, u0, v0, c);
      const i1 = this.pushVert(bx, by, bz, _vn.x, _vn.y, _vn.z, u1, v0, c);
      const i2 = this.pushVert(cx, cy, cz, _vn.x, _vn.y, _vn.z, u1, v1, c);
      const i3 = this.pushVert(dx, dy, dz, _vn.x, _vn.y, _vn.z, u0, v1, c);
      this.idx.push(i0, i1, i2, i0, i2, i3);
    }

    addBox(cx, cy, cz, sx, sy, sz, cSide, cTop, cBot, uvV = 0.25) {
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const x0 = cx - hx, x1 = cx + hx;
      const y0 = cy - hy, y1 = cy + hy;
      const z0 = cz - hz, z1 = cz + hz;
      const cs = cSide || COL.white;
      const ct = cTop || cs;
      const cb = cBot || cs;
      this.addQuad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, cs, 0, uvV, 1, uvV);
      this.addQuad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, cs, 0, uvV, 1, uvV);
      this.addQuad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, cs, 0, uvV, 1, uvV);
      this.addQuad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, cs, 0, uvV, 1, uvV);
      this.addQuad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, ct, 0, uvV, 1, uvV);
      this.addQuad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, cb, 0, uvV, 1, uvV);
    }

    addPolyPrism(pts, y0, y1, cSide, cTop, cBot, skipBottom = false, skipTop = false) {
      const n = pts.length;
      if (n < 3) return;
      const cs = cSide || COL.white;
      const ct = cTop || cs;
      const cb = cBot || cs;
      let cx = 0, cz = 0;
      for (let i = 0; i < n; i++) { cx += pts[i].x; cz += pts[i].z; }
      cx /= n; cz /= n;

      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        this.addQuad(a.x, y0, a.z, b.x, y0, b.z, b.x, y1, b.z, a.x, y1, a.z, cs);
      }
      if (!skipTop) {
        const ic = this.pushVert(cx, y1, cz, 0, 1, 0, 0.5, 0.5, ct);
        const start = this.vCount;
        for (let i = 0; i < n; i++) this.pushVert(pts[i].x, y1, pts[i].z, 0, 1, 0, 0, 0, ct);
        for (let i = 0; i < n; i++) this.idx.push(ic, start + i, start + ((i + 1) % n));
      }
      if (!skipBottom) {
        const ic = this.pushVert(cx, y0, cz, 0, -1, 0, 0.5, 0.5, cb);
        const start = this.vCount;
        for (let i = 0; i < n; i++) this.pushVert(pts[i].x, y0, pts[i].z, 0, -1, 0, 0, 0, cb);
        for (let i = 0; i < n; i++) this.idx.push(ic, start + ((i + 1) % n), start + i);
      }
    }

    addPolyRing(outerPts, innerPts, y0, y1, cSide, cTop, cBot) {
      const n = outerPts.length;
      const cs = cSide || COL.white;
      const ct = cTop || cs;
      const cb = cBot || cs;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const o0 = outerPts[i], o1 = outerPts[j];
        const i0 = innerPts[i], i1 = innerPts[j];
        this.addQuad(o0.x, y0, o0.z, o1.x, y0, o1.z, o1.x, y1, o1.z, o0.x, y1, o0.z, cs);
        this.addQuad(i1.x, y0, i1.z, i0.x, y0, i0.z, i0.x, y1, i0.z, i1.x, y1, i1.z, cs);
        this.addQuad(o0.x, y1, o0.z, o1.x, y1, o1.z, i1.x, y1, i1.z, i0.x, y1, i0.z, ct);
        this.addQuad(o0.x, y0, o0.z, i0.x, y0, i0.z, i1.x, y0, i1.z, o1.x, y0, o1.z, cb);
      }
    }

    addCyl(cx, y0, cz, rBot, rTop, y1, segs, cSide, cTop, cBot, openEnds = false) {
      const cs = cSide || COL.white;
      const ct = cTop || cs;
      const cb = cBot || cs;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const ca0 = Math.cos(a0), sa0 = -Math.sin(a0);
        const ca1 = Math.cos(a1), sa1 = -Math.sin(a1);
        const bx0 = cx + rBot * ca0, bz0 = cz + rBot * sa0;
        const bx1 = cx + rBot * ca1, bz1 = cz + rBot * sa1;
        const tx0 = cx + rTop * ca0, tz0 = cz + rTop * sa0;
        const tx1 = cx + rTop * ca1, tz1 = cz + rTop * sa1;
        this.addQuad(bx0, y0, bz0, bx1, y0, bz1, tx1, y1, tz1, tx0, y1, tz0, cs);
      }
      if (!openEnds) {
        if (rTop > 1e-4) {
          const ic = this.pushVert(cx, y1, cz, 0, 1, 0, 0.5, 0.5, ct);
          const s = this.vCount;
          for (let i = 0; i < segs; i++) {
            const a = (i / segs) * Math.PI * 2;
            this.pushVert(cx + rTop * Math.cos(a), y1, cz - rTop * Math.sin(a), 0, 1, 0, 0, 0, ct);
          }
          for (let i = 0; i < segs; i++) this.idx.push(ic, s + i, s + ((i + 1) % segs));
        }
        if (rBot > 1e-4) {
          const ic = this.pushVert(cx, y0, cz, 0, -1, 0, 0.5, 0.5, cb);
          const s = this.vCount;
          for (let i = 0; i < segs; i++) {
            const a = (i / segs) * Math.PI * 2;
            this.pushVert(cx + rBot * Math.cos(a), y0, cz - rBot * Math.sin(a), 0, -1, 0, 0, 0, cb);
          }
          for (let i = 0; i < segs; i++) this.idx.push(ic, s + ((i + 1) % segs), s + i);
        }
      }
    }

    addTube(ax, ay, az, bx, by, bz, r0, r1, segs, c) {
      _va.set(ax, ay, az);
      _vb.set(bx, by, bz);
      _vd.subVectors(_vb, _va);
      const len = _vd.length();
      if (len < 1e-5) return;
      _vd.divideScalar(len);
      if (Math.abs(_vd.y) > 0.95) _vu.set(1, 0, 0);
      else _vu.set(0, 1, 0);
      _vu.crossVectors(_vu, _vd).normalize();
      _vv.crossVectors(_vd, _vu).normalize();
      const col = c || COL.metal;

      for (let i = 0; i < segs; i++) {
        const th0 = (i / segs) * Math.PI * 2;
        const th1 = ((i + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(th0), s0 = Math.sin(th0);
        const c1 = Math.cos(th1), s1 = Math.sin(th1);
        const ux0 = _vu.x * c0 + _vv.x * s0;
        const uy0 = _vu.y * c0 + _vv.y * s0;
        const uz0 = _vu.z * c0 + _vv.z * s0;
        const ux1 = _vu.x * c1 + _vv.x * s1;
        const uy1 = _vu.y * c1 + _vv.y * s1;
        const uz1 = _vu.z * c1 + _vv.z * s1;

        this.addQuad(
          ax + ux0 * r0, ay + uy0 * r0, az + uz0 * r0,
          ax + ux1 * r0, ay + uy1 * r0, az + uz1 * r0,
          bx + ux1 * r1, by + uy1 * r1, bz + uz1 * r1,
          bx + ux0 * r1, by + uy0 * r1, bz + uz0 * r1,
          col
        );
      }
    }

    // Rounded low-poly geodesic-like canopy lump (24 tris, smooth rounded silhouette from all angles)
    addRoundLobe(cx, cy, cz, rx, ry, rz, c) {
      const col = c || COL.green1;
      const segs = 6;
      const yBot = cy - ry * 0.86;
      const yLo  = cy - ry * 0.40;
      const yHi  = cy + ry * 0.40;
      const yTop = cy + ry * 0.92;
      const rMid = 0.88;
      const lo = [];
      const hi = [];
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 0.5) / segs) * Math.PI * 2;
        lo.push({ x: cx + Math.cos(a0) * rx * rMid, z: cz - Math.sin(a0) * rz * rMid });
        hi.push({ x: cx + Math.cos(a1) * rx * rMid, z: cz - Math.sin(a1) * rz * rMid });
      }
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        // Top cap (+Y outward)
        this.addTri(cx, yTop, cz, hi[i].x, yHi, hi[i].z, hi[j].x, yHi, hi[j].z, col);
        // Bottom cap (-Y outward)
        this.addTri(cx, yBot, cz, lo[j].x, yLo, lo[j].z, lo[i].x, yLo, lo[i].z, col);
        // Staggered antiprism mid belt (outward CCW)
        this.addTri(lo[i].x, yLo, lo[i].z, lo[j].x, yLo, lo[j].z, hi[i].x, yHi, hi[i].z, col);
        this.addTri(lo[j].x, yLo, lo[j].z, hi[j].x, yHi, hi[j].z, hi[i].x, yHi, hi[i].z, col);
      }
    }

    // Rounded multi-lobe organic tree with visible trunk rooted cleanly into soil (y0 = soil surface)
    addTree(cx, y0, cz, h, crownR, rng) {
      const scale = 0.92 + rng() * 0.20;
      const H = h * scale;
      const r = crownR * scale;
      const trunkH = H * 0.44;
      // Root trunk 0.18 m below soil surface so it NEVER floats from any angle
      this.addCyl(cx, y0 - 0.18, cz, Math.max(0.16, r * 0.11), Math.max(0.10, r * 0.065), y0 + trunkH + r * 0.25, 6, COL.bark, COL.bark, COL.bark, true);
      // Subtle lower branch fork for larger trees
      if (H >= 4.2) {
        const ba = rng() * Math.PI * 2;
        this.addTube(
          cx, y0 + trunkH * 0.72, cz,
          cx + Math.cos(ba) * r * 0.42, y0 + trunkH + r * 0.35, cz - Math.sin(ba) * r * 0.42,
          0.09, 0.05, 4, COL.bark
        );
      }
      const greens = [COL.green1, COL.green2, COL.green3, COL.green4, COL.green5];
      const baseC = Math.floor(rng() * greens.length);
      const lobeCount = 3 + Math.floor(rng() * 3); // 3–5 rounded overlapping lobes
      const crownBaseY = y0 + trunkH;
      // Central crown dome
      this.addRoundLobe(cx, crownBaseY + r * 0.62, cz, r * 0.88, r * 0.74, r * 0.88, greens[baseC]);
      for (let i = 0; i < lobeCount - 1; i++) {
        const a = (i / (lobeCount - 1)) * Math.PI * 2 + rng() * 0.7;
        const dist = r * (0.36 + rng() * 0.24);
        const lr = r * (0.58 + rng() * 0.22);
        const ly = crownBaseY + r * (0.36 + rng() * 0.48);
        const col = greens[(baseC + i + 1) % greens.length];
        this.addRoundLobe(cx + Math.cos(a) * dist, ly, cz - Math.sin(a) * dist, lr, lr * 0.80, lr, col);
      }
    }

    // Outward-facing CCW interior-mapped glass wall segment with exact room-bay UVs
    addGlassWall(p0, p1, y0, y1, roomW, floorH, uStart, vStart = 0) {
      const dx = p1.x - p0.x, dz = p1.z - p0.z;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 1e-4 || y1 <= y0) return uStart;
      const u1 = uStart + segLen / roomW;
      const v1 = vStart + (y1 - y0) / floorH;
      this.addQuad(p0.x, y0, p0.z, p1.x, y0, p1.z, p1.x, y1, p1.z, p0.x, y1, p0.z, COL.white, uStart, vStart, u1, v1);
      return u1;
    }

    toGeometry() {
      if (this.idx.length === 0) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      if (this.withColors) {
        geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      }
      geo.setIndex(this.idx);
      geo.computeBoundingSphere();
      return geo;
    }
  }

  // ---------- Reusable Detailed Cabin Geometries (Lift Hub Car + Spine Rack-and-Pinion Pod) ----------
  function buildLiftCarGeometry() {
    // 4.0 m radial depth (X) x 3.4 m tall (Y) x 6.0 m ring width (Z)
    const b = new GeoBucket();
    const dx = 4.0, dy = 3.4, dz = 6.0;
    const hx = dx * 0.5, hy = dy * 0.5, hz = dz * 0.5;
    // Floor slab (pale frame outer + warm timber interior floor)
    b.addBox(0, -hy + 0.14, 0, dx, 0.28, dz, COL.white, COL.timber, COL.metalMid, 0.25);
    // Roof slab + top hoist crosshead beam
    b.addBox(0,  hy - 0.13, 0, dx, 0.26, dz, COL.white, COL.warmWhite, COL.white, 0.25);
    b.addBox(0,  hy + 0.14, 0, dx * 0.72, 0.28, 0.42, COL.metal, COL.metal, COL.metal, 0.25);
    // Warm glowing interior ceiling light panel (uvV = 0.75 -> warm cabin emissive!)
    b.addBox(0,  hy - 0.30, 0, dx - 0.75, 0.10, dz - 0.85, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
    // 4 slim pale corner posts + 2 side mid-posts (open panoramic glass feel)
    const postH = dy - 0.50;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.addBox(sx * (hx - 0.11), 0, sz * (hz - 0.11), 0.20, postH, 0.20, COL.white, COL.white, COL.white, 0.25);
      }
      // Mid-post along the 6 m wide sides
      b.addBox(sx * (hx - 0.10), 0, 0, 0.14, postH, 0.14, COL.metal, COL.metal, COL.metal, 0.25);
      // Slim waist handrail along sides
      b.addBox(sx * (hx - 0.10), -0.52, 0, 0.08, 0.09, dz - 0.32, COL.timber, COL.timber, COL.timber, 0.25);
    }
    // End waist rails & low kick-plate frame
    for (const sz of [-1, 1]) {
      b.addBox(0, -0.52, sz * (hz - 0.10), dx - 0.32, 0.09, 0.08, COL.timber, COL.timber, COL.timber, 0.25);
    }
    return b.toGeometry();
  }

  function buildSpinePodGeometry() {
    // 2.5 m radial (X) x 4.2 m tall (Y) x 3.2 m wide (Z); local -X side hugs the vertical rack-and-pinion rail!
    const b = new GeoBucket();
    const dx = 2.5, dy = 4.2, dz = 3.2;
    const hx = dx * 0.5, hy = dy * 0.5, hz = dz * 0.5;
    // Floor & roof caps
    b.addBox(0, -hy + 0.16, 0, dx, 0.32, dz, COL.white, COL.timber, COL.metalMid, 0.25);
    b.addBox(0,  hy - 0.16, 0, dx, 0.32, dz, COL.white, COL.warmWhite, COL.white, 0.25);
    // Warm glowing interior ceiling & console strip (uvV = 0.75)
    b.addBox(0.12, hy - 0.36, 0, dx - 0.7, 0.12, dz - 0.7, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
    b.addBox(-hx + 0.32, 0, 0, 0.14, dy * 0.55, dz * 0.55, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
    // 4 slim corner posts + waist bar
    const postH = dy - 0.60;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.addBox(sx * (hx - 0.11), 0, sz * (hz - 0.11), 0.18, postH, 0.18, COL.white, COL.white, COL.white, 0.25);
      }
    }
    b.addBox(hx - 0.09, -0.55, 0, 0.08, 0.10, dz - 0.3, COL.metal, COL.metal, COL.metal, 0.25);
    // Rear rack-and-pinion drive bogie carriage clamping onto the spine rail (-X face)
    b.addBox(-hx - 0.28,  0.0, 0, 0.56, dy * 0.72, 1.35, COL.metalMid, COL.metal, COL.metalDark, 0.25);
    b.addBox(-hx - 0.52,  1.1, 0, 0.38, 0.55, 1.65, COL.frameDark, COL.metalMid, COL.frameDark, 0.25);
    b.addBox(-hx - 0.52, -1.1, 0, 0.38, 0.55, 1.65, COL.frameDark, COL.metalMid, COL.frameDark, 0.25);
    return b.toGeometry();
  }

  const liftCarGeo = buildLiftCarGeometry();
  const spinePodGeo = buildSpinePodGeometry();

  // ---------- Instanced Box Collector (fins, louvres, rails, anchors, planters) ----------
  const _dummy = new THREE.Object3D();

  class InstCollector {
    constructor() {
      this.items = [];
    }
    add(x, y, z, sx, sy, sz, rotY = 0, color = COL.fin, rotX = 0, rotZ = 0) {
      this.items.push({ x, y, z, sx, sy, sz, rotX, rotY, rotZ, color });
    }
    addOriented(a, b, thickness, depth, color = COL.fin) {
      _va.set(a.x, a.y, a.z);
      _vb.set(b.x, b.y, b.z);
      _vd.subVectors(_vb, _va);
      const len = _vd.length();
      if (len < 1e-4) return;
      _vc.addVectors(_va, _vb).multiplyScalar(0.5);
      const yaw = Math.atan2(_vd.x, _vd.z);
      const horiz = Math.hypot(_vd.x, _vd.z);
      const pitch = -Math.atan2(_vd.y, horiz);
      this.items.push({
        x: _vc.x, y: _vc.y, z: _vc.z,
        sx: thickness, sy: depth, sz: len,
        rotX: pitch, rotY: yaw, rotZ: 0,
        color,
      });
    }
    toInstancedMesh(material = matFinInst) {
      const n = this.items.length;
      if (n === 0) return null;
      const im = new THREE.InstancedMesh(unitBoxGeo, material, n);
      for (let i = 0; i < n; i++) {
        const it = this.items[i];
        _dummy.position.set(it.x, it.y, it.z);
        _dummy.rotation.set(it.rotX, it.rotY, it.rotZ, 'YXZ');
        _dummy.scale.set(it.sx, it.sy, it.sz);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
        im.setColorAt(i, it.color);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = true;
      im.receiveShadow = true;
      return im;
    }
  }

  // ---------- Polygon Generators (strictly CCW outward in XZ) ----------
  function makePoly(sides, rx, rz = rx, rot = 0, cx = 0, cz = 0) {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2;
      pts.push({ x: cx + Math.cos(a) * rx, z: cz - Math.sin(a) * rz });
    }
    return pts;
  }

  function makeChamferRect(w, d, ch = 0, cx = 0, cz = 0, rot = 0) {
    const hw = w * 0.5, hd = d * 0.5;
    const c = Math.min(ch, hw * 0.45, hd * 0.45);
    const raw = c > 0.05
      ? [
          { x: -hw + c, z:  hd }, { x:  hw - c, z:  hd },
          { x:  hw,     z:  hd - c }, { x:  hw,     z: -hd + c },
          { x:  hw - c, z: -hd }, { x: -hw + c, z: -hd },
          { x: -hw,     z: -hd + c }, { x: -hw,     z:  hd - c },
        ]
      : [
          { x: -hw, z:  hd }, { x:  hw, z:  hd },
          { x:  hw, z: -hd }, { x: -hw, z: -hd },
        ];
    const cr = Math.cos(rot), sr = Math.sin(rot);
    return raw.map(p => ({
      x: cx + p.x * cr - p.z * sr,
      z: cz + p.x * sr + p.z * cr,
    }));
  }

  function insetPoly(pts, delta) {
    let cx = 0, cz = 0;
    for (const p of pts) { cx += p.x; cz += p.z; }
    cx /= pts.length; cz /= pts.length;
    return pts.map(p => {
      const dx = p.x - cx, dz = p.z - cz;
      const r = Math.hypot(dx, dz) || 1;
      const scale = Math.max(0.15, (r - delta) / r);
      return { x: cx + dx * scale, z: cz + dz * scale };
    });
  }

  // ---------- Shared Architectural Helpers ----------
  function addPlinth(arch, pts, topY = 0.4, depth = PLINTH_D) {
    const outer = insetPoly(pts, -0.8);
    arch.addPolyPrism(outer, -depth, topY, COL.plinth, COL.plaza, COL.plinth);
  }

  function addGlassBand(glass, pts, y0, y1, roomW = 4.2, uSeed = 0) {
    let u = uSeed;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % pts.length];
      u = glass.addGlassWall(p0, p1, y0, y1, roomW, FLOOR_H, u, 0);
    }
  }

  function addFloorSlabStack(arch, pts, y0, floors, floorH = FLOOR_H, slabT = 0.44, overhang = 0.75) {
    const slabPts = insetPoly(pts, -overhang);
    for (let f = 0; f <= floors; f++) {
      const y = y0 + f * floorH;
      arch.addPolyPrism(slabPts, y - slabT, y, COL.white, COL.warmWhite, COL.timber);
    }
  }

  function addFinArray(fins, pts, y0, y1, spacing = 2.4, depth = 0.85, thick = 0.14, color = COL.fin, skipFn = null) {
    const h = y1 - y0;
    const cy = (y0 + y1) * 0.5;
    for (let i = 0; i < pts.length; i++) {
      if (skipFn && skipFn(i)) continue;
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < spacing * 0.7) continue;
      const nx = -dz / len, nz = dx / len;
      const rotY = Math.atan2(nx, nz);
      const count = Math.max(1, Math.floor(len / spacing));
      for (let k = 1; k < count; k++) {
        const t = k / count;
        const px = a.x + dx * t + nx * (depth * 0.46);
        const pz = a.z + dz * t + nz * (depth * 0.46);
        fins.add(px, cy, pz, thick, h, depth, rotY, color);
      }
    }
  }

  function addBalconyRail(fins, pts, y, railH = 1.05, postSpacing = 3.2) {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.8) continue;
      const rotY = Math.atan2(dx, dz);
      fins.add((a.x + b.x) * 0.5, y + railH, (a.z + b.z) * 0.5, 0.08, 0.07, len, rotY, COL.metalMid);
      const posts = Math.max(1, Math.floor(len / postSpacing));
      for (let k = 0; k < posts; k++) {
        const t = k / posts;
        fins.add(a.x + dx * t, y + railH * 0.5, a.z + dz * t, 0.07, railH, 0.07, rotY, COL.metalMid);
      }
    }
  }

  function addGlassBalustrade(clear, fins, pts, y, railH = 1.15) {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.8) continue;
      clear.addQuad(a.x, y, a.z, b.x, y, b.z, b.x, y + railH, b.z, a.x, y + railH, a.z, COL.white);
      const rotY = Math.atan2(dx, dz);
      fins.add((a.x + b.x) * 0.5, y + railH, (a.z + b.z) * 0.5, 0.07, 0.06, len, rotY, COL.metal);
    }
  }

  function addCable(metal, fins, a, b, radius = 0.14, anchorSize = 0.65) {
    metal.addTube(a.x, a.y, a.z, b.x, b.y, b.z, radius, radius, 5, COL.metal);
    if (anchorSize > 0 && fins) {
      fins.add(a.x, a.y, a.z, anchorSize, anchorSize * 0.7, anchorSize, 0, COL.metalMid);
      fins.add(b.x, b.y, b.z, anchorSize, anchorSize * 0.7, anchorSize, 0, COL.metalMid);
    }
  }

  // Real planter trough with visible soil fill + grounded rounded foliage lumps (ZERO floating!)
  function addPlanterStrip(fins, green, pts, y, width = 1.4, lush = 1.0, rng) {
    const greens = [COL.green1, COL.green2, COL.green3, COL.green4, COL.green5];
    const boxH = 0.72;
    const soilY = y + boxH - 0.08;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 2.0) continue;
      const rotY = Math.atan2(dx, dz);
      const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
      // Planter curb & soil core inside it
      fins.add(mx, y + boxH * 0.5, mz, width, boxH, len * 0.96, rotY, COL.planter);
      fins.add(mx, soilY, mz, width * 0.84, 0.12, len * 0.92, rotY, COL.soil);
      // Seated rounded shrub lobes embedded firmly INTO soilY (bottom well below soilY -> zero floating)
      const blobs = Math.max(2, Math.floor((len / 2.2) * lush));
      for (let k = 0; k < blobs; k++) {
        const t = (k + 0.5) / blobs;
        const bx = a.x + dx * t + (rng() - 0.5) * 0.25;
        const bz = a.z + dz * t + (rng() - 0.5) * 0.25;
        const r = (0.72 + rng() * 0.48) * Math.min(1.25, width * 0.68);
        const ry = r * 0.72;
        const col = greens[Math.floor(rng() * greens.length)];
        // Center at soilY + ry * 0.42 -> yBot = soilY - ry * 0.44 (firmly rooted in planter soil!)
        green.addRoundLobe(bx, soilY + ry * 0.42, bz, r, ry, r, col);
      }
    }
  }

  function addActiveGroundFloor(arch, glass, fins, green, outerPts, y0, lobbyH, rng, uSeed = 0) {
    const glassPts = insetPoly(outerPts, 2.4);
    addGlassBand(glass, glassPts, y0, y0 + lobbyH, 4.0, uSeed + 3);
    const canopyPts = insetPoly(outerPts, -1.1);
    arch.addPolyPrism(canopyPts, y0 + lobbyH - 0.62, y0 + lobbyH - 0.24, COL.timber, COL.timber, COL.timberDark);
    arch.addPolyPrism(canopyPts, y0 + lobbyH - 0.24, y0 + lobbyH + 0.14, COL.white, COL.warmWhite, COL.timber);
    const greens = [COL.green1, COL.green2, COL.green3, COL.green4, COL.green5];
    for (let i = 0; i < outerPts.length; i++) {
      const a = outerPts[i], b = outerPts[(i + 1) % outerPts.length];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const spans = Math.max(1, Math.round(len / 7.5));
      for (let k = 0; k < spans; k++) {
        const t = k / spans;
        const px = a.x + dx * t, pz = a.z + dz * t;
        arch.addCyl(px, y0, pz, 0.34, 0.28, y0 + lobbyH - 0.58, 6, COL.warmWhite, COL.warmWhite, COL.warmWhite, true);
      }
      if (len > 6.5 && i % 2 === 0) {
        const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
        const nx = -dz / len, nz = dx / len;
        const rotY = Math.atan2(dx, dz);
        fins.add(mx - nx * 1.1, y0 + 0.36, mz - nz * 1.1, 0.80, 0.48, 3.5, rotY, COL.timber);
        // Solid stone planter + soil bed + grounded rounded shrubs
        fins.add(mx + nx * 0.35, y0 + 0.34, mz + nz * 0.35, 1.35, 0.68, 3.6, rotY, COL.planter);
        fins.add(mx + nx * 0.35, y0 + 0.64, mz + nz * 0.35, 1.15, 0.10, 3.3, rotY, COL.soil);
        green.addRoundLobe(mx + nx * 0.35, y0 + 0.98, mz + nz * 0.35, 1.05, 0.72, 1.05, greens[i % greens.length]);
        green.addRoundLobe(mx + nx * 0.55, y0 + 0.92, mz + nz * 0.55, 0.78, 0.58, 0.78, greens[(i + 2) % greens.length]);
      }
    }
  }

  function addWorkingRoof(arch, fins, green, pts, y, rng, { trees = 4, solar = true, scrubbers = true } = {}) {
    const inner = insetPoly(pts, 1.4);
    arch.addPolyRing(pts, inner, y, y + 0.85, COL.white, COL.warmWhite, COL.white);
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const p of inner) {
      if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
    }
    const w = maxX - minX, d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;

    // Raised soil & lawn bed filling roof interior cleanly
    const lawnPts = insetPoly(inner, 0.9);
    const soilTop = y + 0.46;
    green.addPolyPrism(lawnPts, y + 0.02, soilTop, COL.soil, COL.green2, COL.soil, true);

    // Timber roof boardwalk
    arch.addBox(cx, y + 0.32, cz, w * 0.52, 0.34, 2.2, COL.timber, COL.timber, COL.timber);

    if (solar && w > 12 && d > 10) {
      const pw = Math.min(w * 0.36, 14), pd = Math.min(d * 0.28, 9);
      arch.addBox(cx - w * 0.16, soilTop + 0.18, cz - d * 0.18, pw, 0.22, pd, COL.metalMid, COL.solar, COL.metalMid);
    }

    if (scrubbers && w > 10) {
      const bankX = cx + w * 0.18, bankZ = cz - d * 0.16;
      const nFins = 6;
      for (let i = 0; i < nFins; i++) {
        fins.add(bankX + (i - (nFins - 1) * 0.5) * 0.9, y + 1.45, bankZ, 0.14, 2.4, 3.2, 0, COL.finWarm);
      }
    }

    // Trees planted cleanly INTO the roof soil bed (y = soilTop)
    const treeCount = Math.max(trees + 1, Math.round(trees * 1.35));
    for (let i = 0; i < treeCount; i++) {
      const ang = (i / Math.max(1, treeCount)) * Math.PI * 2 + rng() * 0.7;
      const rad = 0.18 + rng() * 0.24;
      const tx = cx + Math.cos(ang) * w * rad;
      const tz = cz + Math.sin(ang) * d * rad;
      green.addTree(tx, soilTop, tz, 4.0 + rng() * 2.2, 1.85 + rng() * 0.85, rng);
    }
  }

  function addMeshFromBucket(group, bucket, material, castShadow = true, receiveShadow = true) {
    const geo = bucket.toGeometry();
    if (!geo) return null;
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    group.add(mesh);
    return mesh;
  }

  function countGroupStats(obj) {
    let tris = 0;
    let drawCalls = 0;
    obj.traverse(child => {
      if (child.isInstancedMesh) {
        drawCalls += 1;
        const idx = child.geometry.index;
        const per = idx ? idx.count / 3 : child.geometry.attributes.position.count / 3;
        tris += per * child.count;
      } else if (child.isMesh) {
        drawCalls += 1;
        const idx = child.geometry.index;
        tris += idx ? idx.count / 3 : child.geometry.attributes.position.count / 3;
      }
    });
    return { tris: Math.round(tris), drawCalls };
  }

  function finalizeBuilding(group, farGroup, note, lodDist) {
    const nearStats = countGroupStats(group);
    const farStats = countGroupStats(farGroup);
    group.userData.far = farGroup;
    group.userData.lodDist = lodDist;
    group.userData.note = note;
    group.userData.stats = {
      tris: nearStats.tris,
      drawCalls: nearStats.drawCalls,
      farTris: farStats.tris,
      farDrawCalls: farStats.drawCalls,
    };
    return group;
  }

  // ---------- Animation Registries (zero per-frame allocations) ----------
  const animatedLifts = [];
  const animatedPods = [];

  // ============================================================================
  // 1. CONTROL CENTRE (The Bridge)
  // ============================================================================
  function controlCentre() {
    const rng = mulberry32(mixSeed(seed, 101));
    const group = new THREE.Group();
    group.name = 'ControlCentre';

    const arch = new GeoBucket();
    const glass = new GeoBucket(false);
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const cool = new GeoBucket();
    const fins = new InstCollector();

    const basePts = makePoly(12, 45, 38, Math.PI / 12);
    addPlinth(arch, basePts, 0.8);

    for (let s = 0; s < 3; s++) {
      const stepPts = makePoly(12, 46.5 - s * 1.1, 39.5 - s * 1.0, Math.PI / 12);
      arch.addPolyPrism(stepPts, s * 0.28, (s + 1) * 0.28, COL.plaza, COL.plaza, COL.plinth, true);
    }

    const f1Pts = makePoly(12, 41, 34, Math.PI / 12);
    addActiveGroundFloor(arch, glass, fins, green, f1Pts, 0.8, 5.2, rng, 11);

    // Floors 2–4: gently stepping terraces with deep overhangs & shading fins
    const tiers = [
      { rx: 38, rz: 31.5, y0: 6.0, h: FLOOR_H },
      { rx: 35, rz: 29.0, y0: 6.0 + FLOOR_H, h: FLOOR_H },
      { rx: 32, rz: 26.5, y0: 6.0 + FLOOR_H * 2, h: FLOOR_H },
    ];
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      const pts = makePoly(12, t.rx, t.rz, Math.PI / 12);
      const slab = makePoly(12, t.rx + 2.0, t.rz + 1.8, Math.PI / 12);
      addGlassBand(glass, pts, t.y0, t.y0 + t.h - 0.42, 4.2, 20 + i * 7);
      addFinArray(fins, pts, t.y0, t.y0 + t.h - 0.44, 2.2, 0.9, 0.14, COL.fin);
      arch.addPolyPrism(slab, t.y0 + t.h - 0.56, t.y0 + t.h - 0.24, COL.timber, COL.timber, COL.timberDark);
      arch.addPolyPrism(slab, t.y0 + t.h - 0.24, t.y0 + t.h, COL.coolStone, COL.warmWhite, COL.timber);
      addPlanterStrip(fins, green, makePoly(12, t.rx + 1.2, t.rz + 1.1, Math.PI / 12), t.y0, 1.25, 0.95, rng);
    }

    // Floor 5 (generous 5.4 m open ring garden with raised stone soil planter bed & clear headroom!)
    const yGarden = 6.0 + FLOOR_H * 3;
    const gardenH = 5.4;
    const corePts = makePoly(12, 22, 18.5, Math.PI / 12);
    addGlassBand(glass, corePts, yGarden, yGarden + gardenH, 4.0, 41);
    // Raised stone-curbed soil ring bed + rounded trees clearing the Bridge soffit cleanly
    const gardenOuter = makePoly(12, 32.0, 26.4, Math.PI / 12);
    const gardenInner = makePoly(12, 23.0, 19.4, Math.PI / 12);
    arch.addPolyRing(gardenOuter, gardenInner, yGarden, yGarden + 0.65, COL.planter, COL.soil, COL.planter);
    green.addPolyRing(insetPoly(gardenOuter, 0.4), insetPoly(gardenInner, -0.4), yGarden + 0.58, yGarden + 0.72, COL.soil, COL.green1, COL.soil);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.12;
      green.addTree(Math.cos(a) * 27.5, yGarden + 0.70, -Math.sin(a) * 22.8, 3.8 + (i % 2) * 0.5, 1.75, rng);
    }

    // Floor 6: THE BRIDGE — 360° panoramic transparent glass deck + calm cool-white interior (ONLY cool light)
    const yBridge = yGarden + gardenH;
    const bridgeH = 5.6;
    const bridgeOuter = makePoly(16, 34, 28, 0);
    const bridgeSlab = makePoly(16, 36.2, 30.0, 0);
    arch.addPolyPrism(bridgeSlab, yBridge - 0.68, yBridge, COL.white, COL.plaza, COL.timber);
    for (let i = 0; i < 16; i++) {
      const p0 = bridgeOuter[i], p1 = bridgeOuter[(i + 1) % 16];
      const q0 = { x: p0.x * 1.045, z: p0.z * 1.045 };
      const q1 = { x: p1.x * 1.045, z: p1.z * 1.045 };
      clear.addQuad(p0.x, yBridge, p0.z, p1.x, yBridge, p1.z, q1.x, yBridge + bridgeH, q1.z, q0.x, yBridge + bridgeH, q0.z, COL.white);
      fins.addOriented(
        { x: p0.x, y: yBridge, z: p0.z },
        { x: q0.x, y: yBridge + bridgeH, z: q0.z },
        0.16, 0.24, COL.metalMid
      );
    }

    arch.addCyl(0, yBridge, 0, 14, 14, yBridge + 0.65, 16, COL.warmWhite, COL.plazaDark, COL.warmWhite);
    arch.addPolyRing(makePoly(16, 24, 19.5), makePoly(16, 20.5, 16.5), yBridge, yBridge + 1.05, COL.frameDark, COL.metalMid, COL.frameDark);
    cool.addPolyRing(makePoly(16, 31, 25.5), makePoly(16, 24, 19.8), yBridge + bridgeH - 0.35, yBridge + bridgeH - 0.12, COL.white, COL.white, COL.white);
    cool.addPolyRing(makePoly(16, 13.5, 11.0), makePoly(16, 9.5, 7.6), yBridge + 0.7, yBridge + 1.15, COL.white, COL.white, COL.white);
    cool.addCyl(0, yBridge + 0.65, 0, 4.2, 4.2, yBridge + 1.05, 12, COL.white, COL.white, COL.white);

    // Wafer-thin cantilevered winged roof disc stayed by radial tension cables from central mast
    const yRoof = yBridge + bridgeH;
    const roofPts = makePoly(16, 40.5, 34.0, 0);
    arch.addPolyPrism(roofPts, yRoof, yRoof + 0.72, COL.white, COL.warmWhite, COL.white);
    arch.addPolyPrism(makePoly(16, 25, 20.5, 0), yRoof + 0.72, yRoof + 1.45, COL.warmWhite, COL.solar, COL.white);

    const mastTop = yRoof + 13.5;
    arch.addCyl(0, yRoof + 1.2, 0, 2.2, 0.38, mastTop, 10, COL.metal, COL.metal, COL.metal);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rx = Math.cos(a) * 37.5, rz = -Math.sin(a) * 31.2;
      arch.addTube(0, mastTop - 2.2, 0, rx, yRoof + 0.65, rz, 0.09, 0.09, 4, COL.metalMid);
      fins.add(rx, yRoof + 0.85, rz, 0.55, 0.55, 0.55, 0, COL.metalMid);
    }

    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    addMeshFromBucket(group, cool, matCoolLight, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // Faithful Far LOD (2 meshes: tiered stone/glass/recessed-garden + stay cables + glowing cool Bridge)
    const farGroup = new THREE.Group();
    const farBody = new GeoBucket();
    farBody.addPolyPrism(makePoly(12, 45, 38, Math.PI / 12), -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
    // Stepped tiers with mid blue-grey facade walls + warm stone overhangs
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      farBody.addPolyPrism(makePoly(12, t.rx, t.rz, Math.PI / 12), t.y0, t.y0 + t.h - 0.5, COL.farGlassCol, COL.farGlassCol, COL.farGlassCol, true, true);
      farBody.addPolyPrism(makePoly(12, t.rx + 2.0, t.rz + 1.8, Math.PI / 12), t.y0 + t.h - 0.55, t.y0 + t.h, COL.coolStone, COL.green2, COL.timber);
    }
    farBody.addPolyPrism(makePoly(12, 41, 34, Math.PI / 12), 0.8, 6.0, COL.farGlassCol, COL.white, COL.white, true);
    // Dark recessed garden ring + lush green ring bed
    farBody.addPolyPrism(makePoly(12, 22, 18.5, Math.PI / 12), yGarden, yBridge, COL.recessDark, COL.recessDark, COL.recessDark, true, true);
    farBody.addPolyRing(makePoly(12, 32, 26.4, Math.PI / 12), makePoly(12, 22.5, 19.0, Math.PI / 12), yGarden, yGarden + 1.9, COL.green1, COL.green2, COL.planter);
    // Bridge floor deck + winged roof + mast + 8 stay cables
    farBody.addPolyPrism(makePoly(12, 36.2, 30.0), yBridge - 0.65, yBridge, COL.white, COL.plaza, COL.timber);
    farBody.addPolyPrism(makePoly(12, 40.5, 34.0), yRoof, yRoof + 1.0, COL.white, COL.warmWhite, COL.white);
    farBody.addCyl(0, yRoof + 1.0, 0, 2.0, 0.4, mastTop, 6, COL.metal, COL.metal, COL.metal);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      farBody.addTube(0, mastTop - 2.0, 0, Math.cos(a) * 37.5, yRoof + 0.65, -Math.sin(a) * 31.2, 0.14, 0.14, 3, COL.metal);
    }
    const farCool = new GeoBucket();
    farCool.addPolyPrism(makePoly(12, 34.5, 28.5), yBridge, yRoof, COL.white, COL.white, COL.white);
    addMeshFromBucket(farGroup, farBody, matFar, true, true);
    addMeshFromBucket(farGroup, farCool, matCoolLight, false, false);

    return finalizeBuilding(
      group, farGroup,
      'The city bridge: tiered shaded ops decks, 5.4 m ring garden, and a 360° glass command floor with calm cool-white lighting.',
      700
    );
  }

  // ============================================================================
  // 2. COUNCIL HALL
  // ============================================================================
  function councilHall() {
    const rng = mulberry32(mixSeed(seed, 202));
    const group = new THREE.Group();
    group.name = 'CouncilHall';

    const arch = new GeoBucket();
    const metal = new GeoBucket();
    const glass = new GeoBucket(false);
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const fins = new InstCollector();

    const podBase = makeChamferRect(68, 56, 4);
    addPlinth(arch, podBase, 0.6);
    for (let s = 0; s < 5; s++) {
      const w = 66 - s * 1.8, d = 54 - s * 1.6;
      arch.addPolyPrism(makeChamferRect(w, d, 3.5), 0.6 + s * 0.36, 0.6 + (s + 1) * 0.36, COL.plaza, COL.plaza, COL.plinth, true);
    }
    const yPodium = 2.4;

    // Flanking civic botanical terraces: stone planter walls + soil fill + grounded multi-lobe trees
    for (const side of [-1, 1]) {
      const gx = side * 26.5;
      arch.addBox(gx, yPodium + 0.35, 0, 5.4, 0.70, 36.4, COL.planter, COL.soil, COL.planter);
      green.addBox(gx, yPodium + 0.68, 0, 4.6, 0.16, 35.2, COL.soil, COL.green2, COL.soil);
      for (let k = -3; k <= 3; k++) {
        green.addTree(gx, yPodium + 0.74, k * 4.8, 4.4 + (k % 2) * 0.7, 1.9, rng);
      }
    }

    // Open public hall & central elliptical glazed assembly chamber (38 m x 28 m, 12.6 m tall)
    const chamberH = 12.6;
    const chPts = makePoly(16, 19, 14, 0);
    addGlassBand(glass, chPts, yPodium, yPodium + chamberH, 3.8, 63);
    addFinArray(fins, chPts, yPodium, yPodium + chamberH, 1.85, 0.95, 0.14, COL.fin);

    // Open-air wraparound public gallery floor at mid-height
    const yGal = yPodium + 6.2;
    const galOuter = makePoly(16, 23.2, 17.8, 0);
    arch.addPolyRing(galOuter, chPts, yGal - 0.45, yGal, COL.white, COL.plaza, COL.timber);
    addGlassBalustrade(clear, fins, insetPoly(galOuter, 0.2), yGal, 1.1);

    // Sculptural open exterior stair linking podium to public gallery on +Z side
    const steps = 14;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const sx = -10 + t * 14;
      const sz = 16.5 + Math.sin(t * Math.PI) * 2.2;
      const sy = yPodium + t * (yGal - yPodium);
      arch.addBox(sx, sy + 0.14, sz, 1.2, 0.28, 3.2, COL.white, COL.plaza, COL.timber);
    }

    const yTopCh = yPodium + chamberH;
    arch.addPolyRing(makePoly(16, 20.5, 15.2), makePoly(16, 11, 8), yTopCh - 0.5, yTopCh + 0.2, COL.white, COL.warmWhite, COL.timber);

    // Light FLOATING ROOF (64 m x 52 m) on 16 ultra-slender tapered perimeter columns
    const yRoof = yPodium + 17.6;
    const roofOuter = makeChamferRect(64, 52, 5.5);
    const roofOculus = makePoly(16, 11.5, 8.5, 0);
    arch.addPolyPrism(roofOuter, yRoof, yRoof + 0.45, COL.timber, COL.timber, COL.timberDark);
    arch.addPolyPrism(roofOuter, yRoof + 0.45, yRoof + 1.20, COL.coolStone, COL.warmWhite, COL.timber);
    for (let i = -5; i <= 5; i++) {
      const rx = i * 5.2;
      if (Math.abs(rx) < 11) continue;
      fins.add(rx, yRoof - 0.24, 0, 0.34, 0.52, 46, 0, COL.timber);
    }

    const colPositions = [];
    for (let i = 0; i < 5; i++) {
      const x = -26 + i * 13;
      colPositions.push({ x, z: 21.5 }, { x, z: -21.5 });
    }
    for (let i = 1; i < 4; i++) {
      const z = -21.5 + i * 10.75;
      colPositions.push({ x: -26, z }, { x: 26, z });
    }
    for (const c of colPositions) {
      metal.addCyl(c.x, yPodium, c.z, 0.42, 0.26, yRoof, 8, COL.white, COL.metal, COL.metal);
      const angs = [0.7, 2.3, 3.9, 5.5];
      for (const a of angs) {
        metal.addTube(
          c.x, yRoof - 3.6, c.z,
          c.x + Math.cos(a) * 2.4, yRoof, c.z + Math.sin(a) * 2.4,
          0.06, 0.06, 4, COL.metalMid
        );
      }
    }

    // Clear-glass central oculus lantern rising above the floating roof
    for (let i = 0; i < 16; i++) {
      const a = roofOculus[i], b = roofOculus[(i + 1) % 16];
      clear.addQuad(a.x, yRoof + 1.20, a.z, b.x, yRoof + 1.20, b.z, b.x * 0.85, yRoof + 3.05, b.z * 0.85, a.x * 0.85, yRoof + 3.05, a.z * 0.85, COL.white);
      metal.addTube(a.x, yRoof + 1.20, a.z, a.x * 0.85, yRoof + 3.05, a.z * 0.85, 0.09, 0.09, 4, COL.metal);
    }
    clear.addPolyPrism(makePoly(16, 9.8, 7.2), yRoof + 3.0, yRoof + 3.1, COL.white, COL.white, COL.white);

    // Rooftop grounded planter beds with soil & seated rounded shrubs (ZERO floating!)
    addPlanterStrip(fins, green, makeChamferRect(59, 47, 4.5), yRoof + 1.20, 1.8, 0.72, rng);

    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // Faithful Far LOD (2 meshes: podium + 16 columns + timber-soffit roof + gardens, plus elliptical glazed chamber)
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farG = new GeoBucket(false);
    farB.addPolyPrism(podBase, -PLINTH_D, yPodium, COL.plinth, COL.plaza, COL.plinth);
    for (const side of [-1, 1]) {
      farB.addBox(side * 26.5, yPodium + 1.8, 0, 5.4, 3.4, 36.0, COL.green1, COL.green2, COL.planter);
    }
    addGlassBand(farG, makePoly(12, 19, 14), yPodium, yTopCh, 3.8, 63);
    farB.addPolyRing(makePoly(12, 23.2, 17.8), makePoly(12, 19, 14), yGal - 0.5, yGal, COL.white, COL.plaza, COL.timber);
    farB.addPolyPrism(roofOuter, yRoof, yRoof + 0.5, COL.timber, COL.timber, COL.timberDark);
    farB.addPolyPrism(roofOuter, yRoof + 0.5, yRoof + 1.25, COL.coolStone, COL.green2, COL.timber);
    farB.addPolyPrism(makePoly(10, 10.5, 7.8), yRoof + 1.25, yRoof + 3.0, COL.farGlassCol, COL.farGlassCol, COL.white, true);
    for (const c of colPositions) {
      farB.addCyl(c.x, yPodium, c.z, 0.42, 0.28, yRoof, 5, COL.white, COL.white, COL.white);
    }
    addMeshFromBucket(farGroup, farB, matFar);
    addMeshFromBucket(farGroup, farG, matGlass);

    return finalizeBuilding(
      group, farGroup,
      'Dignified open civic hall: a wide timber-soffited floating roof on slim cabled columns over a terraced public gallery.',
      600
    );
  }

  // ============================================================================
  // 3. CENTRAL LIFT HUB (8 glass shafts, real glass-and-frame cars + hoist cables + machine heads)
  // ============================================================================
  function liftHub(depth = 80) {
    const rng = mulberry32(mixSeed(seed, 303));
    const group = new THREE.Group();
    group.name = 'CentralLiftHub';
    const D = Math.max(24, depth);

    const arch = new GeoBucket();
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const fins = new InstCollector();

    // Round paved plaza (~140 m diameter, R = 70 m) with central atrium/shaft cutaway (R = 26 m)
    const plazaOuter = makePoly(32, 70, 70);
    const plazaInner = makePoly(32, 26.2, 26.2);
    arch.addPolyRing(plazaOuter, makePoly(32, 66, 66), -PLINTH_D, 0.0, COL.plinth, COL.plaza, COL.plinth);
    arch.addPolyRing(plazaOuter, plazaInner, -0.8, 0.25, COL.plinth, COL.plaza, COL.plinth);
    arch.addPolyRing(makePoly(32, 46, 46), makePoly(32, 43.5, 43.5), 0.25, 0.34, COL.plazaDark, COL.plazaDark, COL.plazaDark);
    arch.addPolyRing(makePoly(32, 27.6, 27.6), plazaInner, 0.25, 0.72, COL.white, COL.warmWhite, COL.white);
    addGlassBalustrade(clear, fins, makePoly(24, 26.6, 26.6), 0.72, 1.1);

    // Plaza planting islands with stone curbs, soil fill & grounded rounded trees
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + 0.12;
      const a1 = a0 + 0.42;
      const midA = (a0 + a1) * 0.5;
      const bx = Math.cos(midA) * 53, bz = -Math.sin(midA) * 53;
      const rotY = midA + Math.PI * 0.5;
      arch.addCyl(bx, 0.25, bz, 6.4, 6.2, 0.90, 10, COL.planter, COL.soil, COL.planter);
      green.addCyl(bx, 0.82, bz, 5.7, 5.7, 1.00, 10, COL.soil, COL.green2, COL.soil);
      green.addTree(bx + Math.cos(a0) * 2.1, 0.98, bz - Math.sin(a0) * 2.1, 5.8 + rng() * 1.8, 2.5, rng);
      green.addTree(bx - Math.cos(a0) * 1.9, 0.98, bz + Math.sin(a0) * 1.9, 4.6 + rng() * 1.5, 2.0, rng);
      const sx = Math.cos(midA) * 38.5, sz = -Math.sin(midA) * 38.5;
      fins.add(sx, 0.65, sz, 1.1, 0.55, 6.2, rotY, COL.timber);
    }

    // Calm, light CHECKPOINT GATE LINE at surface exits on the way UP (R = 29.2 m)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const gx = Math.cos(a) * 29.2, gz = -Math.sin(a) * 29.2;
      const rotY = a + Math.PI * 0.5;
      fins.add(gx - Math.sin(a) * 2.6, 1.85, gz - Math.cos(a) * 2.6, 0.24, 3.2, 0.65, rotY, COL.white);
      fins.add(gx + Math.sin(a) * 2.6, 1.85, gz + Math.cos(a) * 2.6, 0.24, 3.2, 0.65, rotY, COL.white);
      fins.add(gx, 3.45, gz, 5.6, 0.22, 0.72, rotY, COL.white);
      fins.add(gx, 1.15, gz, 4.4, 0.08, 0.14, rotY, COL.timber);
    }

    // Ring of 8 LARGE GLASS LIFT SHAFTS + rooftop hoist MACHINE HEADS
    const shaftR = 19.0;
    const aboveH = 30.0;
    const machineY = aboveH + 0.6;
    const belowY = -D;
    const shaftW = 6.8, shaftD = 4.8;
    const carConfigs = [];

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sx = Math.cos(a) * shaftR, sz = -Math.sin(a) * shaftR;
      const ca = Math.cos(a), sa = -Math.sin(a);
      const tx = -Math.sin(a), tz = -Math.cos(a);

      const hw = shaftW * 0.5, hd = shaftD * 0.5;
      const corners = [
        { x: sx - tx * hw + ca * hd, z: sz - tz * hw + sa * hd },
        { x: sx + tx * hw + ca * hd, z: sz + tz * hw + sa * hd },
        { x: sx + tx * hw - ca * hd, z: sz + tz * hw - sa * hd },
        { x: sx - tx * hw - ca * hd, z: sz - tz * hw - sa * hd },
      ];

      // Crystal-clear glass shaft walls from -depth up to +30 m
      for (let e = 0; e < 4; e++) {
        const p0 = corners[e], p1 = corners[(e + 1) % 4];
        clear.addQuad(p0.x, belowY, p0.z, p1.x, belowY, p1.z, p1.x, aboveH, p1.z, p0.x, aboveH, p0.z, COL.white);
      }

      const totalH = aboveH - belowY;
      const midY = (aboveH + belowY) * 0.5;
      const rotY = Math.atan2(ca, sa);
      for (const c of corners) {
        fins.add(c.x, midY, c.z, 0.24, totalH, 0.24, rotY, COL.metalMid);
      }

      for (let y = belowY; y <= aboveH; y += 10) {
        fins.add(sx, y, sz, shaftD + 0.4, 0.22, 0.20, rotY, COL.white);
      }

      // Hoist MACHINE HEAD mounted cleanly at the top of each shaft (drum housing + motor collar)
      arch.addCyl(sx, aboveH + 0.1, sz, 2.2, 1.9, aboveH + 1.55, 10, COL.metal, COL.white, COL.metalMid);
      arch.addCyl(sx, aboveH + 1.55, sz, 1.2, 0.9, aboveH + 2.2, 8, COL.metalMid, COL.metal, COL.metalMid);

      // Boarding bridge walkway connecting shaft outward to surface plaza
      const bx = Math.cos(a) * 24.0, bz = -Math.sin(a) * 24.0;
      fins.add(bx, 0.05, bz, 5.2, 0.36, 4.6, rotY, COL.timber);

      carConfigs.push({
        x: sx, z: sz, ca, sa, tx, tz, rotY,
        phase: (i / 8) * Math.PI * 2,
        speed: 0.24 + (i % 3) * 0.045,
        minY: belowY + 3.2,
        maxY: aboveH - 4.0,
        machineY,
      });
    }

    // Subterranean atrium intermediate deck rings
    const levels = [{ y: -18 }, { y: -42 }, { y: -62 }];
    for (const lv of levels) {
      if (lv.y <= belowY + 6) continue;
      arch.addPolyRing(makePoly(24, 27.5, 27.5), makePoly(24, 22.8, 22.8), lv.y - 0.8, lv.y, COL.warmWhite, COL.plaza, COL.timber);
      arch.addPolyRing(makePoly(24, 15.2, 15.2), makePoly(24, 13.0, 13.0), lv.y - 0.7, lv.y, COL.white, COL.plazaDark, COL.white);
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        arch.addTube(
          Math.cos(a) * 14.5, lv.y - 0.35, -Math.sin(a) * 14.5,
          Math.cos(a) * 23.2, lv.y - 0.35, -Math.sin(a) * 23.2,
          0.32, 0.32, 4, COL.metal
        );
      }
    }

    // Lower boarding platform at y = -depth
    arch.addPolyPrism(makePoly(24, 34, 34), belowY - 2.6, belowY, COL.plinth, COL.plaza, COL.plinth);
    arch.addPolyRing(makePoly(24, 33.2, 33.2), makePoly(24, 14.0, 14.0), belowY, belowY + 0.35, COL.warmWhite, COL.timber, COL.warmWhite);
    arch.addCyl(0, belowY, 0, 7.5, 6.2, belowY + 1.4, 16, COL.planter, COL.soil, COL.planter);
    green.addCyl(0, belowY + 1.32, 0, 6.0, 6.0, belowY + 1.48, 12, COL.soil, COL.green2, COL.soil);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const rx = Math.cos(a) * 26.8, rz = -Math.sin(a) * 26.8;
      arch.addTube(rx, belowY, rz, rx, 0.2, rz, 0.45, 0.45, 6, COL.metal);
    }

    // Above ground: Cable-hung light ring canopy tying all 8 shafts at y = 30 m
    const canopyOuter = makePoly(32, 36.5, 36.5);
    const canopyInner = makePoly(32, 12.2, 12.2);
    arch.addPolyRing(canopyOuter, makePoly(32, 33.8, 33.8), aboveH - 0.55, aboveH + 0.35, COL.white, COL.warmWhite, COL.timber);
    arch.addPolyRing(makePoly(32, 14.5, 14.5), canopyInner, aboveH - 0.55, aboveH + 0.35, COL.white, COL.warmWhite, COL.timber);
    clear.addPolyRing(makePoly(32, 34.0, 34.0), makePoly(32, 14.3, 14.3), aboveH + 0.1, aboveH + 0.22, COL.white, COL.white, COL.white);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rMid = 24.2;
      fins.add(Math.cos(a) * rMid, aboveH - 0.22, -Math.sin(a) * rMid, 0.22, 0.42, 19.6, a + Math.PI * 0.5, COL.timber);
    }

    // 8 slender perimeter suspension masts + radial tension cables (merged in arch to keep <= 6 DCs)
    const mastR = 39.5;
    const mastH = aboveH + 12.0;
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const mx = Math.cos(a) * mastR, mz = -Math.sin(a) * mastR;
      const topX = Math.cos(a) * (mastR + 2.8), topZ = -Math.sin(a) * (mastR + 2.8);
      arch.addTube(mx, 0.2, mz, topX, mastH, topZ, 0.55, 0.22, 6, COL.white);
      addCable(arch, fins, { x: topX, y: mastH - 0.8, z: topZ }, { x: Math.cos(a) * 35.5, y: aboveH + 0.3, z: -Math.sin(a) * 35.5 }, 0.10, 0.45);
      addCable(arch, fins, { x: topX, y: mastH - 0.8, z: topZ }, { x: Math.cos(a) * 14.0, y: aboveH + 0.3, z: -Math.sin(a) * 14.0 }, 0.09, 0.40);
      addCable(arch, fins, { x: topX, y: mastH - 0.8, z: topZ }, { x: Math.cos(a) * 51.0, y: 0.3, z: -Math.sin(a) * 51.0 }, 0.11, 0.65);
    }

    // Animated InstancedMesh of 8 detailed glass-and-frame LIFT CARS (matCarCabin: pale frame, timber floor, warm ceiling glow)
    const carInst = new THREE.InstancedMesh(liftCarGeo, matCarCabin, 8);
    // Animated InstancedMesh of 16 twin vertical HOIST CABLES (2 per car) stretching from car roof up to machine head
    const cableInst = new THREE.InstancedMesh(unitBoxGeo, matFinInst, 16);
    for (let i = 0; i < 8; i++) {
      const c = carConfigs[i];
      const y = 4 + i * 2;
      _dummy.position.set(c.x, y, c.z);
      _dummy.rotation.set(0, c.rotY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      carInst.setMatrixAt(i, _dummy.matrix);
      carInst.setColorAt(i, COL.pureWhite);

      const topY = c.machineY;
      const botY = y + 1.85;
      const len = Math.max(0.2, topY - botY);
      const midY = (topY + botY) * 0.5;
      for (let k = 0; k < 2; k++) {
        const off = k === 0 ? -0.95 : 0.95;
        _dummy.position.set(c.x + c.ca * off, midY, c.z + c.sa * off);
        _dummy.rotation.set(0, c.rotY, 0);
        _dummy.scale.set(0.08, len, 0.08);
        _dummy.updateMatrix();
        cableInst.setMatrixAt(i * 2 + k, _dummy.matrix);
        cableInst.setColorAt(i * 2 + k, COL.metalDark);
      }
    }
    carInst.instanceMatrix.needsUpdate = true;
    if (carInst.instanceColor) carInst.instanceColor.needsUpdate = true;
    cableInst.instanceMatrix.needsUpdate = true;
    if (cableInst.instanceColor) cableInst.instanceColor.needsUpdate = true;
    carInst.castShadow = false;
    carInst.receiveShadow = false;
    cableInst.castShadow = false;
    cableInst.receiveShadow = false;
    animatedLifts.push({ carMesh: carInst, cableMesh: cableInst, cars: carConfigs });

    // 6 draw calls exact: arch, green, clear, fins, carInst, cableInst
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);
    group.add(carInst);
    group.add(cableInst);

    // Faithful Far LOD (2 meshes: plaza + 8 islands + 8 masts/cables + canopy + underground decks/platform, plus 8 glass shafts)
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farG = new GeoBucket();
    farB.addPolyRing(makePoly(24, 70, 70), makePoly(24, 26, 26), -PLINTH_D, 0.3, COL.plinth, COL.plaza, COL.plinth);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ma = ((i + 0.5) / 8) * Math.PI * 2;
      // Green tree island
      farB.addCyl(Math.cos(ma) * 53, 0.3, -Math.sin(ma) * 53, 6.0, 5.4, 3.8, 7, COL.green1, COL.green2, COL.planter);
      // Individual glass shaft + top machine head
      const sx = Math.cos(a) * shaftR, sz = -Math.sin(a) * shaftR;
      farG.addCyl(sx, belowY, sz, 2.8, 2.8, aboveH, 6, COL.white, COL.white, COL.white, true);
      farB.addCyl(sx, aboveH, sz, 2.0, 1.6, aboveH + 2.0, 6, COL.metal, COL.white, COL.metal);
      // Suspension mast + thin stay cables
      const mx = Math.cos(ma) * mastR, mz = -Math.sin(ma) * mastR;
      const topX = Math.cos(ma) * (mastR + 2.8), topZ = -Math.sin(ma) * (mastR + 2.8);
      farB.addTube(mx, 0.3, mz, topX, mastH, topZ, 0.55, 0.25, 4, COL.white);
      farB.addTube(topX, mastH - 0.8, topZ, Math.cos(ma) * 35.5, aboveH + 0.3, -Math.sin(ma) * 35.5, 0.14, 0.14, 3, COL.metal);
      farB.addTube(topX, mastH - 0.8, topZ, Math.cos(ma) * 51.0, 0.3, -Math.sin(ma) * 51.0, 0.14, 0.14, 3, COL.metal);
    }
    farB.addPolyRing(makePoly(24, 36.5, 36.5), makePoly(24, 12.2, 12.2), aboveH - 0.6, aboveH + 0.5, COL.white, COL.warmWhite, COL.timber);
    for (const lv of levels) {
      if (lv.y > belowY + 6) farB.addPolyRing(makePoly(16, 27.5, 27.5), makePoly(16, 22.8, 22.8), lv.y - 0.8, lv.y, COL.warmWhite, COL.plaza, COL.timber);
    }
    farB.addPolyPrism(makePoly(16, 34, 34), belowY - 2.4, belowY, COL.plinth, COL.plaza, COL.plinth);
    addMeshFromBucket(farGroup, farB, matFar);
    addMeshFromBucket(farGroup, farG, matClearGlass, false, false);

    return finalizeBuilding(
      group, farGroup,
      `Main vertical artery: 8 clear-glass shafts (30 m above, ${D} m below) with framed glass lift cabins, animated hoist cables & machine heads.`,
      800
    );
  }

  // ============================================================================
  // 4. MAIN HOSPITAL (calm terraced healing gardens + rooftop medical drone pad)
  // ============================================================================
  function hospital() {
    const rng = mulberry32(mixSeed(seed, 404));
    const group = new THREE.Group();
    group.name = 'MainHospital';

    const arch = new GeoBucket();
    const glass = new GeoBucket(false);
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const glow = new GeoBucket();
    const fins = new InstCollector();

    const basePts = makeChamferRect(78, 54, 6);
    addPlinth(arch, basePts, 0.5);

    const f1Pts = makeChamferRect(74, 48, 5.5, 0, -1.5);
    addActiveGroundFloor(arch, glass, fins, green, f1Pts, 0.5, 4.8, rng, 31);

    // Clear-glass cantilevered shuttle arrival canopy on +Z
    arch.addBox(0, 5.4, 24.8, 22, 0.38, 7.6, COL.white, COL.warmWhite, COL.timber);
    clear.addBox(0, 5.65, 25.0, 19, 0.10, 5.6, COL.white);
    arch.addCyl(-9.5, 0.5, 27.2, 0.28, 0.22, 5.3, 6, COL.white, COL.white, COL.white);
    arch.addCyl(9.5, 0.5, 27.2, 0.28, 0.22, 5.3, 6, COL.white, COL.white, COL.white);

    // Tier 1: Floors 2–4
    const t1Pts = makeChamferRect(72, 46, 5.5, 0, -2.0);
    const yT1 = 5.3;
    addGlassBand(glass, t1Pts, yT1, yT1 + FLOOR_H * 3, 4.0, 71);
    for (let f = 0; f <= 3; f++) {
      const ys = yT1 + f * FLOOR_H;
      arch.addPolyPrism(insetPoly(t1Pts, -1.15), ys - 0.44, ys, COL.sandStone, COL.warmWhite, COL.timber);
    }
    addFinArray(fins, t1Pts, yT1, yT1 + FLOOR_H * 3, 2.1, 0.85, 0.14, COL.finWarm);

    // Tier 2: Floors 5–7
    const yT2 = yT1 + FLOOR_H * 3;
    const t2Pts = makeChamferRect(58, 34, 4.5, 0, -7.2);
    addGlassBand(glass, t2Pts, yT2, yT2 + FLOOR_H * 3, 4.0, 89);
    for (let f = 0; f <= 3; f++) {
      const ys = yT2 + f * FLOOR_H;
      arch.addPolyPrism(insetPoly(t2Pts, -1.1), ys - 0.44, ys, COL.sandStone, COL.warmWhite, COL.timber);
    }
    addFinArray(fins, t2Pts, yT2, yT2 + FLOOR_H * 3, 2.0, 0.85, 0.14, COL.fin);

    // Healing garden terrace 1: raised stone soil bed + grounded trees & shrubs
    arch.addBox(0, yT2 + 0.30, 15.8, 65, 0.60, 10.6, COL.planter, COL.soil, COL.planter);
    green.addBox(0, yT2 + 0.56, 15.8, 63, 0.18, 9.8, COL.soil, COL.green2, COL.soil);
    arch.addBox(0, yT2 + 0.24, 12.6, 58, 0.36, 2.8, COL.timber, COL.timber, COL.timberDark);
    addBalconyRail(fins, makeChamferRect(73.2, 47.2, 5.5, 0, -2.0), yT2, 1.1, 3.2);
    for (let x = -28; x <= 28; x += 6.2) {
      green.addTree(x, yT2 + 0.64, 17.8 + (x % 2) * 0.8, 4.4 + rng() * 1.4, 2.0, rng);
      green.addRoundLobe(x + 2.5, yT2 + 1.02, 15.6, 1.25, 0.82, 1.25, x % 2 === 0 ? COL.green1 : COL.green4);
      fins.add(x, yT2 + 2.85, 12.6, 0.26, 0.34, 4.0, 0, COL.timber);
    }

    // Tier 3: Floors 8–10
    const yT3 = yT2 + FLOOR_H * 3;
    const t3Pts = makeChamferRect(44, 24, 3.8, 0, -11.5);
    addGlassBand(glass, t3Pts, yT3, yT3 + FLOOR_H * 3, 4.0, 107);
    addFloorSlabStack(arch, t3Pts, yT3, 3, FLOOR_H, 0.42, 1.0);
    addFinArray(fins, t3Pts, yT3, yT3 + FLOOR_H * 3, 1.9, 0.85, 0.14, COL.finWarm);

    // Healing garden terrace 2: raised stone soil bed + grounded trees
    arch.addBox(0, yT3 + 0.30, 5.2, 51, 0.60, 7.6, COL.planter, COL.soil, COL.planter);
    green.addBox(0, yT3 + 0.56, 5.2, 49, 0.18, 6.8, COL.soil, COL.green1, COL.soil);
    addBalconyRail(fins, makeChamferRect(59, 35, 4.5, 0, -7.2), yT3, 1.1, 3.2);
    for (let x = -21; x <= 21; x += 6.0) {
      green.addTree(x, yT3 + 0.64, 5.8, 4.0 + rng() * 1.3, 1.85, rng);
    }

    // ROOF: Cantilevered circular medical drone landing pad + transfer vestibule + roof garden
    const yRoof = yT3 + FLOOR_H * 3;
    const padX = 11.5, padZ = -11.5, padR = 11.2;
    arch.addCyl(padX, yRoof, padZ, padR - 1.2, padR, yRoof + 1.15, 20, COL.white, COL.padDeck, COL.timber);
    arch.addPolyRing(makePoly(20, padR, padR, 0, padX, padZ), makePoly(20, padR - 1.1, padR - 1.1, 0, padX, padZ), yRoof + 1.15, yRoof + 1.24, COL.padAccent, COL.padAccent, COL.padAccent);
    const py = yRoof + 1.24;
    arch.addBox(padX - 2.6, py, padZ, 1.1, 0.08, 6.6, COL.white, COL.white, COL.white);
    arch.addBox(padX + 2.6, py, padZ, 1.1, 0.08, 6.6, COL.white, COL.white, COL.white);
    arch.addBox(padX, py, padZ, 5.2, 0.08, 1.1, COL.white, COL.white, COL.white);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      glow.addBox(padX + Math.cos(a) * (padR - 0.55), py + 0.14, padZ - Math.sin(a) * (padR - 0.55), 0.45, 0.24, 0.45, COL.white);
    }

    const vestX = -7.5, vestZ = -11.5;
    arch.addBox(vestX, yRoof + 3.4, vestZ, 13, 0.36, 9, COL.white, COL.warmWhite, COL.timber);
    clear.addBox(vestX, yRoof + 1.7, vestZ, 11.8, 3.2, 7.8, COL.white);
    arch.addBox(-15.5, yRoof + 0.30, -11.5, 10.0, 0.60, 17.0, COL.planter, COL.soil, COL.planter);
    green.addBox(-15.5, yRoof + 0.56, -11.5, 9.2, 0.16, 16.0, COL.soil, COL.green2, COL.soil);
    green.addTree(-16.2, yRoof + 0.62, -15.5, 3.8, 1.7, rng);
    green.addTree(-15.0, yRoof + 0.62, -7.5, 3.4, 1.5, rng);

    glow.addBox(0, 4.75, 22.8, 18, 0.24, 0.32, COL.white);

    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    addMeshFromBucket(group, glow, matWarmGlow, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // Faithful Far LOD (2 meshes: 3 stepped sandstone tiers + green terrace bands + drone pad + glass facades)
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farG = new GeoBucket(false);
    farB.addPolyPrism(basePts, -PLINTH_D, 0.5, COL.plinth, COL.plaza, COL.plinth);
    addGlassBand(farG, t1Pts, 0.5, yT2, 4.0, 71);
    farB.addPolyPrism(insetPoly(t1Pts, -1.1), yT2 - 0.5, yT2 + 0.2, COL.sandStone, COL.warmWhite, COL.timber);
    farB.addBox(0, yT2 + 1.3, 15.8, 63, 2.2, 9.8, COL.green1, COL.green2, COL.planter);
    addGlassBand(farG, t2Pts, yT2, yT3, 4.0, 89);
    farB.addPolyPrism(insetPoly(t2Pts, -1.0), yT3 - 0.5, yT3 + 0.2, COL.sandStone, COL.warmWhite, COL.timber);
    farB.addBox(0, yT3 + 1.2, 5.2, 49, 2.0, 6.8, COL.green1, COL.green2, COL.planter);
    addGlassBand(farG, t3Pts, yT3, yRoof, 4.0, 107);
    farB.addPolyPrism(insetPoly(t3Pts, -0.9), yRoof - 0.5, yRoof + 0.2, COL.white, COL.green2, COL.timber);
    farB.addCyl(padX, yRoof, padZ, padR - 1, padR, yRoof + 1.25, 12, COL.white, COL.padDeck, COL.timber);
    farB.addBox(0, 5.4, 24.8, 22, 0.5, 7.6, COL.white, COL.warmWhite, COL.timber);
    addMeshFromBucket(farGroup, farB, matFar);
    addMeshFromBucket(farGroup, farG, matGlass);

    return finalizeBuilding(
      group, farGroup,
      'Calm 10-floor stepped healing hospital with sunlit planted patient terraces and a cantilevered medical drone pad.',
      650
    );
  }

  // ============================================================================
  // 5. THE SPINE (slender lattice mast + dome-repair cranes + rack-and-pinion climbing pods)
  // ============================================================================
  function spine(h = 600) {
    const rng = mulberry32(mixSeed(seed, 505));
    const group = new THREE.Group();
    group.name = 'TheSpine';
    const H = Math.max(180, h);

    const arch = new GeoBucket();
    const metal = new GeoBucket();
    const glass = new GeoBucket(false);
    const fins = new InstCollector();

    const basePts = makePoly(18, 24, 24);
    addPlinth(arch, basePts, 0.8);
    const hubPts = makePoly(12, 14.5, 14.5);
    addGlassBand(glass, hubPts, 0.8, 12.0, 3.8, 131);
    arch.addPolyPrism(makePoly(12, 16.5, 16.5), 11.6, 12.4, COL.white, COL.warmWhite, COL.timber);
    addFinArray(fins, hubPts, 0.8, 11.6, 2.2, 0.7, 0.14, COL.fin);

    const bays = Math.min(38, Math.max(20, Math.round(H / 18)));
    const bayH = (H - 18) / bays;
    const chordR = (y) => {
      const t = Math.min(1, Math.max(0, y / H));
      return 14.2 * Math.pow(1 - t * 0.56, 1.15);
    };
    // Exact radius of the rack-and-pinion rail mounted just outside each face midpoint
    const railR = (y) => chordR(y) * 0.5 + 0.65;

    const legAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

    for (let k = 0; k < 3; k++) {
      const a = legAngles[k];
      const footX = Math.cos(a) * 21.5, footZ = -Math.sin(a) * 21.5;
      const hipX = Math.cos(a) * chordR(22), hipZ = -Math.sin(a) * chordR(22);
      metal.addTube(footX, 0.6, footZ, hipX, 22, hipZ, 1.45, 1.05, 6, COL.white);
      arch.addBox(footX, 1.8, footZ, 4.4, 3.2, 4.4, COL.plinth, COL.white, COL.plinth);
    }

    // Lattice shaft bays + VISIBLE RACK-AND-PINION CLIMBER RAILS on all 3 faces (no cables!)
    for (let b = 0; b < bays; b++) {
      const y0 = 18 + b * bayH;
      const y1 = y0 + bayH;
      const r0 = chordR(y0), r1 = chordR(y1);
      const rr0 = railR(y0), rr1 = railR(y1);
      const chordRad = 0.85 - (b / bays) * 0.35;

      for (let k = 0; k < 3; k++) {
        const a0 = legAngles[k];
        const a1 = legAngles[(k + 1) % 3];
        const p0 = { x: Math.cos(a0) * r0, y: y0, z: -Math.sin(a0) * r0 };
        const p1 = { x: Math.cos(a0) * r1, y: y1, z: -Math.sin(a0) * r1 };
        const q0 = { x: Math.cos(a1) * r0, y: y0, z: -Math.sin(a1) * r0 };
        const q1 = { x: Math.cos(a1) * r1, y: y1, z: -Math.sin(a1) * r1 };

        metal.addTube(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, chordRad, chordRad * 0.98, 6, COL.white);
        metal.addTube(p1.x, p1.y, p1.z, q1.x, q1.y, q1.z, 0.32, 0.32, 4, COL.metal);
        metal.addTube(p0.x, p0.y, p0.z, q1.x, q1.y, q1.z, 0.24, 0.24, 4, COL.metalMid);
        if (b % 2 === 0) {
          metal.addTube(q0.x, q0.y, q0.z, p1.x, p1.y, p1.z, 0.22, 0.22, 4, COL.metalMid);
        }

        // Twin vertical rack-and-pinion guide rails + central toothed rack beam along face midpoint
        const fa = a0 + Math.PI / 3;
        const ca = Math.cos(fa), sa = -Math.sin(fa);
        const tx = -Math.sin(fa), tz = -Math.cos(fa);
        for (const off of [-0.62, 0.62]) {
          metal.addTube(
            ca * rr0 + tx * off, y0, sa * rr0 + tz * off,
            ca * rr1 + tx * off, y1, sa * rr1 + tz * off,
            0.14, 0.14, 4, COL.metalMid
          );
        }
        // Central toothed rack bar
        metal.addTube(ca * rr0, y0, sa * rr0, ca * rr1, y1, sa * rr1, 0.18, 0.18, 4, COL.frameDark);
        // Tie-back bracket anchoring rail to the horizontal bay girder
        metal.addTube(ca * (r1 * 0.5), y1, sa * (r1 * 0.5), ca * rr1, y1, sa * rr1, 0.16, 0.16, 4, COL.metal);
      }
    }

    // Two slender central glass maintenance core tubes running up the spine
    for (const side of [-1, 1]) {
      const corePts = makePoly(8, 2.3, 2.3, 0, side * 2.5, 0);
      addGlassBand(glass, corePts, 12, H - 16, 4.0, 150 + side * 7);
    }

    // Floating tension outrigger rings + guy cables + 2 transfer/sensor decks
    const ringFracs = [0.24, 0.48, 0.72, 0.90];
    for (let i = 0; i < ringFracs.length; i++) {
      const y = H * ringFracs[i];
      const rCore = chordR(y);
      const rOut = rCore + 6.5 - i * 0.7;
      for (let k = 0; k < 6; k++) {
        const a0 = (k / 6) * Math.PI * 2;
        const a1 = ((k + 1) / 6) * Math.PI * 2;
        metal.addTube(
          Math.cos(a0) * rOut, y, -Math.sin(a0) * rOut,
          Math.cos(a1) * rOut, y, -Math.sin(a1) * rOut,
          0.32, 0.32, 4, COL.white
        );
      }
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        const ox = Math.cos(a) * rOut, oz = -Math.sin(a) * rOut;
        metal.addTube(Math.cos(a) * rCore, y, -Math.sin(a) * rCore, ox, y, oz, 0.38, 0.24, 4, COL.metal);
        fins.add(ox, y, oz, 0.9, 0.9, 0.9, 0, COL.metalMid);
        const yBelow = i === 0 ? 1.5 : H * ringFracs[i - 1];
        const rBelow = i === 0 ? 22.0 : chordR(yBelow) + 6.5 - (i - 1) * 0.7;
        addCable(metal, null, { x: ox, y, z: oz }, { x: Math.cos(a) * rBelow, y: yBelow, z: -Math.sin(a) * rBelow }, 0.14, 0);
      }
      if (i === 0 || i === 2) {
        const deckPts = makePoly(12, rCore + 4.2, rCore + 4.2);
        arch.addPolyPrism(deckPts, y - 0.75, y + 0.15, COL.white, COL.warmWhite, COL.timber);
        addBalconyRail(fins, insetPoly(deckPts, 0.25), y + 0.15, 1.05, 3.0);
        addFinArray(fins, insetPoly(deckPts, 1.5), y + 0.15, y + 3.2, 2.2, 0.65, 0.12, COL.finWarm);
      }
    }

    // Crown dome-repair cranes at y = H
    const yCrane = H - 8;
    arch.addCyl(0, yCrane - 2, 0, 8.2, 7.6, yCrane + 2.8, 12, COL.white, COL.warmWhite, COL.timber);
    const armSpan = 36;
    for (const dir of [-1, 1]) {
      const x0 = 0, x1 = dir * armSpan;
      metal.addTube(x0, yCrane + 3.2, 0, x1, yCrane + 11.5, 0, 0.65, 0.28, 5, COL.white);
      metal.addTube(x0, yCrane + 0.4, -1.8, x1, yCrane + 9.2, -0.5, 0.42, 0.20, 4, COL.metal);
      metal.addTube(x0, yCrane + 0.4,  1.8, x1, yCrane + 9.2,  0.5, 0.42, 0.20, 4, COL.metal);
      metal.addTube(0, yCrane + 2.5, 0, 0, yCrane + 22, 0, 0.72, 0.18, 6, COL.white);
      addCable(metal, fins, { x: 0, y: yCrane + 20.5, z: 0 }, { x: x1, y: yCrane + 11.5, z: 0 }, 0.12, 0.5);
      const tx = dir * (armSpan * 0.68);
      arch.addBox(tx, yCrane + 6.4, 0, 4.2, 2.2, 2.6, COL.warmWhite, COL.white, COL.timber);
      metal.addTube(tx, yCrane + 9.8, 0, tx, yCrane + 7.4, 0, 0.08, 0.08, 4, COL.metalMid);
    }

    // Animated InstancedMesh of 6 RACK-AND-PINION CLIMBING GLASS-AND-FRAME PODS (no cable!)
    const podConfigs = [];
    const podInst = new THREE.InstancedMesh(spinePodGeo, matCarCabin, 6);
    for (let i = 0; i < 6; i++) {
      const a = legAngles[i % 3] + Math.PI / 3;
      const cfg = {
        angle: a,
        phase: (i / 6) * Math.PI * 2,
        speed: 0.10 + (i % 3) * 0.025,
        minY: 22,
        maxY: H - 24,
      };
      podConfigs.push(cfg);
      const y = 60 + i * 70;
      const r = railR(y) + 1.55;
      _dummy.position.set(Math.cos(a) * r, y, -Math.sin(a) * r);
      _dummy.rotation.set(0, a, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      podInst.setMatrixAt(i, _dummy.matrix);
      podInst.setColorAt(i, COL.pureWhite);
    }
    podInst.instanceMatrix.needsUpdate = true;
    if (podInst.instanceColor) podInst.instanceColor.needsUpdate = true;
    animatedPods.push({ mesh: podInst, pods: podConfigs, railR });

    // 5 draw calls exact: arch, metal, glass, fins, podInst
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, glass, matGlass);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);
    group.add(podInst);

    // Faithful Far LOD (2 meshes: 3 open tapered chords + guy cables + outrigger rings + twin crane arms, plus glass hub/cores)
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farG = new GeoBucket(false);
    farB.addPolyPrism(makePoly(12, 24, 24), -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
    addGlassBand(farG, makePoly(8, 14.5, 14.5), 0.8, 12.0, 3.8, 131);
    addGlassBand(farG, makePoly(6, 3.2, 3.2), 12.0, H - 16, 4.0, 150);
    // 3 open primary chords segmented cleanly so the lattice reads open even at 2 km!
    const segYs = [18, H * 0.24, H * 0.48, H * 0.72, H * 0.90, H];
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k];
      farB.addTube(Math.cos(a) * 21.5, 0.8, -Math.sin(a) * 21.5, Math.cos(a) * chordR(18), 18, -Math.sin(a) * chordR(18), 1.4, 1.0, 4, COL.white);
      for (let s = 0; s < segYs.length - 1; s++) {
        const y0 = segYs[s], y1 = segYs[s + 1];
        const r0 = chordR(y0), r1 = chordR(y1);
        farB.addTube(Math.cos(a) * r0, y0, -Math.sin(a) * r0, Math.cos(a) * r1, y1, -Math.sin(a) * r1, 0.85 - s * 0.08, 0.78 - s * 0.08, 4, COL.white);
        // Horizontal triangle tie at each ring
        const a1 = legAngles[(k + 1) % 3];
        farB.addTube(Math.cos(a) * r1, y1, -Math.sin(a) * r1, Math.cos(a1) * r1, y1, -Math.sin(a1) * r1, 0.35, 0.35, 3, COL.metal);
      }
    }
    for (let i = 0; i < ringFracs.length; i++) {
      const y = H * ringFracs[i];
      const rCore = chordR(y);
      const rOut = rCore + 6.5 - i * 0.7;
      farB.addPolyRing(makePoly(6, rOut, rOut), makePoly(6, rOut - 0.8, rOut - 0.8), y - 0.5, y + 0.5, COL.white, COL.white, COL.white);
      if (i === 0 || i === 2) {
        farB.addPolyPrism(makePoly(8, rCore + 4.2, rCore + 4.2), y - 0.7, y + 0.3, COL.white, COL.warmWhite, COL.timber);
      }
      const yBelow = i === 0 ? 1.5 : H * ringFracs[i - 1];
      const rBelow = i === 0 ? 22.0 : chordR(yBelow) + 6.5 - (i - 1) * 0.7;
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        farB.addTube(Math.cos(a) * rOut, y, -Math.sin(a) * rOut, Math.cos(a) * rBelow, yBelow, -Math.sin(a) * rBelow, 0.20, 0.20, 3, COL.metal);
      }
    }
    // Twin crane arms & kingpost stays
    farB.addCyl(0, yCrane - 2, 0, 8.0, 7.5, yCrane + 2.8, 8, COL.white, COL.warmWhite, COL.timber);
    for (const dir of [-1, 1]) {
      farB.addTube(0, yCrane + 2.5, 0, dir * armSpan, yCrane + 11.0, 0, 0.8, 0.35, 4, COL.white);
      farB.addTube(0, yCrane + 20.5, 0, dir * armSpan, yCrane + 11.0, 0, 0.16, 0.16, 3, COL.metal);
    }
    farB.addCyl(0, yCrane + 2, 0, 0.9, 0.2, yCrane + 22, 4, COL.white, COL.white, COL.white);
    addMeshFromBucket(farGroup, farB, matFar);
    addMeshFromBucket(farGroup, farG, matGlass);

    return finalizeBuilding(
      group, farGroup,
      `Slender ${H} m triangulated lattice mast with visible vertical rack-and-pinion rails, 6 climbing glass-and-frame pods & dome-repair cranes.`,
      2000
    );
  }

  // ============================================================================
  // 6. CROWN TOWERS — 3 Distinct Seeded Variants (a, b, c), height 150–450 m
  // ============================================================================
  function tower(variant = 'a', h = 260, tSeed = 1) {
    const vKey = typeof variant === 'number' ? ['a', 'b', 'c'][variant % 3] : String(variant).toLowerCase();
    const rng = mulberry32(mixSeed(seed, mixSeed(tSeed * 37 + 13, vKey.charCodeAt(0) * 97)));
    const H = Math.min(460, Math.max(150, h));
    const uSeed = Math.floor(rng() * 190);

    const group = new THREE.Group();
    group.name = `CrownTower_${vKey.toUpperCase()}_${tSeed}`;

    const arch = new GeoBucket();
    const metal = new GeoBucket();
    const glass = new GeoBucket(false);
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const fins = new InstCollector();

    const farGroup = new THREE.Group();
    const farBody = new GeoBucket();
    const farGlass = new GeoBucket(false);

    let note = '';

    // --------------------------------------------------------------------------
    // VARIANT A: Cable-Stayed Glass Needle (all cables & spreaders strictly OUTSIDE glass & roof!)
    // --------------------------------------------------------------------------
    if (vKey === 'a') {
      const baseW = 22.5 + rng() * 5.5;
      const baseD = 20.5 + rng() * 4.5;
      const chamfer = 3.2 + rng() * 2.8;
      const rotY = (rng() - 0.5) * 0.45;
      const spireH = 28 + rng() * 20;

      const plinthPts = makeChamferRect(baseW + 8.5, baseD + 8.5, chamfer + 2.0, 0, 0, rotY);
      addPlinth(arch, plinthPts, 0.5);

      const lobbyH = 7.2;
      const basePts = makeChamferRect(baseW, baseD, chamfer, 0, 0, rotY);
      addActiveGroundFloor(arch, glass, fins, green, basePts, 0.5, lobbyH, rng, uSeed);

      const usableH = H - lobbyH - 0.5;
      const totalFloors = Math.floor(usableH / FLOOR_H);
      const tierCount = 3;
      const floorsPerTier = Math.floor(totalFloors / tierCount);
      let yCur = 0.5 + lobbyH;

      const tierRects = [];
      for (let ti = 0; ti < tierCount; ti++) {
        const fCount = ti === tierCount - 1 ? totalFloors - floorsPerTier * (tierCount - 1) : floorsPerTier;
        const shrink = ti * 1.1;
        const tw = Math.max(20.4, baseW - shrink * 1.2);
        const td = Math.max(20.0, baseD - shrink * 0.9);
        const pts = makeChamferRect(tw, td, chamfer, 0, 0, rotY);
        const yNext = yCur + fCount * FLOOR_H;
        tierRects.push({ pts, tw, td, y0: yCur, y1: yNext });

        addGlassBand(glass, pts, yCur, yNext, 4.2, uSeed + ti * 19);
        for (let f = 0; f <= fCount; f += 2) {
          const ySlab = yCur + f * FLOOR_H;
          arch.addPolyPrism(insetPoly(pts, -0.72), ySlab - 0.42, ySlab, COL.white, COL.warmWhite, COL.timber);
        }
        const finSpace = 2.0 + rng() * 0.8;
        const heroA = ti % 2 === 0 ? 0 : 2;
        const heroB = (heroA + 4) % pts.length;
        addFinArray(fins, pts, yCur, yNext, finSpace, 0.88, 0.14, COL.fin, (edgeIdx) => edgeIdx === heroA || edgeIdx === heroB);

        if (ti > 0) {
          addPlanterStrip(fins, green, insetPoly(pts, -0.5), yCur, 1.0, 0.7, rng);
        }
        yCur = yNext;
      }

      // Clean exterior outriggers & stay cables: mount STRICTLY on exterior slab collars, NEVER piercing glass or roof!
      const topY = yCur;
      const cr = Math.cos(rotY), sr = Math.sin(rotY);
      // 4 cardinal axes matching the rotated rectangle's exact half-widths (tw/2 along local X, td/2 along local Z)
      const axes = [
        { dx:  cr, dz:  sr, half: (t) => t.tw * 0.5 },
        { dx: -cr, dz: -sr, half: (t) => t.tw * 0.5 },
        { dx: -sr, dz:  cr, half: (t) => t.td * 0.5 },
        { dx:  sr, dz: -cr, half: (t) => t.td * 0.5 },
      ];

      // Build clean exterior cable profile nodes from plinth piers -> tier-1 joint -> tier-2 joint -> roof crown collar -> spire tip
      const baseTier = tierRects[0];
      const topTier = tierRects[tierRects.length - 1];
      const levels = [
        { y: 2.2,                 reachOff: 6.2, tier: baseTier, isPier: true },
        { y: tierRects[0].y1,     reachOff: 4.8, tier: tierRects[0] },
        { y: tierRects[1].y1,     reachOff: 4.2, tier: tierRects[1] },
        { y: topY + 0.6,          reachOff: 3.8, tier: topTier, isCrown: true },
      ];

      for (const ax of axes) {
        const pierR = ax.half(baseTier) + levels[0].reachOff;
        arch.addBox(ax.dx * pierR, 1.3, ax.dz * pierR, 2.8, 2.4, 2.8, COL.plinth, COL.white, COL.plinth);

        for (let li = 1; li < levels.length; li++) {
          const lv = levels[li];
          const prev = levels[li - 1];
          const wallR = ax.half(lv.tier) + 0.55; // mounts cleanly on the exterior slab edge collar
          const tipR  = ax.half(lv.tier) + lv.reachOff;
          const prevTipR = ax.half(prev.tier) + prev.reachOff;

          const rx = ax.dx * wallR, rz = ax.dz * wallR;
          const tx = ax.dx * tipR,  tz = ax.dz * tipR;
          // Sleek horizontal/tapered spreader bracket anchored onto the exterior slab band (never enters glass!)
          metal.addTube(rx, lv.y - 0.35, rz, tx, lv.y, tz, 0.34, 0.18, 5, COL.white);
          metal.addTube(rx, lv.y + 0.35, rz, tx, lv.y, tz, 0.24, 0.16, 5, COL.metal);
          // Exterior tension cable descending purely outside the building envelope
          addCable(metal, fins,
            { x: tx, y: lv.y, z: tz },
            { x: ax.dx * prevTipR, y: prev.y, z: ax.dz * prevTipR },
            0.14, 0.52
          );
          // Crown stay from spire tip cleanly down to the roof-edge crown spreader (stays 100% above roof!)
          if (lv.isCrown) {
            addCable(metal, fins,
              { x: 0, y: topY + spireH - 1.5, z: 0 },
              { x: tx, y: lv.y, z: tz },
              0.12, 0.44
            );
          }
        }
      }

      // Twin-blade crown spire + working roof garden
      addWorkingRoof(arch, fins, green, topTier.pts, topY, rng, { trees: 3, solar: true, scrubbers: true });
      for (const s of [-1, 1]) {
        const sx = cr * s * 2.8, sz = sr * s * 2.8;
        metal.addTube(sx, topY, sz, sx * 0.25, topY + spireH, sz * 0.25, 0.72, 0.16, 6, COL.white);
      }

      // Faithful Far LOD (2 meshes: exact 3-tier silhouette + exterior spreaders/cables + spires + multi-floor glass)
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      for (let ti = 0; ti < tierRects.length; ti++) {
        const tr = tierRects[ti];
        addGlassBand(farGlass, tr.pts, tr.y0, tr.y1, 4.2, uSeed + ti * 19);
        // Subtle floor-edge stone accents every ~6 floors + tier cap
        for (let y = tr.y0; y <= tr.y1; y += FLOOR_H * 6) {
          farBody.addPolyPrism(insetPoly(tr.pts, -0.55), y - 0.5, y, COL.white, COL.warmWhite, COL.timber);
        }
        farBody.addPolyPrism(insetPoly(tr.pts, -0.65), tr.y1 - 0.7, tr.y1 + 0.25, COL.white, COL.green2, COL.timber);
      }
      for (const s of [-1, 1]) {
        farBody.addTube(cr * s * 2.4, topY, sr * s * 2.4, cr * s * 0.5, topY + spireH, sr * s * 0.5, 0.75, 0.18, 4, COL.white);
      }
      for (const ax of axes) {
        for (let li = 1; li < levels.length; li++) {
          const lv = levels[li], prev = levels[li - 1];
          const tipR = ax.half(lv.tier) + lv.reachOff;
          const prevTipR = ax.half(prev.tier) + prev.reachOff;
          farBody.addTube(ax.dx * tipR, lv.y, ax.dz * tipR, ax.dx * prevTipR, prev.y, ax.dz * prevTipR, 0.22, 0.22, 3, COL.metal);
          if (lv.isCrown) {
            farBody.addTube(0, topY + spireH - 1.5, 0, ax.dx * tipR, lv.y, ax.dz * tipR, 0.18, 0.18, 3, COL.metal);
          }
        }
      }
      note = `Cable-stayed glass needle (${Math.round(H)} m): slender chamfered shaft with exterior slab-mounted tension outriggers and twin crown spires.`;
    }

    // --------------------------------------------------------------------------
    // VARIANT B: Exterior Lattice Frame + Unobstructed 3-Floor (10.8 m) Sky Gardens
    // --------------------------------------------------------------------------
    else if (vKey === 'b') {
      const W = 24 + rng() * 6.5;
      const D = 21 + rng() * 5.5;
      const chamfer = 1.6 + rng() * 2.2;
      const rotY = (rng() - 0.5) * 0.4;
      const gardenEvery = 8 + Math.floor(rng() * 3); // enclosed segment = 8–10 floors; sky garden = 3 floors (total height unchanged!)

      const plinthPts = makeChamferRect(W + 6, D + 6, chamfer + 1.5, 0, 0, rotY);
      addPlinth(arch, plinthPts, 0.5);

      const lobbyH = 7.2;
      const outerPts = makeChamferRect(W, D, chamfer, 0, 0, rotY);
      const glassPts = insetPoly(outerPts, 1.25);
      addActiveGroundFloor(arch, glass, fins, green, outerPts, 0.5, lobbyH, rng, uSeed);

      // Total floor count strictly locked to H so 3-floor sky gardens never make the tower taller!
      const usableH = H - lobbyH - 0.5;
      const totalFloors = Math.floor(usableH / FLOOR_H);
      let fCur = 0;
      let yCur = 0.5 + lobbyH;

      const enclosedSegs = [];
      const gardenBands = [];
      while (fCur < totalFloors) {
        const segFloors = Math.min(gardenEvery, totalFloors - fCur);
        const yNext = yCur + segFloors * FLOOR_H;
        enclosedSegs.push({ y0: yCur, y1: yNext });

        addGlassBand(glass, glassPts, yCur, yNext, 4.2, uSeed + fCur * 5);
        for (let f = 0; f <= segFloors; f += 2) {
          const yS = yCur + f * FLOOR_H;
          arch.addPolyPrism(insetPoly(glassPts, -0.55), yS - 0.38, yS, COL.white, COL.warmWhite, COL.timber);
        }
        addFinArray(fins, glassPts, yCur, yNext, 2.2 + rng() * 0.6, 0.72, 0.13, COL.finWarm);

        fCur += segFloors;
        yCur = yNext;

        // Generous 3-FLOOR (10.8 m) OPEN SKY GARDEN — unobstructed view, slim glazed core, full-height trees in soil beds!
        if (fCur + 5 < totalFloors) {
          const sgFloors = 3;
          const sgH = FLOOR_H * sgFloors; // 10.8 m headroom!
          gardenBands.push({ y0: yCur, y1: yCur + sgH });

          // Floor deck & timber-soffited ceiling above sky garden
          arch.addPolyPrism(outerPts, yCur - 0.45, yCur + 0.16, COL.warmWhite, COL.plaza, COL.timberDark);
          arch.addPolyPrism(outerPts, yCur + sgH - 0.68, yCur + sgH - 0.30, COL.timber, COL.timber, COL.timberDark);
          arch.addPolyPrism(outerPts, yCur + sgH - 0.30, yCur + sgH, COL.white, COL.warmWhite, COL.timber);

          // Slim, elegant GLAZED LIFT CORE (no timber crate!) with slim corner mullions
          const corePts = makeChamferRect(W * 0.28, D * 0.28, 0.9, 0, 0, rotY);
          addGlassBand(glass, corePts, yCur + 0.16, yCur + sgH - 0.64, 3.4, uSeed + fCur * 11);
          arch.addPolyPrism(insetPoly(corePts, -0.25), yCur + 0.16, yCur + 0.42, COL.white, COL.warmWhite, COL.white);
          arch.addPolyPrism(insetPoly(corePts, -0.25), yCur + sgH - 0.88, yCur + sgH - 0.62, COL.white, COL.warmWhite, COL.timber);
          for (let ci = 0; ci < corePts.length; ci += 2) {
            const cp = corePts[ci];
            metal.addTube(cp.x, yCur + 0.16, cp.z, cp.x, yCur + sgH - 0.64, cp.z, 0.16, 0.16, 4, COL.white);
          }

          // Clear-glass perimeter balustrade so residents look out freely without visual clutter
          addGlassBalustrade(clear, fins, insetPoly(outerPts, 0.22), yCur + 0.16, 1.20);

          // Raised perimeter planter beds with dark soil & full-height 6.0–7.6 m trees with visible trunks!
          const bedOuter = insetPoly(outerPts, 1.3);
          const bedInner = insetPoly(outerPts, 5.4);
          const soilTop = yCur + 0.92;
          arch.addPolyRing(bedOuter, bedInner, yCur + 0.16, soilTop, COL.planter, COL.soil, COL.planter);
          green.addPolyRing(insetPoly(bedOuter, 0.35), insetPoly(bedInner, -0.35), soilTop - 0.06, soilTop + 0.08, COL.soil, COL.green2, COL.soil);
          // Warm timber walkway ring around glazed core
          arch.addPolyRing(bedInner, insetPoly(corePts, -0.35), yCur + 0.16, yCur + 0.28, COL.timber, COL.timber, COL.timber);

          const treeRing = insetPoly(outerPts, 3.2);
          for (let ti = 0; ti < Math.min(6, treeRing.length); ti++) {
            const p = treeRing[ti];
            green.addTree(p.x, soilTop + 0.04, p.z, 6.2 + rng() * 1.5, 2.3 + rng() * 0.5, rng);
          }
          // Low grounded shrubs between trees inside the soil bed
          for (let ti = 0; ti < treeRing.length; ti++) {
            const a = treeRing[ti], b = treeRing[(ti + 1) % treeRing.length];
            green.addRoundLobe((a.x + b.x) * 0.5, soilTop + 0.48, (a.z + b.z) * 0.5, 1.15, 0.72, 1.15, ti % 2 === 0 ? COL.green1 : COL.green4);
          }

          fCur += sgFloors;
          yCur += sgH;
        }
      }

      // Exterior DIAGRID LATTICE strictly on ENCLOSED segments ONLY — ZERO diagonals across open sky gardens!
      const exoPts = makeChamferRect(W + 1.1, D + 1.1, 0, 0, 0, rotY);
      // 4 continuous slim vertical corner columns run the full tower height (including cleanly framing the open sky gardens)
      for (let e = 0; e < 4; e++) {
        const p = exoPts[e];
        metal.addTube(p.x, 0.5 + lobbyH, p.z, p.x, yCur, p.z, 0.46, 0.44, 6, COL.white);
      }
      // Diagonals & belt girders ONLY across enclosed floor segments
      for (const seg of enclosedSegs) {
        const segH = seg.y1 - seg.y0;
        const nSub = Math.max(1, Math.round(segH / (FLOOR_H * 4)));
        const subH = segH / nSub;
        for (let e = 0; e < 4; e++) {
          const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
          metal.addTube(p0.x, seg.y0, p0.z, p1.x, seg.y0, p1.z, 0.34, 0.34, 4, COL.white);
        }
        for (let b = 0; b < nSub; b++) {
          const y0 = seg.y0 + b * subH;
          const y1 = y0 + subH;
          for (let e = 0; e < 4; e++) {
            const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
            const mid = { x: (p0.x + p1.x) * 0.5, z: (p0.z + p1.z) * 0.5 };
            metal.addTube(p0.x, y1, p0.z, p1.x, y1, p1.z, 0.32, 0.32, 4, COL.white);
            if (b % 2 === 0) {
              metal.addTube(p0.x, y0, p0.z, mid.x, y1, mid.z, 0.30, 0.30, 4, COL.metal);
              metal.addTube(p1.x, y0, p1.z, mid.x, y1, mid.z, 0.30, 0.30, 4, COL.metal);
            } else {
              metal.addTube(mid.x, y0, mid.z, p0.x, y1, p0.z, 0.30, 0.30, 4, COL.metal);
              metal.addTube(mid.x, y0, mid.z, p1.x, y1, p1.z, 0.30, 0.30, 4, COL.metal);
            }
          }
        }
      }

      // Working roof garden & light crown pergola frame
      addWorkingRoof(arch, fins, green, outerPts, yCur, rng, { trees: 5, solar: true, scrubbers: true });
      for (let e = 0; e < 4; e++) {
        const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
        metal.addTube(p0.x, yCur, p0.z, p0.x, yCur + 7.5, p0.z, 0.42, 0.32, 5, COL.white);
        metal.addTube(p0.x, yCur + 7.5, p0.z, p1.x, yCur + 7.5, p1.z, 0.32, 0.32, 4, COL.white);
      }

      // Faithful Far LOD (2 meshes: enclosed glass segments + dark recessed sky gardens with green bottoms + corner frame!)
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      addGlassBand(farGlass, glassPts, 0.5, 0.5 + lobbyH, 4.2, uSeed);
      for (let si = 0; si < enclosedSegs.length; si++) {
        const seg = enclosedSegs[si];
        addGlassBand(farGlass, glassPts, seg.y0, seg.y1, 4.2, uSeed + si * 13);
        farBody.addPolyPrism(outerPts, seg.y0 - 0.5, seg.y0 + 0.15, COL.white, COL.warmWhite, COL.timber);
        farBody.addPolyPrism(outerPts, seg.y1 - 0.55, seg.y1 + 0.1, COL.white, COL.warmWhite, COL.timber);
      }
      // Open sky-garden bands read as DARK SHADED RECESSES with lush green foliage sitting on their bottom floor!
      for (const gb of gardenBands) {
        const corePts = makeChamferRect(W * 0.28, D * 0.28, 0.9, 0, 0, rotY);
        farBody.addPolyPrism(corePts, gb.y0, gb.y1, COL.recessDark, COL.recessDark, COL.recessDark, true, true);
        // Lush green planted mass filling lower ~38% of the recessed opening (leaving open shaded space above!)
        farBody.addPolyPrism(insetPoly(outerPts, 1.2), gb.y0 + 0.15, gb.y0 + (gb.y1 - gb.y0) * 0.40, COL.green1, COL.green2, COL.planter);
        farBody.addPolyPrism(outerPts, gb.y1 - 0.7, gb.y1, COL.timber, COL.white, COL.timberDark);
      }
      // 4 slim corner exoskeleton columns + crown pergola kept cleanly on far LOD
      for (let e = 0; e < 4; e++) {
        const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
        farBody.addTube(p0.x, 1.0, p0.z, p0.x, yCur + 7.5, p0.z, 0.52, 0.42, 4, COL.white);
        farBody.addTube(p0.x, yCur + 7.5, p0.z, p1.x, yCur + 7.5, p1.z, 0.35, 0.35, 3, COL.white);
      }
      farBody.addPolyPrism(outerPts, yCur, yCur + 1.4, COL.white, COL.green2, COL.white);
      note = `Exterior diagrid tower (${Math.round(H)} m): unobstructed 3-floor (10.8 m) open sky gardens with glazed core & full-height trees.`;
    }

    // --------------------------------------------------------------------------
    // VARIANT C: Stacked Offset Blocks Hung from a Central Core (zero piercing struts!)
    // --------------------------------------------------------------------------
    else {
      const rotY = (rng() - 0.5) * 0.5;
      const cr = Math.cos(rotY), sr = Math.sin(rotY);
      const coreSize = 11.4 + rng() * 1.8;
      const blockCount = 4 + Math.floor(rng() * 3); // 4–6 hung habitat blocks

      const plinthPts = makeChamferRect(34, 34, 4, 0, 0, rotY);
      addPlinth(arch, plinthPts, 0.5);

      const lobbyH = 7.2;
      const lobbyPts = makeChamferRect(26, 26, 3.0, 0, 0, rotY);
      addActiveGroundFloor(arch, glass, fins, green, lobbyPts, 0.5, lobbyH, rng, uSeed);

      // Visible central structural core rising to a crown cantilever suspension truss
      const corePts = makeChamferRect(coreSize, coreSize, 1.2, 0, 0, rotY);
      const coreTop = H + 9.0;
      arch.addPolyPrism(corePts, 0.5, coreTop, COL.warmWhite, COL.white, COL.white);
      for (let i = 0; i < 4; i++) {
        const p = corePts[i * 2];
        metal.addTube(p.x, 0.5, p.z, p.x, coreTop + 1.5, p.z, 0.55, 0.55, 5, COL.metal);
      }

      const usableH = H - lobbyH - 2.0;
      const gapH = FLOOR_H * 1.5; // 5.4 m airy gap so every block's underside haunch beams clear terraces cleanly
      const rawWeights = [];
      let wSum = 0;
      for (let i = 0; i < blockCount; i++) {
        const wt = 0.8 + rng() * 0.55;
        rawWeights.push(wt);
        wSum += wt;
      }

      let yCur = 0.5 + lobbyH + 1.4;
      const farBlocks = [];
      const baseAngle = rng() * Math.PI * 2;

      for (let bi = 0; bi < blockCount; bi++) {
        const bhRaw = ((usableH - gapH * (blockCount - 1)) * rawWeights[bi]) / wSum;
        const bFloors = Math.max(6, Math.round(bhRaw / FLOOR_H));
        const bH = bFloors * FLOOR_H;

        const bw = 22.0 + rng() * 6.5;
        const bd = 20.8 + rng() * 5.2;
        const dirA = baseAngle + bi * (Math.PI * 0.62 + rng() * 0.35);
        const offDist = 3.8 + rng() * 3.2;
        const ox = Math.cos(dirA) * offDist;
        const oz = -Math.sin(dirA) * offDist;
        const bPts = makeChamferRect(bw, bd, 2.0, ox, oz, rotY);
        const yTop = yCur + bH;
        farBlocks.push({ pts: bPts, y0: yCur, y1: yTop });

        const blockTone = bi % 2 === 0 ? COL.white : COL.sandStone;
        // Transfer deck with visible warm timber soffit
        arch.addPolyPrism(insetPoly(bPts, -0.45), yCur - 0.86, yCur - 0.28, COL.timber, COL.timber, COL.timberDark);
        arch.addPolyPrism(insetPoly(bPts, -0.45), yCur - 0.28, yCur + 0.08, blockTone, COL.warmWhite, COL.timber);
        addGlassBand(glass, bPts, yCur, yTop, 4.2, uSeed + bi * 23);
        for (let f = 2; f <= bFloors; f += 2) {
          const yS = yCur + f * FLOOR_H;
          arch.addPolyPrism(insetPoly(bPts, -0.58), yS - 0.38, yS, blockTone, COL.warmWhite, COL.timber);
        }
        addFinArray(fins, bPts, yCur, yTop, 2.1 + rng() * 0.7, 0.82, 0.14, bi % 2 === 0 ? COL.fin : COL.finWarm);

        // Clean structural UNDERSIDE HAUNCH BRACES tucked strictly between core & block soffit (never piercing glass or terrace below!)
        const cornerIdx = [0, 2, 4, 6];
        for (const ci of cornerIdx) {
          const cp = bPts[ci];
          const distFromCore = Math.hypot(cp.x, cp.z);
          if (distFromCore > coreSize * 0.76) {
            const coreX = (cp.x / distFromCore) * (coreSize * 0.50);
            const coreZ = (cp.z / distFromCore) * (coreSize * 0.50);
            const soffitX = coreX + (cp.x - coreX) * 0.78;
            const soffitZ = coreZ + (cp.z - coreZ) * 0.78;
            // Stays cleanly within yCur - 2.6 m -> yCur - 0.82 m (well above previous block roof!)
            metal.addTube(
              coreX, yCur - 2.6, coreZ,
              soffitX, yCur - 0.82, soffitZ,
              0.30, 0.22, 4, COL.metal
            );
          }
        }

        // Open-air planted terrace on every offset block roof (unobstructed!)
        addWorkingRoof(arch, fins, green, bPts, yTop, rng, {
          trees: 4,
          solar: bi === blockCount - 1,
          scrubbers: bi === blockCount - 1,
        });
        addPlanterStrip(fins, green, insetPoly(bPts, 0.7), yTop + 0.85, 1.35, 0.9, rng);
        addBalconyRail(fins, insetPoly(bPts, 0.25), yTop + 0.85, 0.95, 3.2);

        yCur = yTop + gapH;
      }

      // Crown cantilever truss capping the central core
      const crownPts = makeChamferRect(coreSize + 8.5, coreSize + 8.5, 2.0, 0, 0, rotY);
      arch.addPolyPrism(crownPts, coreTop - 2.2, coreTop, COL.white, COL.warmWhite, COL.timber);
      for (const s of [-1, 1]) {
        metal.addTube(cr * s * (coreSize * 0.5), coreTop, sr * s * (coreSize * 0.5),
          cr * s * (coreSize * 0.5 + 4.2), coreTop - 2.2, sr * s * (coreSize * 0.5 + 4.2), 0.35, 0.25, 4, COL.metal);
      }

      // Faithful Far LOD (2 meshes: central core + crown truss + every offset hung block with glass, timber soffit & green roof)
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      farBody.addPolyPrism(corePts, 1.0, coreTop, COL.warmWhite, COL.white, COL.white);
      farBody.addPolyPrism(crownPts, coreTop - 2.2, coreTop, COL.white, COL.warmWhite, COL.timber);
      for (let bi = 0; bi < farBlocks.length; bi++) {
        const fb = farBlocks[bi];
        addGlassBand(farGlass, fb.pts, fb.y0, fb.y1, 4.2, uSeed + bi * 23);
        farBody.addPolyPrism(insetPoly(fb.pts, -0.45), fb.y0 - 0.85, fb.y0 + 0.08, COL.timber, COL.white, COL.timberDark);
        farBody.addPolyPrism(insetPoly(fb.pts, -0.4), fb.y1 - 0.55, fb.y1 + 0.85, COL.white, COL.green2, COL.timber);
      }
      note = `Core-hung stacked blocks (${Math.round(H)} m): ${blockCount} cantilevered volumes on clean underside haunch beams with open planted terraces.`;
    }

    // 5–6 draw calls exact
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    addMeshFromBucket(farGroup, farBody, matFar);
    addMeshFromBucket(farGroup, farGlass, matGlass);

    return finalizeBuilding(group, farGroup, note, 1200);
  }

  // ============================================================================
  // 7. SKY BRIDGE (param between two tower points a, b)
  // ============================================================================
  function skyBridge(a = { x: -28, y: 26, z: 0 }, b = { x: 28, y: 26, z: 0 }) {
    const rng = mulberry32(mixSeed(seed, 707));
    const group = new THREE.Group();
    group.name = 'SkyBridge';

    const ax = a.x, ay = a.y, az = a.z;
    const bx = b.x, by = b.y, bz = b.z;
    const midX = (ax + bx) * 0.5, midY = (ay + by) * 0.5, midZ = (az + bz) * 0.5;
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const span = Math.max(12, Math.hypot(dx, dy, dz));
    const horiz = Math.hypot(dx, dz);
    const yaw = Math.atan2(-dz, dx);
    const slope = Math.atan2(dy, Math.max(0.001, horiz));

    group.position.set(midX, midY, midZ);
    group.rotation.set(0, yaw, slope, 'YXZ');

    const arch = new GeoBucket();
    const metal = new GeoBucket();
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const fins = new InstCollector();

    const W = 6.4;
    const H = 4.6;
    const halfSpan = span * 0.5;
    const segs = Math.max(8, Math.round(span / 4.2));
    const segLen = span / segs;

    const camber = (u) => Math.sin(u * Math.PI) * Math.min(2.4, span * 0.032);
    const cableDip = (u) => -Math.sin(u * Math.PI) * Math.min(4.8, span * 0.085);

    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs;
      const x0 = -halfSpan + u0 * span, x1 = -halfSpan + u1 * span;
      const y0 = camber(u0), y1 = camber(u1);
      const xm = (x0 + x1) * 0.5, ym = (y0 + y1) * 0.5;

      arch.addBox(xm, ym - 0.22, 0, segLen + 0.05, 0.44, W, COL.white, COL.timber, COL.white);

      // Continuous planted strips with soil bed & grounded rounded foliage
      for (const s of [-1, 1]) {
        const pz = s * (W * 0.34);
        arch.addBox(xm, ym + 0.22, pz, segLen + 0.02, 0.44, 1.08, COL.planter, COL.soil, COL.planter);
        green.addRoundLobe(xm, ym + 0.62, pz, segLen * 0.38, 0.48 + rng() * 0.16, 0.54, i % 2 === 0 ? COL.green2 : COL.green4);
      }

      for (const s of [-1, 1]) {
        const gz = s * (W * 0.5);
        clear.addQuad(x0, ym, gz, x1, y1, gz, x1, y1 + 1.35, gz, x0, y0 + 1.35, gz, COL.white);
      }

      for (const s of [-1, 1]) {
        const tz = s * (W * 0.5 + 0.12);
        metal.addTube(x0, y0, tz, x1, y1, tz, 0.18, 0.18, 4, COL.white);
        metal.addTube(x0, y0 + H, tz, x1, y1 + H, tz, 0.16, 0.16, 4, COL.white);
        metal.addTube(x0, y0, tz, x0, y0 + H, tz, 0.13, 0.13, 4, COL.metal);
        metal.addTube(x0, y0, tz, x1, y1 + H, tz, 0.10, 0.10, 4, COL.metalMid);
        const c0 = cableDip(u0), c1 = cableDip(u1);
        metal.addTube(x0, y0 + c0, tz * 0.85, x1, y1 + c1, tz * 0.85, 0.11, 0.11, 4, COL.metal);
        if (i > 0) {
          metal.addTube(x0, y0 - 0.3, tz * 0.85, x0, y0 + c0, tz * 0.85, 0.08, 0.08, 4, COL.metalMid);
        }
      }

      metal.addTube(x0, y0 + H, -W * 0.52, x0, y0 + H, W * 0.52, 0.13, 0.13, 4, COL.white);
      fins.add(xm, ym + H + 0.06, 0, 0.18, 0.24, W + 0.6, 0, COL.fin);
      fins.add(xm - segLen * 0.33, ym + H + 0.06, 0, 0.14, 0.20, W + 0.4, 0, COL.finWarm);
      fins.add(xm + segLen * 0.33, ym + H + 0.06, 0, 0.14, 0.20, W + 0.4, 0, COL.finWarm);

      clear.addQuad(x0, y0 + H + 0.12, -W * 0.32, x1, y1 + H + 0.12, -W * 0.32, x1, y1 + H + 0.12, W * 0.32, x0, y0 + H + 0.12, W * 0.32, COL.white);
    }

    for (const end of [-1, 1]) {
      const ex = end * halfSpan;
      arch.addBox(ex, H * 0.5, 0, 1.4, H + 1.0, W + 1.2, COL.white, COL.warmWhite, COL.timber);
    }

    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // Faithful Far LOD (1 mesh preserving arched deck, green walk, upper canopy, bowstring cables & end collars)
    const farGroup = new THREE.Group();
    farGroup.position.copy(group.position);
    farGroup.rotation.copy(group.rotation);
    const farB = new GeoBucket();
    const fSegs = 6;
    for (let i = 0; i < fSegs; i++) {
      const u0 = i / fSegs, u1 = (i + 1) / fSegs;
      const x0 = -halfSpan + u0 * span, x1 = -halfSpan + u1 * span;
      const y0 = camber(u0), y1 = camber(u1);
      const xm = (x0 + x1) * 0.5, ym = (y0 + y1) * 0.5;
      const sl = span / fSegs;
      farB.addBox(xm, ym, 0, sl + 0.05, 0.65, W, COL.white, COL.timber, COL.white);
      farB.addBox(xm, ym + 0.65,  W * 0.34, sl, 0.72, 1.1, COL.green1, COL.green2, COL.planter);
      farB.addBox(xm, ym + 0.65, -W * 0.34, sl, 0.72, 1.1, COL.green1, COL.green2, COL.planter);
      farB.addBox(xm, ym + H + 0.1, 0, sl + 0.05, 0.32, W + 0.4, COL.fin, COL.white, COL.fin);
      const c0 = cableDip(u0), c1 = cableDip(u1);
      for (const s of [-1, 1]) {
        const tz = s * (W * 0.48);
        farB.addTube(x0, y0 + c0, tz, x1, y1 + c1, tz, 0.16, 0.16, 3, COL.metal);
        farB.addTube(x0, y0, tz, x0, y0 + H, tz, 0.16, 0.16, 3, COL.white);
      }
    }
    for (const end of [-1, 1]) {
      farB.addBox(end * halfSpan, H * 0.5, 0, 1.4, H + 1.0, W + 1.2, COL.white, COL.warmWhite, COL.timber);
    }
    addMeshFromBucket(farGroup, farB, matFar);

    return finalizeBuilding(
      group, farGroup,
      `Feather-light ${Math.round(span)} m bowstring truss sky bridge with a continuous planted aerial walk and overhead sun louvres.`,
      500
    );
  }

  // ============================================================================
  // 8. CROWN MID-RISE (8–14 floors, seeded street fabric)
  // ============================================================================
  function midRise(mSeed = 1) {
    const rng = mulberry32(mixSeed(seed, mSeed * 67 + 808));
    const group = new THREE.Group();
    group.name = `CrownMidRise_${mSeed}`;

    const arch = new GeoBucket();
    const glass = new GeoBucket(false);
    const green = new GeoBucket();
    const fins = new InstCollector();

    const floors = 8 + Math.floor(rng() * 7);
    const W = 34 + rng() * 12;
    const D = 22 + rng() * 6;
    const chamfer = 2.0 + rng() * 2.5;
    const uSeed = Math.floor(rng() * 180);

    const plinthPts = makeChamferRect(W + 3.0, D + 3.0, chamfer + 0.8);
    addPlinth(arch, plinthPts, 0.4);

    const lobbyH = 5.4;
    const basePts = makeChamferRect(W, D, chamfer);
    addActiveGroundFloor(arch, glass, fins, green, basePts, 0.4, lobbyH, rng, uSeed);

    const lowerFloors = Math.floor((floors - 1) * 0.62);
    const upperFloors = (floors - 1) - lowerFloors;
    const yLower0 = 0.4 + lobbyH;
    const yLower1 = yLower0 + lowerFloors * FLOOR_H;

    const lowerPts = makeChamferRect(W, D, chamfer);
    addGlassBand(glass, lowerPts, yLower0, yLower1, 4.0, uSeed + 13);
    addFloorSlabStack(arch, lowerPts, yLower0, lowerFloors, FLOOR_H, 0.40, 0.85);
    const finSpace = 1.9 + rng() * 0.7;
    addFinArray(fins, lowerPts, yLower0, yLower1, finSpace, 0.78, 0.13, COL.fin);

    const shiftSide = rng() > 0.5 ? 1 : -1;
    const upW = W - 6.0;
    const upD = D - 3.6;
    const upOx = shiftSide * 2.4;
    const upOz = -1.4;
    const upperPts = makeChamferRect(upW, upD, chamfer * 0.8, upOx, upOz);
    const yUpper1 = yLower1 + upperFloors * FLOOR_H;

    addGlassBand(glass, upperPts, yLower1, yUpper1, 4.0, uSeed + 37);
    addFloorSlabStack(arch, upperPts, yLower1, upperFloors, FLOOR_H, 0.40, 0.80);
    addFinArray(fins, upperPts, yLower1, yUpper1, finSpace, 0.78, 0.13, COL.finWarm);

    // Open-air planted terrace on step-back shelf: raised stone soil bed + grounded rounded trees
    const shelfX = -shiftSide * (W * 0.5 - 3.2);
    arch.addBox(shelfX, yLower1 + 0.30, 1.2, 5.8, 0.60, D * 0.80, COL.planter, COL.soil, COL.planter);
    green.addBox(shelfX, yLower1 + 0.56, 1.2, 5.2, 0.18, D * 0.74, COL.soil, COL.green2, COL.soil);
    green.addTree(shelfX, yLower1 + 0.62, -4.5, 4.2, 1.9, rng);
    green.addTree(shelfX, yLower1 + 0.62,  0.8, 3.8, 1.75, rng);
    green.addTree(shelfX, yLower1 + 0.62,  5.6, 4.0, 1.85, rng);
    addBalconyRail(fins, insetPoly(lowerPts, -0.5), yLower1, 1.05, 3.0);

    addWorkingRoof(arch, fins, green, upperPts, yUpper1, rng, { trees: 4, solar: true, scrubbers: true });
    for (let i = -3; i <= 3; i++) {
      fins.add(upOx + i * 2.2, yUpper1 + 3.0, upOz + 2.2, 0.18, 0.24, 5.2, 0, COL.timber);
    }
    fins.add(upOx - 6.6, yUpper1 + 1.5, upOz + 4.4, 0.22, 3.0, 0.22, 0, COL.white);
    fins.add(upOx + 6.6, yUpper1 + 1.5, upOz + 4.4, 0.22, 3.0, 0.22, 0, COL.white);
    fins.add(upOx - 6.6, yUpper1 + 1.5, upOz, 0.22, 3.0, 0.22, 0, COL.white);
    fins.add(upOx + 6.6, yUpper1 + 1.5, upOz, 0.22, 3.0, 0.22, 0, COL.white);

    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // Faithful Far LOD (2 meshes: plinth + slab bands + green terrace/roof + real multi-floor glass)
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farG = new GeoBucket(false);
    farB.addPolyPrism(plinthPts, -PLINTH_D, 0.4, COL.plinth, COL.plaza, COL.plinth);
    addGlassBand(farG, insetPoly(basePts, 1.6), 0.4, yLower0, 4.0, uSeed);
    farB.addPolyPrism(insetPoly(basePts, -0.9), yLower0 - 0.55, yLower0 + 0.1, COL.timber, COL.warmWhite, COL.timberDark);
    addGlassBand(farG, lowerPts, yLower0, yLower1, 4.0, uSeed + 13);
    farB.addPolyPrism(insetPoly(lowerPts, -0.8), yLower1 - 0.5, yLower1 + 0.2, COL.white, COL.warmWhite, COL.timber);
    farB.addBox(shelfX, yLower1 + 1.4, 1.2, 5.4, 2.4, D * 0.74, COL.green1, COL.green2, COL.planter);
    addGlassBand(farG, upperPts, yLower1, yUpper1, 4.0, uSeed + 37);
    farB.addPolyPrism(insetPoly(upperPts, -0.75), yUpper1 - 0.5, yUpper1 + 1.0, COL.white, COL.green2, COL.timber);
    addMeshFromBucket(farGroup, farB, matFar);
    addMeshFromBucket(farGroup, farG, matGlass);

    return finalizeBuilding(
      group, farGroup,
      `Seeded ${floors}-floor street mid-rise (${Math.round(yUpper1)} m): open glazed cafe ground floor, deep timber soffits, stepped terrace & roof garden.`,
      550
    );
  }

  // ============================================================================
  // UPDATE LOOP (zero per-frame allocations)
  // ============================================================================
  function smoothStationWave(phase) {
    const s = Math.sin(phase);
    const s3 = s * s * s;
    return 0.5 + 0.5 * (0.65 * s + 0.35 * s3);
  }

  function update(t, nightK = 0) {
    const nk = Math.max(0, Math.min(1, nightK));
    sharedUniforms.uNightK.value = nk;
    // Control Centre cool-white bridge stays the ONLY cool light
    matCoolLight.emissiveIntensity = 0.45 + 1.25 * nk;
    // Hospital beacons & warm interior cabin lights brighten smoothly at night
    matWarmGlow.emissiveIntensity = 0.20 + 1.15 * nk;
    matCarCabin.emissiveIntensity = 0.42 + 1.10 * nk;

    // Animate Lift Hub framed glass cars + twin vertical hoist cables up to each shaft machine head
    for (let li = 0; li < animatedLifts.length; li++) {
      const entry = animatedLifts[li];
      const carIm = entry.carMesh;
      const cabIm = entry.cableMesh;
      const cars = entry.cars;
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i];
        const k = smoothStationWave(t * c.speed + c.phase);
        const y = c.minY + (c.maxY - c.minY) * k;

        _dummy.position.set(c.x, y, c.z);
        _dummy.rotation.set(0, c.rotY, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        carIm.setMatrixAt(i, _dummy.matrix);

        // Twin hoist cables stretch cleanly from car hoist crosshead up to shaft machine head
        const botY = y + 1.85;
        const len = Math.max(0.2, c.machineY - botY);
        const midY = (c.machineY + botY) * 0.5;
        for (let h = 0; h < 2; h++) {
          const off = h === 0 ? -0.95 : 0.95;
          _dummy.position.set(c.x + c.ca * off, midY, c.z + c.sa * off);
          _dummy.rotation.set(0, c.rotY, 0);
          _dummy.scale.set(0.08, len, 0.08);
          _dummy.updateMatrix();
          cabIm.setMatrixAt(i * 2 + h, _dummy.matrix);
        }
      }
      carIm.instanceMatrix.needsUpdate = true;
      cabIm.instanceMatrix.needsUpdate = true;
    }

    // Animate Spine rack-and-pinion climbing pods flush along the 3 vertical face rails (no cable)
    for (let pi = 0; pi < animatedPods.length; pi++) {
      const entry = animatedPods[pi];
      const im = entry.mesh;
      const pods = entry.pods;
      const railR = entry.railR;
      for (let i = 0; i < pods.length; i++) {
        const p = pods[i];
        const k = 0.5 + 0.5 * Math.sin(t * p.speed + p.phase);
        const y = p.minY + (p.maxY - p.minY) * k;
        const r = railR(y) + 1.55;
        _dummy.position.set(Math.cos(p.angle) * r, y, -Math.sin(p.angle) * r);
        _dummy.rotation.set(0, p.angle, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }

  return {
    controlCentre,
    councilHall,
    liftHub,
    hospital,
    spine,
    tower,
    skyBridge,
    midRise,
    update,
    materials: {
      matArch, matMetal, matGreen, matFinInst, matCarCabin,
      matGlass, matClearGlass, matCoolLight, matWarmGlow, matFar,
    },
  };
}
```

FILE: crown-lab/index.html
<<<<<<< SEARCH
  <title>Sky City v2 — Round 36: Crown Building Kit Lab</title>
=======
  <title>Sky City v2 — Round 38: Crown Building Kit Lab</title>
>>>>>>> REPLACE

<<<<<<< SEARCH
    <div id="title-panel" class="panel">
      <h1>Sky City v2 — Crown Building Kit (Round 36)</h1>
      <p>Light, glass, air &amp; living green &middot; Scale props beside every building: 1.8 m person &amp; 2.5 m narrow electric car</p>
      <div id="controls">
        <button id="btn-night">Night Mode</button>
        <button id="btn-far">Far Versions (LOD)</button>
        <button id="btn-spread">Spread 3× Seeded Towers</button>
        <button id="btn-labels" class="active">Labels</button>
        <button id="btn-sky">Sky View</button>
        <button id="btn-eye">Street Eye (1.7 m)</button>
        <button id="btn-cutaway">Lift Cutaway (-80 m)</button>
      </div>
    </div>
=======
    <div id="title-panel" class="panel">
      <h1>Sky City v2 — Crown Building Kit (Round 38)</h1>
      <p>Warm light stone, mid blue-grey glass &amp; living green &middot; Scale props beside every building: 1.8 m person &amp; 2.5 m narrow electric car</p>
      <div id="controls">
        <button id="btn-night">Night Mode</button>
        <button id="btn-far">Far Versions (LOD)</button>
        <button id="btn-sbs">Near | Far Side by Side</button>
        <button id="btn-spread">Spread 3× Seeded Towers</button>
        <button id="btn-labels" class="active">Labels</button>
        <button id="btn-sky">Sky View</button>
        <button id="btn-eye">Street Eye (1.7 m)</button>
        <button id="btn-cutaway">Lift Cutaway (-80 m)</button>
      </div>
    </div>
>>>>>>> REPLACE

<<<<<<< SEARCH
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    document.body.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const daySky = new THREE.Color(0xcadbe9);
    const nightSky = new THREE.Color(0x0b1220);
    scene.background = daySky.clone();
    scene.fog = new THREE.Fog(daySky.clone(), 950, 3400);

    // One shared PMREM RoomEnvironment for crisp opaque tower glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.68;
=======
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.00;
    document.body.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const daySky = new THREE.Color(0xd2e2f0);
    const nightSky = new THREE.Color(0x0b1220);
    scene.background = daySky.clone();
    scene.fog = new THREE.Fog(daySky.clone(), 950, 3400);

    // One shared PMREM RoomEnvironment for crisp opaque tower glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.78;
>>>>>>> REPLACE

<<<<<<< SEARCH
    // ---------- Sun + Sky Light ONLY (constant light count; intensities fade smoothly) ----------
    const hemiLight = new THREE.HemisphereLight(0xdcebfa, 0x7b786f, 0.62);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1da, 1.65);
    sunLight.position.set(420, 460, 310);
=======
    // ---------- Sun + Sky Light ONLY (constant light count; intensities fade smoothly) ----------
    const hemiLight = new THREE.HemisphereLight(0xe4f0fc, 0x848178, 0.74);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff3de, 1.85);
    sunLight.position.set(420, 460, 310);
>>>>>>> REPLACE

<<<<<<< SEARCH
      ctx.fillStyle = '#9b968d';
=======
      ctx.fillStyle = '#a8a39a';
>>>>>>> REPLACE

<<<<<<< SEARCH
    function selectEntry(entry, doFly = true) {
      activeEntry = entry;
      cardName.textContent = entry.label;
      cardNote.textContent = entry.note;
      const s = entry.stats;
      cardStat.innerHTML =
        `Near: <strong>${s.tris.toLocaleString()}</strong> tris &middot; <strong>${s.drawCalls}</strong> DCs<br/>` +
        `Far: <strong>${s.farTris.toLocaleString()}</strong> tris &middot; <strong>${s.farDrawCalls}</strong> DCs`;
      for (const b of focusBtnsEl.querySelectorAll('button')) {
        b.classList.toggle('active', b.dataset.id === entry.id);
      }
      if (doFly) flyTo(entry.camPos, entry.camTarget);
    }
=======
    function selectEntry(entry, doFly = true) {
      activeEntry = entry;
      cardName.textContent = entry.label;
      cardNote.textContent = entry.note;
      const s = entry.stats;
      cardStat.innerHTML =
        `Near: <strong>${s.tris.toLocaleString()}</strong> tris &middot; <strong>${s.drawCalls}</strong> DCs<br/>` +
        `Far: <strong>${s.farTris.toLocaleString()}</strong> tris &middot; <strong>${s.farDrawCalls}</strong> DCs`;
      for (const b of focusBtnsEl.querySelectorAll('button')) {
        b.classList.toggle('active', b.dataset.id === entry.id);
      }
      if (doFly) {
        if (showSideBySide) {
          // 3/4 side comparison framing BOTH the near building (z=0) and its far LOD (z=-130)
          const d = entry.camPos.z * 0.92;
          flyTo(
            new THREE.Vector3(entry.x + d * 0.95, entry.camPos.y * 0.88, -65 + d * 0.55),
            new THREE.Vector3(entry.x, entry.camTarget.y, -65)
          );
        } else {
          flyTo(entry.camPos, entry.camTarget);
        }
      }
    }
>>>>>>> REPLACE

<<<<<<< SEARCH
    // Show sum of the 10 displayed kit items
    function updateKitSum() {
      let t = 0, d = 0;
      for (const e of entries) {
        t += showFar ? e.stats.farTris : e.stats.tris;
        d += showFar ? e.stats.farDrawCalls : e.stats.drawCalls;
      }
      document.getElementById('stat-kit').textContent = `${t.toLocaleString()} tris / ${d} DCs`;
    }

    // ---------- Toggles & Camera Buttons ----------
    let nightTarget = 0;
    let nightCurrent = 0;
    let showFar = false;
    let showSpread = false;
    let showLabels = true;

    const btnNight = document.getElementById('btn-night');
    const btnFar = document.getElementById('btn-far');
    const btnSpread = document.getElementById('btn-spread');
    const btnLabels = document.getElementById('btn-labels');

    btnNight.addEventListener('click', () => {
      nightTarget = nightTarget > 0.5 ? 0 : 1;
      btnNight.classList.toggle('active', nightTarget > 0.5);
      document.body.classList.toggle('night', nightTarget > 0.5);
    });

    function syncVisibility() {
      nearRoot.visible = !showFar;
      farRoot.visible = showFar;
      spreadNear.visible = showSpread && !showFar;
      spreadFar.visible = showSpread && showFar;
      updateKitSum();
    }

    btnFar.addEventListener('click', () => {
      showFar = !showFar;
      btnFar.classList.toggle('active', showFar);
      syncVisibility();
    });

    btnSpread.addEventListener('click', () => {
      showSpread = !showSpread;
      btnSpread.classList.toggle('active', showSpread);
      syncVisibility();
      if (showSpread) {
        flyTo(new THREE.Vector3(282, 240, 290), new THREE.Vector3(282, 115, -85));
      }
    });
=======
    // Show sum of the 10 displayed kit items
    function updateKitSum() {
      let t = 0, d = 0;
      for (const e of entries) {
        if (showSideBySide) {
          t += e.stats.tris + e.stats.farTris;
          d += e.stats.drawCalls + e.stats.farDrawCalls;
        } else {
          t += showFar ? e.stats.farTris : e.stats.tris;
          d += showFar ? e.stats.farDrawCalls : e.stats.drawCalls;
        }
      }
      document.getElementById('stat-kit').textContent = `${t.toLocaleString()} tris / ${d} DCs`;
    }

    // ---------- Toggles & Camera Buttons ----------
    let nightTarget = 0;
    let nightCurrent = 0;
    let showFar = false;
    let showSideBySide = false;
    let showSpread = false;
    let showLabels = true;

    const btnNight = document.getElementById('btn-night');
    const btnFar = document.getElementById('btn-far');
    const btnSbs = document.getElementById('btn-sbs');
    const btnSpread = document.getElementById('btn-spread');
    const btnLabels = document.getElementById('btn-labels');

    btnNight.addEventListener('click', () => {
      nightTarget = nightTarget > 0.5 ? 0 : 1;
      btnNight.classList.toggle('active', nightTarget > 0.5);
      document.body.classList.toggle('night', nightTarget > 0.5);
    });

    function syncVisibility() {
      if (showSideBySide) {
        nearRoot.visible = true;
        farRoot.visible = true;
        farRoot.position.z = -130;
        spreadNear.visible = false;
        spreadFar.visible = false;
      } else {
        farRoot.position.z = 0;
        nearRoot.visible = !showFar;
        farRoot.visible = showFar;
        spreadNear.visible = showSpread && !showFar;
        spreadFar.visible = showSpread && showFar;
      }
      btnFar.classList.toggle('active', showFar && !showSideBySide);
      btnSbs.classList.toggle('active', showSideBySide);
      btnSpread.classList.toggle('active', showSpread && !showSideBySide);
      updateKitSum();
    }

    btnFar.addEventListener('click', () => {
      showSideBySide = false;
      showFar = !showFar;
      syncVisibility();
    });

    btnSbs.addEventListener('click', () => {
      showSideBySide = !showSideBySide;
      if (showSideBySide) {
        showFar = false;
        showSpread = false;
      }
      syncVisibility();
      if (showSideBySide) {
        flyTo(new THREE.Vector3(380, 220, 260), new THREE.Vector3(120, 65, -65));
      }
    });

    btnSpread.addEventListener('click', () => {
      showSideBySide = false;
      showSpread = !showSpread;
      syncVisibility();
      if (showSpread) {
        flyTo(new THREE.Vector3(282, 240, 290), new THREE.Vector3(282, 115, -85));
      }
    });
>>>>>>> REPLACE

<<<<<<< SEARCH
    const sunDayCol = new THREE.Color(0xfff1da);
    const sunNightCol = new THREE.Color(0x88a8d4);
    const hemiSkyDay = new THREE.Color(0xdcebfa);
    const hemiSkyNight = new THREE.Color(0x243652);
    const hemiGndDay = new THREE.Color(0x7b786f);
    const hemiGndNight = new THREE.Color(0x0f1520);
=======
    const sunDayCol = new THREE.Color(0xfff3de);
    const sunNightCol = new THREE.Color(0x88a8d4);
    const hemiSkyDay = new THREE.Color(0xe4f0fc);
    const hemiSkyNight = new THREE.Color(0x243652);
    const hemiGndDay = new THREE.Color(0x848178);
    const hemiGndNight = new THREE.Color(0x0f1520);
>>>>>>> REPLACE

<<<<<<< SEARCH
      sunLight.color.copy(sunDayCol).lerp(sunNightCol, nk);
      sunLight.intensity = THREE.MathUtils.lerp(1.65, 0.26, nk);
      hemiLight.color.copy(hemiSkyDay).lerp(hemiSkyNight, nk);
      hemiLight.groundColor.copy(hemiGndDay).lerp(hemiGndNight, nk);
      hemiLight.intensity = THREE.MathUtils.lerp(0.62, 0.28, nk);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.68, 0.16, nk);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(0.96, 1.08, nk);
=======
      sunLight.color.copy(sunDayCol).lerp(sunNightCol, nk);
      sunLight.intensity = THREE.MathUtils.lerp(1.85, 0.26, nk);
      hemiLight.color.copy(hemiSkyDay).lerp(hemiSkyNight, nk);
      hemiLight.groundColor.copy(hemiGndDay).lerp(hemiGndNight, nk);
      hemiLight.intensity = THREE.MathUtils.lerp(0.74, 0.28, nk);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.78, 0.16, nk);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1.00, 1.08, nk);
>>>>>>> REPLACE

---

### Summary
- Rebuilt `crown-lab/crown-kit.js` with all 8 Round 38 fixes: 3-floor (`10.8 m`) sky gardens with glazed cores and unobstructed perimeter views, clean non-piercing structural routing on all 3 tower variants, rounded multi-lobe trees grounded in soil beds, real framed panoramic Lift Hub cars with dynamic twin hoist cables and shaft machine heads, Spine rack-and-pinion climbing rails & pods, mid blue-grey reflective daytime glass (keeping Round 37's night), 2-layer furniture cut-outs via a shared 1024×512 canvas atlas (`crown-interior-glass-v3`), and faithful far LOD silhouettes for all 8 buildings.
- Updated `crown-lab/index.html` with balanced daylight brightness and a `"Near | Far Side by Side"` comparison toggle framing near and far versions together.

END OF ROUND 38
</pasted_content id="ec58">
