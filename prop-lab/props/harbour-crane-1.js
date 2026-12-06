function build(THREE) {
  const g = new THREE.Group();

  const steel = new THREE.MeshStandardMaterial({ color: 0x5d6a76, roughness: 0.55, metalness: 0.55 });
  const rust  = new THREE.MeshStandardMaterial({ color: 0xc2562c, roughness: 0.7,  metalness: 0.25 });
  const dark  = new THREE.MeshStandardMaterial({ color: 0x2d343b, roughness: 0.8,  metalness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fd6de, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.4 });
  const crate = new THREE.MeshStandardMaterial({ color: 0xc1913f, roughness: 0.85, metalness: 0.1 });
  const lamp  = new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa030, emissiveIntensity: 1.5, roughness: 0.4 });

  function box(w, h, d, x, y, z, m, ry) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    if (ry) mesh.rotation.y = ry;
    g.add(mesh);
    return mesh;
  }
  function strut(x1, y1, z1, x2, y2, z2, r, m) {
    const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2);
    const d = b.clone().sub(a);
    const len = d.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), m);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.add(mesh);
    return mesh;
  }

  // --- four legs with X bracing ---
  const L = 2.2;
  const corners = [[-L, -L], [L, -L], [L, L], [-L, L]];
  for (let i = 0; i < 4; i++) {
    box(0.42, 8.4, 0.42, corners[i][0], 4.2, corners[i][1], rust);
    box(0.8, 0.22, 0.8, corners[i][0], 0.11, corners[i][1], dark);
  }
  for (let i = 0; i < 4; i++) {
    const p = corners[i], q = corners[(i + 1) % 4];
    strut(p[0], 0.6, p[1], q[0], 7.7, q[1], 0.09, dark);
    strut(q[0], 0.6, q[1], p[0], 7.7, p[1], 0.09, dark);
    strut(p[0], 4.3, p[1], q[0], 4.3, q[1], 0.08, steel);
  }

  // --- deck + railings ---
  box(5.9, 0.35, 5.9, 0, 8.57, 0, steel);
  box(6.1, 0.12, 6.1, 0, 8.36, 0, dark);
  for (let i = 0; i < 4; i++) {
    const p = corners[i], q = corners[(i + 1) % 4];
    strut(p[0], 9.6, p[1], q[0], 9.6, q[1], 0.055, rust);
    strut(p[0], 9.15, p[1], p[0], 9.15, p[1], 0.055, rust);
  }

  // --- cab ---
  box(2.6, 2.4, 2.9, -1.1, 9.95, 0, rust);
  box(0.12, 1.35, 2.3, 0.22, 10.35, 0, glass);
  box(2.1, 1.2, 0.1, -1.1, 10.35, 1.46, glass);
  box(2.1, 1.2, 0.1, -1.1, 10.35, -1.46, glass);
  box(2.95, 0.16, 3.2, -1.1, 11.22, 0, dark);

  // --- mast, jib, counterweight ---
  box(0.45, 2.4, 0.45, -0.6, 12.45, 0, steel);
  const jib = box(9.4, 0.42, 0.42, 4.09, 13.23, 0, rust);
  jib.rotation.z = 0.07;
  const jib2 = box(9.4, 0.24, 0.24, 4.09, 12.95, 0, steel);
  jib2.rotation.z = 0.07;
  box(3.0, 0.3, 0.55, -2.1, 12.9, 0, steel);
  box(1.15, 1.15, 1.55, -3.6, 12.55, 0, dark);
  strut(-0.6, 13.6, 0.22, 3.9, 13.22, 0.22, 0.06, dark);
  strut(-0.6, 13.6, -0.22, 3.9, 13.22, -0.22, 0.06, dark);
  strut(-0.6, 13.6, 0, -3.5, 13.0, 0, 0.06, dark);

  // --- beacon ---
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), lamp);
  bl.position.set(-0.6, 13.82, 0); g.add(bl);
  strut(-0.6, 13.6, 0, -0.6, 13.7, 0, 0.09, dark);

  // --- trolley, cable, hook ---
  const tr = box(0.95, 0.42, 0.8, 8.0, 13.42, 0, dark);
  tr.rotation.z = 0.07;
  strut(8.0, 13.2, 0, 8.0, 10.5, 0, 0.045, dark);
  box(0.38, 0.42, 0.32, 8.0, 10.32, 0, steel);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 8, 14, Math.PI * 1.5), rust);
  hook.position.set(8.0, 9.95, 0);
  hook.rotation.z = -0.6;
  g.add(hook);
  strut(8.0, 10.12, 0, 8.0, 9.95, 0, 0.05, dark);

  // --- two stacked cargo crates ---
  box(1.9, 1.5, 1.9, 4.9, 0.78, 3.1, crate, 0.2);
  box(1.96, 0.14, 1.96, 4.9, 1.25, 3.1, dark, 0.2);
  box(1.96, 0.14, 1.96, 4.9, 0.35, 3.1, dark, 0.2);
  box(1.7, 1.35, 1.7, 4.75, 2.2, 3.3, crate, -0.35);
  box(1.76, 0.13, 1.76, 4.75, 2.62, 3.3, dark, -0.35);
  box(1.76, 0.13, 1.76, 4.75, 1.78, 3.3, dark, -0.35);

  return g;
}