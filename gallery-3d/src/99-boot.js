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
    // You start on the lookout, out over the cliff with the valley and the
    // ranges ahead (Steven, 2026-12-03: "spawn me at the lookout"; before
    // that it was outside by the truck, the lobby, and the lighthouse).
    const lob = regions.lobby;
    const sp = lob.def.spots.lookout;
    const w = lob.toWorld(sp.x, sp.z);
    me.x = w.x;
    me.z = w.z;
    me.yaw = sp.yaw + lob.rot;
    me.pitch = sp.pitch ?? 0;
    const l = lob.toLocal(me.x, me.z);
    me.y = lob.api.floor ? lob.api.floor(l.x, l.z, sp.y ?? 0) : 0;
    syncMenu();
    renderer.setAnimationLoop(frame);
  }
