  // ---------- The dashboard screen ----------
  // A second screen on the lobby's entrance wall, to the right of the site's
  // window: Steven's "Overnight desk" dashboard. Only the public-safe tabs
  // (AI news and Earth) are shown, as pictures taken by dash_snap.py, and it
  // crossfades between them. Nothing on it links to the real dashboard.
  const DASH = (() => {
    const PICS = ["dash/ai.jpg", "dash/earth.jpg"];
    const HOLD = 12000; // ms on each picture
    const FADE = 1600;
    const X = 2.55;     // centre, metres right of the site window (which never gets wider than 2.6)
    const CY = 1.75;
    const WIDTH = 1.9;
    const loader = new THREE.TextureLoader();
    let screens = [];
    let shown = 0;
    let since = 0;

    function attach(R, z0) {
      const group = new THREE.Group();
      R.add(group);
      // A thin dark bezel like the site window's, and a matte back so the wall
      // never shows through while a picture is loading.
      const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x050505 }));
      back.position.z = z0 + 0.055;
      group.add(back);
      const bars = [0, 1, 2, 3].map(() => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.9 }));
        group.add(b);
        return b;
      });
      const place = (aspect) => {
        const w = WIDTH;
        const h = w / aspect;
        back.scale.set(w, h, 1);
        back.position.set(X, CY, z0 + 0.055);
        const t = 0.06;
        const set = (b, bw, bh, x, y) => { b.scale.set(bw, bh, 0.1); b.position.set(x, y, z0 + 0.05); };
        set(bars[0], w + 2 * t, t, X, CY + h / 2 + t / 2);
        set(bars[1], w + 2 * t, t, X, CY - h / 2 - t / 2);
        set(bars[2], t, h, X - w / 2 - t / 2, CY);
        set(bars[3], t, h, X + w / 2 + t / 2, CY);
        for (const s of screens) { s.scale.set(w, h, 1); s.position.set(X, CY, s.position.z); }
        label.position.set(X, CY - h / 2 - 0.22, z0 + 0.06);
      };
      // The name under it, in the lobby's plain plate style.
      const label = labelMesh(["Overnight desk"], "minimal", 0.9);
      group.add(label);
      screens = PICS.map((src, i) => {
        const mat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, transparent: true, opacity: i === 0 ? 1 : 0 });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
        m.position.z = z0 + 0.06 + i * 0.001;
        m.visible = false;
        group.add(m);
        loader.load(src, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 8;
          mat.map = tex;
          mat.needsUpdate = true;
          m.visible = true;
          if (i === 0) place(tex.image.width / tex.image.height);
        });
        return m;
      });
      place(16 / 9);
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

    return { attach };
  })();
