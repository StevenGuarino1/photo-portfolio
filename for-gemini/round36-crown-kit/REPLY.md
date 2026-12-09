

<pasted_content id="ec58">
# Future Building Acceptance Check

---

## You

[Attachment: FULL-PASTE.txt]

---

## AI Studio

### ACCEPTANCE CHECK
1. **All 8 builders done and shown on the lab page with stats + notes**: All 8 builders (`controlCentre`, `councilHall`, `liftHub`, `hospital`, `spine`, `tower` variants `a`/`b`/`c`, `skyBridge`, `midRise`) are implemented in `crown-lab/crown-kit.js` and laid out side-by-side on `crown-lab/index.html` with a 1.8 m human figure and 2.5 m narrow electric car next to each, live near/far triangle & draw-call stats, design notes, day/night toggle, far-version toggle, 3-per-variant seeded tower spread toggle, and camera focus/eye-level/sky/cutaway views.
2. **Each looks future (slender/cabled/open), not like an Earth copy; no fire escapes or safety clutter**: All buildings share one cohesive Crown language—pale warm-white slender frames, tension cables and exterior lattices, warm timber soffits under deep cantilevered overhangs, open-sided sky gardens and roofless terraces (no wind/rain), flat working roofs (gardens, solar skins, air-scrubber fins), open active ground floors, and zero fire escapes, gutters, pitched roofs, or kitsch.
3. **The lift hub's shafts clearly go down below the ground**: `liftHub(depth)` builds 8 large clear-glass lift shafts (`7 × 5 m`, housing animated `6 × 4 m` cars) rising 30 m above ground under a cable-hung ring canopy and extending continuously `80 m` below `y = 0` around an open central atrium with intermediate layer rings and a lit lower boarding platform at `-80 m`. The lab pad has a circular cutaway hole directly under the Lift Hub plus a dedicated Cutaway camera button so the subterranean shafts and moving cars are clearly visible.
4. **Day and night both look calm; far versions keep the silhouette; seeded towers look different from each other**: Daytime is light, pale, timber-warm, and lush with planted greens; night fades in warm seeded window interiors (`nightK` 0→1) with calm twilight lighting, keeping the Control Centre's bridge as the only cool-white light. Every builder attaches `userData.far` (1–2 meshes, `<= 2k` tris) preserving its exact silhouette (cables/spires, sky-garden notches, offset hung blocks, subterranean lift core, spine cranes). Tower `seed` varies proportions, sky-garden intervals, offset block count/cantilever directions, fin rhythm, roof layout, and lit-room patterns.
5. **Glass: opaque interior-mapped glass on towers; transparency only on the few see-through parts; shading fins**: Tower and building facades use one shared opaque `MeshStandardMaterial` with `RoomEnvironment` PMREM reflections, a shared canvas window/emissive texture, and a chained `onBeforeCompile` interior-mapping fragment shader (3D room parallax: back wall, floor, ceiling light strip, seeded tint/blinds, warm night occupancy). Real transparency (`transparent: true, depthWrite: false`) is used only on see-through parts (lift shafts, canopy baffles, Control Centre bridge, Council oculus, Hospital transfer vestibule, Sky Bridge balustrades). Shading fins, louvres, rails, planters, and cable anchors are instanced 3D geometry casting crisp shadow lines.
6. **Reality check (FOUNDATION)**:
   - **8 m foundation plinths vs. 1–2 m green-roof soil**: The mound is a hollow roof over the Service Deck with only 1–2 m of soil, so an 8 m solid plinth would protrude into the Service Deck ceiling on flat ground. In reality, the plinth skirt is a slope-matching structural shroud for hilly crown terrain that connects loads into the primary deck trusses underneath and is trimmed where Service Deck clearance is tight.
   - **Lateral stability of slender towers & the 600 m–1,100 m Spine**: Zero wind inside the dome allows 1:12–1:25 slenderness, but city attitude/altitude booster trim (even `0.02–0.05 g`) still induces lateral load; these towers rely on the visible tension cables/outriggers/exoskeletons plus tuned mass dampers anchored directly into the main deck frame below.
   - **Lift Hub 80 m open atrium & shafts**: Connecting the Surface directly down to the Service Deck, Farm Halls, and Industry requires pressure/humidity air-curtain seals at each lower boarding deck so warm moist farm air does not chimney upward through the atrium.
   - **Medical drone landing pad**: Safe inside the wind-free dome provided drone flight corridors stay clear of Spine and Tower A tension cables and Sky Bridges.

### FOUNDATION Conflicts / Later Integration Notes
- No conflicts with locked FOUNDATION rules.
- **Integration notes for the main city build**:
  1. `matGlass.onBeforeCompile` chains any prior `onBeforeCompile` and uses `position`/`normal`/`uv` (never `transformed` before `<begin_vertex>`). When merging into the city, run `WARMUP.compileObject` on one representative mesh during title-screen warm-up so ANGLE D3D11 never compiles the interior-mapping shader mid-flight.
  2. `crown-kit.js` creates zero `THREE.Light` objects and performs zero per-frame allocations inside `update(t, nightK)`. When placing buildings on the sloped mound (`SkyTerrain`), align the Lift Hub shaft cutaway with the Service Deck/Farm Hall layer heights rather than blindly clipping terrain.

---

