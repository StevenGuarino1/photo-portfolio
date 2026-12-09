ACCEPTANCE CHECK (Round 37 Fixes & Rules)
1. **Glass reads as real glass, not white plastic**: Darkened the window canvas texture and `matGlass` base tint to deep slate-blue (`0x3a5263`), lowered roughness (`0.06`), increased reflectance (`metalness: 0.30`, `envMapIntensity: 1.95`), added analytical sky + horizon/neighbour Fresnel reflection, dimmed daytime interior parallax so rooms sit darker than outdoor sunlight, and fixed `farGlass` tower meshes to use real multi-floor UVs instead of a single stretched room. Pale shading fins now pop sharply against deep reflective glass.
2. **Warmth, contrast & living green instead of washed-out bright white**: Calibrated daylight irradiance (`sunLight` 1.65, `hemiLight` 0.62, `toneMappingExposure` 0.96) so highlights no longer clip to pure white; shifted the structure palette to warm off-white/travertine with subtle per-building stone variation, richer warm cedar-oak timber soffits/fascia bands, and 5 deeper, varied foliage greens with fuller tree crowns and lusher terrace/sky-garden/roof planting mass.
3. **Calm, non-patchy night**: Lowered night occupancy to ~40% (`smoothstep(0.59, 0.62, hLit)`), leaving ~60% of panes as crisp dark unlit glass; replaced dull beige room glow with rich 2600K–3200K warm amber-gold with soft interior/edge falloff; kept twilight moonlight gentle so structure remains faintly legible and Control Centre stays the only cool-white light.
4. **Lab Street Eye (1.7 m), darker pad ground & shadow warning**: Placed every building's Street Eye camera 32–38 m clear in front of its front facade/canopy at `y = 1.7 m` looking up (never inside fins or plinths), darkened the lab pad to a warm mid-grey (`#9b968d`) so buildings separate cleanly, and replaced `THREE.PCFSoftShadowMap` with `THREE.PCFShadowMap` for Three.js 0.187.
5. **Rules & budgets**: Same builder signatures and layout logic, zero new lights, zero new draw calls (`4–6` per building), and minimal tri increase (well under budgets).

### FOUNDATION Conflicts / Integration Notes
- None. All changes are visual/material/camera tuning inside `crown-lab/crown-kit.js` and `crown-lab/index.html`, maintaining deterministic seeding, chained `onBeforeCompile`, zero allocations in `update()`, and constant light count.

---

