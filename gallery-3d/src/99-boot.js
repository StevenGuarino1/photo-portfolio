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
    // You start in the lobby at its entrance end, facing down the hall to the
    // main doors outside (Steven, 2026-11-30; it used to start on the
    // lighthouse gallery).
    syncMenu();
    renderer.setAnimationLoop(frame);
  }
