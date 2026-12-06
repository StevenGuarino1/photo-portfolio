function build(THREE) {
  const g = new THREE.Group();

  const stone = new THREE.MeshStandardMaterial({ color: 0xb3a797, roughness: 0.92, metalness: 0.02 });
  const coping = new THREE.MeshStandardMaterial({ color: 0dcd3c4 ? 0xdcd3c4 : 0xdcd3c4, roughness: 0.6, metalness: 0.03 });
  const hedge = new THREE.MeshStandardMaterial({ color: 0x55833e, roughness: 0.95 });
  const soil = new THREE.MeshStandardMaterial({ color: 0x4b3a2b, roughness: 1.0 });
  const wood = new THREE.MeshStandardMaterial({ color: 0xa2703f, roughness: 0.7 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x3f464d, roughness: 0.4, metalness: 0.7 });

  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  function put(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }

  // --- three stepped stone tiers, front of lowest tier at +z ---
  const tiers = [
    { w: 3.4, d: 1.20, h: 0.45, z: 0.65 },
    { w: 2.6, d: 0.70, h: 0.90, z: -0.30 },
    { w: 1.8, d: 0.60, h: 1.35, z: -0.95 }
  ];
  for (const t of tiers) {
    put(box(t.w, t.h - 0.10, t.d), stone, 0, (t.h - 0.10) / 2, t.z);
    put(box(t.w + 0.10, 0.10, t.d + 0.10), coping, 0, t.h - 0.05, t.z);
  }

  // --- lowest tier: back hedge strip, corner piers, side shrubs ---
  put(box(3.10, 0.06, 0.45), soil, 0, 0.48, 0.39);
  put(box(2.95, 0.40, 0.38), hedge, 0, 0.71, 0.39);
  for (const s of [-1, 1]) {
    put(box(0.20, 0.62, 0.20), coping, s * 1.62, 0.31, 1.17);
    put(box(0.60, 0.06, 0.60), soil, s * 1.15, 0.48, 0.90);
    const shrub = put(new THREE.SphereGeometry(0.30, 12, 10), hedge, s * 1.15, 0.78, 0.90);
    shrub.scale.set(1, 0.85, 1);
  }

  // --- bench on the lowest tier, facing outward ---
  for (const s of [-1, 1]) {
    put(box(0.07, 0.40, 0.44), metal, s * 0.62, 0.65, 0.90);
    put(box(0.06, 0.44, 0.06), metal, s * 0.62, 1.07, 0.68);
  }
  for (let i = -1; i <= 1; i++) {
    put(box(1.50, 0.06, 0.15), wood, 0, 0.88, 0.90 + i * 0.17);
  }
  put(box(1.50, 0.10, 0.05), wood, 0, 1.06, 0.65);
  put(box(1.50, 0.10, 0.05), wood, 0, 1.21, 0.65);

  // --- middle tier hedge ---
  put(box(2.36, 0.06, 0.48), soil, 0, 0.93, -0.30);
  put(box(2.20, 0.36, 0.42), hedge, 0, 1.14, -0.30);
  for (const x of [-0.78, -0.26, 0.26, 0.78]) {
    const c = put(new THREE.SphereGeometry(0.17, 10, 8), hedge, x, 1.30, -0.30);
    c.scale.set(1.2, 0.8, 1);
  }

  // --- top tier: soil, flanking shrubs, small tree ---
  put(box(1.56, 0.06, 0.38), soil, 0, 1.38, -0.95);
  for (const s of [-1, 1]) {
    const b = put(new THREE.SphereGeometry(0.22, 10, 8), hedge, s * 0.60, 1.58, -0.95);
    b.scale.set(1, 0.9, 1);
  }
  put(new THREE.CylinderGeometry(0.075, 0.115, 1.05, 8), soil, 0, 1.93, -0.95);
  const crown = put(new THREE.SphereGeometry(0.52, 14, 12), hedge, 0, 2.62, -0.95);
  crown.scale.set(1.05, 0.95, 1.05);
  put(new THREE.SphereGeometry(0.36, 12, 10), hedge, 0.36, 2.34, -0.72);
  put(new THREE.SphereGeometry(0.32, 12, 10), hedge, -0.33, 2.40, -1.14);
  put(new THREE.SphereGeometry(0.26, 10, 8), hedge, 0.04, 3.04, -0.88);

  return g;
}