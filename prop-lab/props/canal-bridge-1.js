function build(THREE) {
  const group = new THREE.Group();

  // ---- shared materials (Canal District: Istrian stone + dark iron + warm lamps) ----
  const stone = new THREE.MeshStandardMaterial({ color: 0xdccfb4, roughness: 0.92, metalness: 0.0 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0xb7a487, roughness: 0.85, metalness: 0.0 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x33403f, roughness: 0.45, metalness: 0.75 });
  const lampGlass = new THREE.MeshStandardMaterial({
    color: 0xffcf8a, roughness: 0.2, metalness: 0.0,
    transparent: true, opacity: 0.45, emissive: 0xffa53c, emissiveIntensity: 1.8
  });

  // ---- bridge geometry helpers ----
  const HALF = 7, RISE = 2.0, DECK_W = 2.7, ARCH_W = 2.4;
  const HOLE = 4.3, HRISE = 1.55;
  const arcTop = x => RISE * (1 - (x * x) / (HALF * HALF));
  const arcSlope = x => -2 * RISE * x / (HALF * HALF);
  const holeY = x => HRISE * (1 - (x * x) / (HOLE * HOLE));
  const holeSlope = x => -2 * HRISE * x / (HOLE * HOLE);

  // ---- arched stone body with the canal opening ----
  const shape = new THREE.Shape();
  shape.moveTo(-HALF, 0);
  for (let i = 1; i <= 28; i++) { const x = -HALF + i * (2 * HALF / 28); shape.lineTo(x, arcTop(x)); }
  shape.lineTo(HALF, 0);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-HOLE, 0);
  for (let i = 1; i <= 20; i++) { const x = -HOLE + i * (2 * HOLE / 20); hole.lineTo(x, holeY(x)); }
  hole.lineTo(HOLE, 0);
  hole.closePath();
  shape.holes.push(hole);
  const archGeo = new THREE.ExtrudeGeometry(shape, {
    depth: ARCH_W, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1
  });
  archGeo.translate(0, 0, -ARCH_W / 2);
  group.add(new THREE.Mesh(archGeo, stone));

  // ---- voussoir / keystone accents over the opening ----
  const keystone = new THREE.BoxGeometry(0.42, 0.52, ARCH_W + 0.1);
  const ks = new THREE.Mesh(keystone, stoneDark);
  ks.position.set(0, holeY(0) - 0.08, 0);
  group.add(ks);
  for (const s of [-1, 1]) {
    const x = 2.7 * s;
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, ARCH_W + 0.08), stoneDark);
    k.position.set(x, holeY(x) - 0.06, 0);
    k.rotation.z = Math.atan(holeSlope(x));
    group.add(k);
  }

  // ---- stepped deck following the arc ----
  const deckGeo = new THREE.BoxGeometry(1.06, 0.26, DECK_W);
  for (let i = 0; i < 14; i++) {
    const cx = -HALF + 0.5 + i;
    const m = new THREE.Mesh(deckGeo, stone);
    m.position.set(cx, arcTop(cx) + 0.13, 0);
    m.rotation.z = Math.atan(arcSlope(cx));
    group.add(m);
  }

  // ---- landing slabs at each bank ----
  const slab = new THREE.BoxGeometry(1.2, 0.24, 3.3);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(slab, stoneDark);
    m.position.set(7.5 * s, 0.12, 0);
    group.add(m);
  }

  // ---- railings: posts + two rails each side ----
  const postGeo = new THREE.BoxGeometry(0.11, 0.95, 0.11);
  const postXs = [-6.6, -4.9, -3.2, -1.5, 1.5, 3.2, 4.9, 6.6];
  for (const x of postXs) {
    for (const z of [-1.28, 1.28]) {
      const p = new THREE.Mesh(postGeo, iron);
      p.position.set(x, arcTop(x) + 0.26 + 0.475, z);
      group.add(p);
    }
  }
  for (const z of [-1.28, 1.28]) {
    for (const [h, r] of [[0.98, 0.06], [0.54, 0.042]]) {
      const pts = [];
      for (let x = -6.9; x <= 6.901; x += 0.575) pts.push(new THREE.Vector3(x, arcTop(x) + 0.26 + h, 0));
      const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 6, false), iron);
      rail.position.z = z;
      group.add(rail);
    }
  }

  // ---- lamp post at each end ----
  const baseGeo = new THREE.CylinderGeometry(0.19, 0.26, 0.28, 12);
  const poleGeo = new THREE.CylinderGeometry(0.055, 0.08, 2.3, 10);
  const collarGeo = new THREE.TorusGeometry(0.1, 0.03, 6, 12);
  const globeGeo = new THREE.SphereGeometry(0.2, 12, 10);
  const capGeo = new THREE.ConeGeometry(0.26, 0.26, 10);
  const finialGeo = new THREE.SphereGeometry(0.05, 8, 6);
  for (const s of [-1, 1]) {
    const x = 6.75 * s;
    const y0 = arcTop(x) + 0.26;
    const base = new THREE.Mesh(baseGeo, stoneDark); base.position.set(x, y0 + 0.14, 0); group.add(base);
    const pole = new THREE.Mesh(poleGeo, iron); pole.position.set(x, y0 + 0.28 + 1.15, 0); group.add(pole);
    const collar = new THREE.Mesh(collarGeo, iron);
    collar.position.set(x, y0 + 2.52, 0); collar.rotation.x = Math.PI / 2; group.add(collar);
    const globe = new THREE.Mesh(globeGeo, lampGlass); globe.position.set(x, y0 + 2.75, 0); group.add(globe);
    const cap = new THREE.Mesh(capGeo, iron); cap.position.set(x, y0 + 2.98, 0); group.add(cap);
    const fin = new THREE.Mesh(finialGeo, iron); fin.position.set(x, y0 + 3.14, 0); group.add(fin);
  }

  return group;
}