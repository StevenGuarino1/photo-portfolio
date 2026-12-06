function build(THREE) {
  const g = new THREE.Group();

  const plaster = new THREE.MeshStandardMaterial({ color: 0xe7d7b5, roughness: 0.95, metalness: 0.0 });
  const timber  = new THREE.MeshStandardMaterial({ color: 0x4a3423, roughness: 0.85, metalness: 0.05 });
  const roofM   = new THREE.MeshStandardMaterial({ color: 0x5b6270, roughness: 0.6, metalness: 0.15 });
  const glass   = new THREE.MeshStandardMaterial({ color: 0x2c1f12, roughness: 0.3, metalness: 0.0,
                  emissive: 0xffab4d, emissiveIntensity: 1.3, transparent: true, opacity: 0.45 });
  const brick   = new THREE.MeshStandardMaterial({ color: 0x8c5a45, roughness: 0.9, metalness: 0.0 });
  const stone   = new THREE.MeshStandardMaterial({ color: 0x9b948a, roughness: 0.95, metalness: 0.0 });

  const box = (w, h, d, x, y, z, m, rx, rz) => {
    const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    me.position.set(x, y, z);
    if (rx) me.rotation.x = rx;
    if (rz) me.rotation.z = rz;
    g.add(me);
    return me;
  };

  const win = (x, y, z, ry, w, h) => {
    const wg = new THREE.Group();
    const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.09), timber);
    f.position.z = 0.02; wg.add(f);
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), glass);
    p.position.z = 0.07; wg.add(p);
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.05), timber);
    mull.position.z = 0.11; wg.add(mull);
    wg.position.set(x, y, z); wg.rotation.y = ry; g.add(wg);
  };

  // stone plinth + three jettying floors (back wall flush at z = -1.7)
  box(4.5, 0.4, 3.7, 0, 0.2, 0, stone);
  box(4.2, 2.7, 3.4, 0, 1.65, 0.0, plaster);
  box(5.2, 2.8, 4.0, 0, 4.40, 0.3, plaster);
  box(5.8, 2.6, 4.4, 0, 7.10, 0.5, plaster);

  // jettied floor bands / girders
  box(4.32, 0.26, 3.52, 0, 2.88, 0.0, timber);
  box(5.36, 0.26, 4.16, 0, 3.12, 0.3, timber);
  box(5.32, 0.26, 4.12, 0, 5.68, 0.3, timber);
  box(5.96, 0.26, 4.56, 0, 5.92, 0.5, timber);
  box(5.92, 0.26, 4.52, 0, 8.28, 0.5, timber);

  // front framing posts
  [-1.95, -1.05, 1.05, 1.95].forEach(x => box(0.16, 2.6, 0.09, x, 1.65, 1.74, timber));
  [-2.45, -1.45, 1.45, 2.45].forEach(x => box(0.16, 2.7, 0.09, x, 4.42, 2.34, timber));
  [-2.75, -1.45, 1.45, 2.75].forEach(x => box(0.16, 2.5, 0.09, x, 7.10, 2.74, timber));

  // angled struts under each overhang
  [-2.0, 2.0].forEach(x => box(0.14, 0.95, 0.14, x, 2.75, 2.05, timber, Math.PI / 4));
  [-2.4, 2.4].forEach(x => box(0.13, 0.70, 0.13, x, 6.05, 2.50, timber, Math.PI / 4));

  // windows
  win(-1.5, 1.9, 1.70, 0, 0.6, 0.7); win(1.5, 1.9, 1.70, 0, 0.6, 0.7);
  win(-1.95, 4.55, 2.30, 0, 0.65, 0.8); win(0, 4.55, 2.30, 0, 0.65, 0.8); win(1.95, 4.55, 2.30, 0, 0.65, 0.8);
  win(-2.1, 7.15, 2.70, 0, 0.6, 0.75); win(0, 7.15, 2.70, 0, 0.6, 0.75); win(2.1, 7.15, 2.70, 0, 0.6, 0.75);
  win(2.60, 4.5, 0.7, Math.PI / 2, 0.6, 0.75); win(-2.60, 4.5, 0.7, -Math.PI / 2, 0.6, 0.75);
  win(2.90, 7.1, 0.6, Math.PI / 2, 0.55, 0.7); win(-2.90, 7.1, 0.6, -Math.PI / 2, 0.55, 0.7);
  win(0, 9.35, 2.70, 0, 0.5, 0.6);

  // door + step
  box(1.30, 2.20, 0.12, 0, 1.50, 1.72, timber);
  box(1.05, 2.00, 0.10, 0, 1.40, 1.80, timber);
  box(1.50, 0.18, 0.55, 0, 0.09, 2.00, stone);

  // hanging shop sign + lantern
  box(0.09, 0.09, 0.95, 2.30, 5.10, 2.75, timber);
  box(0.07, 0.55, 0.62, 2.30, 4.70, 3.05, timber);
  box(0.16, 0.20, 0.16, 2.30, 4.30, 2.60, glass);

  // attic gable prism (plaster) under the roof
  const gs = new THREE.Shape();
  gs.moveTo(-2.9, 0); gs.lineTo(2.9, 0); gs.lineTo(0, 2.6); gs.closePath();
  const attic = new THREE.Mesh(new THREE.ExtrudeGeometry(gs, { depth: 4.4, bevelEnabled: false }), plaster);
  attic.position.set(0, 8.4, -1.7); g.add(attic);

  // steep slate roof slabs
  const ang = Math.atan2(3.0, 3.25), L = Math.hypot(3.25, 3.0) + 0.35;
  [1, -1].forEach(s => {
    const slab = box(L, 0.2, 5.0, 0, 0, 0.5, roofM, 0, -s * ang);
    slab.position.set(s * 1.625 - s * 0.1 * Math.sin(ang), 9.9 - 0.1 * Math.cos(ang), 0.5);
  });
  box(0.26, 0.22, 5.05, 0, 11.42, 0.5, timber);

  // hoisting beam + ring at the gable peak
  box(0.14, 0.14, 1.05, 0, 10.90, 3.05, timber);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 14), timber);
  ring.position.set(0, 10.70, 3.45); g.add(ring);

  // tall brick chimney with cap and pots
  box(0.95, 5.60, 0.85, 1.90, 8.80, -0.50, brick);
  box(1.20, 0.18, 1.10, 1.90, 11.70, -0.50, stone);
  [-0.25, 0.25].forEach(o => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.42, 10), brick);
    pot.position.set(1.90 + o, 12.0, -0.50); g.add(pot);
  });

  g.rotation.y = -0.07;
  return g;
}