  // ---------- Outside ----------
  // Through the main doors at the end of the hall (Steven, 2026-11-30): open
  // country in the late afternoon. A wide two-lane road sweeps away from the
  // building through rolling hills, with mountains standing round the
  // horizon, and a race truck parked on the forecourt to drive down it
  // (76-truck.js). All of it is worked out from noise as you go, in 64 m squares
  // a few hundred metres round you, with a coarse sheet of the same land out
  // to the horizon, so the road never ends. Behind you the gallery is a long
  // dark block with one door and your name over it.
  //
  // Room coordinates: the doorway is at the origin, the building is behind
  // it (z < 0) and the road heads off along +z.

  const OUT = (() => {
    // Smooth value noise from a hash: no tables, same answer every visit.
    const hash = (x, z) => {
      let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    function noise(x, z) {
      const xi = Math.floor(x);
      const zi = Math.floor(z);
      const xf = x - xi;
      const zf = z - zi;
      const u = xf * xf * (3 - 2 * xf);
      const v = zf * zf * (3 - 2 * zf);
      const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
      return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
    }
    function fbm(x, z, oct) {
      let s = 0, amp = 0.5, f = 1, n = 0;
      for (let i = 0; i < oct; i++) {
        s += amp * noise(x * f + i * 17.3, z * f - i * 9.1);
        n += amp;
        amp *= 0.5;
        f *= 2.03;
      }
      return s / n; // -1..1
    }
    // Ridges for the mountains: sharp crests, broad valleys.
    function ridged(x, z, oct) {
      let s = 0, amp = 0.5, f = 1, n = 0;
      for (let i = 0; i < oct; i++) {
        const r = 1 - Math.abs(noise(x * f - i * 5.7, z * f + i * 3.3));
        s += amp * r * r;
        n += amp;
        amp *= 0.5;
        f *= 2.1;
      }
      return s / n; // 0..1
    }

    // The road (made wider and laid out for driving fast, Steven,
    // 2026-11-30): straight out of the door across the forecourt, then
    // sweeping left and right and gently up and down for ever.
    //
    // It's laid out by its heading: h(z) is the angle it makes with straight
    // ahead (+z), a slow swing with a quicker one on top. How sharp a bend is
    // (its curvature, 1 / radius) is how fast that heading turns, so keeping
    // the swings long keeps every bend open. Checked over 60 km: the
    // tightest are about 400 m in radius (one at 290 m by the door, where
    // you're still getting going). At the truck's 160 km/h that's a pull
    // sideways of at most v²/r = 44.4² / 400 = 4.9 m/s², well inside the 7.5
    // its tyres hold (76-truck.js), so every bend can be taken flat out with
    // the wheel about two thirds over. The bends are banked, up to 5%.
    // The road's sideways position x(z) is the heading added up a metre at a
    // time, kept in a table that grows as you go.
    const SWING = [[0.48, 450, 0.2], [0.26, 180, 1.1]]; // [radians, metres, phase]
    const H0 = 40;
    const H1 = 260; // the swings fade in over these metres from the door
    function heading(z) {
      if (z <= H0) return 0;
      let s = 0;
      for (const [a, l, p] of SWING) s += a * Math.sin(z / l + p);
      return smooth(z, H0, H1) * s;
    }
    // Signed curvature: positive bends toward +x.
    function kappa(z) {
      if (z <= H0) return 0;
      let s = 0;
      let ds = 0;
      for (const [a, l, p] of SWING) { s += a * Math.sin(z / l + p); ds += (a / l) * Math.cos(z / l + p); }
      const t = Math.min(1, (z - H0) / (H1 - H0));
      const k = smooth(z, H0, H1) * ds + (t < 1 ? (6 * t * (1 - t)) / (H1 - H0) : 0) * s;
      return k * Math.cos(heading(z));
    }
    let TX = new Float64Array(8192); // x at z = 0, 1, 2 ... metres
    let TS = new Float64Array(8192); // distance along the road to there
    let filled = 1;
    function grow(n) {
      if (n < filled) return;
      if (n + 2 > TX.length) {
        let size = TX.length;
        while (size < n + 2) size *= 2;
        const a = new Float64Array(size); a.set(TX); TX = a;
        const b = new Float64Array(size); b.set(TS); TS = b;
      }
      for (let i = filled; i <= n; i++) {
        const h = heading(i - 0.5);
        TX[i] = TX[i - 1] + Math.tan(h);
        TS[i] = TS[i - 1] + 1 / Math.cos(h);
      }
      filled = n + 1;
    }
    const table = (T, z) => {
      const i = Math.floor(z);
      grow(i + 1);
      const arr = T === 0 ? TX : TS;
      return arr[i] + (arr[i + 1] - arr[i]) * (z - i);
    };
    const roadX = (z) => (z <= 0 ? 0 : table(0, z));
    const roadS = (z) => (z <= 0 ? z : table(1, z)); // distance along it, for the paint
    const roadY = (z) => smooth(z, 25, 400) * (10 + 13 * Math.sin(z / 330 + 2.1) + 4 * Math.sin(z / 125 + 0.3));
    const LANE = 3.6; // the edge lines, out from the centre
    const ROAD = 5.5; // half the paved width (two lanes and a hard shoulder each side)
    const SHOULDER = 7.2; // half the width including the gravel
    const START = 15; // where the road leaves the forecourt
    // Banking: the inside of a bend lower, up to 5%, full by 420 m radius.
    const bank = (z) => 0.05 * clamp(kappa(z) * 420, -1, 1);
    // How far (x, z) is from the road's centre line, square across it
    // (positive on the +x side).
    const across = (x, z) => (x - roadX(z)) * Math.cos(heading(z));
    // Guardrails on the outside of the bends tighter than 900 m.
    const RAIL = SHOULDER - 0.25;
    const rail = (z, side) => z > START + 30 && side * kappa(z) < -1 / 900;

    // The ground's height anywhere: the road's level along it (tilted where
    // it's banked), hills rising away from it on both sides, mountains far
    // off, and level ground round the building.
    function height(x, z) {
      const ry = roadY(z);
      const o = across(x, z);
      const d = Math.abs(o);
      const away = smooth(d, SHOULDER + 1, 80);
      const hills = 4 + 24 * (fbm(x / 150, z / 150, 4) * 0.5 + 0.5) + 5 * fbm(x / 38 + 7, z / 38 - 3, 3);
      const m = ridged(x / 900 + 3.7, z / 900 - 5.1, 5);
      let y = ry - bank(z) * clamp(o, -SHOULDER - 2, SHOULDER + 2) + away * (hills + d * 0.03) + 700 * m * m * smooth(d, 110, 520);
      const bx = Math.max(Math.abs(x) - 44, 0);
      const bz = Math.max(-72 - z, z - 16, 0);
      return y * smooth(Math.hypot(bx, bz), 4, 45);
    }

    // The land's colour: dry golden grass and green, rock on the steep
    // faces, snow on the high tops.
    const C = {
      grassA: new THREE.Color(0x76854a), grassB: new THREE.Color(0xa99b5a), dark: new THREE.Color(0x4f5e35),
      rock: new THREE.Color(0x77716a), snow: new THREE.Color(0xf1f2f4), court: new THREE.Color(0x8a877f),
    };
    const tmp = new THREE.Color();
    function colourAt(x, y, z, slope, out) {
      const k = fbm(x / 70 - 11, z / 70 + 4, 3) * 0.5 + 0.5;
      out.copy(C.grassA).lerp(C.grassB, smooth(k, 0.3, 0.8));
      out.lerp(C.dark, smooth(fbm(x / 23, z / 23, 2), 0.2, 0.7) * 0.35);
      const up = y - roadY(z);
      out.lerp(C.rock, smooth(slope, 0.55, 1.1) * 0.9 + smooth(up, 120, 260) * 0.5);
      if (up > 250) out.lerp(C.snow, smooth(up, 250, 330) * (1 - smooth(slope, 0.9, 1.6)));
      return out;
    }

    return { noise, fbm, hash, roadX, roadY, roadS, heading, kappa, bank, across, rail, height, colourAt, LANE, ROAD, SHOULDER, RAIL, START, tmp };
  })();

  ROOMS.outside = {
    name: "Outside",
    short: "Outside",
    tagline: "A road through the hills",
    hint: "A race truck waits on the forecourt",
    color: 0xdfe9f2,
    leak: 0xdfe9f2,
    leakStyle: "sun",
    frame: 0x111111,
    fogColor: 0xcfc3ad,
    loudness: 0.8,
    ground: "grass",
    entrance: { x: 0, z: 0, nx: 0, nz: -1 },
    spawn: { x: 0, z: 4, yaw: Math.PI, pitch: 0.02 },
    spots: { road: { name: "Down the road", x: OUT.roadX(420), z: 420, yaw: Math.PI, pitch: 0.02 } },
    build(R) {
      const { roadX, roadY, roadS, heading, bank, across, rail, height, colourAt, LANE, ROAD, SHOULDER, RAIL, START } = OUT;
      const CH = 64; // a square of land, metres
      const fine = R.Q.density >= 1;
      const RAD = fine ? 4 : R.Q.density >= 0.6 ? 3 : 2; // squares out from yours
      const SEG = fine ? 32 : R.Q.density >= 0.6 ? 24 : 16;
      const SUN = new THREE.Vector3(-0.5, 0.3, 0.81).normalize();

      R.scene.fog = new THREE.Fog(0xcfc3ad, 260, 3700);
      R.add(new THREE.HemisphereLight(0xb8cde6, 0x5d5a3c, 0.95));
      const sun = new THREE.DirectionalLight(0xffd6a6, 2.4);
      R.shadows(sun, 42, 300);
      R.add(sun, sun.target);

      // Late-afternoon sky: the sun low ahead and to the left of the road.
      const sky = new THREE.Group();
      sky.add(skyDome({ top: 0x3f6aa3, mid: 0x9fb9d3, low: 0xf1d6ae, sunDir: SUN, glow: [1.0, 0.78, 0.5], tight: 260, spread: 6, glowAmt: [1.3, 0.35] }));
      for (const [scale, color, dist] of [[650, 0xffc27a, 1300], [110, 0xfff3dc, 1290]]) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
        s.position.copy(SUN).multiplyScalar(dist);
        s.scale.setScalar(scale);
        s.renderOrder = -1;
        sky.add(s);
      }
      R.add(sky);

      // ---- The building you've just come out of ----
      const concrete = new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: 0.95 });
      const front = wallFaces(88, 16, concrete, { x: 0, half: MAIN_DOOR.half, h: MAIN_DOOR.h }, null);
      R.add(front);
      const slab = (w, h, x, y, z, ry = 0) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), concrete);
        m.position.set(x, y, z);
        m.rotation.y = ry;
        m.receiveShadow = true;
        R.add(m);
      };
      slab(72, 16, -44, 8, -36, -Math.PI / 2);
      slab(72, 16, 44, 8, -36, Math.PI / 2);
      slab(88, 16, 0, 8, -72, Math.PI);
      {
        const roof = new THREE.Mesh(new THREE.PlaneGeometry(88, 72), concrete);
        roof.rotation.x = -Math.PI / 2;
        roof.position.set(0, 16, -36);
        R.add(roof);
      }
      const frame = doorFrame(0x141414, MAIN_DOOR.half, MAIN_DOOR.h, 0.4, 0.16);
      frame.position.set(0, 0, 0.2);
      R.add(frame);
      const name = labelMesh(["Steven Guarino"], "minimal", 4.4);
      name.position.set(0, 5.7, 0.03);
      R.add(name);
      for (const s of [-1, 1]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }));
        lamp.position.set(s * 2.7, 3.1, 0.12);
        R.add(lamp);
      }
      const porch = new THREE.PointLight(0xffc98a, 6, 14, 1.6);
      porch.position.set(0, 3.4, 1.2);
      R.add(porch);
      // The forecourt: big pale paving slabs out to where the road starts.
      {
        const tex = canvasTex(256, 256, (g) => {
          const r = rng(91);
          g.fillStyle = "#86837b";
          g.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
            const v = r() * 14 - 7;
            g.fillStyle = `rgb(${136 + v}, ${132 + v}, ${124 + v})`;
            g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62);
          }
        });
        tex.repeat.set(30 / 4, 18 / 4);
        const court = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        court.rotation.x = -Math.PI / 2;
        court.position.set(0, 0.01, 9);
        court.receiveShadow = true;
        R.add(court);
      }

      // ---- Land, near and far ----
      const landMat = new THREE.MeshLambertMaterial({ vertexColors: true });
      const H = (x, z) => height(x, z);

      // One square of land, with a ring of extra heights round it so its
      // normals match its neighbours' at the seams.
      function landSquare(cx, cz) {
        const n = SEG + 1;
        const step = CH / SEG;
        const w = n + 2;
        const hs = new Float32Array(w * w);
        const x0 = cx * CH;
        const z0 = cz * CH;
        for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) hs[(j + 1) * w + i + 1] = H(x0 + i * step, z0 + j * step);
        const pos = new Float32Array(n * n * 3);
        const nor = new Float32Array(n * n * 3);
        const col = new Float32Array(n * n * 3);
        const c = new THREE.Color();
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const k = j * n + i;
          const at = (a, b) => hs[(b + 1) * w + a + 1];
          const x = x0 + i * step;
          const z = z0 + j * step;
          const y = at(i, j);
          const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * step);
          const dz = (at(i, j + 1) - at(i, j - 1)) / (2 * step);
          const l = Math.hypot(dx, 1, dz);
          pos.set([x, y, z], k * 3);
          nor.set([-dx / l, 1 / l, -dz / l], k * 3);
          colourAt(x, y, z, Math.hypot(dx, dz), c);
          col.set([c.r, c.g, c.b], k * 3);
        }
        const idx = [];
        for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) {
          const a = j * n + i;
          idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
        geo.setIndex(idx);
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, landMat);
        mesh.receiveShadow = true;
        return mesh;
      }

      // The far sheet: the same land, coarse, out to the horizon. Where the
      // near squares cover it, it's sunk out of the way underneath them.
      // Worked out a few rows a frame (at truck speed you cross a square every
      // second and a half; all at once it would stutter), then swapped in.
      // Its points sit on one fixed grid over the whole world, so when it's
      // rebuilt round a new square every peak is drawn through the same
      // points as before and stays exactly where it was. (Centred on each
      // square instead, the grid slid a little every time and the mountains
      // visibly reshaped as you drove, Steven 2026-11-30.) 7.6 km across, so
      // its edge is deep in the haze.
      const FAR = { size: 7600, seg: fine ? 152 : 104 };
      let farMesh = null;
      let farJob = null;
      function farStart(cx, cz) {
        const n = FAR.seg + 1;
        const step = FAR.size / FAR.seg;
        const snap = (v) => Math.floor(v / step) * step;
        farJob = {
          cx, cz, n, step, j: 0,
          ox: snap((cx + 0.5) * CH - FAR.size / 2),
          oz: snap((cz + 0.5) * CH - FAR.size / 2),
          inner: (RAD + 0.5) * CH - step - 4,
          pos: new Float32Array(n * n * 3),
          col: new Float32Array(n * n * 3),
        };
      }
      const farC = new THREE.Color();
      function farRows(rows) {
        const J = farJob;
        const { n, step, ox, oz, inner, cx, cz, pos, col } = J;
        for (let r = 0; r < rows && J.j < n; r++, J.j++) {
          const j = J.j;
          for (let i = 0; i < n; i++) {
            const x = ox + i * step;
            const z = oz + j * step;
            let y = H(x, z);
            const k = (j * n + i) * 3;
            const dx = (H(x + step, z) - y) / step;
            colourAt(x, y, z, Math.abs(dx) * 1.2, farC);
            // A little under the real ground everywhere, so near land that
            // overlaps it always wins; well under where the near land is.
            y -= Math.max(Math.abs(x - (cx + 0.5) * CH), Math.abs(z - (cz + 0.5) * CH)) < inner ? 40 : 6;
            pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
            col[k] = farC.r; col[k + 1] = farC.g; col[k + 2] = farC.b;
          }
        }
        if (J.j < n) return false;
        farJob = null;
        farSheet(J);
        return true;
      }
      function farSheet({ n, pos, col }) {
        const idx = [];
        for (let j = 0; j < FAR.seg; j++) for (let i = 0; i < FAR.seg; i++) {
          const a = j * n + i;
          idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
        if (farMesh) { farMesh.geometry.dispose(); farMesh.geometry = geo; }
        else { farMesh = new THREE.Mesh(geo, landMat); R.add(farMesh); }
      }

      // ---- The road ----
      // Paint across its width, 14.4 m: gravel, a hard shoulder with a
      // rumble strip, a solid white edge line, two lanes of asphalt worn
      // darker where the wheels run, a dashed white centre line (4.5 m on,
      // 7.5 m off), the odd repair patch and crack. One repeat is 24 m along.
      const PAINT = 24;
      const roadTex = canvasTex(512, 1024, (g, w, h) => {
        const r = rng(57);
        const u = (m) => ((m + SHOULDER) / (SHOULDER * 2)) * w; // metres from the centre -> pixels
        const pv = h / PAINT; // pixels a metre along
        // Gravel.
        g.fillStyle = "#857c6c";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 5000; i++) {
          const v = 70 + r() * 90;
          g.fillStyle = `rgba(${v + 10}, ${v}, ${v - 12}, 0.55)`;
          g.fillRect(r() * w, r() * h, 1.6, 1.6);
        }
        // Asphalt, the hard shoulders a touch paler and older.
        g.fillStyle = "#3a3a3b";
        g.fillRect(u(-ROAD), 0, u(ROAD) - u(-ROAD), h);
        g.fillStyle = "#444240";
        g.fillRect(u(-ROAD), 0, u(-LANE) - u(-ROAD), h);
        g.fillRect(u(LANE), 0, u(ROAD) - u(LANE), h);
        // Aggregate: the stones in it, light and dark.
        for (let i = 0; i < 26000; i++) {
          const light = r() < 0.45;
          g.fillStyle = light ? `rgba(150, 146, 138, ${0.12 + r() * 0.22})` : `rgba(18, 18, 20, ${0.15 + r() * 0.25})`;
          g.fillRect(u(-ROAD) + r() * (u(ROAD) - u(-ROAD)), r() * h, 1 + r() * 1.4, 1 + r() * 1.4);
        }
        // Where the wheels run, darker and smoother.
        for (const lane of [-1.8, 1.8]) {
          for (const off of [-0.95, 0.95]) {
            const x = u(lane + off);
            const grad = g.createLinearGradient(x - 14, 0, x + 14, 0);
            grad.addColorStop(0, "rgba(20, 20, 22, 0)");
            grad.addColorStop(0.5, "rgba(20, 20, 22, 0.22)");
            grad.addColorStop(1, "rgba(20, 20, 22, 0)");
            g.fillStyle = grad;
            g.fillRect(x - 14, 0, 28, h);
          }
        }
        // Repair patches and cracks, kept off the repeat's top and bottom.
        for (const [x0, w0, y0, h0] of [[-3.3, 2.4, 3, 2.2], [0.6, 2.7, 14.5, 3.1], [-1.6, 1.4, 19.5, 1.2]]) {
          g.fillStyle = "rgba(24, 24, 26, 0.55)";
          g.fillRect(u(x0), y0 * pv, u(x0 + w0) - u(x0), h0 * pv);
          g.strokeStyle = "rgba(12, 12, 12, 0.6)";
          g.lineWidth = 1.5;
          g.strokeRect(u(x0), y0 * pv, u(x0 + w0) - u(x0), h0 * pv);
        }
        g.strokeStyle = "rgba(14, 14, 15, 0.7)";
        for (let i = 0; i < 9; i++) {
          let x = u(-ROAD) + r() * (u(ROAD) - u(-ROAD));
          let y = (2 + r() * 18) * pv;
          g.lineWidth = 0.8 + r();
          g.beginPath();
          g.moveTo(x, y);
          for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 18; y += r() * 14; g.lineTo(x, y); }
          g.stroke();
        }
        // Rumble strips: grooves milled into the hard shoulder.
        g.fillStyle = "rgba(16, 16, 17, 0.55)";
        for (let y = 0; y < h; y += 0.3 * pv) {
          g.fillRect(u(-LANE - 0.65), y, u(-LANE - 0.25) - u(-LANE - 0.65), 0.12 * pv);
          g.fillRect(u(LANE + 0.25), y, u(LANE + 0.65) - u(LANE + 0.25), 0.12 * pv);
        }
        // The lines: a bit worn, so the asphalt shows through here and there.
        const line = (x0, y0, len) => {
          g.fillStyle = "#e8e6de";
          g.fillRect(u(x0 - 0.075), y0 * pv, u(x0 + 0.075) - u(x0 - 0.075), len * pv);
          g.fillStyle = "rgba(60, 60, 60, 0.35)";
          for (let i = 0; i < len * 40; i++) g.fillRect(u(x0 - 0.075) + r() * (u(0.15) - u(0)), (y0 + r() * len) * pv, 1.2, 1.2);
        };
        line(-LANE, 0, PAINT);
        line(LANE, 0, PAINT);
        line(0, 1, 4.5);
        line(0, 13, 4.5);
      }, { repeat: true });
      roadTex.wrapS = THREE.ClampToEdgeWrapping;
      roadTex.anisotropy = Math.min(16, MAX_ANISO);
      const roadMat = new THREE.MeshLambertMaterial({ map: roadTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const postGeo = new THREE.BoxGeometry(0.1, 1.0, 0.1).translate(0, 0.5, 0);
      const postMat = new THREE.MeshLambertMaterial({ color: 0xe8e6e0 });
      const reflGeo = new THREE.BoxGeometry(0.11, 0.14, 0.03).translate(0, 0.86, 0);
      const reflMat = new THREE.MeshBasicMaterial({ color: 0xffa640, toneMapped: false });
      // Guardrails: a galvanised W-beam on posts every 4 m.
      const railTex = canvasTex(64, 64, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        for (const [k, c] of [[0, "#7d8286"], [0.18, "#c9ccce"], [0.32, "#8e9296"], [0.5, "#5e6366"], [0.68, "#8e9296"], [0.82, "#c9ccce"], [1, "#7d8286"]]) grad.addColorStop(k, c);
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
      });
      const railMat = new THREE.MeshStandardMaterial({ map: railTex, roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide });
      const railPostGeo = new THREE.BoxGeometry(0.15, 0.85, 0.12).translate(0, 0.42, 0);
      const railPostMat = new THREE.MeshLambertMaterial({ color: 0x6a6e72 });
      // A point on the road surface, `o` metres across from the centre.
      const onRoad = (z, o, lift) => {
        const h = heading(z);
        return [roadX(z) + Math.cos(h) * o, roadY(z) - bank(z) * o + lift, z - Math.sin(h) * o];
      };
      function roadPiece(sz) {
        const z0 = Math.max(sz * CH, START);
        const z1 = (sz + 1) * CH;
        if (z1 <= z0) return null;
        const g = new THREE.Group();
        const steps = Math.ceil((z1 - z0) / 2);
        const pos = [];
        const uv = [];
        const idx = [];
        const zs = [];
        for (let k = 0; k <= steps; k++) {
          const z = z0 + ((z1 - z0) * k) / steps;
          zs.push(z);
          const v = roadS(z) / PAINT; // follows the road's length, so the paint joins up
          pos.push(...onRoad(z, -SHOULDER, 0.05), ...onRoad(z, SHOULDER, 0.05));
          uv.push(0, v, 1, v);
          if (k) {
            const a = (k - 1) * 2;
            idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        const strip = new THREE.Mesh(geo, roadMat);
        strip.receiveShadow = true;
        g.add(strip);
        // Guardrails, as ribbons along each run of rail on either side.
        const rp = [];
        const ruv = [];
        const ri = [];
        const railPosts = [];
        for (const side of [-1, 1]) {
          let run = -1;
          zs.forEach((z, k) => {
            if (!rail(z, side)) { run = -1; return; }
            const a = onRoad(z, side * RAIL, 0.5);
            const b = onRoad(z, side * RAIL, 0.84);
            const n = rp.length / 3;
            rp.push(...a, ...b);
            const v = roadS(z) / 4;
            ruv.push(v, 0, v, 1);
            if (run >= 0) ri.push(run, n, run + 1, run + 1, n, n + 1);
            run = n;
            if (k % 2 === 0) railPosts.push([...onRoad(z, side * (RAIL + 0.1), 0), heading(z)]);
          });
        }
        if (ri.length) {
          const rg = new THREE.BufferGeometry();
          rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3));
          rg.setAttribute("uv", new THREE.Float32BufferAttribute(ruv, 2));
          rg.setIndex(ri);
          rg.computeVertexNormals();
          const beam = new THREE.Mesh(rg, railMat);
          beam.castShadow = true;
          g.add(beam);
        }
        if (railPosts.length) {
          const posts = new THREE.InstancedMesh(railPostGeo, railPostMat, railPosts.length);
          const m = new THREE.Matrix4();
          railPosts.forEach(([x, y, z, h], i) => posts.setMatrixAt(i, m.makeRotationY(h).setPosition(x, y, z)));
          g.add(posts);
        }
        // White marker posts every 40 m where there's no rail, amber
        // reflectors.
        const spots = [];
        for (let z = Math.ceil(z0 / 40) * 40; z < z1; z += 40) {
          for (const side of [-1, 1]) if (!rail(z, side)) spots.push([...onRoad(z, side * (SHOULDER + 0.4), 0), heading(z)]);
        }
        if (spots.length) {
          const posts = new THREE.InstancedMesh(postGeo, postMat, spots.length);
          const refl = new THREE.InstancedMesh(reflGeo, reflMat, spots.length);
          const m = new THREE.Matrix4();
          spots.forEach(([x, y, z, h], i) => {
            m.makeRotationY(h).setPosition(x, y, z);
            posts.setMatrixAt(i, m);
            refl.setMatrixAt(i, m);
          });
          posts.castShadow = true;
          g.add(posts, refl);
        }
        return g;
      }

      // ---- Trees ----
      // Pines mostly, some round broadleaves, kept back from the road and
      // off the steepest ground and the high tops.
      const pineGeo = new THREE.ConeGeometry(1.6, 6.5, 7).translate(0, 5.2, 0);
      const broadGeo = new THREE.IcosahedronGeometry(2.4, 0).scale(1, 0.85, 1).translate(0, 4.4, 0);
      const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 2.4, 6).translate(0, 1.2, 0);
      const crownMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x4a3a2c });
      const pineCol = [0x2f4a2c, 0x35512e, 0x2b4430].map((c) => new THREE.Color(c));
      const broadCol = [0x5e6e34, 0x6f7a3a, 0x7d7a3e].map((c) => new THREE.Color(c));
      function treesFor(cx, cz) {
        const r = rng((cx * 73856093) ^ (cz * 19349663));
        const tries = R.density(46);
        const pines = [];
        const broads = [];
        const block = [];
        for (let i = 0; i < tries; i++) {
          const x = cx * CH + r() * CH;
          const z = cz * CH + r() * CH;
          if (Math.abs(across(x, z)) < SHOULDER + 7) continue;
          if (Math.abs(x) < 50 && z > -80 && z < 22) continue; // the building and its forecourt
          const y = height(x, z);
          const up = y - roadY(z);
          if (up > 190) continue;
          const s = Math.hypot(height(x + 2, z) - y, height(x, z + 2) - y) / 2;
          if (s > 0.75) continue;
          // Thicker in the hollows, thin on the open slopes.
          if (OUT.fbm(x / 90 + 2, z / 90, 2) < -0.15 && r() < 0.7) continue;
          const sc = 0.7 + r() * 0.7;
          (r() < 0.75 ? pines : broads).push([x, y - 0.1, z, sc, r() * 6.3, r()]);
          block.push({ x, z, r: 0.3 * sc });
        }
        const g = new THREE.Group();
        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion();
        const v = new THREE.Vector3();
        const all = pines.concat(broads);
        if (all.length) {
          const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, all.length);
          all.forEach(([x, y, z, sc, a], i) => trunks.setMatrixAt(i, m.compose(v.set(x, y, z), q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, a), new THREE.Vector3(sc, sc, sc))));
          trunks.castShadow = true;
          g.add(trunks);
        }
        for (const [list, geo, cols] of [[pines, pineGeo, pineCol], [broads, broadGeo, broadCol]]) {
          if (!list.length) continue;
          const crowns = new THREE.InstancedMesh(geo, crownMat, list.length);
          list.forEach(([x, y, z, sc, a, t], i) => {
            crowns.setMatrixAt(i, m.compose(v.set(x, y, z), q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, a), new THREE.Vector3(sc, sc * (0.9 + t * 0.3), sc)));
            crowns.setColorAt(i, cols[Math.floor(t * cols.length) % cols.length]);
          });
          crowns.castShadow = true;
          crowns.receiveShadow = true;
          g.add(crowns);
        }
        return { group: g, block };
      }

      // ---- Keeping the land built round you ----
      const squares = new Map(); // "cx,cz" -> { group, block }
      const roads = new Map(); // sz -> group
      let centre = null;
      let queue = [];
      let farFor = null;
      const keyOf = (i, j) => `${i},${j}`;
      function addSquare(i, j) {
        const g = new THREE.Group();
        g.add(landSquare(i, j));
        const t = treesFor(i, j);
        g.add(t.group);
        R.add(g);
        squares.set(keyOf(i, j), { group: g, block: t.block, i, j });
      }
      function addRoad(sz) {
        const g = roadPiece(sz);
        if (g) R.add(g);
        roads.set(sz, g);
      }
      const drop = (g) => {
        if (!g) return;
        g.parent?.remove(g);
        g.traverse((o) => {
          if (o.isInstancedMesh) o.dispose();
          else if (o.isMesh && o.geometry !== pineGeo && o.geometry !== broadGeo && o.geometry !== trunkGeo && o.geometry !== postGeo && o.geometry !== reflGeo) o.geometry.dispose();
        });
      };
      // Plan what to build for the square you're in, nearest first: the
      // squares round you, and a strip of land three squares wide along the
      // road further on the way you're heading, so at speed the road runs on
      // into the distance instead of stopping a few hundred metres out.
      const CORR = fine ? 6 : R.Q.density >= 0.6 ? 5 : 4;
      let ahead = 1; // +1 heading away from the building, -1 back toward it
      function replan(ci, cj) {
        centre = { i: ci, j: cj };
        const want = new Map();
        const roadWant = new Map();
        for (let j = cj - RAD; j <= cj + RAD; j++) {
          roadWant.set(j, Math.abs(j - cj) - 0.5);
          for (let i = ci - RAD; i <= ci + RAD; i++) want.set(keyOf(i, j), { i, j, d: Math.max(Math.abs(i - ci), Math.abs(j - cj)) });
        }
        for (let k = 1; k <= CORR; k++) {
          const j = cj + ahead * (RAD + k);
          roadWant.set(j, RAD + k - 0.5);
          const i0 = Math.floor(roadX((j + 0.5) * CH) / CH);
          for (let i = i0 - 1; i <= i0 + 1; i++) if (!want.has(keyOf(i, j))) want.set(keyOf(i, j), { i, j, d: RAD + k });
        }
        for (const [k, s] of squares) if (!want.has(k) && Math.max(Math.abs(s.i - ci), Math.abs(s.j - cj)) > RAD + 1) { drop(s.group); squares.delete(k); }
        for (const [sz, g] of roads) if (!roadWant.has(sz) && Math.abs(sz - cj) > RAD + 1) { drop(g); roads.delete(sz); }
        queue = [];
        for (const [j, d] of roadWant) if (!roads.has(j)) queue.push({ road: j, d });
        for (const [k, w] of want) if (!squares.has(k)) queue.push(w);
        queue.sort((a, b) => a.d - b.d);
      }
      function work(n) {
        while (n-- > 0 && queue.length) {
          const job = queue.shift();
          if (job.road !== undefined) { if (!roads.has(job.road)) addRoad(job.road); }
          else if (!squares.has(keyOf(job.i, job.j))) addSquare(job.i, job.j);
        }
      }
      // To start: the squares round the door and the horizon, all at once.
      {
        const sp = ROOMS.outside.spawn;
        replan(Math.floor(sp.x / CH), Math.floor(sp.z / CH));
        work(fine ? 12 : 8);
        farStart(centre.i, centre.j);
        farRows(1e6);
        farFor = `${centre.i},${centre.j}`;
      }

      // The wind: a steady blow with gusts, for the sound.
      const wind = { gust: 0, next: 4, start: -10, len: 3 };
      let blockAt = -1;
      const forecourt = (x, z) => z > -0.5 && z < 18 && Math.abs(x) < 15;
      const floor = (x, z) => (forecourt(x, z) ? 0 : height(x, z));
      const groundKind = (x, z) => {
        if (forecourt(x, z)) return "concrete";
        const d = Math.abs(across(x, z));
        return z > START && d < ROAD ? "concrete" : z > START && d < SHOULDER ? "gravel" : "grass";
      };
      // Tree trunks within `r` metres of (x, z).
      function treesNear(x, z, r) {
        const near = [];
        for (const s of squares.values()) {
          if (Math.abs((s.i + 0.5) * CH - x) > CH / 2 + r || Math.abs((s.j + 0.5) * CH - z) > CH / 2 + r) continue;
          for (const b of s.block) if (Math.abs(b.x - x) < r && Math.abs(b.z - z) < r) near.push(b);
        }
        return near;
      }

      // ---- The truck, parked on the forecourt (76-truck.js) ----
      const truck = makeTruck(R, { ...OUT, ground: floor, kind: groundKind, trees: [] }, { x: 6, z: 9.5, h: -0.12 });
      let nearTruck = false;
      let actionShown = null;
      const showAction = (label) => {
        if (actionShown === label || here !== R.reg) return;
        actionShown = label;
        roomActionBtn.hidden = !label;
        if (label) roomActionBtn.textContent = label;
      };
      function getIn() {
        const st = truck.st;
        if (st.driving) {
          st.exiting = true;
          if (Math.abs(st.v) > 1.5) toast("Pulling up", "Getting out once it stops");
          return;
        }
        if (!nearTruck) return;
        truck.enter();
        hint.hidden = true;
        toast("Race truck", TOUCH ? "Stick up to go, down to brake, sideways to steer · hold Boost for rockets · tap to change view" : "W go · S brake / reverse · A D steer · Shift rockets · V view · F get out");
      }
      truck.onExit = (spot) => {
        const w = R.toWorld(spot.x, spot.z);
        me.x = w.x;
        me.z = w.z;
        me.y = floor(spot.x, spot.z);
        me.yaw = spot.yaw + R.reg.rot;
        me.pitch = 0;
        actionShown = null;
      };

      const api = {
        floor,
        ground: groundKind,
        walls: [[-44, 0, -MAIN_DOOR.half - 0.05, 0], [MAIN_DOOR.half + 0.05, 0, 44, 0], [-44, 0, -44, -72], [44, 0, 44, -72], [-44, -72, 44, -72]],
        blockers: [],
        wind,
        truck,
        action: { label: "Drive", run: getIn },
        onKey(code) {
          if (code === "KeyF") getIn();
          if (code === "KeyV" && truck.st.driving) truck.st.view = 1 - truck.st.view;
        },
        // A tap (or a click with the mouse captured) changes the view.
        onFire() { if (truck.st.driving) truck.st.view = 1 - truck.st.view; },
        drive(dt, input) {
          if (!truck.st.driving) return false;
          truck.step(dt, input);
          if (!truck.st.driving) return false; // just got out
          const w = R.toWorld(truck.st.x, truck.st.z);
          me.x = w.x;
          me.z = w.z;
          me.y = truck.st.y;
          return true;
        },
        view: () => (truck.st.driving ? truck.cam : null),
        update(t, dt, info) {
          sky.position.copy(R.camLocal);
          truck.pose(dt);
          truck.gauge(truck.st.driving && info.here && running && !menuOpen);
          const p = R.player;
          // Which way down the road the land ahead should be built.
          if (truck.st.driving && Math.abs(truck.st.v) > 3) {
            const way = Math.cos(truck.st.h) * truck.st.v >= 0 ? 1 : -1;
            if (way !== ahead) { ahead = way; centre = null; }
          }
          const ci = Math.floor(p.x / CH);
          const cj = Math.floor(p.z / CH);
          if (!centre || ci !== centre.i || cj !== centre.j) replan(ci, cj);
          work(fine ? 3 : 2);
          // The horizon sheet catches up once the near land is done.
          const want = `${ci},${cj}`;
          if (farJob) { if (farRows(fine ? 8 : 6)) farFor = `${centre.i},${centre.j}`; }
          else if (!queue.length && farFor !== want) farStart(ci, cj);
          // The sun's shadows follow you.
          sun.target.position.set(p.x, height(p.x, p.z), p.z);
          sun.position.copy(sun.target.position).addScaledVector(SUN, 140);
          // Trunks near you are things to bump into, on foot or in the truck.
          if (t - blockAt > (truck.st.driving ? 0.2 : 0.5)) {
            blockAt = t;
            if (truck.st.driving) truck.env.trees = treesNear(truck.st.x, truck.st.z, 45);
            else api.blockers = treesNear(p.x, p.z, 30).concat(truck.blockers());
          }
          // Walk up to the truck and it offers itself.
          if (info.here) {
            const st = truck.st;
            const was = nearTruck;
            nearTruck = !st.driving && Math.hypot(p.x - st.x, p.z - st.z) < 5.5;
            if (nearTruck && !was) toast("Race truck", TOUCH ? "Tap Drive to get in" : "Press F to get in");
            showAction(st.driving ? "Get out" : nearTruck ? "Drive" : "");
          } else {
            actionShown = null;
            // Gone back to the lobby (H) from the driver's seat: it stays parked.
            if (truck.st.driving) Object.assign(truck.st, { driving: false, exiting: false, v: 0, w: 0, throttle: 0, burning: false, burn: 0, pods: 0 });
          }
          if (t > wind.next) {
            wind.start = t;
            wind.len = 2 + Math.random() * 3;
            wind.next = t + 4 + Math.random() * 6;
          }
          const g = t - wind.start;
          const gust = g < wind.len ? Math.sin((g / wind.len) * Math.PI) : 0;
          wind.gust += (gust - wind.gust) * Math.min(1, dt * 3);
        },
      };
      return api;
    },
    sound(A, R, api) {
      // Wind over open country rising in the gusts, a rustle in the trees,
      // and birds now and then, off to one side or the other.
      const windTone = A.filter("lowpass", 420, 0.5);
      const windAmp = A.gain(0.08);
      A.hiss().connect(windTone).connect(windAmp).connect(A.bus);
      const rustle = A.filter("highpass", 2400, 0.7);
      const rustleAmp = A.gain(0.008);
      A.hiss().connect(rustle).connect(rustleAmp).connect(A.bus);
      const bird = A.osc("sine", 3200);
      const birdAmp = A.gain(0);
      const birdPan = A.placed(20, 6, 30, 15, 1);
      bird.connect(birdAmp).connect(birdPan);
      const chirp = (when, f) => {
        bird.frequency.setValueAtTime(f, when);
        bird.frequency.exponentialRampToValueAtTime(f * 1.35, when + 0.07);
        birdAmp.gain.setValueAtTime(0, when);
        birdAmp.gain.linearRampToValueAtTime(0.05, when + 0.015);
        birdAmp.gain.linearRampToValueAtTime(0, when + 0.08);
      };
      let next = A.ctx.currentTime + 3;
      A.extras.push((until) => {
        next = Math.max(next, A.ctx.currentTime);
        while (next < until) {
          const p = R.player;
          A.move(birdPan, p.x + (A.chance() - 0.5) * 60, 5 + A.chance() * 6, p.z + (A.chance() - 0.5) * 60);
          const f = 2600 + A.chance() * 1600;
          const n = 2 + Math.floor(A.chance() * 4);
          for (let i = 0; i < n; i++) chirp(next + i * 0.13, f * (1 + (i % 2) * 0.08));
          next += 3 + A.chance() * 7;
        }
      });
      const engine = truckSound(A, api.truck);
      return {
        update(t, dt) {
          engine.update(t, dt);
          const g = api.wind.gust;
          const now = A.ctx.currentTime;
          windAmp.gain.setTargetAtTime(0.06 + g * 0.2, now, 0.3);
          windTone.frequency.setTargetAtTime(340 + g * 420, now, 0.3);
          rustleAmp.gain.setTargetAtTime(0.005 + g * 0.022, now, 0.25);
        },
      };
    },
  };
