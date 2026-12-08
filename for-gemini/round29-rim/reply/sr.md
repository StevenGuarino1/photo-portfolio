FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
      {
        const WALL = 300, yF = C.lipY - WALL;
        C.hullWall = WALL;
        add(new THREE.Mesh(new THREE.CylinderGeometry(C.RG, C.RG, WALL - 6 * S, 360, 1, true).translate(0, C.lipY - 6 * S - (WALL - 6 * S) / 2, 0), hullM), 0);
        add(new THREE.Mesh(new THREE.CylinderGeometry(rJ, C.RG, yJ - yF, 360, 1, true).translate(0, (yJ + yF) / 2, 0), hullM), 0);
      }
      const lightsTex = canvasTex(1024, 16, (g, w, h) => {
        const r = rng(903);
        g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 8) if (r() < 0.55) { const v = 170 + r() * 85; g.fillStyle = `rgb(${v},${v * 0.93},${v * 0.8})`; g.fillRect(x, 5, 5, 6); }
      });
      lightsTex.repeat.set(20, 1); // was 12 at R 1500
      const ringM = hullSkin(farLayer(new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.3, metalness: 0.85 }), "cityRing", kU), "cityRingSkin");
      const bandM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffffff, map: lightsTex }), "cityBand", kU);
      for (const [rr, y, hh] of [[C.RG + 22 * S, C.lipY - 8 * S, 26 * S], [C.RG + 6 * S, C.lipY - 58 * S, 18 * S]]) {
        add(new THREE.Mesh(new THREE.CylinderGeometry(rr, rr - 6 * S, hh, 360, 1, true), ringM), 0).position.y = y;
        add(new THREE.Mesh(new THREE.CylinderGeometry(rr + 0.6 * S, rr - 5.4 * S, hh * 0.35, 360, 1, true), bandM), 0).position.y = y;
        const lip = new THREE.Mesh(new THREE.RingGeometry(C.RG - 2, rr, 360).rotateX(-Math.PI / 2), ringM);
        add(lip, 0).position.y = y + hh / 2;
      }
      C.bandM = bandM;
=======
      {
        const WALL = 200, yF = C.lipY - WALL;
        C.hullWall = WALL;
        // (Round 29) The rim wall + industry/cooling band replace the old 300 m hull wall & outer rings;
        // keep only the hull skirt from lipY - 200 inward to the old cone at r 1350.
        add(new THREE.Mesh(new THREE.CylinderGeometry(rJ, C.RG, yJ - yF, 360, 1, true).translate(0, (yJ + yF) / 2, 0), hullM), 0);
      }
      C.rim = buildRim({ C, root, add, farLayer, kU, cityU, toXZ, D, P });
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
        C.lampM.color.setRGB(1, 0.89, 0.69).multiplyScalar(0.25 + nightK * 2.5);
        C.bandM.color.setScalar(0.5 + nightK * 1.1);
        C.skyWell.update(t, nightK, d);
=======
        C.lampM.color.setRGB(1, 0.89, 0.69).multiplyScalar(0.25 + nightK * 2.5);
        C.rim?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z);
        C.skyWell.update(t, nightK, d);
>>>>>>> REPLACE
