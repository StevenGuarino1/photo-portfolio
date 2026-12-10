  // ============================================================================
  // 1. RIM-HOME WALL SHADER + GEOMETRY (Far + Mid with 3D Sky Streets & Plazas)
  // ============================================================================
  const homesNew = !(typeof location !== "undefined" && /(?:[?&])homes=0(?:&|$)/.test(location.search));

  // Build 8x4 home interior + clutter atlas (2048x1024 albedo, 1024x512 linear screen/LED mask)
  function buildHomeAtlases() {
    const W = 2048, H = 1024, cw = 256, ch = 256;
    const cCol = document.createElement("canvas");
    cCol.width = W; cCol.height = H;
    const ctx = cCol.getContext("2d");
    ctx.clearRect(0, 0, W, H);

    const cMask = document.createElement("canvas");
    cMask.width = W >> 1; cMask.height = H >> 1;
    const mctx = cMask.getContext("2d");
    mctx.fillStyle = "#000000";
    mctx.fillRect(0, 0, cMask.width, cMask.height);
    // Operate mask in identical 2048x1024 logical coordinates (0.5x scale)
    mctx.scale(0.5, 0.5);

    const wood  = "#7b5636";
    const woodD = "#543822";
    const woodL = "#a67d54";
    const dark  = "#2d3036";
    const charc = "#3f434a";
    const soft  = "#9c9386";
    const cream = "#ddd4c4";
    const stone = "#c4bbb0";
    const leaf  = "#2f6432";
    const leafM = "#447e3c";
    const leafL = "#629b4a";
    const shade = "#efe5ce";
    const terra = "#b86848";
    const teal  = "#3e787c";
    const rust  = "#b24c3e";
    const och   = "#cc9a42";
    const slate = "#52687e";
    const fl = 242;

    const cellOrigin = (idx) => ({ ox: (idx % 8) * cw, oy: Math.floor(idx / 8) * ch });

    const maskRect = (ox, oy, x, y, w, h, col) => {
      mctx.fillStyle = col;
      mctx.fillRect(ox + x, oy + y, w, h);
    };

    const maskGlowCircle = (ox, oy, cx, cy, r, col) => {
      const g = mctx.createRadialGradient(ox + cx, oy + cy, r * 0.1, ox + cx, oy + cy, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(ox + cx, oy + cy, r, 0, PI2);
      mctx.fill();
    };

    const drawPlant = (ox, oy, px, py, sc = 1, potCol = terra) => {
      ctx.fillStyle = potCol;
      ctx.fillRect(ox + px - 13 * sc, oy + py - 24 * sc, 26 * sc, 24 * sc);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + px - 15 * sc, oy + py - 26 * sc, 30 * sc, 5 * sc);
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.arc(ox + px, oy + py - 44 * sc, 19 * sc, 0, PI2);
      ctx.arc(ox + px - 13 * sc, oy + py - 35 * sc, 14 * sc, 0, PI2);
      ctx.arc(ox + px + 14 * sc, oy + py - 36 * sc, 14 * sc, 0, PI2);
      ctx.fill();
      ctx.fillStyle = leafM;
      ctx.beginPath();
      ctx.arc(ox + px - 5 * sc, oy + py - 51 * sc, 12 * sc, 0, PI2);
      ctx.arc(ox + px + 10 * sc, oy + py - 48 * sc, 11 * sc, 0, PI2);
      ctx.fill();
      ctx.fillStyle = leafL;
      ctx.beginPath();
      ctx.arc(ox + px + 3 * sc, oy + py - 54 * sc, 8 * sc, 0, PI2);
      ctx.fill();
    };

    const drawHangingPlant = (ox, oy, px, topY, len, sc = 1) => {
      ctx.strokeStyle = cream;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox + px, oy + topY);
      ctx.lineTo(ox + px, oy + topY + len);
      ctx.stroke();
      ctx.fillStyle = terra;
      ctx.fillRect(ox + px - 12 * sc, oy + topY + len, 24 * sc, 15 * sc);
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.arc(ox + px, oy + topY + len, 14 * sc, Math.PI, 0);
      ctx.fill();
      for (let v = -2; v <= 2; v++) {
        const vx = px + v * 6 * sc;
        const vLen = (24 + ((Math.abs(v) * 13 + px) % 28)) * sc;
        ctx.strokeStyle = v & 1 ? leafM : leaf;
        ctx.lineWidth = 3 * sc;
        ctx.beginPath();
        ctx.moveTo(ox + vx, oy + topY + len + 4);
        ctx.quadraticCurveTo(ox + vx + v * 4, oy + topY + len + vLen * 0.5, ox + vx + v * 2, oy + topY + len + vLen);
        ctx.stroke();
      }
    };

    const drawFrame = (ox, oy, x, y, w, h, artA, artB) => {
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + x, oy + y, w, h);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + x + 4, oy + y + 4, w - 8, h - 8);
      ctx.fillStyle = artA;
      ctx.fillRect(ox + x + 8, oy + y + 8, w - 16, h - 16);
      ctx.fillStyle = artB;
      ctx.beginPath();
      ctx.arc(ox + x + w * 0.56, oy + y + h * 0.46, Math.min(w, h) * 0.22, 0, PI2);
      ctx.fill();
    };

    const drawBooks = (ox, oy, x, y, w, h, seed) => {
      const cols = [rust, teal, och, slate, "#7d546a", "#4e7a56", cream, "#b86f46", dark];
      let cx = x;
      let k = seed;
      while (cx < x + w - 5) {
        k = (k * 37 + 17) & 255;
        const bw = 4 + (k % 6);
        const bh = Math.max(8, Math.floor(h * (0.68 + ((k >> 3) % 4) * 0.09)));
        ctx.fillStyle = cols[k % cols.length];
        ctx.fillRect(ox + cx, oy + y + h - bh, Math.min(bw, x + w - cx), bh);
        cx += bw + 1;
      }
    };

    // Animated screen rectangle: dark sleek bezel in albedo, R=screen mask & B=scene luminance texture in mask
    const drawScreen = (ox, oy, x, y, w, h, bezel = 4) => {
      ctx.fillStyle = "#161920";
      ctx.fillRect(ox + x - bezel, oy + y - bezel, w + bezel * 2, h + bezel * 2);
      // Subtle daytime glossy dark screen gradient so it reads as a giant screen even when off
      const sg = ctx.createLinearGradient(ox + x, oy + y, ox + x + w, oy + y + h);
      sg.addColorStop(0.0, "#242c38");
      sg.addColorStop(0.5, "#19202b");
      sg.addColorStop(1.0, "#2a3545");
      ctx.fillStyle = sg;
      ctx.fillRect(ox + x, oy + y, w, h);
      // Mask: R = 255 (animated screen), B = layered scene pattern for close-up picture depth
      const mg = mctx.createLinearGradient(ox + x, oy + y, ox + x, oy + y + h);
      mg.addColorStop(0.0, "rgb(255,0,220)");
      mg.addColorStop(0.52, "rgb(255,0,255)");
      mg.addColorStop(0.56, "rgb(255,0,150)");
      mg.addColorStop(1.0, "rgb(255,0,195)");
      mctx.fillStyle = mg;
      mctx.fillRect(ox + x, oy + y, w, h);
      // Subtle cinematic frame highlight blobs inside B channel
      mctx.fillStyle = "rgb(255,0,255)";
      mctx.fillRect(ox + x + w * 0.14, oy + y + h * 0.18, w * 0.28, h * 0.34);
      mctx.fillStyle = "rgb(255,0,120)";
      mctx.fillRect(ox + x + w * 0.56, oy + y + h * 0.32, w * 0.24, h * 0.42);
    };

    const drawGuitar = (ox, oy, gx, gy, bodyCol, pickCol, tilt) => {
      ctx.save();
      ctx.translate(ox + gx, oy + gy);
      ctx.rotate(tilt);
      // Neck & headstock
      ctx.fillStyle = woodL;
      ctx.fillRect(-3.5, -44, 7, 46);
      ctx.fillStyle = woodD;
      ctx.fillRect(-5.5, -54, 11, 13);
      // Upper & lower bouts
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(0, 6, 13, 12, 0, 0, PI2);
      ctx.ellipse(0, 22, 17, 15, 0, 0, PI2);
      ctx.fill();
      ctx.fillStyle = pickCol;
      ctx.beginPath();
      ctx.arc(0, 12, 5.5, 0, PI2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(-7, 24, 14, 4);
      ctx.restore();
    };

    // ==================== ROW 0: 8 REDRAWN HOME BASICS (0..7) ====================

    // Cell 0: Home office / study (desk, lamp, chair, shelves, framed art, plant)
    {
      const { ox, oy } = cellOrigin(0);
      drawFrame(ox, oy, 38, 44, 52, 38, slate, och);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 104, oy + 76, 86, 6);
      drawBooks(ox, oy, 108, 52, 78, 24, 3);
      // Desk + drawer unit
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 28, oy + fl - 68, 154, 10);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 34, oy + fl - 58, 34, 58);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 42, oy + fl - 46, 18, 3);
      ctx.fillRect(ox + 42, oy + fl - 26, 18, 3);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 168, oy + fl - 58, 8, 58);
      // Laptop / monitor + desk lamp
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 84, oy + fl - 102, 46, 28);
      ctx.fillRect(ox + 103, oy + fl - 74, 8, 6);
      ctx.fillStyle = slate;
      ctx.fillRect(ox + 88, oy + fl - 98, 38, 20);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 40, oy + fl - 94, 20, 11);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 48, oy + fl - 83, 4, 15);
      maskGlowCircle(ox, oy, 50, fl - 88, 16, "rgb(0,180,0)");
      // Ergonomic chair
      ctx.fillStyle = charc;
      ctx.fillRect(ox + 124, oy + fl - 86, 30, 42);
      ctx.fillRect(ox + 136, oy + fl - 44, 6, 44);
      ctx.fillRect(ox + 120, oy + fl - 6, 38, 6);
      drawPlant(ox, oy, 214, fl, 1.15);
    }

    // Cell 1: Cozy living room (plush sofa, pillows, coffee table, arched floor lamp, gallery wall)
    {
      const { ox, oy } = cellOrigin(1);
      drawFrame(ox, oy, 68, 52, 46, 54, teal, cream);
      drawFrame(ox, oy, 122, 58, 56, 44, rust, och);
      // Floor lamp
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 32, oy + fl - 156, 4, 156);
      ctx.fillRect(ox + 20, oy + fl - 6, 28, 6);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 18, oy + fl - 180, 32, 26);
      maskGlowCircle(ox, oy, 34, fl - 166, 24, "rgb(0,220,0)");
      // Deep cushioned sofa
      ctx.fillStyle = slate;
      ctx.fillRect(ox + 60, oy + fl - 70, 148, 48);
      ctx.fillRect(ox + 52, oy + fl - 56, 16, 42);
      ctx.fillRect(ox + 200, oy + fl - 56, 16, 42);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 72, oy + fl - 64, 24, 20);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 168, oy + fl - 64, 24, 20);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 64, oy + fl - 22, 140, 10);
      ctx.fillRect(ox + 68, oy + fl - 12, 8, 12);
      ctx.fillRect(ox + 190, oy + fl - 12, 8, 12);
      // Coffee table + mug
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 94, oy + fl - 32, 80, 8);
      ctx.fillRect(ox + 102, oy + fl - 24, 6, 24);
      ctx.fillRect(ox + 160, oy + fl - 24, 6, 24);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 118, oy + fl - 40, 10, 8);
      drawPlant(ox, oy, 224, fl, 0.9, stone);
    }

    // Cell 2: Sideboard / credenza + round mirror + trailing plants + pendant
    {
      const { ox, oy } = cellOrigin(2);
      // Pendant orb
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 112, oy + 12, 3, 46);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(ox + 113, oy + 66, 14, 0, PI2);
      ctx.fill();
      maskGlowCircle(ox, oy, 113, 66, 22, "rgb(0,220,0)");
      // Round mirror
      ctx.fillStyle = och;
      ctx.beginPath();
      ctx.arc(ox + 112, oy + 124, 30, 0, PI2);
      ctx.fill();
      ctx.fillStyle = "#b5c4cc";
      ctx.beginPath();
      ctx.arc(ox + 112, oy + 124, 25, 0, PI2);
      ctx.fill();
      // Mid-century credenza
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 34, oy + fl - 74, 150, 48);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 40, oy + fl - 68, 42, 36);
      ctx.fillRect(ox + 88, oy + fl - 68, 42, 36);
      ctx.fillRect(ox + 136, oy + fl - 68, 42, 36);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 44, oy + fl - 26, 7, 26);
      ctx.fillRect(ox + 168, oy + fl - 26, 7, 26);
      drawBooks(ox, oy, 46, fl - 94, 48, 20, 11);
      drawPlant(ox, oy, 212, fl, 1.35);
      drawHangingPlant(ox, oy, 46, 12, 36, 0.95);
    }

    // Cell 3: Family dining room (long table, 4 chairs, linear pendant light bar)
    {
      const { ox, oy } = cellOrigin(3);
      // Linear pendant light bar
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 74, oy + 12, 3, 56);
      ctx.fillRect(ox + 178, oy + 12, 3, 56);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 58, oy + 66, 140, 12);
      maskRect(ox, oy, 62, 68, 132, 10, "rgb(0,220,0)");
      drawFrame(ox, oy, 90, 96, 76, 46, och, rust);
      // Back chairs
      ctx.fillStyle = charc;
      for (const cx of [64, 108, 152]) {
        ctx.fillRect(ox + cx, oy + fl - 84, 28, 38);
        ctx.fillRect(ox + cx + 10, oy + fl - 46, 6, 46);
      }
      // Long wood dining table + fruit bowl
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 34, oy + fl - 60, 184, 11);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 48, oy + fl - 49, 10, 49);
      ctx.fillRect(ox + 194, oy + fl - 49, 10, 49);
      ctx.fillStyle = terra;
      ctx.beginPath();
      ctx.arc(ox + 126, oy + fl - 64, 12, 0, Math.PI);
      ctx.fill();
      drawPlant(ox, oy, 228, fl, 0.95);
    }

    // Cell 4: Master bedroom (wide platform bed, headboard, pillows, twin bedside lamps)
    {
      const { ox, oy } = cellOrigin(4);
      drawFrame(ox, oy, 82, 46, 92, 48, slate, cream);
      // Tall wooden headboard
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 52, oy + fl - 102, 152, 54);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 56, oy + fl - 96, 144, 6);
      // Pillows & layered duvet
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 64, oy + fl - 68, 56, 20);
      ctx.fillRect(ox + 136, oy + fl - 68, 56, 20);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 48, oy + fl - 52, 160, 28);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 48, oy + fl - 32, 160, 10);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 44, oy + fl - 24, 168, 12);
      ctx.fillRect(ox + 52, oy + fl - 12, 8, 12);
      ctx.fillRect(ox + 196, oy + fl - 12, 8, 12);
      // Twin nightstands + glowing warm lamps
      for (const nx of [18, 212]) {
        ctx.fillStyle = wood;
        ctx.fillRect(ox + nx, oy + fl - 42, 26, 42);
        ctx.fillStyle = shade;
        ctx.fillRect(ox + nx + 3, oy + fl - 70, 20, 20);
        ctx.fillStyle = dark;
        ctx.fillRect(ox + nx + 11, oy + fl - 50, 4, 8);
        maskGlowCircle(ox, oy, nx + 13, fl - 60, 18, "rgb(0,210,0)");
      }
    }

    // Cell 5: Breakfast nook / bistro corner (round table, 2 chairs, dome pendant, tall ficus)
    {
      const { ox, oy } = cellOrigin(5);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 114, oy + 12, 3, 66);
      ctx.fillStyle = och;
      ctx.beginPath();
      ctx.arc(ox + 115, oy + 86, 24, Math.PI, 0);
      ctx.fill();
      maskGlowCircle(ox, oy, 115, 88, 24, "rgb(0,220,0)");
      // Two spindle chairs
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 36, oy + fl - 84, 10, 84);
      ctx.fillRect(ox + 36, oy + fl - 42, 34, 8);
      ctx.fillRect(ox + 62, oy + fl - 42, 8, 42);
      ctx.fillRect(ox + 182, oy + fl - 84, 10, 84);
      ctx.fillRect(ox + 158, oy + fl - 42, 34, 8);
      ctx.fillRect(ox + 158, oy + fl - 42, 8, 42);
      // Round pedestal table
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 72, oy + fl - 62, 86, 10);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 111, oy + fl - 52, 8, 52);
      ctx.fillRect(ox + 90, oy + fl - 7, 50, 7);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 98, oy + fl - 72, 10, 10);
      ctx.fillRect(ox + 126, oy + fl - 70, 9, 8);
      drawPlant(ox, oy, 224, fl, 1.35);
    }

    // Cell 6: Cozy reading armchair corner (oversized armchair, ottoman, floor lamp, tall palm)
    {
      const { ox, oy } = cellOrigin(6);
      drawFrame(ox, oy, 54, 48, 42, 54, leafM, cream);
      drawFrame(ox, oy, 104, 48, 42, 54, leaf, cream);
      // Floor reading lamp
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 28, oy + fl - 144, 4, 144);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 18, oy + fl - 166, 26, 22);
      maskGlowCircle(ox, oy, 31, fl - 154, 22, "rgb(0,210,0)");
      // Oversized armchair + ottoman
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 48, oy + fl - 82, 74, 58);
      ctx.fillRect(ox + 42, oy + fl - 58, 16, 40);
      ctx.fillRect(ox + 114, oy + fl - 58, 16, 40);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 62, oy + fl - 70, 26, 20);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 54, oy + fl - 24, 8, 24);
      ctx.fillRect(ox + 108, oy + fl - 24, 8, 24);
      // Side table + mug
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 142, oy + fl - 46, 36, 7);
      ctx.fillRect(ox + 157, oy + fl - 39, 6, 39);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 154, oy + fl - 56, 10, 10);
      drawPlant(ox, oy, 212, fl, 1.3, stone);
    }

    // Cell 7: Minimalist zen lounge (timber daybed, glowing paper lantern, wall scroll, bonsai)
    {
      const { ox, oy } = cellOrigin(7);
      // Paper lantern
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 126, oy + 12, 2, 34);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(ox + 127, oy + 66, 24, 0, PI2);
      ctx.fill();
      maskGlowCircle(ox, oy, 127, 66, 30, "rgb(0,220,0)");
      // Wall scroll
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 56, oy + 76, 42, 78);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 52, oy + 74, 50, 5);
      ctx.fillRect(ox + 52, oy + 152, 50, 5);
      ctx.fillStyle = charc;
      ctx.beginPath();
      ctx.arc(ox + 77, oy + 112, 12, 0, PI2);
      ctx.fill();
      // Low timber daybed + cushions
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 44, oy + fl - 46, 128, 16);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 48, oy + fl - 56, 26, 14);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 38, oy + fl - 30, 140, 10);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 48, oy + fl - 20, 8, 20);
      ctx.fillRect(ox + 160, oy + fl - 20, 8, 20);
      drawPlant(ox, oy, 212, fl, 1.15, dark);
    }

    // ==================== ROW 1: 8 NEW HOME-SPECIFIC CELLS (8..15) ====================

    // Cell 8: Kitchen with hanging pan rack (bold unmistakable overhead pan rack + copper pans + counter)
    {
      const { ox, oy } = cellOrigin(8);
      // Hanging iron pot rack + chains
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 58, oy + 12, 4, 34);
      ctx.fillRect(ox + 194, oy + 12, 4, 34);
      ctx.fillRect(ox + 40, oy + 44, 176, 11);
      // 5 bold hanging pans & pots (clear copper/steel silhouettes readable at 30 m!)
      const pans = [
        [60, 32, 14, "#c97442"],
        [92, 44, 16, "#9aa4ad"],
        [128, 36, 19, "#d4824a"],
        [164, 46, 15, "#8d98a2"],
        [194, 30, 13, "#c46d3c"],
      ];
      for (const [px, plen, pr, pcol] of pans) {
        ctx.fillStyle = dark;
        ctx.fillRect(ox + px - 2, oy + 55, 4, plen);
        ctx.fillStyle = pcol;
        ctx.beginPath();
        ctx.arc(ox + px, oy + 55 + plen + pr * 0.65, pr, 0, PI2);
        ctx.fill();
        ctx.fillStyle = "#ffe2c0";
        ctx.beginPath();
        ctx.arc(ox + px - pr * 0.28, oy + 55 + plen + pr * 0.4, pr * 0.28, 0, PI2);
        ctx.fill();
      }
      // Subtle tile backsplash & under-counter warm strip
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 22, oy + fl - 116, 212, 46);
      maskRect(ox, oy, 30, fl - 114, 196, 8, "rgb(0,175,0)");
      // Countertop, oven, cabinets & kettle
      ctx.fillStyle = stone;
      ctx.fillRect(ox + 18, oy + fl - 72, 220, 10);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 22, oy + fl - 62, 212, 62);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 94, oy + fl - 56, 68, 48);
      ctx.fillStyle = "#525a64";
      ctx.fillRect(ox + 102, oy + fl - 46, 52, 28);
      // Kettle & herb pot on counter
      ctx.fillStyle = rust;
      ctx.beginPath();
      ctx.arc(ox + 124, oy + fl - 80, 11, 0, PI2);
      ctx.fill();
      drawPlant(ox, oy, 48, fl - 72, 0.55);
      // Stools in foreground
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 44, oy + fl - 40, 26, 7);
      ctx.fillRect(ox + 184, oy + fl - 40, 26, 7);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 48, oy + fl - 33, 4, 33);
      ctx.fillRect(ox + 62, oy + fl - 33, 4, 33);
      ctx.fillRect(ox + 188, oy + fl - 33, 4, 33);
      ctx.fillRect(ox + 202, oy + fl - 33, 4, 33);
    }

    // Cell 9: Kids' room with bunk bed & toys (unmistakable tall bunk bed + ladder + bright toys)
    {
      const { ox, oy } = cellOrigin(9);
      // Colourful pennant bunting across ceiling
      const bCols = [rust, och, teal, "#e67e51", "#5a8ec4"];
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = bCols[i % bCols.length];
        const bx = 24 + i * 30;
        ctx.beginPath();
        ctx.moveTo(ox + bx, oy + 24);
        ctx.lineTo(ox + bx + 24, oy + 24);
        ctx.lineTo(ox + bx + 12, oy + 44);
        ctx.closePath();
        ctx.fill();
      }
      // Tall wooden bunk bed frame (bold silhouette!)
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 24, oy + fl - 178, 12, 178); // left post
      ctx.fillRect(ox + 166, oy + fl - 178, 12, 178); // right post
      // Top bunk mattress, bright quilt, pillow & safety rail
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 36, oy + fl - 152, 130, 24);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 40, oy + fl - 160, 34, 14);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 24, oy + fl - 130, 154, 12);
      ctx.fillRect(ox + 36, oy + fl - 168, 102, 7); // guard rail
      // Bottom bunk mattress, teal quilt & pillow
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 36, oy + fl - 60, 130, 24);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 40, oy + fl - 68, 34, 14);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 24, oy + fl - 36, 154, 12);
      // Prominent vertical ladder on right side of bunk bed
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 136, oy + fl - 156, 6, 156);
      ctx.fillRect(ox + 160, oy + fl - 156, 6, 156);
      for (let r = 0; r < 6; r++) {
        ctx.fillRect(ox + 136, oy + fl - 24 - r * 24, 30, 5);
      }
      // Toy chest + colourful stacked blocks + night-light
      ctx.fillStyle = och;
      ctx.fillRect(ox + 188, oy + fl - 44, 48, 44);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 194, oy + fl - 62, 16, 18);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 212, oy + fl - 60, 16, 16);
      ctx.fillStyle = "#f4c842";
      ctx.fillRect(ox + 202, oy + fl - 76, 15, 14);
      maskGlowCircle(ox, oy, 212, fl - 110, 16, "rgb(0,190,0)");
    }

    // Cell 10: Art studio with easel & canvases (unmistakable center A-frame easel + bright canvas)
    {
      const { ox, oy } = cellOrigin(10);
      // Track light overhead
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 56, oy + 20, 144, 6);
      maskGlowCircle(ox, oy, 128, 34, 24, "rgb(0,200,0)");
      // Stacked canvases leaning against left wall
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 22, oy + fl - 96, 46, 96);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 27, oy + fl - 90, 36, 84);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 38, oy + fl - 72, 42, 72);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 43, oy + fl - 67, 32, 62);
      // Big unmistakable wooden A-frame easel center-stage!
      ctx.strokeStyle = wood;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(ox + 128, oy + 42);
      ctx.lineTo(ox + 82, oy + fl);
      ctx.moveTo(ox + 128, oy + 42);
      ctx.lineTo(ox + 174, oy + fl);
      ctx.moveTo(ox + 128, oy + 42);
      ctx.lineTo(ox + 128, oy + fl - 10);
      ctx.stroke();
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 78, oy + fl - 84, 100, 10); // canvas ledge
      // Bright high-contrast painting resting on the easel
      ctx.fillStyle = "#f2ebe0";
      ctx.fillRect(ox + 84, oy + 68, 88, 92);
      ctx.fillStyle = "#3c7da8";
      ctx.fillRect(ox + 89, oy + 73, 78, 42);
      ctx.fillStyle = "#e06d3c";
      ctx.fillRect(ox + 89, oy + 115, 78, 40);
      ctx.fillStyle = "#f6d458";
      ctx.beginPath();
      ctx.arc(ox + 128, oy + 108, 17, 0, PI2);
      ctx.fill();
      // Paint stool, jars & palette on right
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 190, oy + fl - 54, 38, 8);
      ctx.fillRect(ox + 196, oy + fl - 46, 6, 46);
      ctx.fillRect(ox + 216, oy + fl - 46, 6, 46);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 196, oy + fl - 68, 10, 14);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 210, oy + fl - 66, 10, 12);
    }

    // Cell 11: Music corner with guitars on the wall (3 bold guitars + keyboard + amp stack)
    {
      const { ox, oy } = cellOrigin(11);
      // Acoustic wall foam tiles subtle backdrop
      ctx.fillStyle = "#484d57";
      ctx.fillRect(ox + 24, oy + 32, 208, 106);
      // 3 unmistakable wall-mounted guitars!
      drawGuitar(ox, oy, 58, 94, "#c98542", dark, -0.08);
      drawGuitar(ox, oy, 124, 92, "#c83c36", cream, 0.03);
      drawGuitar(ox, oy, 190, 96, "#4a7fa6", cream, 0.10);
      // Keyboard / synth on X-stand
      ctx.strokeStyle = dark;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ox + 44, oy + fl - 64);
      ctx.lineTo(ox + 124, oy + fl);
      ctx.moveTo(ox + 124, oy + fl - 64);
      ctx.lineTo(ox + 44, oy + fl);
      ctx.stroke();
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 28, oy + fl - 76, 114, 16);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 34, oy + fl - 68, 102, 6);
      // Twin guitar amp stack + mic stand
      ctx.fillStyle = "#22252b";
      ctx.fillRect(ox + 154, oy + fl - 92, 66, 92);
      ctx.fillStyle = "#3a3f48";
      ctx.fillRect(ox + 162, oy + fl - 84, 50, 34);
      ctx.fillRect(ox + 162, oy + fl - 42, 50, 34);
      ctx.fillStyle = "#181b20";
      ctx.beginPath();
      ctx.arc(ox + 187, oy + fl - 67, 13, 0, PI2);
      ctx.arc(ox + 187, oy + fl - 25, 13, 0, PI2);
      ctx.fill();
      maskGlowCircle(ox, oy, 210, fl - 86, 8, "rgb(0,230,0)");
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 228, oy + fl - 122, 4, 122);
      ctx.fillRect(ox + 216, oy + fl - 5, 26, 5);
    }

    // Cell 12: Bookshelf-lined reading nook (floor-to-ceiling books + rolling ladder + cozy chair)
    {
      const { ox, oy } = cellOrigin(12);
      // Full-wall wooden library shelves
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 18, oy + 22, 220, fl - 22);
      for (let s = 0; s < 6; s++) {
        const sy = 30 + s * 35;
        ctx.fillStyle = wood;
        ctx.fillRect(ox + 18, oy + sy + 28, 220, 7);
        drawBooks(ox, oy, 24, sy + 2, 208, 26, s * 19 + 5);
      }
      // Rolling wooden library ladder (diagonal iconic silhouette!)
      ctx.strokeStyle = woodL;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ox + 186, oy + 26);
      ctx.lineTo(ox + 156, oy + fl);
      ctx.moveTo(ox + 210, oy + 26);
      ctx.lineTo(ox + 180, oy + fl);
      ctx.stroke();
      for (let r = 0; r < 7; r++) {
        const t = r / 6;
        const rx = 186 - t * 28;
        const ry = 42 + t * 182;
        ctx.fillStyle = woodL;
        ctx.fillRect(ox + rx, oy + ry, 24, 4);
      }
      // Cozy reading armchair + warm reading lamp in front
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 48, oy + fl - 76, 74, 56);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 54, oy + fl - 20, 8, 20);
      ctx.fillRect(ox + 108, oy + fl - 20, 8, 20);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 34, oy + fl - 122, 4, 122);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 22, oy + fl - 142, 28, 22);
      maskGlowCircle(ox, oy, 36, fl - 130, 24, "rgb(0,230,0)");
    }

    // Cell 13: Home gym (squat rack + heavy loaded barbell + bench + hanging punching bag)
    {
      const { ox, oy } = cellOrigin(13);
      // Tall steel squat rack
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 42, oy + 42, 10, fl - 42);
      ctx.fillRect(ox + 136, oy + 42, 10, fl - 42);
      ctx.fillRect(ox + 42, oy + 42, 104, 10);
      ctx.fillRect(ox + 42, oy + 82, 104, 6);
      // Heavy loaded barbell (big round weight plates readable at 30 m!)
      ctx.fillStyle = "#9ca4ae";
      ctx.fillRect(ox + 18, oy + 124, 152, 6);
      ctx.fillStyle = "#1c1f24";
      ctx.beginPath();
      ctx.arc(ox + 32, oy + 127, 22, 0, PI2);
      ctx.arc(ox + 156, oy + 127, 22, 0, PI2);
      ctx.fill();
      ctx.fillStyle = rust;
      ctx.beginPath();
      ctx.arc(ox + 32, oy + 127, 8, 0, PI2);
      ctx.arc(ox + 156, oy + 127, 8, 0, PI2);
      ctx.fill();
      // Weight bench
      ctx.fillStyle = charc;
      ctx.fillRect(ox + 60, oy + fl - 56, 68, 14);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 68, oy + fl - 42, 8, 42);
      ctx.fillRect(ox + 112, oy + fl - 42, 8, 42);
      // Heavy punching bag hanging on right + dumbbell rack below
      ctx.fillStyle = "#8a929c";
      ctx.fillRect(ox + 206, oy + 14, 4, 34);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 188, oy + 46, 38, 102);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 188, oy + 62, 38, 8);
      ctx.fillStyle = charc;
      ctx.fillRect(ox + 168, oy + fl - 46, 66, 46);
      ctx.fillStyle = "#1d2026";
      for (let d = 0; d < 3; d++) {
        ctx.fillRect(ox + 174 + d * 20, oy + fl - 56, 14, 10);
        ctx.fillRect(ox + 174 + d * 20, oy + fl - 28, 14, 10);
      }
    }

    // Cell 14: Plant-jungle room (dense botanical foliage, hanging vines, tiered plant stand)
    {
      const { ox, oy } = cellOrigin(14);
      // Warm grow-light strip overhead
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 44, oy + 16, 168, 8);
      maskRect(ox, oy, 46, 18, 164, 8, "rgb(0,185,0)");
      // 3 hanging macrame planters dripping vines
      drawHangingPlant(ox, oy, 54, 24, 34, 1.15);
      drawHangingPlant(ox, oy, 128, 24, 26, 1.25);
      drawHangingPlant(ox, oy, 202, 24, 38, 1.1);
      // Tiered wooden plant shelves
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 78, oy + fl - 122, 6, 122);
      ctx.fillRect(ox + 172, oy + fl - 122, 6, 122);
      ctx.fillRect(ox + 74, oy + fl - 114, 108, 7);
      ctx.fillRect(ox + 74, oy + fl - 68, 108, 7);
      ctx.fillRect(ox + 74, oy + fl - 24, 108, 7);
      // Dense layered potted jungle everywhere!
      drawPlant(ox, oy, 102, fl - 114, 0.78, terra);
      drawPlant(ox, oy, 150, fl - 114, 0.85, cream);
      drawPlant(ox, oy, 128, fl - 68, 0.95, terra);
      drawPlant(ox, oy, 44, fl, 1.55, terra);
      drawPlant(ox, oy, 212, fl, 1.50, stone);
      drawPlant(ox, oy, 128, fl, 1.20, terra);
    }

    // Cell 15: Moving boxes (stacked corrugated cardboard boxes, tape, red dolly, rolled rug)
    {
      const { ox, oy } = cellOrigin(15);
      const drawBox = (x, y, w, h, col = "#b98e5e") => {
        ctx.fillStyle = col;
        ctx.fillRect(ox + x, oy + y, w, h);
        ctx.strokeStyle = "#7a5834";
        ctx.lineWidth = 3;
        ctx.strokeRect(ox + x, oy + y, w, h);
        // Packing tape strip across top seam & center
        ctx.fillStyle = "#dfd0b4";
        ctx.fillRect(ox + x + w * 0.42, oy + y, w * 0.16, h * 0.36);
        ctx.fillRect(ox + x + 2, oy + y + 6, w - 4, 5);
        // Little red FRAGILE stamp
        ctx.fillStyle = rust;
        ctx.fillRect(ox + x + 8, oy + y + h - 14, 14, 6);
      };
      // Bare dangling pendant light
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 128, oy + 12, 3, 46);
      ctx.fillStyle = "#fff5d6";
      ctx.beginPath();
      ctx.arc(ox + 129, oy + 64, 8, 0, PI2);
      ctx.fill();
      maskGlowCircle(ox, oy, 129, 64, 24, "rgb(0,220,0)");
      // Rolled patterned rug leaning left
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 22, oy + fl - 134, 22, 134);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 22, oy + fl - 112, 22, 14);
      ctx.fillRect(ox + 22, oy + fl - 56, 22, 14);
      // Big unmistakable pyramid of cardboard moving boxes
      drawBox(48, fl - 62, 74, 62, "#be9362");
      drawBox(124, fl - 56, 68, 56, "#ae8253");
      drawBox(58, fl - 118, 62, 56, "#c79d6c");
      drawBox(122, fl - 106, 56, 50, "#b78b5c");
      drawBox(82, fl - 160, 54, 44, "#cca272");
      // Red hand truck / dolly on right
      ctx.fillStyle = "#c23b32";
      ctx.fillRect(ox + 216, oy + fl - 126, 8, 118);
      ctx.fillRect(ox + 196, oy + fl - 12, 30, 8);
      ctx.fillRect(ox + 206, oy + fl - 126, 18, 7);
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(ox + 222, oy + fl - 10, 10, 0, PI2);
      ctx.fill();
    }

    // ==================== ROW 2: 4 SCREEN CELLS (16..19) + 4 UNIT CELLS (20..23) ====================

    // Cell 16: Living room with HUGE ultra-thin wall TV + sofa facing it
    {
      const { ox, oy } = cellOrigin(16);
      // Colossal ultra-thin wall TV covering most of the back wall!
      drawScreen(ox, oy, 24, 34, 208, 116, 4);
      // Sleek floating media bar + slim tower speakers
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 34, oy + 162, 188, 18);
      ctx.fillStyle = "#1c2028";
      ctx.fillRect(ox + 72, oy + 154, 112, 8);
      ctx.fillRect(ox + 18, oy + 156, 12, 74);
      ctx.fillRect(ox + 226, oy + 156, 12, 74);
      // Dark sofa back silhouette in lower foreground facing the giant TV
      ctx.fillStyle = "#2c313a";
      ctx.fillRect(ox + 48, oy + fl - 48, 160, 48);
      ctx.fillRect(ox + 40, oy + fl - 38, 16, 38);
      ctx.fillRect(ox + 200, oy + fl - 38, 16, 38);
      ctx.fillStyle = "#4b5260";
      ctx.fillRect(ox + 58, oy + fl - 52, 42, 12);
      ctx.fillRect(ox + 156, oy + fl - 52, 42, 12);
    }

    // Cell 17: Gaming den (same giant wall TV + gaming chair + controller on table + rug + LED strips)
    {
      const { ox, oy } = cellOrigin(17);
      // Neon LED strip cove framing the ceiling & behind the giant TV!
      maskRect(ox, oy, 16, 20, 224, 8, "rgb(0,255,0)");
      maskRect(ox, oy, 16, 32, 8, 122, "rgb(0,220,0)");
      maskRect(ox, oy, 232, 32, 8, 122, "rgb(0,220,0)");
      ctx.fillStyle = "#c8e0ff";
      ctx.fillRect(ox + 18, oy + 20, 220, 5);
      // Giant wall TV
      drawScreen(ox, oy, 28, 36, 200, 110, 4);
      // Patterned gaming rug strip
      ctx.fillStyle = "#48345e";
      ctx.fillRect(ox + 24, oy + fl - 12, 208, 12);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 42, oy + fl - 9, 172, 6);
      // Low coffee table + unmistakable game controller silhouette
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 36, oy + fl - 36, 94, 9);
      ctx.fillRect(ox + 44, oy + fl - 27, 6, 27);
      ctx.fillRect(ox + 118, oy + fl - 27, 6, 27);
      ctx.fillStyle = "#e0e6ee";
      ctx.fillRect(ox + 68, oy + fl - 46, 28, 10);
      ctx.beginPath();
      ctx.arc(ox + 70, oy + fl - 40, 7, 0, PI2);
      ctx.arc(ox + 94, oy + fl - 40, 7, 0, PI2);
      ctx.fill();
      // High-back winged racing gaming chair silhouette on right!
      ctx.fillStyle = "#1e222a";
      ctx.fillRect(ox + 156, oy + fl - 102, 52, 66);
      ctx.fillRect(ox + 148, oy + fl - 84, 12, 42);
      ctx.fillRect(ox + 204, oy + fl - 84, 12, 42);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 164, oy + fl - 96, 8, 54);
      ctx.fillRect(ox + 192, oy + fl - 96, 8, 54);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 178, oy + fl - 36, 8, 36);
      ctx.fillRect(ox + 158, oy + fl - 8, 48, 8);
    }

    // Cell 18: PC battle-station (curved ultrawide + 2nd vertical monitor + RGB under-desk + VR headset on stand)
    {
      const { ox, oy } = cellOrigin(18);
      // Curved ultrawide main monitor + tall vertical second monitor
      drawScreen(ox, oy, 48, 78, 114, 62, 4);
      drawScreen(ox, oy, 170, 62, 36, 80, 4);
      // Monitor stands
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 100, oy + 142, 10, 18);
      ctx.fillRect(ox + 184, oy + 144, 8, 16);
      // Wide battle-station desk + bright RGB under-desk LED strip!
      ctx.fillStyle = "#262a33";
      ctx.fillRect(ox + 20, oy + 158, 216, 12);
      ctx.fillRect(ox + 24, oy + 170, 10, fl - 170);
      ctx.fillRect(ox + 222, oy + 170, 10, fl - 170);
      maskRect(ox, oy, 26, 170, 204, 14, "rgb(0,255,0)");
      // Glowing glass-side PC tower on left of desk
      ctx.fillStyle = "#1b1f27";
      ctx.fillRect(ox + 22, oy + 106, 22, 52);
      maskRect(ox, oy, 26, 112, 14, 40, "rgb(0,235,0)");
      // VR headset resting on a stand beside the monitors on the right!
      ctx.fillStyle = "#525864";
      ctx.fillRect(ox + 220, oy + 138, 6, 20);
      ctx.fillRect(ox + 212, oy + 154, 22, 4);
      ctx.fillStyle = "#e6ebf0";
      ctx.fillRect(ox + 210, oy + 124, 24, 15);
      ctx.fillStyle = "#1f242c";
      ctx.fillRect(ox + 213, oy + 127, 18, 9);
      // Gaming chair silhouette tucked in front
      ctx.fillStyle = "#252932";
      ctx.fillRect(ox + 88, oy + fl - 74, 44, 44);
      ctx.fillRect(ox + 106, oy + fl - 30, 8, 30);
      ctx.fillRect(ox + 88, oy + fl - 7, 44, 7);
    }

    // Cell 19: VR room (ring-shaped omnidirectional VR treadmill platform + waist harness + hanging headset + floor lights)
    {
      const { ox, oy } = cellOrigin(19);
      // Soft glowing floor-edge perimeter light strips!
      maskRect(ox, oy, 14, fl - 10, 228, 10, "rgb(0,245,0)");
      ctx.fillStyle = "#b8ecff";
      ctx.fillRect(ox + 16, oy + fl - 6, 224, 5);
      // Small spectator/telemetry wall display on upper right
      drawScreen(ox, oy, 182, 50, 48, 38, 3);
      // VR headset hanging on a wall hook on left with coiled cable
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 32, oy + 84, 14, 6);
      ctx.fillStyle = "#e6edf4";
      ctx.fillRect(ox + 28, oy + 92, 26, 18);
      ctx.fillStyle = "#1b2028";
      ctx.fillRect(ox + 32, oy + 96, 18, 10);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ox + 42, oy + 118, 9, 0, PI2);
      ctx.stroke();
      // Tracking sensor pods in upper corners
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 22, oy + 24, 12, 12);
      ctx.fillRect(ox + 222, oy + 24, 12, 12);
      maskGlowCircle(ox, oy, 28, 30, 7, "rgb(0,220,0)");
      maskGlowCircle(ox, oy, 228, 30, 7, "rgb(0,220,0)");
      // Unmistakable circular VR omnidirectional treadmill platform + waist harness ring center-stage!
      // Rear curved support column
      ctx.fillStyle = "#3c434f";
      ctx.fillRect(ox + 122, oy + 118, 12, 76);
      // Waist-level circular harness ring (bold unmistakable ellipse!)
      ctx.strokeStyle = "#d8e4f0";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(ox + 128, oy + 132, 48, 14, 0, 0, PI2);
      ctx.stroke();
      ctx.strokeStyle = "#4ec6e8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(ox + 128, oy + 132, 48, 14, 0, 0, PI2);
      ctx.stroke();
      // Wide ring-shaped treadmill dish platform on floor
      ctx.fillStyle = "#262b34";
      ctx.beginPath();
      ctx.ellipse(ox + 128, oy + 206, 76, 26, 0, 0, PI2);
      ctx.fill();
      ctx.strokeStyle = "#62d8f8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(ox + 128, oy + 204, 68, 21, 0, 0, PI2);
      ctx.stroke();
      ctx.fillStyle = "#353c48";
      ctx.beginPath();
      ctx.ellipse(ox + 128, oy + 204, 48, 14, 0, 0, PI2);
      ctx.fill();
      // Glowing treadmill base ring in mask G channel
      mctx.strokeStyle = "rgb(0,255,0)";
      mctx.lineWidth = 7;
      mctx.beginPath();
      mctx.ellipse(ox + 128, oy + 204, 68, 21, 0, 0, PI2);
      mctx.stroke();
    }

    // Cell 20: Greenhouse unit interior (packed botanical shelves, hanging ferns, lush canopy, grow lights)
    {
      const { ox, oy } = cellOrigin(20);
      // Botanical grow-light bars along ceiling
      ctx.fillStyle = "#d8ffda";
      ctx.fillRect(ox + 26, oy + 18, 204, 8);
      maskRect(ox, oy, 26, 18, 204, 12, "rgb(0,255,0)");
      // Conservatory trellis posts
      ctx.fillStyle = "#3a5442";
      ctx.fillRect(ox + 20, oy + 24, 6, fl - 24);
      ctx.fillRect(ox + 230, oy + 24, 6, fl - 24);
      ctx.fillRect(ox + 20, oy + 114, 216, 6);
      ctx.fillRect(ox + 20, oy + 178, 216, 6);
      // Hanging ferns & overflowing lush pots across every shelf
      drawHangingPlant(ox, oy, 64, 24, 28, 1.25);
      drawHangingPlant(ox, oy, 132, 24, 22, 1.35);
      drawHangingPlant(ox, oy, 194, 24, 30, 1.2);
      drawPlant(ox, oy, 54, 114, 0.9, terra);
      drawPlant(ox, oy, 112, 114, 0.95, stone);
      drawPlant(ox, oy, 174, 114, 0.9, terra);
      drawPlant(ox, oy, 60, 178, 1.05, terra);
      drawPlant(ox, oy, 128, 178, 1.15, terra);
      drawPlant(ox, oy, 196, 178, 1.0, stone);
      drawPlant(ox, oy, 48, fl, 1.35, terra);
      drawPlant(ox, oy, 114, fl, 1.45, terra);
      drawPlant(ox, oy, 182, fl, 1.40, stone);
    }

    // Cell 21: Mid-renovation interior (translucent plastic sheeting, tall A-frame ladder, paint cans, bare bulb)
    {
      const { ox, oy } = cellOrigin(21);
      // Translucent plastic dust-sheeting panels taped to upper wall/ceiling
      ctx.fillStyle = "rgba(218, 228, 236, 0.56)";
      ctx.fillRect(ox + 16, oy + 26, 78, 196);
      ctx.fillRect(ox + 168, oy + 32, 72, 186);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ox + 34, oy + 28); ctx.lineTo(ox + 26, oy + 218);
      ctx.moveTo(ox + 68, oy + 28); ctx.lineTo(ox + 76, oy + 216);
      ctx.moveTo(ox + 190, oy + 34); ctx.lineTo(ox + 184, oy + 212);
      ctx.stroke();
      // Blue painter's tape strips holding sheets
      ctx.fillStyle = "#3c7ec8";
      ctx.fillRect(ox + 20, oy + 24, 70, 6);
      ctx.fillRect(ox + 170, oy + 30, 68, 6);
      // Bare incandescent bulb dangling from a cord!
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 127, oy + 10, 3, 44);
      ctx.fillStyle = "#fff9e2";
      ctx.beginPath();
      ctx.arc(ox + 128, oy + 60, 9, 0, PI2);
      ctx.fill();
      maskGlowCircle(ox, oy, 128, 60, 34, "rgb(0,255,0)");
      // Bold unmistakable yellow/wood A-frame stepladder center-stage!
      ctx.strokeStyle = "#e0a628";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(ox + 122, oy + 82); ctx.lineTo(ox + 88, oy + fl);
      ctx.moveTo(ox + 136, oy + 82); ctx.lineTo(ox + 170, oy + fl);
      ctx.stroke();
      ctx.fillStyle = "#b88218";
      ctx.fillRect(ox + 114, oy + 78, 30, 8);
      for (let s = 0; s < 5; s++) {
        const sy = 108 + s * 28;
        const hw = 14 + s * 6;
        ctx.fillRect(ox + 129 - hw, oy + sy, hw * 2, 5);
      }
      // Paint buckets & roller tray on floor
      ctx.fillStyle = "#d8dce0";
      ctx.fillRect(ox + 46, oy + fl - 32, 26, 32);
      ctx.fillRect(ox + 184, oy + fl - 26, 24, 26);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 48, oy + fl - 22, 22, 10);
    }

    // Cell 22: Workshop unit interior (heavy workbench, pegboard of tools, tool chest, shop lamp)
    {
      const { ox, oy } = cellOrigin(22);
      // Industrial overhead fluorescent shop lamp
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 72, oy + 12, 3, 22);
      ctx.fillRect(ox + 180, oy + 12, 3, 22);
      ctx.fillStyle = "#e8f4ff";
      ctx.fillRect(ox + 54, oy + 32, 148, 10);
      maskRect(ox, oy, 56, 34, 144, 10, "rgb(0,240,0)");
      // Pegboard panel packed with recognizable tool silhouettes
      ctx.fillStyle = "#b89b74";
      ctx.fillRect(ox + 28, oy + 58, 200, 92);
      ctx.strokeStyle = woodD;
      ctx.lineWidth = 4;
      ctx.strokeRect(ox + 28, oy + 58, 200, 92);
      // Handsaw, hammers, wrenches, T-square, clamps
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 44, oy + 72, 12, 46); // saw blade
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 40, oy + 68, 20, 12); // saw handle
      for (let w = 0; w < 4; w++) {
        ctx.fillStyle = "#48505a";
        ctx.fillRect(ox + 76 + w * 18, oy + 74, 7, 34 + (w % 2) * 14);
        ctx.beginPath();
        ctx.arc(ox + 79 + w * 18, oy + 74, 7, 0, PI2);
        ctx.fill();
      }
      // Hammer & T-square
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 158, oy + 80, 6, 46);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 148, oy + 74, 26, 10);
      ctx.fillStyle = "#c8ced6";
      ctx.fillRect(ox + 190, oy + 70, 24, 6);
      ctx.fillRect(ox + 198, oy + 70, 8, 56);
      // Heavy timber workbench + vise + red rolling tool cabinet
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 22, oy + fl - 76, 212, 14);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 28, oy + fl - 62, 10, 62);
      ctx.fillRect(ox + 216, oy + fl - 62, 10, 62);
      ctx.fillStyle = slate;
      ctx.fillRect(ox + 34, oy + fl - 92, 22, 16); // bench vise
      ctx.fillStyle = "#b8362e";
      ctx.fillRect(ox + 144, oy + fl - 62, 62, 58); // red tool chest
      ctx.fillStyle = "#e0e4e8";
      for (let d = 0; d < 4; d++) ctx.fillRect(ox + 152, oy + fl - 54 + d * 13, 46, 3);
    }

    // Cell 23: Double-height mezzanine upper deck (railing + loft slab + staircase + loft books/pendants)
    {
      const { ox, oy } = cellOrigin(23);
      // Twin warm loft pendant globes hanging from upper ceiling
      for (const lx of [72, 152]) {
        ctx.fillStyle = dark;
        ctx.fillRect(ox + lx, oy + 10, 3, 38);
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.arc(ox + lx + 1, oy + 54, 13, 0, PI2);
        ctx.fill();
        maskGlowCircle(ox, oy, lx + 1, 54, 22, "rgb(0,225,0)");
      }
      // Loft bookshelf & cozy chair on the mezzanine deck
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 24, oy + 78, 72, 114);
      for (let s = 0; s < 3; s++) drawBooks(ox, oy, 28, 86 + s * 32, 64, 24, s * 13 + 7);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 108, oy + 146, 52, 46);
      drawPlant(ox, oy, 174, 192, 0.85, terra);
      // Unmistakable horizontal mezzanine floor slab & sleek railing across lower edge!
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 12, oy + 216, 186, 20);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 12, oy + 212, 186, 6);
      // Railing top bar & crisp vertical balusters
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 12, oy + 162, 182, 6);
      for (let b = 20; b <= 188; b += 18) {
        ctx.fillRect(ox + b, oy + 166, 3, 48);
      }
      // Diagonal staircase descending on the right side
      ctx.strokeStyle = wood;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(ox + 194, oy + 216);
      ctx.lineTo(ox + 236, oy + 252);
      ctx.stroke();
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 194, oy + 162, 6, 56);
    }

    // ==================== ROW 3: 8 WINDOW CLUTTER / SILL DECALS (24..31) ====================

    // Cell 24: Taped kids' drawings (3 bright crayon drawings with masking tape)
    {
      const { ox, oy } = cellOrigin(24);
      const drawKidSheet = (x, y, w, h, rot, kind) => {
        ctx.save();
        ctx.translate(ox + x, oy + y);
        ctx.rotate(rot);
        ctx.fillStyle = "#f8f4ea";
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        ctx.strokeStyle = "#d0c8b8";
        ctx.lineWidth = 2;
        ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
        if (kind === 0) {
          // Yellow sun + red-roofed house
          ctx.fillStyle = "#f2c230";
          ctx.beginPath(); ctx.arc(w * 0.22, -h * 0.22, 8, 0, PI2); ctx.fill();
          ctx.fillStyle = "#4c88c4";
          ctx.fillRect(-w * 0.28, 0, w * 0.44, h * 0.34);
          ctx.fillStyle = "#d8483c";
          ctx.beginPath();
          ctx.moveTo(-w * 0.34, 0); ctx.lineTo(w * 0.22, 0); ctx.lineTo(-w * 0.06, -h * 0.26);
          ctx.closePath(); ctx.fill();
        } else if (kind === 1) {
          // Stick figure & rainbow
          ctx.strokeStyle = "#e0563c"; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(0, h * 0.1, w * 0.34, Math.PI, 0); ctx.stroke();
          ctx.strokeStyle = "#3c9a5e"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, h * 0.1, w * 0.24, Math.PI, 0); ctx.stroke();
        } else {
          // Bright rocket ship
          ctx.fillStyle = "#d8483c";
          ctx.fillRect(-6, -14, 12, 24);
          ctx.fillStyle = "#f2b830";
          ctx.fillRect(-4, 10, 8, 9);
        }
        // Masking tape strips
        ctx.fillStyle = "rgba(235, 222, 188, 0.85)";
        ctx.fillRect(-10, -h * 0.5 - 4, 20, 8);
        ctx.restore();
      };
      drawKidSheet(62, 178, 46, 56, -0.08, 0);
      drawKidSheet(114, 188, 44, 52, 0.06, 1);
      drawKidSheet(188, 174, 42, 54, -0.05, 2);
    }

    // Cell 25: Cat silhouette on the sill (+ tiny succulent pot)
    {
      const { ox, oy } = cellOrigin(25);
      // Unmistakable seated cat silhouette!
      ctx.fillStyle = "#1c1f25";
      // Body
      ctx.beginPath();
      ctx.ellipse(ox + 178, oy + fl - 26, 20, 28, 0, 0, PI2);
      ctx.fill();
      // Head
      ctx.beginPath();
      ctx.arc(ox + 178, oy + fl - 58, 15, 0, PI2);
      ctx.fill();
      // Pointed ears
      ctx.beginPath();
      ctx.moveTo(ox + 165, oy + fl - 66); ctx.lineTo(ox + 168, oy + fl - 84); ctx.lineTo(ox + 176, oy + fl - 70);
      ctx.moveTo(ox + 191, oy + fl - 66); ctx.lineTo(ox + 188, oy + fl - 84); ctx.lineTo(ox + 180, oy + fl - 70);
      ctx.fill();
      // Curled tail sweeping up on the right
      ctx.strokeStyle = "#1c1f25";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ox + 194, oy + fl - 8);
      ctx.quadraticCurveTo(ox + 226, oy + fl - 16, ox + 216, oy + fl - 44);
      ctx.stroke();
      ctx.lineCap = "butt";
      // Small sill succulent on left
      drawPlant(ox, oy, 56, fl, 0.72, terra);
    }

    // Cell 26: Potted plants on the sill (cluster of 4 charming sill pots)
    {
      const { ox, oy } = cellOrigin(26);
      drawPlant(ox, oy, 48, fl, 0.88, terra);
      drawPlant(ox, oy, 98, fl, 0.68, cream);
      drawPlant(ox, oy, 166, fl, 0.96, stone);
      drawPlant(ox, oy, 214, fl, 0.72, terra);
    }

    // Cell 27: Fairy lights (draped catenary string of twinkling warm bulbs across top)
    {
      const { ox, oy } = cellOrigin(27);
      ctx.strokeStyle = "rgba(42, 46, 52, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const x = 14 + t * 228;
        const sag = Math.sin(t * PI * 2.0) * 18 + Math.sin(t * PI) * 24;
        const y = 26 + Math.abs(sag);
        if (i === 0) ctx.moveTo(ox + x, oy + y);
        else ctx.lineTo(ox + x, oy + y);
      }
      ctx.stroke();
      for (let i = 1; i <= 15; i++) {
        const t = i / 16;
        const x = 14 + t * 228;
        const sag = Math.sin(t * PI * 2.0) * 18 + Math.sin(t * PI) * 24;
        const y = 26 + Math.abs(sag);
        ctx.fillStyle = "#fff1c2";
        ctx.beginPath();
        ctx.arc(ox + x, oy + y, 4.2, 0, PI2);
        ctx.fill();
        maskGlowCircle(ox, oy, x, y, 10, "rgb(0,255,0)");
      }
    }

    // Cell 28: Flag / striped pennant / textile banner in upper corner
    {
      const { ox, oy } = cellOrigin(28);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 20, oy + 24, 96, 5);
      const stripes = [rust, cream, teal, och, rust];
      for (let i = 0; i < stripes.length; i++) {
        ctx.fillStyle = stripes[i];
        ctx.fillRect(ox + 26, oy + 29 + i * 16, 84, 16);
      }
      // Subtle lower pennant notch
      ctx.fillStyle = och;
      ctx.beginPath();
      ctx.moveTo(ox + 26, oy + 109);
      ctx.lineTo(ox + 68, oy + 132);
      ctx.lineTo(ox + 110, oy + 109);
      ctx.closePath();
      ctx.fill();
    }

    // Cell 29: Posters & stickers taped to one side of the glass
    {
      const { ox, oy } = cellOrigin(29);
      // Retro bold poster
      ctx.fillStyle = "#1e3a52";
      ctx.fillRect(ox + 24, oy + 68, 66, 92);
      ctx.fillStyle = "#f2b838";
      ctx.beginPath(); ctx.arc(ox + 57, oy + 104, 18, 0, PI2); ctx.fill();
      ctx.fillStyle = "#d9563c";
      ctx.fillRect(ox + 32, oy + 130, 50, 10);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 32, oy + 144, 38, 6);
      // Second tilted flyer + small colourful stickers
      ctx.save();
      ctx.translate(ox + 188, oy + 138);
      ctx.rotate(0.08);
      ctx.fillStyle = "#ebe2ce";
      ctx.fillRect(-26, -34, 52, 68);
      ctx.fillStyle = teal;
      ctx.fillRect(-20, -26, 40, 34);
      ctx.fillStyle = rust;
      ctx.fillRect(-18, 14, 36, 8);
      ctx.restore();
      // Round window stickers
      ctx.fillStyle = och; ctx.beginPath(); ctx.arc(ox + 104, oy + 182, 9, 0, PI2); ctx.fill();
      ctx.fillStyle = rust; ctx.beginPath(); ctx.arc(ox + 124, oy + 194, 7, 0, PI2); ctx.fill();
    }

    // Cell 30: Hanging geometric mobile / sun-catcher + sill mug & books
    {
      const { ox, oy } = cellOrigin(30);
      ctx.strokeStyle = "#8c7248";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox + 128, oy + 12); ctx.lineTo(ox + 128, oy + 52);
      ctx.moveTo(ox + 96, oy + 52); ctx.lineTo(ox + 160, oy + 52);
      ctx.moveTo(ox + 96, oy + 52); ctx.lineTo(ox + 96, oy + 84);
      ctx.moveTo(ox + 160, oy + 52); ctx.lineTo(ox + 160, oy + 96);
      ctx.stroke();
      ctx.fillStyle = och;
      ctx.beginPath(); ctx.arc(ox + 96, oy + 92, 10, 0, PI2); ctx.fill();
      ctx.fillStyle = teal;
      ctx.beginPath(); ctx.arc(ox + 160, oy + 104, 12, 0, PI2); ctx.fill();
      ctx.fillStyle = rust;
      ctx.beginPath(); ctx.arc(ox + 128, oy + 76, 8, 0, PI2); ctx.fill();
      // Mug & book stack on window sill
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 42, oy + fl - 12, 46, 12);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 46, oy + fl - 22, 38, 10);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 58, oy + fl - 38, 14, 16);
    }

    // Cell 31: "FOR RENT" sign taped to glass (empty / for-rent units)
    {
      const { ox, oy } = cellOrigin(31);
      ctx.save();
      ctx.translate(ox + 128, oy + 150);
      ctx.rotate(-0.045);
      // Bright high-contrast placard
      ctx.fillStyle = "#f7f4ec";
      ctx.fillRect(-76, -46, 152, 92);
      ctx.strokeStyle = "#c82d26";
      ctx.lineWidth = 7;
      ctx.strokeRect(-71, -41, 142, 82);
      ctx.fillStyle = "#c82d26";
      ctx.fillRect(-68, -38, 136, 28);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("FOR", 0, -24);
      ctx.fillStyle = "#1b2028";
      ctx.font = "bold 36px sans-serif";
      ctx.fillText("RENT", 0, 12);
      ctx.fillStyle = "#565d68";
      ctx.fillRect(-46, 30, 92, 4);
      // 4 masking tape strips holding it to the glass
      ctx.fillStyle = "rgba(232, 218, 182, 0.88)";
      ctx.fillRect(-82, -50, 26, 10);
      ctx.fillRect(56, -50, 26, 10);
      ctx.fillRect(-82, 40, 26, 10);
      ctx.fillRect(56, 40, 26, 10);
      ctx.restore();
    }

    const atlasTex = new THREE.CanvasTexture(cCol);
    atlasTex.wrapS = THREE.ClampToEdgeWrapping;
    atlasTex.wrapT = THREE.ClampToEdgeWrapping;
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.anisotropy = 4;

    const maskTex = new THREE.CanvasTexture(cMask);
    maskTex.wrapS = THREE.ClampToEdgeWrapping;
    maskTex.wrapT = THREE.ClampToEdgeWrapping;
    maskTex.colorSpace = THREE.NoColorSpace;
    maskTex.anisotropy = 4;

    return { atlasTex, maskTex };
  }

  const homeAtlases = homesNew ? buildHomeAtlases() : null;
  const uHomeRoomSize = { value: new THREE.Vector3(4.6, 2.6, 3.2) };

  const rimWallMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.78, metalness: 0.08,
  }), "rimWallBase", kU);

  if (!homesNew) {
    // ?homes=0 fallback: exact legacy wall shader for before/after comparison and rollback
    const prev = rimWallMat.onBeforeCompile;
    rimWallMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uCityHour = cityU.uCityHour;
      sh.uniforms.uNight = cityU.uNight;
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uSecTex = { value: secTex };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vRimP;\nvarying vec3 vRimN;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRimP = transformed;\nvRimN = normalize(objectNormal);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vRimP;
          varying vec3 vRimN;
          uniform float uCityHour;
          uniform float uNight;
          uniform float uTime;
          uniform sampler2D uSecTex;
          float rimH1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float rimH2(vec2 p) { return fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453); }
          float rimTargetLit(float hr) {
            float h = mod(hr, 24.0);
            float eveUp = smoothstep(17.0, 19.5, h);
            float lateDn = 1.0 - smoothstep(22.5, 24.0, h);
            float postMid = 1.0 - smoothstep(0.0, 1.5, h);
            float eve = eveUp * lateDn + postMid * step(h, 2.5);
            float dawn = smoothstep(4.5, 6.0, h) * (1.0 - smoothstep(6.8, 8.5, h));
            float nightBase = (1.0 - smoothstep(6.5, 8.5, h)) + smoothstep(17.5, 19.5, h);
            nightBase = clamp(nightBase, 0.0, 1.0);
            float target = 0.05 + nightBase * 0.10 + clamp(eve, 0.0, 1.0) * 0.47 + dawn * 0.12;
            return clamp(target, 0.05, 0.65);
          }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          {
            const float RG_C = ${RG.toFixed(1)};
            const float Y_PROM = ${yProm.toFixed(2)};
            const float FL_H = ${FLOOR_H.toFixed(2)};
            float rad = length(vRimP.xz);
            float ang = atan(-vRimP.z, vRimP.x);
            if (ang < 0.0) ang += 6.2831853;
            float arc = ang * RG_C;
            float h = max(0.0, vRimP.y - Y_PROM);
            float fl = h / FL_H;
            float flIdx = floor(fl);
            float flF = fract(fl);
            float secIdx = floor(ang / (6.2831853 / 32.0));
            vec3 secCol = texture2D(uSecTex, vec2((secIdx + 0.5) / 32.0, 0.5)).rgb;

            // Branch-cut-free pixel footprint for smooth anti-aliasing at km range
            float pxW = length(vec2(dFdx(vRimP.x), dFdx(vRimP.z))) + length(vec2(dFdy(vRimP.x), dFdy(vRimP.z)));
            float pxH = abs(dFdx(vRimP.y)) + abs(dFdy(vRimP.y));
            float aaW = clamp(pxW * 0.14, 0.0, 1.0);
            float aaH = clamp(pxH * 0.35, 0.0, 1.0);
            float upright = 1.0 - smoothstep(0.45, 0.72, abs(vRimN.y));

            // Varied bay rhythm (seed breaks up any rigid grid)
            float bayIdx = floor(arc / 5.5);
            float bayF = fract(arc / 5.5);
            float bSeed = rimH1(vec2(bayIdx, flIdx));
            float cSeed = rimH2(vec2(bayIdx, floor(flIdx * 0.5)));
            float isDbl = step(0.86, cSeed) * step(3.5, flIdx); // ~14% double-height bays
            float isLoggia = step(0.74, bSeed) * (1.0 - isDbl); // ~26% recessed loggias
            float isDeep = step(0.35, bSeed) * (1.0 - isLoggia);

            // Sky streets at floors 11, 21, 31 (and physically recessed surfaces)
            float isSkyFl = step(abs(flIdx - 11.0), 0.45) + step(abs(flIdx - 21.0), 0.45) + step(abs(flIdx - 31.0), 0.45);
            isSkyFl = clamp(isSkyFl, 0.0, 1.0);
            float isShop = 1.0 - step(3.15, fl);
            float isRecessed = smoothstep(RG_C - 0.8, RG_C - 2.2, rad);

            // Warm stone / pale concrete wall base with subtle per-bay variation
            vec3 stone = mix(vec3(0.83, 0.79, 0.72), vec3(0.73, 0.68, 0.61), rimH1(vec2(bayIdx * 0.37, floor(flIdx * 0.25))));
            vec3 wood = vec3(0.50, 0.36, 0.24);
            vec3 albedo = stone;

            // Horizontal floor/balcony slab bands + warm wood undersides
            float skipSlab = isDbl * step(0.5, fract(flIdx * 0.5));
            float slabLine = (1.0 - smoothstep(0.08, 0.16, flF)) * (1.0 - skipSlab);
            float woodUnder = smoothstep(0.82, 0.90, flF) * (1.0 - smoothstep(0.95, 1.0, flF)) * (1.0 - skipSlab);
            float balcShadow = smoothstep(0.68, 0.96, flF) * (0.18 + 0.26 * isDeep + 0.28 * isLoggia) * (1.0 - skipSlab);
            albedo = mix(albedo, vec3(0.86, 0.83, 0.78), slabLine * (1.0 - aaH) * upright * 0.7);
            albedo = mix(albedo, wood, woodUnder * (1.0 - aaH) * upright * 0.85);
            albedo *= 1.0 - balcShadow * upright * (1.0 - aaH * 0.5);

            // Subtle sector accent colour on balcony rail trim / awnings
            float railBand = smoothstep(0.14, 0.19, flF) * (1.0 - smoothstep(0.32, 0.37, flF)) * (1.0 - isShop) * (1.0 - isSkyFl);
            float hasAwning = step(0.66, rimH2(vec2(bayIdx, flIdx))) * smoothstep(0.76, 0.86, flF) * (1.0 - isShop);
            albedo = mix(albedo, mix(stone, secCol, 0.55), (railBand * 0.35 + hasAwning * 0.65) * upright * (1.0 - aaW * 0.6));

            // Windows (2 panes per bay, mullions, dark recessed glass)
            float winCol = floor(arc / 2.75);
            float winF = fract(arc / 2.75);
            float winMaskX = step(0.14, winF) * step(winF, 0.86);
            float winTop = mix(0.82, 0.94, isShop);
            float winBot = mix(0.24, 0.10, isShop);
            float winMaskY = step(winBot, flF) * step(flF, winTop);
            float winMask = mix(winMaskX * winMaskY, 0.42, clamp(max(aaW, aaH), 0.0, 1.0)) * upright;
            if (isLoggia > 0.5) albedo *= mix(1.0, 0.76, upright);
            albedo = mix(albedo, vec3(0.10, 0.13, 0.17), winMask * 0.78);

            // Plants: balcony window boxes + organic vertical trailing vines
            float hasBox = step(0.62, rimH1(vec2(winCol, flIdx + 17.0))) * (1.0 - isShop) * (1.0 - isSkyFl);
            float boxBand = smoothstep(0.12, 0.18, flF) * (1.0 - smoothstep(0.29, 0.36, flF));
            vec3 leafCol = mix(vec3(0.18, 0.39, 0.16), vec3(0.31, 0.52, 0.21), rimH2(vec2(winCol, flIdx)));
            float boxMask = hasBox * boxBand * upright;

            float vCol = floor(arc / 7.2);
            float vSeed = rimH1(vec2(vCol, 91.0));
            float hasVine = step(0.83, vSeed); // ~17% of columns carry green trailing vines
            float vStart = 5.0 + rimH2(vec2(vCol, 3.0)) * 22.0;
            float vLen = 5.0 + rimH1(vec2(vCol, 7.0)) * 14.0;
            float vInY = step(vStart, fl) * step(fl, vStart + vLen);
            float vWave = 0.5 + 0.18 * sin(h * 0.35 + vSeed * 40.0);
            float vLocal = fract(arc / 7.2);
            float vBand = (1.0 - smoothstep(0.08, 0.22 + aaW * 0.25, abs(vLocal - vWave))) * hasVine * vInY * upright;
            float plantK = clamp(boxMask * (1.0 - aaH * 0.45) + vBand, 0.0, 1.0);
            albedo = mix(albedo, leafCol, plantK * 0.88);

            // Sky-street green horizontal stripes (clear from outside & up close)
            if (isSkyFl > 0.5) {
              vec3 skyLeaf = mix(vec3(0.20, 0.44, 0.19), vec3(0.34, 0.56, 0.24), rimH1(vec2(bayIdx, flIdx)));
              float planterStrip = (1.0 - smoothstep(0.32, 0.52, flF)) * upright;
              albedo = mix(albedo * 0.62, skyLeaf, clamp(planterStrip * 0.92 + aaH * 0.65, 0.0, 1.0));
            }

            // Shop awnings & warm stone trim in bottom 3 floors
            if (isShop > 0.5) {
              float shopAwning = smoothstep(0.82, 0.92, fract(fl)) * step(fl, 1.15);
              albedo = mix(albedo, mix(vec3(0.75, 0.66, 0.54), secCol, 0.6), shopAwning * upright);
              if (isRecessed > 0.2) albedo *= mix(1.0, 0.82, isRecessed);
            }

            // Horizontal soffits / floors inside recessed sky streets & plazas
            if (upright < 0.5) {
              albedo = vRimN.y > 0.0 ? vec3(0.68, 0.64, 0.58) : vec3(0.46, 0.38, 0.30);
            }

            diffuseColor.rgb *= albedo;
          }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            const float RG_C = ${RG.toFixed(1)};
            const float Y_PROM = ${yProm.toFixed(2)};
            const float FL_H = ${FLOOR_H.toFixed(2)};
            float ang = atan(-vRimP.z, vRimP.x);
            if (ang < 0.0) ang += 6.2831853;
            float arc = ang * RG_C;
            float h = max(0.0, vRimP.y - Y_PROM);
            float fl = h / FL_H;
            float flIdx = floor(fl);
            float flF = fract(fl);

            float pxW = length(vec2(dFdx(vRimP.x), dFdx(vRimP.z))) + length(vec2(dFdy(vRimP.x), dFdy(vRimP.z)));
            float pxH = abs(dFdx(vRimP.y)) + abs(dFdy(vRimP.y));
            float aa = clamp(max(pxW * 0.14, pxH * 0.35), 0.0, 1.0);
            float upright = 1.0 - smoothstep(0.45, 0.72, abs(vRimN.y));

            float isSkyFl = clamp(step(abs(flIdx - 11.0), 0.45) + step(abs(flIdx - 21.0), 0.45) + step(abs(flIdx - 31.0), 0.45), 0.0, 1.0);
            float isShop = 1.0 - step(3.15, fl);

            float winCol = floor(arc / 2.75);
            float winF = fract(arc / 2.75);
            float winMaskX = step(0.16, winF) * step(winF, 0.84);
            float winMaskY = step(mix(0.25, 0.12, isShop), flF) * step(flF, mix(0.80, 0.92, isShop));
            float winMask = mix(winMaskX * winMaskY, 0.38, aa) * upright;

            // Smooth clock-driven window lit state (no popping)
            float targetLit = rimTargetLit(uCityHour);
            float rWin = rimH1(vec2(winCol, flIdx));
            float drift = sin(uTime * 0.04 + rWin * 62.83) * 0.025;
            float litHome = smoothstep(rWin - 0.04, rWin + 0.04, targetLit + drift);
            // Smooth area-averaged blend at extreme distance so windows stay vibrant without aliasing
            float litK = mix(litHome, targetLit, aa * 0.85);

            // Warm 2700 K (75%), neutral-warm (20%), cool 4000 K (5%)
            float cPick = rimH2(vec2(winCol, flIdx));
            vec3 wCol = cPick > 0.94 ? vec3(0.80, 0.90, 1.00)
                      : cPick > 0.74 ? vec3(1.00, 0.88, 0.70)
                                     : vec3(1.00, 0.76, 0.46);
            wCol = mix(wCol, vec3(1.00, 0.80, 0.52), aa * 0.85);

            // Curtains: ~35% of lit windows half-dimmed on one side
            float hasCurtain = step(0.65, rimH1(vec2(winCol + 31.0, flIdx + 7.0)));
            float curtSide = step(0.5, winF);
            float curtDim = mix(1.0, mix(0.45, 0.85, curtSide), hasCurtain * (1.0 - aa));

            // Brightness ramps gently with night while staying faintly visible by day
            float glowGain = mix(0.18, 1.25, uNight);
            vec3 homeEm = wCol * winMask * litK * curtDim * glowGain;

            // Shopfronts (bottom 3 floors): steady inviting warm glow in evening/night
            float shopLit = mix(0.25, 0.92, clamp(uNight * 1.15, 0.0, 1.0));
            vec3 shopEm = vec3(1.00, 0.82, 0.56) * winMask * shopLit * mix(0.22, 1.35, uNight);

            // Sky streets: warm ambient strip glow along back wall at night
            vec3 skyEm = vec3(1.00, 0.84, 0.58) * (0.28 * upright) * mix(0.06, 0.72, uNight);

            vec3 em = mix(homeEm, shopEm, isShop);
            em = mix(em, skyEm, isSkyFl * 0.75);
            // (Claude 12-09) kill the night "white wall": windows seen edge-on or up close no longer blow out
            float rimNdv = abs(dot(normalize(normal), normalize(vViewPosition)));
            em *= mix(0.06, 1.0, smoothstep(0.03, 0.35, rimNdv));
            em *= mix(0.22, 1.0, smoothstep(25.0, 450.0, vHzD));
            totalEmissiveRadiance += em;
          }`);
    };
    rimWallMat.customProgramCacheKey = () => "rimWallShader";
  } else {
    // New lived-in homes shader: interior-mapped rooms, 20+ room cells, animated screens, unit variety, blinds & clutter
    const prev = rimWallMat.onBeforeCompile;
    rimWallMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uCityHour = cityU.uCityHour;
      sh.uniforms.uNight = cityU.uNight;
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uSecTex = { value: secTex };
      sh.uniforms.uHomeAtlas = { value: homeAtlases.atlasTex };
      sh.uniforms.uHomeMask = { value: homeAtlases.maskTex };
      sh.uniforms.uRoomSize = uHomeRoomSize;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>
          varying vec3 vRimP;
          varying vec3 vRimN;
          varying vec3 vRimW;
          varying vec3 vRimWN;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vRimP = transformed;
          vRimN = normalize(objectNormal);
          vRimW = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vRimWN = normalize(mat3(modelMatrix) * objectNormal);`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vRimP;
          varying vec3 vRimN;
          varying vec3 vRimW;
          varying vec3 vRimWN;
          uniform float uCityHour;
          uniform float uNight;
          uniform float uTime;
          uniform sampler2D uSecTex;
          uniform sampler2D uHomeAtlas;
          uniform sampler2D uHomeMask;
          uniform vec3 uRoomSize;

          float rimH1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float rimH2(vec2 p) { return fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453); }
          float rimH3(vec2 p) { return fract(sin(dot(p, vec2(419.2, 371.9))) * 43758.5453); }

          // Clean floor pairing for double-height units (never crosses shops or sky streets 11, 21, 31)
          float rimDblInfo(float flIdx, out float dblBase) {
            if (flIdx >= 3.0 && flIdx <= 10.0) { dblBase = 3.0 + floor((flIdx - 3.0) * 0.5) * 2.0; return 1.0; }
            if (flIdx >= 12.0 && flIdx <= 19.0) { dblBase = 12.0 + floor((flIdx - 12.0) * 0.5) * 2.0; return 1.0; }
            if (flIdx >= 22.0 && flIdx <= 29.0) { dblBase = 22.0 + floor((flIdx - 22.0) * 0.5) * 2.0; return 1.0; }
            if (flIdx >= 32.0 && flIdx <= 37.0) { dblBase = 32.0 + floor((flIdx - 32.0) * 0.5) * 2.0; return 1.0; }
            dblBase = flIdx;
            return 0.0;
          }

          float rimIsDblAt(float bIdx, float flIdx, out float dblBase) {
            float can = rimDblInfo(flIdx, dblBase);
            return can * step(0.89, rimH2(vec2(bIdx, dblBase + 41.0)));
          }

          vec2 rimAtlasUV(vec2 p, float cellIdx, float flip) {
            float lx = clamp(flip > 0.5 ? (1.0 - p.x) : p.x, 0.018, 0.982);
            float ly = clamp(p.y, 0.018, 0.982);
            float col = mod(cellIdx, 8.0);
            float row = floor(cellIdx * 0.125);
            return vec2((col + lx) * 0.125, ((3.0 - row) + ly) * 0.25);
          }

          // Staggered dusk turn-on, uneven late-night turn-off, plus night owls until dawn (zero popping)
          float rimUnitLit(float hr, float rOn, float rOff, float rDay) {
            float h = mod(hr, 24.0);
            float onHr = 17.2 + rOn * 3.0;
            float isOwl = step(0.88, rOff);
            float isEarly = step(rOff, 0.22);
            float offHr = mix(22.4 + fract(rOff * 7.3) * 3.8, 21.1 + fract(rOff * 11.1) * 1.6, isEarly);
            float hEve = h < 5.0 ? h + 24.0 : h;
            float eveLit = smoothstep(onHr - 0.35, onHr + 0.35, hEve) * (1.0 - smoothstep(offHr - 0.45, offHr + 0.45, hEve));
            float owlDawn = 5.6 + fract(rOn * 5.7) * 1.6;
            float owlLit = clamp((1.0 - smoothstep(owlDawn - 0.35, owlDawn + 0.45, h)) + smoothstep(onHr - 0.35, onHr + 0.35, h), 0.0, 1.0);
            float dawnRise = isEarly * smoothstep(4.8, 5.8, h) * (1.0 - smoothstep(6.8, 8.2, h));
            float nightLit = mix(max(eveLit, dawnRise), owlLit, isOwl);
            float drift = sin(uTime * 0.035 + rOn * 62.83) * 0.03;
            float dayLit = smoothstep(0.91, 0.96, rDay + drift) * 0.45;
            return clamp(max(nightLit, dayLit), 0.0, 1.0);
          }

          float rimAvgLit(float hr) {
            float h = mod(hr, 24.0);
            float eveUp = smoothstep(17.0, 19.8, h);
            float lateDn = 1.0 - smoothstep(22.2, 24.0, h);
            float postMid = (1.0 - smoothstep(0.0, 2.2, h)) * step(h, 3.0);
            float nightBase = clamp((1.0 - smoothstep(6.2, 8.2, h)) + smoothstep(17.2, 19.6, h), 0.0, 1.0);
            return clamp(0.05 + nightBase * 0.13 + clamp(eveUp * lateDn + postMid, 0.0, 1.0) * 0.46, 0.05, 0.65);
          }

          // Animated screen palette: blue sci-fi, warm film tones, green game-field, bright cartoon + occasional cuts
          vec3 rimScreenPalette(float idx) {
            float m = mod(idx, 6.0);
            if (m < 1.0) return vec3(0.28, 0.64, 1.00); // cinema / TV blue
            if (m < 2.0) return vec3(1.00, 0.66, 0.34); // warm golden film
            if (m < 3.0) return vec3(0.28, 0.92, 0.48); // green game-field
            if (m < 4.0) return vec3(1.00, 0.40, 0.72); // bright cartoon pink-magenta
            if (m < 5.0) return vec3(0.26, 0.94, 0.92); // cyan sci-fi / HUD
            return vec3(1.00, 0.86, 0.32);              // bright cartoon gold
          }

          vec3 rimScreenColor(float timeS, float seed) {
            float speed = 0.19 + 0.11 * fract(seed * 7.13);
            float t = timeS * speed + seed * 91.7;
            float shot = floor(t);
            float f = fract(t);
            float cutBlend = smoothstep(0.93, 0.99, f);
            float p0 = floor(rimH1(vec2(shot, seed * 13.7)) * 6.0);
            float p1 = floor(rimH1(vec2(shot + 1.0, seed * 13.7)) * 6.0);
            vec3 c0 = rimScreenPalette(p0);
            vec3 c1 = rimScreenPalette(p1);
            vec3 col = mix(c0, c1, cutBlend);
            // Slow within-shot colour drift & subtle editorial flicker
            float drift = sin(t * 6.2831853 + seed * 19.0);
            col = mix(col, col.gbr * 0.45 + col * 0.55, 0.18 + 0.14 * drift);
            float flicker = 0.88 + 0.12 * sin(timeS * 3.1 + seed * 47.0) * cos(timeS * 1.4 + seed * 23.0);
            return col * flicker;
          }

          vec3 rimWallPalette(float h) {
            if (h < 0.20) return vec3(0.89, 0.84, 0.76); // warm cream
            if (h < 0.36) return vec3(0.73, 0.81, 0.74); // soft sage
            if (h < 0.52) return vec3(0.86, 0.72, 0.63); // dusty terracotta
            if (h < 0.68) return vec3(0.72, 0.79, 0.86); // pale slate blue
            if (h < 0.84) return vec3(0.88, 0.80, 0.65); // warm ochre
            return vec3(0.84, 0.85, 0.87);               // crisp plaster grey
          }

          // Smooth clock-driven blind / curtain close amount (0 = open, 1 = closed; ~12% day sleepers)
          float rimBlindClose(float hr, float seed, float hSleep) {
            float h = mod(hr + (seed - 0.5) * 2.2, 24.0);
            float nightCurve = clamp((1.0 - smoothstep(6.2, 9.2, h)) + smoothstep(18.8, 22.4, h), 0.0, 1.0);
            float daySleeper = step(0.88, hSleep);
            float normalAmt = mix(0.10 + fract(seed * 7.1) * 0.22, 0.52 + fract(seed * 13.3) * 0.34, nightCurve);
            float sleepAmt  = mix(0.68 + fract(seed * 5.9) * 0.22, 0.16 + fract(seed * 9.7) * 0.24, nightCurve);
            return mix(normalAmt, sleepAmt, daySleeper);
          }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          vec3 rimWallEm = vec3(0.0);
          float rimGlassK = 0.0;
          float rimAA = 0.0;
          {
            const float RG_C = ${RG.toFixed(1)};
            const float Y_PROM = ${yProm.toFixed(2)};
            const float FL_H = ${FLOOR_H.toFixed(2)};
            float rad = length(vRimP.xz);
            float ang = atan(-vRimP.z, vRimP.x);
            if (ang < 0.0) ang += 6.2831853;
            float arc = ang * RG_C;
            float h = max(0.0, vRimP.y - Y_PROM);
            float fl = h / FL_H;
            float flIdx = floor(fl);
            float flF = fract(fl);
            float secIdx = floor(ang / (6.2831853 / 32.0));
            vec3 secCol = texture2D(uSecTex, vec2((secIdx + 0.5) / 32.0, 0.5)).rgb;

            // Branch-cut-free pixel footprint for smooth anti-aliasing at km range
            float pxW = length(vec2(dFdx(vRimP.x), dFdx(vRimP.z))) + length(vec2(dFdy(vRimP.x), dFdy(vRimP.z)));
            float pxH = abs(dFdx(vRimP.y)) + abs(dFdy(vRimP.y));
            float aaW = clamp(pxW * 0.14, 0.0, 1.0);
            float aaH = clamp(pxH * 0.35, 0.0, 1.0);
            float aa = clamp(max(aaW, aaH), 0.0, 1.0);
            rimAA = aa;
            float upright = 1.0 - smoothstep(0.45, 0.72, abs(vRimN.y));

            // Sky streets at floors 11, 21, 31 and bottom 3 shop floors (untouched)
            float isSkyFl = clamp(step(abs(flIdx - 11.0), 0.45) + step(abs(flIdx - 21.0), 0.45) + step(abs(flIdx - 31.0), 0.45), 0.0, 1.0);
            float isShop = 1.0 - step(3.15, fl);
            float isRecessed = smoothstep(RG_C - 0.8, RG_C - 2.2, rad);

            // Unit layout per bay: 10% double-height, 6% wide corner, 5% greenhouse, 4% empty/for-rent, 3% reno, 2% workshop, 70% standard
            float bayIdx = floor(arc / 5.5);
            float bayF = fract(arc / 5.5);
            float dblBase = flIdx;
            float isDbl = rimIsDblAt(bayIdx, flIdx, dblBase) * (1.0 - isShop) * (1.0 - isSkyFl);

            float wideBase = floor(bayIdx * 0.5) * 2.0;
            float tmpB0, tmpB1;
            float dbl0 = rimIsDblAt(wideBase, flIdx, tmpB0);
            float dbl1 = rimIsDblAt(wideBase + 1.0, flIdx, tmpB1);
            float isWide = (1.0 - max(dbl0, dbl1)) * step(rimH1(vec2(wideBase + 73.0, flIdx + 19.0)), 0.075) * (1.0 - isShop) * (1.0 - isSkyFl);

            float uBay = isWide > 0.5 ? wideBase : bayIdx;
            float uFl = isDbl > 0.5 ? dblBase : flIdx;
            float uTypeRoll = rimH1(vec2(uBay + 137.0, uFl + 59.0));

            // 0=std(70%), 1=dbl(10%), 2=wide(6%), 3=greenhouse(5%), 4=empty(4%), 5=reno(3%), 6=workshop(2%)
            int unitType = 0;
            if (isDbl > 0.5) unitType = 1;
            else if (isWide > 0.5) unitType = 2;
            else if (uTypeRoll < 0.060) unitType = 3;
            else if (uTypeRoll < 0.108) unitType = 4;
            else if (uTypeRoll < 0.144) unitType = 5;
            else if (uTypeRoll < 0.168) unitType = 6;

            float bSeed = rimH1(vec2(bayIdx, flIdx));
            float isLoggia = step(0.74, bSeed) * (1.0 - isDbl) * (1.0 - isWide);
            float isDeep = step(0.35, bSeed) * (1.0 - isLoggia);

            // Warm stone / pale concrete wall base with subtle per-bay variation
            vec3 stone = mix(vec3(0.83, 0.79, 0.72), vec3(0.73, 0.68, 0.61), rimH1(vec2(bayIdx * 0.37, floor(flIdx * 0.25))));
            vec3 wood = vec3(0.50, 0.36, 0.24);
            vec3 albedo = stone;

            // Horizontal floor/balcony slab bands + warm wood undersides
            float skipSlab = isDbl * step(0.5, flIdx - dblBase);
            float slabLine = (1.0 - smoothstep(0.08, 0.16, flF)) * (1.0 - skipSlab);
            float woodUnder = smoothstep(0.82, 0.90, flF) * (1.0 - smoothstep(0.95, 1.0, flF)) * (1.0 - skipSlab);
            float balcShadow = smoothstep(0.68, 0.96, flF) * (0.18 + 0.26 * isDeep + 0.28 * isLoggia) * (1.0 - skipSlab);
            albedo = mix(albedo, vec3(0.86, 0.83, 0.78), slabLine * (1.0 - aaH) * upright * 0.7);
            albedo = mix(albedo, wood, woodUnder * (1.0 - aaH) * upright * 0.85);
            albedo *= 1.0 - balcShadow * upright * (1.0 - aaH * 0.5);

            // Subtle sector accent colour on balcony rail trim / awnings
            float railBand = smoothstep(0.14, 0.19, flF) * (1.0 - smoothstep(0.32, 0.37, flF)) * (1.0 - isShop) * (1.0 - isSkyFl) * (1.0 - skipSlab);
            float hasAwning = step(0.66, rimH2(vec2(bayIdx, flIdx))) * smoothstep(0.76, 0.86, flF) * (1.0 - isShop) * (1.0 - skipSlab);
            albedo = mix(albedo, mix(stone, secCol, 0.55), (railBand * 0.35 + hasAwning * 0.65) * upright * (1.0 - aaW * 0.6));
            if (isLoggia > 0.5) albedo *= mix(1.0, 0.78, upright);

            // Shopfronts (bottom 3 floors) & sky streets: keep existing shells unchanged
            if (isShop > 0.5 || isSkyFl > 0.5) {
              float winCol = floor(arc / 2.75);
              float winF = fract(arc / 2.75);
              float winMaskX = step(0.14, winF) * step(winF, 0.86);
              float winTop = mix(0.82, 0.94, isShop);
              float winBot = mix(0.24, 0.10, isShop);
              float winMaskY = step(winBot, flF) * step(flF, winTop);
              float winMask = mix(winMaskX * winMaskY, 0.42, aa) * upright;
              albedo = mix(albedo, vec3(0.10, 0.13, 0.17), winMask * 0.78);

              if (isSkyFl > 0.5) {
                vec3 skyLeaf = mix(vec3(0.20, 0.44, 0.19), vec3(0.34, 0.56, 0.24), rimH1(vec2(bayIdx, flIdx)));
                float planterStrip = (1.0 - smoothstep(0.32, 0.52, flF)) * upright;
                albedo = mix(albedo * 0.62, skyLeaf, clamp(planterStrip * 0.92 + aaH * 0.65, 0.0, 1.0));
                rimWallEm = vec3(1.00, 0.84, 0.58) * (0.28 * upright) * mix(0.06, 0.72, uNight) * 0.75;
              } else {
                float shopAwning = smoothstep(0.82, 0.92, fract(fl)) * step(fl, 1.15);
                albedo = mix(albedo, mix(vec3(0.75, 0.66, 0.54), secCol, 0.6), shopAwning * upright);
                if (isRecessed > 0.2) albedo *= mix(1.0, 0.82, isRecessed);
                float shopWin = mix(step(0.16, winF) * step(winF, 0.84) * step(0.12, flF) * step(flF, 0.92), 0.38, aa) * upright;
                float shopLit = mix(0.25, 0.92, clamp(uNight * 1.15, 0.0, 1.0));
                rimWallEm = vec3(1.00, 0.82, 0.56) * shopWin * shopLit * mix(0.22, 1.35, uNight);
              }
            } else {
              // ==================== HOME FLOORS (REAL INTERIOR-MAPPED ROOMS) ====================
              float unitU = isWide > 0.5 ? fract(arc / 11.0) : bayF;
              float unitV = isDbl > 0.5 ? clamp((fl - dblBase) * 0.5, 0.0, 1.0) : flF;

              // Unit-specific window bounds & architectural mullions
              float wx0 = 0.08, wx1 = 0.92, wy0 = 0.22, wy1 = 0.85;
              if (unitType == 1) { wx0 = 0.07; wx1 = 0.93; wy0 = 0.08; wy1 = 0.93; }
              else if (unitType == 2) { wx0 = 0.025; wx1 = 0.975; wy0 = 0.14; wy1 = 0.89; }
              else if (unitType == 3) { wx0 = 0.05; wx1 = 0.95; wy0 = 0.14; wy1 = 0.90; }
              else if (unitType == 6) { wx0 = 0.08; wx1 = 0.92; wy0 = 0.20; wy1 = 0.88; }

              float inWinRaw = step(wx0, unitU) * step(unitU, wx1) * step(wy0, unitV) * step(unitV, wy1);
              float inFrame = step(wx0 - 0.022, unitU) * step(unitU, wx1 + 0.022)
                            * step(wy0 - 0.022, unitV) * step(unitV, wy1 + 0.022) * (1.0 - inWinRaw);

              vec2 winUV = clamp(vec2((unitU - wx0) / (wx1 - wx0), (unitV - wy0) / (wy1 - wy0)), 0.0, 1.0);

              // Mullion bars inside window opening
              float mull = 0.0;
              float hWinStyle = rimH2(vec2(uBay + 5.0, uFl + 83.0));
              if (unitType == 1) {
                mull = max(step(abs(winUV.x - 0.50), 0.014), step(abs(winUV.y - 0.50), 0.014));
              } else if (unitType == 2) {
                mull = max(step(abs(winUV.x - 0.25), 0.008), max(step(abs(winUV.x - 0.50), 0.008), step(abs(winUV.x - 0.75), 0.008)));
              } else if (unitType == 3) {
                mull = max(step(abs(winUV.x - 0.28), 0.011), max(step(abs(winUV.x - 0.50), 0.011), step(abs(winUV.x - 0.72), 0.011)));
                mull = max(mull, step(abs(winUV.y - 0.72), 0.014));
              } else if (unitType == 6) {
                mull = max(step(abs(winUV.x - 0.33), 0.014), max(step(abs(winUV.x - 0.67), 0.014), step(abs(winUV.y - 0.52), 0.016)));
              } else {
                if (hWinStyle < 0.50) mull = step(abs(winUV.x - 0.50), 0.015);
                else if (hWinStyle < 0.80) mull = step(abs(winUV.x - (hWinStyle < 0.65 ? 0.70 : 0.30)), 0.015);
                else mull = max(step(abs(winUV.x - 0.33), 0.013), step(abs(winUV.x - 0.67), 0.013));
              }

              // Paint outer architectural frame & mullions on stone wall
              vec3 frameCol = unitType == 3 ? vec3(0.24, 0.34, 0.26)
                            : unitType == 2 ? vec3(0.22, 0.25, 0.29)
                            : vec3(0.29, 0.26, 0.24);
              albedo = mix(albedo, frameCol, clamp(inFrame + inWinRaw * mull, 0.0, 1.0) * upright * (1.0 - aa * 0.7));

              float glassMask = inWinRaw * (1.0 - mull) * upright;

              // Per-unit hashes (parity-split guarantees NO two adjacent bays share room cell + light + blind)
              float parity = mod(uBay + uFl, 2.0);
              float parity2 = mod(floor(uBay * 0.5) + floor(uFl * 0.5), 2.0);
              float hRoom   = rimH1(vec2(uBay + 11.3, uFl + 27.1));
              float hCell   = rimH2(vec2(uBay + 61.7, uFl + 93.4));
              float hWall   = rimH3(vec2(uBay + 19.1, uFl + 47.9));
              float hLight  = rimH2(vec2(uBay + 83.2, uFl + 13.7));
              float hBlind  = rimH1(vec2(uBay + 109.5, uFl + 37.3));
              float hSleep  = rimH3(vec2(uBay + 149.1, uFl + 71.2));
              float hOn     = rimH1(vec2(uBay + 17.0, uFl + 3.0));
              float hOff    = rimH2(vec2(uBay + 43.0, uFl + 29.0));
              float hDay    = rimH3(vec2(uBay + 79.0, uFl + 67.0));
              float hClut   = rimH1(vec2(uBay + 191.3, uFl + 113.7));

              // Screen rooms = ~35% of standard / double-height / wide homes
              float isScreenRoom = (unitType <= 2) ? step(hRoom, 0.35) : 0.0;
              float heroCell = 0.0;
              if (unitType == 3) heroCell = 20.0;
              else if (unitType == 5) heroCell = 21.0;
              else if (unitType == 6) heroCell = 22.0;
              else if (isScreenRoom > 0.5) {
                // Parity-split 4 screen cells: even -> {16, 18}, odd -> {17, 19}
                heroCell = 16.0 + parity + floor(hCell * 2.0) * 2.0;
              } else {
                // Parity-split 16 home cells: even -> {0,2,4,6,8,10,12,14}, odd -> {1,3,5,7,9,11,13,15}
                heroCell = parity + floor(hCell * 8.0) * 2.0;
              }
              float heroFlip = step(0.5, fract(hCell * 17.3));

              // Staggered clock-driven unit illumination
              float litUnit = rimUnitLit(uCityHour, hOn, hOff, hDay);
              if (unitType == 4) litUnit *= step(0.82, hDay) * 0.42; // Empty / for-rent mostly dark
              if (unitType == 3) litUnit = max(litUnit, 0.72 * uNight); // Greenhouse grow-lights glow at night
              if (unitType == 5) litUnit = max(litUnit, 0.55 * smoothstep(0.3, 0.8, hOn) * uNight);

              // Unit light colour (warm, neutral, cool, TV-blue / animated screen, greenhouse green)
              float lightPick = fract(hLight + parity2 * 0.33);
              vec3 lightCol = lightPick > 0.82 ? vec3(0.80, 0.92, 1.00)
                            : lightPick > 0.56 ? vec3(1.00, 0.88, 0.68)
                            : lightPick > 0.08 ? vec3(1.00, 0.75, 0.44)
                                               : vec3(1.00, 0.66, 0.48);
              if (unitType == 3) lightCol = vec3(0.42, 0.96, 0.50);
              else if (unitType == 5) lightCol = vec3(1.00, 0.92, 0.76);
              else if (unitType == 6) lightCol = vec3(0.86, 0.96, 1.00);

              vec3 screenCol = rimScreenColor(uTime, hRoom + hCell * 3.17);

              // Cheap far-LOD area-averaged look (> 580 m or high aa) hinting at warm/cool/TV-blue/green/dark variety
              float avgLit = rimAvgLit(uCityHour);
              vec3 farHintCol = isScreenRoom > 0.5 ? mix(vec3(0.45, 0.74, 1.00), screenCol, 0.45) : lightCol;
              vec3 farBlendCol = mix(farHintCol, vec3(0.95, 0.82, 0.64), aa * 0.72);
              float farWinFrac = mix(inWinRaw * (1.0 - mull * 0.6), 0.48, aa) * upright;
              float farLitK = mix(litUnit, avgLit, aa * 0.82);
              vec3 farGlassAlb = mix(vec3(0.18, 0.23, 0.28), vec3(0.06, 0.08, 0.11), uNight);
              vec3 farEm = farBlendCol * farWinFrac * farLitK * mix(0.18, 1.18, uNight);

              float detailFade = (1.0 - smoothstep(260.0, 580.0, vHzD)) * (1.0 - smoothstep(0.65, 0.95, aa));

              if (detailFade > 0.01 && glassMask > 0.01) {
                rimGlassK = glassMask * detailFade;

                // World-space interior-mapping basis (T = +arc, B = +Y, N = outward radial)
                vec3 imN = normalize(vRimWN);
                vec3 imT = abs(imN.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), imN));
                vec3 imB = normalize(cross(imN, imT));
                vec3 imV = normalize(vRimW - cameraPosition);
                float ndotv = max(dot(imN, -imV), 0.02);

                // Fresnel & sky reflection (light airy glazing by day, deep subtle glass at night)
                float dayFresnel = mix(0.05, 0.86, pow(1.0 - ndotv, 4.0));
                float nightFresnel = mix(0.09, 0.90, pow(1.0 - ndotv, 3.4));
                vec3 reflDir = reflect(imV, imN);
                float skyUp = smoothstep(-0.20, 0.50, reflDir.y);
                vec3 reflDay = mix(vec3(0.48, 0.59, 0.68), vec3(0.74, 0.88, 0.99), skyUp);
                vec3 reflNight = mix(vec3(0.02, 0.03, 0.06), vec3(0.06, 0.11, 0.20), skyUp);

                // Room dimensions adapted per unit type
                vec3 rSz = uRoomSize;
                if (unitType == 1) rSz = vec3(uRoomSize.x, uRoomSize.y * 2.15, uRoomSize.z * 1.18);
                else if (unitType == 2) rSz = vec3(uRoomSize.x * 2.15, uRoomSize.y * 1.04, uRoomSize.z * 1.10);

                // Parallax ray into the room box (softly compresses extreme upward pitch from the promenade)
                float vz = max(0.18, dot(imV, -imN));
                vec2 slope = vec2(dot(imV, imT), dot(imV, imB)) / vz;
                slope.y = slope.y / (1.0 + abs(slope.y) * 0.62);
                slope.x = clamp(slope.x, -2.6, 2.6);
                vec3 rd = vec3(slope.x * (rSz.z / rSz.x), slope.y * (rSz.z / rSz.y), 1.0);

                float tx = ((rd.x >= 0.0 ? 1.0 : 0.0) - winUV.x) / (rd.x + (rd.x >= 0.0 ? 1e-5 : -1e-5));
                float ty = ((rd.y >= 0.0 ? 1.0 : 0.0) - winUV.y) / (rd.y + (rd.y >= 0.0 ? 1e-5 : -1e-5));
                float tHit = min(1.0, min(tx, ty));
                vec3 hit = vec3(winUV, 0.0) + rd * tHit;

                // Interior room shell (wall palette, floor, ceiling with recessed fixture)
                vec3 wallBase = unitType == 4 ? vec3(0.84, 0.83, 0.80)
                              : unitType == 5 ? vec3(0.79, 0.76, 0.71)
                              : unitType == 3 ? vec3(0.68, 0.78, 0.68)
                              : rimWallPalette(hWall);
                vec3 floorCol = mix(vec3(0.46, 0.34, 0.24), vec3(0.58, 0.52, 0.44), fract(hWall * 7.3));
                vec3 ceilCol = vec3(0.93, 0.90, 0.86);

                vec3 roomCol = wallBase;
                float surfLight = 0.84;
                if (ty <= tx && ty <= 1.0) {
                  if (rd.y > 0.0) {
                    float lampStrip = smoothstep(0.22, 0.34, hit.x) * (1.0 - smoothstep(0.66, 0.78, hit.x))
                                    * smoothstep(0.24, 0.40, hit.z) * (1.0 - smoothstep(0.68, 0.84, hit.z));
                    roomCol = ceilCol;
                    surfLight = 0.96 + 0.72 * lampStrip;
                  } else {
                    roomCol = floorCol;
                    surfLight = 0.68;
                  }
                } else if (1.0 <= tx) {
                  float dado = smoothstep(0.24, 0.30, hit.y);
                  roomCol = wallBase * mix(0.76, 0.98, dado);
                  // Bare wall patch hints in empty / renovation units
                  if (unitType == 5) {
                    float patchK = smoothstep(0.3, 0.35, sin(hit.x * 16.0) * sin(hit.y * 12.0));
                    roomCol = mix(roomCol, vec3(0.64, 0.62, 0.58), patchK * 0.35);
                  }
                  surfLight = 0.82;
                } else {
                  roomCol = wallBase * 0.82;
                  surfLight = 0.74;
                }

                // Double-height visible mezzanine slab edge along side/back walls at hit.y = 0.50
                if (unitType == 1) {
                  float mezBand = step(abs(hit.y - 0.50), 0.025) * step(0.32, hit.z);
                  roomCol = mix(roomCol, vec3(0.42, 0.31, 0.22), mezBand * 0.85);
                }

                float depthAO = mix(1.0, 0.46, clamp(hit.z, 0.0, 1.0));
                vec3 interiorDay = roomCol * surfLight * depthAO * 0.82;

                // Night illumination: ambient lamp + screen room colour cast!
                float screenActive = isScreenRoom * smoothstep(0.08, 0.35, litUnit);
                vec3 roomLampCol = isScreenRoom > 0.5 ? mix(lightCol * 0.45, screenCol * 0.95, 0.68) : lightCol;
                float litGain = litUnit * mix(0.85, 1.25, fract(hOn * 11.7));
                vec3 interiorNight = roomCol * roomLampCol * surfLight * mix(1.0, 0.44, clamp(hit.z, 0.0, 1.0)) * litGain * 2.55;

                // Extra bare-bulb ceiling hotspot on renovation units
                if (unitType == 5 && litUnit > 0.1) {
                  float bulbDist = length(hit.xy - vec2(0.5, 0.76));
                  interiorNight += vec3(1.0, 0.94, 0.78) * exp(-bulbDist * 4.5) * litUnit * 2.2;
                }

                // Track emissive screen & LED accents found on furniture layers
                vec3 screenGlow = vec3(0.0);
                vec3 accentGlow = vec3(0.0);

                // ---- Layer 2: Hero Room Cell (z = 0.48) ----
                float tL2 = 0.48;
                if (tL2 < tHit && unitType != 4) {
                  vec2 p2 = winUV + rd.xy * tL2;
                  if (p2.x > 0.01 && p2.x < 0.99 && p2.y > 0.01 && p2.y < 0.99) {
                    vec2 q2 = p2;
                    float c2 = heroCell;
                    float flp2 = heroFlip;
                    if (unitType == 1) {
                      // Double-height: lower half = hero room, upper half = mezzanine loft (cell 23)!
                      if (p2.y >= 0.50) {
                        c2 = 23.0;
                        q2 = vec2(p2.x, (p2.y - 0.50) * 2.0);
                      } else {
                        q2 = vec2(p2.x, p2.y * 2.0);
                      }
                    } else if (unitType == 2) {
                      // Wide corner: 2 complementary zones side-by-side at natural aspect ratio
                      if (p2.x >= 0.50) {
                        c2 = mod(heroCell + 3.0, 16.0);
                        q2 = vec2((p2.x - 0.50) * 2.0, p2.y);
                        flp2 = 1.0 - heroFlip;
                      } else {
                        q2 = vec2(p2.x * 2.0, p2.y);
                      }
                    }

                    vec2 uv2 = rimAtlasUV(q2, c2, flp2);
                    vec4 f2 = texture2D(uHomeAtlas, uv2);
                    vec4 m2 = texture2D(uHomeMask, uv2);

                    if (f2.a > 0.10) {
                      vec3 fDay2 = f2.rgb * 0.88;
                      vec3 fNight2 = f2.rgb * roomLampCol * litGain * 1.85;
                      interiorDay = mix(interiorDay, fDay2, f2.a);
                      interiorNight = mix(interiorNight, fNight2, f2.a);
                    }

                    // Animated TV / monitor / VR screen rectangle!
                    if (m2.r > 0.15) {
                      float scan = 0.82 + 0.18 * sin((q2.y * 14.0 - uTime * 0.8) + sin(q2.x * 9.0 + uTime * 0.4));
                      float picTex = mix(0.65, 1.25, m2.b) * scan;
                      float scrOn = max(screenActive, smoothstep(0.65, 0.95, hDay) * 0.35);
                      vec3 scrDay = mix(f2.rgb * 0.55, screenCol * picTex * 0.95, scrOn * 0.72);
                      interiorDay = mix(interiorDay, scrDay, m2.r);
                      screenGlow += screenCol * picTex * m2.r * scrOn * 4.4;
                    }

                    // LED strips, under-desk RGB, VR floor lights, bare bulb, warm lamps & grow lights
                    if (m2.g > 0.08) {
                      vec3 accCol = lightCol;
                      if (c2 > 16.5 && c2 < 19.5) {
                        // Gaming den / PC battle-station / VR room: vivid RGB / cyan-magenta accent strips!
                        float rgbPh = uTime * 0.45 + hCell * 12.0 + q2.x * 2.4;
                        accCol = 0.55 + 0.45 * cos(rgbPh + vec3(0.0, 2.1, 4.2));
                        if (c2 > 18.5) accCol = mix(vec3(0.22, 0.86, 1.00), accCol, 0.35);
                      } else if (c2 > 19.5 && c2 < 20.5) {
                        accCol = vec3(0.45, 1.00, 0.52); // Greenhouse grow light
                      } else if (c2 > 20.5 && c2 < 21.5) {
                        accCol = vec3(1.00, 0.95, 0.80); // Renovation bare bulb
                      } else if (c2 > 21.5 && c2 < 22.5) {
                        accCol = vec3(0.88, 0.97, 1.00); // Workshop fluorescent
                      }
                      accentGlow += accCol * m2.g * max(litUnit, 0.25 * uNight) * 3.1;
                    }
                  }
                }

                // ---- Layer 1: Optional Foreground Silhouette (z = 0.22) for depth without muddying icons ----
                float tL1 = 0.22;
                float wantFg = (unitType == 3) ? 1.0 : ((unitType == 0 && heroCell < 7.5 && hWall > 0.52) ? 1.0 : 0.0);
                if (tL1 < tHit && wantFg > 0.5) {
                  vec2 p1 = winUV + rd.xy * tL1;
                  if (p1.x > 0.02 && p1.x < 0.98 && p1.y > 0.02 && p1.y < 0.98) {
                    float c1 = (unitType == 3) ? 14.0 : (hWall > 0.76 ? 7.0 : 6.0);
                    vec4 f1 = texture2D(uHomeAtlas, rimAtlasUV(p1, c1, 1.0 - heroFlip));
                    if (f1.a > 0.15) {
                      // Darker foreground silhouette adds strong layered depth against lit room
                      interiorDay = mix(interiorDay, f1.rgb * 0.72, f1.a * 0.88);
                      interiorNight = mix(interiorNight, f1.rgb * roomLampCol * litGain * 1.10, f1.a * 0.88);
                    }
                  }
                }

                // ---- Window Clutter Decals on Glass Plane (z = 0, ~30% of windows + forced FOR RENT) ----
                float hasClutter = (unitType == 4) ? 1.0 : ((unitType != 5 && hClut < 0.30) ? 1.0 : 0.0);
                if (hasClutter > 0.5) {
                  float clutCell = (unitType == 4) ? 31.0 : (24.0 + floor(fract(hClut * 23.7) * 7.0));
                  float clutFlip = (unitType == 4) ? 0.0 : step(0.5, fract(hClut * 53.1));
                  vec2 clutUV = rimAtlasUV(winUV, clutCell, clutFlip);
                  vec4 clC = texture2D(uHomeAtlas, clutUV);
                  vec4 clM = texture2D(uHomeMask, clutUV);
                  if (clC.a > 0.08) {
                    // Silhouettes on sill (cat, plants) darken cleanly against glowing room; paper/posters catch warm backlight
                    float isSilhouette = step(24.5, clutCell) * step(clutCell, 26.5);
                    vec3 clDay = clC.rgb * 0.95;
                    vec3 clNight = mix(clC.rgb * roomLampCol * (0.45 + litGain * 1.15), clC.rgb * 0.16, isSilhouette);
                    if (unitType == 4) clNight = clC.rgb * (0.28 + litGain * 1.45);
                    interiorDay = mix(interiorDay, clDay, clC.a);
                    interiorNight = mix(interiorNight, clNight, clC.a);
                  }
                  if (clM.g > 0.08) {
                    // Twinkling warm golden fairy lights!
                    float twink = 0.78 + 0.22 * sin(uTime * 2.4 + winUV.x * 28.0 + hClut * 40.0);
                    accentGlow += vec3(1.00, 0.84, 0.46) * clM.g * twink * (0.35 + uNight * 3.4);
                  }
                }

                // ---- Blinds & Curtains (4 styles: 0=none, 1=roller, 2=venetian, 3=curtains) ----
                int blindStyle = int(mod(floor(hBlind * 4.0) + parity2, 4.0));
                if (unitType == 3 || unitType == 4 || unitType == 5) blindStyle = 0;
                float closeAmt = rimBlindClose(uCityHour, hBlind, hSleep);
                float blindMask = 0.0;
                float blindTransmit = 0.28;
                vec3 blindCol = mix(vec3(0.84, 0.80, 0.73), mix(vec3(0.76, 0.72, 0.66), secCol, 0.45), fract(hBlind * 11.3));

                if (blindStyle == 1) {
                  // Roller blind pulling smoothly down from top with weighted hem bar
                  float dropY = 1.0 - closeAmt * 0.80;
                  blindMask = smoothstep(dropY - 0.015, dropY + 0.015, winUV.y);
                  float hem = step(abs(winUV.y - dropY), 0.014);
                  blindCol = mix(blindCol, blindCol * 0.72, hem);
                  blindTransmit = 0.30;
                } else if (blindStyle == 2) {
                  // Venetian blinds with anti-aliased horizontal slats & warm light slits at night
                  float dropY = 1.0 - closeAmt * 0.84;
                  float inVen = smoothstep(dropY - 0.015, dropY + 0.015, winUV.y);
                  float slat = 0.5 + 0.5 * sin(winUV.y * 88.0);
                  slat = mix(smoothstep(0.18, 0.52, slat), 0.72, aaH);
                  blindMask = inVen * mix(0.55, 0.96, slat);
                  blindCol = mix(vec3(0.82, 0.80, 0.76), vec3(0.68, 0.65, 0.60), 1.0 - slat);
                  blindTransmit = mix(0.55, 0.16, slat);
                } else if (blindStyle == 3) {
                  // Draped curtains drawn smoothly inward from both left & right edges
                  float cEdge = 0.07 + closeAmt * 0.37;
                  float inCurt = max(1.0 - smoothstep(cEdge - 0.02, cEdge + 0.02, winUV.x),
                                     smoothstep(1.0 - cEdge - 0.02, 1.0 - cEdge + 0.02, winUV.x));
                  float pleat = 0.84 + 0.16 * sin(winUV.x * 64.0);
                  blindMask = inCurt;
                  blindCol *= pleat;
                  blindTransmit = 0.26;
                }

                if (blindMask > 0.01) {
                  interiorDay = mix(interiorDay, blindCol * 0.80, blindMask * 0.92);
                  vec3 litBlind = (interiorNight + screenGlow * 0.35) * blindTransmit * blindCol;
                  interiorNight = mix(interiorNight, litBlind, blindMask * 0.90);
                  screenGlow *= 1.0 - blindMask * 0.82;
                  accentGlow *= 1.0 - blindMask * 0.65;
                }

                // Cast animated screen colour subtly onto the window glass itself (TV room glow!)
                vec3 screenGlassWash = screenCol * screenActive * 0.42 * (0.25 + 0.75 * uNight);

                // Subtle wraparound corner-glass chamfer shading on wide units
                if (unitType == 2) {
                  float edgeWrap = smoothstep(0.10, 0.0, winUV.x) + smoothstep(0.90, 1.0, winUV.x);
                  reflDay = mix(reflDay, reflDay * 1.18, edgeWrap * 0.5);
                }

                // Combine day & night interior + glass reflections
                vec3 dayGlassBase = vec3(0.52, 0.63, 0.70);
                vec3 dayDiffuse = mix(dayGlassBase, interiorDay * 1.08, (1.0 - dayFresnel) * 0.86);
                vec3 nightDiffuse = vec3(0.02, 0.03, 0.045);
                vec3 detailAlb = mix(dayDiffuse, nightDiffuse, uNight);

                vec3 dayGlow = interiorDay * (1.0 - dayFresnel) * 0.42
                             + reflDay * dayFresnel * 0.48
                             + screenGlow * 0.25 + accentGlow * 0.20;
                vec3 nightGlow = (interiorNight + screenGlow + accentGlow + screenGlassWash) * (1.0 - nightFresnel * 0.48)
                               + reflNight * nightFresnel * 0.32;
                vec3 detailEm = mix(dayGlow, nightGlow, uNight);

                // Smooth crossfade between near interior-mapped room and cheap far-LOD hint
                vec3 finalGlassAlb = mix(farGlassAlb, detailAlb, detailFade);
                albedo = mix(albedo, finalGlassAlb, glassMask);
                rimWallEm = mix(farEm, detailEm, detailFade);
              } else {
                // Fast far-LOD / stone path (zero room atlas texture reads!)
                albedo = mix(albedo, farGlassAlb, farWinFrac * 0.78);
                rimWallEm = farEm;
              }

              // Plants: balcony window boxes (skipped on upper floor of double-height) + trailing vines
              float winCol = floor(arc / 2.75);
              float hasBox = step(0.62, rimH1(vec2(winCol, flIdx + 17.0))) * (1.0 - skipSlab);
              float boxBand = smoothstep(0.12, 0.18, flF) * (1.0 - smoothstep(0.28, 0.34, flF));
              vec3 leafCol = mix(vec3(0.18, 0.39, 0.16), vec3(0.31, 0.52, 0.21), rimH2(vec2(winCol, flIdx)));
              float boxMask = hasBox * boxBand * upright;

              float vCol = floor(arc / 7.2);
              float vSeed = rimH1(vec2(vCol, 91.0));
              float hasVine = step(0.83, vSeed);
              float vStart = 5.0 + rimH2(vec2(vCol, 3.0)) * 22.0;
              float vLen = 5.0 + rimH1(vec2(vCol, 7.0)) * 14.0;
              float vInY = step(vStart, fl) * step(fl, vStart + vLen);
              float vWave = 0.5 + 0.18 * sin(h * 0.35 + vSeed * 40.0);
              float vLocal = fract(arc / 7.2);
              float vBand = (1.0 - smoothstep(0.08, 0.22 + aaW * 0.25, abs(vLocal - vWave))) * hasVine * vInY * upright;
              float plantK = clamp(boxMask * (1.0 - aaH * 0.45) + vBand, 0.0, 1.0);
              albedo = mix(albedo, leafCol, plantK * 0.88);
              rimWallEm *= 1.0 - plantK * 0.82;
              rimGlassK *= 1.0 - plantK;
            }

            // Horizontal soffits / floors inside recessed sky streets & plazas
            if (upright < 0.5) {
              albedo = vRimN.y > 0.0 ? vec3(0.68, 0.64, 0.58) : vec3(0.46, 0.38, 0.30);
              rimWallEm = vec3(0.0);
              rimGlassK = 0.0;
            }

            diffuseColor.rgb *= albedo;
          }`)
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.14, rimGlassK * (1.0 - rimAA));`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            vec3 em = rimWallEm;
            // (Claude 12-09) kill the night "white wall": windows seen edge-on or up close no longer blow out
            float rimNdv = abs(dot(normalize(normal), normalize(vViewPosition)));
            em *= mix(0.06, 1.0, smoothstep(0.03, 0.35, rimNdv));
            em *= mix(0.22, 1.0, smoothstep(25.0, 450.0, vHzD));
            totalEmissiveRadiance += em;
          }`);
    };
    rimWallMat.customProgramCacheKey = () => "rimWallHomesV1";
  }

  // Far rim wall: 160-segment cylinder covering yProm..yTop (640 tris, 1 DC)
  {
    const b = makeBuilder();
    b.addBand(RG, yProm, RG, yTop, 160, 0, PI2, false, 0, 1);
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, farGroup);
  }

  // Mid/Near upper rim wall: 384-segment revolved wall with 3 real 4 m recessed sky streets
  {
    const b = makeBuilder();
    const prof = [[RG, yProm + PLAZA_H]];
    for (const sf of SKY_FLOORS) {
      const y0 = yProm + sf * FLOOR_H;
      const y1 = y0 + FLOOR_H;
      if (y1 < yTop - 2) {
        prof.push([RG, y0], [RG - 4.0, y0], [RG - 4.0, y1], [RG, y1]);
      }
    }
    prof.push([RG, yTop]);
    for (let i = 0; i < prof.length - 1; i++) {
      b.addBand(prof[i][0], prof[i][1], prof[i + 1][0], prof[i + 1][1], 384, 0, PI2, false, 0, 1);
    }
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, midGroup);
  }

  // Mid/Near bottom 3 floors with 32 real 20 m recessed plazas (±80 m at each fin)
  {
    const b = makeBuilder();
    const y0 = yProm, y1 = yProm + PLAZA_H;
    const rIn = RG - 20.0;
    const pHalfA = 80.0 / RG; // ±80 m either side of each fin
    for (let i = 0; i < N_FINS; i++) {
      const aFin = i * FIN_STEP;
      const a0 = aFin - pHalfA;
      const a1 = aFin + pHalfA;
      const aNext0 = (i + 1) * FIN_STEP - pHalfA;
      // Recessed plaza back wall at r = RG - 20 (6 segments)
      b.addBand(rIn, y0, rIn, y1, 6, a0, a1, false);
      // Plaza floor slab at y0 (upward normal: from RG inward to rIn)
      b.addBand(RG, y0, rIn, y0, 6, a0, a1, false);
      // Plaza ceiling soffit at y1 (downward normal: from rIn outward to RG)
      b.addBand(rIn, y1, RG, y1, 6, a0, a1, false);
      // Side return walls at a0 (faces +tan) and a1 (faces -tan)
      b.addQuad(ptAt(RG, y0, a0), ptAt(rIn, y0, a0), ptAt(rIn, y1, a0), ptAt(RG, y1, a0));
      b.addQuad(ptAt(rIn, y0, a1), ptAt(RG, y0, a1), ptAt(RG, y1, a1), ptAt(rIn, y1, a1));
      // Normal outer shopfront wall between plazas at r = RG (10 segments)
      b.addBand(RG, y0, RG, y1, 10, a1, aNext0, false);
    }
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, midGroup);
  }
