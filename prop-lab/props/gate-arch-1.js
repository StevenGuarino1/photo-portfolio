function build(THREE) {
  const g = new THREE.Group();

  const stone = new THREE.MeshStandardMaterial({ color: 0xe9dfcb, roughness: 0.85, metalness: 0.0 });
  const stone2 = new THREE.MeshStandardMaterial({ color: 0xc9b697, roughness: 0.9, metalness: 0.0 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8b45a, roughness: 0.32, metalness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3d4351, roughness: 0.5, metalness: 0.6 });
  const glow = new THREE.MeshStandardMaterial({
    color: 0xffdca6, emissive: 0xffa23a, roughness: 0.4, metalness: 0.0,
    transparent: true, opacity: 0.45
  });

  const add = (m) => { g.add(m); return m; };

  // ---- pillars ----
  const profile = [
    [0.95, 0.0], [0.95, 0.3], [0.74, 0.42], [0.66, 0.58], [0.58, 1.1],
    [0.52, 2.0], [0.64, 2.55], [0.53, 3.1], [0.5, 4.1], [0.62, 4.5],
    [0.7, 4.72], [0.66, 4.95]
  ].map((p) => new THREE.Vector2(p[0], p[1]));
  const shaftGeo = new THREE.LatheGeometry(profile, 24);
  const BASE = 0.85;
  const ARC_Y = 6.15;

  for (const sx of [-1, 1]) {
    const p1 = add(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 2.1), stone2));
    p1.position.set(sx * 7, 0.25, 0);
    const p2 = add(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.35, 1.75), stone));
    p2.position.set(sx * 7, 0.675, 0);

    const shaft = add(new THREE.Mesh(shaftGeo, stone));
    shaft.position.set(sx * 7, BASE, 0);

    for (const ry of [1.9, 4.2]) {
      const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.07, 8, 24), gold));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(sx * 7, BASE + ry, 0);
    }
    const cap = add(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.32, 1.55), stone2));
    cap.position.set(sx * 7, BASE + 5.05, 0);
    const abacus = add(new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.2, 1.85), gold));
    abacus.position.set(sx * 7, ARC_Y - 0.1, 0);
    const fin = add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), gold));
    fin.position.set(sx * 7, BASE + 5.6, 0);
  }

  // ---- curved top (two nested arcs, flattened) ----
  const arch = new THREE.Group();
  arch.position.y = ARC_Y;
  arch.scale.y = 0.5;
  g.add(arch);
  const outer = new THREE.Mesh(new THREE.TorusGeometry(7, 0.5, 12, 44, Math.PI), stone);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.15, 8, 44, Math.PI), gold);
  arch.add(outer, inner);

  // ---- keystone + finial ----
  const apex = ARC_Y + 3.5;
  const key = add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 1.15), stone2));
  key.position.set(0, apex - 0.05, 0);
  const keyTrim = add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.3), gold));
  keyTrim.position.set(0, apex - 0.62, 0);
  const crest = add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), gold));
  crest.position.set(0, apex + 0.75, 0);
  const spike = add(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 12), gold));
  spike.position.set(0, apex + 1.5, 0);

  // ---- rosettes along the arc ----
  for (const a of [20, 55, 90, 125, 160]) {
    const t = (a * Math.PI) / 180;
    const r = add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), gold));
    r.position.set(7 * Math.cos(t), ARC_Y + 3.5 * Math.sin(t), 0.5);
    const r2 = r.clone();
    r2.position.z = -0.5;
    g.add(r2);
  }

  // ---- hanging lanterns ----
  const rodGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 8);
  const bodyGeo = new THREE.SphereGeometry(0.26, 16, 12);
  const capGeo = new THREE.ConeGeometry(0.24, 0.2, 12);
  const tipGeo = new THREE.ConeGeometry(0.1, 0.18, 8);
  const hang = (x, y, len) => {
    const rod = add(new THREE.Mesh(rodGeo, dark));
    rod.scale.y = len;
    rod.position.set(x, y - len / 2, 0);
    const cap = add(new THREE.Mesh(capGeo, gold));
    cap.position.set(x, y - len - 0.1, 0);
    const body = add(new THREE.Mesh(bodyGeo, glow));
    body.scale.set(1, 1.25, 1);
    body.position.set(x, y - len - 0.42, 0);
    const tip = add(new THREE.Mesh(tipGeo, gold));
    tip.rotation.x = Math.PI;
    tip.position.set(x, y - len - 0.82, 0);
  };
  for (const [a, len] of [[32, 1.2], [62, 1.5], [90, 1.9], [118, 1.5], [148, 1.2]]) {
    const t = (a * Math.PI) / 180;
    hang(6.2 * Math.cos(t), ARC_Y + 3.1 * Math.sin(t), len);
  }

  return g;
}