FILE: wedge-lab.html (NEW)
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>The Wedge — 3D Look Test Lab</title>
  <style>
    :root {
      --bg-panel: rgba(24, 22, 20, 0.82);
      --border: rgba(235, 220, 195, 0.22);
      --cream: #efe6d4;
      --muted: #b6aa96;
      --accent: #e07133;
      --accent-hi: #f28c4b;
      --teal: #589994;
    }
    * { box-sizing: border-box; user-select: none; }
    html, body {
      margin: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #14171f;
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      color: var(--cream);
    }
    #canvas-host {
      position: fixed;
      inset: 0;
    }
    .hud {
      position: fixed;
      top: 16px;
      left: 16px;
      width: 286px;
      padding: 14px 16px;
      background: var(--bg-panel);
      backdrop-filter: blur(10px);
      border: 1px solid var(--border);
      border-radius: 12px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.38);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .hud-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
    }
    .hud-title {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .hud-tag {
      font-size: 11px;
      color: var(--accent-hi);
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .section-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.09em;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .variant-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
    }
    .btn {
      appearance: none;
      border: 1px solid var(--border);
      background: rgba(255, 248, 236, 0.06);
      color: var(--cream);
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.16s, border-color 0.16s, transform 0.08s;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .btn:hover {
      background: rgba(255, 248, 236, 0.13);
      border-color: rgba(235, 220, 195, 0.42);
    }
    .btn:active { transform: translateY(1px); }
    .btn.center { justify-content: center; flex-direction: column; gap: 2px; padding: 8px 4px; }
    .btn .sub { font-size: 10px; font-weight: 400; color: var(--muted); }
    .btn.active {
      background: rgba(224, 113, 51, 0.24);
      border-color: var(--accent-hi);
      color: #fff6ea;
    }
    .btn.active .sub { color: #ffd9be; }
    .toggle-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .pill {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      padding: 2px 7px;
      border-radius: 99px;
      background: rgba(255, 255, 255, 0.09);
      color: var(--muted);
    }
    .btn.active .pill {
      background: var(--accent);
      color: #1c120b;
      font-weight: 700;
    }
    .desc {
      font-size: 12px;
      line-height: 1.45;
      color: #d6cbb8;
      background: rgba(0, 0, 0, 0.24);
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid rgba(255, 248, 236, 0.08);
    }
    .stats {
      position: fixed;
      bottom: 14px;
      left: 16px;
      padding: 8px 12px;
      background: var(--bg-panel);
      backdrop-filter: blur(8px);
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 11.5px;
      color: var(--muted);
      display: flex;
      gap: 14px;
      font-variant-numeric: tabular-nums;
    }
    .stats strong { color: var(--cream); font-weight: 600; }
    .hint {
      position: fixed;
      bottom: 14px;
      right: 16px;
      padding: 7px 11px;
      background: var(--bg-panel);
      backdrop-filter: blur(8px);
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 11px;
      color: var(--muted);
    }
  </style>
  <script type="importmap">
  {
    "imports": {
      "three": "https://unpkg.com/three@0.187.0/build/three.module.js",
      "three/addons/": "https://unpkg.com/three@0.187.0/examples/jsm/"
    }
  }
  </script>
</head>
<body>
  <div id="canvas-host"></div>

  <aside class="hud">
    <div class="hud-header">
      <div class="hud-title">The Wedge</div>
      <div class="hud-tag">Look Test</div>
    </div>

    <div>
      <div class="section-label">Hull Variant (~9 m)</div>
      <div class="variant-row">
        <button class="btn center active" data-variant="A">
          <span>Var A</span>
          <span class="sub">Chunky</span>
        </button>
        <button class="btn center" data-variant="B">
          <span>Var B</span>
          <span class="sub">Wide / Flat</span>
        </button>
        <button class="btn center" data-variant="C">
          <span>Var C</span>
          <span class="sub">Tall Canopy</span>
        </button>
      </div>
    </div>

    <div>
      <div class="section-label">Configuration</div>
      <div class="toggle-list">
        <button class="btn active" id="btn-boosters">
          <span>Boosters Attached</span>
          <span class="pill" id="pill-boosters">ON</span>
        </button>
        <button class="btn active" id="btn-legs">
          <span>Landing Legs</span>
          <span class="pill" id="pill-legs">DOWN</span>
        </button>
        <button class="btn" id="btn-night">
          <span>Lighting</span>
          <span class="pill" id="pill-night">DAY</span>
        </button>
      </div>
    </div>

    <div class="desc" id="variant-desc">
      <strong>Variant A — Chunky / Rounded:</strong> Plump hand-riveted lifting body, cozy rounded canopy brow, and sturdy wide-set gear.
    </div>
  </aside>

  <div class="stats" id="stats-bar">
    <span>Length: <strong id="stat-len">8.9 m</strong></span>
    <span>Triangles: <strong id="stat-tris">—</strong></span>
    <span>Meshes: <strong id="stat-meshes">—</strong></span>
  </div>

  <div class="hint">Drag to orbit · Scroll to zoom · Right-drag to pan</div>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

    // =========================================================================
    //  STANDALONE EXPORTABLE MODEL BUILDER — NO PAGE GLOBALS
    //  Paste buildWedge() directly into the game (requires THREE + mergeGeometries)
    // =========================================================================
    export function buildWedge(variant = 'A', opts = {}) {
      // --- 1. One shared procedural texture + material set (cached on function) ---
      if (!buildWedge._shared) {
        const mkCanvas = (w, h, draw) => {
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          draw(c.getContext('2d'), w, h);
          return c;
        };
        const toTex = (canvas, isColor = true, repX = 1, repY = 1) => {
          const t = new THREE.CanvasTexture(canvas);
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(repX, repY);
          t.anisotropy = 4;
          if (isColor) t.colorSpace = THREE.SRGBColorSpace;
          return t;
        };
        const mulberry = (seed) => {
          let a = seed >>> 0;
          return () => {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
          };
        };

        // Riveted cream/off-white hull texture + matching bump
        const hullRand = mulberry(4217);
        const hullColorCanvas = mkCanvas(1024, 1024, (ctx, w, h) => {
          ctx.fillStyle = '#e5dcc7';
          ctx.fillRect(0, 0, w, h);

          // Panel grid with slight per-panel warm tonal variation
          const cols = 6, rows = 8;
          const pw = w / cols, ph = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const x = c * pw, y = r * ph;
              const d = (hullRand() - 0.5) * 16;
              const rr = Math.round(229 + d);
              const gg = Math.round(220 + d * 0.95);
              const bb = Math.round(199 + d * 0.85);
              ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
              ctx.fillRect(x + 2, y + 2, pw - 4, ph - 4);

              // Subtle grime streaks running aft
              const grd = ctx.createLinearGradient(x, y, x, y + ph);
              grd.addColorStop(0, `rgba(74, 58, 42, ${0.03 + hullRand() * 0.06})`);
              grd.addColorStop(0.5, 'rgba(74, 58, 42, 0.0)');
              grd.addColorStop(1, `rgba(60, 48, 36, ${0.04 + hullRand() * 0.05})`);
              ctx.fillStyle = grd;
              ctx.fillRect(x + 2, y + 2, pw - 4, ph - 4);

              // Chipped paint / worn edge highlight along seams
              ctx.strokeStyle = 'rgba(255, 250, 238, 0.35)';
              ctx.lineWidth = 2;
              ctx.strokeRect(x + 3.5, y + 3.5, pw - 7, ph - 7);

              // Dark seam groove
              ctx.strokeStyle = 'rgba(56, 48, 40, 0.55)';
              ctx.lineWidth = 2.2;
              ctx.strokeRect(x + 1, y + 1, pw - 2, ph - 2);

              // Rivets along panel perimeter
              const step = 18;
              ctx.fillStyle = 'rgba(84, 72, 60, 0.58)';
              for (let rx = x + 10; rx <= x + pw - 10; rx += step) {
                for (const ry of [y + 9, y + ph - 9]) {
                  ctx.beginPath();
                  ctx.arc(rx, ry, 2.0, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
              for (let ry = y + 24; ry <= y + ph - 24; ry += step) {
                for (const rx of [x + 9, x + pw - 9]) {
                  ctx.beginPath();
                  ctx.arc(rx, ry, 2.0, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            }
          }

          // Subtle hand-brushed scuffing and soot flecks
          for (let i = 0; i < 650; i++) {
            const x = hullRand() * w, y = hullRand() * h;
            const len = 8 + hullRand() * 34;
            ctx.strokeStyle = hullRand() > 0.35
              ? `rgba(76, 62, 48, ${0.03 + hullRand() * 0.07})`
              : `rgba(252, 246, 234, ${0.05 + hullRand() * 0.08})`;
            ctx.lineWidth = 0.8 + hullRand() * 1.6;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + (hullRand() - 0.5) * 6, y + len);
            ctx.stroke();
          }
        });

        const hullBumpCanvas = mkCanvas(1024, 1024, (ctx, w, h) => {
          ctx.fillStyle = '#808080';
          ctx.fillRect(0, 0, w, h);
          const cols = 6, rows = 8;
          const pw = w / cols, ph = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const x = c * pw, y = r * ph;
              ctx.strokeStyle = '#303030';
              ctx.lineWidth = 3;
              ctx.strokeRect(x + 1, y + 1, pw - 2, ph - 2);
              const step = 18;
              ctx.fillStyle = '#d4d4d4';
              for (let rx = x + 10; rx <= x + pw - 10; rx += step) {
                for (const ry of [y + 9, y + ph - 9]) {
                  ctx.beginPath();
                  ctx.arc(rx, ry, 2.1, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
              for (let ry = y + 24; ry <= y + ph - 24; ry += step) {
                for (const rx of [x + 9, x + pw - 9]) {
                  ctx.beginPath();
                  ctx.arc(rx, ry, 2.1, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            }
          }
        });

        // Dark ceramic heat-shield tile texture + bump
        const tileRand = mulberry(9183);
        const tileColorCanvas = mkCanvas(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#181a1e';
          ctx.fillRect(0, 0, w, h);
          const cols = 12, rows = 16;
          const tw = w / cols, th = h / rows;
          for (let r = 0; r < rows; r++) {
            const offset = (r % 2) * (tw * 0.5);
            for (let c = -1; c <= cols; c++) {
              const x = c * tw + offset;
              const y = r * th;
              const v = 34 + Math.floor(tileRand() * 22);
              const warm = Math.floor(tileRand() * 8);
              ctx.fillStyle = `rgb(${v + warm}, ${v + Math.floor(warm * 0.5)}, ${v + 4})`;
              ctx.fillRect(x + 1.5, y + 1.5, tw - 3, th - 3);
              // Subtle scorch smudge
              if (tileRand() > 0.65) {
                ctx.fillStyle = `rgba(92, 74, 58, ${0.06 + tileRand() * 0.08})`;
                ctx.fillRect(x + 2, y + 2, tw - 4, th - 4);
              }
            }
          }
        });
        const tileBumpCanvas = mkCanvas(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#202020';
          ctx.fillRect(0, 0, w, h);
          const cols = 12, rows = 16;
          const tw = w / cols, th = h / rows;
          for (let r = 0; r < rows; r++) {
            const offset = (r % 2) * (tw * 0.5);
            for (let c = -1; c <= cols; c++) {
              const x = c * tw + offset, y = r * th;
              const g = 148 + Math.floor(((r * 7 + c * 13) % 5) * 8);
              ctx.fillStyle = `rgb(${g},${g},${g})`;
              ctx.fillRect(x + 2, y + 2, tw - 4, th - 4);
            }
          }
        });

        // Orange booster texture with hazard stripes, seams & soot
        const boostRand = mulberry(7741);
        const boosterCanvas = mkCanvas(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#d85c24';
          ctx.fillRect(0, 0, w, h);

          // Slight weathered streaks
          for (let i = 0; i < 320; i++) {
            const x = boostRand() * w, y = boostRand() * h;
            ctx.fillStyle = boostRand() > 0.4
              ? `rgba(60, 28, 12, ${0.04 + boostRand() * 0.08})`
              : `rgba(255, 196, 140, ${0.04 + boostRand() * 0.06})`;
            ctx.fillRect(x, y, 2 + boostRand() * 5, 14 + boostRand() * 44);
          }

          // Circumferential welded bands + rivets
          for (const y of [76, 170, 268, 366, 444]) {
            ctx.fillStyle = 'rgba(42, 22, 12, 0.45)';
            ctx.fillRect(0, y, w, 4);
            ctx.fillStyle = 'rgba(255, 220, 185, 0.22)';
            ctx.fillRect(0, y + 4, w, 2);
            ctx.fillStyle = 'rgba(48, 26, 14, 0.55)';
            for (let rx = 8; rx < w; rx += 16) {
              ctx.beginPath();
              ctx.arc(rx, y - 6, 1.8, 0, Math.PI * 2);
              ctx.arc(rx, y + 10, 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Cream accent band near upper mid
          ctx.fillStyle = '#e6dac4';
          ctx.fillRect(0, 132, w, 34);
          ctx.fillStyle = '#332820';
          ctx.fillRect(0, 132, w, 3);
          ctx.fillRect(0, 163, w, 3);

          // Black & yellow diagonal hazard stripes (upper & lower bands)
          const drawHazard = (y0, bandH) => {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, y0, w, bandH);
            ctx.clip();
            ctx.fillStyle = '#e8b92e';
            ctx.fillRect(0, y0, w, bandH);
            ctx.fillStyle = '#1c1a18';
            const stripe = 26;
            for (let x = -bandH * 2; x < w + bandH * 2; x += stripe * 2) {
              ctx.beginPath();
              ctx.moveTo(x, y0);
              ctx.lineTo(x + stripe, y0);
              ctx.lineTo(x + stripe - bandH, y0 + bandH);
              ctx.lineTo(x - bandH, y0 + bandH);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
            ctx.fillStyle = 'rgba(24,18,14,0.65)';
            ctx.fillRect(0, y0, w, 3);
            ctx.fillRect(0, y0 + bandH - 3, w, 3);
          };
          drawHazard(82, 34);
          drawHazard(394, 34);

          // Exhaust soot darkening near aft end (bottom of UV)
          const soot = ctx.createLinearGradient(0, h * 0.78, 0, h);
          soot.addColorStop(0, 'rgba(2