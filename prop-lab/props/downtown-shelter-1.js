function build(THREE) {
  const g = new THREE.Group();

  const steel = new THREE.MeshStandardMaterial({ color: 0x8b96a3, roughness: 0.32, metalness: 0.9 });
  const dark  = new THREE.MeshStandardMaterial({ color: 0x2b333c, roughness: 0.45, metalness: 0.7 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9ed3e8, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.36 });
  const seat  = new THREE.MeshStandardMaterial({ color: 0x9c6b45, roughness: 0.65, metalness: 0.05 });
  const glow  = new THREE.MeshStandardMaterial({ color: 0xfff6e2, emissive: 0xffdda0, emissiveIntensity: 1.1, roughness: 0.4 });
  const neon  = new THREE.MeshStandardMaterial({ color: 0x7ce8ff, emissive: 0x2fbfff, emissiveIntensity: 1.5, roughness: 0.3 });

  function box(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }
  function cyl(rt, rb, h, seg, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }

  // ---- base slab ----
  box(6.6, 0.14, 2.9, dark, 0, 0.07, 0);
  box(6.2, 0.03, 0.35, steel, 0, 0.155, 0.95);

  // ---- posts ----
  const postH = 2.5, postY = 0.14 + postH / 2;
  [-3.15, 0, 3.15].forEach(x => box(0.12, postH, 0.12, steel, x, postY, -1.15));
  [-3.15, 3.15].forEach(x => box(0.12, postH, 0.12, steel, x, postY, 1.15));
  box(0.14, 0.1, 2.5, steel, -3.15, 2.55, 0);

  // ---- roof ----
  [-1.15, 1.15].forEach(z => box(6.8, 0.16, 0.2, steel, 0, 2.72, z));
  for (let i = 0; i < 6; i++) box(0.12, 0.12, 2.4, steel, -3.0 + i * 1.2, 2.66, 0);
  box(6.8, 0.05, 2.6, glass, 0, 2.82, 0);
  box(6.9, 0.16, 0.07, dark, 0, 2.8, 1.32);
  box(6.9, 0.16, 0.07, dark, 0, 2.8, -1.32);
  [3.42, -3.42].forEach(x => box(0.07, 0.16, 2.72, dark, x, 2.8, 0));
  box(6.6, 0.04, 0.06, neon, 0, 2.62, 1.26);

  // ---- ceiling lights ----
  box(5.6, 0.05, 0.14, glow, 0, 2.57, -0.5);
  box(5.6, 0.05, 0.14, glow, 0, 2.57, 0.5);

  // ---- back wall: glass + rails ----
  box(6.2, 1.9, 0.04, glass, 0, 1.5, -1.15);
  box(6.3, 0.1, 0.14, dark, 0, 0.53, -1.15);
  box(6.3, 0.1, 0.14, dark, 0, 2.47, -1.15);
  box(6.2, 0.35, 0.06, dark, 0, 0.3, -1.15);

  // ---- side wind screen (far end) ----
  box(0.04, 1.9, 2.2, glass, -3.15, 1.5, 0);
  box(0.14, 0.1, 2.3, dark, -3.15, 0.53, 0);
  box(0.14, 0.1, 2.3, dark, -3.15, 2.47, 0);

  // ---- bench ----
  box(5.6, 0.09, 0.5, seat, 0, 0.55, -0.72);
  [-2.4, 0, 2.4].forEach(x => box(0.1, 0.42, 0.45, steel, x, 0.35, -0.72));
  box(5.6, 0.12, 0.06, seat, 0, 0.88, -0.97);
  box(5.6, 0.12, 0.06, seat, 0, 1.08, -0.97);

  // ---- lit advert panel at +x end ----
  box(0.05, 1.8, 1.9, glow, 3.12, 1.45, 0);
  [-0.95, 0.95].forEach(z => box(0.16, 2.1, 0.1, dark, 3.15, 1.45, z));
  box(0.16, 0.14, 2.0, dark, 3.15, 0.47, 0);
  box(0.16, 0.14, 2.0, dark, 3.15, 2.43, 0);
  box(0.07, 0.09, 1.9, neon, 3.06, 2.3, 0);
  box(0.07, 0.06, 1.9, steel, 3.06, 1.45, 0);

  // ---- route header + stop pole ----
  box(3.2, 0.16, 0.06, neon, -0.6, 2.34, 1.16);
  cyl(0.055, 0.065, 3.1, 12, steel, -3.7, 1.55, 1.5);
  cyl(0.07, 0.07, 0.12, 12, neon, -3.7, 2.85, 1.5);
  box(0.34, 0.44, 0.06, glow, -3.7, 2.55, 1.5);

  // ---- litter bin ----
  cyl(0.2, 0.18, 0.72, 14, dark, -2.55, 0.5, 0.62);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 8, 16), steel);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(-2.55, 0.86, 0.62);
  g.add(ring);

  return g;
}