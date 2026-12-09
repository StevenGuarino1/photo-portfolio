// SKY CITY v2 — Round 39: Crown Building Kit
// Pure ES module with NO imports (THREE is passed in).
// Deterministic seeded PRNG, shared material set, merged geometry per material,
// instanced repeated parts, opaque interior-mapped glass with 2-layer furniture
// cut-outs, unified clearance-checked plantTree() helper, and kit.report() self-check.

export function makeCrownKit(THREE, { seed = 1 } = {}) {
  const FLOOR_H = 3.6;
  const PLINTH_D = 8.0;

  // ---------- Named Glass Day-Look Settings (Night stays exactly as Round 38) ----------
  const GLASS = {
    dayLightness: 0.72,          // Light, airy daytime glass tint (0 = dark smoky, 1 = bright pale)
    dayInteriorVisibility: 0.82, // How clearly rooms & furniture read head-on by day
    reflection: 0.58,            // Sky reflection strength (concentrated at grazing Fresnel angles)
  };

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

  // ---------- Cohesive Crown Palette (WARM LIGHT STONE, AIRY GLASS, RICH TIMBER & GREENS) ----------
  const COL = {
    pureWhite:   new THREE.Color(0xffffff),
    white:       new THREE.Color(0xe5ded2), // warm light limestone-alabaster
    warmWhite:   new THREE.Color(0xd9cebc), // warm travertine
    coolStone:   new THREE.Color(0xdcded8), // pale sunlit cool limestone
    sandStone:   new THREE.Color(0xdfd1bb), // warm sandstone contrast
    plinth:      new THREE.Color(0xbdb5a7),
    plaza:       new THREE.Color(0xcfc7ba),
    plazaDark:   new THREE.Color(0xaea698),
    timber:      new THREE.Color(0xb8844e), // warm cedar-oak
    timberDark:  new THREE.Color(0x916134),
    fin:         new THREE.Color(0xede7dc), // crisp pale fins
    finWarm:     new THREE.Color(0xe0d5c3),
    metal:       new THREE.Color(0xc8c4bc),
    metalMid:    new THREE.Color(0x959189),
    metalDark:   new THREE.Color(0x5c5b57),
    frameDark:   new THREE.Color(0x4a4843),
    recessDark:  new THREE.Color(0x28323b), // shaded sky-garden recess for far LODs
    farGlassCol: new THREE.Color(0x7c98ab), // airy blue-grey glass tint for single-mesh far LODs
    solar:       new THREE.Color(0x2d4052),
    padDeck:     new THREE.Color(0xbdbab1),
    padAccent:   new THREE.Color(0x3b8070),
    green1:      new THREE.Color(0x346935), // deep lush emerald
    green2:      new THREE.Color(0x4d843f), // sunlit vibrant leaf
    green3:      new THREE.Color(0x26542a), // rich shaded canopy
    green4:      new THREE.Color(0x6b9847), // fresh warm crown highlight
    green5:      new THREE.Color(0x3b744c), // botanical sage-emerald
    soil:        new THREE.Color(0x4c3d30),
    bark:        new THREE.Color(0x5b4634),
    planter:     new THREE.Color(0xd8cfc1),
    cabinGlow:   new THREE.Color(0xfff1d6),
  };

  // ---------- Self-Check Report State ----------
  const reportState = {
    treesPlaced: 0,
    treesShrunk: 0,
    treesSkipped: 0,
    clips: [],
  };

  // ---------- 2D Polygon Geometry Helpers for Accurate Clearance & Clip Self-Check ----------
  function pointInPoly(x, z, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, zi = poly[i].z;
      const xj = poly[j].x, zj = poly[j].z;
      const intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function distToSegment(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 1e-8) return Math.hypot(px - ax, pz - az);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
    return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
  }

  function distToPolyEdges(x, z, poly) {
    let minD = 1e9;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const d = distToSegment(x, z, a.x, a.z, b.x, b.z);
      if (d < minD) minD = d;
    }
    return minD;
  }

  function circleIntersectsPoly(x, z, r, poly) {
    return pointInPoly(x, z, poly) || distToPolyEdges(x, z, poly) < r;
  }

  // ---------- Shared Window Canvas Textures (Round 36 light fine-mullion style, NO black floor bands!) ----------
  function createWindowTextures() {
    const W = 256, H = 256;
    const cCol = document.createElement('canvas');
    cCol.width = W; cCol.height = H;
    const ctx = cCol.getContext('2d');

    // Light, airy pale blue-grey glass gradient (tuned so it is crisp, not washed out, no dark spandrel bars)
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.0, '#b5c8d4');
    grad.addColorStop(0.55, '#9cb4c2');
    grad.addColorStop(1.0, '#859eae');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Whisper-thin pale floor seam (no heavy black bands!)
    ctx.fillStyle = 'rgba(116, 126, 134, 0.30)';
    ctx.fillRect(0, 0, W, 5);
    ctx.fillRect(0, H - 6, W, 6);
    // Fine architectural mullions & transom
    ctx.fillStyle = 'rgba(84, 94, 102, 0.34)';
    ctx.fillRect(0, 0, 3, H);
    ctx.fillRect(W - 3, 0, 3, H);
    ctx.fillRect(W * 0.5 - 1, 0, 3, H);
    ctx.fillStyle = 'rgba(90, 100, 108, 0.24)';
    ctx.fillRect(0, Math.floor(H * 0.28), W, 2);

    // Night emissive mask — kept IDENTICAL to Round 38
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

  // ---------- Shared Furniture Silhouette Atlas (1024x512, 4x2 = 8 clean interior cells — unchanged from Round 38) ----------
  function createFurnitureAtlas() {
    const W = 1024, H = 512;
    const cw = 256, ch = 256;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    const wood  = '#7e5a39';
    const woodL = '#a37b52';
    const dark  = '#3b3c40';
    const soft  = '#9c9589';
    const stone = '#c8bfb0';
    const leaf  = '#386839';
    const leafL = '#4e8344';
    const shade = '#dfd5c0';

    function drawPlant(ox, oy, px, py, sc = 1) {
      ctx.fillStyle = stone;
      ctx.fillRect(ox + px - 13 * sc, oy + py - 24 * sc, 26 * sc, 24 * sc);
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
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 44, oy + fl - 62, 132, 9);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 52, oy + fl - 53, 8, 53);
      ctx.fillRect(ox + 160, oy + fl - 53, 8, 53);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 90, oy + fl - 94, 40, 24);
      ctx.fillRect(ox + 107, oy + fl - 70, 6, 8);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 56, oy + fl - 84, 16, 8);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 62, oy + fl - 76, 3, 14);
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
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 38, oy + fl - 134, 4, 134);
      ctx.fillRect(ox + 26, oy + fl - 6, 28, 6);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 24, oy + fl - 156, 32, 24);
      ctx.fillStyle = soft;
      ctx.fillRect(ox + 72, oy + fl - 58, 134, 40);
      ctx.fillRect(ox + 66, oy + fl - 48, 14, 38);
      ctx.fillRect(ox + 198, oy + fl - 48, 14, 38);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 76, oy + fl - 18, 126, 8);
      ctx.fillRect(ox + 78, oy + fl - 10, 8, 10);
      ctx.fillRect(ox + 190, oy + fl - 10, 8, 10);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 102, oy + fl - 28, 72, 7);
      ctx.fillRect(ox + 108, oy + fl - 21, 6, 21);
      ctx.fillRect(ox + 162, oy + fl - 21, 6, 21);
      ctx.fillStyle = stone;
      ctx.fillRect(ox + 104, oy + fl - 144, 68, 44);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 110, oy + fl - 138, 56, 32);
    }

    // Cell 2: Bookshelves + credenza + trailing green plants
    {
      const { ox, oy } = cellOrigin(2);
      const fl = 238;
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 34, oy + fl - 168, 8, 168);
      ctx.fillRect(ox + 132, oy + fl - 168, 8, 168);
      ctx.fillRect(ox + 83, oy + fl - 168, 6, 168);
      for (let s = 0; s < 5; s++) {
        const sy = oy + fl - 30 - s * 34;
        ctx.fillStyle = woodL;
        ctx.fillRect(ox + 34, sy, 106, 6);
        ctx.fillStyle = s % 2 === 0 ? dark : soft;
        ctx.fillRect(ox + 46, sy - 20, 26, 20);
        ctx.fillStyle = stone;
        ctx.fillRect(ox + 96, sy - 16, 24, 16);
      }
      drawPlant(ox, oy, 186, fl, 1.25);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 186, oy + 12, 3, 52);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 172, oy + 62, 30, 14);
    }

    // Cell 3: Meeting / studio table + slim chairs + pendant light bar
    {
      const { ox, oy } = cellOrigin(3);
      const fl = 238;
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 76, oy + 12, 3, 54);
      ctx.fillRect(ox + 176, oy + 12, 3, 54);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 64, oy + 64, 128, 10);
      ctx.fillStyle = dark;
      for (const cx of [70, 114, 158]) {
        ctx.fillRect(ox + cx, oy + fl - 74, 24, 34);
        ctx.fillRect(ox + cx + 9, oy + fl - 40, 6, 40);
      }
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
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 58, oy + fl - 84, 130, 42);
      ctx.fillStyle = stone;
      ctx.fillRect(ox + 56, oy + fl - 48, 134, 24);
      ctx.fillStyle = soft;
      ctx.fillRect(ox + 66, oy + fl - 56, 42, 12);
      ctx.fillRect(ox + 124, oy + fl - 56, 42, 12);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 52, oy + fl - 24, 142, 12);
      ctx.fillRect(ox + 60, oy + fl - 12, 8, 12);
      ctx.fillRect(ox + 178, oy + fl - 12, 8, 12);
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
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 110, oy + 12, 3, 62);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(ox + 111, oy + 80, 18, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 44, oy + fl - 74, 10, 74);
      ctx.fillRect(ox + 44, oy + fl - 38, 30, 7);
      ctx.fillRect(ox + 66, oy + fl - 38, 8, 38);
      ctx.fillRect(ox + 166, oy + fl - 74, 10, 74);
      ctx.fillRect(ox + 146, oy + fl - 38, 30, 7);
      ctx.fillRect(ox + 146, oy + fl - 38, 8, 38);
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
      ctx.fillStyle = soft;
      ctx.fillRect(ox + 58, oy + fl - 68, 58, 48);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 62, oy + fl - 20, 8, 20);
      ctx.fillRect(ox + 104, oy + fl - 20, 8, 20);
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
    ctx.fillStyle = '#ffd590';
    ctx.fillRect(0, 0, 4, 8); // v = 0.5..1.0 -> warm interior cabin glow
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 8, 4, 8); // v = 0.0..0.5 -> matte pale frame
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  const { texCol: winColorTex, texEm: winEmissiveTex } = createWindowTextures();
  const furnAtlasTex = createFurnitureAtlas();
  const cabinEmTex = createCabinEmissiveTexture();

  // ---------- Council Amphitheatre Lantern Emissive Map (even warm gold drum + brighter thin top ring) ----------
  function createLanternEmissiveTexture() {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 16;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 4, 8); // v = 0.5..1.0 -> bright thin golden top edge ring
    ctx.fillStyle = '#d49a42';
    ctx.fillRect(0, 8, 4, 8); // v = 0.0..0.5 -> calm even warm gold frosted drum
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }
  const lanternEmTex = createLanternEmissiveTexture();

  // ---------- Shared Kit Materials ----------
  const sharedUniforms = {
    uNightK: { value: 0.0 },
    uRoomSize: { value: new THREE.Vector3(4.2, FLOOR_H, 5.2) },
    uFurnAtlas: { value: furnAtlasTex },
    uDayLightness: { value: GLASS.dayLightness },
    uDayInteriorVis: { value: GLASS.dayInteriorVisibility },
    uGlassRefl: { value: GLASS.reflection },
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

  const matCarCabin = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0xffd288),
    emissiveMap: cabinEmTex,
    emissiveIntensity: 0.65,
    roughness: 0.42,
    metalness: 0.22,
  });

  // Opaque interior-mapped glass: airy light day glazing with clear rooms+furniture, Round 38 night unchanged
  const matGlass = new THREE.MeshStandardMaterial({
    color: 0xbcd0dc,
    map: winColorTex,
    emissive: new THREE.Color(0xffcf82),
    emissiveMap: winEmissiveTex,
    emissiveIntensity: 1.0,
    roughness: 0.09,
    metalness: 0.16,
    envMapIntensity: 1.35,
  });

  const prevGlassCompile = matGlass.onBeforeCompile;
  matGlass.onBeforeCompile = (shader, renderer) => {
    if (prevGlassCompile) prevGlassCompile(shader, renderer);
    shader.uniforms.uNightK = sharedUniforms.uNightK;
    shader.uniforms.uRoomSize = sharedUniforms.uRoomSize;
    shader.uniforms.uFurnAtlas = sharedUniforms.uFurnAtlas;
    shader.uniforms.uDayLightness = sharedUniforms.uDayLightness;
    shader.uniforms.uDayInteriorVis = sharedUniforms.uDayInteriorVis;
    shader.uniforms.uGlassRefl = sharedUniforms.uGlassRefl;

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
        uniform float uDayLightness;
        uniform float uDayInteriorVis;
        uniform float uGlassRefl;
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
          // Grazing-focused Fresnel by day so rooms & furniture read clearly head-on
          float dayFresnel = mix( 0.05, 0.90, pow( 1.0 - ndotv, 4.2 ) );
          // Round 38 Fresnel preserved verbatim for night
          float nightFresnel = mix( 0.12, 0.94, pow( 1.0 - ndotv, 3.4 ) );

          vec3 reflDir = reflect( imV, imN );
          float skyUp = smoothstep( -0.20, 0.50, reflDir.y );
          float nbBand = 0.88 + 0.12 * sin( reflDir.x * 13.0 + reflDir.z * 8.0 );
          vec3 reflDay = mix( vec3( 0.54, 0.65, 0.74 ) * nbBand, vec3( 0.76, 0.89, 0.99 ), skyUp );
          vec3 reflNight = mix( vec3( 0.02, 0.03, 0.05 ), vec3( 0.06, 0.10, 0.18 ), skyUp );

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
            vec3( 0.84, 0.79, 0.72 ),
            vec3( 0.71, 0.76, 0.75 ),
            smoothstep( 0.55, 0.95, hTint )
          );
          vec3 floorCol = mix( vec3( 0.52, 0.40, 0.29 ), vec3( 0.62, 0.57, 0.49 ), hBlind );
          vec3 ceilCol  = vec3( 0.93, 0.90, 0.85 );

          vec3 roomCol = wallBase;
          float surfLight = 0.82;
          if ( ty <= tx && ty <= tz ) {
            if ( rd.y > 0.0 ) {
              float strip = smoothstep( 0.18, 0.30, hit.x ) * ( 1.0 - smoothstep( 0.70, 0.82, hit.x ) )
                          * smoothstep( 0.22, 0.38, hit.z ) * ( 1.0 - smoothstep( 0.70, 0.86, hit.z ) );
              roomCol = ceilCol;
              surfLight = 0.98 + 0.65 * strip;
            } else {
              roomCol = floorCol;
              surfLight = 0.68;
            }
          } else if ( tz <= tx ) {
            float dado = smoothstep( 0.30, 0.36, hit.y );
            roomCol = wallBase * mix( 0.70, 0.96, dado );
            surfLight = 0.80;
          } else {
            roomCol = wallBase * 0.83;
            surfLight = 0.74;
          }

          float depthAO = mix( 0.98, 0.42, clamp( hit.z, 0.0, 1.0 ) );
          // Delicate hairline seam by day (NO black floor bands!); crisp floor bands at night as in Round 38
          float dayFrame = smoothstep( 0.015, 0.035, fuv.y ) * ( 1.0 - smoothstep( 0.965, 0.985, fuv.y ) );
          float nightSpandrel = smoothstep( 0.06, 0.11, fuv.y ) * ( 1.0 - smoothstep( 0.92, 0.97, fuv.y ) );
          float blindDrop = hBlind > 0.72 ? mix( 0.72, 0.88, fract( hBlind * 7.3 ) ) : 1.04;
          float isBlind = smoothstep( blindDrop - 0.02, blindDrop + 0.02, fuv.y );

          // Light, airy daytime room interior (controlled by GLASS.dayLightness)
          float dayGain = mix( 0.36, 0.86, uDayLightness );
          vec3 interiorDay = roomCol * surfLight * depthAO * dayGain;

          // Round 38 calm night (~40% lit warm amber-gold, ~60% dark glass) — UNCHANGED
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
              vec3 fDay2 = f2.rgb * mix( 0.42, 0.78, uDayLightness );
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
              vec3 fDay1 = f1.rgb * mix( 0.50, 0.88, uDayLightness );
              vec3 fNight1 = f1.rgb * warmTone * litStrength * 0.52;
              interiorDay = mix( interiorDay, fDay1, f1.a );
              interiorNight = mix( interiorNight, fNight1, f1.a );
            }
          }

          interiorDay = mix( interiorDay, vec3( 0.78, 0.75, 0.70 ) * dayGain, isBlind * 0.60 );
          interiorNight = mix( interiorNight, interiorNight * 0.24, isBlind );

          // Daytime: airy clear glass showing furnished rooms head-on + grazing sky reflection
          vec3 dayGlassBase = diffuseColor.rgb * mix( 0.45, 0.82, uDayLightness );
          vec3 dayDiffuse = mix( dayGlassBase, interiorDay * 1.12, ( 1.0 - dayFresnel ) * uDayInteriorVis * dayFrame );
          // Night: deep dark glass base identical to Round 38
          vec3 nightDiffuse = vec3( 0.015, 0.022, 0.030 );
          diffuseColor.rgb = mix( dayDiffuse, nightDiffuse, uNightK );

          vec3 dayGlow = interiorDay * ( 1.0 - dayFresnel ) * uDayInteriorVis * 0.44 * dayFrame
                       + reflDay * dayFresnel * uGlassRefl * 0.68;
          vec3 nightGlow = interiorNight * nightSpandrel * ( 1.0 - nightFresnel * 0.62 )
                         + totalEmissiveRadiance * litStrength * 0.24
                         + reflNight * nightFresnel * nightSpandrel * 0.26;
          totalEmissiveRadiance = mix( dayGlow, nightGlow, uNightK );
        }`
      );
  };
  matGlass.customProgramCacheKey = () => 'crown-interior-glass-v4';

  // Real transparency ONLY on see-through elements (lift shafts, control floor, canopies, sky-garden balustrades)
  const matClearGlass = new THREE.MeshStandardMaterial({
    color: 0xb6d6e2,
    roughness: 0.07,
    metalness: 0.14,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.45,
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

  // Council Amphitheatre Lantern: modest frosted alabaster by day, warm gold drum + bright top ring at night
  const matLantern = new THREE.MeshStandardMaterial({
    color: 0xf3ece0,
    emissive: new THREE.Color(0xffca6b),
    emissiveMap: lanternEmTex,
    emissiveIntensity: 0.05,
    roughness: 0.34,
    metalness: 0.04,
  });

  // Spine Heartbeat & Marker Glow: calm warm-cream fixtures by day, warm golden heartbeat at night (no lights)
  const matSpineGlow = new THREE.MeshStandardMaterial({
    color: 0xfff0d6,
    emissive: new THREE.Color(0xffbd62),
    emissiveIntensity: 0.04,
    roughness: 0.36,
    metalness: 0.06,
  });

  // (Claude r41b) Spine fan mist: streaky white plume, scrolls outward in update(); warm-lit at night
  function createMistTextures() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 128);
    const r = mulberry32((seed ^ 0x5151) >>> 0);
    for (let i = 0; i < 80; i++) {
      g.fillStyle = `rgba(140,160,185,${(0.10 + r() * 0.28).toFixed(2)})`;
      g.fillRect(r() * 64, r() * 128, 2 + r() * 6, 10 + r() * 40);
    }
    const streak = new THREE.CanvasTexture(c);
    streak.wrapS = streak.wrapT = THREE.RepeatWrapping;
    streak.colorSpace = THREE.SRGBColorSpace;
    const ca = document.createElement('canvas'); ca.width = 4; ca.height = 128;
    const ga = ca.getContext('2d');
    const grd = ga.createLinearGradient(0, 0, 0, 128); // canvas top = far end of the plume
    grd.addColorStop(0, '#000'); grd.addColorStop(0.5, '#4a4a4a'); grd.addColorStop(0.9, '#ffffff'); grd.addColorStop(1, '#9a9a9a');
    ga.fillStyle = grd; ga.fillRect(0, 0, 4, 128);
    const fade = new THREE.CanvasTexture(ca);
    return { streak, fade };
  }
  const mistTex = createMistTextures();
  const matMist = new THREE.MeshBasicMaterial({
    color: 0xeef5ff, map: mistTex.streak, alphaMap: mistTex.fade,
    transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide,
  });
  const MIST_DAY = new THREE.Color(0xeef5ff), MIST_NIGHT = new THREE.Color(0xffd6a0);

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

    // Rounded low-poly geodesic-like canopy lump (24 tris, exact bounds: [cy-0.86*ry, cy+0.92*ry], radius <= 0.88*rx)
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
        this.addTri(cx, yTop, cz, hi[i].x, yHi, hi[i].z, hi[j].x, yHi, hi[j].z, col);
        this.addTri(cx, yBot, cz, lo[j].x, yLo, lo[j].z, lo[i].x, yLo, lo[i].z, col);
        this.addTri(lo[i].x, yLo, lo[i].z, lo[j].x, yLo, lo[j].z, hi[i].x, yHi, hi[i].z, col);
        this.addTri(lo[j].x, yLo, lo[j].z, hi[j].x, yHi, hi[j].z, hi[i].x, yHi, hi[i].z, col);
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

  // ---------- Unified Clearance-Checked Tree & Shrub Helper (Fix 4 + Fix 8) ----------
  const GREENS = [COL.green1, COL.green2, COL.green3, COL.green4, COL.green5];

  function emitBoundedTree(bucket, cx, ySoil, cz, H, R, rng) {
    const trunkH = H * 0.42;
    const crownH = H - trunkH;
    // Root trunk 0.14 m into soil so it never floats
    bucket.addCyl(cx, ySoil - 0.14, cz, Math.max(0.13, R * 0.10), Math.max(0.08, R * 0.06), ySoil + trunkH + crownH * 0.22, 6, COL.bark, COL.bark, COL.bark, true);
    if (H >= 4.0) {
      const ba = rng() * Math.PI * 2;
      bucket.addTube(
        cx, ySoil + trunkH * 0.72, cz,
        cx + Math.cos(ba) * R * 0.34, ySoil + trunkH + crownH * 0.28, cz - Math.sin(ba) * R * 0.34,
        0.08, 0.045, 4, COL.bark
      );
    }
    const baseC = Math.floor(rng() * GREENS.length);
    const lobeCount = 3 + Math.floor(rng() * 3); // 3–5 overlapping rounded lobes strictly within (H, R)
    const cRy = crownH * 0.48;
    const cCy = ySoil + trunkH + crownH - cRy * 0.96;
    const cRx = R * 0.72;
    bucket.addRoundLobe(cx, cCy, cz, cRx, cRy, cRx, GREENS[baseC]);
    for (let i = 0; i < lobeCount - 1; i++) {
      const a = (i / (lobeCount - 1)) * Math.PI * 2 + rng() * 0.7;
      const lr = R * (0.42 + rng() * 0.16);
      const maxDist = Math.max(0.05, R - lr * 0.90);
      const dist = maxDist * (0.55 + rng() * 0.40);
      const lry = Math.min(lr * 0.76, crownH * 0.42);
      const minCy = ySoil + trunkH + lry * 0.55;
      const maxCy = ySoil + H - lry * 0.95;
      const ly = minCy + Math.max(0, maxCy - minCy) * (0.25 + rng() * 0.65);
      const col = GREENS[(baseC + i + 1) % GREENS.length];
      bucket.addRoundLobe(cx + Math.cos(a) * dist, ly, cz - Math.sin(a) * dist, lr, lry, lr, col);
    }
  }

  function emitBoundedShrub(bucket, cx, ySoil, cz, H, R, rng) {
    const ry = H * 0.56;
    const cy = ySoil + H - ry * 0.95; // top strictly <= ySoil + H; bottom embeds into soil
    const col = GREENS[Math.floor(rng() * GREENS.length)];
    bucket.addRoundLobe(cx, cy, cz, R * 0.96, ry, R * 0.96, col);
    if (R > 0.65) {
      const a = rng() * Math.PI * 2;
      const sr = R * 0.58;
      const sry = ry * 0.82;
      const dist = Math.max(0.04, R - sr * 0.92) * 0.75;
      const col2 = GREENS[Math.floor(rng() * GREENS.length)];
      bucket.addRoundLobe(cx + Math.cos(a) * dist, ySoil + H * 0.85 - sry * 0.95, cz - Math.sin(a) * dist, sr, sry, sr, col2);
    }
  }

  // Computes exact effective clearances against registered building obstacles & enforces 0.5 m margin
  function plantTree(bucket, x, ySoil, z, wantH, wantR, rng, clearance = {}) {
    const margin = clearance.margin !== undefined ? clearance.margin : 0.5;
    const kind = clearance.kind || 'tree';
    const building = clearance.building || 'Unknown';
    const obstacles = clearance.obstacles || [];

    let freeH = clearance.freeH !== undefined ? clearance.freeH : Infinity;
    let freeR = clearance.freeR !== undefined ? clearance.freeR : Infinity;

    // Refine freeH against any registered overhead slab/roof directly above (x, z)
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (obs.type === 'slab' && obs.y0 > ySoil && pointInPoly(x, z, obs.poly)) {
        const hToSlab = obs.y0 - ySoil;
        if (hToSlab < freeH) freeH = hToSlab;
      }
      if (obs.type === 'wall' && ySoil < obs.y1 && ySoil + wantH > obs.y0) {
        const d = pointInPoly(x, z, obs.poly) ? 0 : distToPolyEdges(x, z, obs.poly);
        if (d < freeR) freeR = d;
      }
      if (obs.type === 'keepInside' && ySoil < obs.y1 && ySoil + wantH > obs.y0) {
        const d = pointInPoly(x, z, obs.poly) ? distToPolyEdges(x, z, obs.poly) : 0;
        if (d < freeR) freeR = d;
      }
    }

    const availH = Number.isFinite(freeH) ? freeH - margin : wantH;
    const availR = Number.isFinite(freeR) ? freeR - margin : wantR;

    let finalH = 0;
    let finalR = 0;
    let placedKind = null;

    if (kind === 'shrub') {
      if (availH < 0.30 || availR < 0.25) {
        reportState.treesSkipped++;
        return null;
      }
      finalH = Math.min(wantH, availH);
      finalR = Math.min(wantR, availR);
      if (finalH < wantH - 0.02 || finalR < wantR - 0.02) reportState.treesShrunk++;
      emitBoundedShrub(bucket, x, ySoil, z, finalH, finalR, rng);
      placedKind = 'shrub';
    } else {
      // Full tree -> smaller tree -> shrub -> skip
      if (wantH <= availH && wantR <= availR) {
        finalH = wantH;
        finalR = wantR;
        emitBoundedTree(bucket, x, ySoil, z, finalH, finalR, rng);
        placedKind = 'tree';
      } else if (availH >= 2.2 && availR >= 0.85) {
        finalH = Math.min(wantH, availH);
        finalR = Math.min(wantR, availR, finalH * 0.50);
        reportState.treesShrunk++;
        emitBoundedTree(bucket, x, ySoil, z, finalH, finalR, rng);
        placedKind = 'tree';
      } else if (availH >= 0.42 && availR >= 0.32) {
        finalH = Math.min(1.05, availH);
        finalR = Math.min(wantR, availR, 1.05);
        reportState.treesShrunk++;
        emitBoundedShrub(bucket, x, ySoil, z, finalH, finalR, rng);
        placedKind = 'shrub';
      } else {
        reportState.treesSkipped++;
        return null;
      }
    }

    reportState.treesPlaced++;

    // Post-placement geometric self-check against every registered solid slab, roof, wall & boundary
    const yBot = ySoil + 0.06;
    const yTop = ySoil + finalH;
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (yTop <= obs.y0 || yBot >= obs.y1) continue;
      if (obs.type === 'slab' || obs.type === 'wall') {
        if (circleIntersectsPoly(x, z, finalR, obs.poly)) {
          reportState.clips.push({
            building,
            part: placedKind,
            against: obs.name,
            x: +x.toFixed(2),
            y: +ySoil.toFixed(2),
            z: +z.toFixed(2),
          });
        }
      } else if (obs.type === 'keepInside') {
        if (!pointInPoly(x, z, obs.poly) || distToPolyEdges(x, z, obs.poly) < finalR) {
          reportState.clips.push({
            building,
            part: placedKind,
            against: obs.name,
            x: +x.toFixed(2),
            y: +ySoil.toFixed(2),
            z: +z.toFixed(2),
          });
        }
      }
    }

    return { kind: placedKind, H: finalH, R: finalR };
  }

  // ---------- Reusable Detailed Cabin Geometries (Lift Hub Car + Spine Rack-and-Pinion Pod) ----------
  function buildLiftCarGeometry() {
    const b = new GeoBucket();
    const dx = 4.0, dy = 3.4, dz = 6.0;
    const hx = dx * 0.5, hy = dy * 0.5, hz = dz * 0.5;
    b.addBox(0, -hy + 0.14, 0, dx, 0.28, dz, COL.white, COL.timber, COL.metalMid, 0.25);
    b.addBox(0,  hy - 0.13, 0, dx, 0.26, dz, COL.white, COL.warmWhite, COL.white, 0.25);
    b.addBox(0,  hy + 0.14, 0, dx * 0.72, 0.28, 0.42, COL.metal, COL.metal, COL.metal, 0.25);
    b.addBox(0,  hy - 0.30, 0, dx - 0.75, 0.10, dz - 0.85, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
    const postH = dy - 0.50;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.addBox(sx * (hx - 0.11), 0, sz * (hz - 0.11), 0.20, postH, 0.20, COL.white, COL.white, COL.white, 0.25);
      }
      b.addBox(sx * (hx - 0.10), 0, 0, 0.14, postH, 0.14, COL.metal, COL.metal, COL.metal, 0.25);
      b.addBox(sx * (hx - 0.10), -0.52, 0, 0.08, 0.09, dz - 0.32, COL.timber, COL.timber, COL.timber, 0.25);
    }
    for (const sz of [-1, 1]) {
      b.addBox(0, -0.52, sz * (hz - 0.10), dx - 0.32, 0.09, 0.08, COL.timber, COL.timber, COL.timber, 0.25);
    }
    return b.toGeometry();
  }

  function buildSpinePodGeometry() {
    const b = new GeoBucket();
    const dx = 2.5, dy = 4.2, dz = 3.2;
    const hx = dx * 0.5, hy = dy * 0.5, hz = dz * 0.5;
    b.addBox(0, -hy + 0.16, 0, dx, 0.32, dz, COL.white, COL.timber, COL.metalMid, 0.25);
    b.addBox(0,  hy - 0.16, 0, dx, 0.32, dz, COL.white, COL.warmWhite, COL.white, 0.25);
    b.addBox(0.12, hy - 0.36, 0, dx - 0.7, 0.12, dz - 0.7, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
    b.addBox(-hx + 0.32, 0, 0, 0.14, dy * 0.55, dz * 0.55, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
    const postH = dy - 0.60;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.addBox(sx * (hx - 0.11), 0, sz * (hz - 0.11), 0.18, postH, 0.18, COL.white, COL.white, COL.white, 0.25);
      }
    }
    b.addBox(hx - 0.09, -0.55, 0, 0.08, 0.10, dz - 0.3, COL.metal, COL.metal, COL.metal, 0.25);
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

  // Ray-sampled chamfered rectangle with `segs` vertices matching makePoly(segs, ...) for clean hollow rings!
  function makeRayChamferRect(w, d, ch, segs = 16) {
    const hw = w * 0.5, hd = d * 0.5;
    const c = Math.min(ch, hw * 0.45, hd * 0.45);
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const dx = Math.cos(a), dz = -Math.sin(a);
      const ax = Math.abs(dx), az = Math.abs(dz);
      const tX = ax > 1e-6 ? hw / ax : 1e9;
      const tZ = az > 1e-6 ? hd / az : 1e9;
      const tD = (hw + hd - c) / Math.max(1e-6, ax + az);
      const t = Math.min(tX, tZ, tD);
      pts.push({ x: dx * t, z: dz * t });
    }
    return pts;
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

  // Real planter trough with visible soil fill + clearance-checked shrubs via plantTree()!
  function addPlanterStrip(fins, green, pts, y, width = 1.4, lush = 1.0, rng, clearance = {}) {
    const boxH = 0.68;
    const soilY = y + boxH - 0.06;
    const freeH = clearance.freeH !== undefined ? Math.max(0, clearance.freeH - boxH) : Infinity;
    const freeR = clearance.freeR !== undefined ? clearance.freeR : width * 0.5 + 0.5;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 2.0) continue;
      const rotY = Math.atan2(dx, dz);
      const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
      fins.add(mx, y + boxH * 0.5, mz, width, boxH, len * 0.94, rotY, COL.planter);
      fins.add(mx, soilY, mz, width * 0.84, 0.10, len * 0.90, rotY, COL.soil);
      const blobs = Math.max(2, Math.floor((len / 2.4) * lush));
      for (let k = 0; k < blobs; k++) {
        const t = (k + 0.5) / blobs;
        const bx = a.x + dx * t;
        const bz = a.z + dz * t;
        const wantR = Math.min(width * 0.48, 0.52 + rng() * 0.25);
        const wantH = wantR * 0.95;
        plantTree(green, bx, soilY, bz, wantH, wantR, rng, {
          kind: 'shrub',
          freeH,
          freeR,
          margin: clearance.margin !== undefined ? clearance.margin : 0.5,
          building: clearance.building,
          obstacles: clearance.obstacles,
        });
      }
    }
  }

  function addActiveGroundFloor(arch, glass, fins, green, outerPts, y0, lobbyH, rng, uSeed = 0, building = 'Building', obstacles = []) {
    const glassPts = insetPoly(outerPts, 2.4);
    addGlassBand(glass, glassPts, y0, y0 + lobbyH, 4.0, uSeed + 3);
    const canopyPts = insetPoly(outerPts, -1.1);
    const canopyBot = y0 + lobbyH - 0.62;
    arch.addPolyPrism(canopyPts, canopyBot, y0 + lobbyH - 0.24, COL.timber, COL.timber, COL.timberDark);
    arch.addPolyPrism(canopyPts, y0 + lobbyH - 0.24, y0 + lobbyH + 0.14, COL.white, COL.warmWhite, COL.timber);
    obstacles.push({ name: 'lobbyGlass', type: 'wall', y0, y1: y0 + lobbyH, poly: glassPts });
    obstacles.push({ name: 'lobbyCanopy', type: 'slab', y0: canopyBot, y1: y0 + lobbyH + 0.14, poly: canopyPts });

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
        const px = mx + nx * 0.45, pz = mz + nz * 0.45;
        fins.add(px, y0 + 0.34, pz, 1.35, 0.68, 3.4, rotY, COL.planter);
        fins.add(px, y0 + 0.64, pz, 1.15, 0.10, 3.1, rotY, COL.soil);
        plantTree(green, px, y0 + 0.68, pz, 0.85, 0.62, rng, {
          kind: 'shrub',
          freeH: canopyBot - (y0 + 0.68),
          freeR: 1.5,
          building,
          obstacles,
        });
      }
    }
  }

  function addWorkingRoof(arch, fins, green, pts, y, rng, {
    trees = 4, solar = true, scrubbers = true,
    building = 'Building', obstacles = [], freeH = Infinity,
    avoidZones = [], treePosOverride = null,
  } = {}) {
    const inner = insetPoly(pts, 1.4);
    arch.addPolyRing(pts, inner, y, y + 0.85, COL.white, COL.warmWhite, COL.white);
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const p of inner) {
      if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
    }
    const w = maxX - minX, d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;

    const lawnPts = insetPoly(inner, 0.9);
    const soilTop = y + 0.46;
    green.addPolyPrism(lawnPts, y + 0.02, soilTop, COL.soil, COL.green2, COL.soil, true);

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

    const roofObstacles = obstacles.concat([{ name: 'roofParapet', type: 'keepInside', y0: y, y1: y + 20, poly: inner }]);

    if (treePosOverride) {
      for (const tp of treePosOverride) {
        const edgeDist = pointInPoly(tp.x, tp.z, inner) ? distToPolyEdges(tp.x, tp.z, inner) : 0;
        let zoneR = edgeDist;
        for (const az of avoidZones) {
          const dd = Math.hypot(tp.x - az.x, tp.z - az.z) - az.r;
          if (dd < zoneR) zoneR = dd;
        }
        plantTree(green, tp.x, soilTop, tp.z, tp.wantH || 4.8, tp.wantR || 1.9, rng, {
          freeH: tp.freeH !== undefined ? tp.freeH : freeH,
          freeR: zoneR,
          building,
          obstacles: roofObstacles,
        });
      }
    } else {
      const treeCount = Math.max(trees, Math.round(trees * 1.25));
      for (let i = 0; i < treeCount; i++) {
        const ang = (i / Math.max(1, treeCount)) * Math.PI * 2 + 0.35 + rng() * 0.35;
        const rad = 0.20 + rng() * 0.14;
        const tx = cx + Math.cos(ang) * w * rad;
        const tz = cz + Math.sin(ang) * d * rad;
        if (!pointInPoly(tx, tz, inner)) continue;
        let zoneR = distToPolyEdges(tx, tz, inner);
        for (const az of avoidZones) {
          const dd = Math.hypot(tx - az.x, tz - az.z) - az.r;
          if (dd < zoneR) zoneR = dd;
        }
        plantTree(green, tx, soilTop, tz, 4.2 + rng() * 1.8, 1.8 + rng() * 0.6, rng, {
          freeH,
          freeR: zoneR,
          building,
          obstacles: roofObstacles,
        });
      }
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
  const animatedFans = [];
  const animatedPulses = [];
  const _qSpin = new THREE.Quaternion();
  const _axisZ = new THREE.Vector3(0, 0, 1);

  // ============================================================================
  // 1. CONTROL CENTRE (The Bridge)
  // ============================================================================
  function controlCentre() {
    const rng = mulberry32(mixSeed(seed, 101));
    const group = new THREE.Group();
    group.name = 'ControlCentre';
    const obstacles = [];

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
    addActiveGroundFloor(arch, glass, fins, green, f1Pts, 0.8, 5.2, rng, 11, 'ControlCentre', obstacles);

    // Floors 2–4: gently stepping terraces with generous overhang rim clear of shading fins
    const tiers = [
      { rx: 38, rz: 31.5, y0: 6.0, h: FLOOR_H },
      { rx: 35, rz: 29.0, y0: 6.0 + FLOOR_H, h: FLOOR_H },
      { rx: 32, rz: 26.5, y0: 6.0 + FLOOR_H * 2, h: FLOOR_H },
    ];
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      const pts = makePoly(12, t.rx, t.rz, Math.PI / 12);
      const finOuterPts = makePoly(12, t.rx + 0.92, t.rz + 0.92, Math.PI / 12);
      const slab = makePoly(12, t.rx + 2.6, t.rz + 2.3, Math.PI / 12);
      addGlassBand(glass, pts, t.y0, t.y0 + t.h - 0.42, 4.2, 20 + i * 7);
      addFinArray(fins, pts, t.y0, t.y0 + t.h - 0.44, 2.2, 0.9, 0.14, COL.fin);
      arch.addPolyPrism(slab, t.y0 + t.h - 0.56, t.y0 + t.h - 0.24, COL.timber, COL.timber, COL.timberDark);
      arch.addPolyPrism(slab, t.y0 + t.h - 0.24, t.y0 + t.h, COL.coolStone, COL.warmWhite, COL.timber);
      obstacles.push({ name: `tier${i + 2}Fins`, type: 'wall', y0: t.y0, y1: t.y0 + t.h, poly: finOuterPts });
      obstacles.push({ name: `tier${i + 2}Slab`, type: 'slab', y0: t.y0 + t.h - 0.56, y1: t.y0 + t.h, poly: slab });

      // Planter strip placed cleanly on the wide outer step shelf outside the fins, checked by plantTree()
      const shelfRing = makePoly(12, t.rx + 1.85, t.rz + 1.65, Math.PI / 12);
      addPlanterStrip(fins, green, shelfRing, t.y0, 0.90, 0.85, rng, {
        freeH: t.h - 0.56,
        freeR: 0.92,
        margin: 0.5,
        building: 'ControlCentre',
        obstacles,
      });
    }

    // Floor 5: Generous 6.4 m open ring garden under the Bridge soffit (ZERO tree-to-Bridge clipping!)
    const yGarden = 6.0 + FLOOR_H * 3;
    const gardenH = 6.4;
    const yBridge = yGarden + gardenH;
    const bridgeSoffitY = yBridge - 0.68;

    const corePts = makePoly(12, 22, 18.5, Math.PI / 12);
    const bridgeSlab = makePoly(16, 36.2, 30.0, 0);
    addGlassBand(glass, corePts, yGarden, yBridge - 0.68, 4.0, 41);
    obstacles.push({ name: 'ringGardenCore', type: 'wall', y0: yGarden, y1: yBridge, poly: corePts });
    obstacles.push({ name: 'bridgeDeckSoffit', type: 'slab', y0: bridgeSoffitY, y1: yBridge, poly: bridgeSlab });

    const gardenOuter = makePoly(12, 32.0, 26.4, Math.PI / 12);
    const gardenInner = makePoly(12, 23.0, 19.4, Math.PI / 12);
    const ringSoilY = yGarden + 0.70;
    arch.addPolyRing(gardenOuter, gardenInner, yGarden, yGarden + 0.65, COL.planter, COL.soil, COL.planter);
    green.addPolyRing(insetPoly(gardenOuter, 0.4), insetPoly(gardenInner, -0.4), yGarden + 0.58, ringSoilY, COL.soil, COL.green1, COL.soil);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.12;
      const tx = Math.cos(a) * 27.4, tz = -Math.sin(a) * 22.7;
      plantTree(green, tx, ringSoilY, tz, 4.4 + (i % 2) * 0.4, 1.85, rng, {
        freeH: bridgeSoffitY - ringSoilY,
        freeR: 3.4,
        margin: 0.5,
        building: 'ControlCentre',
        obstacles,
      });
    }

    // Floor 6: THE BRIDGE — 360° panoramic transparent glass deck + calm cool-white interior (ONLY cool light)
    const bridgeH = 5.6;
    const bridgeOuter = makePoly(16, 34, 28, 0);
    arch.addPolyPrism(bridgeSlab, bridgeSoffitY, yBridge, COL.white, COL.plaza, COL.timber);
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

    // Faithful Far LOD (2 meshes)
    const farGroup = new THREE.Group();
    const farBody = new GeoBucket();
    farBody.addPolyPrism(makePoly(12, 45, 38, Math.PI / 12), -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      farBody.addPolyPrism(makePoly(12, t.rx, t.rz, Math.PI / 12), t.y0, t.y0 + t.h - 0.5, COL.farGlassCol, COL.farGlassCol, COL.farGlassCol, true, true);
      farBody.addPolyPrism(makePoly(12, t.rx + 2.4, t.rz + 2.1, Math.PI / 12), t.y0 + t.h - 0.55, t.y0 + t.h, COL.coolStone, COL.green2, COL.timber);
    }
    farBody.addPolyPrism(makePoly(12, 41, 34, Math.PI / 12), 0.8, 6.0, COL.farGlassCol, COL.white, COL.white, true);
    farBody.addPolyPrism(makePoly(12, 22, 18.5, Math.PI / 12), yGarden, yBridge, COL.recessDark, COL.recessDark, COL.recessDark, true, true);
    farBody.addPolyRing(makePoly(12, 32, 26.4, Math.PI / 12), makePoly(12, 22.5, 19.0, Math.PI / 12), yGarden, yGarden + 2.2, COL.green1, COL.green2, COL.planter);
    farBody.addPolyPrism(makePoly(12, 36.2, 30.0), bridgeSoffitY, yBridge, COL.white, COL.plaza, COL.timber);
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
      'The city bridge: tiered shaded ops decks, 6.4 m ring garden, and a 360° glass command floor with calm cool-white lighting.',
      700
    );
  }

  // ============================================================================
  // 2. COUNCIL AMPHITHEATRE + LANTERN (Round 40 redesign)
  // ============================================================================
  function councilHall() {
    const rng = mulberry32(mixSeed(seed, 202));
    const group = new THREE.Group();
    group.name = 'CouncilAmphitheatre';

    const arch = new GeoBucket();
    const glass = new GeoBucket(false);
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const lantern = new GeoBucket(false);
    const fins = new InstCollector();

    // Local helper: watertight annular arc wedge in XZ around (cx, cz), a0..a1 CCW (0=+X, PI/2=-Z back, PI=-X)
    function addArcWedge(bucket, cx, cz, rIn, rOut, a0, a1, segs, y0, y1, cSide, cTop, cBot, uvV = 0.25) {
      const n = Math.max(1, segs);
      const cs = cSide || COL.white;
      const ct = cTop || cs;
      const cb = cBot || cs;
      let oPrev = null, iPrev = null;
      for (let k = 0; k <= n; k++) {
        const a = a0 + (a1 - a0) * (k / n);
        const ca = Math.cos(a), sa = -Math.sin(a);
        const oCur = { x: cx + rOut * ca, z: cz + rOut * sa };
        const iCur = { x: cx + rIn  * ca, z: cz + rIn  * sa };
        if (k > 0) {
          bucket.addQuad(oPrev.x, y1, oPrev.z, oCur.x, y1, oCur.z, iCur.x, y1, iCur.z, iPrev.x, y1, iPrev.z, ct, 0, uvV, 1, uvV);
          bucket.addQuad(oPrev.x, y0, oPrev.z, iPrev.x, y0, iPrev.z, iCur.x, y0, iCur.z, oCur.x, y0, oCur.z, cb, 0, uvV, 1, uvV);
          bucket.addQuad(oPrev.x, y0, oPrev.z, oCur.x, y0, oCur.z, oCur.x, y1, oCur.z, oPrev.x, y1, oPrev.z, cs, 0, uvV, 1, uvV);
          bucket.addQuad(iCur.x, y0, iCur.z, iPrev.x, y0, iPrev.z, iPrev.x, y1, iPrev.z, iCur.x, y1, iCur.z, cs, 0, uvV, 1, uvV);
        }
        if (k === 0) {
          bucket.addQuad(iCur.x, y0, iCur.z, oCur.x, y0, oCur.z, oCur.x, y1, oCur.z, iCur.x, y1, iCur.z, cs, 0, uvV, 1, uvV);
        }
        if (k === n) {
          bucket.addQuad(oCur.x, y0, oCur.z, iCur.x, y0, iCur.z, iCur.x, y1, iCur.z, oCur.x, y1, oCur.z, cs, 0, uvV, 1, uvV);
        }
        oPrev = oCur;
        iPrev = iCur;
      }
    }

    const zC = 13.5;
    const yForum = 0.42;
    const yLower = 4.62;
    const tierCount = 12;
    const tierRise = 0.75;
    const tierDepth = 1.40;
    const rGlass = 17.6;
    const rOverhang = 14.8;
    const rSeats0 = 17.6;
    const rSeats1 = rSeats0 + tierCount * tierDepth;
    const rPromOut = 39.6;
    const yRim = yLower + tierCount * tierRise;

    // ---------- 1. PLINTH & OPEN FORUM ----------
    const plinthPts = [];
    const backSegs = 24;
    for (let i = 0; i <= backSegs; i++) {
      const a = (i / backSegs) * Math.PI;
      plinthPts.push({ x: Math.cos(a) * 40.6, z: zC - Math.sin(a) * 40.6 });
    }
    plinthPts.push({ x: -34.0, z: 30.5 }, { x: 34.0, z: 30.5 });
    arch.addPolyPrism(plinthPts, -PLINTH_D, yForum, COL.plinth, COL.plaza, COL.plinth);

    arch.addBox(0, 0.10, 31.3, 56, 0.20, 1.8, COL.plaza, COL.plaza, COL.plinth);
    arch.addBox(0, 0.24, 30.8, 52, 0.24, 1.2, COL.plaza, COL.warmWhite, COL.plinth);

    addArcWedge(arch, 0, zC, 12.6, 13.8, 0, Math.PI, 20, yForum, yForum + 0.04, COL.plazaDark, COL.plazaDark, COL.plazaDark);
    addArcWedge(arch, 0, zC, 7.6, 8.2, 0, Math.PI, 16, yForum, yForum + 0.04, COL.plazaDark, COL.plazaDark, COL.plazaDark);

    const daisZ = zC - 1.2;
    arch.addPolyPrism(makePoly(16, 5.8, 3.8, 0, 0, daisZ), yForum, yForum + 0.52, COL.white, COL.warmWhite, COL.plaza);
    arch.addPolyPrism(makePoly(16, 6.2, 4.1, 0, 0, daisZ), yForum, yForum + 0.24, COL.timber, COL.timber, COL.plaza);
    arch.addBox(0, yForum + 1.05, daisZ - 1.6, 1.1, 1.06, 0.58, COL.timber, COL.white, COL.timber);
    arch.addBox(0, yForum + 1.62, daisZ - 1.6, 1.35, 0.10, 0.72, COL.white, COL.warmWhite, COL.timber);

    // ---------- 2. COUNCIL CHAMBER UNDER THE BOWL ----------
    const aCh0 = 0.11 * Math.PI;
    const aCh1 = 0.89 * Math.PI;
    const chSegs = 22;
    let uGlass = 47;
    for (let i = 0; i < chSegs; i++) {
      const t0 = 1 - i / chSegs;
      const t1 = 1 - (i + 1) / chSegs;
      const a0 = aCh0 + (aCh1 - aCh0) * t0;
      const a1 = aCh0 + (aCh1 - aCh0) * t1;
      const p0 = { x: Math.cos(a0) * rGlass, z: zC - Math.sin(a0) * rGlass };
      const p1 = { x: Math.cos(a1) * rGlass, z: zC - Math.sin(a1) * rGlass };
      uGlass = glass.addGlassWall(p0, p1, yForum, yLower - 0.50, 3.8, 4.2, uGlass, 0);

      const midA = (a0 + a1) * 0.5;
      const isDoorBay = Math.abs(midA - Math.PI * 0.5) < 0.10;
      const rotY = Math.atan2(Math.cos(a0), -Math.sin(a0));
      fins.add(p0.x, (yForum + yLower - 0.50) * 0.5, p0.z, 0.14, yLower - yForum - 0.50, 0.36, rotY, isDoorBay ? COL.timber : COL.fin);
    }

    const doorZ = zC - rGlass;
    arch.addBox(0, yForum + 3.15, doorZ + 0.25, 6.0, 0.28, 0.95, COL.timber, COL.timber, COL.timberDark);
    arch.addBox(0, yForum + 0.04, doorZ + 0.95, 6.4, 0.08, 2.2, COL.plazaDark, COL.plazaDark, COL.plaza);
    for (const dx of [-2.85, -1.42, 0, 1.42, 2.85]) {
      fins.add(dx, yForum + 1.56, doorZ + 0.22, 0.14, 3.05, 0.36, 0, dx === 0 ? COL.frameDark : COL.timber);
    }

    addArcWedge(arch, 0, zC, rOverhang, rSeats0 + 0.4, 0.09 * Math.PI, 0.91 * Math.PI, 24, yLower - 0.52, yLower, COL.white, COL.plaza, COL.timber);
    for (let i = 0; i <= 8; i++) {
      const a = 0.11 * Math.PI + (0.78 * Math.PI) * (i / 8);
      if (Math.abs(a - Math.PI * 0.5) < 0.11) continue;
      arch.addCyl(Math.cos(a) * (rOverhang + 0.65), yForum, zC - Math.sin(a) * (rOverhang + 0.65), 0.30, 0.24, yLower - 0.50, 8, COL.white, COL.white, COL.white, true);
    }
    const lowerRailPts = [];
    for (let i = 0; i <= 18; i++) {
      const a = 0.10 * Math.PI + (0.80 * Math.PI) * (i / 18);
      lowerRailPts.push({ x: Math.cos(a) * (rOverhang + 0.20), z: zC - Math.sin(a) * (rOverhang + 0.20) });
    }
    for (let i = 0; i < lowerRailPts.length - 1; i++) {
      const p0 = lowerRailPts[i], p1 = lowerRailPts[i + 1];
      clear.addQuad(p0.x, yLower, p0.z, p1.x, yLower, p1.z, p1.x, yLower + 1.1, p1.z, p0.x, yLower + 1.1, p0.z, COL.white);
      const dx = p1.x - p0.x, dz = p1.z - p0.z;
      fins.add((p0.x + p1.x) * 0.5, yLower + 1.1, (p0.z + p1.z) * 0.5, 0.07, 0.06, Math.hypot(dx, dz), Math.atan2(dx, dz), COL.metal);
    }

    const wingSteps = 12;
    for (const side of [0, 1]) {
      for (let s = 0; s < wingSteps; s++) {
        const f0 = s / wingSteps;
        const f1 = (s + 1) / wingSteps;
        const a0 = side === 0 ? 0.015 * Math.PI + f0 * 0.085 * Math.PI : 0.985 * Math.PI - f1 * 0.085 * Math.PI;
        const a1 = side === 0 ? 0.015 * Math.PI + f1 * 0.085 * Math.PI : 0.985 * Math.PI - f0 * 0.085 * Math.PI;
        const yStep = yForum + (s + 1) * ((yLower - yForum) / wingSteps);
        addArcWedge(arch, 0, zC, rOverhang, rSeats0 + 1.0, a0, a1, 2, yForum, yStep, COL.warmWhite, COL.plaza, COL.plinth);
      }
    }

    // ---------- 3. STEPPED SEATING BOWL ----------
    addArcWedge(arch, 0, zC, rSeats1, rPromOut, 0.01 * Math.PI, 0.99 * Math.PI, 28, yForum, yRim, COL.coolStone, COL.plaza, COL.plinth);
    for (const aWing of [0.01 * Math.PI, 0.99 * Math.PI]) {
      const ca = Math.cos(aWing), sa = -Math.sin(aWing);
      for (let t = 0; t < tierCount; t++) {
        const r0 = rSeats0 + t * tierDepth;
        const r1 = r0 + tierDepth + 0.1;
        const yt = yLower + (t + 1) * tierRise;
        const rm = (r0 + r1) * 0.5;
        arch.addBox(ca * rm, (yForum + yt) * 0.5, zC + sa * rm, r1 - r0, yt - yForum, 0.95, COL.warmWhite, COL.white, COL.plinth);
      }
    }
    for (let i = 1; i < 36; i++) {
      const a = 0.03 * Math.PI + (0.94 * Math.PI) * (i / 36);
      const rF = rPromOut + 0.36;
      const rotY = Math.atan2(Math.cos(a), -Math.sin(a));
      fins.add(Math.cos(a) * rF, (yForum + yRim) * 0.5, zC - Math.sin(a) * rF, 0.16, yRim - yForum - 0.4, 0.72, rotY, COL.fin);
    }

    const aisleAngles = [0.15 * Math.PI, 0.33 * Math.PI, 0.50 * Math.PI, 0.67 * Math.PI, 0.85 * Math.PI];
    const bowlStartA = 0.02 * Math.PI;
    const bowlEndA   = 0.98 * Math.PI;

    for (let t = 0; t < tierCount; t++) {
      const rIn = rSeats0 + t * tierDepth;
      const rOut = rIn + tierDepth;
      const yBot = yLower + t * tierRise;
      const yTop = yBot + tierRise;
      const aisleHalfA = 1.05 / ((rIn + rOut) * 0.5);

      addArcWedge(arch, 0, zC, rIn, rOut + 0.06, bowlStartA, bowlEndA, 28, yLower - 0.48, yTop, COL.white, COL.plaza, COL.warmWhite);

      const segBounds = [bowlStartA];
      for (const aa of aisleAngles) segBounds.push(aa - aisleHalfA, aa + aisleHalfA);
      segBounds.push(bowlEndA);

      for (let w = 0; w < segBounds.length; w += 2) {
        const wa0 = segBounds[w];
        const wa1 = segBounds[w + 1];
        if (wa1 - wa0 < 0.02) continue;
        const wedgeIdx = w >> 1;
        const isPlantedTier = (t === 3 || t === 8) && (wedgeIdx === 1 || wedgeIdx === 4);

        if (isPlantedTier) {
          addArcWedge(arch, 0, zC, rIn + 0.16, rOut - 0.16, wa0 + 0.008, wa1 - 0.008, 6, yTop, yTop + 0.34, COL.planter, COL.soil, COL.planter);
          const rMid = (rIn + rOut) * 0.5;
          const arcLen = (wa1 - wa0) * rMid;
          const nShrub = Math.max(2, Math.floor(arcLen / 1.9));
          for (let s = 0; s < nShrub; s++) {
            const sa = wa0 + (wa1 - wa0) * ((s + 0.5) / nShrub);
            plantTree(green, Math.cos(sa) * rMid, yTop + 0.32, zC - Math.sin(sa) * rMid, 0.52, 0.42, rng, {
              kind: 'shrub',
              freeH: Infinity,
              freeR: 0.96,
              margin: 0.5,
              building: 'CouncilAmphitheatre',
            });
          }
        } else {
          addArcWedge(arch, 0, zC, rIn + 0.08, rIn + 0.68, wa0 + 0.006, wa1 - 0.006, 6, yTop, yTop + 0.16, COL.timberDark, COL.timber, COL.timberDark);
        }
      }

      for (const aa of aisleAngles) {
        addArcWedge(arch, 0, zC, rIn, rIn + tierDepth * 0.52, aa - aisleHalfA, aa + aisleHalfA, 1, yBot, yBot + tierRise * 0.5, COL.warmWhite, COL.white, COL.warmWhite);
      }
    }

    // ---------- 4. TOP RIM PROMENADE ----------
    const lanternR = 6.2;
    const lanternZ = zC - (rSeats1 + 3.2);
    arch.addCyl(0, yForum, lanternZ, lanternR + 1.5, lanternR + 1.5, yRim, 20, COL.coolStone, COL.plaza, COL.plinth);

    const rimArcs = [
      [0.015 * Math.PI, 0.415 * Math.PI],
      [0.585 * Math.PI, 0.985 * Math.PI],
    ];
    for (const [ra0, ra1] of rimArcs) {
      const segs = 12;
      for (let i = 0; i < segs; i++) {
        const a0 = ra0 + (ra1 - ra0) * (i / segs);
        const a1 = ra0 + (ra1 - ra0) * ((i + 1) / segs);
        const p0 = { x: Math.cos(a0) * (rPromOut - 0.25), z: zC - Math.sin(a0) * (rPromOut - 0.25) };
        const p1 = { x: Math.cos(a1) * (rPromOut - 0.25), z: zC - Math.sin(a1) * (rPromOut - 0.25) };
        clear.addQuad(p0.x, yRim, p0.z, p1.x, yRim, p1.z, p1.x, yRim + 1.15, p1.z, p0.x, yRim + 1.15, p0.z, COL.white);
        const dx = p1.x - p0.x, dz = p1.z - p0.z;
        fins.add((p0.x + p1.x) * 0.5, yRim + 1.15, (p0.z + p1.z) * 0.5, 0.08, 0.06, Math.hypot(dx, dz), Math.atan2(dx, dz), COL.metal);
      }
    }

    const rimObstacles = [
      { name: 'lanternDrum', type: 'wall', y0: yRim, y1: yRim + 10, poly: makePoly(16, lanternR + 1.4, lanternR + 1.4, 0, 0, lanternZ) },
    ];
    const treeAngles = [
      0.09 * Math.PI, 0.19 * Math.PI, 0.29 * Math.PI, 0.38 * Math.PI,
      0.62 * Math.PI, 0.71 * Math.PI, 0.81 * Math.PI, 0.91 * Math.PI,
    ];
    const rTree = rSeats1 + 2.8;
    for (let i = 0; i < treeAngles.length; i++) {
      const a = treeAngles[i];
      const tx = Math.cos(a) * rTree;
      const tz = zC - Math.sin(a) * rTree;
      arch.addCyl(tx, yRim, tz, 1.55, 1.48, yRim + 0.58, 10, COL.planter, COL.soil, COL.planter);
      green.addCyl(tx, yRim + 0.52, tz, 1.38, 1.38, yRim + 0.62, 8, COL.soil, COL.green2, COL.soil);
      plantTree(green, tx, yRim + 0.60, tz, 4.4 + (i % 2) * 0.8, 1.75, rng, {
        freeH: Infinity,
        freeR: 2.35,
        margin: 0.5,
        building: 'CouncilAmphitheatre',
        obstacles: rimObstacles,
      });
    }

    // ---------- 5. THE LANTERN ----------
    const lanternH = 8.0;
    const yLanBase = yRim;
    const yLanRoof = yLanBase + lanternH - 0.42;
    const rDrum = 5.35;
    const rFins = 5.85;
    const rRoof = 7.35;

    arch.addCyl(0, yLanBase, lanternZ, rFins + 0.35, rFins + 0.35, yLanBase + 0.14, 24, COL.white, COL.timber, COL.white);

    const drumSegs = 28;
    const entryHalfA = 0.135 * Math.PI;
    const aEntryStart = 1.5 * Math.PI - entryHalfA;
    const aEntryEnd   = 1.5 * Math.PI + entryHalfA;
    addArcWedge(lantern, 0, lanternZ, rDrum - 0.18, rDrum, aEntryEnd, aEntryStart + Math.PI * 2, drumSegs, yLanBase + 0.14, yLanRoof - 0.12, COL.white, COL.white, COL.white, 0.25);

    addArcWedge(lantern, 0, lanternZ, rFins - 0.12, rFins + 0.32, 0, Math.PI * 2, 32, yLanRoof - 0.30, yLanRoof, COL.white, COL.white, COL.white, 0.75);

    const finCount = 32;
    for (let i = 0; i < finCount; i++) {
      const a = (i / finCount) * Math.PI * 2;
      if (a > aEntryStart && a < aEntryEnd) continue;
      const fx = Math.cos(a) * rFins;
      const fz = lanternZ - Math.sin(a) * rFins;
      const rotY = Math.atan2(Math.cos(a), -Math.sin(a));
      const finCol = i % 2 === 0 ? COL.timber : COL.fin;
      fins.add(fx, yLanBase + 0.14 + (yLanRoof - yLanBase - 0.44) * 0.5, fz, 0.13, yLanRoof - yLanBase - 0.44, 0.42, rotY, finCol);
    }
    addArcWedge(arch, 0, lanternZ, rFins - 0.10, rFins + 0.12, aEntryEnd, aEntryStart + Math.PI * 2, 24, yLanBase + 3.6, yLanBase + 3.78, COL.timber, COL.timber, COL.timberDark);

    arch.addCyl(0, yLanRoof, lanternZ, rRoof, rRoof - 0.25, yLanRoof + 0.42, 32, COL.white, COL.coolStone, COL.timber);
    arch.addCyl(0, yLanRoof + 0.42, lanternZ, rDrum * 0.72, rDrum * 0.65, yLanRoof + 0.62, 20, COL.warmWhite, COL.warmWhite, COL.warmWhite);

    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    addMeshFromBucket(group, lantern, matLantern, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // ---------- 6. FAR LOD ----------
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farL = new GeoBucket(false);
    farB.addPolyPrism(plinthPts, -PLINTH_D, yForum, COL.plinth, COL.plaza, COL.plinth);
    addArcWedge(farB, 0, zC, rGlass - 0.4, rGlass, aCh0, aCh1, 12, yForum, yLower - 0.4, COL.farGlassCol, COL.farGlassCol, COL.farGlassCol);
    addArcWedge(farB, 0, zC, rOverhang, rSeats0, aCh0, aCh1, 12, yLower - 0.5, yLower, COL.white, COL.plaza, COL.timber);
    for (let s = 0; s < 4; s++) {
      const r0 = rSeats0 + (s / 4) * (rSeats1 - rSeats0);
      const r1 = rSeats0 + ((s + 1) / 4) * (rSeats1 - rSeats0);
      const yt = yLower + ((s + 1) / 4) * (yRim - yLower);
      const cTop = s === 1 || s === 2 ? COL.timber : COL.plaza;
      addArcWedge(farB, 0, zC, r0, r1, bowlStartA, bowlEndA, 14, yForum, yt, COL.white, cTop, COL.plinth);
    }
    addArcWedge(farB, 0, zC, rSeats1, rPromOut, bowlStartA, bowlEndA, 14, yForum, yRim, COL.coolStone, COL.plaza, COL.plinth);
    for (let i = 0; i < treeAngles.length; i += 2) {
      const a = treeAngles[i];
      farB.addCyl(Math.cos(a) * rTree, yRim, zC - Math.sin(a) * rTree, 1.8, 1.4, yRim + 4.4, 6, COL.green1, COL.green2, COL.planter);
    }
    farB.addCyl(0, yForum, lanternZ, lanternR + 1.4, lanternR + 1.4, yRim, 12, COL.coolStone, COL.plaza, COL.plinth);
    farB.addCyl(0, yLanRoof, lanternZ, rRoof, rRoof - 0.25, yLanRoof + 0.45, 16, COL.white, COL.coolStone, COL.timber);
    addArcWedge(farL, 0, lanternZ, rDrum - 0.2, rDrum, 0, Math.PI * 2, 16, yLanBase + 0.15, yLanRoof - 0.15, COL.white, COL.white, COL.white, 0.25);
    addArcWedge(farL, 0, lanternZ, rFins - 0.1, rFins + 0.35, 0, Math.PI * 2, 16, yLanRoof - 0.35, yLanRoof, COL.white, COL.white, COL.white, 0.75);
    addMeshFromBucket(farGroup, farB, matFar);
    addMeshFromBucket(farGroup, farL, matLantern, false, false);

    return finalizeBuilding(
      group, farGroup,
      'Open-air civic amphitheatre: 12 stone-and-timber seating tiers above a curved glass council chamber, crowned by a warm glowing circular lantern.',
      650
    );
  }

  // ============================================================================
  // 3. CENTRAL LIFT HUB (8 glass shafts, framed cars + animated hoist cables + machine heads)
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

    const plazaOuter = makePoly(32, 70, 70);
    const plazaInner = makePoly(32, 26.2, 26.2);
    arch.addPolyRing(plazaOuter, makePoly(32, 66, 66), -PLINTH_D, 0.0, COL.plinth, COL.plaza, COL.plinth);
    arch.addPolyRing(plazaOuter, plazaInner, -0.8, 0.25, COL.plinth, COL.plaza, COL.plinth);
    arch.addPolyRing(makePoly(32, 46, 46), makePoly(32, 43.5, 43.5), 0.25, 0.34, COL.plazaDark, COL.plazaDark, COL.plazaDark);
    arch.addPolyRing(makePoly(32, 27.6, 27.6), plazaInner, 0.25, 0.72, COL.white, COL.warmWhite, COL.white);
    addGlassBalustrade(clear, fins, makePoly(24, 26.6, 26.6), 0.72, 1.1);

    // 8 plaza planting islands aligned at i*45° (22.5° clear of every mast & backstay cable!)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bx = Math.cos(a) * 54, bz = -Math.sin(a) * 54;
      const rotY = a + Math.PI * 0.5;
      const tx = -Math.sin(a), tz = -Math.cos(a);
      arch.addCyl(bx, 0.25, bz, 6.4, 6.2, 0.90, 10, COL.planter, COL.soil, COL.planter);
      green.addCyl(bx, 0.82, bz, 5.7, 5.7, 1.00, 10, COL.soil, COL.green2, COL.soil);
      plantTree(green, bx + tx * 2.0, 0.98, bz + tz * 2.0, 5.6 + rng() * 1.4, 2.3, rng, {
        freeH: Infinity,
        freeR: 3.4,
        building: 'CentralLiftHub',
      });
      plantTree(green, bx - tx * 1.9, 0.98, bz - tz * 1.9, 4.4 + rng() * 1.2, 1.9, rng, {
        freeH: Infinity,
        freeR: 3.4,
        building: 'CentralLiftHub',
      });
      const sx = Math.cos(a) * 38.5, sz = -Math.sin(a) * 38.5;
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

      arch.addCyl(sx, aboveH + 0.1, sz, 2.2, 1.9, aboveH + 1.55, 10, COL.metal, COL.white, COL.metalMid);
      arch.addCyl(sx, aboveH + 1.55, sz, 1.2, 0.9, aboveH + 2.2, 8, COL.metalMid, COL.metal, COL.metalMid);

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

    arch.addPolyPrism(makePoly(24, 34, 34), belowY - 2.6, belowY, COL.plinth, COL.plaza, COL.plinth);
    arch.addPolyRing(makePoly(24, 33.2, 33.2), makePoly(24, 14.0, 14.0), belowY, belowY + 0.35, COL.warmWhite, COL.timber, COL.warmWhite);
    arch.addCyl(0, belowY, 0, 7.5, 6.2, belowY + 1.4, 16, COL.planter, COL.soil, COL.planter);
    green.addCyl(0, belowY + 1.32, 0, 6.0, 6.0, belowY + 1.48, 12, COL.soil, COL.green2, COL.soil);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const rx = Math.cos(a) * 26.8, rz = -Math.sin(a) * 26.8;
      arch.addTube(rx, belowY, rz, rx, 0.2, rz, 0.45, 0.45, 6, COL.metal);
    }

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

    const carInst = new THREE.InstancedMesh(liftCarGeo, matCarCabin, 8);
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

    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);
    group.add(carInst);
    group.add(cableInst);

    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farG = new GeoBucket();
    farB.addPolyRing(makePoly(24, 70, 70), makePoly(24, 26, 26), -PLINTH_D, 0.3, COL.plinth, COL.plaza, COL.plinth);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ma = ((i + 0.5) / 8) * Math.PI * 2;
      farB.addCyl(Math.cos(a) * 54, 0.3, -Math.sin(a) * 54, 6.0, 5.4, 3.8, 7, COL.green1, COL.green2, COL.planter);
      const sx = Math.cos(a) * shaftR, sz = -Math.sin(a) * shaftR;
      farG.addCyl(sx, belowY, sz, 2.8, 2.8, aboveH, 6, COL.white, COL.white, COL.white, true);
      farB.addCyl(sx, aboveH, sz, 2.0, 1.6, aboveH + 2.0, 6, COL.metal, COL.white, COL.metal);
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
    const obstacles = [];

    const arch = new GeoBucket();
    const glass = new GeoBucket(false);
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const glow = new GeoBucket();
    const fins = new InstCollector();

    const basePts = makeChamferRect(78, 54, 6);
    addPlinth(arch, basePts, 0.5);

    const f1Pts = makeChamferRect(74, 48, 5.5, 0, -1.5);
    addActiveGroundFloor(arch, glass, fins, green, f1Pts, 0.5, 4.8, rng, 31, 'MainHospital', obstacles);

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
    obstacles.push({ name: 'tier2Wall', type: 'wall', y0: yT2, y1: yT2 + FLOOR_H * 3, poly: makeChamferRect(60.2, 36.2, 4.5, 0, -7.2) });

    // Healing garden terrace 1: trees clear of Tier 2 wall, pergola & south rail via plantTree()
    arch.addBox(0, yT2 + 0.30, 15.8, 65, 0.60, 10.6, COL.planter, COL.soil, COL.planter);
    green.addBox(0, yT2 + 0.56, 15.8, 63, 0.18, 9.8, COL.soil, COL.green2, COL.soil);
    arch.addBox(0, yT2 + 0.24, 12.6, 58, 0.36, 2.8, COL.timber, COL.timber, COL.timberDark);
    const t1Bound = makeChamferRect(72.4, 46.4, 5.5, 0, -2.0);
    const t1Obs = obstacles.concat([{ name: 't1Rail', type: 'keepInside', y0: yT2, y1: yT2 + 15, poly: t1Bound }]);
    addBalconyRail(fins, makeChamferRect(73.2, 47.2, 5.5, 0, -2.0), yT2, 1.1, 3.2);
    for (let x = -26; x <= 26; x += 6.5) {
      plantTree(green, x, yT2 + 0.64, 17.8, 4.5 + rng() * 1.2, 1.9, rng, {
        freeH: Infinity,
        freeR: 2.9, // clear of pergola (z=14.6) & south rail (z=21.2)
        building: 'MainHospital',
        obstacles: t1Obs,
      });
      plantTree(green, x + 2.6, yT2 + 0.64, 15.8, 0.9, 0.78, rng, {
        kind: 'shrub',
        freeH: Infinity,
        freeR: 1.5,
        building: 'MainHospital',
        obstacles: t1Obs,
      });
      fins.add(x, yT2 + 2.85, 12.6, 0.26, 0.34, 4.0, 0, COL.timber);
    }

    // Tier 3: Floors 8–10
    const yT3 = yT2 + FLOOR_H * 3;
    const t3Pts = makeChamferRect(44, 24, 3.8, 0, -11.5);
    addGlassBand(glass, t3Pts, yT3, yT3 + FLOOR_H * 3, 4.0, 107);
    addFloorSlabStack(arch, t3Pts, yT3, 3, FLOOR_H, 0.42, 1.0);
    addFinArray(fins, t3Pts, yT3, yT3 + FLOOR_H * 3, 1.9, 0.85, 0.14, COL.finWarm);
    obstacles.push({ name: 'tier3Wall', type: 'wall', y0: yT3, y1: yT3 + FLOOR_H * 3, poly: makeChamferRect(46.2, 26.2, 3.8, 0, -11.5) });

    // Healing garden terrace 2
    arch.addBox(0, yT3 + 0.30, 5.6, 51, 0.60, 7.2, COL.planter, COL.soil, COL.planter);
    green.addBox(0, yT3 + 0.56, 5.6, 49, 0.18, 6.4, COL.soil, COL.green1, COL.soil);
    const t2Bound = makeChamferRect(58.4, 34.4, 4.5, 0, -7.2);
    const t2Obs = obstacles.concat([{ name: 't2Rail', type: 'keepInside', y0: yT3, y1: yT3 + 15, poly: t2Bound }]);
    addBalconyRail(fins, makeChamferRect(59, 35, 4.5, 0, -7.2), yT3, 1.1, 3.2);
    for (let x = -20; x <= 20; x += 6.6) {
      plantTree(green, x, yT3 + 0.64, 5.8, 4.0 + rng() * 1.1, 1.75, rng, {
        freeH: Infinity,
        freeR: 3.2,
        building: 'MainHospital',
        obstacles: t2Obs,
      });
    }

    // ROOF: Cantilevered circular medical drone landing pad + transfer vestibule + clear roof garden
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

    const vestX = -5.5, vestZ = -11.5;
    arch.addBox(vestX, yRoof + 3.4, vestZ, 11.0, 0.36, 9, COL.white, COL.warmWhite, COL.timber);
    clear.addBox(vestX, yRoof + 1.7, vestZ, 10.2, 3.2, 7.8, COL.white);
    const roofObs = [
      { name: 'roofVestibule', type: 'wall', y0: yRoof, y1: yRoof + 4.0, poly: makeChamferRect(11.4, 9.4, 0, vestX, vestZ) },
      { name: 'roofParapet', type: 'keepInside', y0: yRoof, y1: yRoof + 15, poly: makeChamferRect(43.2, 23.2, 3.8, 0, -11.5) },
    ];
    arch.addBox(-16.5, yRoof + 0.30, -11.5, 8.6, 0.60, 16.4, COL.planter, COL.soil, COL.planter);
    green.addBox(-16.5, yRoof + 0.56, -11.5, 7.8, 0.16, 15.4, COL.soil, COL.green2, COL.soil);
    plantTree(green, -16.6, yRoof + 0.62, -15.5, 3.8, 1.65, rng, { freeH: Infinity, freeR: 3.4, building: 'MainHospital', obstacles: roofObs });
    plantTree(green, -16.2, yRoof + 0.62,  -7.5, 3.4, 1.50, rng, { freeH: Infinity, freeR: 3.4, building: 'MainHospital', obstacles: roofObs });

    glow.addBox(0, 4.75, 22.8, 18, 0.24, 0.32, COL.white);

    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    addMeshFromBucket(group, glow, matWarmGlow, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farG = new GeoBucket(false);
    farB.addPolyPrism(basePts, -PLINTH_D, 0.5, COL.plinth, COL.plaza, COL.plinth);
    addGlassBand(farG, t1Pts, 0.5, yT2, 4.0, 71);
    farB.addPolyPrism(insetPoly(t1Pts, -1.1), yT2 - 0.5, yT2 + 0.2, COL.sandStone, COL.warmWhite, COL.timber);
    farB.addBox(0, yT2 + 1.3, 15.8, 63, 2.2, 9.8, COL.green1, COL.green2, COL.planter);
    addGlassBand(farG, t2Pts, yT2, yT3, 4.0, 89);
    farB.addPolyPrism(insetPoly(t2Pts, -1.0), yT3 - 0.5, yT3 + 0.2, COL.sandStone, COL.warmWhite, COL.timber);
    farB.addBox(0, yT3 + 1.2, 5.6, 49, 2.0, 6.4, COL.green1, COL.green2, COL.planter);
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
  function spine(h = 1100) {
    const rng = mulberry32(mixSeed(seed, 505));
    const group = new THREE.Group();
    group.name = 'TheSpine';
    const H = Math.max(200, h);

    // Proportions scaled cleanly from H (supports 600–1300 m)
    const hubR = Math.min(38, Math.max(26, H * 0.030));      // 66 m across at H=1100
    // (Claude r41b) 6 BIG fans hung below the hub so they read from kilometres away
    const yFan = H - 62;
    const fanCount = 6;
    const fanR = Math.min(13, Math.max(7.5, hubR * 0.32));   // ~21 m diameter at H=1100
    const rFanRing = hubR * 0.9;                             // ~30 m ring radius
    const domeY = (r) => H + 0.20 - (r * r) / 2500;          // gentle dome crown curvature

    const arch = new GeoBucket();
    const glass = new GeoBucket(false);
    const fins = new InstCollector();

    const legAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
    // Strong, load-bearing taper: never spindly near the dome hub
    const chordR = (y) => {
      const t = Math.min(1, Math.max(0, y / H));
      return 15.8 * (1 - 0.35 * Math.pow(t, 0.85));
    };
    const railR = (y) => chordR(y) * 0.5 + 0.78;

    // Collect night-glow & heartbeat instances (indices 0..pulseCount-1 animate; rest are static emissive markers)
    const glowStatic = [];
    const pulseColorBright = new THREE.Color(0xffe09a);
    const pulseColorSoft   = new THREE.Color(0xd99b4a);
    // (Claude r41b) Read-at-a-glance materials: steel structure, black power, silver air ducts, blue water
    const STEEL = new THREE.Color(0x646d76), STEEL_LT = new THREE.Color(0x8a939b);
    const POWER = new THREE.Color(0x151618), WATER = new THREE.Color(0x2c72bd);
    const DUCT = new THREE.Color(0xc9cdd1), DUCT_BAND = new THREE.Color(0x8f969d);
    const yPlenum = yFan + 1.2;
    const yWater = yPlenum - 2.4;
    function addMistCone(bucket, cx, cy, cz, ax, ay, az, r0, r1, L, segs) {
      let ux = az, uz = -ax; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
      const vx = ay * uz, vy = az * ux - ax * uz, vz = -ay * ux;
      for (const [k0, k1, kl] of [[1, 1, 1], [0.55, 0.6, 0.75]]) {
        const a0 = r0 * k0, a1 = r1 * k1, l = L * kl;
        for (let i = 0; i < segs; i++) {
          const t0 = (i / segs) * Math.PI * 2, t1 = ((i + 1) / segs) * Math.PI * 2;
          const d0x = ux * Math.cos(t0) + vx * Math.sin(t0), d0y = vy * Math.sin(t0), d0z = uz * Math.cos(t0) + vz * Math.sin(t0);
          const d1x = ux * Math.cos(t1) + vx * Math.sin(t1), d1y = vy * Math.sin(t1), d1z = uz * Math.cos(t1) + vz * Math.sin(t1);
          const ex = cx + ax * l, ey = cy + ay * l, ez = cz + az * l;
          bucket.addQuad(cx + d0x * a0, cy + d0y * a0, cz + d0z * a0, cx + d1x * a0, cy + d1y * a0, cz + d1z * a0,
            ex + d1x * a1, ey + d1y * a1, ez + d1z * a1, ex + d0x * a1, ey + d0y * a1, ez + d0z * a1,
            COL.white, (i / segs) * 4, 0, ((i + 1) / segs) * 4, 1);
        }
      }
    }

    // =========================================================================
    // 1. BASE: OPEN CUTAWAY SHAFT + GLAZED ENGINEERING HALL + TRIPOD FEET
    // =========================================================================
    const shaftR = 8.4;
    const shaftBot = -24.0;
    const plinthOuter = makePoly(24, 27.5, 27.5);
    const shaftInner = makePoly(24, shaftR, shaftR);

    // Annular plinth with central cutaway opening into decks below
    arch.addPolyRing(plinthOuter, shaftInner, -PLINTH_D, 0.8, COL.plinth, COL.plaza, COL.plinth);
    // Subterranean cutaway shaft walls + dark bottom service deck floor
    arch.addPolyRing(makePoly(24, shaftR + 0.8, shaftR + 0.8), shaftInner, shaftBot, -PLINTH_D, COL.metalDark, COL.plinth, COL.metalDark);
    arch.addPolyPrism(makePoly(24, shaftR + 0.8, shaftR + 0.8), shaftBot - 1.2, shaftBot, COL.frameDark, COL.metalDark, COL.frameDark);
    // Visible underground structural deck rings & radial trunk braces at -6, -12, -18 m
    for (const dy of [-6, -12, -18]) {
      arch.addPolyRing(makePoly(18, shaftR, shaftR), makePoly(18, shaftR - 0.85, shaftR - 0.85), dy - 0.55, dy + 0.15, COL.warmWhite, COL.plaza, COL.metalMid);
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        arch.addTube(Math.cos(a) * 5.2, dy - 0.2, -Math.sin(a) * 5.2, Math.cos(a) * (shaftR - 0.5), dy - 0.2, -Math.sin(a) * (shaftR - 0.5), 0.22, 0.22, 4, COL.metalMid);
      }
    }
    // Crisp parapet curb & guard rail around the cutaway shaft opening
    arch.addPolyRing(makePoly(24, shaftR + 0.55, shaftR + 0.55), shaftInner, 0.8, 1.45, COL.white, COL.warmWhite, COL.white);
    addBalconyRail(fins, makePoly(18, shaftR + 0.28, shaftR + 0.28), 1.45, 0.95, 3.0);

    // 6 soft warm shaft-wall light strips illuminating the plunging trunks inside the cutaway
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      glowStatic.push({
        x: Math.cos(a) * (shaftR - 0.22),
        y: -11.5,
        z: -Math.sin(a) * (shaftR - 0.22),
        sx: 0.28, sy: 18.0, sz: 0.28,
        rotX: 0, rotY: a, rotZ: 0,
        col: pulseColorSoft,
      });
    }

    // Glazed Engineering Hall (horseshoe wrap leaving +Z open as a cutaway viewing bay)
    const hallR = 17.2;
    const hallInnerR = 10.2;
    const hallY0 = 0.8, hallY1 = 12.0;
    const hallSegs = 9;
    const aHallStart = -0.25 * Math.PI; // wraps from +X/-Z around back to -X/+Z; +Z (1.25..1.75 PI) stays open
    const aHallSpan = 1.50 * Math.PI;
    let uHall = 131;
    let prevOut = null, prevIn = null;
    for (let i = 0; i <= hallSegs; i++) {
      const a = aHallStart + (i / hallSegs) * aHallSpan;
      const ca = Math.cos(a), sa = -Math.sin(a);
      const curOut = { x: ca * hallR, z: sa * hallR };
      const curIn  = { x: ca * hallInnerR, z: sa * hallInnerR };
      const curRoofOut = { x: ca * (hallR + 1.6), z: sa * (hallR + 1.6) };
      if (i > 0) {
        uHall = glass.addGlassWall(prevOut, curOut, hallY0, hallY1 - 0.55, 3.8, FLOOR_H, uHall, 0);
        // Shading fins along outer glass hall
        const dx = curOut.x - prevOut.x, dz = curOut.z - prevOut.z;
        const len = Math.hypot(dx, dz);
        const nx = -dz / len, nz = dx / len;
        const fRot = Math.atan2(nx, nz);
        for (let f = 1; f < 3; f++) {
          const t = f / 3;
          fins.add(prevOut.x + dx * t + nx * 0.34, (hallY0 + hallY1 - 0.55) * 0.5, prevOut.z + dz * t + nz * 0.34, 0.14, hallY1 - hallY0 - 0.55, 0.72, fRot, COL.fin);
        }
        // Horseshoe roof canopy (light stone top, warm timber soffit)
        const pOutPrevR = { x: prevOut.x * ((hallR + 1.6) / hallR), z: prevOut.z * ((hallR + 1.6) / hallR) };
        arch.addQuad(pOutPrevR.x, hallY1, pOutPrevR.z, curRoofOut.x, hallY1, curRoofOut.z, curIn.x, hallY1, curIn.z, prevIn.x, hallY1, prevIn.z, COL.warmWhite);
        arch.addQuad(pOutPrevR.x, hallY1 - 0.60, pOutPrevR.z, prevIn.x, hallY1 - 0.60, prevIn.z, curIn.x, hallY1 - 0.60, curIn.z, curRoofOut.x, hallY1 - 0.60, curRoofOut.z, COL.timber);
        arch.addQuad(pOutPrevR.x, hallY1 - 0.60, pOutPrevR.z, curRoofOut.x, hallY1 - 0.60, curRoofOut.z, curRoofOut.x, hallY1, curRoofOut.z, pOutPrevR.x, hallY1, pOutPrevR.z, COL.white);
        arch.addQuad(curIn.x, hallY1 - 0.60, curIn.z, prevIn.x, hallY1 - 0.60, prevIn.z, prevIn.x, hallY1, prevIn.z, curIn.x, hallY1, curIn.z, COL.white);
      }
      if (i === 0) {
        uHall = glass.addGlassWall(curIn, curOut, hallY0, hallY1 - 0.55, 3.8, FLOOR_H, uHall, 0);
      }
      if (i === hallSegs) {
        uHall = glass.addGlassWall(curOut, curIn, hallY0, hallY1 - 0.55, 3.8, FLOOR_H, uHall, 0);
      }
      prevOut = curOut;
      prevIn = curIn;
    }

    // 3 heavy tripod foot buttresses transferring mast load to the plinth deck
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k];
      const footX = Math.cos(a) * 24.0, footZ = -Math.sin(a) * 24.0;
      const hipX = Math.cos(a) * chordR(20), hipZ = -Math.sin(a) * chordR(20);
      arch.addTube(footX, 0.8, footZ, hipX, 20.0, hipZ, 1.60, 1.12, 6, STEEL);
      arch.addBox(footX, 2.0, footZ, 4.8, 3.4, 4.8, COL.plinth, COL.white, COL.plinth);
    }

    // =========================================================================
    // 2. BUNDLED VERTICAL TRUNKS (from cutaway shaft y=-24 up to top plenum)
    // =========================================================================
    // 3 silver AIR DUCTS (3.7 m) with ribbed bands every 12 m, into the plenum ring under the fans
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k] + Math.PI / 3;
      const dx = Math.cos(a) * 3.5, dz = -Math.sin(a) * 3.5;
      arch.addCyl(dx, shaftBot, dz, 1.85, 1.85, yPlenum - 4.0, 8, DUCT, DUCT, DUCT, true);
      for (let y = shaftBot + 6; y < yPlenum - 6; y += 12) {
        arch.addCyl(dx, y, dz, 2.0, 2.0, y + 0.45, 8, DUCT_BAND, DUCT_BAND, DUCT_BAND, true);
      }
    }
    // 3 pairs of thick BLACK POWER cables on the chord side of the bundle
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k];
      const tx = -Math.sin(a), tz = -Math.cos(a);
      for (const off of [-0.75, 0.75]) {
        const px = Math.cos(a) * 5.0 + tx * off, pz = -Math.sin(a) * 5.0 + tz * off;
        arch.addCyl(px, shaftBot, pz, 0.55, 0.55, yPlenum + 1.0, 6, POWER, POWER, POWER, true);
      }
    }
    // 1 BLUE WATER riser up to the misting ring at the fans, white flanges every 30 m
    arch.addCyl(0, shaftBot, -5.4, 0.9, 0.9, yWater + 1.0, 8, WATER, WATER, WATER, true);
    for (let y = shaftBot + 10; y < yWater - 4; y += 30) {
      arch.addCyl(0, y, -5.4, 1.08, 1.08, y + 0.35, 8, COL.white, COL.white, COL.white, true);
    }
    // Steel clamp collars binding each power pair every 24 m (they glow at night: see section 8)
    for (let y = 24; y < yPlenum - 6; y += 24) {
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        fins.add(Math.cos(a) * 5.0, y, -Math.sin(a) * 5.0, 1.5, 0.5, 2.9, a, STEEL_LT);
      }
    }

    // =========================================================================
    // 3. TRIANGULAR TAPERING LATTICE + RACK-AND-PINION RAILS
    // =========================================================================
    const yLatticeTop = H - 28.0;
    const bays = Math.min(48, Math.max(24, Math.round((yLatticeTop - 18) / 24)));
    const bayH = (yLatticeTop - 18) / bays;

    for (let b = 0; b < bays; b++) {
      const y0 = 18 + b * bayH;
      const y1 = y0 + bayH;
      const r0 = chordR(y0), r1 = chordR(y1);
      const rr0 = railR(y0), rr1 = railR(y1);
      const chordRad = 1.12 - (b / bays) * 0.34; // 1.12 m base -> 0.78 m top (strong!)

      for (let k = 0; k < 3; k++) {
        const a0 = legAngles[k];
        const a1 = legAngles[(k + 1) % 3];
        const p0x = Math.cos(a0) * r0, p0z = -Math.sin(a0) * r0;
        const p1x = Math.cos(a0) * r1, p1z = -Math.sin(a0) * r1;
        const q0x = Math.cos(a1) * r0, q0z = -Math.sin(a1) * r0;
        const q1x = Math.cos(a1) * r1, q1z = -Math.sin(a1) * r1;

        arch.addTube(p0x, y0, p0z, p1x, y1, p1z, chordRad, chordRad * 0.99, 6, STEEL);
        arch.addTube(p1x, y1, p1z, q1x, y1, q1z, 0.34, 0.34, 4, STEEL_LT);
        arch.addTube(p0x, y0, p0z, q1x, y1, q1z, 0.26, 0.26, 4, STEEL);
        if (b % 2 === 0) {
          arch.addTube(q0x, y0, q0z, p1x, y1, p1z, 0.24, 0.24, 4, STEEL);
        }
        // Bolted node plate at every chord joint (reads as riveted steel up close)
        fins.add(p1x, y1, p1z, chordRad * 2.6, 0.7, chordRad * 2.6, a0, STEEL_LT);
        if (y0 > yFan - 8) continue; // rails stop below the fan ring

        // Rack-and-pinion maintenance rail track on each face of the triangle
        const fa = a0 + Math.PI / 3;
        const ca = Math.cos(fa), sa = -Math.sin(fa);
        const tx = -Math.sin(fa), tz = -Math.cos(fa);
        for (const off of [-0.62, 0.62]) {
          arch.addTube(
            ca * rr0 + tx * off, y0, sa * rr0 + tz * off,
            ca * rr1 + tx * off, y1, sa * rr1 + tz * off,
            0.14, 0.14, 3, COL.metalMid
          );
        }
        arch.addTube(ca * rr0, y0, sa * rr0, ca * rr1, y1, sa * rr1, 0.20, 0.20, 3, COL.frameDark);
        arch.addTube(ca * (r1 * 0.5), y1, sa * (r1 * 0.5), ca * rr1, y1, sa * rr1, 0.16, 0.16, 3, COL.metal);
      }
    }

    // =========================================================================
    // 4. OUTRIGGER RINGS + GUY CABLES + NIGHT MARKERS
    // =========================================================================
    const ringFracs = [0.18, 0.36, 0.54, 0.72, 0.88];
    for (let i = 0; i < ringFracs.length; i++) {
      const y = H * ringFracs[i];
      const rCore = chordR(y);
      const rOut = rCore + 8.5 - i * 0.65;

      for (let k = 0; k < 6; k++) {
        const a0 = (k / 6) * Math.PI * 2;
        const a1 = ((k + 1) / 6) * Math.PI * 2;
        const vx = Math.cos(a0) * rOut, vz = -Math.sin(a0) * rOut;
        arch.addTube(vx, y, vz, Math.cos(a1) * rOut, y, -Math.sin(a1) * rOut, 0.36, 0.36, 4, STEEL);
        // Warm marker light pip at each hexagonal outrigger vertex
        glowStatic.push({ x: vx, y: y + 0.52, z: vz, sx: 0.85, sy: 0.55, sz: 0.85, rotX: 0, rotY: a0, rotZ: 0, col: pulseColorBright });
      }
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        const ox = Math.cos(a) * rOut, oz = -Math.sin(a) * rOut;
        const ix = Math.cos(a) * rCore, iz = -Math.sin(a) * rCore;
        arch.addTube(ix, y, iz, ox, y, oz, 0.44, 0.28, 4, STEEL_LT);
        arch.addTube(ix, y - 7.5, iz, ox, y, oz, 0.24, 0.20, 4, COL.metalMid);
        fins.add(ox, y, oz, 1.0, 1.0, 1.0, 0, COL.metalMid);
        const yBelow = i === 0 ? 1.8 : H * ringFracs[i - 1];
        const rBelow = i === 0 ? 24.0 : chordR(yBelow) + 8.5 - (i - 1) * 0.65;
        addCable(arch, null, { x: ox, y, z: oz }, { x: Math.cos(a) * rBelow, y: yBelow, z: -Math.sin(a) * rBelow }, 0.16, 0);
      }

      // Open maintenance platforms at two intermediate rings (no offices, no lit rooms)
      if (i === 1 || i === 3) {
        const deckPts = makePoly(12, rCore + 3.6, rCore + 3.6);
        arch.addPolyRing(deckPts, makePoly(12, 6.2, 6.2), y - 0.72, y + 0.15, COL.white, COL.warmWhite, COL.metalMid);
        addBalconyRail(fins, insetPoly(deckPts, 0.25), y + 0.15, 1.05, 3.4);
      }
    }

    // =========================================================================
    // 5. FAN SERVICE DECK, AIR MANIFOLD & 8 SLOW DOME-CIRCULATION FANS
    // =========================================================================
    const topDeckR = chordR(yLatticeTop) + 3.4;
    arch.addPolyRing(makePoly(16, topDeckR, topDeckR), makePoly(16, 6.2, 6.2), yLatticeTop - 1.1, yLatticeTop + 0.2, COL.white, COL.plaza, COL.metalMid);
    addBalconyRail(fins, makePoly(16, topDeckR - 0.25, topDeckR - 0.25), yLatticeTop + 0.2, 1.1, 3.2);

    // (Claude r41b) Silver plenum ring fed by the 3 ducts; steel brackets carry it off the chord nodes
    const plenumR = 14.0;
    const yHubRing = domeY(hubR) - 0.85;
    for (let s2 = 0; s2 < 18; s2++) {
      const a0 = (s2 / 18) * Math.PI * 2, a1 = ((s2 + 1) / 18) * Math.PI * 2;
      arch.addTube(Math.cos(a0) * plenumR, yPlenum, -Math.sin(a0) * plenumR, Math.cos(a1) * plenumR, yPlenum, -Math.sin(a1) * plenumR, 1.75, 1.75, 8, DUCT);
    }
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k] + Math.PI / 3;
      arch.addTube(Math.cos(a) * 3.5, yPlenum - 4.0, -Math.sin(a) * 3.5, Math.cos(a) * plenumR, yPlenum, -Math.sin(a) * plenumR, 1.85, 1.75, 8, DUCT);
      const c = legAngles[k], rc = chordR(yPlenum - 12);
      arch.addTube(Math.cos(c) * rc, yPlenum - 12, -Math.sin(c) * rc, Math.cos(c) * plenumR, yPlenum - 1.6, -Math.sin(c) * plenumR, 0.42, 0.34, 5, STEEL);
    }
    // Blue water ring feeding a misting nozzle ring on every fan
    const waterR = 18.0;
    for (let s2 = 0; s2 < 24; s2++) {
      const a0 = (s2 / 24) * Math.PI * 2, a1 = ((s2 + 1) / 24) * Math.PI * 2;
      arch.addTube(Math.cos(a0) * waterR, yWater, -Math.sin(a0) * waterR, Math.cos(a1) * waterR, yWater, -Math.sin(a1) * waterR, 0.5, 0.5, 6, WATER);
    }
    arch.addTube(0, yWater + 1.0, -5.4, 0, yWater, -waterR, 0.9, 0.5, 6, WATER);

    const fanConfigs = [];
    const fanGeo = buildFanRotorGeometry();
    const fanInst = new THREE.InstancedMesh(fanGeo, matMetal, fanCount);
    const fanTilt = -0.38; // tilted out and down: pushes the misted breeze over the city
    const cosT = Math.cos(fanTilt), sinT = Math.sin(fanTilt);
    const tmpAxis = new THREE.Vector3();
    const tmpU = new THREE.Vector3();
    const tmpV = new THREE.Vector3();
    const tmpZ = new THREE.Vector3(0, 0, 1);
    const tmpUp = new THREE.Vector3(0, 1, 0);
    const mist = new GeoBucket(false);
    const mistL = 90;

    for (let fi = 0; fi < fanCount; fi++) {
      const fa = (fi / fanCount) * Math.PI * 2 + Math.PI / 6;
      const ca = Math.cos(fa), sa = -Math.sin(fa);
      const fcx = ca * rFanRing, fcy = yFan, fcz = sa * rFanRing;

      tmpAxis.set(ca * cosT, sinT, sa * cosT).normalize();
      tmpU.crossVectors(tmpUp, tmpAxis).normalize();
      tmpV.crossVectors(tmpAxis, tmpU).normalize();

      const rIn = fanR + 0.2, rOut = fanR + 1.1, halfD = 2.2;
      // Silver air feeder from the plenum ring into the back of the shroud
      arch.addTube(ca * (plenumR + 1.2), yPlenum, sa * (plenumR + 1.2),
        fcx - tmpAxis.x * (halfD + 0.6), fcy - tmpAxis.y * (halfD + 0.6), fcz - tmpAxis.z * (halfD + 0.6), 1.55, 2.6, 8, DUCT);

      // Steel fan shroud (16 segments)
      const shroudSegs = 16;
      for (let s2 = 0; s2 < shroudSegs; s2++) {
        const th0 = (s2 / shroudSegs) * Math.PI * 2, th1 = ((s2 + 1) / shroudSegs) * Math.PI * 2;
        const c0 = Math.cos(th0), s0 = Math.sin(th0), c1 = Math.cos(th1), s1 = Math.sin(th1);
        const d0x = tmpU.x * c0 + tmpV.x * s0, d0y = tmpU.y * c0 + tmpV.y * s0, d0z = tmpU.z * c0 + tmpV.z * s0;
        const d1x = tmpU.x * c1 + tmpV.x * s1, d1y = tmpU.y * c1 + tmpV.y * s1, d1z = tmpU.z * c1 + tmpV.z * s1;
        const P = (d, r, sgn) => [fcx + d[0] * r + tmpAxis.x * halfD * sgn, fcy + d[1] * r + tmpAxis.y * halfD * sgn, fcz + d[2] * r + tmpAxis.z * halfD * sgn];
        const D0 = [d0x, d0y, d0z], D1 = [d1x, d1y, d1z];
        const bo0 = P(D0, rOut, -1), bo1 = P(D1, rOut, -1), fo1 = P(D1, rOut, 1), fo0 = P(D0, rOut, 1);
        const bi0 = P(D0, rIn, -1), bi1 = P(D1, rIn, -1), fi1 = P(D1, rIn, 1), fi0 = P(D0, rIn, 1);
        arch.addQuad(...bo0, ...bo1, ...fo1, ...fo0, STEEL_LT);
        arch.addQuad(...fi0, ...fi1, ...bi1, ...bi0, STEEL);
        arch.addQuad(...fo0, ...fo1, ...fi1, ...fi0, COL.white);
        arch.addQuad(...bi0, ...bi1, ...bo1, ...bo0, STEEL);
        // Night: a ring of warm pips around each fan's front rim (reads from far away)
        if (s2 % 2 === 0) {
          const g = P(D0, rOut + 0.1, 1.02);
          glowStatic.push({ x: g[0], y: g[1], z: g[2], sx: 1.1, sy: 1.1, sz: 1.1, rotX: 0, rotY: fa, rotZ: 0, col: pulseColorBright });
        }
      }

      // 3 stator struts holding the motor nacelle
      for (let st = 0; st < 3; st++) {
        const sa2 = (st / 3) * Math.PI * 2;
        const dx = tmpU.x * Math.cos(sa2) + tmpV.x * Math.sin(sa2);
        const dy = tmpU.y * Math.cos(sa2) + tmpV.y * Math.sin(sa2);
        const dz = tmpU.z * Math.cos(sa2) + tmpV.z * Math.sin(sa2);
        arch.addTube(fcx - tmpAxis.x * 0.9, fcy - tmpAxis.y * 0.9, fcz - tmpAxis.z * 0.9,
          fcx + dx * rIn - tmpAxis.x * 0.9, fcy + dy * rIn - tmpAxis.y * 0.9, fcz + dz * rIn - tmpAxis.z * 0.9, 0.3, 0.22, 4, STEEL);
      }
      // Two steel hangers: the fans hang from the crown hub ring
      for (const sg of [-1, 1]) {
        const ha = fa + sg * 0.16;
        arch.addTube(fcx + tmpU.x * rOut * sg * 0.7 + tmpV.x * rOut * 0.7, fcy + tmpV.y * rOut * 0.7, fcz + tmpU.z * rOut * sg * 0.7 + tmpV.z * rOut * 0.7,
          Math.cos(ha) * (hubR - 0.6), yHubRing, -Math.sin(ha) * (hubR - 0.6), 0.34, 0.26, 5, STEEL);
      }

      // Blue misting ring on the fan's front face + white nozzles; branch from the water ring
      const nC = [fcx + tmpAxis.x * (halfD + 0.3), fcy + tmpAxis.y * (halfD + 0.3), fcz + tmpAxis.z * (halfD + 0.3)];
      const nR = rOut - 0.35, nSegs = 16;
      for (let s2 = 0; s2 < nSegs; s2++) {
        const t0 = (s2 / nSegs) * Math.PI * 2, t1 = ((s2 + 1) / nSegs) * Math.PI * 2;
        const q = (t) => [nC[0] + (tmpU.x * Math.cos(t) + tmpV.x * Math.sin(t)) * nR, nC[1] + (tmpU.y * Math.cos(t) + tmpV.y * Math.sin(t)) * nR, nC[2] + (tmpU.z * Math.cos(t) + tmpV.z * Math.sin(t)) * nR];
        const a = q(t0), b = q(t1);
        arch.addTube(a[0], a[1], a[2], b[0], b[1], b[2], 0.24, 0.24, 4, WATER);
        fins.add(a[0] + tmpAxis.x * 0.35, a[1] + tmpAxis.y * 0.35, a[2] + tmpAxis.z * 0.35, 0.4, 0.4, 0.4, fa, COL.white);
      }
      arch.addTube(ca * waterR, yWater, sa * waterR, nC[0] - tmpV.x * nR, nC[1] - tmpV.y * nR, nC[2] - tmpV.z * nR, 0.34, 0.28, 5, WATER);

      // The mist plume: water sprayed into the fan's airflow, humidifying the dome
      addMistCone(mist, nC[0] + tmpAxis.x * 0.5, nC[1] + tmpAxis.y * 0.5, nC[2] + tmpAxis.z * 0.5,
        tmpAxis.x, tmpAxis.y, tmpAxis.z, fanR * 0.85, fanR * 2.8, mistL, 16);

      // Soft warm glow strip inside the lower fan housing rim at night
      glowStatic.push({
        x: fcx - tmpV.x * (fanR - 0.15) + tmpAxis.x * 0.65,
        y: fcy - tmpV.y * (fanR - 0.15) + tmpAxis.y * 0.65,
        z: fcz - tmpV.z * (fanR - 0.15) + tmpAxis.z * 0.65,
        sx: fanR * 0.55, sy: 0.4, sz: 0.5,
        rotX: 0, rotY: fa + Math.PI * 0.5, rotZ: 0,
        col: pulseColorSoft,
      });

      const baseQuat = new THREE.Quaternion().setFromUnitVectors(tmpZ, tmpAxis);
      fanConfigs.push({ x: fcx, y: fcy, z: fcz, scale: fanR, baseQuat, speed: 0.32 + (fi % 2) * 0.05, phase: (fi / fanCount) * Math.PI * 2 });
      _dummy.position.set(fcx, fcy, fcz);
      _dummy.quaternion.copy(baseQuat);
      _dummy.scale.set(fanR, fanR, fanR);
      _dummy.updateMatrix();
      fanInst.setMatrixAt(fi, _dummy.matrix);
      fanInst.setColorAt(fi, COL.pureWhite);
    }
    fanInst.instanceMatrix.needsUpdate = true;
    if (fanInst.instanceColor) fanInst.instanceColor.needsUpdate = true;
    fanInst.frustumCulled = false;
    animatedFans.push({ mesh: fanInst, fans: fanConfigs });

    // =========================================================================
    // 6. LIGHT DOME CROWN HUB (umbrella struts pushing UP into the dome glass)
    // =========================================================================
    const hubMidR = hubR * 0.56;
    const apexR = 5.4;
    const yOuterRing = domeY(hubR) - 0.85;
    const yMidRing = domeY(hubMidR) - 0.68;
    const yApexRing = domeY(apexR) - 0.38;

    // Slim pale outer & inner crown rings (24 segments)
    const ringSegs = 24;
    for (let i = 0; i < ringSegs; i++) {
      const a0 = (i / ringSegs) * Math.PI * 2;
      const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
      arch.addTube(
        Math.cos(a0) * hubR, yOuterRing, -Math.sin(a0) * hubR,
        Math.cos(a1) * hubR, yOuterRing, -Math.sin(a1) * hubR,
        0.62, 0.62, 5, STEEL
      );
      arch.addTube(
        Math.cos(a0) * hubMidR, yMidRing, -Math.sin(a0) * hubMidR,
        Math.cos(a1) * hubMidR, yMidRing, -Math.sin(a1) * hubMidR,
        0.46, 0.46, 5, STEEL_LT
      );
    }
    // Central apex cushion cap pressing directly against the dome peak
    arch.addCyl(0, yApexRing - 1.2, 0, apexR + 1.0, apexR, yApexRing + 0.32, 16, COL.white, COL.coolStone, COL.metal);

    // 12 radial umbrella spokes pressing UP into the glass + 12 diagonal upward compression struts
    const spokeCount = 12;
    const rCollar = chordR(yLatticeTop);
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      const ca = Math.cos(a), sa = -Math.sin(a);
      // Upward compression strut from mast load-transfer collar to outer crown ring
      arch.addTube(ca * rCollar, yLatticeTop, sa * rCollar, ca * hubR, yOuterRing - 0.25, sa * hubR, 0.56, 0.34, 5, STEEL);
      // Inner secondary compression strut to mid-ring
      if (i % 2 === 0) {
        arch.addTube(ca * (rCollar * 0.72), yLatticeTop + 4.5, sa * (rCollar * 0.72), ca * hubMidR, yMidRing - 0.20, sa * hubMidR, 0.42, 0.28, 4, STEEL_LT);
      }
      // Upper arched umbrella ribs pressing up along the dome glass contour
      arch.addTube(ca * apexR, yApexRing, sa * apexR, ca * hubMidR, yMidRing, sa * hubMidR, 0.38, 0.34, 4, STEEL);
      arch.addTube(ca * hubMidR, yMidRing, sa * hubMidR, ca * hubR, yOuterRing, sa * hubR, 0.34, 0.26, 4, STEEL);
      // Pale elastomeric bearing pads pressing cleanly up against domeY(r)
      arch.addBox(ca * hubR, domeY(hubR) - 0.34, sa * hubR, 1.4, 0.55, 1.4, COL.coolStone, COL.white, COL.metal);
      arch.addBox(ca * hubMidR, domeY(hubMidR) - 0.28, sa * hubMidR, 1.2, 0.48, 1.2, COL.coolStone, COL.white, COL.metal);
    }

    // 16 warm marker pips around the outer crown hub ring + 8 warm underside hub glow bars
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      glowStatic.push({
        x: Math.cos(a) * (hubR + 0.55),
        y: yOuterRing - 0.15,
        z: -Math.sin(a) * (hubR + 0.55),
        sx: 0.95, sy: 0.55, sz: 0.95,
        rotX: 0, rotY: a, rotZ: 0,
        col: pulseColorBright,
      });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      glowStatic.push({
        x: Math.cos(a) * (hubMidR - 0.6),
        y: yMidRing - 0.85,
        z: -Math.sin(a) * (hubMidR - 0.6),
        sx: 5.2, sy: 0.36, sz: 0.75,
        rotX: 0, rotY: a + Math.PI * 0.5, rotZ: 0,
        col: pulseColorSoft,
      });
    }

    // 2 slim dome-repair jib cranes hung UNDER the crown hub ring (0 deg & 180 deg)
    const craneReach = 36.0;
    for (const dir of [-1, 1]) {
      const baseX = dir * (hubR - 2.6);
      const tipX = baseX + dir * craneReach;
      const yMount = yOuterRing - 0.5;
      const yBoomRoot = yMount - 4.2;
      const yBoomTip = domeY(Math.abs(tipX)) - 2.4;

      // Underslung slewing mast + slim triangular lattice jib boom + suspension tie
      arch.addTube(baseX, yMount, 0, baseX, yBoomRoot - 0.8, 0, 0.58, 0.44, 6, COL.white);
      arch.addTube(baseX, yBoomRoot, 0, tipX, yBoomTip, 0, 0.42, 0.18, 4, COL.white);
      arch.addTube(baseX, yBoomRoot - 1.2, -1.1, tipX, yBoomTip - 0.5, -0.35, 0.24, 0.14, 4, COL.metal);
      arch.addTube(baseX, yBoomRoot - 1.2,  1.1, tipX, yBoomTip - 0.5,  0.35, 0.24, 0.14, 4, COL.metal);
      addCable(arch, null, { x: baseX - dir * 4.5, y: yOuterRing, z: 0 }, { x: tipX, y: yBoomTip, z: 0 }, 0.11, 0);

      // Compact glass-service trolley suspended below boom
      const tx = baseX + dir * (craneReach * 0.68);
      const ty = yBoomRoot + (yBoomTip - yBoomRoot) * 0.68;
      arch.addBox(tx, ty - 2.6, 0, 3.6, 1.8, 2.2, COL.warmWhite, COL.white, COL.timber);
      arch.addTube(tx, ty - 0.2, 0, tx, ty - 1.8, 0, 0.08, 0.08, 4, COL.metalMid);
    }

    // =========================================================================
    // 7. ANIMATED RACK-AND-PINION CLIMBING MAINTENANCE PODS (6 pods)
    // =========================================================================
    const podConfigs = [];
    const podInst = new THREE.InstancedMesh(spinePodGeo, matCarCabin, 6);
    for (let i = 0; i < 6; i++) {
      const a = legAngles[i % 3] + Math.PI / 3;
      const cfg = {
        angle: a,
        phase: (i / 6) * Math.PI * 2,
        speed: 0.075 + (i % 3) * 0.018,
        minY: 22,
        maxY: yFan - 14,
      };
      podConfigs.push(cfg);
      const y = cfg.minY + ((i + 0.5) / 6) * (cfg.maxY - cfg.minY);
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
    podInst.frustumCulled = false;
    animatedPods.push({ mesh: podInst, pods: podConfigs, railR });

    // =========================================================================
    // 8. NIGHT HEARTBEAT PULSES + MARKER LIGHTS (1 shared emissive InstancedMesh)
    // =========================================================================
    // (Claude r41b) Night: the steel collars on the power cables and water riser glow, a slow bright wave climbing up
    const pulseConfigs = [];
    for (let y = 24; y < yPlenum - 6; y += 24) {
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        pulseConfigs.push({ x: Math.cos(a) * 5.0, y, z: -Math.sin(a) * 5.0, rotY: a, sx: 1.75, sz: 3.15, k: (y / H) * Math.PI * 8 + k * 0.5 });
      }
      if (y + 12 < yWater - 2) pulseConfigs.push({ x: 0, y: y + 12, z: -5.4, rotY: Math.PI / 2, sx: 2.3, sz: 2.3, k: ((y + 12) / H) * Math.PI * 8 + 1.7 });
    }
    const pulseCount = pulseConfigs.length;
    const totalGlow = pulseCount + glowStatic.length;
    const pulseInst = new THREE.InstancedMesh(unitBoxGeo, matSpineGlow, totalGlow);
    for (let i = 0; i < pulseCount; i++) {
      const p = pulseConfigs[i];
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(0, p.rotY, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      pulseInst.setMatrixAt(i, _dummy.matrix);
      pulseInst.setColorAt(i, pulseColorBright);
    }
    for (let i = 0; i < glowStatic.length; i++) {
      const g = glowStatic[i];
      _dummy.position.set(g.x, g.y, g.z);
      _dummy.rotation.set(g.rotX, g.rotY, g.rotZ, 'YXZ');
      _dummy.scale.set(g.sx, g.sy, g.sz);
      _dummy.updateMatrix();
      pulseInst.setMatrixAt(pulseCount + i, _dummy.matrix);
      pulseInst.setColorAt(pulseCount + i, g.col);
    }
    pulseInst.instanceMatrix.needsUpdate = true;
    if (pulseInst.instanceColor) pulseInst.instanceColor.needsUpdate = true;
    pulseInst.castShadow = false;
    pulseInst.receiveShadow = false;
    pulseInst.frustumCulled = false;
    animatedPulses.push({ mesh: pulseInst, pulses: pulseConfigs });

    // Assemble Near Spine (strictly 6 draw calls!)
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, glass, matGlass);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) {
      finMesh.frustumCulled = false;
      group.add(finMesh);
    }
    group.add(podInst);
    group.add(fanInst);
    group.add(pulseInst);
    addMeshFromBucket(group, mist, matMist, false, false);

    // =========================================================================
    // 9. FAR LOD (<= 3k tris, 2 draw calls: silhouette + night heartbeat glow)
    // =========================================================================
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farG = new GeoBucket();

    // Base plinth + engineering hall silhouette
    farB.addPolyRing(makePoly(12, 27.5, 27.5), makePoly(12, shaftR, shaftR), -PLINTH_D, 0.8, COL.plinth, COL.plaza, COL.plinth);
    farB.addPolyRing(makePoly(10, hallR, hallR), makePoly(10, hallInnerR, hallInnerR), 0.8, 12.0, COL.farGlassCol, COL.white, COL.white);
    // Bundled vertical trunk core silhouette
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k] + Math.PI / 3;
      farB.addCyl(Math.cos(a) * 3.5, -16, -Math.sin(a) * 3.5, 1.9, 1.9, yPlenum, 5, DUCT, DUCT, DUCT, true);
      farB.addCyl(Math.cos(legAngles[k]) * 5.0, -16, -Math.sin(legAngles[k]) * 5.0, 1.0, 1.0, yPlenum, 4, POWER, POWER, POWER, true);
    }
    farB.addCyl(0, -16, -5.4, 1.0, 1.0, yWater, 4, WATER, WATER, WATER, true);
    for (let i = 0; i < 18; i++) {
      const a0 = (i / 18) * Math.PI * 2, a1 = ((i + 1) / 18) * Math.PI * 2;
      farB.addTube(Math.cos(a0) * 14, yPlenum, -Math.sin(a0) * 14, Math.cos(a1) * 14, yPlenum, -Math.sin(a1) * 14, 1.7, 1.7, 4, DUCT);
    }

    // Tapering 3-chord lattice silhouette + horizontals + diagonals
    const segYs = [18, H * 0.18, H * 0.36, H * 0.54, H * 0.72, H * 0.88, yLatticeTop];
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k];
      const a1 = legAngles[(k + 1) % 3];
      farB.addTube(Math.cos(a) * 24.0, 0.8, -Math.sin(a) * 24.0, Math.cos(a) * chordR(18), 18, -Math.sin(a) * chordR(18), 1.5, 1.1, 4, STEEL);
      for (let s = 0; s < segYs.length - 1; s++) {
        const y0 = segYs[s], y1 = segYs[s + 1];
        const r0 = chordR(y0), r1 = chordR(y1);
        farB.addTube(Math.cos(a) * r0, y0, -Math.sin(a) * r0, Math.cos(a) * r1, y1, -Math.sin(a) * r1, 1.10 - s * 0.05, 1.05 - s * 0.05, 4, STEEL);
        farB.addTube(Math.cos(a) * r1, y1, -Math.sin(a) * r1, Math.cos(a1) * r1, y1, -Math.sin(a1) * r1, 0.42, 0.42, 3, COL.metal);
        farB.addTube(Math.cos(a) * r0, y0, -Math.sin(a) * r0, Math.cos(a1) * r1, y1, -Math.sin(a1) * r1, 0.28, 0.28, 3, COL.metalMid);
      }
    }

    // Outrigger rings, guy cables & night markers in far LOD
    for (let i = 0; i < ringFracs.length; i++) {
      const y = H * ringFracs[i];
      const rCore = chordR(y);
      const rOut = rCore + 8.5 - i * 0.65;
      farB.addPolyRing(makePoly(6, rOut, rOut), makePoly(6, rOut - 0.9, rOut - 0.9), y - 0.5, y + 0.5, STEEL, STEEL, STEEL);
      const yBelow = i === 0 ? 1.8 : H * ringFracs[i - 1];
      const rBelow = i === 0 ? 24.0 : chordR(yBelow) + 8.5 - (i - 1) * 0.65;
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        farB.addTube(Math.cos(a) * rOut, y, -Math.sin(a) * rOut, Math.cos(a) * rBelow, yBelow, -Math.sin(a) * rBelow, 0.22, 0.22, 3, COL.metal);
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        farG.addBox(Math.cos(a) * rOut, y + 0.5, -Math.sin(a) * rOut, 1.1, 0.8, 1.1, pulseColorBright);
      }
    }

    // Crown hub ring, upward compression spokes, static fan ring & slim jib cranes
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * Math.PI * 2;
      const a1 = ((i + 1) / 12) * Math.PI * 2;
      const ca = Math.cos(a0), sa = -Math.sin(a0);
      farB.addTube(ca * hubR, yOuterRing, sa * hubR, Math.cos(a1) * hubR, yOuterRing, -Math.sin(a1) * hubR, 0.72, 0.72, 4, STEEL);
      farB.addTube(ca * rCollar, yLatticeTop, sa * rCollar, ca * hubR, yOuterRing, sa * hubR, 0.55, 0.35, 3, STEEL);
      farB.addTube(ca * apexR, yApexRing, sa * apexR, ca * hubR, yOuterRing, sa * hubR, 0.38, 0.28, 3, STEEL);
      farG.addBox(ca * (hubR + 0.5), yOuterRing, sa * (hubR + 0.5), 1.3, 0.8, 1.3, pulseColorBright);
    }
    farB.addCyl(0, yApexRing - 1.2, 0, apexR + 1.0, apexR, yApexRing + 0.3, 8, COL.white, COL.coolStone, COL.metal);
    // Static fan ring + mist plumes in far LOD (big discs, readable from 5 km)
    const farMist = new GeoBucket(false);
    for (let fi = 0; fi < fanCount; fi++) {
      const fa = (fi / fanCount) * Math.PI * 2 + Math.PI / 6;
      const ca = Math.cos(fa), sa = -Math.sin(fa);
      const ax = ca * Math.cos(-0.38), ay = Math.sin(-0.38), az = sa * Math.cos(-0.38);
      const fcx = ca * rFanRing, fcz = sa * rFanRing;
      farB.addTube(fcx - ax * 2.2, yFan - ay * 2.2, fcz - az * 2.2, fcx + ax * 2.2, yFan + ay * 2.2, fcz + az * 2.2, fanR + 1.1, fanR + 1.1, 10, STEEL_LT);
      for (let j = 0; j < 4; j++) {
        const th = (j / 4 + 0.125) * Math.PI * 2;
        farG.addBox(fcx + Math.cos(th) * (fanR + 1.2) * -sa, yFan + Math.sin(th) * (fanR + 1.2), fcz + Math.cos(th) * (fanR + 1.2) * ca, 1.4, 1.4, 1.4, pulseColorBright);
      }
      addMistCone(farMist, fcx + ax * 2.8, yFan + ay * 2.8, fcz + az * 2.8, ax, ay, az, fanR * 0.85, fanR * 2.8, mistL, 8);
    }
    for (const dir of [-1, 1]) {
      const baseX = dir * (hubR - 2.6);
      farB.addTube(baseX, yOuterRing - 4.2, 0, baseX + dir * craneReach, domeY(hubR + craneReach) - 2.4, 0, 0.45, 0.22, 3, COL.white);
    }
    // Far night: glowing collars on the power cables (static) + hub underside warmth
    for (let y = 96; y < yPlenum - 6; y += 96) {
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        farG.addBox(Math.cos(a) * 5.0, y, -Math.sin(a) * 5.0, 2.2, 1.6, 3.6, pulseColorBright);
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      farG.addBox(Math.cos(a) * hubMidR, yMidRing - 0.9, -Math.sin(a) * hubMidR, 6.0, 0.6, 1.2, pulseColorSoft);
    }

    addMeshFromBucket(farGroup, farB, matFar);
    addMeshFromBucket(farGroup, farG, matSpineGlow, false, false);
    addMeshFromBucket(farGroup, farMist, matMist, false, false);

    return finalizeBuilding(
      group, farGroup,
      `${Math.round(H)} m dome tent-pole mast: light crown hub pressing into the glass, 6 big misting fans humidifying the dome, steel lattice, black power, silver air ducts & a blue water riser; collars glow in a climbing wave at night.`,
      2400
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
    const bName = `CrownTower_${vKey.toUpperCase()}_${tSeed}`;

    const group = new THREE.Group();
    group.name = bName;
    const obstacles = [];

    const arch = new GeoBucket();
    const metal = new GeoBucket();
    const glass = new GeoBucket(false);
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const cabin = new GeoBucket();
    const fins = new InstCollector();

    const farGroup = new THREE.Group();
    const farBody = new GeoBucket();
    const farGlass = new GeoBucket(false);

    let note = '';

    // --------------------------------------------------------------------------
    // VARIANT A: Cable-Stayed Glass Needle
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
      addActiveGroundFloor(arch, glass, fins, green, basePts, 0.5, lobbyH, rng, uSeed, bName, obstacles);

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
        yCur = yNext;
      }

      const topY = yCur;
      const cr = Math.cos(rotY), sr = Math.sin(rotY);
      const axes = [
        { dx:  cr, dz:  sr, half: (t) => t.tw * 0.5 },
        { dx: -cr, dz: -sr, half: (t) => t.tw * 0.5 },
        { dx: -sr, dz:  cr, half: (t) => t.td * 0.5 },
        { dx:  sr, dz: -cr, half: (t) => t.td * 0.5 },
      ];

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
          const wallR = ax.half(lv.tier) + 0.55;
          const tipR  = ax.half(lv.tier) + lv.reachOff;
          const prevTipR = ax.half(prev.tier) + prev.reachOff;

          const rx = ax.dx * wallR, rz = ax.dz * wallR;
          const tx = ax.dx * tipR,  tz = ax.dz * tipR;
          metal.addTube(rx, lv.y - 0.35, rz, tx, lv.y, tz, 0.34, 0.18, 5, COL.white);
          metal.addTube(rx, lv.y + 0.35, rz, tx, lv.y, tz, 0.24, 0.16, 5, COL.metal);
          addCable(metal, fins,
            { x: tx, y: lv.y, z: tz },
            { x: ax.dx * prevTipR, y: prev.y, z: ax.dz * prevTipR },
            0.14, 0.52
          );
          if (lv.isCrown) {
            addCable(metal, fins,
              { x: 0, y: topY + spireH - 1.5, z: 0 },
              { x: tx, y: lv.y, z: tz },
              0.12, 0.44
            );
          }
        }
      }

      // Working roof garden strictly clear of twin spires at (±2.8, 0)
      const avoidSpires = [
        { x:  cr * 2.8, z:  sr * 2.8, r: 1.4 },
        { x: -cr * 2.8, z: -sr * 2.8, r: 1.4 },
      ];
      addWorkingRoof(arch, fins, green, topTier.pts, topY, rng, {
        trees: 4, solar: true, scrubbers: true, building: bName, obstacles: [], avoidZones: avoidSpires,
      });
      for (const s of [-1, 1]) {
        const sx = cr * s * 2.8, sz = sr * s * 2.8;
        metal.addTube(sx, topY, sz, sx * 0.25, topY + spireH, sz * 0.25, 0.72, 0.16, 6, COL.white);
      }

      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      for (let ti = 0; ti < tierRects.length; ti++) {
        const tr = tierRects[ti];
        addGlassBand(farGlass, tr.pts, tr.y0, tr.y1, 4.2, uSeed + ti * 19);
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
    // VARIANT B: Exterior Lattice Frame + Unobstructed 3-Floor Sky Gardens (LIGHT STONE ceiling!)
    // --------------------------------------------------------------------------
    else if (vKey === 'b') {
      const W = 24 + rng() * 6.5;
      const D = 21 + rng() * 5.5;
      const chamfer = 1.6 + rng() * 2.2;
      const rotY = (rng() - 0.5) * 0.4;
      const gardenEvery = 8 + Math.floor(rng() * 3);

      const plinthPts = makeChamferRect(W + 6, D + 6, chamfer + 1.5, 0, 0, rotY);
      addPlinth(arch, plinthPts, 0.5);

      const lobbyH = 7.2;
      const outerPts = makeChamferRect(W, D, chamfer, 0, 0, rotY);
      const glassPts = insetPoly(outerPts, 1.25);
      addActiveGroundFloor(arch, glass, fins, green, outerPts, 0.5, lobbyH, rng, uSeed, bName, obstacles);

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
          arch.addPolyPrism(insetPoly(glassPts, -0.55), yS - 0.38, yS, COL.white, COL.warmWhite, COL.coolStone);
        }
        addFinArray(fins, glassPts, yCur, yNext, 2.2 + rng() * 0.6, 0.72, 0.13, COL.finWarm);

        fCur += segFloors;
        yCur = yNext;

        // 3-FLOOR (10.8 m) OPEN SKY GARDEN — light stone ceiling (Fix 3), glazed core, plantTree() zero-clip trees!
        if (fCur + 5 < totalFloors) {
          const sgFloors = 3;
          const sgH = FLOOR_H * sgFloors;
          const sgCeilBot = yCur + sgH - 0.62;
          gardenBands.push({ y0: yCur, y1: yCur + sgH });

          // Floor deck & LIGHT STONE ceiling above sky garden (Fix 3: no wood ceiling!)
          arch.addPolyPrism(outerPts, yCur - 0.45, yCur + 0.16, COL.warmWhite, COL.plaza, COL.coolStone);
          arch.addPolyPrism(outerPts, sgCeilBot, yCur + sgH, COL.white, COL.warmWhite, COL.coolStone);

          // Reusable liftCore(): 3 timber lift doors + lit indicators + separate stair/exit door + glass garden shafts
          const sgFloorY = yCur + 0.26;
          const coreW = Math.min(8.0, Math.max(6.8, W * 0.30));
          const coreD = Math.min(4.6, Math.max(4.0, D * 0.21));
          const coreInfo = liftCore(
            { arch, clear, fins, cabin },
            0, 0, rotY, sgFloorY, sgCeilBot,
            { doors: 3, width: coreW, depth: coreD, lobbyDepth: 1.85, stops: [sgFloorY], doorTone: 'timber' }
          );

          // Store lowest sky-garden eye-level (1.7 m) camera facing the lift doors for lab inspection
          if (gardenBands.length === 1) {
            const crB = Math.cos(rotY), srB = Math.sin(rotY);
            // (Claude r41b) stand back on the garden walk, at an angle, so doors + garden are both in view
            const eyeLz = Math.max(coreD * 0.5 + 3.5, D * 0.5 - 5.8);
            const eyeLx = W * 0.3;
            const tgtLx = 0.45, tgtLz = coreD * 0.5;
            group.userData.skyGardenView = {
              eye: { x: eyeLx * crB - eyeLz * srB, y: sgFloorY + 1.7, z: eyeLx * srB + eyeLz * crB },
              target: { x: tgtLx * crB - tgtLz * srB, y: sgFloorY + 1.75, z: tgtLx * srB + tgtLz * crB },
            };
          }

          const railPoly = insetPoly(outerPts, 0.22);
          addGlassBalustrade(clear, fins, railPoly, yCur + 0.16, 1.20);

          // Raised perimeter planter beds with soil & continuous timber garden walk around liftCore
          const bedOuter = insetPoly(outerPts, 1.3);
          const bedInner = insetPoly(outerPts, 4.8);
          const soilTop = yCur + 0.90;
          arch.addPolyRing(bedOuter, bedInner, yCur + 0.16, soilTop, COL.planter, COL.soil, COL.planter);
          green.addPolyRing(insetPoly(bedOuter, 0.35), insetPoly(bedInner, -0.35), soilTop - 0.06, soilTop + 0.06, COL.soil, COL.green2, COL.soil);
          arch.addPolyPrism(bedInner, yCur + 0.16, sgFloorY, COL.timber, COL.timber, COL.timber);

          // Exact sky-garden obstacle list (registers liftCore + lobby strip so clips stay 0)
          const sgObs = [
            { name: 'skyGardenCeiling', type: 'slab', y0: sgCeilBot, y1: yCur + sgH, poly: outerPts },
            { name: 'skyGardenLiftCore', type: 'wall', y0: yCur, y1: yCur + sgH, poly: coreInfo.fullPoly },
            { name: 'skyGardenEdge', type: 'keepInside', y0: yCur, y1: yCur + sgH, poly: railPoly },
          ];
          const treeRing = insetPoly(outerPts, 3.3);
          for (let ti = 0; ti < Math.min(6, treeRing.length); ti++) {
            const p = treeRing[ti];
            plantTree(green, p.x, soilTop + 0.04, p.z, 6.6 + rng() * 1.4, 2.25, rng, {
              freeH: sgCeilBot - (soilTop + 0.04),
              freeR: 3.4,
              margin: 0.5,
              building: bName,
              obstacles: sgObs,
            });
          }
          for (let ti = 0; ti < treeRing.length; ti++) {
            const a = treeRing[ti], b = treeRing[(ti + 1) % treeRing.length];
            plantTree(green, (a.x + b.x) * 0.5, soilTop + 0.04, (a.z + b.z) * 0.5, 0.95, 0.90, rng, {
              kind: 'shrub',
              freeH: sgCeilBot - (soilTop + 0.04),
              freeR: 2.8,
              margin: 0.5,
              building: bName,
              obstacles: sgObs,
            });
          }

          fCur += sgFloors;
          yCur += sgH;
        }
      }

      const exoPts = makeChamferRect(W + 1.1, D + 1.1, 0, 0, 0, rotY);
      for (let e = 0; e < 4; e++) {
        const p = exoPts[e];
        arch.addTube(p.x, 0.5 + lobbyH, p.z, p.x, yCur, p.z, 0.46, 0.44, 6, COL.white);
      }
      for (const seg of enclosedSegs) {
        const segH = seg.y1 - seg.y0;
        const nSub = Math.max(1, Math.round(segH / (FLOOR_H * 4)));
        const subH = segH / nSub;
        for (let e = 0; e < 4; e++) {
          const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
          arch.addTube(p0.x, seg.y0, p0.z, p1.x, seg.y0, p1.z, 0.34, 0.34, 4, COL.white);
        }
        for (let b = 0; b < nSub; b++) {
          const y0 = seg.y0 + b * subH;
          const y1 = y0 + subH;
          for (let e = 0; e < 4; e++) {
            const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
            const mid = { x: (p0.x + p1.x) * 0.5, z: (p0.z + p1.z) * 0.5 };
            arch.addTube(p0.x, y1, p0.z, p1.x, y1, p1.z, 0.32, 0.32, 4, COL.white);
            if (b % 2 === 0) {
              arch.addTube(p0.x, y0, p0.z, mid.x, y1, mid.z, 0.30, 0.30, 4, COL.metal);
              arch.addTube(p1.x, y0, p1.z, mid.x, y1, mid.z, 0.30, 0.30, 4, COL.metal);
            } else {
              arch.addTube(mid.x, y0, mid.z, p0.x, y1, p0.z, 0.30, 0.30, 4, COL.metal);
              arch.addTube(mid.x, y0, mid.z, p1.x, y1, p1.z, 0.30, 0.30, 4, COL.metal);
            }
          }
        }
      }

      addWorkingRoof(arch, fins, green, outerPts, yCur, rng, {
        trees: 5, solar: true, scrubbers: true, building: bName, obstacles: [],
      });
      for (let e = 0; e < 4; e++) {
        const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
        arch.addTube(p0.x, yCur, p0.z, p0.x, yCur + 7.5, p0.z, 0.42, 0.32, 5, COL.white);
        arch.addTube(p0.x, yCur + 7.5, p0.z, p1.x, yCur + 7.5, p1.z, 0.32, 0.32, 4, COL.white);
      }

      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      addGlassBand(farGlass, glassPts, 0.5, 0.5 + lobbyH, 4.2, uSeed);
      for (let si = 0; si < enclosedSegs.length; si++) {
        const seg = enclosedSegs[si];
        addGlassBand(farGlass, glassPts, seg.y0, seg.y1, 4.2, uSeed + si * 13);
        farBody.addPolyPrism(outerPts, seg.y0 - 0.5, seg.y0 + 0.15, COL.white, COL.warmWhite, COL.coolStone);
        farBody.addPolyPrism(outerPts, seg.y1 - 0.55, seg.y1 + 0.1, COL.white, COL.warmWhite, COL.coolStone);
      }
      for (const gb of gardenBands) {
        const corePts = makeChamferRect(W * 0.28, D * 0.28, 0.9, 0, 0, rotY);
        farBody.addPolyPrism(corePts, gb.y0, gb.y1, COL.recessDark, COL.recessDark, COL.recessDark, true, true);
        farBody.addPolyPrism(insetPoly(outerPts, 1.2), gb.y0 + 0.15, gb.y0 + (gb.y1 - gb.y0) * 0.40, COL.green1, COL.green2, COL.planter);
        farBody.addPolyPrism(outerPts, gb.y1 - 0.65, gb.y1, COL.white, COL.warmWhite, COL.coolStone);
      }
      for (let e = 0; e < 4; e++) {
        const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
        farBody.addTube(p0.x, 1.0, p0.z, p0.x, yCur + 7.5, p0.z, 0.52, 0.42, 4, COL.white);
        farBody.addTube(p0.x, yCur + 7.5, p0.z, p1.x, yCur + 7.5, p1.z, 0.35, 0.35, 3, COL.white);
      }
      farBody.addPolyPrism(outerPts, yCur, yCur + 1.4, COL.white, COL.green2, COL.white);
      note = `Exterior diagrid tower (${Math.round(H)} m): unobstructed 3-floor (10.8 m) open sky gardens with light-stone ceilings & glazed core.`;
    }

    // --------------------------------------------------------------------------
    // VARIANT C: Stacked Offset Blocks Hung from Central Core (Fix 5: generous 10.8 m gaps!)
    // --------------------------------------------------------------------------
    else {
      const rotY = (rng() - 0.5) * 0.5;
      const cr = Math.cos(rotY), sr = Math.sin(rotY);
      const coreSize = 11.4 + rng() * 1.8;
      // 4 blocks for standard heights (150–290 m), 5 blocks for tall heights (>290 m) so every gap is a full 3 floors (10.8 m) without growing H!
      const blockCount = H > 290 ? 5 : 4;

      const plinthPts = makeChamferRect(34, 34, 4, 0, 0, rotY);
      addPlinth(arch, plinthPts, 0.5);

      const lobbyH = 7.2;
      const lobbyPts = makeChamferRect(26, 26, 3.0, 0, 0, rotY);
      addActiveGroundFloor(arch, glass, fins, green, lobbyPts, 0.5, lobbyH, rng, uSeed, bName, obstacles);

      const corePts = makeChamferRect(coreSize, coreSize, 1.2, 0, 0, rotY);
      const coreTop = H + 9.0;
      arch.addPolyPrism(corePts, 0.5, coreTop, COL.warmWhite, COL.white, COL.white);
      for (let i = 0; i < 4; i++) {
        const p = corePts[i * 2];
        metal.addTube(p.x, 0.5, p.z, p.x, coreTop + 1.5, p.z, 0.55, 0.55, 5, COL.metal);
      }

      const usableH = H - lobbyH - 2.0;
      const gapH = FLOOR_H * 3.0; // 10.8 m generous gap for full-height terrace trees!
      const rawWeights = [];
      let wSum = 0;
      for (let i = 0; i < blockCount; i++) {
        const wt = 0.82 + rng() * 0.45;
        rawWeights.push(wt);
        wSum += wt;
      }

      // Pre-compute all block footprints & elevations so each block knows the EXACT overhang of the block above it!
      const blocks = [];
      let yCur = 0.5 + lobbyH + 1.4;
      const baseAngle = rng() * Math.PI * 2;
      for (let bi = 0; bi < blockCount; bi++) {
        const bhRaw = ((usableH - gapH * (blockCount - 1)) * rawWeights[bi]) / wSum;
        const bFloors = Math.max(7, Math.round(bhRaw / FLOOR_H));
        const bH = bFloors * FLOOR_H;
        const bw = 22.5 + rng() * 6.0;
        const bd = 21.0 + rng() * 5.0;
        const dirA = baseAngle + bi * (Math.PI * 0.66 + rng() * 0.30);
        const offDist = 4.2 + rng() * 3.2;
        const ox = Math.cos(dirA) * offDist;
        const oz = -Math.sin(dirA) * offDist;
        const bPts = makeChamferRect(bw, bd, 2.0, ox, oz, rotY);
        const yTop = yCur + bH;
        blocks.push({ bi, bFloors, bH, bw, bd, ox, oz, dirA, bPts, y0: yCur, y1: yTop });
        yCur = yTop + gapH;
      }

      const coreObsWall = { name: 'centralCore', type: 'wall', y0: 0, y1: coreTop, poly: insetPoly(corePts, -0.6) };

      for (let bi = 0; bi < blocks.length; bi++) {
        const bk = blocks[bi];
        const nextBk = bi + 1 < blocks.length ? blocks[bi + 1] : null;
        const blockTone = bi % 2 === 0 ? COL.white : COL.sandStone;

        arch.addPolyPrism(insetPoly(bk.bPts, -0.45), bk.y0 - 0.86, bk.y0 - 0.28, COL.timber, COL.timber, COL.timberDark);
        arch.addPolyPrism(insetPoly(bk.bPts, -0.45), bk.y0 - 0.28, bk.y0 + 0.08, blockTone, COL.warmWhite, COL.timber);
        addGlassBand(glass, bk.bPts, bk.y0, bk.y1, 4.2, uSeed + bi * 23);
        for (let f = 2; f <= bk.bFloors; f += 2) {
          const yS = bk.y0 + f * FLOOR_H;
          arch.addPolyPrism(insetPoly(bk.bPts, -0.58), yS - 0.38, yS, blockTone, COL.warmWhite, COL.timber);
        }
        addFinArray(fins, bk.bPts, bk.y0, bk.y1, 2.1 + rng() * 0.7, 0.82, 0.14, bi % 2 === 0 ? COL.fin : COL.finWarm);

        // Underside structural haunch braces tucked cleanly inside y0 - 2.6 -> y0 - 0.82
        const cornerIdx = [0, 2, 4, 6];
        for (const ci of cornerIdx) {
          const cp = bk.bPts[ci];
          const distFromCore = Math.hypot(cp.x, cp.z);
          if (distFromCore > coreSize * 0.76) {
            const coreX = (cp.x / distFromCore) * (coreSize * 0.50);
            const coreZ = (cp.z / distFromCore) * (coreSize * 0.50);
            const soffitX = coreX + (cp.x - coreX) * 0.78;
            const soffitZ = coreZ + (cp.z - coreZ) * 0.78;
            metal.addTube(coreX, bk.y0 - 2.6, coreZ, soffitX, bk.y0 - 0.82, soffitZ, 0.30, 0.22, 4, COL.metal);
          }
        }

        // Build exact obstacle list for this terrace: central core + next block's overhanging soffit & haunches!
        const terraceObs = [coreObsWall];
        if (nextBk) {
          terraceObs.push({
            name: `block${bi + 2}Soffit`,
            type: 'slab',
            y0: nextBk.y0 - 2.7, // clears underside haunch zone cleanly!
            y1: nextBk.y1,
            poly: insetPoly(nextBk.bPts, -0.55),
          });
        }

        // Open-air planted terrace with full-height trees checked by plantTree() against core & upper block!
        const roofInner = insetPoly(bk.bPts, 2.2);
        const treeCandidates = [];
        for (let k = 0; k < 6; k++) {
          const a = bk.dirA + (k / 6) * Math.PI * 2;
          const tx = bk.ox + Math.cos(a) * (bk.bw * 0.30);
          const tz = bk.oz - Math.sin(a) * (bk.bd * 0.30);
          if (!pointInPoly(tx, tz, roofInner)) continue;
          if (pointInPoly(tx, tz, insetPoly(corePts, -1.6))) continue;
          treeCandidates.push({ x: tx, z: tz, wantH: 5.4 + rng() * 1.4, wantR: 2.0 });
        }

        addWorkingRoof(arch, fins, green, bk.bPts, bk.y1, rng, {
          trees: 4,
          solar: bi === blocks.length - 1,
          scrubbers: bi === blocks.length - 1,
          building: bName,
          obstacles: terraceObs,
          treePosOverride: treeCandidates,
        });
        addBalconyRail(fins, insetPoly(bk.bPts, 0.25), bk.y1 + 0.85, 0.95, 3.2);
      }

      const crownPts = makeChamferRect(coreSize + 8.5, coreSize + 8.5, 2.0, 0, 0, rotY);
      arch.addPolyPrism(crownPts, coreTop - 2.2, coreTop, COL.white, COL.warmWhite, COL.timber);
      for (const s of [-1, 1]) {
        metal.addTube(cr * s * (coreSize * 0.5), coreTop, sr * s * (coreSize * 0.5),
          cr * s * (coreSize * 0.5 + 4.2), coreTop - 2.2, sr * s * (coreSize * 0.5 + 4.2), 0.35, 0.25, 4, COL.metal);
      }

      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      farBody.addPolyPrism(corePts, 1.0, coreTop, COL.warmWhite, COL.white, COL.white);
      farBody.addPolyPrism(crownPts, coreTop - 2.2, coreTop, COL.white, COL.warmWhite, COL.timber);
      for (let bi = 0; bi < blocks.length; bi++) {
        const fb = blocks[bi];
        addGlassBand(farGlass, fb.bPts, fb.y0, fb.y1, 4.2, uSeed + bi * 23);
        farBody.addPolyPrism(insetPoly(fb.bPts, -0.45), fb.y0 - 0.85, fb.y0 + 0.08, COL.timber, COL.white, COL.timberDark);
        farBody.addPolyPrism(insetPoly(fb.bPts, -0.4), fb.y1 - 0.55, fb.y1 + 0.85, COL.white, COL.green2, COL.timber);
      }
      note = `Core-hung stacked blocks (${Math.round(H)} m): ${blockCount} cantilevered volumes with 10.8 m open terrace gaps for full-height trees.`;
    }

    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    addMeshFromBucket(group, cabin, matCarCabin, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) {
      finMesh.computeBoundingSphere();
      group.add(finMesh);
    }

    addMeshFromBucket(farGroup, farBody, matFar);
    addMeshFromBucket(farGroup, farGlass, matGlass);

    return finalizeBuilding(group, farGroup, note, 1200);
  }

  // ============================================================================
  // 7. SKY BRIDGE (Fix 7: calm pale stone walk + crisp planter curbs reading cleanly from sky)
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

    const W = 6.6;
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

      // Calm pale stone walking deck with clean white underside hull (reads cleanly from sky!)
      arch.addBox(xm, ym - 0.22, 0, segLen + 0.06, 0.44, W, COL.white, COL.plaza, COL.white);
      // Subtle warm timber inlay runner strips flanking the stone walk
      for (const s of [-1, 1]) {
        arch.addBox(xm, ym + 0.02, s * 1.72, segLen + 0.04, 0.05, 0.24, COL.timber, COL.timber, COL.timber);
      }

      // Crisp raised architectural planter channels with clean pale-stone coping curbs & tidy sculpted shrubs
      for (const s of [-1, 1]) {
        const pz = s * (W * 0.37);
        // Outer & inner pale stone coping walls
        arch.addBox(xm, ym + 0.24, pz + s * 0.48, segLen + 0.04, 0.48, 0.14, COL.white, COL.warmWhite, COL.white);
        arch.addBox(xm, ym + 0.24, pz - s * 0.48, segLen + 0.04, 0.48, 0.14, COL.white, COL.warmWhite, COL.white);
        // Dark soil bed inside channel
        arch.addBox(xm, ym + 0.22, pz, segLen + 0.02, 0.40, 0.84, COL.soil, COL.soil, COL.soil);
        // Tidy low sculpted greenery placed through plantTree() strictly inside the 0.84 m channel
        const nShrubs = 2;
        for (let k = 0; k < nShrubs; k++) {
          const sx = x0 + ((k + 0.5) / nShrubs) * segLen;
          plantTree(green, sx, ym + 0.42, pz, 0.46 + rng() * 0.14, 0.36, rng, {
            kind: 'shrub',
            freeH: H - 0.6,
            freeR: 0.90,
            margin: 0.5,
            building: 'SkyBridge',
          });
        }
      }

      // Open-sided clear glass safety balustrades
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

      // Clean open overhead sun-louvre ribs (no opaque-looking glass sheet obscuring the walk from the sky!)
      metal.addTube(x0, y0 + H, -W * 0.52, x0, y0 + H, W * 0.52, 0.13, 0.13, 4, COL.white);
      fins.add(xm, ym + H + 0.04, 0, 0.15, 0.18, W + 0.5, 0, COL.fin);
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
      farB.addBox(xm, ym, 0, sl + 0.05, 0.60, W, COL.white, COL.plaza, COL.white);
      farB.addBox(xm, ym + 0.52,  W * 0.37, sl, 0.58, 1.0, COL.white, COL.green2, COL.white);
      farB.addBox(xm, ym + 0.52, -W * 0.37, sl, 0.58, 1.0, COL.white, COL.green2, COL.white);
      farB.addBox(xm, ym + H + 0.08, 0, sl + 0.05, 0.24, W + 0.4, COL.fin, COL.white, COL.fin);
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
      `Feather-light ${Math.round(span)} m bowstring truss sky bridge with a calm pale stone walk, crisp planter curbs & overhead sun louvres.`,
      500
    );
  }

  // ============================================================================
  // 8. CROWN MID-RISE (8–14 floors, seeded street fabric)
  // ============================================================================
  function midRise(mSeed = 1) {
    const rng = mulberry32(mixSeed(seed, mSeed * 67 + 808));
    const bName = `CrownMidRise_${mSeed}`;
    const group = new THREE.Group();
    group.name = bName;
    const obstacles = [];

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
    addActiveGroundFloor(arch, glass, fins, green, basePts, 0.4, lobbyH, rng, uSeed, bName, obstacles);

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

    // Step-back terrace: register upper facade + fins so plantTree() keeps every tree > 0.5 m clear!
    const upperWallObs = makeChamferRect(upW + 1.8, upD + 1.8, chamfer * 0.8, upOx, upOz);
    const shelfObs = [
      { name: 'upperWallFins', type: 'wall', y0: yLower1, y1: yUpper1, poly: upperWallObs },
      { name: 'terraceRail', type: 'keepInside', y0: yLower1, y1: yLower1 + 12, poly: insetPoly(lowerPts, 0.1) },
    ];
    const shelfX = -shiftSide * (W * 0.5 - 2.6);
    arch.addBox(shelfX, yLower1 + 0.30, 0.5, 4.4, 0.60, D * 0.74, COL.planter, COL.soil, COL.planter);
    green.addBox(shelfX, yLower1 + 0.56, 0.5, 3.8, 0.18, D * 0.68, COL.soil, COL.green2, COL.soil);
    for (const tz of [-4.5, 0.5, 5.4]) {
      plantTree(green, shelfX, yLower1 + 0.62, tz, 4.0, 1.5, rng, {
        freeH: Infinity,
        freeR: 2.1,
        margin: 0.5,
        building: bName,
        obstacles: shelfObs,
      });
    }
    addBalconyRail(fins, insetPoly(lowerPts, -0.5), yLower1, 1.05, 3.0);

    // Working roof garden: keep roof trees strictly clear of the timber pergola (z = upOz .. upOz + 4.4)!
    const pergolaObs = [
      { name: 'roofPergola', type: 'slab', y0: yUpper1 + 2.8, y1: yUpper1 + 3.4, poly: makeChamferRect(14.0, 5.8, 0, upOx, upOz + 2.2) },
    ];
    const roofInner = insetPoly(upperPts, 2.0);
    const roofTrees = [
      { x: upOx - upW * 0.28, z: upOz - upD * 0.24, wantH: 4.5, wantR: 1.8 },
      { x: upOx + upW * 0.28, z: upOz - upD * 0.24, wantH: 4.2, wantR: 1.75 },
      { x: upOx - upW * 0.30, z: upOz + upD * 0.10, wantH: 3.9, wantR: 1.6 },
      { x: upOx + upW * 0.30, z: upOz + upD * 0.10, wantH: 4.1, wantR: 1.65 },
    ].filter(p => pointInPoly(p.x, p.z, roofInner));

    addWorkingRoof(arch, fins, green, upperPts, yUpper1, rng, {
      trees: 4, solar: true, scrubbers: true, building: bName, obstacles: pergolaObs, treePosOverride: roofTrees,
    });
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

    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farG = new GeoBucket(false);
    farB.addPolyPrism(plinthPts, -PLINTH_D, 0.4, COL.plinth, COL.plaza, COL.plinth);
    addGlassBand(farG, insetPoly(basePts, 1.6), 0.4, yLower0, 4.0, uSeed);
    farB.addPolyPrism(insetPoly(basePts, -0.9), yLower0 - 0.55, yLower0 + 0.1, COL.timber, COL.warmWhite, COL.timberDark);
    addGlassBand(farG, lowerPts, yLower0, yLower1, 4.0, uSeed + 13);
    farB.addPolyPrism(insetPoly(lowerPts, -0.8), yLower1 - 0.5, yLower1 + 0.2, COL.white, COL.warmWhite, COL.timber);
    farB.addBox(shelfX, yLower1 + 1.4, 0.5, 4.0, 2.4, D * 0.68, COL.green1, COL.green2, COL.planter);
    addGlassBand(farG, upperPts, yLower1, yUpper1, 4.0, uSeed + 37);
    farB.addPolyPrism(insetPoly(upperPts, -0.75), yUpper1 - 0.5, yUpper1 + 1.0, COL.white, COL.green2, COL.timber);
    addMeshFromBucket(farGroup, farB, matFar);
    addMeshFromBucket(farGroup, farG, matGlass);

    return finalizeBuilding(
      group, farGroup,
      `Seeded ${floors}-floor street mid-rise (${Math.round(yUpper1)} m): open glazed cafe ground floor, stepped terrace & roof garden.`,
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

  function buildFanRotorGeometry() {
    const b = new GeoBucket();
    // Central hub boss + aerodynamic nosecone aligned along local +Z
    b.addTube(0, 0, -0.16, 0, 0, 0.14, 0.20, 0.16, 8, COL.metalMid);
    b.addTube(0, 0,  0.14, 0, 0, 0.25, 0.16, 0.03, 8, COL.white);

    // 6 wide pitched dark composite blades (unit radius, scaled per fan)
    const blades = 6;
    const r0 = 0.16, r1 = 0.96;
    const w0 = 0.085, w1 = 0.155;
    const pz = 0.048, th = 0.016;
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2;
      const rx = Math.cos(a), ry = Math.sin(a);
      const tx = -ry, ty = rx;
      const colF = i % 2 === 0 ? COL.frameDark : COL.metalDark;

      const p00x = rx * r0 + tx * w0, p00y = ry * r0 + ty * w0, p00z =  pz + th;
      const p01x = rx * r0 - tx * w0, p01y = ry * r0 - ty * w0, p01z = -pz + th;
      const p11x = rx * r1 - tx * w1, p11y = ry * r1 - ty * w1, p11z = -pz + th;
      const p10x = rx * r1 + tx * w1, p10y = ry * r1 + ty * w1, p10z =  pz + th;

      const q00z =  pz - th;
      const q01z = -pz - th;
      const q11z = -pz - th;
      const q10z =  pz - th;

      // Front face (+Z), back face (-Z), tip & leading/trailing edges
      b.addQuad(p00x, p00y, p00z, p01x, p01y, p01z, p11x, p11y, p11z, p10x, p10y, p10z, colF);
      b.addQuad(p00x, p00y, q00z, p10x, p10y, q10z, p11x, p11y, q11z, p01x, p01y, q01z, colF);
      b.addQuad(p10x, p10y, p10z, p11x, p11y, p11z, p11x, p11y, q11z, p10x, p10y, q10z, COL.metalMid);
      b.addQuad(p00x, p00y, p00z, p10x, p10y, p10z, p10x, p10y, q10z, p00x, p00y, q00z, COL.metalDark);
      b.addQuad(p01x, p01y, q01z, p11x, p11y, q11z, p11x, p11y, p11z, p01x, p01y, p01z, COL.metalDark);
    }
    return b.toGeometry();
  }

  function liftCore(buckets, cx, cz, rotY, y0, y1, opts = {}) {
    const arch  = buckets && buckets.arch;
    const clear = buckets && buckets.clear;
    const fins  = buckets && buckets.fins;
    const cabin = buckets && buckets.cabin;

    const totalH = Math.max(FLOOR_H, y1 - y0);
    const doorCount = Math.min(4, Math.max(2, opts.doors !== undefined ? opts.doors : 3));
    const stairBayW = opts.stairWidth !== undefined ? opts.stairWidth : 2.05;
    const W = opts.width !== undefined ? opts.width : Math.max(doorCount * 1.72 + stairBayW + 0.4, 6.4);
    const D = opts.depth !== undefined ? opts.depth : 4.4;
    const lobbyD = opts.lobbyDepth !== undefined ? opts.lobbyDepth : 1.85;
    const doorCol = opts.doorTone === 'bronze' ? COL.timberDark : COL.timber;

    const hw = W * 0.5;
    const hd = D * 0.5;
    const liftZoneW = Math.max(2.6, W - stairBayW);
    const xSplit = -hw + liftZoneW;
    const bayW = liftZoneW / doorCount;

    const cr = Math.cos(rotY);
    const sr = Math.sin(rotY);
    const finRotY = -rotY;

    function toW(lx, lz) {
      return { x: cx + lx * cr - lz * sr, z: cz + lx * sr + lz * cr };
    }

    function addBoxR(bucket, lx, ly, lz, sx, sy, sz, cSide, cTop, cBot, uvV = 0.25) {
      if (!bucket) return;
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const y0b = ly - hy, y1b = ly + hy;
      const p00 = toW(lx - hx, lz - hz);
      const p10 = toW(lx + hx, lz - hz);
      const p11 = toW(lx + hx, lz + hz);
      const p01 = toW(lx - hx, lz + hz);
      const cs = cSide || COL.white;
      const ct = cTop || cs;
      const cb = cBot || cs;
      bucket.addQuad(p01.x, y0b, p01.z, p11.x, y0b, p11.z, p11.x, y1b, p11.z, p01.x, y1b, p01.z, cs, 0, uvV, 1, uvV);
      bucket.addQuad(p10.x, y0b, p10.z, p00.x, y0b, p00.z, p00.x, y1b, p00.z, p10.x, y1b, p10.z, cs, 0, uvV, 1, uvV);
      bucket.addQuad(p11.x, y0b, p11.z, p10.x, y0b, p10.z, p10.x, y1b, p10.z, p11.x, y1b, p11.z, cs, 0, uvV, 1, uvV);
      bucket.addQuad(p00.x, y0b, p00.z, p01.x, y0b, p01.z, p01.x, y1b, p01.z, p00.x, y1b, p00.z, cs, 0, uvV, 1, uvV);
      bucket.addQuad(p01.x, y1b, p01.z, p11.x, y1b, p11.z, p10.x, y1b, p10.z, p00.x, y1b, p00.z, ct, 0, uvV, 1, uvV);
      bucket.addQuad(p00.x, y0b, p00.z, p10.x, y0b, p10.z, p11.x, y0b, p11.z, p01.x, y0b, p01.z, cb, 0, uvV, 1, uvV);
    }

    function addFinR(lx, ly, lz, sx, sy, sz, col) {
      if (!fins) return;
      const p = toW(lx, lz);
      fins.add(p.x, ly, p.z, sx, sy, sz, finRotY, col);
    }

    function addGlassQuadR(ax, ay, az, bx, by, bz, cx2, cy2, cz2, dx, dy, dz) {
      if (!clear) return;
      const pa = toW(ax, az), pb = toW(bx, bz), pc = toW(cx2, cz2), pd = toW(dx, dz);
      clear.addQuad(pa.x, ay, pa.z, pb.x, by, pb.z, pc.x, cy2, pc.z, pd.x, dy, pd.z, COL.white);
    }

    // Determine stops & stair/exit floor elevations
    let stops = opts.stops;
    if (!stops || stops.length === 0) {
      stops = [];
      for (let ys = y0; ys <= y1 - 2.6; ys += FLOOR_H) stops.push(ys);
    }
    const exitFloors = opts.exitFloors && opts.exitFloors.length ? opts.exitFloors : stops;

    // 1. Light-stone base plinth collar & top head collar meeting floor/ceiling cleanly
    const collarH = 0.24;
    addBoxR(arch, 0, y0 + collarH * 0.5, 0, W + 0.16, collarH, D + 0.16, COL.white, COL.warmWhite, COL.white);
    addBoxR(arch, 0, y1 - collarH * 0.5, 0, W + 0.16, collarH, D + 0.16, COL.white, COL.warmWhite, COL.coolStone);

    // 2. Slim enclosed stair / exit bay on the +X side (xSplit .. +hw)
    const stairCx = xSplit + stairBayW * 0.5;
    addBoxR(arch, stairCx, (y0 + y1) * 0.5, 0, stairBayW, totalH - 0.04, D, COL.warmWhite, COL.white, COL.coolStone);

    // 3. Structural slim pale mullions framing the glass lift bank (-hw .. xSplit)
    const shaftY0 = y0 + collarH;
    const shaftY1 = y1 - collarH;
    const shaftH = Math.max(0.5, shaftY1 - shaftY0);
    const shaftMidY = (shaftY0 + shaftY1) * 0.5;
    for (let i = 0; i <= doorCount; i++) {
      const mx = -hw + i * bayW;
      addBoxR(arch, mx, shaftMidY, -hd + 0.10, 0.18, shaftH, 0.20, COL.white, COL.white, COL.white);
      addBoxR(arch, mx, shaftMidY,  hd - 0.10, 0.18, shaftH, 0.20, COL.white, COL.white, COL.white);
    }

    // 4. Clear glass shaft walls facing the garden (back -Z, left -X, plus upper front +Z above stop fascia)
    const gardenBack = opts.gardenBack !== false;
    const gardenLeft = opts.gardenLeft !== false;
    if (gardenBack) {
      addGlassQuadR(xSplit, shaftY0, -hd + 0.06, -hw, shaftY0, -hd + 0.06, -hw, shaftY1, -hd + 0.06, xSplit, shaftY1, -hd + 0.06);
    } else {
      addBoxR(arch, -hw + liftZoneW * 0.5, shaftMidY, -hd + 0.14, liftZoneW, shaftH, 0.26, COL.white, COL.white, COL.white);
    }
    if (gardenLeft) {
      addGlassQuadR(-hw + 0.06, shaftY0, -hd, -hw + 0.06, shaftY0, hd, -hw + 0.06, shaftY1, hd, -hw + 0.06, shaftY1, -hd);
    } else {
      addBoxR(arch, -hw + 0.14, shaftMidY, 0, 0.26, shaftH, D, COL.white, COL.white, COL.white);
    }

    // 5. Per-stop lift doors (1.1 m wide x 2.3 m tall), glowing indicator strips, & narrow lobby strip
    const doorW = 1.10;
    const doorH = 2.30;
    const fasciaH = 2.95;

    for (let si = 0; si < stops.length; si++) {
      const ys = stops[si];
      const lobbyY = ys + 0.05;

      // Narrow pale stone lobby strip in front of the doors (+Z) with warm timber edge trim
      if (lobbyD > 0.2) {
        addBoxR(arch, 0, lobbyY, hd + lobbyD * 0.5, W + 0.24, 0.10, lobbyD, COL.plaza, COL.white, COL.plaza);
        addBoxR(arch, 0, lobbyY + 0.01, hd + lobbyD - 0.08, W + 0.24, 0.11, 0.14, COL.timber, COL.timber, COL.timberDark);
      }

      // Pale stone front door-surround fascia beam above the doors
      const headerY0 = ys + doorH + 0.08;
      const headerH = fasciaH - doorH - 0.08;
      addBoxR(arch, -hw + liftZoneW * 0.5, headerY0 + headerH * 0.5, hd - 0.14, liftZoneW, headerH, 0.28, COL.white, COL.warmWhite, COL.coolStone);

      for (let i = 0; i < doorCount; i++) {
        const bx = -hw + (i + 0.5) * bayW;
        const pierW = Math.max(0.16, (bayW - doorW - 0.16) * 0.5);

        // Pale stone flank piers framing each doorway
        addBoxR(arch, bx - doorW * 0.5 - pierW * 0.5 - 0.04, ys + doorH * 0.5 + 0.04, hd - 0.14, pierW, doorH + 0.08, 0.26, COL.white, COL.white, COL.white);
        addBoxR(arch, bx + doorW * 0.5 + pierW * 0.5 + 0.04, ys + doorH * 0.5 + 0.04, hd - 0.14, pierW, doorH + 0.08, 0.26, COL.white, COL.white, COL.white);

        // Pale architectural door architrave frame (instanced)
        addFinR(bx - doorW * 0.5 - 0.045, ys + doorH * 0.5 + 0.04, hd - 0.02, 0.09, doorH + 0.08, 0.18, COL.fin);
        addFinR(bx + doorW * 0.5 + 0.045, ys + doorH * 0.5 + 0.04, hd - 0.02, 0.09, doorH + 0.08, 0.18, COL.fin);
        addFinR(bx, ys + doorH + 0.045, hd - 0.02, doorW + 0.18, 0.09, 0.18, COL.fin);

        // Two centre-parting timber / bronze lift door leaves (1.1 m x 2.3 m total) + dark centre seam
        const leafW = doorW * 0.485;
        addFinR(bx - leafW * 0.5 - 0.015, ys + doorH * 0.5, hd - 0.10, leafW, doorH, 0.07, doorCol);
        addFinR(bx + leafW * 0.5 + 0.015, ys + doorH * 0.5, hd - 0.10, leafW, doorH, 0.07, doorCol);
        addFinR(bx, ys + doorH * 0.5, hd - 0.11, 0.03, doorH, 0.06, COL.frameDark);

        // Lit floor indicator strip directly above each lift door (warm emissive via matCarCabin uvV=0.75)
        addFinR(bx, ys + doorH + 0.27, hd + 0.01, 0.92, 0.16, 0.05, COL.frameDark);
        addBoxR(cabin, bx, ys + doorH + 0.27, hd + 0.03, 0.84, 0.10, 0.05, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);

        // Call panel between adjacent doors
        if (i < doorCount - 1) {
          addFinR(-hw + (i + 1) * bayW, ys + 1.18, hd + 0.01, 0.12, 0.30, 0.04, COL.metalMid);
        }
      }

      // Upper front shaft clear glass between this stop's fascia and the next stop (or ceiling)
      const nextFloorY = si + 1 < stops.length ? stops[si + 1] : shaftY1;
      const glassBot = ys + fasciaH;
      if (nextFloorY - glassBot > 0.6) {
        addGlassQuadR(-hw, glassBot, hd - 0.06, xSplit, glassBot, hd - 0.06, xSplit, nextFloorY, hd - 0.06, -hw, nextFloorY, hd - 0.06);
      }
    }

    // 6. Separate stair / exit door on every floor
    const exitW = 1.05;
    const exitH = 2.25;
    for (let ei = 0; ei < exitFloors.length; ei++) {
      const ye = exitFloors[ei];
      // Dark slim frame + pale cool-stone fire/exit door leaf + horizontal push bar + warm lit exit bar
      addFinR(stairCx - exitW * 0.5 - 0.045, ye + exitH * 0.5 + 0.04, hd + 0.01, 0.09, exitH + 0.08, 0.10, COL.frameDark);
      addFinR(stairCx + exitW * 0.5 + 0.045, ye + exitH * 0.5 + 0.04, hd + 0.01, 0.09, exitH + 0.08, 0.10, COL.frameDark);
      addFinR(stairCx, ye + exitH + 0.045, hd + 0.01, exitW + 0.18, 0.09, 0.10, COL.frameDark);
      addFinR(stairCx, ye + exitH * 0.5, hd + 0.01, exitW, exitH, 0.06, COL.coolStone);
      addFinR(stairCx, ye + 1.02, hd + 0.05, exitW * 0.78, 0.07, 0.06, COL.metalMid);
      addFinR(stairCx, ye + exitH + 0.27, hd + 0.01, 0.56, 0.16, 0.05, COL.frameDark);
      addBoxR(cabin, stairCx, ye + exitH + 0.27, hd + 0.03, 0.48, 0.10, 0.05, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
    }

    // 7. Static warm-glowing lift cabins inside the glass shafts + slim hoist cables & guide rails
    const defaultFracs = [0.14, 0.56, 0.34, 0.72];
    const carFracs = opts.carPositions || defaultFracs;
    const carW = Math.min(1.36, bayW - 0.34);
    const carH = 2.60;
    const carD = Math.max(1.8, D - 1.10);
    const travelH = Math.max(0.4, shaftH - carH - 0.4);

    for (let i = 0; i < doorCount; i++) {
      const bx = -hw + (i + 0.5) * bayW;
      // Guide rails running full shaft height
      addFinR(bx - carW * 0.5 - 0.05, shaftMidY, 0, 0.07, shaftH, 0.07, COL.metalDark);
      addFinR(bx + carW * 0.5 + 0.05, shaftMidY, 0, 0.07, shaftH, 0.07, COL.metalDark);

      // Lift car positioned at staggered height so cabins read clearly behind the glass at night
      const frac = carFracs[i % carFracs.length];
      const carY = shaftY0 + 0.20 + frac * travelH + carH * 0.5;

      // Cabin floor & roof (matte pale frame, uvV=0.25)
      addBoxR(cabin, bx, carY - carH * 0.5 + 0.11, 0, carW, 0.22, carD, COL.white, COL.timber, COL.metalMid, 0.25);
      addBoxR(cabin, bx, carY + carH * 0.5 - 0.10, 0, carW, 0.20, carD, COL.white, COL.warmWhite, COL.white, 0.25);
      // Warm glowing interior ceiling & core panel (uvV=0.75 -> warm cabin glow!)
      addBoxR(cabin, bx, carY + carH * 0.5 - 0.26, 0, carW - 0.24, 0.12, carD - 0.28, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
      addBoxR(cabin, bx, carY, 0, carW - 0.44, carH * 0.58, carD - 0.52, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
      // 4 slim vertical corner posts (matte pale frame, uvV=0.25)
      const px = carW * 0.5 - 0.06, pz = carD * 0.5 - 0.06;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBoxR(cabin, bx + sx * px, carY, sz * pz, 0.11, carH - 0.38, 0.11, COL.white, COL.white, COL.white, 0.25);
        }
      }

      // Hoist cable above cabin to shaft top
      const cableBot = carY + carH * 0.5;
      const cableLen = Math.max(0.2, shaftY1 - cableBot);
      addFinR(bx, cableBot + cableLen * 0.5, 0, 0.06, cableLen, 0.06, COL.metalDark);
    }

    // Return exact world-space polygons (core + lobby strip) for plantTree() obstacle registration
    const corePoly = [toW(-hw, hd), toW(hw, hd), toW(hw, -hd), toW(-hw, -hd)];
    const lobbyPoly = [toW(-hw - 0.12, hd + lobbyD), toW(hw + 0.12, hd + lobbyD), toW(hw + 0.12, hd), toW(-hw - 0.12, hd)];
    const fullPoly = [
      toW(-hw - 0.25, hd + lobbyD + 0.25),
      toW( hw + 0.25, hd + lobbyD + 0.25),
      toW( hw + 0.25, -hd - 0.25),
      toW(-hw - 0.25, -hd - 0.25),
    ];

    return {
      width: W,
      depth: D,
      lobbyDepth: lobbyD,
      corePoly,
      lobbyPoly,
      fullPoly,
      doorFaceCenter: toW(0, hd),
      doorFaceNormal: { x: -sr, z: cr },
    };
  }

  function update(t, nightK = 0) {
    const nk = Math.max(0, Math.min(1, nightK));
    sharedUniforms.uNightK.value = nk;
    sharedUniforms.uDayLightness.value = GLASS.dayLightness;
    sharedUniforms.uDayInteriorVis.value = GLASS.dayInteriorVisibility;
    sharedUniforms.uGlassRefl.value = GLASS.reflection;

    matCoolLight.emissiveIntensity = 0.45 + 1.25 * nk;
    matWarmGlow.emissiveIntensity = 0.20 + 1.15 * nk;
    matCarCabin.emissiveIntensity = 0.42 + 1.10 * nk;
    matLantern.emissiveIntensity = 0.05 + 2.6 * nk; // (Claude r40) brighter so the landmark reads at night
    matSpineGlow.emissiveIntensity = 0.04 + 2.8 * nk;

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

    // Slow-turning dome-circulation fans under the Spine crown hub (zero allocations)
    for (let fi = 0; fi < animatedFans.length; fi++) {
      const entry = animatedFans[fi];
      const im = entry.mesh;
      const fans = entry.fans;
      for (let i = 0; i < fans.length; i++) {
        const f = fans[i];
        _dummy.position.set(f.x, f.y, f.z);
        _dummy.quaternion.copy(f.baseQuat).multiply(_qSpin.setFromAxisAngle(_axisZ, t * f.speed + f.phase));
        _dummy.scale.set(f.scale, f.scale, f.scale);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }

    // Spine night collars: a slow bright wave climbing the power cables (invisible by day, zero allocations)
    for (let pi = 0; pi < animatedPulses.length; pi++) {
      const entry = animatedPulses[pi];
      const im = entry.mesh;
      const pulses = entry.pulses;
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(0, p.rotY, 0);
        if (nk < 0.015) {
          _dummy.scale.set(0, 0, 0);
        } else {
          const w = 0.5 + 0.5 * Math.sin(p.k - t * 0.35);
          const wave = w * w * w * w * w * w;
          _dummy.scale.set(p.sx * nk, (0.3 + 2.2 * wave) * nk, p.sz * nk);
        }
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
    // Spine mist: streaks drift outward; dimmer and warm-lit at night
    mistTex.streak.offset.y = -((t * 0.05) % 1);
    matMist.opacity = 0.34 - 0.14 * nk;
    matMist.color.copy(MIST_DAY).lerp(MIST_NIGHT, nk);
    for (let fi = 0; fi < animatedFans.length; fi++) {
      const entry = animatedFans[fi];
      const im = entry.mesh;
      const fans = entry.fans;
      for (let i = 0; i < fans.length; i++) {
        const f = fans[i];
        _dummy.position.set(f.x, f.y, f.z);
        _dummy.quaternion.copy(f.baseQuat).multiply(_qSpin.setFromAxisAngle(_axisZ, t * f.speed + f.phase));
        _dummy.scale.set(f.scale, f.scale, f.scale);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }

    // Night heartbeat pulses ascending the Spine's power/data trunks (invisible by day, zero allocations)
    for (let pi = 0; pi < animatedPulses.length; pi++) {
      const entry = animatedPulses[pi];
      const im = entry.mesh;
      const pulses = entry.pulses;
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        if (nk < 0.015) {
          _dummy.position.set(p.x, p.minY, p.z);
          _dummy.rotation.set(0, p.rotY, 0);
          _dummy.scale.set(0, 0, 0);
        } else {
          const u = ((t * p.speed + p.phase) % 1 + 1) % 1;
          const y = p.minY + u * (p.maxY - p.minY);
          const edge = Math.min(1, u * 18, (1 - u) * 18);
          const breath = 0.82 + 0.24 * Math.sin(t * 2.1 + p.phase * 14.0);
          const s = nk * edge * breath;
          _dummy.position.set(p.x, y, p.z);
          _dummy.rotation.set(0, p.rotY, 0);
          _dummy.scale.set(0.56 * s, 7.6 * s, 0.56 * s);
        }
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }

  function report() {
    return {
      treesPlaced: reportState.treesPlaced,
      treesShrunk: reportState.treesShrunk,
      treesSkipped: reportState.treesSkipped,
      clips: reportState.clips.slice(),
    };
  }

  return {
    GLASS,
    controlCentre,
    councilHall,
    liftHub,
    hospital,
    spine,
    liftCore,
    tower,
    skyBridge,
    midRise,
    update,
    report,
    materials: {
      matArch, matMetal, matGreen, matFinInst, matCarCabin,
      matGlass, matClearGlass, matCoolLight, matWarmGlow, matLantern, matSpineGlow, matFar,
    },
  };
}
