  // ---------- The dashboard screen ----------
  // A second screen on the lobby's entrance wall, beside the site's window:
  // Steven's "Overnight desk" dashboard. Only the public-safe tabs (AI news
  // and Earth) are shown, as pictures taken by dash_snap.py, and it
  // crossfades between them. Nothing on it links to the real dashboard.
  // Where it goes and how big is worked out with the site's window, as a
  // pair (see layout in 95-site.js), which calls place().
  const DASH = (() => {
    const PICS = ["dash/ai.jpg", "dash/earth.jpg"];
    const HOLD = 12000; // ms on each picture
    const FADE = 1600;
    const loader = new THREE.TextureLoader();
    let aspect = 1582 / 904; // the pictures' shape; corrected once one loads
    let spot = null;         // { h, x, cy } from the shared layout
    let z0 = -1;
    let screens = [];
    let back = null;
    let bars = null;
    let label = null;
    let shown = 0;
    let since = 0;

    function apply() {
      if (!spot || !back) return;
      const { h, x, cy } = spot;
      const w = h * aspect;
      const t = 0.09;
      back.scale.set(w, h, 1);
      back.position.set(x, cy, z0 + 0.055);
      const set = (b, bw, bh, bx, by) => { b.scale.set(bw, bh, 0.12); b.position.set(bx, by, z0 + 0.05); };
      set(bars[0], w + 2 * t, t, x, cy + h / 2 + t / 2);
      set(bars[1], w + 2 * t, t, x, cy - h / 2 - t / 2);
      set(bars[2], t, h, x - w / 2 - t / 2, cy);
      set(bars[3], t, h, x + w / 2 + t / 2, cy);
      for (const s of screens) { s.scale.set(w, h, 1); s.position.set(x, cy, s.position.z); }
      label.position.set(x, cy - h / 2 - 0.3, z0 + 0.06);
    }

    function place(h, x, cy) {
      spot = { h, x, cy };
      apply();
    }

    function attach(R, wallZ) {
      z0 = wallZ;
      // A matte back so the wall never shows through while a picture loads,
      // and a dark bezel like the site window's.
      back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x050505 }));
      back.userData.keep = true;
      R.add(back);
      bars = [0, 1, 2, 3].map(() => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.9 }));
        b.userData.keep = true;
        R.add(b);
        return b;
      });
      // The name under it, in the lobby's plain plate style.
      label = labelMesh(["Overnight desk"], "minimal", 0.9);
      label.userData.keep = true;
      R.add(label);
      screens = PICS.map((src, i) => {
        const mat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, transparent: true, opacity: i === 0 ? 1 : 0 });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
        m.userData.keep = true;
        m.position.z = z0 + 0.06 + i * 0.001;
        m.visible = false;
        R.add(m);
        loader.load(src, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 8;
          mat.map = tex;
          mat.needsUpdate = true;
          m.visible = true;
          if (i === 0) {
            aspect = tex.image.width / tex.image.height;
            SITE.relayout(); // the pair's sizes depend on this shape
          }
        });
        return m;
      });
      apply();
    }

    // Crossfade: the next picture fades in over the current one.
    (function tick(now) {
      requestAnimationFrame(tick);
      if (screens.length < 2) return;
      if (!since) since = now;
      const t = now - since;
      if (t < HOLD) return;
      const k = Math.min(1, (t - HOLD) / FADE);
      const next = (shown + 1) % screens.length;
      const e = k * k * (3 - 2 * k);
      screens[next].material.opacity = e;
      screens[shown].material.opacity = 1 - e;
      if (k === 1) { shown = next; since = now; }
    })(0);

    return { attach, place, get aspect() { return aspect; } };
  })();
