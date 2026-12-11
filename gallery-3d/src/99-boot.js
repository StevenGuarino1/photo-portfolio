  // ---------- Start ----------

  fitCamera();
  placeRooms();
  buildRegion(regions.lobby);
  {
    const s = ROOMS.lobby.spawn;
    me.x = s.x;
    me.z = s.z;
    me.yaw = s.yaw;
    me.pitch = s.pitch;
  }
  enter(regions.lobby, { quiet: true });
  if (EMBED) {
    // Opened from the site: no title screen; wait in the lobby, facing the
    // window, until the site hands over (95-site.js). Nothing is drawn till
    // then: the frame may sit loaded and unseen for a long while.
    titleEl.hidden = true;
    syncMenu();
    parent.postMessage({ type: "gallery:ready" }, "*");
  } else {
    // On its own, the lobby's window shows a sketch of the site instead.
    siteSketch().then((snap) => SITE.paint(snap));
    // You start in the sky city, on its avenue, looking in (Steven,
    // 2026-12-03: "start me over there so I can see it"; before that by the
    // lander, the lookout, outside by the truck, the lobby, the lighthouse).
    const lob = regions.lobby;
    // ?island=1 starts on the gallery deck; ?skycity=1 / ?torus=0 / ?spawn=* starts in Sky City;
    // otherwise spawn inside the Stanford Torus (Meridian Town Waterfront).
    const wantSkyCity = /[?&](skycity=1|torus=0|spawn=)/.test(location.search);
    const sp = /[?&]island=1/.test(location.search)
      ? lob.def.spots.deck
      : (!wantSkyCity && lob.api.torusStart) ? lob.api.torusStart : (lob.api.cityStart ?? lob.def.spots.lander);
    const w = lob.toWorld(sp.x, sp.z);
    me.x = w.x;
    me.z = w.z;
    me.yaw = sp.yaw + lob.rot;
    me.pitch = sp.pitch ?? 0;
    const l = lob.toLocal(me.x, me.z);
    me.y = lob.api.floor ? lob.api.floor(l.x, l.z, sp.y ?? 0) : 0;
    placeCamera(0);
    zoneLights();
    syncMenu();
    WARMUP.start(regions.lobby);
    CLOUDS.preload();
    renderer.setAnimationLoop(frame);
  }
