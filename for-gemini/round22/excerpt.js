// ===== 31-world.js lines 73-79 (sun path) =====
    const sunDir = new THREE.Vector3();
    function sunAt(tod) {
      const th = ((tod - 6) / 12) * Math.PI;
      const tilt = 0.62;
      return sunDir.set(Math.cos(th), Math.sin(th) * Math.cos(tilt), -Math.sin(th) * Math.sin(tilt)).normalize();
    }
    const moonDir = new THREE.Vector3(-0.22, 0.86, 0.46).normalize();

// ===== 31-world.js lines 95-121 (sky uniforms) =====
    const skyU = {
      sunDir: { value: new THREE.Vector3(0, 1, 0) },
      moonDir: { value: moonDir },
      zen: { value: new THREE.Color() },
      hor: { value: new THREE.Color() },
      gnd: { value: new THREE.Color() },
      sunCol: { value: new THREE.Color() },
      sunVis: { value: 1 },
      moonVis: { value: 0 },
      stars: { value: 0 },
      aurora: { value: 0 },
      rainbow: { value: 0 },
      cover: { value: 0.1 },
      sheet: { value: 1 },
      dark: { value: 0 },
      cloudOff: { value: new THREE.Vector2() },
      hue: { value: 0 },
      scatter: { value: 1 },
      scatterGain: { value: 0.12 },
      sRay: { value: 3 },
      sTurb: { value: 2 },
      sPow: { value: 1 },
      time: U.time,
      flash: U.flash,
      alt: U.alt,
      weatherHere: { value: 1 }, // 1 below clouds, 0 in the clear stratosphere
    };

// ===== 31-world.js lines 247-300 (stars, Milky Way, meteors - inside the sky fragment shader; d = view direction, time, stars, space, hLimb, coverUp, alt are in scope) =====
          // --- Stars, Milky Way & Moon (emerge in dark zenith even by day above ~12 km!) ---
          float skyMask = smoothstep(-0.015, 0.1, hLimb);
          float hiStars = space * 0.55 * smoothstep(0.16, 0.68, hLimb);
          float starAmt = max(stars * (1.0 - coverUp * 0.95), hiStars);
          if (starAmt > 0.002) {
            vec3 acc = vec3(0.0);
            vec3 sd = rotAxis(d, normalize(vec3(0.0, 0.8, 0.6)), time * 0.004);
            float wave = 0.72 + 0.28 * sin(time * 0.5 - dot(sd, normalize(vec3(1.0, 0.2, 0.4))) * 9.0);
            for (int L = 0; L < 2; L++) {
              float sc = L == 0 ? 160.0 : 330.0;
              vec3 p = sd * sc;
              vec3 c = floor(p);
              float r = hash3(c + float(L) * 17.0);
              vec3 off = vec3(hash3(c + 1.3), hash3(c + 2.7), hash3(c + 5.1)) - 0.5;
              float dd = length(fract(p) - 0.5 - off * 0.5);
              float tw = (0.65 + 0.35 * sin(time * (1.5 + r * 9.0) + r * 60.0)) * wave;
              float s = step(L == 0 ? 0.993 : 0.985, r) * (1.0 - smoothstep(0.0, 0.28, dd)) * tw;
              vec3 tint = mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.86, 0.7), hash3(c + 9.0));
              tint = mix(tint, hueShift(vec3(1.0, 0.45, 0.75), time * 0.06 + hash3(c + 6.0) * 6.28), 0.4);
              acc += tint * s * (L == 0 ? 3.5 : 1.3) * (0.5 + pow(hash3(c + 4.0), 3.0) * 3.0);
            }
            vec3 mwN = normalize(vec3(0.42, 0.3, 0.86));
            float off = dot(sd, mwN);
            float band = exp(-off * off / 0.022);
            float dust = fbm3(sd * 7.0 + 3.0);
            float lanes = smoothstep(0.38, 0.62, fbm3(sd * 13.0));
            vec3 mw = mix(vec3(0.45, 0.5, 0.8), vec3(0.95, 0.8, 0.65), dust) * band * (0.3 + 0.9 * dust) * (0.35 + 0.65 * lanes);
            vec3 p3 = sd * 620.0;
            float r3 = hash3(floor(p3));
            acc += vec3(0.8, 0.85, 1.0) * step(0.97, r3) * band * (1.0 - smoothstep(0.0, 0.3, length(fract(p3) - 0.5))) * 0.9;
            for (int k = 0; k < 2; k++) {
              float P = 7.0 + float(k) * 4.3;
              float tk = time + float(k) * 3.7;
              float cyc = floor(tk / P);
              float ph = tk - cyc * P;
              float dur = 0.8 + hash3(vec3(cyc, float(k), 8.0)) * 0.6;
              if (ph < dur && hash3(vec3(cyc, float(k), 7.0)) < 0.7) {
                vec3 s0 = normalize(vec3(hash3(vec3(cyc, float(k), 1.0)) - 0.5, 0.45 + hash3(vec3(cyc, float(k), 2.0)) * 0.6, hash3(vec3(cyc, float(k), 3.0)) - 0.5));
                vec3 rnd = normalize(vec3(hash3(vec3(cyc, float(k), 4.0)) - 0.5, -0.4, hash3(vec3(cyc, float(k), 6.0)) - 0.5));
                vec3 dirT = normalize(rnd - s0 * dot(rnd, s0));
                vec3 nrm = normalize(cross(s0, dirT));
                float u = ph / dur;
                float headA = u * 0.4;
                float a = atan(dot(d, dirT), dot(d, s0));
                float tail = 0.13;
                float inSeg = step(headA - tail, a) * step(a, headA) * step(0.0, dot(d, s0));
                float along = clamp((a - (headA - tail)) / tail, 0.0, 1.0);
                float off2 = abs(dot(d, nrm));
                float streak = inSeg * along * along * (1.0 - smoothstep(0.0003, 0.0014, off2));
                acc += vec3(1.0, 0.94, 0.82) * streak * sin(u * 3.14159) * 6.0;
              }
            }
            col += (acc * starAmt + mw * 0.22 * stars * (1.0 - coverUp * 0.95)) * skyMask;
          }

// ===== 30-lobby.js lines 317-321 (sky sphere, radius 100, follows the camera) =====
    // ---------- Sky and light ----------
    const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), WX.skyMat);
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), WX.skyMat));

// ===== 30-lobby.js lines 3468-3476 (per frame: time of day -> sky uniforms) =====
      const sd = WX.sunAt(todNow), e = sd.y, L = WX.lookAt(e);
      const coverHere = N.cover * weatherHere, darkHere = N.dark * weatherHere, rainHere = N.rain * weatherHere;
      look.zen.copy(L.zen); look.hor.copy(L.hor); look.gnd.copy(L.gnd);
      weatherGrey(look.zen, coverHere, darkHere); weatherGrey(look.hor, coverHere, darkHere); weatherGrey(look.gnd, coverHere * 0.5, darkHere * 0.6);
      const night = smooth(-e, -0.02, 0.22), moonVis = smooth(-e, 0.0, 0.14);
      const S = WX.skyU;
      S.sunDir.value.copy(sd); S.zen.value.copy(look.zen); S.hor.value.copy(look.hor); S.gnd.value.copy(look.gnd); S.sunCol.value.copy(L.sun);
      S.sunVis.value = smooth(e, -0.04, 0.02); S.moonVis.value = moonVis; S.stars.value = L.stars; S.aurora.value = 0;
      rainMem = Math.max(rainMem * Math.exp(-dt / 55), rainHere);