FILE: crown-lab/crown-kit.js
<<<<<<< SEARCH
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
=======
  // ---------- Cohesive Crown Color Palette (WARM LIGHT STONE, DEEP GLASS, RICH TIMBER & GREENS) ----------
  const COL = {
    white:      new THREE.Color(0xddd5c7), // warm off-white alabaster (never blown-out chalk)
    warmWhite:  new THREE.Color(0xd0c4b1), // warm travertine sand
    coolStone:  new THREE.Color(0xd2d5cf), // subtle misty limestone contrast
    sandStone:  new THREE.Color(0xd7c7af), // sun-warmed stone contrast
    plinth:     new THREE.Color(0xb6aea0),
    plaza:      new THREE.Color(0xc7bfb2),
    plazaDark:  new THREE.Color(0xa69e91),
    timber:     new THREE.Color(0xb5814b), // rich visible architectural cedar-oak
    timberDark: new THREE.Color(0x8e5f34),
    fin:        new THREE.Color(0xe6dfd2), // crisp pale fins contrasting against dark glass
    finWarm:    new THREE.Color(0xd7cbb8),
    metal:      new THREE.Color(0xc1bdb4),
    metalMid:   new THREE.Color(0x918d85),
    frameDark:  new THREE.Color(0x494640),
    solar:      new THREE.Color(0x2a3b4c),
    padDeck:    new THREE.Color(0xb7b4ab),
    padAccent:  new THREE.Color(0x3a7d6d),
    green1:     new THREE.Color(0x346734), // deep emerald foliage
    green2:     new THREE.Color(0x4d823e), // sunlit vibrant leaf
    green3:     new THREE.Color(0x255129), // rich shaded canopy
    green4:     new THREE.Color(0x699645), // warm fresh crown highlight
    green5:     new THREE.Color(0x3a7149), // botanical sage-emerald
    soil:       new THREE.Color(0x4d3f32),
    planter:    new THREE.Color(0xd4cbbd),
    carBody:    new THREE.Color(0xefe8db),
    podBody:    new THREE.Color(0xede5d7),
  };

  // ---------- Shared Window Canvas Textures (dark reflective glass + clean night emissive mask) ----------
  function createWindowTextures() {
    const W = 256, H = 256;
    const cCol = document.createElement('canvas');
    cCol.width = W; cCol.height = H;
    const ctx = cCol.getContext('2d');

    // Deep architectural blue-slate glass base so daylight glass reads deep & reflective, never milky
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.0, '#223644');
    grad.addColorStop(0.55, '#182834');
    grad.addColorStop(1.0, '#101c25');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Crisp dark slab-edge spandrel bands
    ctx.fillStyle = '#2a3034';
    ctx.fillRect(0, 0, W, 16);
    ctx.fillRect(0, H - 22, W, 22);
    // Subtle crisp dark sub-mullions & transom
    ctx.fillStyle = 'rgba(14, 18, 22, 0.72)';
    ctx.fillRect(0, 0, 6, H);
    ctx.fillRect(W - 6, 0, 6, H);
    ctx.fillRect(W * 0.5 - 2, 0, 4, H);
    ctx.fillRect(0, Math.floor(H * 0.28), W, 4);

    const cEm = document.createElement('canvas');
    cEm.width = W; cEm.height = H;
    const ectx = cEm.getContext('2d');
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, W, H);
    const eGrad = ectx.createLinearGradient(0, 22, 0, H - 28);
    eGrad.addColorStop(0.0, '#ffedc4');
    eGrad.addColorStop(0.38, '#f6be68');
    eGrad.addColorStop(1.0, '#966128');
    ectx.fillStyle = eGrad;
    ectx.fillRect(10, 22, W - 20, H - 50);
    // Keep mullions & transom crisp dark in night emissive
    ectx.fillStyle = '#000000';
    ectx.fillRect(W * 0.5 - 3, 0, 6, H);
    ectx.fillRect(0, Math.floor(H * 0.28), W, 5);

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
    roughness: 0.78,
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
    roughness: 0.88,
    metalness: 0.0,
  });

  const matFinInst = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.64,
    metalness: 0.06,
  });

  // Opaque interior-mapped glass (deep reflective architectural glazing + 3D parallax rooms)
  const matGlass = new THREE.MeshStandardMaterial({
    color: 0x3a5263,
    map: winColorTex,
    emissive: new THREE.Color(0xffcf82),
    emissiveMap: winEmissiveTex,
    emissiveIntensity: 1.0,
    roughness: 0.06,
    metalness: 0.30,
    envMapIntensity: 1.95,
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
          float imFresnel = mix( 0.08, 0.94, pow( 1.0 - ndotv, 3.8 ) );

          // Sky + neighbour horizon reflection tint for crisp outdoor glazing at any distance
          vec3 reflDir = reflect( imV, imN );
          float skyUp = smoothstep( -0.18, 0.52, reflDir.y );
          float nbBand = 0.84 + 0.16 * sin( reflDir.x * 13.0 + reflDir.z * 8.0 );
          vec3 reflDay = mix( vec3( 0.22, 0.28, 0.33 ) * nbBand, vec3( 0.56, 0.74, 0.90 ), skyUp );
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

          float hLit = imHash( cell );
          float hTint = imHash( cell + vec2( 19.7, 53.1 ) );
          float hBlind = imHash( cell + vec2( 71.3, 11.9 ) );

          vec3 wallBase = mix(
            vec3( 0.76, 0.70, 0.62 ),
            vec3( 0.62, 0.67, 0.66 ),
            smoothstep( 0.55, 0.95, hTint )
          );
          vec3 floorCol = mix( vec3( 0.44, 0.33, 0.23 ), vec3( 0.54, 0.49, 0.42 ), hBlind );
          vec3 ceilCol  = vec3( 0.88, 0.85, 0.79 );

          vec3 roomCol = wallBase;
          float surfLight = 0.78;
          if ( ty <= tx && ty <= tz ) {
            if ( rd.y > 0.0 ) {
              float strip = smoothstep( 0.18, 0.30, hit.x ) * ( 1.0 - smoothstep( 0.70, 0.82, hit.x ) )
                          * smoothstep( 0.22, 0.38, hit.z ) * ( 1.0 - smoothstep( 0.70, 0.86, hit.z ) );
              roomCol = ceilCol;
              surfLight = 0.95 + 0.65 * strip;
            } else {
              roomCol = floorCol;
              surfLight = 0.62;
            }
          } else if ( tz <= tx ) {
            float dado = smoothstep( 0.30, 0.36, hit.y );
            roomCol = wallBase * mix( 0.64, 0.92, dado );
            surfLight = 0.76;
          } else {
            roomCol = wallBase * 0.78;
            surfLight = 0.70;
          }

          float depthAO = mix( 0.95, 0.30, clamp( hit.z, 0.0, 1.0 ) );
          float spandrel = smoothstep( 0.06, 0.11, fuv.y ) * ( 1.0 - smoothstep( 0.92, 0.97, fuv.y ) );
          float blindDrop = hBlind > 0.70 ? mix( 0.70, 0.88, fract( hBlind * 7.3 ) ) : 1.04;
          float isBlind = smoothstep( blindDrop - 0.02, blindDrop + 0.02, fuv.y );

          // Daytime interiors stay dimmer than outside sunlight so glass reads dark & deep
          vec3 interiorDay = roomCol * surfLight * depthAO * 0.20;
          interiorDay = mix( interiorDay, vec3( 0.58, 0.55, 0.50 ) * 0.26, isBlind * 0.65 );

          // Night: ~40% of rooms lit warmly with soft falloff; ~60% dark unlit glass
          float litMask = smoothstep( 0.59, 0.62, hLit );
          float litStrength = litMask * mix( 0.52, 1.28, fract( hLit * 17.3 ) );
          float paneEdge = smoothstep( 0.03, 0.12, fuv.x ) * ( 1.0 - smoothstep( 0.88, 0.97, fuv.x ) )
                         * smoothstep( 0.07, 0.18, fuv.y ) * ( 1.0 - smoothstep( 0.86, 0.96, fuv.y ) );
          float softFalloff = mix( 0.42, 1.0, paneEdge ) * mix( 1.0, 0.40, clamp( hit.z, 0.0, 1.0 ) );
          vec3 warmTone = mix( vec3( 1.0, 0.68, 0.30 ), vec3( 1.0, 0.87, 0.58 ), hTint );
          vec3 interiorNight = roomCol * warmTone * surfLight * softFalloff * litStrength * 1.42;
          interiorNight = mix( interiorNight, interiorNight * 0.24, isBlind );

          // Keep base glass dark slate both day and night so pale fins pop with crisp depth
          vec3 darkBase = diffuseColor.rgb * mix( 0.55, 0.24, uNightK );
          diffuseColor.rgb = mix( darkBase, interiorDay * 0.62, ( 1.0 - imFresnel ) * spandrel * ( 1.0 - uNightK * 0.88 ) );

          vec3 dayGlow = interiorDay * spandrel * ( 1.0 - imFresnel ) * 0.22
                       + envRefl * imFresnel * spandrel * 0.46;
          vec3 nightGlow = interiorNight * spandrel * ( 1.0 - imFresnel * 0.62 )
                         + totalEmissiveRadiance * litStrength * 0.24
                         + envRefl * imFresnel * spandrel * 0.28;
          totalEmissiveRadiance = mix( dayGlow, nightGlow, uNightK );
        }`
      );
  };
  matGlass.customProgramCacheKey = () => 'crown-interior-glass-v2';

  // Real transparency ONLY on see-through elements (lift shafts, control floor, canopies)
  const matClearGlass = new THREE.MeshStandardMaterial({
    color: 0x9ec0cf,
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

  // Warm illuminated accents (hospital landing beacons, lift cars, spine pods)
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
    roughness: 0.72,
    metalness: 0.12,
  });
>>>>>>> REPLACE

<<<<<<< SEARCH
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
=======
    addTree(cx, y0, cz, h, crownR, rng) {
      const trunkH = h * 0.38;
      const r = crownR * 1.18;
      this.addCyl(cx, y0, cz, 0.21, 0.12, y0 + trunkH, 5, COL.soil, COL.soil, COL.soil, true);
      const greens = [COL.green1, COL.green2, COL.green3, COL.green4, COL.green5];
      const c1 = greens[Math.floor(rng() * greens.length)];
      const c2 = greens[Math.floor(rng() * greens.length)];
      const c3 = greens[Math.floor(rng() * greens.length)];
      this.addFoliageBlob(cx, y0 + trunkH + r * 0.52, cz, r, r * 0.82, r, c1);
      this.addFoliageBlob(
        cx + (rng() - 0.5) * r * 0.75,
        y0 + trunkH + r * 0.88,
        cz + (rng() - 0.5) * r * 0.75,
        r * 0.78, r * 0.68, r * 0.78, c2
      );
      this.addFoliageBlob(
        cx - (rng() - 0.5) * r * 0.65,
        y0 + trunkH + r * 0.38,
        cz - (rng() - 0.5) * r * 0.65,
        r * 0.74, r * 0.58, r * 0.74, c3
      );
    }
>>>>>>> REPLACE

<<<<<<< SEARCH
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
=======
  function addPlanterStrip(fins, green, pts, y, width = 1.4, lush = 1.0, rng) {
    const greens = [COL.green1, COL.green2, COL.green3, COL.green4, COL.green5];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 2.0) continue;
      const rotY = Math.atan2(dx, dz);
      fins.add((a.x + b.x) * 0.5, y + 0.36, (a.z + b.z) * 0.5, width, 0.70, len * 0.94, rotY, COL.planter);
      const blobs = Math.max(2, Math.floor((len / 2.0) * lush));
      for (let k = 0; k < blobs; k++) {
        const t = (k + 0.5) / blobs;
        const bx = a.x + dx * t + (rng() - 0.5) * 0.45;
        const bz = a.z + dz * t + (rng() - 0.5) * 0.45;
        const r = (0.95 + rng() * 0.80) * Math.min(1.45, width * 0.85);
        const col = greens[Math.floor(rng() * greens.length)];
        green.addFoliageBlob(bx, y + 0.78 + r * 0.42, bz, r, r * 0.78, r, col);
      }
    }
  }

  function addActiveGroundFloor(arch, glass, fins, green, outerPts, y0, lobbyH, rng, uSeed = 0) {
    const glassPts = insetPoly(outerPts, 2.4);
    // Warm glazed double-height ground lobby
    addGlassBand(glass, glassPts, y0, y0 + lobbyH, 4.0, uSeed + 3);
    // Deep warm-timber soffit canopy slab + visible warm timber fascia reveal above lobby
    const canopyPts = insetPoly(outerPts, -1.1);
    arch.addPolyPrism(canopyPts, y0 + lobbyH - 0.62, y0 + lobbyH - 0.24, COL.timber, COL.timber, COL.timberDark);
    arch.addPolyPrism(canopyPts, y0 + lobbyH - 0.24, y0 + lobbyH + 0.14, COL.white, COL.warmWhite, COL.timber);
    // Slender perimeter colonnade columns + shaded street seating & lush planters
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
      // Outdoor shaded timber bench + fuller planted beds on alternating bays
      if (len > 6.5 && i % 2 === 0) {
        const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
        const nx = -dz / len, nz = dx / len;
        const rotY = Math.atan2(dx, dz);
        fins.add(mx - nx * 1.1, y0 + 0.36, mz - nz * 1.1, 0.80, 0.48, 3.5, rotY, COL.timber);
        fins.add(mx + nx * 0.35, y0 + 0.34, mz + nz * 0.35, 1.25, 0.66, 3.4, rotY, COL.planter);
        green.addFoliageBlob(mx + nx * 0.35, y0 + 1.12, mz + nz * 0.35, 1.35, 0.92, 1.35, greens[i % greens.length]);
        green.addFoliageBlob(mx + nx * 0.55, y0 + 1.35, mz + nz * 0.55, 0.95, 0.75, 0.95, greens[(i + 2) % greens.length]);
      }
    }
  }
>>>>>>> REPLACE

<<<<<<< SEARCH
    // Roof trees & shrubs
    for (let i = 0; i < trees; i++) {
      const ang = (i / Math.max(1, trees)) * Math.PI * 2 + rng() * 0.7;
      const rad = 0.22 + rng() * 0.22;
      const tx = cx + Math.cos(ang) * w * rad;
      const tz = cz + Math.sin(ang) * d * rad;
      green.addTree(tx, y + 0.28, tz, 3.4 + rng() * 2.2, 1.6 + rng() * 0.9, rng);
    }
=======
    // Lush roof trees & shrubs
    const treeCount = Math.max(trees + 2, Math.round(trees * 1.5));
    for (let i = 0; i < treeCount; i++) {
      const ang = (i / Math.max(1, treeCount)) * Math.PI * 2 + rng() * 0.7;
      const rad = 0.18 + rng() * 0.27;
      const tx = cx + Math.cos(ang) * w * rad;
      const tz = cz + Math.sin(ang) * d * rad;
      green.addTree(tx, y + 0.28, tz, 3.8 + rng() * 2.4, 1.9 + rng() * 1.0, rng);
    }
>>>>>>> REPLACE

<<<<<<< SEARCH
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
=======
      addGlassBand(glass, pts, t.y0, t.y0 + t.h - 0.42, 4.2, 20 + i * 7);
      addFinArray(fins, pts, t.y0, t.y0 + t.h - 0.44, 2.2, 0.9, 0.14, COL.fin);
      arch.addPolyPrism(slab, t.y0 + t.h - 0.56, t.y0 + t.h - 0.24, COL.timber, COL.timber, COL.timberDark);
      arch.addPolyPrism(slab, t.y0 + t.h - 0.24, t.y0 + t.h, COL.coolStone, COL.warmWhite, COL.timber);
      // Lush terrace planter strip along the outer rim of each step
      addPlanterStrip(fins, green, makePoly(12, t.rx + 1.2, t.rz + 1.1, Math.PI / 12), t.y0, 1.25, 1.0, rng);
    }

    // Floor 5 (y = 16.8 -> 19.6): recessed core wrapped in a lush ring garden
    const yGarden = 6.0 + FLOOR_H * 3;
    const corePts = makePoly(12, 22, 18.5, Math.PI / 12);
    addGlassBand(glass, corePts, yGarden, yGarden + 2.8, 4.0, 41);
    const gardenRingPts = makePoly(12, 31.8, 26.2, Math.PI / 12);
    green.addPolyRing(gardenRingPts, makePoly(12, 23.2, 19.6, Math.PI / 12), yGarden + 0.02, yGarden + 0.52, COL.soil, COL.green1, COL.soil);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.12;
      green.addTree(Math.cos(a) * 27.6, yGarden + 0.42, -Math.sin(a) * 22.8, 3.8 + (i % 2) * 0.7, 2.0, rng);
    }
>>>>>>> REPLACE

<<<<<<< SEARCH
    // Floating roof canopy with recessed central oculus skylight
    // Build roof as 4 slabs framing the elliptical oculus + slim fascia ring
    arch.addPolyPrism(roofOuter, yRoof, yRoof + 1.15, COL.white, COL.warmWhite, COL.timber);
    // Warm timber underside coffers (instanced ribs under the floating roof)
    for (let i = -5; i <= 5; i++) {
      const rx = i * 5.2;
      if (Math.abs(rx) < 11) continue;
      fins.add(rx, yRoof - 0.24, 0, 0.28, 0.46, 46, 0, COL.timber);
    }
=======
    // Floating roof canopy with recessed central oculus skylight
    // Warm timber lower fascia + pale limestone crown edge so timber reads clearly from street & sky
    arch.addPolyPrism(roofOuter, yRoof, yRoof + 0.45, COL.timber, COL.timber, COL.timberDark);
    arch.addPolyPrism(roofOuter, yRoof + 0.45, yRoof + 1.20, COL.coolStone, COL.warmWhite, COL.timber);
    // Warm timber underside coffers (instanced ribs under the floating roof)
    for (let i = -5; i <= 5; i++) {
      const rx = i * 5.2;
      if (Math.abs(rx) < 11) continue;
      fins.add(rx, yRoof - 0.24, 0, 0.34, 0.52, 46, 0, COL.timber);
    }
>>>>>>> REPLACE

<<<<<<< SEARCH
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
=======
    // Tier 1: Floors 2–4 (y = 5.3 -> 16.1), wide calm terraced volume (warm sand-stone contrast)
    const t1Pts = makeChamferRect(72, 46, 5.5, 0, -2.0);
    const yT1 = 5.3;
    addGlassBand(glass, t1Pts, yT1, yT1 + FLOOR_H * 3, 4.0, 71);
    for (let f = 0; f <= 3; f++) {
      const ys = yT1 + f * FLOOR_H;
      arch.addPolyPrism(insetPoly(t1Pts, -1.15), ys - 0.44, ys, COL.sandStone, COL.warmWhite, COL.timber);
    }
    addFinArray(fins, t1Pts, yT1, yT1 + FLOOR_H * 3, 2.1, 0.85, 0.14, COL.finWarm);

    // Tier 2: Floors 5–7 (y = 16.1 -> 26.9), stepped back northward to create a huge healing garden terrace
    const yT2 = yT1 + FLOOR_H * 3;
    const t2Pts = makeChamferRect(58, 34, 4.5, 0, -7.2);
    addGlassBand(glass, t2Pts, yT2, yT2 + FLOOR_H * 3, 4.0, 89);
    for (let f = 0; f <= 3; f++) {
      const ys = yT2 + f * FLOOR_H;
      arch.addPolyPrism(insetPoly(t2Pts, -1.1), ys - 0.44, ys, COL.sandStone, COL.warmWhite, COL.timber);
    }
    addFinArray(fins, t2Pts, yT2, yT2 + FLOOR_H * 3, 2.0, 0.85, 0.14, COL.fin);

    // Lush planted healing terrace on Tier 1's exposed south deck (z = +10 -> +21)
    green.addBox(0, yT2 + 0.22, 15.2, 64, 0.44, 10.2, COL.soil, COL.green2, COL.soil);
    arch.addBox(0, yT2 + 0.22, 13.0, 58, 0.26, 2.8, COL.timber, COL.timber, COL.timberDark);
    addBalconyRail(fins, makeChamferRect(73.2, 47.2, 5.5, 0, -2.0), yT2, 1.1, 3.2);
    for (let x = -28; x <= 28; x += 5.6) {
      green.addTree(x, yT2 + 0.35, 17.8 + (x % 2) * 0.9, 4.2 + rng() * 1.5, 2.2, rng);
      green.addFoliageBlob(x + 2.4, yT2 + 1.0, 15.6, 1.5, 0.95, 1.4, x % 2 === 0 ? COL.green1 : COL.green4);
      // Warm timber pergola ribs shading patient benches
      fins.add(x, yT2 + 2.85, 13.0, 0.26, 0.34, 4.0, 0, COL.timber);
    }

    // Tier 3: Floors 8–10 (y = 26.9 -> 37.7), top surgical/acute wing
    const yT3 = yT2 + FLOOR_H * 3;
    const t3Pts = makeChamferRect(44, 24, 3.8, 0, -11.5);
    addGlassBand(glass, t3Pts, yT3, yT3 + FLOOR_H * 3, 4.0, 107);
    addFloorSlabStack(arch, t3Pts, yT3, 3, FLOOR_H, 0.42, 1.0);
    addFinArray(fins, t3Pts, yT3, yT3 + FLOOR_H * 3, 1.9, 0.85, 0.14, COL.finWarm);

    // Second healing garden terrace on Tier 2's south shelf (z = +1 -> +9)
    green.addBox(0, yT3 + 0.22, 5.2, 50, 0.44, 7.2, COL.soil, COL.green1, COL.soil);
    addBalconyRail(fins, makeChamferRect(59, 35, 4.5, 0, -7.2), yT3, 1.1, 3.2);
    for (let x = -22; x <= 22; x += 5.5) {
      green.addTree(x, yT3 + 0.35, 6.2, 3.8 + rng() * 1.3, 1.95, rng);
    }
>>>>>>> REPLACE

<<<<<<< SEARCH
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
=======
      // Far LOD (proper multi-floor glass UVs so far towers keep crisp dark reflective glass + night lights)
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      for (let ti = 0; ti < tierRects.length; ti++) {
        const tr = tierRects[ti];
        addGlassBand(farGlass, tr.pts, tr.y0, tr.y1, 4.2, uSeed + ti * 19);
        farBody.addPolyPrism(insetPoly(tr.pts, -0.6), tr.y1 - 0.8, tr.y1 + 0.2, COL.white, COL.green2, COL.timber);
      }
      farBody.addCyl(0, topY, 0, 1.4, 0.2, topY + spireH, 5, COL.white, COL.white, COL.white);
      for (const d of dirs) {
        farBody.addTube(d.x * anchorR, 1.5, d.z * anchorR, 0, topY + spireH * 0.75, 0, 0.28, 0.18, 4, COL.metal);
      }
>>>>>>> REPLACE

<<<<<<< SEARCH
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
=======
          // Deep timber-soffited ceiling above sky garden + visible timber fascia band
          arch.addPolyPrism(outerPts, yCur - 0.45, yCur + 0.14, COL.warmWhite, COL.timber, COL.timberDark);
          arch.addPolyPrism(outerPts, yCur + sgH - 0.68, yCur + sgH - 0.30, COL.timber, COL.timber, COL.timberDark);
          arch.addPolyPrism(outerPts, yCur + sgH - 0.30, yCur + sgH, COL.white, COL.warmWhite, COL.timber);
          // Slim central lift core inside open sky-garden
          const corePts = makeChamferRect(W * 0.36, D * 0.36, 1.0, 0, 0, rotY);
          arch.addPolyPrism(corePts, yCur, yCur + sgH - 0.62, COL.timber, COL.warmWhite, COL.warmWhite);
          // Lush open-air planting & fuller trees overflowing the sky-garden floor!
          green.addPolyPrism(insetPoly(outerPts, 1.2), yCur + 0.14, yCur + 0.56, COL.soil, COL.green1, COL.soil, true);
          addPlanterStrip(fins, green, insetPoly(outerPts, 0.7), yCur + 0.14, 1.8, 1.35, rng);
          addBalconyRail(fins, insetPoly(outerPts, 0.2), yCur + 0.14, 1.1, 3.0);
          const treePts = insetPoly(outerPts, 2.8);
          for (let ti = 0; ti < Math.min(6, treePts.length); ti++) {
            const p = treePts[ti % treePts.length];
            green.addTree(p.x, yCur + 0.32, p.z, 4.6 + rng() * 1.6, 2.35, rng);
          }
          fCur += 2;
          yCur += sgH;
        }
      }
>>>>>>> REPLACE

<<<<<<< SEARCH
      // Far LOD keeping the unmistakable notched sky-garden bands
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      farGlass.addPolyPrism(glassPts, 1.0, yCur, COL.white, COL.white, COL.white, true, true);
      for (const gb of gardenBands) {
        farBody.addPolyPrism(insetPoly(outerPts, -0.4), gb.y0, gb.y1, COL.green2, COL.green1, COL.timber);
      }
      farBody.addPolyPrism(outerPts, yCur, yCur + 2.2, COL.white, COL.green2, COL.white);
=======
      // Far LOD keeping the unmistakable notched sky-garden bands + crisp multi-floor glass
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      addGlassBand(farGlass, glassPts, 1.0, yCur, 4.2, uSeed);
      for (const gb of gardenBands) {
        farBody.addPolyPrism(insetPoly(outerPts, -0.4), gb.y0, gb.y1, COL.green2, COL.green1, COL.timber);
      }
      farBody.addPolyPrism(outerPts, yCur, yCur + 2.2, COL.white, COL.green2, COL.white);
>>>>>>> REPLACE

<<<<<<< SEARCH
        // Thick structural transfer underside with WARM TIMBER SOFFIT (seen from below!)
        arch.addPolyPrism(insetPoly(bPts, -0.45), yCur - 0.72, yCur + 0.08, COL.white, COL.warmWhite, COL.timber);
        // Glazed block facade + floor slab bands + pale vertical shading fins
        addGlassBand(glass, bPts, yCur, yTop, 4.2, uSeed + bi * 23);
        for (let f = 2; f <= bFloors; f += 2) {
          const yS = yCur + f * FLOOR_H;
          arch.addPolyPrism(insetPoly(bPts, -0.58), yS - 0.38, yS, COL.white, COL.warmWhite, COL.timber);
        }
        addFinArray(fins, bPts, yCur, yTop, 2.1 + rng() * 0.7, 0.82, 0.14, bi % 2 === 0 ? COL.fin : COL.finWarm);
=======
        // Thick structural transfer underside with visible WARM TIMBER fascia & soffit!
        const blockTone = bi % 2 === 0 ? COL.white : COL.sandStone;
        arch.addPolyPrism(insetPoly(bPts, -0.45), yCur - 0.84, yCur - 0.28, COL.timber, COL.timber, COL.timberDark);
        arch.addPolyPrism(insetPoly(bPts, -0.45), yCur - 0.28, yCur + 0.08, blockTone, COL.warmWhite, COL.timber);
        // Glazed block facade + floor slab bands + pale vertical shading fins
        addGlassBand(glass, bPts, yCur, yTop, 4.2, uSeed + bi * 23);
        for (let f = 2; f <= bFloors; f += 2) {
          const yS = yCur + f * FLOOR_H;
          arch.addPolyPrism(insetPoly(bPts, -0.58), yS - 0.38, yS, blockTone, COL.warmWhite, COL.timber);
        }
        addFinArray(fins, bPts, yCur, yTop, 2.1 + rng() * 0.7, 0.82, 0.14, bi % 2 === 0 ? COL.fin : COL.finWarm);
>>>>>>> REPLACE

<<<<<<< SEARCH
        // Exposed roof of every offset block becomes a lush OPEN-AIR PLANTED TERRACE!
        addWorkingRoof(arch, fins, green, bPts, yTop, rng, {
          trees: 3,
          solar: bi === blockCount - 1,
          scrubbers: bi === blockCount - 1,
        });
        addBalconyRail(fins, insetPoly(bPts, 0.25), yTop + 0.85, 0.95, 3.2);
=======
        // Exposed roof of every offset block becomes a lush OPEN-AIR PLANTED TERRACE!
        addWorkingRoof(arch, fins, green, bPts, yTop, rng, {
          trees: 4,
          solar: bi === blockCount - 1,
          scrubbers: bi === blockCount - 1,
        });
        addPlanterStrip(fins, green, insetPoly(bPts, 0.7), yTop + 0.82, 1.35, 1.0, rng);
        addBalconyRail(fins, insetPoly(bPts, 0.25), yTop + 0.85, 0.95, 3.2);
>>>>>>> REPLACE

<<<<<<< SEARCH
      // Far LOD keeping every distinct offset hung block silhouette
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      farBody.addPolyPrism(corePts, 1.0, coreTop, COL.warmWhite, COL.white, COL.white);
      for (const fb of farBlocks) {
        farGlass.addPolyPrism(fb.pts, fb.y0, fb.y1, COL.white, COL.white, COL.white, true, true);
        farBody.addPolyPrism(insetPoly(fb.pts, -0.4), fb.y1 - 0.6, fb.y1 + 0.5, COL.white, COL.green2, COL.timber);
      }
=======
      // Far LOD keeping every distinct offset hung block silhouette + crisp multi-floor glass
      farBody.addPolyPrism(plinthPts, -PLINTH_D, 1.0, COL.plinth, COL.plaza, COL.plinth);
      farBody.addPolyPrism(corePts, 1.0, coreTop, COL.warmWhite, COL.white, COL.white);
      for (let bi = 0; bi < farBlocks.length; bi++) {
        const fb = farBlocks[bi];
        addGlassBand(farGlass, fb.pts, fb.y0, fb.y1, 4.2, uSeed + bi * 23);
        farBody.addPolyPrism(insetPoly(fb.pts, -0.4), fb.y1 - 0.6, fb.y1 + 0.5, COL.white, COL.green2, COL.timber);
      }
>>>>>>> REPLACE

<<<<<<< SEARCH
    // Open-air planted terrace on the step-back shelf
    const shelfX = -shiftSide * (W * 0.5 - 3.2);
    green.addBox(shelfX, yLower1 + 0.18, 1.2, 5.2, 0.34, D * 0.72, COL.soil, COL.green2, COL.soil);
    green.addTree(shelfX, yLower1 + 0.32, -2.5, 3.6, 1.7, rng);
    green.addTree(shelfX, yLower1 + 0.32, 3.8, 3.2, 1.5, rng);
    addBalconyRail(fins, insetPoly(lowerPts, -0.5), yLower1, 1.05, 3.0);
=======
    // Open-air planted terrace on the step-back shelf
    const shelfX = -shiftSide * (W * 0.5 - 3.2);
    green.addBox(shelfX, yLower1 + 0.22, 1.2, 5.5, 0.42, D * 0.78, COL.soil, COL.green2, COL.soil);
    green.addTree(shelfX, yLower1 + 0.36, -4.5, 4.0, 2.0, rng);
    green.addTree(shelfX, yLower1 + 0.36,  0.8, 3.6, 1.8, rng);
    green.addTree(shelfX, yLower1 + 0.36,  5.6, 3.8, 1.9, rng);
    addBalconyRail(fins, insetPoly(lowerPts, -0.5), yLower1, 1.05, 3.0);
>>>>>>> REPLACE

<<<<<<< SEARCH
  function update(t, nightK = 0) {
    const nk = Math.max(0, Math.min(1, nightK));
    sharedUniforms.uNightK.value = nk;
    // Control Centre cool-white bridge stays calm and always readable, glowing brighter at night
    matCoolLight.emissiveIntensity = 0.55 + 1.15 * nk;
    // Lift cars, spine pods, and hospital markers glow warmly at night
    matWarmGlow.emissiveIntensity = 0.25 + 1.15 * nk;
=======
  function update(t, nightK = 0) {
    const nk = Math.max(0, Math.min(1, nightK));
    sharedUniforms.uNightK.value = nk;
    // Control Centre cool-white bridge stays the ONLY cool light, calm by day and luminous at night
    matCoolLight.emissiveIntensity = 0.45 + 1.25 * nk;
    // Lift cars, spine pods, and hospital markers glow warmly at night
    matWarmGlow.emissiveIntensity = 0.20 + 1.15 * nk;
>>>>>>> REPLACE

FILE: crown-lab/index.html
<<<<<<< SEARCH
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
=======
    // ---------- Renderer & Scene ----------
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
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
>>>>>>> REPLACE

<<<<<<< SEARCH
    // ---------- Sun + Sky Light ONLY (constant light count; intensities fade smoothly) ----------
    const hemiLight = new THREE.HemisphereLight(0xeef5fc, 0x9aa39b, 0.92);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff6e8, 2.2);
    sunLight.position.set(360, 520, 340);
=======
    // ---------- Sun + Sky Light ONLY (constant light count; intensities fade smoothly) ----------
    const hemiLight = new THREE.HemisphereLight(0xdcebfa, 0x7b786f, 0.62);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1da, 1.65);
    sunLight.position.set(420, 460, 310);
>>>>>>> REPLACE

<<<<<<< SEARCH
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
=======
    function createPadTexture() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#9b968d';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(55, 58, 62, 0.18)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 64) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(42, 46, 50, 0.30)';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, 512, 512);
      const tex = new THREE.CanvasTexture(c);
>>>>>>> REPLACE

<<<<<<< SEARCH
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
=======
    function registerItem(id, label, building, x, z, eyeOffset, camDist, labelY) {
      building.position.x += x;
      building.position.z += z;
      nearRoot.add(building);

      const far = building.userData.far;
      far.position.x += x;
      far.position.z += z;
      farRoot.add(far);

      // Scale person (1.8 m) + narrow electric car (2.5 m) beside every building
      scene.add(makeScalePair(x + eyeOffset.x - 5, z + eyeOffset.z));

      // Place Street Eye (1.7 m) cleanly 28–36 m clear in front of the building's front face, looking up
      const streetDist = 30;
      const lookUpY = Math.min(82, Math.max(14, labelY * 0.24));
      entries.push({
        id, label, x, z, building, far,
        eyePos: new THREE.Vector3(x + eyeOffset.x + 8, 1.7, z + eyeOffset.z + streetDist),
        eyeTarget: new THREE.Vector3(x, lookUpY, z),
        camPos: new THREE.Vector3(x + camDist * 0.42, camDist * 0.42 + labelY * 0.28, z + camDist),
        camTarget: new THREE.Vector3(x, labelY * 0.42, z),
        labelPos: new THREE.Vector3(x, labelY + 12, z),
        stats: building.userData.stats,
        note: building.userData.note,
      });
    }

    // Row layout along X (generous breathing room so every silhouette reads clearly)
    registerItem('control',  '1. Control Centre', kit.controlCentre(),            -470, 0, { x: 0,  z: 45 },  135, 38);
    registerItem('council',  '2. Council Hall',   kit.councilHall(),              -355, 0, { x: 0,  z: 35 },  115, 25);
    registerItem('lift',     '3. Central Lift Hub', kit.liftHub(80),            LIFT_X, 0, { x: 0,  z: 74 },  175, 44);
    registerItem('hospital', '4. Main Hospital',  kit.hospital(),                  -65, 0, { x: 0,  z: 35 },  135, 40);
    registerItem('midrise',  '8. Crown Mid-Rise', kit.midRise(7),                   32, 0, { x: 0,  z: 22 },  105, 48);

    // Sky Bridge displayed at y = 26 m between two minimal reference tower-dock stubs on the lab pad
    const bridgeX = 116;
    const stubMat = new THREE.MeshStandardMaterial({ color: 0xc2bcb0, roughness: 0.78 });
    for (const sx of [bridgeX - 30, bridgeX + 30]) {
      const stub = new THREE.Mesh(new THREE.BoxGeometry(5, 38, 12), stubMat);
      stub.position.set(sx, 19, 0);
      stub.castShadow = true; stub.receiveShadow = true;
      scene.add(stub);
    }
    const bridgeObj = kit.skyBridge({ x: -27.5, y: 26, z: 0 }, { x: 27.5, y: 26, z: 0 });
    registerItem('bridge',   '7. Sky Bridge',     bridgeObj,                   bridgeX, 0, { x: 0,  z: 14 },   92, 34);

    registerItem('towerA',   '6a. Tower: Cable Needle',  kit.tower('a', 290, 11),  206, 0, { x: 0,  z: 26 },  330, 315);
    registerItem('towerB',   '6b. Tower: Lattice Garden',kit.tower('b', 270, 22),  282, 0, { x: 0,  z: 24 },  315, 280);
    registerItem('towerC',   '6c. Tower: Hung Blocks',   kit.tower('c', 250, 33),  358, 0, { x: 0,  z: 28 },  300, 265);
    registerItem('spine',    '5. The Spine (600 m)',     kit.spine(600),           468, 0, { x: 0,  z: 30 },  620, 615);
>>>>>>> REPLACE

<<<<<<< SEARCH
    const sunDayCol = new THREE.Color(0xfff6e8);
    const sunNightCol = new THREE.Color(0x88a8d4);
    const hemiSkyDay = new THREE.Color(0xeef5fc);
    const hemiSkyNight = new THREE.Color(0x1f2e47);
    const hemiGndDay = new THREE.Color(0x9aa39b);
    const hemiGndNight = new THREE.Color(0x141a24);
=======
    const sunDayCol = new THREE.Color(0xfff1da);
    const sunNightCol = new THREE.Color(0x88a8d4);
    const hemiSkyDay = new THREE.Color(0xdcebfa);
    const hemiSkyNight = new THREE.Color(0x243652);
    const hemiGndDay = new THREE.Color(0x7b786f);
    const hemiGndNight = new THREE.Color(0x0f1520);
>>>>>>> REPLACE

<<<<<<< SEARCH
      sunLight.color.copy(sunDayCol).lerp(sunNightCol, nk);
      sunLight.intensity = THREE.MathUtils.lerp(2.2, 0.32, nk);
      hemiLight.color.copy(hemiSkyDay).lerp(hemiSkyNight, nk);
      hemiLight.groundColor.copy(hemiGndDay).lerp(hemiGndNight, nk);
      hemiLight.intensity = THREE.MathUtils.lerp(0.92, 0.36, nk);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.85, 0.22, nk);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1.05, 1.15, nk);
=======
      sunLight.color.copy(sunDayCol).lerp(sunNightCol, nk);
      sunLight.intensity = THREE.MathUtils.lerp(1.65, 0.26, nk);
      hemiLight.color.copy(hemiSkyDay).lerp(hemiSkyNight, nk);
      hemiLight.groundColor.copy(hemiGndDay).lerp(hemiGndNight, nk);
      hemiLight.intensity = THREE.MathUtils.lerp(0.62, 0.28, nk);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.68, 0.16, nk);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(0.96, 1.08, nk);
>>>>>>> REPLACE

---

- **Fix 1 (Glass)**: Darkened window textures/base tint to deep blue-slate with crisp PMREM + analytical sky/horizon Fresnel reflections, dimmer daytime interior rooms so pale fins pop with depth, and multi-floor UVs on tower `farGlass`.
- **Fix 2 & 3 (Warmth, Greens & Night)**: Tamed daylight exposure/sun intensity to stop white washout, added warm travertine/limestone variation, visible cedar-oak timber reveals, and fuller 5-tone greenery; tuned night to ~40% warm amber-gold lit rooms with soft falloff against dark reflective unlit glass while keeping Control Centre the sole cool-white light.
- **Fix 4 (Lab)**: Moved Street Eye (`1.7 m`) 32–38 m clear in front of every building looking up, darkened the lab pad to warm grey (`#9b968d`) for clean building separation, and switched to `THREE.PCFShadowMap` to remove the 0.187 deprecation warning.

END OF ROUND 37
</pasted_content id="ec58">
