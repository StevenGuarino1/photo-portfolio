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
    // You start outside, just out of the main doors, with the road ahead and
    // the truck on the forecourt (Steven, 2026-11-30: "spawn me outside
    // already"; before that it was the lobby, and before that the
    // lighthouse gallery). The lobby is still built first: it's the hub,
    // and you see into it back through the doors.
    const out = regions.outside;
    buildRegion(out);
    const sp = out.def.spawn;
    const w = out.toWorld(sp.x, sp.z);
    me.x = w.x;
    me.z = w.z;
    me.yaw = sp.yaw + out.rot;
    me.pitch = sp.pitch ?? 0;
    me.y = out.api.floor ? out.api.floor(sp.x, sp.z) : 0;
    enter(out, { quiet: true });
    syncMenu();
    renderer.setAnimationLoop(frame);
  }
