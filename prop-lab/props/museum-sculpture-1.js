function build(THREE) {
  const g = new THREE.Group();

  // ---- shared materials ----
  const stone = new THREE.MeshStandardMaterial({ color: 0xd9d3c7, roughness: 0.85, metalness: 0.0 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0x9c968c, roughness: 0.9, metalness: 0.0 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8e9aa4, roughness: 0.26, metalness: 0.92 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0xc1873f, roughness: 0.34, metalness: 0.88 });
  const glow = new THREE.MeshStandardMaterial({
    color: 0xfff3d6, emissive: 0xffcf8a, emissiveIntensity: 1.4, roughness: 0.5, metalness: 0.0
  });

  const add = (mesh) => { g.add(mesh); return mesh; };

  // ---- stone plinth (stepped) ----
  add(new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.18, 2.7), stoneDark)).position.y = 0.09;
  add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.34, 2.2), stone)).position.y = 0.35;
  add(new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 1.85), stone)).position.y = 0.58;

  // inset light ring around the top step
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.022, 8, 40), glow);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.645;
  add(halo);

  // small dark plaque on the front face
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.03), steel);
  plaque.position.set(0, 0.36, 1.11);
  add(plaque);

  // ---- central tapered column (lathe) ----
  const prof = [
    [0.00, 0.00], [0.30, 0.00], [0.28, 0.14], [0.17, 0.55], [0.21, 1.30],
    [0.13, 2.40], [0.17, 3.20], [0.08, 3.95], [0.00, 4.20]
  ].map(p => new THREE.Vector2(p[0], p[1]));
  const column = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), steel);
  column.position.y = 0.64;
  add(column);

  // ---- twisted helical ribbons around the column ----
  const helix = (radius, height, turns, phase) => {
    const pts = [];
    const n = 44;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = phase + t * Math.PI * 2 * turns;
      const r = radius * (1 - 0.38 * t);
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0.72 + t * height, Math.sin(a) * r));
    }
    return new THREE.CatmullRomCurve3(pts);
  };
  const ribA = new THREE.Mesh(new THREE.TubeGeometry(helix(0.42, 3.5, 1.35, 0), 90, 0.062, 8, false), bronze);
  const ribB = new THREE.Mesh(new THREE.TubeGeometry(helix(0.42, 3.5, 1.35, Math.PI), 90, 0.062, 8, false), steel);
  add(ribA); add(ribB);

  // ---- interlocking rings ----
  const ring = (radius, tube, mat, y, rx, ry) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 10, 44), mat);
    m.position.y = y;
    m.rotation.set(rx, ry, 0);
    return add(m);
  };
  ring(0.88, 0.085, steel,  1.85, 0, 0);
  ring(0.72, 0.075, bronze, 2.55, 0, Math.PI / 3);
  ring(0.58, 0.065, steel,  3.15, 0.45, -Math.PI / 4);
  ring(0.46, 0.055, bronze, 3.75, Math.PI / 2, 0);

  // ---- finial ----
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), bronze);
  finial.position.y = 4.92;
  add(finial);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 12), steel);
  spike.position.y = 5.15;
  add(spike);

  return g;
}