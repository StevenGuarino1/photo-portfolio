  // ---------- The night garden ----------
  // (2026-12-02, Steven: "I want the night to feel kind of alive... a bit of
  // a trip.") What that means here: after dark the land wakes up.
  //  - Glowing mushrooms and flower stalks (cyan, teal, violet, magenta) breathe
  //    slowly, each on its own beat, and flare up as you walk near them.
  //  - Every ~15 s a soft wave of light rolls out from the hall through them.
  //  - Moss and veins in the ground glow in patches, brightest round your feet,
  //    with slow rings spreading out from where you stand.
  //  - The lake's shore glows where the water laps; plankton drifts on it.
  //  - Fireflies blink low in the grass; near you they fall into step.
  //  - Spores drift up on the wind and glitter (outside only, never by photos).
  // By day the plants are just pale plants. All of it scales with WX.U.glow.

  const NIGHT = (() => {
    const U = WX.U;
    const HALL = "vec2(0.0, 24.0)";
    // Shared GLSL: how bright a glowing thing at p is right now.
    const PULSE_UNI = `
      uniform float uTime, uGlow;
      uniform vec3 uYou;`;
    const PULSE = PULSE_UNI + `
      float nightPulse(vec3 p, float seed) {
        float breathe = 0.6 + 0.4 * sin(uTime * (0.5 + seed * 0.6) + seed * 40.0);
        float near = 1.0 - smoothstep(1.5, 10.0, distance(p.xz, uYou.xz));
        float r = length(p.xz - ${HALL});
        float wave = exp(-pow((r - mod(uTime * 9.0, 150.0)) / 7.0, 2.0));
        return breathe * 0.55 + near * near * 1.6 + wave * 1.1;
      }
      vec3 nightHue(vec3 c, float seed) {
        // a slow drift of colour, each plant out of step with the next
        float k = 0.5 + 0.5 * sin(uTime * 0.045 + seed * 6.28);
        return mix(c, c.gbr * 0.6 + c * 0.4, k * 0.55);
      }`;
    const NOISE = `
      float nh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(nh(i), nh(i + vec2(1.0, 0.0)), f.x), mix(nh(i + vec2(0.0, 1.0)), nh(i + vec2(1.0, 1.0)), f.x), f.y);
      }`;
    const uni = (shader) => {
      shader.uniforms.uTime = U.time;
      shader.uniforms.uGlow = U.glow;
      shader.uniforms.uYou = U.you;
    };
    const PALETTE = [0x38eaff, 0x2bffb4, 0x8f5cff, 0xff4fd2, 0x4d7dff, 0xb8ff5a].map((h) => new THREE.Color(h));

    // Glowing plants: emissive parts (attribute glowPart) lit by nightPulse.
    function glowMaterial(material) {
      const before = material.onBeforeCompile;
      const key = material.customProgramCacheKey;
      material.onBeforeCompile = (shader, r) => {
        before?.call(material, shader, r);
        uni(shader);
        // (sway() may have declared uTime already)
        const pulse = shader.vertexShader.includes("uniform float uTime") ? PULSE.replace(PULSE_UNI, "uniform float uGlow; uniform vec3 uYou;") : PULSE;
        shader.vertexShader = shader.vertexShader
          .replace("void main() {", `
            attribute float glowPart;
            attribute vec3 glowCol;
            varying vec3 vGlow;
            ${pulse}
            void main() {`)
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            {
              vec3 ip = vec3(0.0);
              #ifdef USE_INSTANCING
                ip = instanceMatrix[3].xyz;
              #endif
              float seed = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453);
              vGlow = nightHue(glowCol, seed) * glowPart * uGlow * nightPulse(ip, seed) * 1.4;
              // They grow up out of the ground as dusk falls, each in its
              // own time, and sink back at dawn: by day they stood about
              // as big grey pillars (2026-12-03).
              transformed *= smoothstep(0.03 + seed * 0.25, 0.3 + seed * 0.3, uGlow);
            }`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>
            varying vec3 vGlow;`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            totalEmissiveRadiance += vGlow;`);
      };
      material.customProgramCacheKey = () => "glow" + (key ? key.call(material) : "");
      return material;
    }

    // The ground: glowing moss and veins near the hall, and the lit shoreline.
    function glowGround(material) {
      material.onBeforeCompile = (shader) => {
        uni(shader);
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `#include <common>
            varying vec3 vWPos;`)
          .replace("#include <project_vertex>", `#include <project_vertex>
            vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>
            varying vec3 vWPos;
            ${PULSE}
            ${NOISE}`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            if (uGlow > 0.01) {
              vec2 p = vWPos.xz;
              float fromHall = length(p - ${HALL});
              // Grassy ground only (green over red), not rock or snow.
              float green = smoothstep(0.0, 0.06, vColor.g - vColor.r);
              float land = green * (1.0 - smoothstep(110.0, 200.0, fromHall)) * step(-60.0, vWPos.y);
              float patchy = smoothstep(0.64, 0.84, vn(p * 0.3) * 0.6 + vn(p * 1.9) * 0.4);
              float vein = 1.0 - smoothstep(0.0, 0.028, abs(vn(p * 0.55 + 7.0) - 0.5));
              float dYou = distance(p, uYou.xz);
              float near = 1.0 - smoothstep(2.0, 14.0, dYou);
              float rings = pow(0.5 + 0.5 * sin(dYou * 2.2 - uTime * 2.6), 6.0) * (1.0 - smoothstep(1.0, 11.0, dYou));
              float wave = exp(-pow((fromHall - mod(uTime * 9.0, 150.0)) / 7.0, 2.0));
              float breathe = 0.7 + 0.3 * sin(uTime * 0.4 + vn(p * 0.1) * 6.28);
              vec3 c1 = mix(vec3(0.1, 0.85, 1.0), vec3(0.55, 0.3, 1.0), vn(p * 0.05 + uTime * 0.01));
              float g = land * (patchy * (0.05 * breathe + near * 0.2 + wave * 0.25)
                              + vein * (0.04 * breathe + near * 0.5 + wave * 0.4)
                              + rings * (0.06 + patchy * 0.25));
              // The lake's edge: a lapping band of blue-green light.
              float lap = sin(uTime * 0.7 + vn(p * 0.04) * 9.0) * 0.35;
              float shore = exp(-pow((vWPos.y - (${TER.LAKE.toFixed(1)} + 0.55 + lap)) / 0.7, 2.0));
              shore *= 0.55 + 0.45 * vn(p * 0.08 + vec2(uTime * 0.05, 0.0));
              totalEmissiveRadiance += (c1 * g + vec3(0.15, 0.95, 0.85) * shore * 1.4) * uGlow;
            }`);
      };
      material.customProgramCacheKey = () => "glowGround";
      return material;
    }

    // Plankton drifting on the lake.
    function glowWater(material) {
      const before = material.onBeforeCompile;
      const key = material.customProgramCacheKey;
      material.onBeforeCompile = (shader, r) => {
        before?.call(material, shader, r);
        uni(shader);
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `#include <common>
            varying vec3 vWPos;`)
          .replace("#include <project_vertex>", `#include <project_vertex>
            vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>
            varying vec3 vWPos;
            ${PULSE}
            ${NOISE}`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            if (uGlow > 0.01) {
              vec2 q = vWPos.xz * 0.018 + vec2(uTime * 0.012, uTime * 0.007);
              float b = smoothstep(0.58, 0.86, vn(q) * 0.7 + vn(q * 3.3 + 4.0) * 0.3);
              float tw = 0.6 + 0.4 * sin(uTime * 0.6 + vn(q * 2.0) * 9.0);
              totalEmissiveRadiance += vec3(0.08, 0.55, 0.75) * b * tw * uGlow * 0.5;
            }`);
      };
      material.customProgramCacheKey = () => "glowWater" + (key ? key.call(material) : "");
      return material;
    }

    // Camera-facing soft dots, used for halos, fireflies and spores.
    function dots(count, attrs, vertex, fragmentAlpha) {
      const quad = new THREE.PlaneGeometry(1, 1);
      const g = new THREE.InstancedBufferGeometry();
      g.index = quad.index;
      g.setAttribute("position", quad.attributes.position);
      g.setAttribute("uv", quad.attributes.uv);
      for (const [name, arr, size] of attrs) g.setAttribute(name, new THREE.InstancedBufferAttribute(arr, size));
      g.instanceCount = count;
      const u = { uTime: U.time, uGlow: U.glow, uYou: U.you, uWet: U.wet, uWind: U.wind, uWindDir: U.windDir, amount: { value: 0 } };
      const m = new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        vertexShader: `
          uniform float uWet, uWind, amount;
          uniform vec2 uWindDir;
          varying vec3 vC;
          varying float vA;
          varying vec2 vUv;
          ${PULSE}
          ${attrs.map(([name, , size]) => `attribute ${size === 1 ? "float" : "vec" + size} ${name};`).join("\n")}
          void main() {
            vUv = uv;
            vec3 wp = vec3(0.0);
            float size = 1.0;
            vA = 0.0;
            vC = vec3(1.0);
            ${vertex}
            vec4 mv = viewMatrix * vec4(wp, 1.0);
            mv.xy += position.xy * size;
            gl_Position = vA > 0.002 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
          }`,
        fragmentShader: `
          varying vec3 vC;
          varying float vA;
          varying vec2 vUv;
          void main() {
            float r = length(vUv - 0.5) * 2.0;
            ${fragmentAlpha}
            gl_FragColor = vec4(vC, a * vA);
            #include <colorspace_fragment>
          }`,
      });
      m.userData.noClip = true;
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      return { mesh, u };
    }

    function build(R, { landMat, waterMat, roofs = "", avoid = () => false }) {
      glowGround(landMat);
      glowWater(waterMat);
      const rnd = rng(311);
      const tintGeo = (geo, hex, glow) => {
        const g = geo.index ? geo.toNonIndexed() : geo;
        const c = new THREE.Color(hex);
        const n = g.attributes.position.count;
        const col = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
        g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        g.setAttribute("glowPart", new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1));
        g.deleteAttribute("uv");
        return g;
      };
      // A ring of mushrooms, some tall, some squat.
      const mushroomGeo = (() => {
        const parts = [];
        const r = rng(5);
        for (let k = 0; k < 6; k++) {
          const a = r() * Math.PI * 2;
          const d = k ? 0.12 + r() * 0.3 : 0;
          const x = Math.cos(a) * d;
          const z = Math.sin(a) * d;
          const h = 0.08 + r() * (k ? 0.22 : 0.32);
          const cap = 0.05 + r() * 0.07 + (k ? 0 : 0.04);
          parts.push(tintGeo(new THREE.CylinderGeometry(0.014 + cap * 0.18, 0.02 + cap * 0.22, h, 5).translate(x, h / 2, z), 0xe6dccb, 0.06));
          const c = new THREE.SphereGeometry(cap, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2);
          c.scale(1, 0.55 + r() * 0.3, 1);
          parts.push(tintGeo(c.translate(x, h - 0.005, z), 0xd2cbe6, 1));
        }
        return mergeGeometries(parts);
      })();
      // Thin stalks with a glowing bulb on top, and a few leaves at the foot.
      const stalkGeo = (() => {
        const parts = [];
        const r = rng(9);
        for (let k = 0; k < 7; k++) {
          const a = r() * Math.PI * 2;
          const d = r() * 0.22;
          const h = 0.3 + r() * 0.6;
          const lean = (r() - 0.5) * 0.25;
          const x = Math.cos(a) * d;
          const z = Math.sin(a) * d;
          const s = new THREE.CylinderGeometry(0.006, 0.011, h, 3);
          s.translate(0, h / 2, 0).rotateZ(lean).translate(x, 0, z);
          parts.push(tintGeo(s, 0x7f8f6a, 0.04));
          const b = new THREE.IcosahedronGeometry(0.03 + r() * 0.03, 0);
          b.scale(1, 1.5, 1).translate(x - Math.sin(lean) * h, Math.cos(lean) * h, z);
          parts.push(tintGeo(b, 0xd9e4ff, 1));
        }
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          const leaf = new THREE.BufferGeometry();
          leaf.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0.03, 0, 0, -0.03, Math.cos(a) * 0.26, 0.12, Math.sin(a) * 0.26]), 3));
          leaf.computeVertexNormals();
          parts.push(tintGeo(leaf, 0x3f5a2c, 0.05));
        }
        return mergeGeometries(parts);
      })();
      const matMush = glowMaterial(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
      const matStalk = glowMaterial(WX.sway(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), { flutter: 0.03, stiff: 0.06 }));

      // Where they grow: gentle grassy ground round the hall, in patches.
      const lists = { mush: [], stalk: [] };
      const slopeAt = (x, z) => {
        const h = TER.height(x, z);
        return Math.hypot(TER.height(x + 1, z) - h, TER.height(x, z + 1) - h);
      };
      for (let i = 0; i < 26000 && lists.mush.length + lists.stalk.length < 4200 * Q.density; i++) {
        const a = rnd() * Math.PI * 2;
        const d = 6 + Math.sqrt(rnd()) * 95;
        const x = Math.cos(a) * d * 1.1;
        const z = 24 + Math.sin(a) * d;
        if (TER.padDist(x, z) < 1.4 || avoid(x, z)) continue;
        const patch = TER.fbm(x / 14 + 9, z / 14, 2);
        if (rnd() > (patch - 0.38) * 3) continue;
        if (slopeAt(x, z) > 0.75) continue;
        const h = TER.height(x, z);
        const hue = PALETTE[Math.floor(TER.fbm(x / 30, z / 30 + 5, 2) * 9) % PALETTE.length];
        const item = [x, h - 0.02, z, 0.8 + rnd() * 0.9, rnd() * 6.28, hue];
        (rnd() < 0.5 ? lists.mush : lists.stalk).push(item);
      }
      const halos = [];
      const place = (geo, mat, list, haloY, haloS) => {
        const mesh = new THREE.InstancedMesh(geo, mat, list.length);
        const m4 = new THREE.Matrix4();
        const q = new THREE.Quaternion();
        const up = new THREE.Vector3(0, 1, 0);
        const cols = new Float32Array(list.length * 3);
        list.forEach(([x, y, z, s, rot, hue], i) => {
          q.setFromAxisAngle(up, rot);
          m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s));
          mesh.setMatrixAt(i, m4);
          cols.set([hue.r, hue.g, hue.b], i * 3);
          halos.push([x, y + haloY * s, z, haloS * s, hue]);
        });
        geo.setAttribute("glowCol", new THREE.InstancedBufferAttribute(cols, 3));
        mesh.receiveShadow = true;
        mesh.computeBoundingSphere();
        R.add(mesh);
        return mesh;
      };
      place(mushroomGeo, matMush, lists.mush, 0.18, 1.3);
      place(stalkGeo, matStalk, lists.stalk, 0.55, 1.6);

      // Soft halos round each clump (the glow you'd see in mist).
      const hp = new Float32Array(halos.length * 3);
      const hc = new Float32Array(halos.length * 3);
      const hi = new Float32Array(halos.length * 2);
      halos.forEach(([x, y, z, s, c], i) => {
        hp.set([x, y, z], i * 3);
        hc.set([c.r, c.g, c.b], i * 3);
        hi.set([s, rnd()], i * 2);
      });
      const haloDots = dots(halos.length, [["hpos", hp, 3], ["hcol", hc, 3], ["hinfo", hi, 2]], `
        wp = hpos;
        vec3 ip = hpos;
        float seed = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453);
        float k = nightPulse(hpos, seed);
        float d = distance(cameraPosition, hpos);
        vA = uGlow * k * 0.22 * (1.0 - smoothstep(55.0, 100.0, d)) * smoothstep(0.6, 2.0, d);
        vC = nightHue(hcol, seed);
        size = hinfo.x * (0.75 + 0.2 * k);`, `
        float a = exp(-r * r * 5.0) * (1.0 - smoothstep(0.7, 1.0, r));`);
      R.add(haloDots.mesh);

      // Fireflies, low over the grass round the building.
      const FF = Math.round(1400 * Q.density);
      const fb = new Float32Array(FF * 3);
      const fs = new Float32Array(FF * 4);
      let nf = 0;
      for (let i = 0; i < FF * 8 && nf < FF; i++) {
        const x = -70 + rnd() * 160;
        const z = -60 + rnd() * 180;
        if (TER.padDist(x, z) < 2.5 || avoid(x, z)) continue;
        if (TER.fbm(x / 20 + 3, z / 20, 2) < 0.42) continue;
        fb.set([x, TER.height(x, z), z], nf * 3);
        fs.set([rnd(), rnd(), rnd(), rnd()], nf * 4);
        nf++;
      }
      const flies = dots(nf, [["fbase", fb.subarray(0, nf * 3), 3], ["fseed", fs.subarray(0, nf * 4), 4]], `
        vec4 s = fseed;
        wp = fbase + vec3(
          sin(uTime * (0.15 + s.x * 0.2) + s.y * 30.0) * 2.6 + sin(uTime * 0.7 + s.z * 20.0) * 0.5,
          0.35 + s.w * 2.2 + sin(uTime * (0.3 + s.y * 0.3) + s.x * 10.0) * 0.45,
          cos(uTime * (0.18 + s.z * 0.2) + s.w * 30.0) * 2.6 + cos(uTime * 0.9 + s.x * 20.0) * 0.5);
        float syncK = 1.0 - smoothstep(5.0, 14.0, distance(wp.xz, uYou.xz));
        float cyc = fract(uTime * mix(0.13 + s.y * 0.1, 0.32, syncK) + s.x * (1.0 - syncK * 0.92));
        float blink = smoothstep(0.0, 0.05, cyc) * (1.0 - smoothstep(0.06, 0.38, cyc));
        float d = distance(cameraPosition, wp);
        vA = uGlow * (1.0 - uWet * 0.9) * (0.06 + blink) * (1.0 - smoothstep(45.0, 80.0, d)) * smoothstep(0.3, 1.0, d);
        vC = mix(vec3(0.75, 1.0, 0.35), vec3(1.0, 0.85, 0.35), s.z);
        size = 0.32 + blink * 0.12;`, `
        float a = exp(-r * r * 9.0) + exp(-r * r * 90.0) * 1.6;
        a *= 1.0 - smoothstep(0.85, 1.0, r);`);
      R.add(flies.mesh);

      // Spores, drifting up on the wind in a box that travels with you.
      const SP = Math.round(3200 * Q.density);
      const ss = new Float32Array(SP * 4);
      for (let i = 0; i < ss.length; i++) ss[i] = rnd();
      const spores = dots(SP, [["sseed", ss, 4]], `
        vec4 s = sseed;
        vec3 box = vec3(44.0, 14.0, 44.0);
        vec3 vel = vec3(uWindDir.x * (0.3 + uWind * 3.0), 0.12 + s.w * 0.22, uWindDir.y * (0.3 + uWind * 3.0));
        vec3 p = s.xyz * box + vel * uTime;
        p.x += sin(uTime * 0.4 + s.y * 20.0) * 0.8;
        p.z += cos(uTime * 0.33 + s.x * 20.0) * 0.8;
        vec3 rel = mod(p - cameraPosition + box * 0.5, box) - box * 0.5;
        rel.y += 3.0;
        wp = cameraPosition + rel;
        bool dryHere = false;
        ${roofs ? `{ vec3 p = wp; ${roofs.replace(/return true;/g, "dryHere = true;")} }` : ""}
        float d = length(rel);
        float tw = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.5 + s.x * 3.0) + s.z * 40.0), 3.0);
        vA = dryHere ? 0.0 : uGlow * (1.0 - uWet * 0.7) * tw * 0.55 * (1.0 - smoothstep(10.0, 21.0, d)) * smoothstep(0.4, 1.5, d);
        vC = s.y < 0.4 ? vec3(0.35, 0.9, 1.0) : s.y < 0.75 ? vec3(0.75, 0.5, 1.0) : vec3(1.0, 0.55, 0.85);
        size = 0.05 + s.w * 0.06;`, `
        float a = exp(-r * r * 6.0) * (1.0 - smoothstep(0.8, 1.0, r));`);
      R.add(spores.mesh);

      const jellies = [];
      // Sky jellies: soft glowing bells drifting in the air over the valley
      // and round the hill after dark, pulsing as they swim, their long
      // threads trailing and swaying. The "trip" part of the night.
      const JELLY_PATH = `
        vec3 jellyAt(vec3 base, vec4 s, float t) {
          float sw = t * (0.55 + s.x * 0.35) + s.y * 40.0;
          return base + vec3(sin(t * 0.021 + s.z * 9.0) * 22.0, sin(t * 0.07 + s.w * 6.0) * 3.0 + max(0.0, sin(sw)) * 0.35 + t * 0.0, cos(t * 0.017 + s.x * 9.0) * 22.0);
        }`;
      const JN = Math.round(18 * Math.max(0.5, Q.density));
      const jBase = new Float32Array(JN * 3);
      const jSeed = new Float32Array(JN * 4);
      const jCol = new Float32Array(JN * 3);
      const jSpots = [];
      for (let i = 0; i < JN; i++) {
        // Most over the valley below the deck and lookout; a few on the hill.
        const valley = i % 4 !== 3;
        const x = valley ? -40 - rnd() * 150 : 25 + rnd() * 60;
        const z = valley ? -60 + rnd() * 180 : -30 + rnd() * 110;
        const ground = Math.max(TER.height(x, z), TER.LAKE);
        const y = valley ? Math.max(ground + 14, -45 + rnd() * 50) : ground + 9 + rnd() * 14;
        jBase.set([x, y, z], i * 3);
        jSeed.set([rnd(), rnd(), rnd(), rnd()], i * 4);
        const c = PALETTE[[0, 2, 3, 4, 0, 1][i % 6]];
        jCol.set([c.r, c.g, c.b], i * 3);
        jSpots.push(i);
      }
      const jellyMat = (vertex, fragment) => {
        const m = new THREE.ShaderMaterial({
          uniforms: { uTime: U.time, uGlow: U.glow, uYou: U.you },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          fog: false,
          vertexShader: `
            uniform float uTime, uGlow;
            attribute vec3 jBase;
            attribute vec4 jSeed;
            attribute vec3 jCol;
            varying vec3 vC;
            varying float vA;
            ${JELLY_PATH}
            void main() {
              float t = uTime;
              vec4 s = jSeed;
              float size = 1.6 + s.w * 2.6;
              float sw = t * (0.55 + s.x * 0.35) + s.y * 40.0;
              float squeeze = sin(sw);
              vec3 c = jellyAt(jBase, s, t);
              ${vertex}
              float d = distance(cameraPosition, wp);
              vA *= uGlow * (1.0 - smoothstep(220.0, 380.0, d)) * smoothstep(2.0, 8.0, d);
              vC = jCol;
              gl_Position = vA > 0.001 ? projectionMatrix * viewMatrix * vec4(wp, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
            }`,
          fragmentShader: `
            varying vec3 vC;
            varying float vA;
            varying vec2 vJ;
            void main() {
              ${fragment}
              #include <colorspace_fragment>
            }`,
        });
        m.userData.noClip = true;
        return m;
      };
      // The bells.
      {
        const bell = new THREE.SphereGeometry(1, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
        const g = new THREE.InstancedBufferGeometry().copy(bell);
        g.instanceCount = JN;
        g.setAttribute("jBase", new THREE.InstancedBufferAttribute(jBase, 3));
        g.setAttribute("jSeed", new THREE.InstancedBufferAttribute(jSeed, 4));
        g.setAttribute("jCol", new THREE.InstancedBufferAttribute(jCol, 3));
        const m = jellyMat(`
              // contract and relax: the rim pulls in as the bell lengthens
              float rim = 1.0 - clamp(position.y, 0.0, 1.0);
              vec3 lp = position;
              lp.xz *= 1.0 - (0.1 + rim * 0.14) * squeeze;
              lp.y *= 0.8 + 0.18 * squeeze;
              vec3 wp = c + lp * size;
              vec3 nrm = normalize(position);
              vec3 toEye = normalize(cameraPosition - wp);
              float fres = 1.0 - abs(dot(nrm, toEye));
              vJ = vec2(fres, rim);
              // (2026-12-03, Steven: "way fainter, thin spindly lines if
              // anything".) Now ghosts: almost no fill, just hairline ribs
              // (eight canals, like a moon jelly's) and a hairline rim,
              // drawn a pixel or so wide at any distance.
              vLP = vec4(position, s.y * 3.0);
              vA = 0.4;`, `
              float fres = vJ.x;
              float ang = atan(vLP.z, vLP.x) * 4.0 + vLP.w;
              float rl = abs(sin(ang));
              float rib = 1.0 - smoothstep(0.0, fwidth(rl) * 1.4, rl);
              rib *= smoothstep(-0.19, 0.1, vLP.y) * (1.0 - smoothstep(0.85, 1.0, vLP.y));
              float dr = vLP.y + 0.1874;
              float rimL = 1.0 - smoothstep(0.0, fwidth(dr) * 1.6, dr);
              float a = (pow(fres, 6.0) * 0.1 + 0.012 + rib * 0.35 + rimL * 0.6) * vA;
              gl_FragColor = vec4(vC * a, 1.0);`);
        m.vertexShader = m.vertexShader.replace("varying float vA;", "varying float vA;\n            varying vec2 vJ;\n            varying vec4 vLP;");
        m.fragmentShader = m.fragmentShader.replace("varying float vA;", "varying float vA;\n            varying vec4 vLP;");
        const mesh = new THREE.Mesh(g, m);
        mesh.frustumCulled = false;
        mesh.renderOrder = 7;
        R.add(mesh);
        jellies.push(mesh);
      }
      // Their threads: thin strips hanging from the rim, swaying.
      {
        const TH = 7;
        const strip = new THREE.PlaneGeometry(0.06, 1, 1, 14);
        strip.translate(0, -0.5, 0); // hangs from y = 0 to -1
        const g = new THREE.InstancedBufferGeometry().copy(strip);
        g.instanceCount = JN * TH;
        const rep = (src, n) => {
          const out = new Float32Array(JN * TH * n);
          for (let i = 0; i < JN; i++) for (let k = 0; k < TH; k++) out.set(src.subarray(i * n, i * n + n), (i * TH + k) * n);
          return out;
        };
        g.setAttribute("jBase", new THREE.InstancedBufferAttribute(rep(jBase, 3), 3));
        g.setAttribute("jSeed", new THREE.InstancedBufferAttribute(rep(jSeed, 4), 4));
        g.setAttribute("jCol", new THREE.InstancedBufferAttribute(rep(jCol, 3), 3));
        const which = new Float32Array(JN * TH);
        for (let i = 0; i < JN * TH; i++) which[i] = (i % TH) / TH;
        g.setAttribute("jWhich", new THREE.InstancedBufferAttribute(which, 1));
        const m = jellyMat(`
              float v = -position.y; // 0 at the bell, 1 at the tip
              float ang = jWhich * 6.2832 + s.z * 3.0;
              float len = size * (3.2 + fract(jWhich * 7.3 + s.x) * 3.5);
              vec3 root = c + vec3(cos(ang), 0.0, sin(ang)) * size * (0.55 - 0.1 * squeeze) + vec3(0.0, size * 0.05, 0.0);
              float ph = t * 1.3 + jWhich * 9.0 + s.y * 20.0;
              vec3 sway = vec3(sin(ph + v * 4.5), 0.0, cos(ph * 0.85 + v * 3.8)) * v * v * size * 0.45
                + vec3(cos(v * 14.0 + ph * 2.0), 0.0, sin(v * 14.0 + ph * 2.0)) * v * size * 0.05;
              vec3 wp = root + vec3(0.0, -v * len, 0.0) + sway;
              // face the strip toward the eye
              vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), normalize(cameraPosition - wp)));
              wp += side * position.x * (1.0 - v * 0.6) * size * 0.22;
              vJ = vec2(v, ph);
              vA = 0.32;`, `
              // Faint hairs, with now and then a bead of light running
              // down each one.
              float bead = smoothstep(0.92, 1.0, sin(vJ.x * 9.0 - vJ.y * 1.6));
              float a = (1.0 - vJ.x) * (0.35 + bead * 1.4) * vA;
              gl_FragColor = vec4(vC * a, 1.0);`);
        m.vertexShader = m.vertexShader
          .replace("varying float vA;", "varying float vA;\n            varying vec2 vJ;\n            attribute float jWhich;");
        const mesh = new THREE.Mesh(g, m);
        mesh.frustumCulled = false;
        mesh.renderOrder = 7;
        R.add(mesh);
        jellies.push(mesh);
      }

      return {
        update(away) {
          // (away: you're up in the sky city, where the spores and
          // fireflies that follow you about don't belong)
          const on = U.glow.value > 0.01 && !away;
          for (const j of jellies) j.visible = on;
          haloDots.mesh.visible = on;
          flies.mesh.visible = on && U.wet.value < 0.95;
          spores.mesh.visible = on;
        },
      };
    }

    return { build };
  })();
