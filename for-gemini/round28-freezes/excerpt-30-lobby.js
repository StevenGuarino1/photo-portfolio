// ===== 30-lobby.js lines 1675-1683: where the sky city is built at startup =====
    // ---------- Sky City (lifted to CITY_ALT; in ?island=1 brought 4.2 km across the sky) ----------
    // (Claude, 12-06, Steven: "do whatever you think is better") Gemini's road-network city is
    // the default now (real streets, same landmarks); ?city=classic brings the grid city back.
    // 2026-12-08: the classic grid city (33-skycity.js) is retired to gallery-3d/retired/.
    const skyCity = buildSkyCityG({ R, farLayer, hzHeight });
    {
      const C = skyCity.C;
      if (ISLAND) {
        // Keep the exact same bearing west from the lookout so C.D / C.P stay identical!
// ===== 30-lobby.js lines 2829-2834: pad + car stub =====
    const inHall = (x, z) => Math.abs(x) < W && z > Z0 && z < LEN;
    const onDeck = (x, z) => x > DECK.x0 - 0.3 && x < DECK.x1 && z > DECK.z0 - 0.3 && z < DECK.z1 + 0.3;
    const PAD = buildCityPadG({ R, SURF, skyCity, walls });
    // 2026-12-08 (Steven): no cars in this world (e-bikes and carts later). The city car + Rapier physics are
    // retired to gallery-3d/retired/34g-citycar-gemini.js; this stub keeps the lander/HUD code paths unchanged.
    const car = { st: { driving: false, near: false, view: 0 }, label: "", update() {}, board() {}, reset() {}, drive() { return false; }, view() { return null; } };
// ===== 30-lobby.js lines 3640-3680: per-frame updates (car stub, sky city) =====
      earthU.uDark.value = N.dark;
      cloudDeck.visible = hiCloudK > 0.004;
      cloudDeck.userData.renderOffscreen?.();
      groundDetail.visible = alt < 6500;
      horizon.visible = alt < 6200;

      skyLight.color.copy(look.zen).lerp(look.hor, 0.4);
      skyLight.intensity = (2.6 * smooth(e, -0.05, 0.25) + 1.4 * moonVis) * (1 - darkHere * 0.5);
      const lampK = Math.max(night, darkHere * 0.6, smooth(-e, -0.12, 0.05) * 0.8);
      const you = R.player;
      lamps.forEach((l, k) => { l.intensity = 7 * lampK; l.position.set(k < 2 ? -2.5 : 2.5, H - 1.4, clamp(Math.round(you.z / 7) * 7 + (k % 2 ? 4 : -3), 2, LEN - 2)); });
      poolMat.opacity = 0.08 + 0.32 * lampK; stripMat.color.setRGB(1, 0.72, 0.47).multiplyScalar(0.06 + 1.6 * lampK); washMat.opacity = 0.55 * lampK;
      fire.update(t, lampK, clamp(rainHere, 0, 1));
      dock.update(t, lampK, N.wind);
      dragon.update(t, dt, lampK);
      cityHaze?.update(t, sd, L.sun, look.hor, lampK);
      islandFx?.update(t);
      lander.pose(t, dt);
      car.update(t, dt, here === R.reg);
      {
        const ls = lander.st, atLadder = lander.ladder(), was = ls.near;
        ls.near = !ls.flying && here === R.reg && Math.hypot(me.x - atLadder.x, me.z - atLadder.z) < 3.2 && Math.abs(me.y - ls.pos.y) < 2.5;
        if (ls.near && !was) toast("Lander", TOUCH ? "Tap Climb in" : "Press F to climb the ladder in");
        const label = ls.flying || ls.near ? lander.label() : car.label;
        if (here === R.reg && (roomActionBtn.hidden !== !label || (label && roomActionBtn.textContent !== label))) { roomActionBtn.hidden = !label; if (label) roomActionBtn.textContent = label; }
        lander.hud(ls.flying && ls.climb <= 0 && ls.seated && here === R.reg && (lander.isWedge || ls.view === 1));
        const onPad = ls.flying && ls.grounded && Math.hypot(ls.pos.x - PAD.x, ls.pos.z - PAD.z) < PAD.half + 2 && Math.abs(ls.pos.y - PAD.y) < 3;
        if (onPad && !ls.welcomed) { ls.welcomed = true; toast("Sky City", "Welcome. F to climb out; the bridge leads through the Gate, the red car is parked at the foot of the ramp"); }
        if (!onPad && Math.hypot(ls.pos.x - PAD.x, ls.pos.z - PAD.z) > 400) ls.welcomed = false;
        const padD = Math.hypot(ls.pos.x - PAD.x, ls.pos.y - PAD.y, ls.pos.z - PAD.z);
        PAD.approach(ls.flying ? Math.max(0, Math.min(1, (650 - padD) / 450)) : 0, onPad);
      }
      lightDirV.copy(sun.position).sub(CENTER).normalize();
      skyCity.update(t, lampK, lightDirV);
      updateWaypoints(t, lampK, !!isHere && running && !menuOpen);

      if (Q.shadow) {
        const inCity = skyCity.near;
        if (inCity !== sunCity) {
          sunCity = inCity;
          const s = inCity ? (Q.ultra ? 520 : 380) : (Q.ultra ? 92 : 64);