FILE: crown-lab/crown-kit.js (NEW)
```js
// SKY CITY v2 — Round 36: Crown Building Kit
// Pure ES module with NO imports (THREE is passed in).
// All geometry is deterministic (seeded PRNG), merged per shared material,
// with instanced repeated elements (fins, planters, rails, anchors, animated cars/pods)
// and opaque interior-mapped architectural glass.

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

  // ---------- Cohesive Crown Color Palette (LIGHT, GLASS, AIR + LIVING GREEN) ----------
  const COL = {
    white:      new THREE.Color(0xede9e1),
    warmWhite:  new THREE.Color(0xe5dfd4),
    plinth:     new THREE.Color(0xd5cec1),
    plaza:      new THREE.Color(0xdfd9ce),
    plazaDark:  new THREE.Color(0xcbc4b6),
    timber:     new THREE.Color(0xc9a478),
    timberDark: new THREE.Color(0xb0895c),
    fin:        new THREE.Color(0xf3f0e9),
    finWarm:    new THREE.Color(0xe8e2d6),
    metal:      new THREE.Color(0xd7d3ca),
    metalMid:   new THREE.Color(0xbab6ad),
    frameDark:  new THREE.Color(0x5b5750),
    solar:      new THREE.Color(0x3a4a5a),
    padDeck:    new THREE.Color(0xc8c5bc),
    padAccent:  new THREE.Color(0x4c8a7a),
    green1:     new THREE.Color(0x4f7d47),
    green2:     new THREE.Color(0x639254),
    green3:     new THREE.Color(0x3e6a3c),
    green4:     new THREE.Color(0x78a362),
    soil:       new THREE.Color(0x5c4d3f),
    planter:    new THREE.Color(0xe7e2d8),
    carBody:    new THREE.Color(0xeeeae2),
    podBody:    new THREE.Color(0xece8df),
  };

  // ---------- Shared Window Canvas Textures (color + emissive mask) ----------
  function createWindowTextures() {
    const W = 256, H = 256;
    const cCol = document.createElement('canvas');
    cCol.width = W; cCol.height = H;
    const ctx = cCol.getContext('2d');

    // Subtle warm-tinted clear glass base with horizontal slab-edge band & fine mullion lines
    ctx.fillStyle = '#bccad0';
    ctx.fillRect(0, 0, W, H);
    // Faint vertical reflection gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.0, '#c8d6dc');
    grad.addColorStop(0.55, '#b2c0c8');
    grad.addColorStop(1.0, '#99a8b2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Top/bottom floor spandrel bands
    ctx.fillStyle = '#7e868a';
    ctx.fillRect(0, 0, W, 16);
    ctx.fillRect(0, H - 22, W, 22);
    // Subtle vertical sub-mullions
    ctx.fillStyle = 'rgba(70,74,78,0.35)';
    ctx.fillRect(0, 0, 5, H);
    ctx.fillRect(W - 5, 0, 5, H);
    ctx.fillRect(W * 0.5 - 2, 0, 4, H);
    // Subtle horizontal transom
    ctx.fillStyle = 'rgba(80,84,88,0.25)';
    ctx.fillRect(0, Math.floor(H * 0.28), W, 3);

    const cEm = document.createElement('canvas');
    cEm.width = W; cEm.height = H;
    const ectx = cEm.getContext('2d');
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, W, H);
    const eGrad = ectx.createLinearGradient(0, 20, 0, H - 26);
    eGrad.addColorStop(0.0, '#ffe8be');
    eGrad.addColorStop(0.35, '#ffd796');
    eGrad.addColorStop(1.0, '#c79a58');
    ectx.fillStyle = eGrad;
    ectx.fillRect(8, 20, W - 16, H - 46);
    // Mask mullions dark in emissive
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

  const { texCol: winColorTex, texEm: winEmissiveTex } = createWindowTextures();

  // ---------- Shared Kit Materials ----------
  const sharedUniforms = {
    uNightK: { value: 0.0 },
    uRoomSize: { value: new THREE.Vector3(4.2, FLOOR_H, 5.2) },
  };

  const matArch = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.05,
  });

  const matMetal = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.58,
  });

  const matGreen = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.0,
  });

  const matFinInst = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.08,
  });

  // Opaque interior-mapped glass (NO transparency, full depth, PMREM reflections + 3D parallax rooms)
  const matGlass = new THREE.MeshStandardMaterial({
    color: 0xd0dce0,
    map: winColorTex,
    emissive: new THREE.Color(0xffdfa6),
    emissiveMap: winEmissiveTex,
    emissiveIntensity: 1.0,
    roughness: 0.11,
    metalness: 0.22,
    envMapIntensity: 1.25,
  });

  const prevGlassCompile = matGlass.onBeforeCompile;
  matGlass.onBeforeCompile = (shader, renderer) => {
    if (prevGlassCompile) prevGlassCompile(shader, renderer);
    shader.uniforms.uNightK = sharedUniforms.uNightK;
    shader.uniforms.uRoomSize = sharedUniforms.uRoomSize;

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
        varying vec3 vImWorldPos;
        varying vec3 vImNormal;
        varying vec2 vImUv;

        float imHash( vec2 p ) {
          p = fract( p * vec2( 123.34, 456.21 ) );
          p += dot( p, p + 45.32 );
          return fract( p.x * p.y );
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
          float imFresnel = mix( 0.12, 0.88, pow( 1.0 - ndotv, 3.4 ) );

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

          float hLit = imHash( cell );
          float hTint = imHash( cell + vec2( 19.7, 53.1 ) );
          float hBlind = imHash( cell + vec2( 71.3, 11.9 ) );

          vec3 wallBase = mix(
            vec3( 0.84, 0.79, 0.72 ),
            vec3( 0.73, 0.77, 0.75 ),
            smoothstep( 0.55, 0.95, hTint )
          );
          vec3 floorCol = mix( vec3( 0.56, 0.45, 0.34 ), vec3( 0.68, 0.64, 0.57 ), hBlind );
          vec3 ceilCol  = vec3( 0.95, 0.93, 0.89 );

          vec3 roomCol = wallBase;
          float surfLight = 0.82;
          if ( ty <= tx && ty <= tz ) {
            if ( rd.y > 0.0 ) {
              float strip = smoothstep( 0.18, 0.30, hit.x ) * ( 1.0 - smoothstep( 0.70, 0.82, hit.x ) )
                          * smoothstep( 0.22, 0.38, hit.z ) * ( 1.0 - smoothstep( 0.70, 0.86, hit.z ) );
              roomCol = ceilCol;
              surfLight = 1.05 + 0.55 * strip;
            } else {
              roomCol = floorCol;
              surfLight = 0.70;
            }
          } else if ( tz <= tx ) {
            float dado = smoothstep( 0.30, 0.36, hit.y );
            roomCol = wallBase * mix( 0.72, 0.96, dado );
            surfLight = 0.82;
          } else {
            roomCol = wallBase * 0.84;
            surfLight = 0.76;
          }

          float depthAO = mix( 1.0, 0.50, clamp( hit.z, 0.0, 1.0 ) );
          float spandrel = smoothstep( 0.06, 0.11, fuv.y ) * ( 1.0 - smoothstep( 0.92, 0.97, fuv.y ) );
          float blindDrop = hBlind > 0.68 ? mix( 0.70, 0.88, fract( hBlind * 7.3 ) ) : 1.04;
          float isBlind = smoothstep( blindDrop - 0.02, blindDrop + 0.02, fuv.y );

          vec3 interiorDay = roomCol * surfLight * depthAO * 0.44;
          interiorDay = mix( interiorDay, vec3( 0.78, 0.75, 0.70 ) * 0.46, isBlind * 0.65 );

          float occ = smoothstep( 0.52, 0.60, hLit );
          float dimOcc = smoothstep( 0.30, 0.44, hLit ) * 0.28;
          float roomGlow = max( occ, dimOcc );
          vec3 warmTone = mix( vec3( 1.0, 0.77, 0.46 ), vec3( 1.0, 0.90, 0.72 ), hTint );
          vec3 interiorNight = roomCol * warmTone * surfLight * mix( 0.82, 1.32, hBlind ) * roomGlow * 1.18;
          interiorNight = mix( interiorNight, interiorNight * 0.40, isBlind );

          vec3 visInterior = mix( interiorDay, interiorNight, uNightK );
          diffuseColor.rgb = mix( diffuseColor.rgb, interiorDay * 1.45, ( 1.0 - imFresnel ) * spandrel * ( 1.0 - uNightK * 0.72 ) );
          totalEmissiveRadiance = totalEmissiveRadiance * ( 0.08 + 0.32 * uNightK * roomGlow )
                                + visInterior * spandrel * ( 1.0 - imFresnel * 0.76 ) * mix( 0.42, 1.06, uNightK );
        }`
      );
  };
  matGlass.customProgramCacheKey = () => 'crown-interior-glass-v1';

  // Real transparency ONLY on see-through elements (lift shafts, control floor, canopies)
  const matClearGlass = new THREE.MeshStandardMaterial({
    color: 0xdff0f6,
    roughness: 0.08,
    metalness: 0.10,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.3,
  });

  // Control Centre ONLY: calm cool-white illuminated bridge interior
  const matCoolLight = new THREE.MeshStandardMaterial({
    color: 0xd8eefc,
    emissive: new THREE.Color(0x9ed8ff),
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.1,
  });

  // Warm illuminated accents (hospital landing beacons, lift cars, spine pods)
  const matWarmGlow = new THREE.MeshStandardMaterial({
    color: 0xf7efe0,
    emissive: new THREE.Color(0xffd28c),
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.15,
  });

  // Far-LOD shared material (opaque vertex-colored)
  const matFar = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.65,
    metalness: 0.15,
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

    addBox(cx, cy, cz, sx, sy, sz, cSide, cTop, cBot) {
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const x0 = cx - hx, x1 = cx + hx;
      const y0 = cy - hy, y1 = cy + hy;
      const z0 = cz - hz, z1 = cz + hz;
      const cs = cSide || COL.white;
      const ct = cTop || cs;
      const cb = cBot || cs;
      // +Z front
      this.addQuad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, cs);
      // -Z back
      this.addQuad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, cs);
      // +X right
      this.addQuad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, cs);
      // -X left
      this.addQuad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, cs);
      // +Y top
      this.addQuad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, ct);
      // -Y bottom (soffit)
      this.addQuad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, cb);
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
        // Outer wall
        this.addQuad(o0.x, y0, o0.z, o1.x, y0, o1.z, o1.x, y1, o1.z, o0.x, y1, o0.z, cs);
        // Inner wall (facing center)
        this.addQuad(i1.x, y0, i1.z, i0.x, y0, i0.z, i0.x, y1, i0.z, i1.x, y1, i1.z, cs);
        // Top (+Y)
        this.addQuad(o0.x, y1, o0.z, o1.x, y1, o1.z, i1.x, y1, i1.z, i0.x, y1, i0.z, ct);
        // Bottom (-Y soffit)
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

    // Faceted low-poly organic foliage mound / shrub / stylized tree canopy
    addFoliageBlob(cx, cy, cz, rx, ry, rz, c) {
      const col = c || COL.green1;
      const segs = 6;
      const topY = cy + ry, botY = cy - ry * 0.45, midY = cy + ry * 0.15;
      const ring = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const jitter = (i % 2 === 0) ? 1.0 : 0.86;
        ring.push({ x: cx + Math.cos(a) * rx * jitter, z: cz - Math.sin(a) * rz * jitter });
      }
      for (let i = 0; i < segs; i++) {
        const p0 = ring[i], p1 = ring[(i + 1) % segs];
        this.addTri(cx, topY, cz, p0.x, midY, p0.z, p1.x, midY, p1.z, col);
        this.addTri(cx, botY, cz, p1.x, midY, p1.z, p0.x, midY, p0.z, col);
      }
    }

    addTree(cx, y0, cz, h, crownR, rng) {
      const trunkH = h * 0.42;
      this.addCyl(cx, y0, cz, 0.18, 0.11, y0 + trunkH, 5, COL.soil, COL.soil, COL.soil, true);
      const greens = [COL.green1, COL.green2, COL.green3, COL.green4];
      const c1 = greens[Math.floor(rng() * greens.length)];
      const c2 = greens[Math.floor(rng() * greens.length)];
      this.addFoliageBlob(cx, y0 + trunkH + crownR * 0.55, cz, crownR, crownR * 0.85, crownR, c1);
      this.addFoliageBlob(
        cx + (rng() - 0.5) * crownR * 0.65,
        y0 + trunkH + crownR * 0.95,
        cz + (rng() - 0.5) * crownR * 0.65,
        crownR * 0.72, crownR * 0.65, crownR * 0.72, c2
      );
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

    get triCount() {
      return (this.idx.length / 3) | 0;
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

  // ---------- Instanced Box Collector (fins, louvres, rails, anchors, planters) ----------
  const _dummy = new THREE.Object3D();
  const _qTmp = new THREE.Quaternion();
  const _upY = new THREE.Vector3(0, 1, 0);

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
      // Outward normal for CCW edge (dx, 0, dz) x (0, 1, 0) = (-dz, 0, dx) -> wait:
      // cross((dx,0,dz), (0,1,0)) = (0*0 - dz*1, dz*0 - dx*0, dx*1 - 0*0) = (-dz, 0, dx)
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
      // Top slim handrail
      fins.add((a.x + b.x) * 0.5, y + railH, (a.z + b.z) * 0.5, 0.08, 0.07, len, rotY, COL.metalMid);
      const posts = Math.max(1, Math.floor(len / postSpacing));
      for (let k = 0; k < posts; k++) {
        const t = k / posts;
        fins.add(a.x + dx * t, y + railH * 0.5, a.z + dz * t, 0.07, railH, 0.07, rotY, COL.metalMid);
      }
    }
  }

  function addCable(metal, fins, a, b, radius = 0.14, anchorSize = 0.65) {
    metal.addTube(a.x, a.y, a.z, b.x, b.y, b.z, radius, radius, 5, COL.metal);
    if (anchorSize > 0 && fins) {
      fins.add(a.x, a.y, a.z, anchorSize, anchorSize * 0.7, anchorSize, 0, COL.metalMid);
      fins.add(b.x, b.y, b.z, anchorSize, anchorSize * 0.7, anchorSize, 0, COL.metalMid);
    }
  }

  function addPlanterStrip(fins, green, pts, y, width = 1.4, lush = 1.0, rng) {
    const greens = [COL.green1, COL.green2, COL.green3, COL.green4];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 2.2) continue;
      const rotY = Math.atan2(dx, dz);
      fins.add((a.x + b.x) * 0.5, y + 0.35, (a.z + b.z) * 0.5, width, 0.68, len * 0.92, rotY, COL.planter);
      const blobs = Math.max(1, Math.floor((len / 2.6) * lush));
      for (let k = 0; k < blobs; k++) {
        const t = (k + 0.5) / blobs;
        const bx = a.x + dx * t + (rng() - 0.5) * 0.4;
        const bz = a.z + dz * t + (rng() - 0.5) * 0.4;
        const r = (0.75 + rng() * 0.65) * Math.min(1.3, width * 0.75);
        const col = greens[Math.floor(rng() * greens.length)];
        green.addFoliageBlob(bx, y + 0.72 + r * 0.35, bz, r, r * 0.72, r, col);
      }
    }
  }

  function addActiveGroundFloor(arch, glass, fins, green, outerPts, y0, lobbyH, rng, uSeed = 0) {
    const glassPts = insetPoly(outerPts, 2.4);
    // Warm glazed double-height ground lobby
    addGlassBand(glass, glassPts, y0, y0 + lobbyH, 4.0, uSeed + 3);
    // Deep warm-timber soffit canopy slab above lobby
    arch.addPolyPrism(insetPoly(outerPts, -1.0), y0 + lobbyH - 0.52, y0 + lobbyH + 0.08, COL.white, COL.warmWhite, COL.timber);
    // Slender perimeter colonnade columns + shaded street seating
    for (let i = 0; i < outerPts.length; i++) {
      const a = outerPts[i], b = outerPts[(i + 1) % outerPts.length];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const spans = Math.max(1, Math.round(len / 7.5));
      for (let k = 0; k < spans; k++) {
        const t = k / spans;
        const px = a.x + dx * t, pz = a.z + dz * t;
        arch.addCyl(px, y0, pz, 0.34, 0.28, y0 + lobbyH - 0.48, 6, COL.white, COL.white, COL.white, true);
      }
      // Outdoor shaded bench + planter on alternating bays
      if (len > 7 && i % 2 === 0) {
        const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
        const nx = -dz / len, nz = dx / len;
        const rotY = Math.atan2(dx, dz);
        fins.add(mx - nx * 1.1, y0 + 0.35, mz - nz * 1.1, 0.75, 0.45, 3.2, rotY, COL.timber);
        fins.add(mx + nx * 0.3, y0 + 0.32, mz + nz * 0.3, 1.1, 0.62, 2.8, rotY, COL.planter);
        green.addFoliageBlob(mx + nx * 0.3, y0 + 0.95, mz + nz * 0.3, 1.0, 0.72, 1.0, COL.green2);
      }
    }
  }

  function addWorkingRoof(arch, fins, green, pts, y, rng, { trees = 4, solar = true, scrubbers = true } = {}) {
    // Low parapet rim
    const inner = insetPoly(pts, 1.4);
    arch.addPolyRing(pts, inner, y, y + 0.85, COL.white, COL.warmWhite, COL.white);
    // Find bounding box of inner roof
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const p of inner) {
      if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
    }
    const w = maxX - minX, d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;

    // Planted roof lawn / garden bed
    const lawnPts = insetPoly(inner, 1.1);
    green.addPolyPrism(lawnPts, y + 0.02, y + 0.32, COL.soil, COL.green2, COL.soil, true);

    // Subtle timber roof boardwalk
    arch.addBox(cx, y + 0.24, cz, w * 0.52, 0.22, 2.2, COL.timber, COL.timber, COL.timber);

    // Solar skin panel array on one side
    if (solar && w > 12 && d > 10) {
      const pw = Math.min(w * 0.36, 14), pd = Math.min(d * 0.28, 9);
      arch.addBox(cx - w * 0.16, y + 0.55, cz - d * 0.18, pw, 0.18, pd, COL.metalMid, COL.solar, COL.metalMid);
    }

    // Air-scrubber pale fin bank on opposite edge
    if (scrubbers && w > 10) {
      const bankX = cx + w * 0.18, bankZ = cz - d * 0.16;
      const nFins = 6;
      for (let i = 0; i < nFins; i++) {
        fins.add(bankX + (i - (nFins - 1) * 0.5) * 0.9, y + 1.45, bankZ, 0.14, 2.4, 3.2, 0, COL.finWarm);
      }
    }

    // Roof trees & shrubs
    for (let i = 0; i < trees; i++) {
      const ang = (i / Math.max(1, trees)) * Math.PI * 2 + rng() * 0.7;
      const rad = 0.22 + rng() * 0.22;
      const tx = cx + Math.cos(ang) * w * rad;
      const tz = cz + Math.sin(ang) * d * rad;
      green.addTree(tx, y + 0.28, tz, 3.4 + rng() * 2.2, 1.6 + rng() * 0.9, rng);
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

    // Rounded octagonal stepped footprint (~90 m x 76 m)
    const basePts = makePoly(12, 45, 38, Math.PI / 12);
    addPlinth(arch, basePts, 0.8);

    // Grand circular approach steps on front (+Z)
    for (let s = 0; s < 3; s++) {
      const stepPts = makePoly(12, 46.5 - s * 1.1, 39.5 - s * 1.0, Math.PI / 12);
      arch.addPolyPrism(stepPts, s * 0.28, (s + 1) * 0.28, COL.plaza, COL.plaza, COL.plinth, true);
    }

    // Active ground floor (lobby + arcade columns)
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
      arch.addPolyPrism(slab, t.y0 + t.h - 0.46, t.y0 + t.h, COL.white, COL.warmWhite, COL.timber);
      // Terrace planter strip along the outer rim of each step
      addPlanterStrip(fins, green, makePoly(12, t.rx + 1.1, t.rz + 1.0, Math.PI / 12), t.y0, 1.0, 0.7, rng);
    }

    // Floor 5 (y = 16.8 -> 19.6): recessed core wrapped in a lush ring garden
    const yGarden = 6.0 + FLOOR_H * 3;
    const corePts = makePoly(12, 22, 18.5, Math.PI / 12);
    addGlassBand(glass, corePts, yGarden, yGarden + 2.8, 4.0, 41);
    const gardenRingPts = makePoly(12, 31.5, 26.0, Math.PI / 12);
    green.addPolyRing(gardenRingPts, makePoly(12, 23.2, 19.6, Math.PI / 12), yGarden + 0.02, yGarden + 0.45, COL.soil, COL.green2, COL.soil);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.15;
      green.addTree(Math.cos(a) * 27.5, yGarden + 0.35, -Math.sin(a) * 22.8, 3.2, 1.7, rng);
    }

    // Floor 6 (y = 19.6 -> 25.4): THE BRIDGE — 360° panoramic transparent glass deck + cool-white interior!
    const yBridge = yGarden + 2.8;
    const bridgeH = 5.6;
    const bridgeOuter = makePoly(16, 34, 28, 0);
    const bridgeSlab = makePoly(16, 36.2, 30.0, 0);
    // Floor deck of Bridge (with warm timber soffit hovering over the ring garden)
    arch.addPolyPrism(bridgeSlab, yBridge - 0.65, yBridge, COL.white, COL.plaza, COL.timber);
    // Panoramic real-transparent glass ring (slightly tilted outward like an air-traffic/ship bridge!)
    for (let i = 0; i < 16; i++) {
      const p0 = bridgeOuter[i], p1 = bridgeOuter[(i + 1) % 16];
      const q0 = { x: p0.x * 1.045, z: p0.z * 1.045 };
      const q1 = { x: p1.x * 1.045, z: p1.z * 1.045 };
      clear.addQuad(p0.x, yBridge, p0.z, p1.x, yBridge, p1.z, q1.x, yBridge + bridgeH, q1.z, q0.x, yBridge + bridgeH, q0.z, COL.white);
      // Slim angled mullions
      fins.addOriented(
        { x: p0.x, y: yBridge, z: p0.z },
        { x: q0.x, y: yBridge + bridgeH, z: q0.z },
        0.16, 0.24, COL.metalMid
      );
    }

    // Bridge interior operations pit, tiered control desks & CALM COOL-WHITE lighting (ONLY cool light)
    arch.addCyl(0, yBridge, 0, 14, 14, yBridge + 0.65, 16, COL.warmWhite, COL.plazaDark, COL.warmWhite);
    arch.addPolyRing(makePoly(16, 24, 19.5), makePoly(16, 20.5, 16.5), yBridge, yBridge + 1.05, COL.frameDark, COL.metalMid, COL.frameDark);
    // Calm cool-white glowing ceiling halo + central holographic ops table ring
    cool.addPolyRing(makePoly(16, 31, 25.5), makePoly(16, 24, 19.8), yBridge + bridgeH - 0.35, yBridge + bridgeH - 0.12, COL.white, COL.white, COL.white);
    cool.addPolyRing(makePoly(16, 13.5, 11.0), makePoly(16, 9.5, 7.6), yBridge + 0.7, yBridge + 1.15, COL.white, COL.white, COL.white);
    cool.addCyl(0, yBridge + 0.65, 0, 4.2, 4.2, yBridge + 1.05, 12, COL.white, COL.white, COL.white);

    // Wafer-thin cantilevered winged roof disc stayed by radial tension cables from central mast
    const yRoof = yBridge + bridgeH;
    const roofPts = makePoly(16, 40.5, 34.0, 0);
    arch.addPolyPrism(roofPts, yRoof, yRoof + 0.72, COL.white, COL.warmWhite, COL.white);
    arch.addPolyPrism(makePoly(16, 25, 20.5, 0), yRoof + 0.72, yRoof + 1.45, COL.warmWhite, COL.solar, COL.white);

    // Central streamlined sensor/comms mast + radial stay cables (in arch with metallic tint to keep <= 6 DCs)
    const mastTop = yRoof + 13.5;
    arch.addCyl(0, yRoof + 1.2, 0, 2.2, 0.38, mastTop, 10, COL.metal, COL.metal, COL.metal);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rx = Math.cos(a) * 37.5, rz = -Math.sin(a) * 31.2;
      arch.addTube(0, mastTop - 2.2, 0, rx, yRoof + 0.65, rz, 0.09, 0.09, 4, COL.metalMid);
      fins.add(rx, yRoof + 0.85, rz, 0.55, 0.55, 0.55, 0, COL.metalMid);
    }

    // 6 draw calls exact: arch, glass, green, clear, cool, fins
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    addMeshFromBucket(group, cool, matCoolLight, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // Far LOD (2 meshes: main tiered silhouette + glowing cool-white bridge ring)
    const farGroup = new THREE.Group();
    const farBody = new GeoBucket();
    farBody.addPolyPrism(makePoly(10, 44, 37), -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
    farBody.addPolyPrism(makePoly(10, 39, 32), 1.0, 16.8, COL.warmWhite, COL.green2, COL.white);
    farBody.addPolyPrism(makePoly(10, 40.5, 34), yRoof, yRoof + 1.2, COL.white, COL.warmWhite, COL.white);
    farBody.addCyl(0, yRoof + 1.0, 0, 1.8, 0.4, mastTop, 6, COL.metal, COL.metal, COL.metal);
    const farCool = new GeoBucket();
    farCool.addPolyPrism(makePoly(10, 35, 29), yBridge, yRoof, COL.white, COL.white, COL.white);
    addMeshFromBucket(farGroup, farBody, matFar, true, true);
    addMeshFromBucket(farGroup, farCool, matCoolLight, false, false);

    return finalizeBuilding(
      group, farGroup,
      'The city bridge: tiered shaded ops decks beneath a 360° glass command floor with calm cool-white lighting.',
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

    // Stepped civic podium (~68 m x 56 m) with plinth down to -8 m
    const podBase = makeChamferRect(68, 56, 4);
    addPlinth(arch, podBase, 0.6);
    for (let s = 0; s < 5; s++) {
      const w = 66 - s * 1.8, d = 54 - s * 1.6;
      arch.addPolyPrism(makeChamferRect(w, d, 3.5), 0.6 + s * 0.36, 0.6 + (s + 1) * 0.36, COL.plaza, COL.plaza, COL.plinth, true);
    }
    const yPodium = 2.4;

    // Flanking civic botanical terraces along left/right edges of podium
    for (const side of [-1, 1]) {
      const gx = side * 26.5;
      arch.addBox(gx, yPodium + 0.25, 0, 5.2, 0.5, 36, COL.white, COL.plazaDark, COL.white);
      green.addBox(gx, yPodium + 0.55, 0, 4.4, 0.35, 34.8, COL.soil, COL.green2, COL.soil);
      for (let k = -3; k <= 3; k++) {
        green.addTree(gx, yPodium + 0.65, k * 4.8, 3.8 + (k % 2) * 0.7, 1.8, rng);
      }
    }

    // Open public hall & central elliptical glazed assembly chamber (38 m x 28 m, 12.6 m tall)
    const chamberH = 12.6;
    const chPts = makePoly(16, 19, 14, 0);
    addGlassBand(glass, chPts, yPodium, yPodium + chamberH, 3.8, 63);
    addFinArray(fins, chPts, yPodium, yPodium + chamberH, 1.85, 0.95, 0.14, COL.fin);

    // Open-air wraparound public gallery floor at mid-height (no rain!)
    const yGal = yPodium + 6.2;
    const galOuter = makePoly(16, 23.2, 17.8, 0);
    arch.addPolyRing(galOuter, chPts, yGal - 0.45, yGal, COL.white, COL.plaza, COL.timber);
    addBalconyRail(fins, insetPoly(galOuter, 0.2), yGal, 1.05, 3.0);

    // Sculptural open exterior stair linking podium to public gallery on +Z side
    const steps = 14;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const sx = -10 + t * 14;
      const sz = 16.5 + Math.sin(t * Math.PI) * 2.2;
      const sy = yPodium + t * (yGal - yPodium);
      arch.addBox(sx, sy + 0.14, sz, 1.2, 0.28, 3.2, COL.white, COL.plaza, COL.timber);
    }

    // Chamber roof ring + recessed warm interior ceiling
    const yTopCh = yPodium + chamberH;
    arch.addPolyRing(makePoly(16, 20.5, 15.2), makePoly(16, 11, 8), yTopCh - 0.5, yTopCh + 0.2, COL.white, COL.warmWhite, COL.timber);

    // Light FLOATING ROOF (64 m x 52 m) carried on 16 ultra-slender tapered perimeter columns
    const yRoof = yPodium + 17.6;
    const roofOuter = makeChamferRect(64, 52, 5.5);
    const roofOculus = makePoly(16, 11.5, 8.5, 0);
    // Floating roof canopy with recessed central oculus skylight
    // Build roof as 4 slabs framing the elliptical oculus + slim fascia ring
    arch.addPolyPrism(roofOuter, yRoof, yRoof + 1.15, COL.white, COL.warmWhite, COL.timber);
    // Warm timber underside coffers (instanced ribs under the floating roof)
    for (let i = -5; i <= 5; i++) {
      const rx = i * 5.2;
      if (Math.abs(rx) < 11) continue;
      fins.add(rx, yRoof - 0.24, 0, 0.28, 0.46, 46, 0, COL.timber);
    }

    // 16 ultra-slender columns around the perimeter + delicate diagonal tension cable ties near capitals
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
      // Four light tension collar struts fanning out into the floating roof soffit
      const angs = [0.7, 2.3, 3.9, 5.5];
      for (const a of angs) {
        metal.addTube(
          c.x, yRoof - 3.6, c.z,
          c.x + Math.cos(a) * 2.4, yRoof, c.z + Math.sin(a) * 2.4,
          0.06, 0.06, 4, COL.metalMid
        );
      }
    }

    // Clear-glass central oculus lantern rising gently above the floating roof
    for (let i = 0; i < 16; i++) {
      const a = roofOculus[i], b = roofOculus[(i + 1) % 16];
      clear.addQuad(a.x, yRoof + 1.15, a.z, b.x, yRoof + 1.15, b.z, b.x * 0.85, yRoof + 3.0, b.z * 0.85, a.x * 0.85, yRoof + 3.0, a.z * 0.85, COL.white);
      metal.addTube(a.x, yRoof + 1.15, a.z, a.x * 0.85, yRoof + 3.0, a.z * 0.85, 0.09, 0.09, 4, COL.metal);
    }
    clear.addPolyPrism(makePoly(16, 9.8, 7.2), yRoof + 2.95, yRoof + 3.05, COL.white, COL.white, COL.white);

    // Rooftop subtle green border strips on the floating roof
    addPlanterStrip(fins, green, makeChamferRect(59, 47, 4.5), yRoof + 1.15, 1.6, 0.65, rng);

    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // Far LOD (1 mesh)
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    farB.addPolyPrism(podBase, -PLINTH_D, yPodium, COL.plinth, COL.plaza, COL.plinth);
    farB.addPolyPrism(makePoly(10, 19, 14), yPodium, yRoof, COL.warmWhite, COL.white, COL.white);
    farB.addPolyPrism(roofOuter, yRoof, yRoof + 1.4, COL.white, COL.warmWhite, COL.timber);
    for (let i = 0; i < colPositions.length; i += 2) {
      const c = colPositions[i];
      farB.addCyl(c.x, yPodium, c.z, 0.48, 0.36, yRoof, 5, COL.white, COL.white, COL.white);
    }
    addMeshFromBucket(farGroup, farB, matFar);

    return finalizeBuilding(
      group, farGroup,
      'Dignified open civic hall: a wide timber-soffited floating roof on slim cabled columns over a terraced public gallery.',
      600
    );
  }

  // ============================================================================
  // 3. CENTRAL LIFT HUB (8 glass shafts above & below ground + moving cars)
  // ============================================================================
  function liftHub(depth = 80) {
    const rng = mulberry32(mixSeed(seed, 303));
    const group = new THREE.Group();
    group.name = 'CentralLiftHub';
    const D = Math.max(24, depth);

    const arch = new GeoBucket();
    const metal = new GeoBucket();
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const fins = new InstCollector();

    // Round paved plaza (~140 m diameter, R = 70 m) with central atrium/shaft cutaway (R = 26 m)
    const plazaOuter = makePoly(32, 70, 70);
    const plazaInner = makePoly(32, 26.2, 26.2);
    // Plinth skirt down 8 m around plaza outer rim
    arch.addPolyRing(plazaOuter, makePoly(32, 66, 66), -PLINTH_D, 0.0, COL.plinth, COL.plaza, COL.plinth);
    // Main surface plaza disc with cutaway center so underground shafts are visible!
    arch.addPolyRing(plazaOuter, plazaInner, -0.8, 0.25, COL.plinth, COL.plaza, COL.plinth);
    // Decorative concentric paving band + curb around shaft opening
    arch.addPolyRing(makePoly(32, 46, 46), makePoly(32, 43.5, 43.5), 0.25, 0.34, COL.plazaDark, COL.plazaDark, COL.plazaDark);
    arch.addPolyRing(makePoly(32, 27.6, 27.6), plazaInner, 0.25, 0.72, COL.white, COL.warmWhite, COL.white);
    addBalconyRail(fins, makePoly(24, 26.6, 26.6), 0.72, 1.05, 3.6);

    // Plaza planting rings, shade trees, and curved timber seating
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + 0.12;
      const a1 = a0 + 0.42;
      const midA = (a0 + a1) * 0.5;
      const bx = Math.cos(midA) * 53, bz = -Math.sin(midA) * 53;
      const rotY = midA + Math.PI * 0.5;
      // Planter island + trees
      arch.addCyl(bx, 0.25, bz, 6.2, 6.0, 0.85, 8, COL.white, COL.soil, COL.white);
      green.addCyl(bx, 0.78, bz, 5.6, 5.6, 1.02, 8, COL.green2, COL.green2, COL.soil);
      green.addTree(bx + Math.cos(a0) * 2.1, 0.9, bz - Math.sin(a0) * 2.1, 5.4 + rng() * 1.8, 2.6, rng);
      green.addTree(bx - Math.cos(a0) * 1.9, 0.9, bz + Math.sin(a0) * 1.9, 4.2 + rng() * 1.5, 2.1, rng);
      // Shaded curved timber bench closer to the hub
      const sx = Math.cos(midA) * 38.5, sz = -Math.sin(midA) * 38.5;
      fins.add(sx, 0.65, sz, 1.1, 0.55, 6.2, rotY, COL.timber);
    }

    // Calm, light CHECKPOINT GATE LINE at the surface exits on the way UP (R = 28.8 m)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const gx = Math.cos(a) * 29.2, gz = -Math.sin(a) * 29.2;
      const rotY = a + Math.PI * 0.5;
      // Sleek open pale portal frame + soft translucent checkpoint fin
      fins.add(gx - Math.sin(a) * 2.6, 1.85, gz - Math.cos(a) * 2.6, 0.24, 3.2, 0.65, rotY, COL.white);
      fins.add(gx + Math.sin(a) * 2.6, 1.85, gz + Math.cos(a) * 2.6, 0.24, 3.2, 0.65, rotY, COL.white);
      fins.add(gx, 3.45, gz, 5.6, 0.22, 0.72, rotY, COL.white);
      fins.add(gx, 1.15, gz, 4.4, 0.08, 0.14, rotY, COL.timber);
    }

    // Ring of 8 LARGE GLASS LIFT SHAFTS (radius 19 m around open sunlit central atrium R = 13 m)
    // Rising 30 m ABOVE ground and running continuously `depth` m BELOW ground!
    const shaftR = 19.0;
    const aboveH = 30.0;
    const belowY = -D;
    const shaftW = 6.8, shaftD = 4.8; // fits 6 x 4 m double-capacity cars cleanly
    const carConfigs = [];

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sx = Math.cos(a) * shaftR, sz = -Math.sin(a) * shaftR;
      const ca = Math.cos(a), sa = -Math.sin(a);
      // Tangent vector along ring: (-sa, ca) -> actually derivative of (cos a, -sin a) is (-sin a, -cos a)
      const tx = -Math.sin(a), tz = -Math.cos(a);

      // 4 corners of rectangular shaft oriented tangentially (width along ring, depth radial)
      const hw = shaftW * 0.5, hd = shaftD * 0.5;
      const corners = [
        { x: sx - tx * hw + ca * hd, z: sz - tz * hw + sa * hd },
        { x: sx + tx * hw + ca * hd, z: sz + tz * hw + sa * hd },
        { x: sx + tx * hw - ca * hd, z: sz + tz * hw - sa * hd },
        { x: sx - tx * hw - ca * hd, z: sz - tz * hw - sa * hd },
      ];

      // Continuous crystal-clear glass tube from belowY (-depth) up to +30 m
      for (let e = 0; e < 4; e++) {
        const p0 = corners[e], p1 = corners[(e + 1) % 4];
        clear.addQuad(p0.x, belowY, p0.z, p1.x, belowY, p1.z, p1.x, aboveH, p1.z, p0.x, aboveH, p0.z, COL.white);
      }

      // 4 continuous vertical steel guide rails per shaft (instanced boxes)
      const totalH = aboveH - belowY;
      const midY = (aboveH + belowY) * 0.5;
      const rotY = Math.atan2(ca, sa);
      for (const c of corners) {
        fins.add(c.x, midY, c.z, 0.26, totalH, 0.26, rotY, COL.metalMid);
      }

      // Horizontal shaft collar rings every 10 m
      for (let y = belowY; y <= aboveH; y += 10) {
        fins.add(sx, y, sz, shaftD + 0.4, 0.24, 0.22, rotY, COL.white);
      }

      // Boarding bridge walkway connecting shaft outward to surface plaza at y = 0
      const bx = Math.cos(a) * 24.0, bz = -Math.sin(a) * 24.0;
      fins.add(bx, 0.05, bz, 5.2, 0.36, 4.6, rotY, COL.timber);

      carConfigs.push({
        x: sx, z: sz, rotY,
        phase: (i / 8) * Math.PI * 2,
        speed: 0.24 + (i % 3) * 0.045,
        minY: belowY + 3.2,
        maxY: aboveH - 4.0,
      });
    }

    // SUBTERRANEAN ATRIUM STRUCTURE: intermediate deck rings (Service Deck, Farm Halls, Industry)
    const levels = [
      { y: -18, label: 'ServiceDeck' },
      { y: -42, label: 'FarmHalls' },
      { y: -62, label: 'Industry' },
    ];
    for (const lv of levels) {
      if (lv.y <= belowY + 6) continue;
      arch.addPolyRing(makePoly(24, 27.5, 27.5), makePoly(24, 22.8, 22.8), lv.y - 0.8, lv.y, COL.warmWhite, COL.plaza, COL.timber);
      // Inner atrium structural bracing ring
      arch.addPolyRing(makePoly(24, 15.2, 15.2), makePoly(24, 13.0, 13.0), lv.y - 0.7, lv.y, COL.white, COL.plazaDark, COL.white);
      // Radial skywalk spokes linking inner ring to outer deck
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        metal.addTube(
          Math.cos(a) * 14.5, lv.y - 0.35, -Math.sin(a) * 14.5,
          Math.cos(a) * 23.2, lv.y - 0.35, -Math.sin(a) * 23.2,
          0.32, 0.32, 4, COL.metal
        );
      }
    }

    // LOWER BOARDING PLATFORM at y = -depth (wide bright transfer concourse)
    arch.addPolyPrism(makePoly(24, 34, 34), belowY - 2.6, belowY, COL.plinth, COL.plaza, COL.plinth);
    arch.addPolyRing(makePoly(24, 33.2, 33.2), makePoly(24, 14.0, 14.0), belowY, belowY + 0.35, COL.warmWhite, COL.timber, COL.warmWhite);
    arch.addCyl(0, belowY, 0, 7.5, 6.2, belowY + 1.4, 16, COL.white, COL.green2, COL.white);
    // Vertical perimeter structural ribs framing the subterranean cutaway cylinder
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const rx = Math.cos(a) * 26.8, rz = -Math.sin(a) * 26.8;
      metal.addTube(rx, belowY, rz, rx, 0.2, rz, 0.45, 0.45, 6, COL.metal);
    }

    // ABOVE GROUND: Cable-hung light RING CANOPY tying all 8 shafts at y = 30 m
    const canopyOuter = makePoly(32, 36.5, 36.5);
    const canopyInner = makePoly(32, 12.2, 12.2);
    arch.addPolyRing(canopyOuter, makePoly(32, 33.8, 33.8), aboveH - 0.55, aboveH + 0.35, COL.white, COL.warmWhite, COL.timber);
    arch.addPolyRing(makePoly(32, 14.5, 14.5), canopyInner, aboveH - 0.55, aboveH + 0.35, COL.white, COL.warmWhite, COL.timber);
    // Translucent glass ring canopy membrane
    clear.addPolyRing(makePoly(32, 34.0, 34.0), makePoly(32, 14.3, 14.3), aboveH + 0.1, aboveH + 0.22, COL.white, COL.white, COL.white);
    // Radial warm-timber soffit ribs beneath canopy
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rMid = 24.2;
      fins.add(Math.cos(a) * rMid, aboveH - 0.22, -Math.sin(a) * rMid, 0.22, 0.42, 19.6, a + Math.PI * 0.5, COL.timber);
    }

    // 8 slender perimeter suspension masts + radial tension cables supporting the floating ring canopy
    const mastR = 39.5;
    const mastH = aboveH + 12.0;
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const mx = Math.cos(a) * mastR, mz = -Math.sin(a) * mastR;
      // Slightly raked outward futuristic mast
      const topX = Math.cos(a) * (mastR + 2.8), topZ = -Math.sin(a) * (mastR + 2.8);
      metal.addTube(mx, 0.2, mz, topX, mastH, topZ, 0.55, 0.22, 6, COL.white);
      // Tension cables to outer & inner canopy rings + backstay down to plaza anchor
      addCable(metal, fins, { x: topX, y: mastH - 0.8, z: topZ }, { x: Math.cos(a) * 35.5, y: aboveH + 0.3, z: -Math.sin(a) * 35.5 }, 0.10, 0.45);
      addCable(metal, fins, { x: topX, y: mastH - 0.8, z: topZ }, { x: Math.cos(a) * 14.0, y: aboveH + 0.3, z: -Math.sin(a) * 14.0 }, 0.09, 0.40);
      addCable(metal, fins, { x: topX, y: mastH - 0.8, z: topZ }, { x: Math.cos(a) * 51.0, y: 0.3, z: -Math.sin(a) * 51.0 }, 0.11, 0.65);
    }

    // Animated InstancedMesh of 8 large warm-lit Lift Cars (6.0 x 4.0 x 3.4 m)
    const carInst = new THREE.InstancedMesh(unitBoxGeo, matWarmGlow, 8);
    for (let i = 0; i < 8; i++) {
      const c = carConfigs[i];
      _dummy.position.set(c.x, 4 + i * 2, c.z);
      _dummy.rotation.set(0, c.rotY, 0);
      _dummy.scale.set(4.0, 3.4, 6.0);
      _dummy.updateMatrix();
      carInst.setMatrixAt(i, _dummy.matrix);
      carInst.setColorAt(i, COL.carBody);
    }
    carInst.instanceMatrix.needsUpdate = true;
    if (carInst.instanceColor) carInst.instanceColor.needsUpdate = true;
    carInst.castShadow = false;
    carInst.receiveShadow = false;
    animatedLifts.push({ mesh: carInst, cars: carConfigs });

    // 6 draw calls exact: arch, metal, green, clear, fins, carInst
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);
    group.add(carInst);

    // Far LOD (2 meshes: plaza + canopy + subterranean core, translucent shafts)
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    farB.addPolyRing(makePoly(16, 70, 70), makePoly(16, 26, 26), -PLINTH_D, 0.3, COL.plinth, COL.plaza, COL.plinth);
    farB.addPolyRing(makePoly(16, 36.5, 36.5), makePoly(16, 12.2, 12.2), aboveH - 0.6, aboveH + 0.6, COL.white, COL.warmWhite, COL.timber);
    farB.addPolyPrism(makePoly(12, 34, 34), belowY - 2.4, belowY, COL.plinth, COL.plaza, COL.plinth);
    farB.addCyl(0, belowY, 0, 22, 22, aboveH, 8, COL.metal, COL.metal, COL.metal, true);
    const farG = new GeoBucket();
    farG.addCyl(0, belowY, 0, 23, 23, aboveH, 8, COL.white, COL.white, COL.white, true);
    addMeshFromBucket(farGroup, farB, matFar);
    addMeshFromBucket(farGroup, farG, matClearGlass, false, false);

    return finalizeBuilding(
      group, farGroup,
      `Main vertical artery: 8 clear-glass shafts (30 m above, ${D} m below) with moving 30–40 person cars, cable canopy & surface checkpoint.`,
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

    // Footprint ~78 m x 54 m, stepping down toward south (+Z) for sunlit healing terraces
    const basePts = makeChamferRect(78, 54, 6);
    addPlinth(arch, basePts, 0.5);

    // Active ground arrival floor (open glazed lobby + shaded medical shuttle drop-off canopy)
    const f1Pts = makeChamferRect(74, 48, 5.5, 0, -1.5);
    addActiveGroundFloor(arch, glass, fins, green, f1Pts, 0.5, 4.8, rng, 31);

    // Clear-glass cantilevered shuttle arrival canopy on +Z
    arch.addBox(0, 5.4, 24.8, 22, 0.38, 7.6, COL.white, COL.warmWhite, COL.timber);
    clear.addBox(0, 5.65, 25.0, 19, 0.10, 5.6, COL.white);
    arch.addCyl(-9.5, 0.5, 27.2, 0.28, 0.22, 5.3, 6, COL.white, COL.white, COL.white);
    arch.addCyl(9.5, 0.5, 27.2, 0.28, 0.22, 5.3, 6, COL.white, COL.white, COL.white);

    // Tier 1: Floors 2–4 (y = 5.3 -> 16.1), wide calm terraced volume
    const t1Pts = makeChamferRect(72, 46, 5.5, 0, -2.0);
    const yT1 = 5.3;
    addGlassBand(glass, t1Pts, yT1, yT1 + FLOOR_H * 3, 4.0, 71);
    addFloorSlabStack(arch, t1Pts, yT1, 3, FLOOR_H, 0.42, 1.15);
    addFinArray(fins, t1Pts, yT1, yT1 + FLOOR_H * 3, 2.1, 0.85, 0.14, COL.fin);

    // Tier 2: Floors 5–7 (y = 16.1 -> 26.9), stepped back northward to create a huge healing garden terrace
    const yT2 = yT1 + FLOOR_H * 3;
    const t2Pts = makeChamferRect(58, 34, 4.5, 0, -7.2);
    addGlassBand(glass, t2Pts, yT2, yT2 + FLOOR_H * 3, 4.0, 89);
    addFloorSlabStack(arch, t2Pts, yT2, 3, FLOOR_H, 0.42, 1.1);
    addFinArray(fins, t2Pts, yT2, yT2 + FLOOR_H * 3, 2.0, 0.85, 0.14, COL.finWarm);

    // Lush planted healing terrace on Tier 1's exposed south deck (z = +10 -> +21)
    green.addBox(0, yT2 + 0.16, 15.2, 62, 0.32, 9.6, COL.soil, COL.green2, COL.soil);
    arch.addBox(0, yT2 + 0.18, 13.0, 56, 0.22, 2.6, COL.timber, COL.timber, COL.timber);
    addBalconyRail(fins, makeChamferRect(73.2, 47.2, 5.5, 0, -2.0), yT2, 1.1, 3.2);
    for (let x = -26; x <= 26; x += 6.5) {
      green.addTree(x, yT2 + 0.25, 17.8 + (x % 2) * 0.8, 3.6 + rng() * 1.4, 1.9, rng);
      // Warm timber pergola ribs shading patient benches
      fins.add(x, yT2 + 2.75, 13.0, 0.22, 0.28, 3.6, 0, COL.timber);
    }

    // Tier 3: Floors 8–10 (y = 26.9 -> 37.7), top surgical/acute wing
    const yT3 = yT2 + FLOOR_H * 3;
    const t3Pts = makeChamferRect(44, 24, 3.8, 0, -11.5);
    addGlassBand(glass, t3Pts, yT3, yT3 + FLOOR_H * 3, 4.0, 107);
    addFloorSlabStack(arch, t3Pts, yT3, 3, FLOOR_H, 0.42, 1.0);
    addFinArray(fins, t3Pts, yT3, yT3 + FLOOR_H * 3, 1.9, 0.85, 0.14, COL.fin);

    // Second healing garden terrace on Tier 2's south shelf (z = +1 -> +9)
    green.addBox(0, yT3 + 0.16, 5.2, 48, 0.32, 6.8, COL.soil, COL.green1, COL.soil);
    addBalconyRail(fins, makeChamferRect(59, 35, 4.5, 0, -7.2), yT3, 1.1, 3.2);
    for (let x = -20; x <= 20; x += 8) {
      green.addTree(x, yT3 + 0.25, 6.2, 3.2 + rng() * 1.2, 1.65, rng);
    }

    // ROOF (y = 37.7): Cantilevered circular MEDICAL DRONE LANDING PAD + sheltered transfer vestibule
    const yRoof = yT3 + FLOOR_H * 3;
    const padX = 11.5, padZ = -11.5, padR = 11.2;
    // Elevated landing deck + safety rim
    arch.addCyl(padX, yRoof, padZ, padR - 1.2, padR, yRoof + 1.15, 20, COL.white, COL.padDeck, COL.timber);
    arch.addPolyRing(makePoly(20, padR, padR, 0, padX, padZ), makePoly(20, padR - 1.1, padR - 1.1, 0, padX, padZ), yRoof + 1.15, yRoof + 1.24, COL.padAccent, COL.padAccent, COL.padAccent);
    // Clean geometric H marking
    const py = yRoof + 1.24;
    arch.addBox(padX - 2.6, py, padZ, 1.1, 0.08, 6.6, COL.white, COL.white, COL.white);
    arch.addBox(padX + 2.6, py, padZ, 1.1, 0.08, 6.6, COL.white, COL.white, COL.white);
    arch.addBox(padX, py, padZ, 5.2, 0.08, 1.1, COL.white, COL.white, COL.white);
    // Warm subtle landing perimeter beacons
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      glow.addBox(padX + Math.cos(a) * (padR - 0.55), py + 0.14, padZ - Math.sin(a) * (padR - 0.55), 0.45, 0.24, 0.45, COL.white);
    }

    // Sheltered patient-transfer glass vestibule linking drone pad to lift core
    const vestX = -7.5, vestZ = -11.5;
    arch.addBox(vestX, yRoof + 3.4, vestZ, 13, 0.36, 9, COL.white, COL.warmWhite, COL.timber);
    clear.addBox(vestX, yRoof + 1.7, vestZ, 11.8, 3.2, 7.8, COL.white);
    // Roof garden on west side of top roof
    green.addBox(-15.5, yRoof + 0.25, -11.5, 9.5, 0.45, 16.5, COL.soil, COL.green2, COL.soil);
    green.addTree(-16.5, yRoof + 0.45, -15.5, 3.4, 1.7, rng);
    green.addTree(-15.0, yRoof + 0.45, -7.5, 3.0, 1.5, rng);

    // Warm entrance lobby welcome glow bar
    glow.addBox(0, 4.75, 22.8, 18, 0.24, 0.32, COL.white);

    // 6 draw calls exact: arch, glass, green, clear, glow, fins
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    addMeshFromBucket(group, glow, matWarmGlow, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // Far LOD (1 mesh)
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    farB.addPolyPrism(basePts, -PLINTH_D, 0.5, COL.plinth, COL.plaza, COL.plinth);
    farB.addPolyPrism(t1Pts, 0.5, yT2, COL.warmWhite, COL.green2, COL.white);
    farB.addPolyPrism(t2Pts, yT2, yT3, COL.white, COL.green2, COL.white);
    farB.addPolyPrism(t3Pts, yT3, yRoof, COL.warmWhite, COL.white, COL.white);
    farB.addCyl(padX, yRoof, padZ, padR - 1, padR, yRoof + 1.3, 10, COL.white, COL.padDeck, COL.white);
    addMeshFromBucket(farGroup, farB, matFar);

    return finalizeBuilding(
      group, farGroup,
      'Calm 10-floor stepped healing hospital with sunlit planted patient terraces and a cantilevered medical drone pad.',
      650
    );
  }

  // ============================================================================
  // 5. THE SPINE (tallest lattice mast + dome-repair cranes + climbing pods)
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

    // Base plinth & engineering gallery (circular 48 m plinth, open glazed base)
    const basePts = makePoly(18, 24, 24);
    addPlinth(arch, basePts, 0.8);
    const hubPts = makePoly(12, 14.5, 14.5);
    addGlassBand(glass, hubPts, 0.8, 12.0, 3.8, 131);
    arch.addPolyPrism(makePoly(12, 16.5, 16.5), 11.6, 12.4, COL.white, COL.warmWhite, COL.timber);
    addFinArray(fins, hubPts, 0.8, 11.6, 2.2, 0.7, 0.14, COL.fin);

    // 3 primary sweeping chords of the ultra-slender triangular exterior lattice mast
    // Tapers gracefully from radius 14 m at base to 5.8 m near top
    const bays = Math.min(40, Math.max(20, Math.round(H / 18)));
    const bayH = (H - 18) / bays;
    const chordR = (y) => {
      const t = Math.min(1, Math.max(0, y / H));
      return 14.2 * Math.pow(1 - t * 0.56, 1.15);
    };

    const legAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

    // 3 arched foundation buttress feet landing cleanly onto the plinth
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k];
      const footX = Math.cos(a) * 21.5, footZ = -Math.sin(a) * 21.5;
      const hipX = Math.cos(a) * chordR(22), hipZ = -Math.sin(a) * chordR(22);
      metal.addTube(footX, 0.6, footZ, hipX, 22, hipZ, 1.45, 1.05, 6, COL.white);
      // Tension anchor pier at base
      arch.addBox(footX, 1.8, footZ, 4.4, 3.2, 4.4, COL.plinth, COL.white, COL.plinth);
    }

    // Lattice shaft bays
    for (let b = 0; b < bays; b++) {
      const y0 = 18 + b * bayH;
      const y1 = y0 + bayH;
      const r0 = chordR(y0), r1 = chordR(y1);
      const chordRad = 0.85 - (b / bays) * 0.35;

      for (let k = 0; k < 3; k++) {
        const a0 = legAngles[k];
        const a1 = legAngles[(k + 1) % 3];
        const p0 = { x: Math.cos(a0) * r0, y: y0, z: -Math.sin(a0) * r0 };
        const p1 = { x: Math.cos(a0) * r1, y: y1, z: -Math.sin(a0) * r1 };
        const q0 = { x: Math.cos(a1) * r0, y: y0, z: -Math.sin(a1) * r0 };
        const q1 = { x: Math.cos(a1) * r1, y: y1, z: -Math.sin(a1) * r1 };

        // Primary vertical chord
        metal.addTube(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, chordRad, chordRad * 0.98, 6, COL.white);
        // Horizontal ring tie
        metal.addTube(p1.x, p1.y, p1.z, q1.x, q1.y, q1.z, 0.32, 0.32, 4, COL.metal);
        // Alternating X / single cross-bracing diagonals (crisp & low-poly)
        metal.addTube(p0.x, p0.y, p0.z, q1.x, q1.y, q1.z, 0.24, 0.24, 4, COL.metalMid);
        if (b % 2 === 0) {
          metal.addTube(q0.x, q0.y, q0.z, p1.x, p1.y, p1.z, 0.22, 0.22, 4, COL.metalMid);
        }
      }
    }

    // Two slender central glass maintenance/lift core tubes running up the spine
    for (const side of [-1, 1]) {
      const corePts = makePoly(8, 2.3, 2.3, 0, side * 2.5, 0);
      addGlassBand(glass, corePts, 12, H - 16, 4.0, 150 + side * 7);
    }

    // Floating tension outrigger rings + guy cables every ~25% height + 2 transfer/sensor decks
    const ringFracs = [0.24, 0.48, 0.72, 0.90];
    for (let i = 0; i < ringFracs.length; i++) {
      const y = H * ringFracs[i];
      const rCore = chordR(y);
      const rOut = rCore + 6.5 - i * 0.7;
      // Sleek ring collar
      for (let k = 0; k < 6; k++) {
        const a0 = (k / 6) * Math.PI * 2;
        const a1 = ((k + 1) / 6) * Math.PI * 2;
        metal.addTube(
          Math.cos(a0) * rOut, y, -Math.sin(a0) * rOut,
          Math.cos(a1) * rOut, y, -Math.sin(a1) * rOut,
          0.32, 0.32, 4, COL.white
        );
      }
      // Spreader arms + tension guy cables linking consecutive rings
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        const ox = Math.cos(a) * rOut, oz = -Math.sin(a) * rOut;
        metal.addTube(Math.cos(a) * rCore, y, -Math.sin(a) * rCore, ox, y, oz, 0.38, 0.24, 4, COL.metal);
        fins.add(ox, y, oz, 0.9, 0.9, 0.9, 0, COL.metalMid);
        const yBelow = i === 0 ? 1.5 : H * ringFracs[i - 1];
        const rBelow = i === 0 ? 22.0 : chordR(yBelow) + 6.5 - (i - 1) * 0.7;
        addCable(metal, null, { x: ox, y, z: oz }, { x: Math.cos(a) * rBelow, y: yBelow, z: -Math.sin(a) * rBelow }, 0.14, 0);
      }
      // Mid-height transfer & atmosphere-scrubber decks on 1st and 3rd rings
      if (i === 0 || i === 2) {
        const deckPts = makePoly(12, rCore + 4.2, rCore + 4.2);
        arch.addPolyPrism(deckPts, y - 0.75, y + 0.15, COL.white, COL.warmWhite, COL.timber);
        addBalconyRail(fins, insetPoly(deckPts, 0.25), y + 0.15, 1.05, 3.0);
        // Air-scrubber fins around transfer deck
        addFinArray(fins, insetPoly(deckPts, 1.5), y + 0.15, y + 3.2, 2.2, 0.65, 0.12, COL.finWarm);
      }
    }

    // CROWN DOME-REPAIR CRANES at y = H (sleek twin-arm rotating lattice gantry)
    const yCrane = H - 8;
    arch.addCyl(0, yCrane - 2, 0, 8.2, 7.6, yCrane + 2.8, 12, COL.white, COL.warmWhite, COL.timber);
    const armSpan = 36;
    for (const dir of [-1, 1]) {
      // Main lattice jib boom (slender triangulated truss)
      const x0 = 0, x1 = dir * armSpan;
      metal.addTube(x0, yCrane + 3.2, 0, x1, yCrane + 11.5, 0, 0.65, 0.28, 5, COL.white);
      metal.addTube(x0, yCrane + 0.4, -1.8, x1, yCrane + 9.2, -0.5, 0.42, 0.20, 4, COL.metal);
      metal.addTube(x0, yCrane + 0.4,  1.8, x1, yCrane + 9.2,  0.5, 0.42, 0.20, 4, COL.metal);
      // Guy-cable from central kingpost spire down to crane tips
      metal.addTube(0, yCrane + 2.5, 0, 0, yCrane + 22, 0, 0.72, 0.18, 6, COL.white);
      addCable(metal, fins, { x: 0, y: yCrane + 20.5, z: 0 }, { x: x1, y: yCrane + 11.5, z: 0 }, 0.12, 0.5);
      // Suspended dome-service carriage trolley + hoist cables
      const tx = dir * (armSpan * 0.68);
      arch.addBox(tx, yCrane + 6.4, 0, 4.2, 2.2, 2.6, COL.warmWhite, COL.white, COL.timber);
      metal.addTube(tx, yCrane + 9.8, 0, tx, yCrane + 7.4, 0, 0.08, 0.08, 4, COL.metalMid);
    }

    // Animated InstancedMesh of 6 small LIT CLIMBING LIFT-PODS along the 3 spine faces
    const podConfigs = [];
    const podInst = new THREE.InstancedMesh(unitBoxGeo, matWarmGlow, 6);
    for (let i = 0; i < 6; i++) {
      const a = legAngles[i % 3] + Math.PI / 3; // mid-face between chords
      const cfg = {
        angle: a,
        phase: (i / 6) * Math.PI * 2,
        speed: 0.11 + (i % 3) * 0.025,
        minY: 20,
        maxY: H - 22,
        H,
      };
      podConfigs.push(cfg);
      const y = 60 + i * 70;
      const r = chordR(y) * 0.66;
      _dummy.position.set(Math.cos(a) * r, y, -Math.sin(a) * r);
      _dummy.rotation.set(0, a, 0);
      _dummy.scale.set(2.4, 4.4, 3.2);
      _dummy.updateMatrix();
      podInst.setMatrixAt(i, _dummy.matrix);
      podInst.setColorAt(i, COL.podBody);
    }
    podInst.instanceMatrix.needsUpdate = true;
    if (podInst.instanceColor) podInst.instanceColor.needsUpdate = true;
    animatedPods.push({ mesh: podInst, pods: podConfigs, chordR });

    // 5 draw calls exact: arch, metal, glass, fins, podInst
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, glass, matGlass);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);
    group.add(podInst);

    // Far LOD (1 mesh preserving exact tapered spire, outrigger rings & twin crane arms)
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    farB.addPolyPrism(makePoly(10, 24, 24), -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
    farB.addCyl(0, 1.0, 0, 13.5, 5.2, H, 6, COL.white, COL.white, COL.white);
    for (const f of ringFracs) {
      const y = H * f;
      const r = chordR(y) + 5.5;
      farB.addCyl(0, y - 0.8, 0, r, r, y + 0.8, 8, COL.metal, COL.white, COL.white);
    }
    farB.addBox(0, H + 1.0, 0, armSpan * 2, 2.6, 3.2, COL.white, COL.white, COL.white);
    farB.addCyl(0, H, 0, 1.4, 0.25, H + 18, 5, COL.white, COL.white, COL.white);
    addMeshFromBucket(farGroup, farB, matFar);

    return finalizeBuilding(
      group, farGroup,
      `Slender ${H} m triangulated lattice mast (scales to dome glass) carrying twin dome-repair cranes and 6 climbing lit lift-pods.`,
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
    const fins = new InstCollector();

    const farGroup = new THREE.Group();
    const farBody = new GeoBucket();
    const farGlass = new GeoBucket(false);

    let note = '';

    // --------------------------------------------------------------------------
    // VARIANT A: Cable-Stayed Glass Needle
    // --------------------------------------------------------------------------
    if (vKey === 'a') {
      // Usable floor plate >= 20 m wide, slender 1:12–1:16 profile
      const baseW = 22.5 + rng() * 5.5;
      const baseD = 20.5 + rng() * 4.5;
      const chamfer = 3.2 + rng() * 2.8;
      const rotY = (rng() - 0.5) * 0.45;
      const outriggerCount = 3 + (rng() > 0.5 ? 1 : 0);
      const spireH = 26 + rng() * 22;

      const plinthPts = makeChamferRect(baseW + 6.5, baseD + 6.5, chamfer + 1.5, 0, 0, rotY);
      addPlinth(arch, plinthPts, 0.5);

      const lobbyH = 7.2;
      const basePts = makeChamferRect(baseW, baseD, chamfer, 0, 0, rotY);
      addActiveGroundFloor(arch, glass, fins, green, basePts, 0.5, lobbyH, rng, uSeed);

      // Subtle aerodynamic taper in 3 smooth tiers (top floor plate stays >= 20 m!)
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
        // Deep floor-edge slab bands every 2 floors (clean rhythm + low tris, warm timber soffits!)
        const bandStep = 2;
        for (let f = 0; f <= fCount; f += bandStep) {
          const ySlab = yCur + f * FLOOR_H;
          arch.addPolyPrism(insetPoly(pts, -0.72), ySlab - 0.42, ySlab, COL.white, COL.warmWhite, COL.timber);
        }
        // Vertical pale shading fins on 60% of faces, leaving 2 hero glass facets clean!
        const finSpace = 2.0 + rng() * 0.8;
        const heroA = ti % 2 === 0 ? 0 : 2;
        const heroB = (heroA + 4) % pts.length;
        addFinArray(fins, pts, yCur, yNext, finSpace, 0.88, 0.14, COL.fin, (edgeIdx) => edgeIdx === heroA || edgeIdx === heroB);

        // Small sky terrace green strip at tier setbacks
        if (ti > 0) {
          addPlanterStrip(fins, green, insetPoly(pts, -0.5), yCur, 0.9, 0.6, rng);
        }
        yCur = yNext;
      }

      // Dramatic exterior TENSION CABLES & outrigger spreader arms
      const topY = yCur;
      const anchorR = Math.max(baseW, baseD) * 0.5 + 6.2;
      const cr = Math.cos(rotY), sr = Math.sin(rotY);
      const dirs = [
        { x: cr, z: sr }, { x: -cr, z: -sr },
        { x: -sr, z: cr }, { x: sr, z: -cr },
      ];
      // Base anchor piers on plinth
      for (const d of dirs) {
        const px = d.x * anchorR, pz = d.z * anchorR;
        arch.addBox(px, 1.4, pz, 2.8, 2.4, 2.8, COL.plinth, COL.white, COL.plinth);
      }

      for (let oi = 0; oi < outriggerCount; oi++) {
        const frac = (oi + 1) / (outriggerCount + 0.35);
        const oy = lobbyH + usableH * frac;
        const armReach = anchorR * (0.94 - frac * 0.24);
        const prevY = oi === 0 ? 2.4 : lobbyH + usableH * (oi / (outriggerCount + 0.35));
        const prevReach = oi === 0 ? anchorR : anchorR * (0.94 - (oi / (outriggerCount + 0.35)) * 0.24);

        for (const d of dirs) {
          const tipX = d.x * armReach, tipZ = d.z * armReach;
          const rootX = d.x * (baseW * 0.42), rootZ = d.z * (baseD * 0.42);
          // Sleek V-spreader outrigger arm
          metal.addTube(rootX, oy - 1.8, rootZ, tipX, oy, tipZ, 0.36, 0.18, 5, COL.white);
          metal.addTube(rootX, oy + 1.8, rootZ, tipX, oy, tipZ, 0.36, 0.18, 5, COL.white);
          // Exterior tension cable descending to previous spreader / base pier
          addCable(metal, fins,
            { x: tipX, y: oy, z: tipZ },
            { x: d.x * prevReach, y: prevY, z: d.z * prevReach },
            0.14, 0.55
          );
        }
      }

      // Twin-blade crown spire + top tension stays + flat working roof garden
      const topPts = tierRects[tierRects.length - 1].pts;
      addWorkingRoof(arch, fins, green, topPts, topY, rng, { trees: 3, solar: true, scrubbers: true });
      const topArmY = lobbyH + usableH * (outriggerCount / (outriggerCount + 0.35));
      const topArmR = anchorR * (0.94 - (outriggerCount / (outriggerCount + 0.35)) * 0.24);
      for (const s of [-1, 1]) {
        const sx = cr * s * 2.8, sz = sr * s * 2.8;
        metal.addTube(sx, topY, sz, sx * 0.25, topY + spireH, sz * 0.25, 0.72, 0.16, 6, COL.white);
      }
      for (const d of dirs) {
        addCable(metal, fins,
          { x: 0, y: topY + spireH - 2.0, z: 0 },
          { x: d.x * topArmR, y: topArmY, z: d.z * topArmR },
          0.12, 0.45
        );
      }

      // Far LOD
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      for (const tr of tierRects) {
        farGlass.addPolyPrism(tr.pts, tr.y0, tr.y1, COL.white, COL.white, COL.white, true, true);
        farBody.addPolyPrism(insetPoly(tr.pts, -0.6), tr.y1 - 0.8, tr.y1 + 0.2, COL.white, COL.green2, COL.white);
      }
      farBody.addCyl(0, topY, 0, 1.4, 0.2, topY + spireH, 5, COL.white, COL.white, COL.white);
      for (const d of dirs) {
        farBody.addTube(d.x * anchorR, 1.5, d.z * anchorR, 0, topY + spireH * 0.75, 0, 0.28, 0.18, 4, COL.metal);
      }
      note = `Cable-stayed glass needle (${Math.round(H)} m): slender chamfered shaft braced by ${outriggerCount}-tier tension outriggers and twin crown spires.`;
    }

    // --------------------------------------------------------------------------
    // VARIANT B: Exterior Lattice Frame with Open Sky-Garden Floors
    // --------------------------------------------------------------------------
    else if (vKey === 'b') {
      const W = 24 + rng() * 6.5;
      const D = 21 + rng() * 5.5;
      const chamfer = 1.6 + rng() * 2.2;
      const rotY = (rng() - 0.5) * 0.4;
      const gardenEvery = 9 + Math.floor(rng() * 3); // every 9–11 floors

      const plinthPts = makeChamferRect(W + 6, D + 6, chamfer + 1.5, 0, 0, rotY);
      addPlinth(arch, plinthPts, 0.5);

      const lobbyH = 7.2;
      const outerPts = makeChamferRect(W, D, chamfer, 0, 0, rotY);
      const glassPts = insetPoly(outerPts, 1.25);
      addActiveGroundFloor(arch, glass, fins, green, outerPts, 0.5, lobbyH, rng, uSeed);

      const usableH = H - lobbyH - 0.5;
      const totalFloors = Math.floor(usableH / FLOOR_H);
      let fCur = 0;
      let yCur = 0.5 + lobbyH;

      // Track open sky-garden intervals so exterior diagrid spans cleanly over them
      const gardenBands = [];
      while (fCur < totalFloors) {
        const segFloors = Math.min(gardenEvery, totalFloors - fCur);
        const yNext = yCur + segFloors * FLOOR_H;

        // Glazed enclosed office/residential block inside the lattice
        addGlassBand(glass, glassPts, yCur, yNext, 4.2, uSeed + fCur * 5);
        for (let f = 0; f <= segFloors; f += 2) {
          const yS = yCur + f * FLOOR_H;
          arch.addPolyPrism(insetPoly(glassPts, -0.55), yS - 0.38, yS, COL.white, COL.warmWhite, COL.timber);
        }
        // Vertical pale fins recessed behind exoskeleton
        addFinArray(fins, glassPts, yCur, yNext, 2.2 + rng() * 0.6, 0.72, 0.13, COL.finWarm);

        fCur += segFloors;
        yCur = yNext;

        // Open-sided 2-floor SKY GARDEN breaking the tower into living vertical neighborhoods
        if (fCur + 3 < totalFloors) {
          const sgH = FLOOR_H * 2;
          gardenBands.push({ y0: yCur, y1: yCur + sgH });
          // Deep timber-soffited ceiling above sky garden + floor deck
          arch.addPolyPrism(outerPts, yCur - 0.45, yCur + 0.12, COL.white, COL.plaza, COL.timber);
          arch.addPolyPrism(outerPts, yCur + sgH - 0.52, yCur + sgH, COL.white, COL.warmWhite, COL.timber);
          // Slim central lift core inside open sky-garden
          const corePts = makeChamferRect(W * 0.36, D * 0.36, 1.0, 0, 0, rotY);
          arch.addPolyPrism(corePts, yCur, yCur + sgH - 0.48, COL.warmWhite, COL.white, COL.white);
          // Lush open-air planting & trees visible from street and sky!
          addPlanterStrip(fins, green, insetPoly(outerPts, 0.9), yCur + 0.12, 1.6, 1.15, rng);
          addBalconyRail(fins, insetPoly(outerPts, 0.2), yCur + 0.12, 1.1, 3.0);
          for (let ti = 0; ti < 4; ti++) {
            const p = insetPoly(outerPts, 3.2)[(ti * 2) % outerPts.length];
            green.addTree(p.x, yCur + 0.15, p.z, 4.0 + rng() * 1.6, 2.0, rng);
          }
          fCur += 2;
          yCur += sgH;
        }
      }

      // Exterior DIAGRID / EXOSKELETON LATTICE standing 1.2 m proud of the glass facade
      const exoPts = makeChamferRect(W + 1.1, D + 1.1, 0, 0, 0, rotY);
      const bayFloors = 4;
      const bayH = FLOOR_H * bayFloors;
      const nBays = Math.ceil((yCur - (0.5 + lobbyH)) / bayH);
      for (let b = 0; b < nBays; b++) {
        const y0 = 0.5 + lobbyH + b * bayH;
        const y1 = Math.min(yCur, y0 + bayH);
        for (let e = 0; e < 4; e++) {
          const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
          const mid = { x: (p0.x + p1.x) * 0.5, z: (p0.z + p1.z) * 0.5 };
          // Corner vertical primary chords
          metal.addTube(p0.x, y0, p0.z, p0.x, y1, p0.z, 0.52, 0.52, 5, COL.white);
          // Horizontal belt girder
          metal.addTube(p0.x, y1, p0.z, p1.x, y1, p1.z, 0.34, 0.34, 4, COL.white);
          // Crisp chevron diagrid legs
          if (b % 2 === 0) {
            metal.addTube(p0.x, y0, p0.z, mid.x, y1, mid.z, 0.32, 0.32, 4, COL.metal);
            metal.addTube(p1.x, y0, p1.z, mid.x, y1, mid.z, 0.32, 0.32, 4, COL.metal);
          } else {
            metal.addTube(mid.x, y0, mid.z, p0.x, y1, p0.z, 0.32, 0.32, 4, COL.metal);
            metal.addTube(mid.x, y0, mid.z, p1.x, y1, p1.z, 0.32, 0.32, 4, COL.metal);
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

      // Far LOD keeping the unmistakable notched sky-garden bands
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      farGlass.addPolyPrism(glassPts, 1.0, yCur, COL.white, COL.white, COL.white, true, true);
      for (const gb of gardenBands) {
        farBody.addPolyPrism(insetPoly(outerPts, -0.4), gb.y0, gb.y1, COL.green2, COL.green1, COL.timber);
      }
      farBody.addPolyPrism(outerPts, yCur, yCur + 2.2, COL.white, COL.green2, COL.white);
      note = `Exterior diagrid lattice tower (${Math.round(H)} m) with double-height open-air sky-garden floors every ${gardenEvery} stories.`;
    }

    // --------------------------------------------------------------------------
    // VARIANT C: Stacked Offset Blocks Hung from a Central Core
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

      // Visible central structural core rising all the way to a cantilevered crown truss
      const corePts = makeChamferRect(coreSize, coreSize, 1.2, 0, 0, rotY);
      const coreTop = H + 9.0;
      arch.addPolyPrism(corePts, 0.5, coreTop, COL.warmWhite, COL.white, COL.white);
      // Ribbed vertical core flanges
      for (let i = 0; i < 4; i++) {
        const p = corePts[i * 2];
        metal.addTube(p.x, 0.5, p.z, p.x, coreTop + 1.5, p.z, 0.55, 0.55, 5, COL.metal);
      }

      // Divide tower height into stacked offset cantilevered habitat blocks with airy 1-floor gaps
      const usableH = H - lobbyH - 2.0;
      const gapH = FLOOR_H * 1.15;
      const rawWeights = [];
      let wSum = 0;
      for (let i = 0; i < blockCount; i++) {
        const wt = 0.8 + rng() * 0.55;
        rawWeights.push(wt);
        wSum += wt;
      }

      let yCur = 0.5 + lobbyH + 1.2;
      const farBlocks = [];
      const baseAngle = rng() * Math.PI * 2;

      for (let bi = 0; bi < blockCount; bi++) {
        const bhRaw = ((usableH - gapH * (blockCount - 1)) * rawWeights[bi]) / wSum;
        const bFloors = Math.max(7, Math.round(bhRaw / FLOOR_H));
        const bH = bFloors * FLOOR_H;

        // Every block >= 20.5 m wide so usable rooms + core always fit
        const bw = 22.0 + rng() * 6.5;
        const bd = 20.8 + rng() * 5.2;
        // Dramatic seeded horizontal cantilever offset around the central core!
        const dirA = baseAngle + bi * (Math.PI * 0.62 + rng() * 0.35);
        const offDist = 3.8 + rng() * 3.4;
        const ox = Math.cos(dirA) * offDist;
        const oz = -Math.sin(dirA) * offDist;
        const bPts = makeChamferRect(bw, bd, 2.0, ox, oz, rotY);
        const yTop = yCur + bH;
        farBlocks.push({ pts: bPts, y0: yCur, y1: yTop });

        // Thick structural transfer underside with WARM TIMBER SOFFIT (seen from below!)
        arch.addPolyPrism(insetPoly(bPts, -0.45), yCur - 0.72, yCur + 0.08, COL.white, COL.warmWhite, COL.timber);
        // Glazed block facade + floor slab bands + pale vertical shading fins
        addGlassBand(glass, bPts, yCur, yTop, 4.2, uSeed + bi * 23);
        for (let f = 2; f <= bFloors; f += 2) {
          const yS = yCur + f * FLOOR_H;
          arch.addPolyPrism(insetPoly(bPts, -0.58), yS - 0.38, yS, COL.white, COL.warmWhite, COL.timber);
        }
        addFinArray(fins, bPts, yCur, yTop, 2.1 + rng() * 0.7, 0.82, 0.14, bi % 2 === 0 ? COL.fin : COL.finWarm);

        // Visible diagonal TENSION HANGER RODS suspending the cantilevered corners from the central core!
        const cornerIdx = [0, 2, 4, 6];
        for (const ci of cornerIdx) {
          const cp = bPts[ci];
          // Connect outer cantilevered corner up to core collar above the block
          const distFromCore = Math.hypot(cp.x, cp.z);
          if (distFromCore > coreSize * 0.72) {
            const coreAttachX = (cp.x / distFromCore) * (coreSize * 0.52);
            const coreAttachZ = (cp.z / distFromCore) * (coreSize * 0.52);
            addCable(metal, fins,
              { x: cp.x * 0.96, y: yTop - 0.3, z: cp.z * 0.96 },
              { x: coreAttachX, y: Math.min(coreTop - 1.5, yTop + gapH + 3.2), z: coreAttachZ },
              0.16, 0.55
            );
            // Underside diagonal compression brace back to core
            metal.addTube(
              cp.x * 0.88, yCur - 0.65, cp.z * 0.88,
              coreAttachX, yCur - 4.2, coreAttachZ,
              0.24, 0.30, 4, COL.metal
            );
          }
        }

        // Exposed roof of every offset block becomes a lush OPEN-AIR PLANTED TERRACE!
        addWorkingRoof(arch, fins, green, bPts, yTop, rng, {
          trees: 3,
          solar: bi === blockCount - 1,
          scrubbers: bi === blockCount - 1,
        });
        addBalconyRail(fins, insetPoly(bPts, 0.25), yTop + 0.85, 0.95, 3.2);

        yCur = yTop + gapH;
      }

      // Crown cantilever suspension truss capping the central core
      const crownPts = makeChamferRect(coreSize + 8.5, coreSize + 8.5, 2.0, 0, 0, rotY);
      arch.addPolyPrism(crownPts, coreTop - 2.2, coreTop, COL.white, COL.warmWhite, COL.timber);
      for (const s of [-1, 1]) {
        metal.addTube(cr * s * (coreSize * 0.5), coreTop, sr * s * (coreSize * 0.5),
          cr * s * (coreSize * 0.5 + 4.2), coreTop - 2.2, sr * s * (coreSize * 0.5 + 4.2), 0.35, 0.25, 4, COL.metal);
      }

      // Far LOD keeping every distinct offset hung block silhouette
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      farBody.addPolyPrism(corePts, 1.0, coreTop, COL.warmWhite, COL.white, COL.white);
      for (const fb of farBlocks) {
        farGlass.addPolyPrism(fb.pts, fb.y0, fb.y1, COL.white, COL.white, COL.white, true, true);
        farBody.addPolyPrism(insetPoly(fb.pts, -0.4), fb.y1 - 0.6, fb.y1 + 0.5, COL.white, COL.green2, COL.timber);
      }
      note = `Core-hung stacked blocks (${Math.round(H)} m): ${blockCount} cantilevered habitat volumes suspended from a central core with planted offset terraces.`;
    }

    // 5 draw calls exact: arch, metal, glass, green, fins
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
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
    const yaw = Math.atan2(-dz, dx); // local +X aligns with (dx, dz)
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

    // Gentle upward arch camber in the deck & truss
    const camber = (u) => Math.sin(u * Math.PI) * Math.min(2.4, span * 0.032);
    // Graceful bowstring tension cable dipping below the deck
    const cableDip = (u) => -Math.sin(u * Math.PI) * Math.min(4.8, span * 0.085);

    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs;
      const x0 = -halfSpan + u0 * span, x1 = -halfSpan + u1 * span;
      const y0 = camber(u0), y1 = camber(u1);
      const xm = (x0 + x1) * 0.5, ym = (y0 + y1) * 0.5;

      // Warm timber walkway deck with slim white underside hull
      arch.addBox(xm, ym - 0.22, 0, segLen + 0.05, 0.44, W, COL.white, COL.timber, COL.white);

      // Continuous planted garden strip down the two flanks of the walk
      for (const s of [-1, 1]) {
        const pz = s * (W * 0.34);
        arch.addBox(xm, ym + 0.22, pz, segLen + 0.02, 0.42, 1.05, COL.planter, COL.soil, COL.planter);
        green.addFoliageBlob(xm, ym + 0.65, pz, segLen * 0.42, 0.48 + rng() * 0.22, 0.58, i % 2 === 0 ? COL.green2 : COL.green4);
      }

      // Open-sided transparent glass wind-free safety balustrades
      for (const s of [-1, 1]) {
        const gz = s * (W * 0.5);
        clear.addQuad(x0, ym, gz, x1, y1, gz, x1, y1 + 1.35, gz, x0, y0 + 1.35, gz, COL.white);
      }

      // Feather-light exterior lattice truss ribs + underside bowstring cables
      for (const s of [-1, 1]) {
        const tz = s * (W * 0.5 + 0.12);
        // Lower & upper chords
        metal.addTube(x0, y0, tz, x1, y1, tz, 0.18, 0.18, 4, COL.white);
        metal.addTube(x0, y0 + H, tz, x1, y1 + H, tz, 0.16, 0.16, 4, COL.white);
        // Vertical & diagonal truss struts
        metal.addTube(x0, y0, tz, x0, y0 + H, tz, 0.13, 0.13, 4, COL.metal);
        metal.addTube(x0, y0, tz, x1, y1 + H, tz, 0.10, 0.10, 4, COL.metalMid);
        // Bowstring tension cable underneath
        const c0 = cableDip(u0), c1 = cableDip(u1);
        metal.addTube(x0, y0 + c0, tz * 0.85, x1, y1 + c1, tz * 0.85, 0.11, 0.11, 4, COL.metal);
        // Vertical suspender strut from deck down to bowstring cable
        if (i > 0) {
          metal.addTube(x0, y0 - 0.3, tz * 0.85, x0, y0 + c0, tz * 0.85, 0.08, 0.08, 4, COL.metalMid);
        }
      }

      // Top overhead cross-ties + rhythmic instanced sun-louvre shading slats
      metal.addTube(x0, y0 + H, -W * 0.52, x0, y0 + H, W * 0.52, 0.13, 0.13, 4, COL.white);
      fins.add(xm, ym + H + 0.06, 0, 0.18, 0.24, W + 0.6, 0, COL.fin);
      fins.add(xm - segLen * 0.33, ym + H + 0.06, 0, 0.14, 0.20, W + 0.4, 0, COL.finWarm);
      fins.add(xm + segLen * 0.33, ym + H + 0.06, 0, 0.14, 0.20, W + 0.4, 0, COL.finWarm);

      // Subtle curved translucent sun-filter overhead ribbon
      clear.addQuad(x0, y0 + H + 0.12, -W * 0.32, x1, y1 + H + 0.12, -W * 0.32, x1, y1 + H + 0.12, W * 0.32, x0, y0 + H + 0.12, W * 0.32, COL.white);
    }

    // Sleek end docking collars so the bridge connects cleanly to any tower face
    for (const end of [-1, 1]) {
      const ex = end * halfSpan;
      arch.addBox(ex, H * 0.5, 0, 1.4, H + 1.0, W + 1.2, COL.white, COL.warmWhite, COL.timber);
    }

    // 5 draw calls exact: arch, metal, green, clear, fins
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // Far LOD (1 mesh matching bridge transform)
    const farGroup = new THREE.Group();
    farGroup.position.copy(group.position);
    farGroup.rotation.copy(group.rotation);
    const farB = new GeoBucket();
    farB.addBox(0, 1.4, 0, span, 1.0, W, COL.white, COL.green2, COL.white);
    farB.addBox(0, H + 1.0, 0, span, 0.5, W, COL.white, COL.white, COL.white);
    farB.addTube(-halfSpan, 0, 0, 0, -Math.min(4.8, span * 0.085), 0, 0.28, 0.28, 4, COL.metal);
    farB.addTube(0, -Math.min(4.8, span * 0.085), 0, halfSpan, 0, 0, 0.28, 0.28, 4, COL.metal);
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

    const floors = 8 + Math.floor(rng() * 7); // 8–14 floors
    const W = 34 + rng() * 12;
    const D = 22 + rng() * 6;
    const chamfer = 2.0 + rng() * 2.5;
    const uSeed = Math.floor(rng() * 180);

    const plinthPts = makeChamferRect(W + 3.0, D + 3.0, chamfer + 0.8);
    addPlinth(arch, plinthPts, 0.4);

    // Lively open double-height glazed ground floor (lobbies, cafes, shaded seating under overhangs)
    const lobbyH = 5.4;
    const basePts = makeChamferRect(W, D, chamfer);
    addActiveGroundFloor(arch, glass, fins, green, basePts, 0.4, lobbyH, rng, uSeed);

    // Lower upper-body (floors 2 to split) & subtly stepped-back upper crown floors for a green mid-terrace
    const lowerFloors = Math.floor((floors - 1) * 0.62);
    const upperFloors = (floors - 1) - lowerFloors;
    const yLower0 = 0.4 + lobbyH;
    const yLower1 = yLower0 + lowerFloors * FLOOR_H;

    const lowerPts = makeChamferRect(W, D, chamfer);
    addGlassBand(glass, lowerPts, yLower0, yLower1, 4.0, uSeed + 13);
    addFloorSlabStack(arch, lowerPts, yLower0, lowerFloors, FLOOR_H, 0.40, 0.85);
    const finSpace = 1.9 + rng() * 0.7;
    addFinArray(fins, lowerPts, yLower0, yLower1, finSpace, 0.78, 0.13, COL.fin);

    // Upper stepped-back volume (shifted slightly back/side, seeded) creating an open planted loggia terrace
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

    // Open-air planted terrace on the step-back shelf
    const shelfX = -shiftSide * (W * 0.5 - 3.2);
    green.addBox(shelfX, yLower1 + 0.18, 1.2, 5.2, 0.34, D * 0.72, COL.soil, COL.green2, COL.soil);
    green.addTree(shelfX, yLower1 + 0.32, -2.5, 3.6, 1.7, rng);
    green.addTree(shelfX, yLower1 + 0.32, 3.8, 3.2, 1.5, rng);
    addBalconyRail(fins, insetPoly(lowerPts, -0.5), yLower1, 1.05, 3.0);

    // Working lush roof garden + light timber sun-pergola + solar skin + air-scrubber fins
    addWorkingRoof(arch, fins, green, upperPts, yUpper1, rng, { trees: 4, solar: true, scrubbers: true });
    // Slim roof pergola rafters over garden boardwalk
    for (let i = -3; i <= 3; i++) {
      fins.add(upOx + i * 2.2, yUpper1 + 3.0, upOz + 2.2, 0.18, 0.24, 5.2, 0, COL.timber);
    }
    fins.add(upOx - 6.6, yUpper1 + 1.5, upOz + 4.4, 0.22, 3.0, 0.22, 0, COL.white);
    fins.add(upOx + 6.6, yUpper1 + 1.5, upOz + 4.4, 0.22, 3.0, 0.22, 0, COL.white);
    fins.add(upOx - 6.6, yUpper1 + 1.5, upOz, 0.22, 3.0, 0.22, 0, COL.white);
    fins.add(upOx + 6.6, yUpper1 + 1.5, upOz, 0.22, 3.0, 0.22, 0, COL.white);

    // 4 draw calls exact: arch, glass, green, fins
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);

    // Far LOD (1 mesh)
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    farB.addPolyPrism(plinthPts, -PLINTH_D, 0.4, COL.plinth, COL.plaza, COL.plinth);
    farB.addPolyPrism(lowerPts, 0.4, yLower1, COL.warmWhite, COL.green2, COL.white);
    farB.addPolyPrism(upperPts, yLower1, yUpper1, COL.white, COL.green2, COL.white);
    addMeshFromBucket(farGroup, farB, matFar);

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
    // Smooth periodic curve with gentle boarding dwell pauses near top, mid, and bottom
    const s = Math.sin(phase);
    const s3 = s * s * s;
    return 0.5 + 0.5 * (0.65 * s + 0.35 * s3);
  }

  function update(t, nightK = 0) {
    const nk = Math.max(0, Math.min(1, nightK));
    sharedUniforms.uNightK.value = nk;
    // Control Centre cool-white bridge stays calm and always readable, glowing brighter at night
    matCoolLight.emissiveIntensity = 0.55 + 1.15 * nk;
    // Lift cars, spine pods, and hospital markers glow warmly at night
    matWarmGlow.emissiveIntensity = 0.25 + 1.15 * nk;

    // Animate Lift Hub cars up & down across surface and subterranean shafts
    for (let li = 0; li < animatedLifts.length; li++) {
      const entry = animatedLifts[li];
      const im = entry.mesh;
      const cars = entry.cars;
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i];
        const k = smoothStationWave(t * c.speed + c.phase);
        const y = c.minY + (c.maxY - c.minY) * k;
        _dummy.position.set(c.x, y, c.z);
        _dummy.rotation.set(0, c.rotY, 0);
        _dummy.scale.set(4.0, 3.4, 6.0);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }

    // Animate Spine climbing lift-pods
    for (let pi = 0; pi < animatedPods.length; pi++) {
      const entry = animatedPods[pi];
      const im = entry.mesh;
      const pods = entry.pods;
      const chordR = entry.chordR;
      for (let i = 0; i < pods.length; i++) {
        const p = pods[i];
        const k = 0.5 + 0.5 * Math.sin(t * p.speed + p.phase);
        const y = p.minY + (p.maxY - p.minY) * k;
        const r = chordR(y) * 0.68;
        _dummy.position.set(Math.cos(p.angle) * r, y, -Math.sin(p.angle) * r);
        _dummy.rotation.set(0, p.angle, 0);
        _dummy.scale.set(2.4, 4.4, 3.2);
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
      matArch, matMetal, matGreen, matFinInst,
      matGlass, matClearGlass, matCoolLight, matWarmGlow, matFar,
    },
  };
}
```

FILE: crown-lab/index.html (NEW)
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sky City v2 — Round 36: Crown Building Kit Lab</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%; height: 100%; overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #dce6ee; color: #1f252b;
    }
    canvas { display: block; }

    /* Clean architectural HUD */
    #hud-top {
      position: fixed; top: 12px; left: 12px; right: 12px;
      display: flex; justify-content: space-between; align-items: flex-start;
      pointer-events: none; gap: 12px; z-index: 10;
    }
    .panel {
      pointer-events: auto;
      background: rgba(248, 246, 241, 0.88);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(30, 38, 46, 0.12);
      border-radius: 10px;
      padding: 10px 14px;
      box-shadow: 0 6px 20px rgba(20, 28, 36, 0.10);
    }
    body.night .panel {
      background: rgba(20, 26, 36, 0.86);
      border-color: rgba(220, 232, 245, 0.15);
      color: #e9eef4;
    }
    #title-panel h1 { font-size: 14px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
    #title-panel p { font-size: 11.5px; opacity: 0.78; margin-top: 2px; }

    #controls {
      display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; align-items: center;
    }
    button {
      appearance: none; border: 1px solid rgba(30, 38, 46, 0.18);
      background: rgba(255, 255, 255, 0.85); color: #1f252b;
      border-radius: 6px; padding: 5px 10px; font-size: 11.5px; font-weight: 600;
      cursor: pointer; transition: background 0.15s, border-color 0.15s, transform 0.08s;
    }
    button:hover { background: #ffffff; border-color: rgba(30, 38, 46, 0.4); }
    button.active { background: #2d5a4c; color: #f6f8f6; border-color: #2d5a4c; }
    body.night button {
      background: rgba(38, 48, 64, 0.9); color: #e6ecf2; border-color: rgba(220, 232, 245, 0.22);
    }
    body.night button:hover { background: rgba(54, 68, 90, 0.95); }
    body.night button.active { background: #5a9c84; color: #0e141b; border-color: #7cc4aa; }

    #perf-panel {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.5px; line-height: 1.5; min-width: 188px; text-align: right;
    }
    #perf-panel .big { font-size: 15px; font-weight: 700; }

    #focus-bar {
      position: fixed; bottom: 12px; left: 12px; right: 12px;
      display: flex; flex-direction: column; gap: 8px;
      pointer-events: none; z-index: 10;
    }
    #focus-buttons {
      display: flex; flex-wrap: wrap; gap: 5px; justify-content: center;
    }
    #info-card {
      max-width: 680px; margin: 0 auto; width: 100%;
      display: flex; justify-content: space-between; align-items: center; gap: 14px;
    }
    #info-card .name { font-size: 13.5px; font-weight: 700; }
    #info-card .note { font-size: 12px; opacity: 0.85; margin-top: 2px; line-height: 1.35; }
    #info-card .stat {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px; white-space: nowrap; text-align: right; opacity: 0.9; line-height: 1.45;
    }

    /* 3D projected labels */
    #labels-layer {
      position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 5;
    }
    .b-label {
      position: absolute; transform: translate(-50%, -100%);
      background: rgba(248, 246, 241, 0.86);
      border: 1px solid rgba(30, 38, 46, 0.16);
      border-radius: 6px; padding: 3px 7px;
      font-size: 11px; font-weight: 600; white-space: nowrap;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.10);
      pointer-events: auto; cursor: pointer;
    }
    .b-label span { display: block; font-size: 9.5px; font-weight: 500; opacity: 0.72; }
    body.night .b-label {
      background: rgba(20, 26, 36, 0.84); color: #e8eef4;
      border-color: rgba(220, 232, 245, 0.22);
    }
  </style>

  <script type="importmap">
  {
    "imports": {
      "three": "https://unpkg.com/three@0.187.0/build/three.module.js",
      "three/addons/": "https://unpkg.com/three@0.187.0/examples/jsm/"
    }
  }
  </script>
</head>
<body>
  <div id="labels-layer"></div>

  <div id="hud-top">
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

    <div id="perf-panel" class="panel">
      <div class="big"><span id="stat-fps">--</span> FPS</div>
      <div>Draw calls: <strong id="stat-dc">--</strong></div>
      <div>Triangles: <strong id="stat-tris">--</strong></div>
      <div style="opacity:0.75;font-size:10.5px;">Kit sum: <span id="stat-kit">--</span></div>
    </div>
  </div>

  <div id="focus-bar">
    <div id="info-card" class="panel">
      <div>
        <div class="name" id="card-name">Crown Building Kit Overview</div>
        <div class="note" id="card-note">Click any building button or floating label to focus. Use Street Eye (1.7 m) to inspect active ground floors and timber soffits, or Lift Cutaway to inspect the 80 m subterranean shafts.</div>
      </div>
      <div class="stat" id="card-stat">8 builders ready</div>
    </div>
    <div id="focus-buttons" class="panel"></div>
  </div>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
    import { makeCrownKit } from './crown-kit.js';

    // ---------- Renderer & Scene ----------
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    document.body.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const daySky = new THREE.Color(0xdbe6ef);
    const nightSky = new THREE.Color(0x101826);
    scene.background = daySky.clone();
    scene.fog = new THREE.Fog(daySky.clone(), 900, 3200);

    // One shared PMREM RoomEnvironment for crisp opaque tower glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.85;

    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.4, 5500);
    camera.position.set(10, 220, 620);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxDistance = 2400;
    controls.minDistance = 4;
    controls.target.set(20, 75, 0);
    controls.update();

    // ---------- Sun + Sky Light ONLY (constant light count; intensities fade smoothly) ----------
    const hemiLight = new THREE.HemisphereLight(0xeef5fc, 0x9aa39b, 0.92);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff6e8, 2.2);
    sunLight.position.set(360, 520, 340);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 60;
    sunLight.shadow.camera.far = 1800;
    const sc = 560;
    sunLight.shadow.camera.left = -sc;
    sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc;
    sunLight.shadow.camera.bottom = -sc;
    sunLight.shadow.bias = -0.00045;
    scene.add(sunLight);

    // ---------- Flat Pale Architectural Lab Pad (with Lift Hub circular cutaway hole) ----------
    const LIFT_X = -215;
    const LIFT_HOLE_R = 26.8;

    function createPadTexture() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#e6e2da';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(90, 96, 102, 0.14)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 64) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(70, 78, 86, 0.24)';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, 512, 512);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(30, 14);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    const padW = 1220, padD = 540;
    const padShape = new THREE.Shape();
    padShape.moveTo(-padW / 2, -padD / 2);
    padShape.lineTo( padW / 2, -padD / 2);
    padShape.lineTo( padW / 2,  padD / 2);
    padShape.lineTo(-padW / 2,  padD / 2);
    padShape.closePath();

    // Circular cutaway hole at (LIFT_X, 0) so the 80 m underground lift shafts drop visibly below ground
    const hole = new THREE.Path();
    hole.absarc(LIFT_X, 0, LIFT_HOLE_R, 0, Math.PI * 2, true);
    padShape.holes.push(hole);

    const padGeo = new THREE.ShapeGeometry(padShape, 36);
    padGeo.rotateX(-Math.PI / 2);
    // Normalize planar UVs in metres for crisp scale grid
    const pPos = padGeo.attributes.position;
    const pUv = padGeo.attributes.uv;
    for (let i = 0; i < pPos.count; i++) {
      pUv.setXY(i, pPos.getX(i) / 40, pPos.getZ(i) / 40);
    }
    const padMat = new THREE.MeshStandardMaterial({
      map: createPadTexture(),
      roughness: 0.90,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.y = -0.02;
    padMesh.receiveShadow = true;
    scene.add(padMesh);

    // Subtle cutaway depth indicator rings beneath the Lift Hub pad (-20 m, -40 m, -60 m, -80 m)
    const depthLineMat = new THREE.LineBasicMaterial({ color: 0x6a7885, transparent: true, opacity: 0.35 });
    for (const dy of [-20, -40, -60, -80]) {
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        pts.push(new THREE.Vector3(LIFT_X + Math.cos(a) * 38, dy, Math.sin(a) * 38));
      }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), depthLineMat));
    }

    // ---------- Scale Props beside each building: 1.8 m person & 2.5 m narrow electric car ----------
    function makeScalePair(x, z) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);

      // 1.8 m human figure (calm architectural silhouette)
      const figMat = new THREE.MeshStandardMaterial({ color: 0x2f3b45, roughness: 0.7 });
      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.92, 8), figMat);
      legs.position.set(0, 0.46, 0);
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.56, 8), figMat);
      torso.position.set(0, 1.18, 0);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), figMat);
      head.position.set(0, 1.62, 0);
      g.add(legs, torso, head);

      // 2.5 m narrow 1–2 seat electric car (FOUNDATION: narrow, thin wheels, NOT a bike)
      const car = new THREE.Group();
      car.position.set(2.4, 0, 0);
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.35, metalness: 0.25 });
      const cabinMat = new THREE.MeshStandardMaterial({ color: 0x3b4d5a, roughness: 0.12, metalness: 0.4 });
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x2a2f35, roughness: 0.7 });

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.62, 1.08), bodyMat);
      chassis.position.set(0, 0.54, 0);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.62, 0.94), cabinMat);
      canopy.position.set(-0.08, 1.06, 0);
      car.add(chassis, canopy);

      const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 12);
      wGeo.rotateX(Math.PI / 2);
      for (const wx of [-0.78, 0.78]) {
        for (const wz of [-0.52, 0.52]) {
          const w = new THREE.Mesh(wGeo, wheelMat);
          w.position.set(wx, 0.32, wz);
          car.add(w);
        }
      }
      g.add(car);
      g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      return g;
    }

    // ---------- Build All 8 Crown Kit Assets ----------
    const kit = makeCrownKit(THREE, { seed: 36 });
    const entries = [];
    const nearRoot = new THREE.Group();
    const farRoot = new THREE.Group();
    farRoot.visible = false;
    scene.add(nearRoot, farRoot);

    function registerItem(id, label, building, x, z, eyeOffset, camDist, labelY) {
      building.position.x += x;
      building.position.z += z;
      nearRoot.add(building);

      const far = building.userData.far;
      far.position.x += x;
      far.position.z += z;
      farRoot.add(far);

      // Scale person (1.8 m) + narrow electric car (2.5 m) beside every building
      scene.add(makeScalePair(x + eyeOffset.x, z + eyeOffset.z));

      entries.push({
        id, label, x, z, building, far,
        eyePos: new THREE.Vector3(x + eyeOffset.x - 4, 1.7, z + eyeOffset.z + 10),
        eyeTarget: new THREE.Vector3(x, Math.min(35, labelY * 0.35), z),
        camPos: new THREE.Vector3(x + camDist * 0.42, camDist * 0.42 + labelY * 0.28, z + camDist),
        camTarget: new THREE.Vector3(x, labelY * 0.42, z),
        labelPos: new THREE.Vector3(x, labelY + 12, z),
        stats: building.userData.stats,
        note: building.userData.note,
      });
    }

    // Row layout along X (generous breathing room so every silhouette reads clearly)
    registerItem('control',  '1. Control Centre', kit.controlCentre(),            -470, 0, { x: 0,  z: 44 },  135, 38);
    registerItem('council',  '2. Council Hall',   kit.councilHall(),              -355, 0, { x: 0,  z: 36 },  115, 25);
    registerItem('lift',     '3. Central Lift Hub', kit.liftHub(80),            LIFT_X, 0, { x: 0,  z: 74 },  175, 44);
    registerItem('hospital', '4. Main Hospital',  kit.hospital(),                  -65, 0, { x: 0,  z: 34 },  135, 40);
    registerItem('midrise',  '8. Crown Mid-Rise', kit.midRise(7),                   32, 0, { x: 0,  z: 22 },  105, 48);

    // Sky Bridge displayed at y = 26 m between two minimal reference tower-dock stubs on the lab pad
    const bridgeX = 116;
    const stubMat = new THREE.MeshStandardMaterial({ color: 0xd9d4ca, roughness: 0.78 });
    for (const sx of [bridgeX - 30, bridgeX + 30]) {
      const stub = new THREE.Mesh(new THREE.BoxGeometry(5, 38, 12), stubMat);
      stub.position.set(sx, 19, 0);
      stub.castShadow = true; stub.receiveShadow = true;
      scene.add(stub);
    }
    const bridgeObj = kit.skyBridge({ x: -27.5, y: 26, z: 0 }, { x: 27.5, y: 26, z: 0 });
    registerItem('bridge',   '7. Sky Bridge',     bridgeObj,                   bridgeX, 0, { x: 0,  z: 18 },   92, 34);

    registerItem('towerA',   '6a. Tower: Cable Needle',  kit.tower('a', 290, 11),  206, 0, { x: 0,  z: 26 },  330, 315);
    registerItem('towerB',   '6b. Tower: Lattice Garden',kit.tower('b', 270, 22),  282, 0, { x: 0,  z: 26 },  315, 280);
    registerItem('towerC',   '6c. Tower: Hung Blocks',   kit.tower('c', 250, 33),  358, 0, { x: 0,  z: 26 },  300, 265);
    registerItem('spine',    '5. The Spine (600 m)',     kit.spine(600),           468, 0, { x: 0,  z: 32 },  620, 615);

    // ---------- "Spread 3 seeded towers of each variant" comparison group (built up front -> zero hitch) ----------
    const spreadNear = new THREE.Group();
    const spreadFar = new THREE.Group();
    spreadNear.visible = false;
    spreadFar.visible = false;
    scene.add(spreadNear, spreadFar);

    const spreadSpecs = [
      // 2 additional seeded instances behind each primary variant A, B, C (total 3 of each variant!)
      { v: 'a', h: 215, s: 102, x: 206, z: -95  },
      { v: 'a', h: 385, s: 203, x: 206, z: -185 },
      { v: 'b', h: 195, s: 114, x: 282, z: -95  },
      { v: 'b', h: 355, s: 215, x: 282, z: -185 },
      { v: 'c', h: 185, s: 126, x: 358, z: -95  },
      { v: 'c', h: 340, s: 227, x: 358, z: -185 },
    ];
    for (const sp of spreadSpecs) {
      const tw = kit.tower(sp.v, sp.h, sp.s);
      tw.position.set(sp.x, 0, sp.z);
      spreadNear.add(tw);
      const tf = tw.userData.far;
      tf.position.set(sp.x, 0, sp.z);
      spreadFar.add(tf);
    }

    // ---------- UI: Focus Buttons, Info Card & Floating 3D Labels ----------
    const focusBtnsEl = document.getElementById('focus-buttons');
    const labelsLayer = document.getElementById('labels-layer');
    const cardName = document.getElementById('card-name');
    const cardNote = document.getElementById('card-note');
    const cardStat = document.getElementById('card-stat');

    let activeEntry = entries[2]; // default focus: Lift Hub / Overview
    const labelElems = [];

    // Smooth camera transition state (no per-frame allocations)
    const camGoalPos = camera.position.clone();
    const camGoalTgt = controls.target.clone();
    let camLerpK = 0;

    function flyTo(pos, tgt) {
      camGoalPos.copy(pos);
      camGoalTgt.copy(tgt);
      camLerpK = 1.0;
    }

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

    for (const entry of entries) {
      const btn = document.createElement('button');
      btn.textContent = entry.label;
      btn.dataset.id = entry.id;
      btn.addEventListener('click', () => selectEntry(entry, true));
      focusBtnsEl.appendChild(btn);

      const lbl = document.createElement('div');
      lbl.className = 'b-label';
      lbl.innerHTML = `${entry.label}<span>${entry.stats.tris.toLocaleString()} tris &middot; ${entry.stats.drawCalls} DCs</span>`;
      lbl.addEventListener('click', () => selectEntry(entry, true));
      labelsLayer.appendChild(lbl);
      labelElems.push({ el: lbl, entry });
    }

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

    btnLabels.addEventListener('click', () => {
      showLabels = !showLabels;
      btnLabels.classList.toggle('active', showLabels);
      labelsLayer.style.display = showLabels ? 'block' : 'none';
    });

    document.getElementById('btn-sky').addEventListener('click', () => {
      flyTo(new THREE.Vector3(10, 310, 740), new THREE.Vector3(10, 75, 0));
    });

    document.getElementById('btn-eye').addEventListener('click', () => {
      flyTo(activeEntry.eyePos, activeEntry.eyeTarget);
    });

    document.getElementById('btn-cutaway').addEventListener('click', () => {
      selectEntry(entries[2], false);
      flyTo(new THREE.Vector3(LIFT_X + 68, -28, 92), new THREE.Vector3(LIFT_X, -38, 0));
    });

    controls.addEventListener('start', () => { camLerpK = 0; });
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    selectEntry(entries[0], false);
    updateKitSum();

    // ---------- Animation & Performance Readout Loop ----------
    const _proj = new THREE.Vector3();
    const _tmpCol = new THREE.Color();
    const sunDayCol = new THREE.Color(0xfff6e8);
    const sunNightCol = new THREE.Color(0x88a8d4);
    const hemiSkyDay = new THREE.Color(0xeef5fc);
    const hemiSkyNight = new THREE.Color(0x1f2e47);
    const hemiGndDay = new THREE.Color(0x9aa39b);
    const hemiGndNight = new THREE.Color(0x141a24);

    const fpsEl = document.getElementById('stat-fps');
    const dcEl = document.getElementById('stat-dc');
    const trisEl = document.getElementById('stat-tris');
    let frames = 0, lastStatT = performance.now();
    const startT = performance.now();

    function animate(now) {
      requestAnimationFrame(animate);
      const t = (now - startT) * 0.001;

      // Smooth Day <-> Night transition
      nightCurrent += (nightTarget - nightCurrent) * 0.06;
      const nk = nightCurrent;

      _tmpCol.copy(daySky).lerp(nightSky, nk);
      scene.background.copy(_tmpCol);
      scene.fog.color.copy(_tmpCol);

      sunLight.color.copy(sunDayCol).lerp(sunNightCol, nk);
      sunLight.intensity = THREE.MathUtils.lerp(2.2, 0.32, nk);
      hemiLight.color.copy(hemiSkyDay).lerp(hemiSkyNight, nk);
      hemiLight.groundColor.copy(hemiGndDay).lerp(hemiGndNight, nk);
      hemiLight.intensity = THREE.MathUtils.lerp(0.92, 0.36, nk);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.85, 0.22, nk);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1.05, 1.15, nk);

      // Update Crown Kit (interior glass nightK + Lift Hub cars + Spine pods)
      kit.update(t, nk);

      // Smooth focus camera transition
      if (camLerpK > 0.005) {
        camera.position.lerp(camGoalPos, 0.09);
        controls.target.lerp(camGoalTgt, 0.09);
        camLerpK *= 0.92;
      }
      controls.update();

      renderer.render(scene, camera);

      // Update projected 3D labels
      if (showLabels) {
        const w = window.innerWidth, h = window.innerHeight;
        for (let i = 0; i < labelElems.length; i++) {
          const item = labelElems[i];
          _proj.copy(item.entry.labelPos).project(camera);
          if (_proj.z > 1 || _proj.x < -1.1 || _proj.x > 1.1 || _proj.y < -1.1 || _proj.y > 1.1) {
            item.el.style.display = 'none';
          } else {
            item.el.style.display = 'block';
            item.el.style.left = `${(_proj.x * 0.5 + 0.5) * w}px`;
            item.el.style.top = `${(-_proj.y * 0.5 + 0.5) * h}px`;
          }
        }
      }

      // Perf readout (4x per second)
      frames++;
      if (now - lastStatT >= 250) {
        const fps = Math.round((frames * 1000) / (now - lastStatT));
        fpsEl.textContent = fps;
        dcEl.textContent = renderer.info.render.calls;
        trisEl.textContent = renderer.info.render.triangles.toLocaleString();
        frames = 0;
        lastStatT = now;
      }
    }

    requestAnimationFrame(animate);
  </script>
</body>
</html>
```

### Summary
- Delivered `crown-lab/crown-kit.js` (zero-import ES module exporting `makeCrownKit(THREE, { seed })`) and `crown-lab/index.html` (Three.js 0.187 lab viewer with `OrbitControls` + `RoomEnvironment` PMREM).
- Built all 8 Crown building types from one shared material set, geometry-merging buckets, instanced 3D shading fins/rails/planters/anchors, and an opaque interior-mapped glass shader (chained `onBeforeCompile`, canvas window + emissive maps, seeded warm night rooms).
- Every building stays within `4–6` draw calls and well under the triangle budgets (with `1–2` draw-call, `< 2k` tri `userData.far` silhouettes, `8 m` slope plinths, active open ground floors, warm timber soffits, and zero per-frame allocations in `update(t, nightK)`).

END OF ROUND 36
</pasted_content id="ec58">
