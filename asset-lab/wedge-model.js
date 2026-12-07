// The Wedge model as an ES module for lab pages. Source of truth: gallery-3d/src/36a-wedge-model.js (round 20).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function buildWedge(variant = 'B', opts = {}) {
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

        // Riveted cream/off-white hull texture + bump
        const hullRand = mulberry(4217);
        // (Claude 12-07, Steven: keep the colour, lose the graph-paper grid.) Aircraft-style skin:
        // long strips of uneven height, staggered seams like brickwork, ONE rivet line per seam,
        // a few screwed access hatches, soft streaks. Tiles seamlessly (panels wrap across the edges).
        const HULL_TEX = 1024;
        const hullLayout = (() => {
          const W = HULL_TEX, H = HULL_TEX;
          const rowsH = [];
          let y = 0;
          while (y < H) {
            let rh = 150 + Math.floor(hullRand() * 130);
            if (H - (y + rh) < 140) rh = H - y;           // last row closes the tile exactly
            rowsH.push([y, rh]);
            y += rh;
          }
          const panels = [];
          for (const [ry, rh] of rowsH) {
            const cuts = [];
            let x = hullRand() * W;
            const start = x;
            while (x < start + W - 180) { cuts.push(x % W); x += 230 + hullRand() * 260; }
            cuts.sort((a, b) => a - b);
            for (let i = 0; i < cuts.length; i++) {
              const x0 = cuts[i];
              const x1 = i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + W;   // last panel wraps
              panels.push({ x: x0, y: ry, w: x1 - x0, h: rh, tone: (hullRand() - 0.5) * 12 });
            }
          }
          const hatches = [];
          for (let i = 0; i < 4; i++) {
            const p = panels[Math.floor(hullRand() * panels.length)];
            const hw = 60 + hullRand() * 50, hh = 40 + hullRand() * 40;
            if (p.w < hw + 60 || p.h < hh + 50) continue;
            hatches.push({ x: p.x + 30 + hullRand() * (p.w - hw - 60), y: p.y + 25 + hullRand() * (p.h - hh - 50), w: hw, h: hh });
          }
          return { panels, rowsH, hatches };
        })();
        // draw something that may cross the right edge twice, so the tile wraps cleanly
        const wrapDraw = (x, wPx, fn) => { fn(x); if (x + wPx > HULL_TEX) fn(x - HULL_TEX); };
        const drawSkin = (ctx, w, h, bump) => {
          const { panels, rowsH, hatches } = hullLayout;
          ctx.fillStyle = bump ? '#808080' : '#e5dcc7';
          ctx.fillRect(0, 0, w, h);
          for (const p of panels) {
            if (!bump) {
              const d = p.tone;
              wrapDraw(p.x, p.w, (x) => {
                ctx.fillStyle = `rgb(${Math.round(229 + d)},${Math.round(220 + d * 0.95)},${Math.round(199 + d * 0.85)})`;
                ctx.fillRect(x, p.y, p.w, p.h);
                const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);   // soft oil-can shading
                g.addColorStop(0, 'rgba(255,250,238,0.10)');
                g.addColorStop(1, 'rgba(70,56,42,0.07)');
                ctx.fillStyle = g;
                ctx.fillRect(x, p.y, p.w, p.h);
              });
            }
            // vertical seam at the panel's left edge + one rivet column beside it
            wrapDraw(p.x, 12, (x) => {
              ctx.fillStyle = bump ? '#3a3a3a' : 'rgba(58,48,38,0.45)';
              ctx.fillRect(x - 1, p.y, 2, p.h);
              ctx.fillStyle = bump ? '#cfcfcf' : 'rgba(92,78,62,0.42)';
              for (let ry = p.y + 12; ry < p.y + p.h - 6; ry += 16) {
                ctx.beginPath(); ctx.arc(x + 7, ry, 1.7, 0, Math.PI * 2); ctx.fill();
              }
            });
          }
          // horizontal seams between strips: one seam line + one rivet row
          for (const [ry] of rowsH) {
            ctx.fillStyle = bump ? '#3a3a3a' : 'rgba(58,48,38,0.5)';
            ctx.fillRect(0, ry - 1, w, 2);
            if (!bump) { ctx.fillStyle = 'rgba(255,250,238,0.25)'; ctx.fillRect(0, ry + 1, w, 1); }
            ctx.fillStyle = bump ? '#cfcfcf' : 'rgba(92,78,62,0.42)';
            for (let rx = 6; rx < w; rx += 16) {
              ctx.beginPath(); ctx.arc(rx, ry + 7, 1.7, 0, Math.PI * 2); ctx.fill();
            }
          }
          // a few access hatches with corner screws
          for (const k of hatches) {
            wrapDraw(k.x, k.w, (x) => {
              ctx.strokeStyle = bump ? '#404040' : 'rgba(58,48,38,0.5)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.roundRect(x, k.y, k.w, k.h, 8);
              ctx.stroke();
              ctx.fillStyle = bump ? '#d8d8d8' : 'rgba(80,68,54,0.6)';
              for (const [sx, sy] of [[6, 6], [k.w - 6, 6], [6, k.h - 6], [k.w - 6, k.h - 6]]) {
                ctx.beginPath(); ctx.arc(x + sx, k.y + sy, 2.4, 0, Math.PI * 2); ctx.fill();
              }
            });
          }
          if (!bump) {
            // light weathering: a few long soft streaks + fine speckle, no scratches grid
            for (let i = 0; i < 40; i++) {
              const x = hullRand() * w, y = hullRand() * h, len = 60 + hullRand() * 160;
              const g = ctx.createLinearGradient(0, y, 0, y + len);
              g.addColorStop(0, `rgba(84,68,50,${0.05 + hullRand() * 0.05})`);
              g.addColorStop(1, 'rgba(84,68,50,0)');
              ctx.fillStyle = g;
              wrapDraw(x, 8, (xx) => ctx.fillRect(xx, y, 3 + hullRand() * 5, len));
            }
            for (let i = 0; i < 2500; i++) {
              ctx.fillStyle = hullRand() > 0.5 ? 'rgba(80,66,50,0.06)' : 'rgba(255,250,240,0.06)';
              ctx.fillRect(hullRand() * w, hullRand() * h, 2, 2);
            }
          }
        };
        const hullColorCanvas = mkCanvas(HULL_TEX, HULL_TEX, (ctx, w, h) => drawSkin(ctx, w, h, false));
        const hullBumpCanvas = mkCanvas(HULL_TEX, HULL_TEX, (ctx, w, h) => drawSkin(ctx, w, h, true));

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
              const x = c * tw + offset, y = r * th;
              const v = 34 + Math.floor(tileRand() * 22);
              const warm = Math.floor(tileRand() * 8);
              ctx.fillStyle = `rgb(${v + warm}, ${v + Math.floor(warm * 0.5)}, ${v + 4})`;
              ctx.fillRect(x + 1.5, y + 1.5, tw - 3, th - 3);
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
          for (let i = 0; i < 320; i++) {
            const x = boostRand() * w, y = boostRand() * h;
            ctx.fillStyle = boostRand() > 0.4
              ? `rgba(60, 28, 12, ${0.04 + boostRand() * 0.08})`
              : `rgba(255, 196, 140, ${0.04 + boostRand() * 0.06})`;
            ctx.fillRect(x, y, 2 + boostRand() * 5, 14 + boostRand() * 44);
          }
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
          ctx.fillStyle = '#e6dac4';
          ctx.fillRect(0, 132, w, 34);
          ctx.fillStyle = '#332820';
          ctx.fillRect(0, 132, w, 3);
          ctx.fillRect(0, 163, w, 3);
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
          const soot = ctx.createLinearGradient(0, h * 0.78, 0, h);
          soot.addColorStop(0, 'rgba(26, 18, 14, 0)');
          soot.addColorStop(1, 'rgba(20, 14, 10, 0.55)');
          ctx.fillStyle = soot;
          ctx.fillRect(0, h * 0.78, w, h * 0.22);
        });

        // Dorsal fuel tank texture
        const tankCanvas = mkCanvas(512, 256, (ctx, w, h) => {
          ctx.fillStyle = '#c8c1b2';
          ctx.fillRect(0, 0, w, h);
          const r = mulberry(5521);
          for (let i = 0; i < 220; i++) {
            ctx.fillStyle = r() > 0.5
              ? `rgba(255,255,255,${0.04 + r() * 0.06})`
              : `rgba(55,48,40,${0.05 + r() * 0.07})`;
            ctx.fillRect(r() * w, r() * h, 18 + r() * 48, 1 + r() * 2);
          }
          ctx.fillStyle = '#c97834';
          ctx.fillRect(0, h * 0.38, w, h * 0.24);
          ctx.fillStyle = '#2d2620';
          ctx.fillRect(0, h * 0.38, w, 3);
          ctx.fillRect(0, h * 0.62 - 3, w, 3);
          ctx.fillStyle = '#2b241d';
          ctx.font = 'bold 18px monospace';
          ctx.fillText('LOX / METHANE - 4.2 BAR', 24, h * 0.53);
          ctx.fillText('NO STEP', 368, h * 0.53);
        });

        // Cockpit center instrument pod texture (gauges + glowing radar MFD + annunciators)
        const dashCanvas = mkCanvas(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#1f1d1a';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#3c3730';
          ctx.lineWidth = 6;
          ctx.strokeRect(8, 8, w - 16, h - 16);

          // Top row: 3 main flight gauges (Airspeed, Artificial Horizon, Altimeter)
          const drawDial = (cx, cy, r, label, accent, needleAng) => {
            ctx.fillStyle = '#0e1211';
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#6c6358';
            ctx.lineWidth = 5;
            ctx.stroke();
            // Tick marks
            for (let i = 0; i < 12; i++) {
              const a = (i / 12) * Math.PI * 2;
              ctx.strokeStyle = i % 3 === 0 ? accent : '#a89f90';
              ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
              ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
              ctx.stroke();
            }
            ctx.fillStyle = '#d6cab6';
            ctx.font = 'bold 14px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(label, cx, cy + r * 0.52);
            // Needle
            ctx.strokeStyle = '#fff2d8';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(cx - Math.cos(needleAng) * 10, cy - Math.sin(needleAng) * 10);
            ctx.lineTo(cx + Math.cos(needleAng) * (r - 12), cy + Math.sin(needleAng) * (r - 12));
            ctx.stroke();
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.arc(cx, cy, 5, 0, Math.PI * 2);
            ctx.fill();
          };

          // Artificial horizon in center
          const hx = 256, hy = 104, hr = 68;
          ctx.save();
          ctx.beginPath();
          ctx.arc(hx, hy, hr, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = '#296b8c';
          ctx.fillRect(hx - hr, hy - hr, hr * 2, hr);
          ctx.fillStyle = '#754624';
          ctx.fillRect(hx - hr, hy, hr * 2, hr);
          ctx.strokeStyle = '#fff5e0';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(hx - hr, hy);
          ctx.lineTo(hx + hr, hy);
          ctx.stroke();
          for (const dy of [-26, -13, 13, 26]) {
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(hx - 18, hy + dy);
            ctx.lineTo(hx + 18, hy + dy);
            ctx.stroke();
          }
          // Orange aircraft reference wing
          ctx.strokeStyle = '#ff9a3d';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(hx - 34, hy); ctx.lineTo(hx - 10, hy); ctx.lineTo(hx - 10, hy + 8);
          ctx.moveTo(hx + 34, hy); ctx.lineTo(hx + 10, hy); ctx.lineTo(hx + 10, hy + 8);
          ctx.stroke();
          ctx.restore();
          ctx.strokeStyle = '#6c6358';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(hx, hy, hr, 0, Math.PI * 2);
          ctx.stroke();

          drawDial(98, 108, 56, 'IAS', '#7cf0c2', -0.9);
          drawDial(414, 108, 56, 'ALT', '#f8b954', 0.55);

          // Mid-left & mid-right smaller gauges (VSI & Torque/Fuel)
          drawDial(92, 256, 48, 'VSI', '#f8b954', -0.2);
          drawDial(420, 256, 48, 'TRQ', '#ff7b47', -1.4);

          // Center glowing green MFD / proximity radar screen
          const sx = 162, sy = 196, sw = 188, sh = 132;
          ctx.fillStyle = '#081b18';
          ctx.fillRect(sx, sy, sw, sh);
          ctx.strokeStyle = '#53625b';
          ctx.lineWidth = 5;
          ctx.strokeRect(sx, sy, sw, sh);
          // Grid & radar rings
          ctx.strokeStyle = 'rgba(72, 232, 184, 0.28)';
          ctx.lineWidth = 1.5;
          for (let gx = sx + 24; gx < sx + sw; gx += 24) {
            ctx.beginPath(); ctx.moveTo(gx, sy + 4); ctx.lineTo(gx, sy + sh - 4); ctx.stroke();
          }
          for (let gy = sy + 24; gy < sy + sh; gy += 24) {
            ctx.beginPath(); ctx.moveTo(sx + 4, gy); ctx.lineTo(sx + sw - 4, gy); ctx.stroke();
          }
          const rcx = sx + sw * 0.5, rcy = sy + sh * 0.62;
          ctx.strokeStyle = 'rgba(98, 255, 206, 0.65)';
          ctx.beginPath(); ctx.arc(rcx, rcy, 24, Math.PI, 0); ctx.stroke();
          ctx.beginPath(); ctx.arc(rcx, rcy, 48, Math.PI, 0); ctx.stroke();
          // Skyscraper canyon corridor lines on MFD
          ctx.strokeStyle = '#6dffcb';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx + 20, sy + 22, 24, 68);
          ctx.strokeRect(sx + sw - 44, sy + 22, 24, 68);
          // Player wedge triangle blip
          ctx.fillStyle = '#ffbe55';
          ctx.beginPath();
          ctx.moveTo(rcx, rcy - 10);
          ctx.lineTo(rcx - 8, rcy + 8);
          ctx.lineTo(rcx + 8, rcy + 8);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#7dffcf';
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'left';
          ctx.fillText('HDG 042  AGL 0.8m', sx + 12, sy + 18);

          // Annunciator warning strip & lower switch labels
          const labels = [
            ['RCS OK', '#58f2a8'],
            ['CHIN CLR', '#62dfff'],
            ['SHLD OPN', '#f7b94a'],
            ['FUEL 92%', '#58f2a8'],
            ['GEAR DN', '#58f2a8'],
            ['BSTR ARM', '#ff7947']
          ];
          for (let i = 0; i < labels.length; i++) {
            const bx = 26 + (i % 3) * 158;
            const by = 352 + Math.floor(i / 3) * 44;
            ctx.fillStyle = '#121210';
            ctx.fillRect(bx, by, 144, 32);
            ctx.strokeStyle = labels[i][1];
            ctx.lineWidth = 2;
            ctx.strokeRect(bx + 2, by + 2, 140, 28);
            ctx.fillStyle = labels[i][1];
            ctx.font = 'bold 15px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(labels[i][0], bx + 72, by + 21);
          }

          ctx.fillStyle = '#9a8f7f';
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('MSTR   AVION   RCS   SHLD   FLOOD   IGN', 256, 488);
        });

        // Overhead switch panel texture
        const overheadCanvas = mkCanvas(256, 512, (ctx, w, h) => {
          ctx.fillStyle = '#201e1c';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#524b42';
          ctx.lineWidth = 5;
          ctx.strokeRect(6, 6, w - 12, h - 12);
          ctx.fillStyle = '#e2cfa8';
          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('OVERHEAD BUS', w * 0.5, 34);
          const rows = ['BATT 1 / 2', 'AVIONICS', 'CHIN HEAT', 'SHUTTER', 'NAV / ANT', 'RED FLOOD', 'BOOST SEP'];
          for (let i = 0; i < rows.length; i++) {
            const y = 74 + i * 58;
            ctx.strokeStyle = '#3d3832';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(18, y - 22); ctx.lineTo(w - 18, y - 22); ctx.stroke();
            ctx.fillStyle = '#d4c6ae';
            ctx.font = 'bold 14px monospace';
            ctx.textAlign = 'left';
            ctx.fillText(rows[i], 24, y);
            // Status LED dot
            ctx.fillStyle = i === 5 ? '#ff4636' : (i === 6 ? '#f5a638' : '#5ef2a5');
            ctx.beginPath();
            ctx.arc(w - 34, y - 5, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        // Clipboard flight chart texture
        const chartCanvas = mkCanvas(256, 320, (ctx, w, h) => {
          ctx.fillStyle = '#efe5ce';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#c5b89e';
          ctx.lineWidth = 1.5;
          for (let x = 24; x < w; x += 28) {
            ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, h - 16); ctx.stroke();
          }
          for (let y = 24; y < h; y += 28) {
            ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke();
          }
          // Drawn city tower blocks
          ctx.fillStyle = 'rgba(72, 86, 98, 0.25)';
          for (const [bx, by, bw, bh] of [[32, 54, 44, 52], [116, 48, 50, 56], [184, 60, 42, 46], [36, 140, 48, 54], [122, 138, 46, 56]]) {
            ctx.fillRect(bx, by, bw, bh);
            ctx.strokeStyle = '#4f5d69';
            ctx.strokeRect(bx, by, bw, bh);
          }
          // Red hand-drawn route line through the 9 m street
          ctx.strokeStyle = '#c94328';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 5]);
          ctx.beginPath();
          ctx.moveTo(96, 232);
          ctx.lineTo(96, 122);
          ctx.lineTo(176, 122);
          ctx.lineTo(176, 44);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath(); ctx.arc(176, 44, 10, 0, Math.PI * 2); ctx.stroke();
          // Notes at bottom
          ctx.fillStyle = '#2d2620';
          ctx.font = 'bold 14px monospace';
          ctx.fillText('SKY CITY CORRIDOR 9m', 24, 258);
          ctx.font = '12px monospace';
          ctx.fillText('1. CHIN SHLD: OPEN', 24, 278);
          ctx.fillText('2. WATCH TOWER WIND', 24, 296);
        });

        // Magnetic compass dial texture
        const compassCanvas = mkCanvas(128, 64, (ctx, w, h) => {
          ctx.fillStyle = '#121514';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#f2e8d2';
          ctx.font = 'bold 20px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('33   N   03', w * 0.5, 40);
          ctx.strokeStyle = '#ff7e36';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(w * 0.5, 6); ctx.lineTo(w * 0.5, h - 6); ctx.stroke();
        });

        const hullMap = toTex(hullColorCanvas, true, 0.9, 0.9);
        const hullBump = toTex(hullBumpCanvas, false, 0.9, 0.9);
        const tileMap = toTex(tileColorCanvas, true, 2.6, 2.6);
        const tileBump = toTex(tileBumpCanvas, false, 2.6, 2.6);
        const boosterMap = toTex(boosterCanvas, true, 1, 1);
        const tankMap = toTex(tankCanvas, true, 1, 1);
        const dashMap = toTex(dashCanvas, true, 1, 1);
        const overheadMap = toTex(overheadCanvas, true, 1, 1);
        const chartMap = toTex(chartCanvas, true, 1, 1);
        const compassMap = toTex(compassCanvas, true, 1, 1);

        buildWedge._shared = {
          hull: new THREE.MeshStandardMaterial({
            map: hullMap,
            bumpMap: hullBump,
            bumpScale: 0.016,
            roughness: 0.64,
            metalness: 0.14,
            vertexColors: true
          }),
          patchSage: new THREE.MeshStandardMaterial({
            color: 0x728a7c,
            bumpMap: hullBump,
            bumpScale: 0.012,
            roughness: 0.72,
            metalness: 0.18
          }),
          patchOchre: new THREE.MeshStandardMaterial({
            color: 0xc27b3c,
            bumpMap: hullBump,
            bumpScale: 0.012,
            roughness: 0.68,
            metalness: 0.16
          }),
          patchSteel: new THREE.MeshStandardMaterial({
            color: 0xa6a39a,
            bumpMap: hullBump,
            bumpScale: 0.010,
            roughness: 0.46,
            metalness: 0.58
          }),
          heatShield: new THREE.MeshStandardMaterial({
            map: tileMap,
            bumpMap: tileBump,
            bumpScale: 0.020,
            roughness: 0.86,
            metalness: 0.08,
            vertexColors: true
          }),
          shutterTile: new THREE.MeshStandardMaterial({
            map: tileMap,
            bumpMap: tileBump,
            bumpScale: 0.020,
            roughness: 0.85,
            metalness: 0.10,
            vertexColors: true
          }),
          darkMetal: new THREE.MeshStandardMaterial({
            color: 0x353330,
            roughness: 0.54,
            metalness: 0.62
          }),
          canopyPale: new THREE.MeshStandardMaterial({
            color: 0xd8d3c8,
            roughness: 0.42,
            metalness: 0.48
          }),
          rubberSeal: new THREE.MeshStandardMaterial({
            color: 0x161616,
            roughness: 0.92,
            metalness: 0.04
          }),
          bareMetal: new THREE.MeshStandardMaterial({
            color: 0x918d84,
            roughness: 0.40,
            metalness: 0.74
          }),
          copperPipe: new THREE.MeshStandardMaterial({
            color: 0xb67247,
            roughness: 0.45,
            metalness: 0.68
          }),
          fuelTank: new THREE.MeshStandardMaterial({
            map: tankMap,
            roughness: 0.48,
            metalness: 0.46
          }),
          boosterOrange: new THREE.MeshStandardMaterial({
            map: boosterMap,
            roughness: 0.58,
            metalness: 0.18
          }),
          engineBell: new THREE.MeshStandardMaterial({
            color: 0x45413e,
            roughness: 0.44,
            metalness: 0.78,
            side: THREE.DoubleSide
          }),
          interiorWall: new THREE.MeshStandardMaterial({
            color: 0x47453e,
            roughness: 0.82,
            metalness: 0.16
          }),
          interiorDark: new THREE.MeshStandardMaterial({
            color: 0x262522,
            roughness: 0.84,
            metalness: 0.14
          }),
          seatFabric: new THREE.MeshStandardMaterial({
            color: 0x935935,
            roughness: 0.90,
            metalness: 0.04
          }),
          harnessMat: new THREE.MeshStandardMaterial({
            color: 0x2c3430,
            roughness: 0.88,
            metalness: 0.06
          }),
          redAccent: new THREE.MeshStandardMaterial({
            color: 0xc22f24,
            roughness: 0.44,
            metalness: 0.24
          }),
          woodBoard: new THREE.MeshStandardMaterial({
            color: 0x7c5432,
            roughness: 0.76,
            metalness: 0.05
          }),
          chartMat: new THREE.MeshStandardMaterial({
            map: chartMap,
            roughness: 0.86,
            metalness: 0.02
          }),
          compassMat: new THREE.MeshStandardMaterial({
            map: compassMap,
            emissiveMap: compassMap,
            emissive: new THREE.Color(0xffaa55),
            emissiveIntensity: 0.35,
            roughness: 0.4
          }),
          canopyGlass: new THREE.MeshStandardMaterial({
            color: 0xaad4de,
            roughness: 0.08,
            metalness: 0.14,
            transparent: true,
            opacity: 0.20,
            depthWrite: false,
            side: THREE.DoubleSide
          }),
          dashMat: new THREE.MeshStandardMaterial({
            map: dashMap,
            emissiveMap: dashMap,
            emissive: new THREE.Color(0xffe1b0),
            emissiveIntensity: 0.42,
            roughness: 0.45,
            metalness: 0.12
          }),
          overheadMat: new THREE.MeshStandardMaterial({
            map: overheadMap,
            emissiveMap: overheadMap,
            emissive: new THREE.Color(0xff9c5a),
            emissiveIntensity: 0.32,
            roughness: 0.55,
            metalness: 0.12
          }),
          floodBulb: new THREE.MeshStandardMaterial({
            color: 0x992018,
            emissive: new THREE.Color(0xff2c1c),
            emissiveIntensity: 0.2,
            roughness: 0.3
          }),
          engineGlow: new THREE.MeshStandardMaterial({
            color: 0xff8a3d,
            emissive: new THREE.Color(0xff6b24),
            emissiveIntensity: 1.4,
            roughness: 0.35,
            metalness: 0.0
          }),
          antennaLight: new THREE.MeshStandardMaterial({
            color: 0xff8b2e,
            emissive: new THREE.Color(0xff6d1a),
            emissiveIntensity: 1.2,
            roughness: 0.25
          }),
          navRed: new THREE.MeshStandardMaterial({
            color: 0xd9362b,
            emissive: new THREE.Color(0xff2b1f),
            emissiveIntensity: 0.9,
            roughness: 0.25
          }),
          navGreen: new THREE.MeshStandardMaterial({
            color: 0x2cc96b,
            emissive: new THREE.Color(0x28f078),
            emissiveIntensity: 0.9,
            roughness: 0.25
          })
        };
      }

      // Per-instance clones only for dynamic night-mode emissives
      const S = buildWedge._shared;
      const M = {
        ...S,
        dashMat: S.dashMat.clone(),
        overheadMat: S.overheadMat.clone(),
        compassMat: S.compassMat.clone(),
        floodBulb: S.floodBulb.clone(),
        engineGlow: S.engineGlow.clone(),
        antennaLight: S.antennaLight.clone(),
        navRed: S.navRed.clone(),
        navGreen: S.navGreen.clone()
      };

      // --- 2. Shared body specs (~6.2 m long, ~2.16 m fuselage, ~8.5 m wingspan) + Canopy Variants ---
      const BODY = {
        rearZ: -2.48,       // aft transom
        bulkZ: 0.44,        // cockpit rear bulkhead
        collarZ: 0.54,      // front edge of cream rear hull collar
        halfW: 1.08,        // slimmer rear hull width = 2.16 m (tapers to 1.94 m at cockpit collar)
        deckH: 1.28,        // rear deck height above cockpit floor
        bellyDrop: 0.26,    // belly depth below cockpit floor
        groundYLocal: -0.82,// pads touch y = -0.82 in bodyGroup -> bodyGroup.y = 0.82 puts pads at y = 0
        boosterX: 1.70,     // under-wing pylon centerline (~40% half-span)
        boosterR: 0.42,     // booster radius
        boosterLen: 4.80,
        pilotX: 0.36,       // +X is port (pilot left when facing +Z)
        passX: -0.36,       // -X is starboard (passenger right)
        seatPanY: 0.45,
        eyeY: 1.20,
        eyeZ: 0.98
      };

      const WING = {
        halfSpan: 4.25,     // 8.50 m total span tip-to-tip
        rootX: 0.82,        // embedded inside hull chine so wing grows cleanly from body
        rootY: 0.34,        // mid-low chine height at root
        leZ0: 0.72,         // projected leading edge Z at centerline
        rootChord: 2.65,    // centerline root chord
        tipChord: 1.10,     // wingtip chord
        sweepRad: 25 * Math.PI / 180,
        dihedralRad: 4 * Math.PI / 180,
        rootThick: 0.34,
        tipThick: 0.12
      };
      const wingSpanMeters = WING.halfSpan * 2;
      const wingAreaM2 = 0.5 * (WING.rootChord + WING.tipChord) * wingSpanMeters;

      const CANOPY_VARIANTS = {
        A: {
          name: 'A',
          noseZ: 3.06,
          roofY: 1.62,
          overheadY: 1.47,
          compassY: 1.24,
          compassZ: 2.18,
          chinDrop: -0.14
        },
        B: {
          name: 'B',
          noseZ: 3.04,
          roofY: 1.60,
          overheadY: 1.46,
          compassY: 1.26,
          compassZ: 2.18,
          chinDrop: -0.13
        },
        C: {
          name: 'C',
          noseZ: 2.98,
          roofY: 1.80,
          overheadY: 1.66,
          compassY: 1.38,
          compassZ: 2.34,
          chinDrop: -0.17
        }
      };
      const V = CANOPY_VARIANTS[variant] || CANOPY_VARIANTS.B;
      const engineBellTipZ = BODY.rearZ - 0.66; // -3.14
      const totalLength = V.noseZ - engineBellTipZ;
      const hullWidth = wingSpanMeters;
      const totalWidthWithBoosters = wingSpanMeters;

      // --- 3. Geometry helpers ---
      const normalizeForMerge = (g, hasVC = false) => {
        const geo = g.index ? g.toNonIndexed() : g.clone();
        if (!geo.attributes.normal) geo.computeVertexNormals();
        if (!geo.attributes.uv) {
          const n = geo.attributes.position.count;
          geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
        }
        if (hasVC && !geo.attributes.color) {
          const n = geo.attributes.position.count;
          const arr = new Float32Array(n * 3).fill(1.0);
          geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
        }
        for (const key of Object.keys(geo.attributes)) {
          if (key !== 'position' && key !== 'normal' && key !== 'uv' && !(hasVC && key === 'color')) {
            geo.deleteAttribute(key);
          }
        }
        return geo;
      };

      const mergeBucket = (geos, mat, cast = true, receive = true, hasVC = false) => {
        if (!geos.length) return null;
        const norm = geos.map((g) => normalizeForMerge(g, hasVC));
        const merged = mergeGeometries(norm, false);
        norm.forEach((g) => g.dispose());
        geos.forEach((g) => g.dispose());
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = cast;
        mesh.receiveShadow = receive;
        return mesh;
      };

      const placed = (geo, pos, rot, scale) => {
        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion().setFromEuler(
          rot ? new THREE.Euler(rot[0], rot[1], rot[2], 'XYZ') : new THREE.Euler()
        );
        m.compose(
          pos ? new THREE.Vector3(pos[0], pos[1], pos[2]) : new THREE.Vector3(),
          q,
          scale ? new THREE.Vector3(scale[0], scale[1], scale[2]) : new THREE.Vector3(1, 1, 1)
        );
        geo.applyMatrix4(m);
        return geo;
      };

      const addStrut = (bucket, a, b, rad = 0.030, segs = 8) => {
        const va = new THREE.Vector3(...a);
        const vb = new THREE.Vector3(...b);
        const dir = vb.clone().sub(va);
        const len = dir.length();
        if (len < 0.001) return;
        const mid = va.clone().add(vb).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        const geo = new THREE.CylinderGeometry(rad, rad, len, segs);
        geo.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
        bucket.push(geo);
      };

      const addQuad = (bucket, a, b, c, d) => {
        const g = new THREE.BufferGeometry();
        const verts = new Float32Array([...a, ...b, ...c, ...a, ...c, ...d]);
        g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2));
        g.computeVertexNormals();
        bucket.push(g);
      };

      const addTri = (bucket, a, b, c) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...a, ...b, ...c]), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0.5, 1]), 2));
        g.computeVertexNormals();
        bucket.push(g);
      };

      // --- 4. Rear Lifting-Body Hull Profile (z = -2.48 .. +0.54) ---
      const rearLen = BODY.collarZ - BODY.rearZ;
      const rearProfile = (t) => {
        // t = 0 at aft transom (-2.48), t = 1 at cockpit collar (+0.54)
        const z = BODY.rearZ + t * rearLen;
        // Slimmer mid-rear body (~1.08 m halfW), tapers gently into the 0.97 m cockpit cabin collar
        let w;
        if (t < 0.16) {
          w = BODY.halfW * (0.86 + 0.14 * (t / 0.16));
        } else if (t < 0.62) {
          w = BODY.halfW;
        } else {
          const u = (t - 0.62) / 0.38;
          const ease = u * u * (3 - 2 * u);
          w = THREE.MathUtils.lerp(BODY.halfW, 0.97, ease);
        }
        // Upper deck crown rises toward cockpit bulkhead roof arch
        const collarTop = V.name === 'C' ? 1.66 : 1.48;
        const aftSlope = t < 0.25 ? 0.90 + 0.10 * (t / 0.25) : 1.0;
        const foreRise = t > 0.55 ? Math.pow((t - 0.55) / 0.45, 1.35) * (collarTop - BODY.deckH) : 0;
        const topY = BODY.deckH * aftSlope + foreRise;
        // Belly slightly lifts at aft transom and forward collar
        const tailLift = t < 0.15 ? (1 - t / 0.15) * 0.08 : 0;
        const foreLift = t > 0.72 ? ((t - 0.72) / 0.28) * 0.10 : 0;
        const botY = -BODY.bellyDrop + tailLift + foreLift;
        return { z, w, topY, botY };
      };

      const buildRearShell = (isBelly) => {
        const zSegs = 20;
        const uSegs = isBelly ? 16 : 20;
        const positions = [], uvs = [], colors = [], indices = [];
        const rings = [];

        for (let i = 0; i <= zSegs; i++) {
          const t = i / zSegs;
          const { z, w, topY, botY } = rearProfile(t);
          const chineY = botY + (topY - botY) * 0.22;
          const pts = [];
          for (let j = 0; j <= uSegs; j++) {
            const u = j / uSegs;
            const ang = u * Math.PI;
            const c = Math.cos(ang), s = Math.sin(ang);
            let x, y;
            if (!isBelly) {
              const sx = Math.sign(c) * Math.pow(Math.abs(c), 0.84);
              const sy = Math.pow(s, 0.72);
              x = sx * w;
              y = chineY + sy * (topY - chineY);
            } else {
              const sx = -Math.sign(c) * Math.pow(Math.abs(c), 0.86);
              const sy = Math.pow(s, 0.58);
              x = sx * (w * 1.008);
              y = chineY - sy * (chineY - botY);
            }
            pts.push({ x, y, z, u, t, chineProx: Math.abs(u - 0.5) * 2 });
          }
          rings.push(pts);
        }

        const stride = uSegs + 1;
        for (let i = 0; i <= zSegs; i++) {
          for (let j = 0; j <= uSegs; j++) {
            const p = rings[i][j];
            positions.push(p.x, p.y, p.z);
            uvs.push(p.u * 1.35, p.t * 1.5);
            const edgeWear = p.chineProx > 0.82 ? 0.87 : 1.0;
            const aftSoot = p.t < 0.16 ? 0.82 + 0.18 * (p.t / 0.16) : 1.0;
            const v = edgeWear * aftSoot;
            colors.push(v, v * 0.99, v * 0.97);
          }
        }
        for (let i = 0; i < zSegs; i++) {
          for (let j = 0; j < uSegs; j++) {
            const a = i * stride + j;
            const b = (i + 1) * stride + j;
            const c = (i + 1) * stride + (j + 1);
            const d = i * stride + (j + 1);
            indices.push(a, d, b, b, d, c);
          }
        }
        // Cap aft transom (i = 0) and front bulkhead closure (i = zSegs)
        const addCap = (ringIdx, flip) => {
          const ring = rings[ringIdx];
          const prof = rearProfile(ringIdx === 0 ? 0 : 1);
          const cy = isBelly ? (prof.botY + 0.12) : (prof.topY * 0.38);
          // (Claude 12-07) The cap gets its OWN vertices with flat UVs. It used to reuse the side ring's
          // vertices, so the panel texture smeared to one line and the normals pointed sideways (dark back).
          const centerIdx = positions.length / 3;
          const UV_M = 0.9; // metres per texture repeat, roughly matching the side panels
          positions.push(0, cy, ring[0].z);
          uvs.push(0.5, 0.5 + cy / UV_M);
          colors.push(0.84, 0.82, 0.80);
          const base = positions.length / 3;
          for (let j = 0; j <= uSegs; j++) {
            const src = ringIdx * stride + j;
            const px = positions[src * 3], py = positions[src * 3 + 1], pz = positions[src * 3 + 2];
            positions.push(px, py, pz);
            uvs.push(0.5 + px / UV_M, 0.5 + py / UV_M);
            colors.push(colors[src * 3], colors[src * 3 + 1], colors[src * 3 + 2]);
          }
          for (let j = 0; j < uSegs; j++) {
            const a = base + j;
            const b = base + j + 1;
            if (flip) indices.push(centerIdx, b, a);
            else indices.push(centerIdx, a, b);
          }
        };
        addCap(0, true);    // (Claude 12-07) was facing inward, so the back of the hull was see-through
        addCap(zSegs, true);

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
      };

      const deckYAt = (x, z) => {
        const t = THREE.MathUtils.clamp((z - BODY.rearZ) / rearLen, 0.02, 0.98);
        const { w, topY, botY } = rearProfile(t);
        const chineY = botY + (topY - botY) * 0.22;
        const frac = THREE.MathUtils.clamp(Math.abs(x) / Math.max(0.01, w), 0, 1);
        const s = Math.sqrt(Math.max(0, 1 - frac * frac));
        return chineY + Math.pow(s, 0.72) * (topY - chineY);
      };
      const bellyYAt = (x, z) => {
        const t = THREE.MathUtils.clamp((z - BODY.rearZ) / rearLen, 0.02, 0.98);
        const { w, topY, botY } = rearProfile(t);
        const chineY = botY + (topY - botY) * 0.22;
        const frac = THREE.MathUtils.clamp(Math.abs(x) / Math.max(0.01, w), 0, 1);
        const s = Math.sqrt(Math.max(0, 1 - frac * frac));
        return chineY - Math.pow(s, 0.58) * (chineY - botY);
      };

      // --- 5. Root group & material buckets ---
      const root = new THREE.Group();
      root.name = `Wedge_${V.name}`;
      const bodyGroup = new THREE.Group();
      bodyGroup.name = 'HullAssembly';
      root.add(bodyGroup);

      const bHull = [buildRearShell(false)];
      const bHeat = [buildRearShell(true)];
      const bDark = [];
      const bMetal = [];
      const bCopper = [];
      const bPatchSage = [];
      const bPatchOchre = [];
      const bPatchSteel = [];
      const bIntWall = [];
      const bIntDark = [];
      const bSeat = [];
      const bHarness = [];
      const bRed = [];
      const bWood = [];
      const bGlass = [];

      // --- 6. Mismatched hand-bolted patch panels & chine rub rails on rear hull ---
      const addPatchPanel = (bucket, x, z, pw, pl, thick = 0.024) => {
        const y = deckYAt(x, z);
        const roll = Math.atan2(deckYAt(x + 0.12, z) - deckYAt(x - 0.12, z), 0.24);
        const pitch = -Math.atan2(deckYAt(x, z + 0.12) - deckYAt(x, z - 0.12), 0.24);
        bucket.push(placed(new THREE.BoxGeometry(pw, thick, pl), [x, y + 0.010, z], [pitch, 0, roll]));
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const bx = x + sx * pw * 0.42;
            const bz = z + sz * pl * 0.42;
            bMetal.push(placed(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 6), [bx, deckYAt(bx, bz) + 0.024, bz], [pitch, 0, roll]));
          }
        }
      };
      addPatchPanel(bPatchSage, -0.58, -0.58, 0.44, 0.72);
      addPatchPanel(bPatchOchre, 0.56, -1.24, 0.42, 0.64);
      addPatchPanel(bPatchSteel, 0.52, -0.18, 0.36, 0.48);
      addPatchPanel(bPatchSage, -0.52, -1.82, 0.38, 0.50);

      // Chine bumper rub-rails along rear hull sides
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const t0 = 0.08 + i * 0.21;
          const p0 = rearProfile(t0);
          const p1 = rearProfile(t0 + 0.19);
          const cx = side * (p0.w + p1.w) * 0.5;
          const cy = ((p0.botY + (p0.topY - p0.botY) * 0.22) + (p1.botY + (p1.topY - p1.botY) * 0.22)) * 0.5;
          const cz = (p0.z + p1.z) * 0.5;
          const segLen = Math.hypot(p1.w - p0.w, p1.z - p0.z);
          const yaw = Math.atan2(side * (p1.w - p0.w), p1.z - p0.z);
          bDark.push(placed(new THREE.BoxGeometry(0.06, 0.07, segLen * 0.94), [cx, cy, cz], [0, yaw, 0]));
        }
      }

      // --- 6b. Swept Lifting-Body Wings (8.5 m span, 25 deg sweep, 4 deg dihedral, winglets & flaps) ---
      const wingPlanAt = (absX) => {
        const s = THREE.MathUtils.clamp(absX / WING.halfSpan, 0, 1);
        const leZ = WING.leZ0 - absX * Math.tan(WING.sweepRad);
        const chord = THREE.MathUtils.lerp(WING.rootChord, WING.tipChord, s);
        const teZ = leZ - chord;
        const thick = THREE.MathUtils.lerp(WING.rootThick, WING.tipThick, Math.pow(s, 0.85));
        const yMid = WING.rootY + Math.max(0, absX - WING.rootX) * Math.tan(WING.dihedralRad);
        return { s, leZ, teZ, chord, thick, yMid };
      };

      const wingSurfaceY = (absX, uChord, isUpper) => {
        const p = wingPlanAt(absX);
        // NACA-like cambered airfoil: blunt LE, max thickness near 30% chord, tapered TE
        const u = THREE.MathUtils.clamp(uChord, 0, 1);
        const halfT = p.thick * 0.5 * (
          2.969 * Math.sqrt(Math.max(0, u)) - 1.260 * u - 3.516 * u * u + 2.843 * u * u * u - 1.015 * u * u * u * u
        ) * 0.92;
        const camber = p.thick * 0.14 * Math.sin(u * Math.PI);
        return p.yMid + camber + (isUpper ? halfT : -halfT * 0.72);
      };

      const buildWingSkin = (side, isUpper) => {
        const spanSegs = 12;
        const chordSegs = 10;
        const positions = [], uvs = [], colors = [], indices = [];
        for (let i = 0; i <= spanSegs; i++) {
          const sf = i / spanSegs;
          const absX = THREE.MathUtils.lerp(WING.rootX, WING.halfSpan, sf);
          const p = wingPlanAt(absX);
          for (let j = 0; j <= chordSegs; j++) {
            const uf = j / chordSegs;
            const z = THREE.MathUtils.lerp(p.leZ, p.teZ, uf);
            const y = wingSurfaceY(absX, uf, isUpper);
            positions.push(side * absX, y, z);
            uvs.push(sf * 2.2, uf * 1.4);
            const leWear = uf < 0.14 ? 0.86 + uf : 1.0;
            const rootShade = sf < 0.12 ? 0.90 + sf * 0.8 : 1.0;
            const v = leWear * rootShade;
            colors.push(v, v * 0.99, v * 0.97);
          }
        }
        const stride = chordSegs + 1;
        for (let i = 0; i < spanSegs; i++) {
          for (let j = 0; j < chordSegs; j++) {
            const a = i * stride + j;
            const b = (i + 1) * stride + j;
            const c = (i + 1) * stride + (j + 1);
            const d = i * stride + (j + 1);
            const flip = (side > 0) === isUpper;   // (Claude 12-07) was inverted: top skin faced down
            if (flip) indices.push(a, b, d, b, c, d);
            else indices.push(a, d, b, b, d, c);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
      };

      for (const side of [-1, 1]) {
        bHull.push(buildWingSkin(side, true));
        bHeat.push(buildWingSkin(side, false));

        // Wingtip closure + orange-painted tip cap + canted winglet
        const tipP = wingPlanAt(WING.halfSpan);
        const tipX = side * WING.halfSpan;
        const wlH = 0.56;
        const wlCant = side * 0.28; // canted outward ~26 deg
        const wlShape = new THREE.Shape();
        wlShape.moveTo(0, 0);
        wlShape.lineTo(tipP.chord * 0.92, 0);
        wlShape.lineTo(tipP.chord * 0.44, wlH);
        wlShape.lineTo(0.06, wlH * 0.94);
        wlShape.closePath();
        const wlGeo = new THREE.ExtrudeGeometry(wlShape, {
          depth: 0.055,
          bevelEnabled: true,
          bevelThickness: 0.012,
          bevelSize: 0.010,
          bevelSegments: 2
        });
        wlGeo.translate(0, 0, -0.0275);
        wlGeo.rotateY(-Math.PI * 0.5);
        wlGeo.rotateZ(-wlCant);
        wlGeo.translate(tipX, tipP.yMid - 0.02, tipP.teZ + tipP.chord * 0.04);
        bPatchOchre.push(wlGeo);

        // Orange wingtip stripe fairing on upper wing near tip
        const stripeX = side * (WING.halfSpan - 0.24);
        const sp = wingPlanAt(WING.halfSpan - 0.24);
        const sTopY = wingSurfaceY(WING.halfSpan - 0.24, 0.45, true);
        bPatchOchre.push(placed(
          new THREE.BoxGeometry(0.46, 0.024, sp.chord * 0.72),
          [stripeX, sTopY + 0.008, (sp.leZ + sp.teZ) * 0.5],
          [0, side * WING.sweepRad * 0.5, side * WING.dihedralRad]
        ));

        // Mismatched Outer-Wilds patch panels on upper wing surface
        const wPatches = side > 0
          ? [[bPatchSage, 1.95, 0.36, 0.62, 0.58], [bPatchSteel, 3.10, 0.44, 0.46, 0.44]]
          : [[bPatchOchre, 2.15, 0.38, 0.58, 0.54], [bPatchSage, 3.25, 0.42, 0.44, 0.42]];
        for (const [bucket, pxAbs, uC, pw, pl] of wPatches) {
          const pp = wingPlanAt(pxAbs);
          const pz = THREE.MathUtils.lerp(pp.leZ, pp.teZ, uC);
          const py = wingSurfaceY(pxAbs, uC, true) + 0.012;
          bucket.push(placed(
            new THREE.BoxGeometry(pw, 0.020, pl),
            [side * pxAbs, py, pz],
            [0.04, side * WING.sweepRad * 0.4, side * WING.dihedralRad]
          ));
        }

        // Flap & aileron panel lines + visible underside hinge brackets along trailing edge
        for (const [x0, x1] of [[1.20, 2.35], [2.48, 3.82]]) {
          const xm = (x0 + x1) * 0.5;
          const pm = wingPlanAt(xm);
          const zSeam = THREE.MathUtils.lerp(pm.leZ, pm.teZ, 0.76);
          const yTop = wingSurfaceY(xm, 0.76, true);
          const yBot = wingSurfaceY(xm, 0.76, false);
          const segW = x1 - x0;
          const teYaw = Math.atan2(wingPlanAt(x1).teZ - wingPlanAt(x0).teZ, x1 - x0);
          bDark.push(placed(
            new THREE.BoxGeometry(segW, 0.014, 0.024),
            [side * xm, yTop + 0.006, zSeam],
            [0, -side * teYaw, side * WING.dihedralRad]
          ));
          // Two hinge fairing brackets per control surface
          for (const hf of [0.24, 0.76]) {
            const hx = THREE.MathUtils.lerp(x0, x1, hf);
            const hp = wingPlanAt(hx);
            const hz = THREE.MathUtils.lerp(hp.leZ, hp.teZ, 0.78);
            const hy = wingSurfaceY(hx, 0.78, false);
            bDark.push(placed(new THREE.BoxGeometry(0.055, 0.075, 0.24), [side * hx, hy - 0.032, hz]));
            bMetal.push(placed(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 6), [side * hx, hy - 0.055, hz - 0.06], [0, 0, Math.PI * 0.5]));
          }
        }
      }

      // --- 7. HELICOPTER COCKPIT INTERIOR (human scale: 1.8 m adults, floor y=0, pan y=0.45, eye y=1.20) ---
      // 7a. Cockpit Rear Bulkhead (z = +0.52) with soundproofing & bolted hatch into rear body
      const bkZ = 0.54;
      const bkTop = V.name === 'C' ? 1.66 : 1.48;
      // Bulkhead wall facing cockpit interior (+Z)
      bIntWall.push(placed(new THREE.BoxGeometry(1.82, bkTop - 0.02, 0.08), [0, bkTop * 0.5, bkZ]));
      // Soundproofing quilted side padding panels
      for (const side of [-1, 1]) {
        bIntDark.push(placed(new THREE.BoxGeometry(0.46, 0.82, 0.04), [side * 0.64, 0.72, bkZ + 0.045]));
      }
      // Bolted oval/rounded-rect access hatch to rear machinery bay
      bDark.push(placed(new THREE.BoxGeometry(0.62, 0.86, 0.06), [0, 0.74, bkZ + 0.04]));
      bPatchSteel.push(placed(new THREE.BoxGeometry(0.54, 0.78, 0.04), [0, 0.74, bkZ + 0.06]));
      // Hatch locking wheel & hinges
      bMetal.push(placed(new THREE.TorusGeometry(0.11, 0.016, 8, 16), [0, 0.78, bkZ + 0.11]));
      addStrut(bMetal, [-0.10, 0.78, bkZ + 0.11], [0.10, 0.78, bkZ + 0.11], 0.012, 6);
      addStrut(bMetal, [0, 0.68, bkZ + 0.11], [0, 0.88, bkZ + 0.11], 0.012, 6);
      bDark.push(placed(new THREE.BoxGeometry(0.05, 0.12, 0.05), [-0.29, 0.96, bkZ + 0.07]));
      bDark.push(placed(new THREE.BoxGeometry(0.05, 0.12, 0.05), [-0.29, 0.52, bkZ + 0.07]));
      // Cable conduits running up bulkhead corners
      for (const side of [-1, 1]) {
        addStrut(bCopper, [side * 0.82, 0.08, bkZ + 0.06], [side * 0.78, bkTop - 0.18, bkZ + 0.06], 0.018, 6);
      }

      // 7b. Cockpit Structural Floor, Center Keel Spine & Open Chin Window Bay
      // Solid floor pan under the seats (z = +0.54 .. +1.36)
      bIntDark.push(placed(new THREE.BoxGeometry(1.78, 0.10, 0.84), [0, -0.05, 0.95]));
      // Ceramic heat-shield under-pan directly beneath seat floor
      bHeat.push(placed(new THREE.BoxGeometry(1.76, 0.07, 0.84), [0, -0.13, 0.95]));
      // Center structural keel spine extending between the two chin windows (z = +1.36 .. +2.58)
      bIntDark.push(placed(new THREE.BoxGeometry(0.30, 0.14, 1.24), [0, -0.04, 1.98]));
      bHeat.push(placed(new THREE.BoxGeometry(0.32, 0.08, 1.22), [0, -0.14, 1.97]));
      // Raised narrow center console tunnel between seats (y = 0 .. 0.30)
      bIntWall.push(placed(new THREE.BoxGeometry(0.24, 0.26, 1.18), [0, 0.13, 1.14]));
      bDark.push(placed(new THREE.BoxGeometry(0.26, 0.04, 1.14), [0, 0.27, 1.14]));
      // Side sill beams framing outer edge of cockpit & chin window bay (x = ±0.88)
      for (const side of [-1, 1]) {
        bDark.push(placed(new THREE.BoxGeometry(0.11, 0.14, 2.02), [side * 0.88, 0.02, 1.54]));
        // Narrow outer scuff/kick plate along side edge of chin bay
        bMetal.push(placed(new THREE.BoxGeometry(0.09, 0.02, 1.12), [side * 0.79, 0.03, 1.94]));
      }
      // Perforated metal floor grating / heel rest strips over rear portion of chin bay (z = +1.38 .. +1.76)
      // Leaves wide open chin glass between & ahead of slats so pilots see the street straight down!
      for (const side of [-1, 1]) {
        // Longitudinal heel rails (pilot's heels rest here over the glass)
        for (const rx of [0.26, 0.46, 0.66]) {
          bMetal.push(placed(new THREE.BoxGeometry(0.038, 0.018, 0.44), [side * rx, 0.015, 1.58]));
        }
        // Cross grating bars
        for (const rz of [1.42, 1.54, 1.66, 1.78]) {
          bDark.push(placed(new THREE.BoxGeometry(0.62, 0.016, 0.026), [side * 0.48, 0.008, rz]));
        }
      }

      // 7c. Two Human-Scale Bucket Seats with 4-Point Harness (pilot left +X, passenger right -X)
      for (const sx of [BODY.pilotX, BODY.passX]) {
        const seatZ = 1.04;
        // Tubular steel seat mount frame (floor y=0 to pan y=0.45)
        for (const ox of [-0.22, 0.22]) {
          addStrut(bDark, [sx + ox, 0.0, seatZ - 0.18], [sx + ox, 0.39, seatZ - 0.18], 0.018, 6);
          addStrut(bDark, [sx + ox, 0.0, seatZ + 0.16], [sx + ox, 0.39, seatZ + 0.16], 0.018, 6);
          addStrut(bDark, [sx + ox, 0.39, seatZ - 0.20], [sx + ox, 0.39, seatZ + 0.18], 0.018, 6);
        }
        addStrut(bDark, [sx - 0.22, 0.20, seatZ + 0.16], [sx + 0.22, 0.20, seatZ + 0.16], 0.015, 6);
        // Bucket shell base + padded seat cushion (top at y = 0.45 m)
        bIntDark.push(placed(new THREE.BoxGeometry(0.54, 0.05, 0.48), [sx, 0.40, seatZ]));
        bSeat.push(placed(new THREE.BoxGeometry(0.50, 0.08, 0.46), [sx, 0.43, seatZ + 0.01]));
        // Side thigh bolsters
        for (const bx of [-0.24, 0.24]) {
          bSeat.push(placed(new THREE.BoxGeometry(0.06, 0.10, 0.44), [sx + bx, 0.47, seatZ + 0.01]));
        }
        // Padded backrest (slightly reclined 10 deg) + side shoulder bolsters
        bIntDark.push(placed(new THREE.BoxGeometry(0.52, 0.64, 0.06), [sx, 0.76, seatZ - 0.25], [-0.16, 0, 0]));
        bSeat.push(placed(new THREE.BoxGeometry(0.46, 0.60, 0.08), [sx, 0.77, seatZ - 0.21], [-0.16, 0, 0]));
        for (const bx of [-0.23, 0.23]) {
          bSeat.push(placed(new THREE.BoxGeometry(0.07, 0.50, 0.11), [sx + bx, 0.75, seatZ - 0.18], [-0.16, 0, 0]));
        }
        // Headrest
        bMetal.push(placed(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), [sx - 0.08, 1.11, seatZ - 0.31], [-0.16, 0, 0]));
        bMetal.push(placed(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), [sx + 0.08, 1.11, seatZ - 0.31], [-0.16, 0, 0]));
        bSeat.push(placed(new THREE.BoxGeometry(0.26, 0.18, 0.10), [sx, 1.22, seatZ - 0.32], [-0.12, 0, 0]));
        // 4-point harness shoulder straps & metal quick-release chest buckle
        for (const hx of [-0.12, 0.12]) {
          bHarness.push(placed(new THREE.BoxGeometry(0.055, 0.44, 0.025), [sx + hx, 0.80, seatZ - 0.15], [-0.16, 0, hx * 0.4]));
          bHarness.push(placed(new THREE.BoxGeometry(0.055, 0.025, 0.24), [sx + hx * 1.4, 0.48, seatZ - 0.04], [0, -hx * 0.8, 0]));
        }
        bMetal.push(placed(new THREE.CylinderGeometry(0.042, 0.042, 0.025, 10), [sx, 0.58, seatZ - 0.10], [Math.PI * 0.42, 0, 0]));
      }

      // 7d. Rudder / Anti-Torque Pedals on a Pedal Bar (suspended cleanly over the chin glass!)
      const pedZ = 2.12;
      const pedY = 0.21;
      // Cross torque tube / pedal bar mounted to center keel and side chin frame
      addStrut(bDark, [-0.82, pedY, pedZ], [0.82, pedY, pedZ], 0.020, 8);
      addStrut(bDark, [0, 0.02, pedZ - 0.08], [0, pedY, pedZ], 0.024, 8);
      // Four cast-metal pedals (2 for pilot, 2 for passenger) + pushrod linkages
      for (const sx of [BODY.pilotX, BODY.passX]) {
        for (const px of [-0.16, 0.16]) {
          const x = sx + px;
          // Pedal swing arm
          addStrut(bMetal, [x, pedY, pedZ], [x, pedY + 0.04, pedZ - 0.11], 0.012, 6);
          // Foot stirrup plate (ribbed cast aluminum look)
          bMetal.push(placed(new THREE.BoxGeometry(0.095, 0.17, 0.018), [x, pedY + 0.06, pedZ - 0.12], [-0.26, 0, 0]));
          bDark.push(placed(new THREE.BoxGeometry(0.098, 0.022, 0.036), [x, pedY - 0.02, pedZ - 0.13])); // heel stop bar
          // Linkage rod running back to center torque bellcrank
          addStrut(bCopper, [x, pedY - 0.02, pedZ + 0.04], [sx * 0.35, 0.04, pedZ - 0.24], 0.008, 5);
        }
      }

      // 7e. Dual Cyclic Control Sticks (between each pilot's knees)
      for (const sx of [BODY.pilotX, BODY.passX]) {
        const cz = 1.54;
        // Floor gimbal boot
        bIntDark.push(placed(new THREE.CylinderGeometry(0.042, 0.065, 0.09, 10), [sx, 0.045, cz]));
        // Classic curved helicopter gooseneck shaft
        addStrut(bDark, [sx, 0.08, cz], [sx, 0.34, cz + 0.07], 0.015, 8);
        addStrut(bDark, [sx, 0.34, cz + 0.07], [sx, 0.56, cz - 0.06], 0.015, 8);
        // Sculpted pistol grip + red trim coolie hat + trigger
        bIntDark.push(placed(new THREE.CylinderGeometry(0.023, 0.020, 0.14, 10), [sx, 0.62, cz - 0.08], [0.22, 0, 0]));
        bDark.push(placed(new THREE.BoxGeometry(0.056, 0.055, 0.055), [sx, 0.69, cz - 0.07], [0.22, 0, 0]));
        bRed.push(placed(new THREE.CylinderGeometry(0.014, 0.012, 0.018, 8), [sx, 0.72, cz - 0.08], [0.22, 0, 0]));
      }

      // 7f. Collective Pitch Lever (by pilot's left hip, x = +0.68)
      {
        const colX = 0.69;
        const pivZ = 0.88;
        bIntDark.push(placed(new THREE.BoxGeometry(0.08, 0.16, 0.24), [colX, 0.14, pivZ]));
        addStrut(bDark, [colX, 0.20, pivZ], [colX - 0.02, 0.49, pivZ + 0.44], 0.017, 8);
        // Twist-grip throttle sleeve
        bIntDark.push(placed(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 10), [colX - 0.02, 0.50, pivZ + 0.47], [Math.PI * 0.34, 0, 0]));
        // Switch head box at tip of collective
        bDark.push(placed(new THREE.BoxGeometry(0.065, 0.055, 0.095), [colX - 0.02, 0.56, pivZ + 0.57], [0.35, 0, 0]));
        bRed.push(placed(new THREE.BoxGeometry(0.022, 0.016, 0.022), [colX - 0.02, 0.59, pivZ + 0.56]));
      }

      // 7g. Slim Center Instrument Pod on Short Centre Post (leaves forward & chin views wide open!)
      {
        const podZ = 1.94;
        // Short center steel post rising from floor keel (y = 0 .. 0.56)
        bDark.push(placed(new THREE.CylinderGeometry(0.048, 0.062, 0.54, 10), [0, 0.27, podZ + 0.04]));
        // Base flange bolted to keel
        bMetal.push(placed(new THREE.CylinderGeometry(0.095, 0.105, 0.03, 8), [0, 0.02, podZ + 0.04]));
        // Instrument pod body (compact 0.48 m wide x 0.42 m tall; top at y = 0.90, well below eye y = 1.20!)
        const podTilt = -0.34; // tilted gently up toward pilots' eyes
        const podGroup = new THREE.Group();
        podGroup.position.set(0, 0.69, podZ);
        podGroup.rotation.x = podTilt;
        bodyGroup.add(podGroup);

        const podBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.18), M.interiorDark);
        podBox.castShadow = true;
        podBox.receiveShadow = true;
        podGroup.add(podBox);

        // Glare shield brow hood over top of pod
        const glareHood = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.028, 0.24), M.darkMetal);
        glareHood.position.set(0, 0.215, -0.03);
        podGroup.add(glareHood);

        // Glowing instrument faceplate facing pilots (-Z)
        const dashFace = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.39), M.dashMat);
        dashFace.position.set(0, 0, -0.092);
        dashFace.rotation.y = Math.PI;
        podGroup.add(dashFace);

        // Physical 3D metal bezels around round gauges + chunky toggle switches along bottom edge
        const podDetailsMetal = [];
        const podDetailsRed = [];
        // 3 top gauge bezels + 2 mid gauge bezels (matching dashCanvas layout)
        const bezels = [
          [0.140, 0.112, 0.050],
          [0.000, 0.116, 0.060],
          [-0.140, 0.112, 0.050],
          [0.144, 0.000, 0.043],
          [-0.144, 0.000, 0.043]
        ];
        for (const [bx, by, br] of bezels) {
          podDetailsMetal.push(placed(new THREE.TorusGeometry(br, 0.006, 6, 16), [bx, by, -0.094]));
        }
        // Row of 6 chunky metal toggle switches + red guarded master switch on lower lip
        for (let i = 0; i < 6; i++) {
          const tx = -0.175 + i * 0.070;
          podDetailsMetal.push(placed(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6), [tx, -0.165, -0.095], [Math.PI * 0.5, 0, 0]));
          podDetailsMetal.push(placed(new THREE.CylinderGeometry(0.004, 0.005, 0.028, 6), [tx, -0.160, -0.108], [Math.PI * 0.38, 0, 0]));
        }
        // Red flip guard on leftmost master switch
        podDetailsRed.push(placed(new THREE.BoxGeometry(0.026, 0.038, 0.024), [0.175, -0.162, -0.104]));
        podGroup.add(mergeBucket(podDetailsMetal, M.bareMetal, false, false));
        podGroup.add(mergeBucket(podDetailsRed, M.redAccent, false, false));
      }

      // 7h. Overhead Switch Panel + Dim Red Cockpit Flood Lamp
      {
        const ovY = V.overheadY;
        const ovZ = 1.46;
        const ovGroup = new THREE.Group();
        ovGroup.position.set(0, ovY, ovZ);
        ovGroup.rotation.x = 0.20; // angled slightly down-aft toward pilots
        bodyGroup.add(ovGroup);

        const ovBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.52), M.interiorDark);
        ovGroup.add(ovBox);

        const ovFace = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.48), M.overheadMat);
        ovFace.position.set(0, -0.034, 0);
        ovFace.rotation.x = Math.PI * 0.5;
        ovGroup.add(ovFace);

        // Overhead toggle switches sticking down
        const ovToggles = [];
        for (let i = 0; i < 6; i++) {
          const tz = -0.16 + i * 0.066;
          ovToggles.push(placed(new THREE.CylinderGeometry(0.004, 0.005, 0.026, 6), [-0.04, -0.046, tz], [0.2, 0, 0]));
          ovToggles.push(placed(new THREE.CylinderGeometry(0.004, 0.005, 0.026, 6), [0.02, -0.046, tz], [-0.2, 0, 0]));
        }
        ovGroup.add(mergeBucket(ovToggles, M.bareMetal, false, false));

        // Red cockpit flood light fixture at rear end of overhead panel
        const floodRim = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.024, 10), M.darkMetal);
        floodRim.position.set(0, -0.038, -0.22);
        ovGroup.add(floodRim);
        const floodLens = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), M.floodBulb);
        floodLens.position.set(0, -0.048, -0.22);
        ovGroup.add(floodLens);
      }

      // 7i. Magnetic Whiskey Compass on Upper Windscreen Center Frame
      {
        const cmpGroup = new THREE.Group();
        cmpGroup.position.set(0, V.compassY, V.compassZ);
        bodyGroup.add(cmpGroup);
        const cmpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.064, 12), M.darkMetal);
        cmpGroup.add(cmpBody);
        const cmpBracket = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.06, 0.04), M.bareMetal);
        cmpBracket.position.set(0, 0.052, 0.01);
        cmpGroup.add(cmpBracket);
        const cmpFace = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.034), M.compassMat);
        cmpFace.position.set(0, 0, -0.046);
        cmpFace.rotation.y = Math.PI;
        cmpGroup.add(cmpFace);
      }

      // 7j. Clipboard / Flight Chart (clipped to right side of center console, easily glanced at!)
      {
        const cbGroup = new THREE.Group();
        cbGroup.position.set(-0.18, 0.34, 1.48);
        cbGroup.rotation.set(-0.62, 0.34, 0.16);
        bodyGroup.add(cbGroup);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.26, 0.012), M.woodBoard);
        cbGroup.add(board);
        const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.23), M.chartMat);
        paper.position.set(0, -0.006, 0.007);
        cbGroup.add(paper);
        const clip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.026, 0.018), M.bareMetal);
        clip.position.set(0, 0.115, 0.008);
        cbGroup.add(clip);
      }

      // 7k. Red Fire Extinguisher strapped on rear bulkhead between the seats
      {
        const fx = 0.0, fy = 0.26, fz = 0.62;
        bRed.push(placed(new THREE.CylinderGeometry(0.058, 0.058, 0.32, 12), [fx, fy, fz]));
        bRed.push(placed(new THREE.SphereGeometry(0.058, 10, 8), [fx, fy + 0.16, fz]));
        bDark.push(placed(new THREE.CylinderGeometry(0.018, 0.024, 0.06, 8), [fx, fy + 0.23, fz]));
        bMetal.push(placed(new THREE.BoxGeometry(0.02, 0.018, 0.08), [fx, fy + 0.25, fz + 0.03])); // trigger handle
        // Black hose & cone horn
        addStrut(bIntDark, [fx + 0.04, fy + 0.23, fz + 0.02], [fx + 0.07, fy + 0.08, fz + 0.04], 0.010, 6);
        bIntDark.push(placed(new THREE.ConeGeometry(0.026, 0.08, 8), [fx + 0.07, fy + 0.04, fz + 0.04], [Math.PI, 0, 0]));
        // Mounting straps
        bMetal.push(placed(new THREE.TorusGeometry(0.061, 0.008, 6, 12), [fx, fy + 0.06, fz], [Math.PI * 0.5, 0, 0]));
        bMetal.push(placed(new THREE.TorusGeometry(0.061, 0.008, 6, 12), [fx, fy - 0.07, fz], [Math.PI * 0.5, 0, 0]));
      }

      // 7l. Headset Hook & Hanging Aviation Headset on left rear cockpit pillar
      {
        const hx = 0.80, hy = 1.12, hz = 0.66;
        // Metal hook bolted to rear frame arch
        addStrut(bMetal, [hx + 0.08, hy + 0.04, hz - 0.04], [hx, hy + 0.04, hz], 0.009, 6);
        addStrut(bMetal, [hx, hy + 0.04, hz], [hx - 0.03, hy + 0.07, hz + 0.02], 0.009, 6);
        // Hanging headset headband + two earcups + mic boom
        bIntDark.push(placed(new THREE.TorusGeometry(0.085, 0.012, 6, 14, Math.PI), [hx - 0.01, hy - 0.05, hz + 0.01], [0, Math.PI * 0.4, 0]));
        bPatchSage.push(placed(new THREE.CylinderGeometry(0.044, 0.044, 0.034, 10), [hx - 0.02, hy - 0.13, hz - 0.06], [Math.PI * 0.5, 0, 0]));
        bPatchSage.push(placed(new THREE.CylinderGeometry(0.044, 0.044, 0.034, 10), [hx + 0.01, hy - 0.13, hz + 0.08], [Math.PI * 0.5, 0, 0]));
        addStrut(bDark, [hx + 0.01, hy - 0.14, hz + 0.08], [hx - 0.07, hy - 0.19, hz + 0.12], 0.005, 5);
      }

      // 7m. Overhead & Side Grab Handles (for pulling into the cabin)
      for (const side of [-1, 1]) {
        const gy = V.name === 'C' ? 1.50 : 1.32;
        addStrut(bDark, [side * 0.72, gy, 1.05], [side * 0.68, gy, 1.38], 0.014, 6);
        addStrut(bMetal, [side * 0.78, gy + 0.04, 1.05], [side * 0.72, gy, 1.05], 0.010, 6);
        addStrut(bMetal, [side * 0.74, gy + 0.04, 1.38], [side * 0.68, gy, 1.38], 0.010, 6);
      }

      // --- 8. CANOPY VARIANTS (A = Bubble, B = Faceted Greenhouse, C = Work Cab) ---
      // Rear canopy mounting collar arch (shared structural anchor at z = +0.54)
      {
        const archPts = [];
        const segs = 16;
        const archH = V.name === 'C' ? 1.68 : 1.50;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI;
          const ax = Math.cos(a) * 0.94;
          const ay = 0.04 + Math.pow(Math.sin(a), V.name === 'C' ? 0.55 : 0.75) * (archH - 0.04);
          archPts.push([ax, ay, 0.56]);
        }
        for (let i = 0; i < segs; i++) {
          addStrut(bDark, archPts[i], archPts[i + 1], 0.040, 8);
        }
      }

      if (V.name === 'A') {
        // === VARIANT A: Smooth Rounded Bell 47-Style Bubble (few struts, max visibility) ===
        const zSegs = 18;
        const uSegs = 28;
        const positions = [], uvs = [], indices = [];
        const rings = [];

        const bubblePoint = (t, ang) => {
          // t in [0..1]: 0 = rear collar (z=0.56), 1 = rounded nose tip (z=3.06)
          // ang in [0..2*PI]: 0 = +X sill, PI/2 = top crown, PI = -X sill, 3*PI/2 = chin bottom
          const z = 0.56 + t * (V.noseZ - 0.56);
          const dome = Math.pow(Math.max(0.0001, 1 - Math.pow(t, 2.05)), 0.52);
          const halfW = 0.94 * dome;
          // Crown rises slightly over pilots then curves cleanly down to nose tip
          const crownBoost = Math.sin(t * Math.PI) * 0.14;
          const topY = 0.34 + (1.24 + crownBoost) * dome;
          const botY = 0.34 - (0.50 * Math.pow(Math.max(0.0001, 1 - Math.pow(t, 1.9)), 0.48));
          const c = Math.cos(ang), s = Math.sin(ang);
          const x = Math.sign(c) * Math.pow(Math.abs(c), 0.90) * halfW;
          let y;
          if (s >= 0) {
            y = 0.34 + Math.pow(s, 0.85) * (topY - 0.34);
          } else {
            y = 0.34 - Math.pow(-s, 0.82) * (0.34 - botY);
          }
          // Floor cut: behind z = 1.36, clamp bottom to solid floor level (y = -0.02)
          if (z < 1.36 && y < -0.02) y = -0.02;
          return [x, y, z];
        };

        for (let i = 0; i <= zSegs; i++) {
          const lin = i / zSegs;
          const t = lin < 0.82 ? lin : 0.82 + 0.18 * Math.sin(((lin - 0.82) / 0.18) * Math.PI * 0.5);
          const ring = [];
          for (let j = 0; j <= uSegs; j++) {
            const ang = (j / uSegs) * Math.PI * 2;
            ring.push(bubblePoint(t, ang));
          }
          rings.push(ring);
        }

        const stride = uSegs + 1;
        for (let i = 0; i <= zSegs; i++) {
          for (let j = 0; j <= uSegs; j++) {
            const p = rings[i][j];
            positions.push(p[0], p[1], p[2]);
            uvs.push(j / uSegs, i / zSegs);
          }
        }
        for (let i = 0; i < zSegs; i++) {
          for (let j = 0; j < uSegs; j++) {
            // Skip bottom solid-floor sector behind chin bay (z < 1.36 and lower arc)
            const angMid = ((j + 0.5) / uSegs) * Math.PI * 2;
            const zMid = 0.56 + ((i + 0.5) / zSegs) * (V.noseZ - 0.56);
            if (zMid < 1.34 && angMid > Math.PI * 1.12 && angMid < Math.PI * 1.88) continue;
            const a = i * stride + j;
            const b = (i + 1) * stride + j;
            const c = (i + 1) * stride + (j + 1);
            const d = i * stride + (j + 1);
            indices.push(a, d, b, b, d, c);
          }
        }
        const bubbleGeo = new THREE.BufferGeometry();
        bubbleGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        bubbleGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        bubbleGeo.setIndex(indices);
        bubbleGeo.computeVertexNormals();
        bGlass.push(bubbleGeo);

        // Minimal slender tubular frame hoops for Bubble:
        // 1. Center dorsal spine bow + chin keel bow
        for (let i = 0; i < zSegs; i++) {
          const t0 = i / zSegs, t1 = (i + 1) / zSegs;
          addStrut(bDark, bubblePoint(t0, Math.PI * 0.5), bubblePoint(t1, Math.PI * 0.5), 0.026, 8);
          if (t0 > 0.30) {
            addStrut(bDark, bubblePoint(t0, Math.PI * 1.5), bubblePoint(t1, Math.PI * 1.5), 0.024, 8);
          }
        }
        // 2. Slim side waist beltline rail & single lightweight mid-cabin hoop
        for (const sideAng of [0, Math.PI]) {
          for (let i = 0; i < zSegs - 1; i++) {
            const t0 = i / zSegs, t1 = (i + 1) / zSegs;
            addStrut(bDark, bubblePoint(t0, sideAng), bubblePoint(t1, sideAng), 0.022, 6);
          }
        }
        // Subtle nose tip bumper ring
        for (let j = 0; j < 12; j++) {
          const a0 = (j / 12) * Math.PI * 2;
          const a1 = ((j + 1) / 12) * Math.PI * 2;
          addStrut(bMetal, bubblePoint(0.95, a0), bubblePoint(0.95, a1), 0.018, 6);
        }
        // Small solid sun-visor roof fairing right at rear collar top (t = 0 .. 0.30)
        bHull.push(placed(new THREE.BoxGeometry(0.92, 0.055, 0.72), [0, 1.55, 0.90], [-0.08, 0, 0]));

      } else if (V.name === 'B') {
        // === VARIANT B: Faceted Multi-Pane Greenhouse (flat panes, bolted mullions) ===
        const r = 0.030;
        // Key 3D wireframe nodes (symmetric L = +X, R = -X)
        const rearTopC = [0, 1.54, 0.56];
        const rearTopL = [0.64, 1.46, 0.56];
        const rearTopR = [-0.64, 1.46, 0.56];
        const rearMidL = [0.94, 0.82, 0.56];
        const rearMidR = [-0.94, 0.82, 0.56];
        const rearBotL = [0.90, 0.04, 0.56];
        const rearBotR = [-0.90, 0.04, 0.56];

        const browC = [0, 1.50, 1.84];
        const browL = [0.60, 1.40, 1.76];
        const browR = [-0.60, 1.40, 1.76];

        const midSillL = [0.90, 0.76, 1.76];
        const midSillR = [-0.90, 0.76, 1.76];
        const midChinL = [0.88, 0.04, 1.54];
        const midChinR = [-0.88, 0.04, 1.54];

        const noseTopC = [0, 0.62, 2.98];
        const noseTopL = [0.62, 0.56, 2.74];
        const noseTopR = [-0.62, 0.56, 2.74];

        const noseBotC = [0, -0.06, 2.86];
        const noseBotL = [0.54, -0.08, 2.56];
        const noseBotR = [-0.54, -0.08, 2.56];
        const keelFront = [0, -0.13, 2.48];
        const keelMid = [0, -0.12, 1.38];

        // Sparse, slender curved tubular frame (Variant A style, pale brushed steel)
        const bCanopyB = [];
        const addCurvedStrut = (bucket, a, b, bowOut = 0.016, rad = 0.017) => {
          const va = new THREE.Vector3(...a);
          const vb = new THREE.Vector3(...b);
          const mid = va.clone().add(vb).multiplyScalar(0.5);
          // Bow slightly outward from cockpit center (0, 0.68, 1.45)
          const out = mid.clone().sub(new THREE.Vector3(0, 0.68, 1.45)).normalize();
          const ctrl = mid.addScaledVector(out, bowOut);
          const curve = new THREE.QuadraticBezierCurve3(va, ctrl, vb);
          const pts = curve.getPoints(3);
          for (let i = 0; i < pts.length - 1; i++) {
            addStrut(bucket, [pts[i].x, pts[i].y, pts[i].z], [pts[i + 1].x, pts[i + 1].y, pts[i + 1].z], rad, 8);
          }
        };

        // Keep only the primary facet-seam struts (~half of the original mullions)
        const struts = [
          // Center spine & keel bow
          [rearTopC, browC], [browC, noseTopC], [noseTopC, noseBotC], [noseBotC, keelFront], [keelFront, keelMid],
          // Brow & windscreen base horizontals
          [browL, browC], [browC, browR],
          [noseTopL, noseTopC], [noseTopC, noseTopR],
          // Main A-pillars
          [browL, noseTopL], [browR, noseTopR],
          // Side waist beltlines
          [rearMidL, midSillL], [midSillL, noseTopL],
          [rearMidR, midSillR], [midSillR, noseTopR],
          // Lower chin side rails
          [midChinL, noseBotL], [midChinR, noseBotR]
        ];
        for (const [a, b] of struts) addCurvedStrut(bCanopyB, a, b, 0.015, 0.017);

        // Small round bolted joint nodes where struts meet
        const jointNodes = [browC, browL, browR, noseTopC, noseTopL, noseTopR, midSillL, midSillR, noseBotC, noseBotL, noseBotR];
        for (const pt of jointNodes) {
          bCanopyB.push(placed(new THREE.SphereGeometry(0.027, 8, 6), pt));
        }
        bodyGroup.add(mergeBucket(bCanopyB, M.canopyPale));

        // Slim center roof strip (leaving eyebrow skylight glass on both sides)
        bHull.push(placed(new THREE.BoxGeometry(0.32, 0.045, 1.24), [0, 1.54, 1.18], [0.03, 0, 0]));

        // Flat Glass Panes
        // Main windscreens (L & R)
        addQuad(bGlass, browC, noseTopC, noseTopL, browL);
        addQuad(bGlass, browR, noseTopR, noseTopC, browC);
        // Upper eyebrow / skylight panes
        addQuad(bGlass, rearTopC, browC, browL, rearTopL);
        addQuad(bGlass, rearTopR, browR, browC, rearTopC);
        // Side upper windows
        addQuad(bGlass, rearTopL, browL, midSillL, rearMidL);
        addQuad(bGlass, rearMidR, midSillR, browR, rearTopR);
        // Front side quarter windows
        addTri(bGlass, browL, noseTopL, midSillL);
        addTri(bGlass, browR, midSillR, noseTopR);
        // Side lower door windows
        addQuad(bGlass, rearMidL, midSillL, midChinL, rearBotL);
        addQuad(bGlass, rearBotR, midChinR, midSillR, rearMidR);
        // Front cheek lower windows
        addTri(bGlass, midSillL, noseTopL, noseBotL);
        addTri(bGlass, midSillL, noseBotL, midChinL);
        addTri(bGlass, midSillR, noseBotR, noseTopR);
        addTri(bGlass, midSillR, midChinR, noseBotR);
        // Lower nose panes
        addQuad(bGlass, noseTopC, noseBotC, noseBotL, noseTopL);
        addQuad(bGlass, noseTopR, noseBotR, noseBotC, noseTopC);
        // Big flat CHIN WINDOWS beneath pilots' feet!
        addQuad(bGlass, keelMid, keelFront, noseBotL, midChinL);
        addQuad(bGlass, midChinR, noseBotR, keelFront, keelMid);
        addTri(bGlass, keelFront, noseBotC, noseBotL);
        addTri(bGlass, keelFront, noseBotR, noseBotC);

      } else {
        // === VARIANT C: "Work Cab" (Taller cabin, squarer glass, BIGGEST chin windows) ===
        const r = 0.032;
        const rearTopC = [0, 1.78, 0.56];
        const rearTopL = [0.76, 1.72, 0.56];
        const rearTopR = [-0.76, 1.72, 0.56];
        const rearMidL = [0.95, 0.88, 0.56];
        const rearMidR = [-0.95, 0.88, 0.56];
        const rearBotL = [0.92, 0.02, 0.56];
        const rearBotR = [-0.92, 0.02, 0.56];

        // Boxy forward roof brow (pushed forward for upright utility heli cab feel!)
        const browC = [0, 1.74, 2.24];
        const browL = [0.74, 1.68, 2.16];
        const browR = [-0.74, 1.68, 2.16];

        // Upright tall windscreen base
        const wsBotC = [0, 0.66, 2.94];
        const wsBotL = [0.78, 0.64, 2.74];
        const wsBotR = [-0.78, 0.64, 2.74];

        // Mid door post
        const doorMidL = [0.93, 0.84, 1.88];
        const doorMidR = [-0.93, 0.84, 1.88];
        const doorBotL = [0.90, -0.02, 1.44];
        const doorBotR = [-0.90, -0.02, 1.44];

        // Deep wide panoramic CHIN bay
        const chinFrontC = [0, -0.14, 2.86];
        const chinFrontL = [0.70, -0.15, 2.66];
        const chinFrontR = [-0.70, -0.15, 2.66];
        const keelMid = [0, -0.15, 1.36];
        const keelFront = [0, -0.17, 2.58];

        const struts = [
          // Roof roll-cage
          [rearTopC, browC], [rearTopL, browL], [rearTopR, browR],
          [browL, browC], [browC, browR],
          // Tall upright windscreen pillars
          [browC, wsBotC], [browL, wsBotL], [browR, wsBotR],
          [wsBotL, wsBotC], [wsBotC, wsBotR],
          // Big square side observation doors
          [rearMidL, doorMidL], [rearMidR, doorMidR],
          [doorMidL, wsBotL], [doorMidR, wsBotR],
          [browL, doorMidL], [browR, doorMidR],
          [doorMidL, doorBotL], [doorMidR, doorBotR],
          [rearBotL, doorBotL], [rearBotR, doorBotR],
          // Deep panoramic chin bay frame
          [wsBotC, chinFrontC], [wsBotL, chinFrontL], [wsBotR, chinFrontR],
          [chinFrontL, chinFrontC], [chinFrontC, chinFrontR],
          [doorBotL, chinFrontL], [doorBotR, chinFrontR],
          [doorBotL, keelMid], [doorBotR, keelMid],
          [chinFrontL, keelFront], [chinFrontR, keelFront],
          [keelMid, keelFront], [keelFront, chinFrontC]
        ];
        for (const [a, b] of struts) addStrut(bDark, a, b, r, 8);

        // Utility sun-visor overhang & roof cargo rack rails on Work Cab
        bHull.push(placed(new THREE.BoxGeometry(1.48, 0.06, 0.88), [0, 1.77, 0.98], [0.02, 0, 0]));
        bDark.push(placed(new THREE.BoxGeometry(1.46, 0.035, 0.14), [0, 1.74, 2.26], [0.22, 0, 0])); // brow visor lip
        for (const side of [-1, 1]) {
          addStrut(bMetal, [side * 0.68, 1.83, 0.66], [side * 0.68, 1.83, 1.38], 0.015, 6);
          addStrut(bMetal, [side * 0.68, 1.77, 0.72], [side * 0.68, 1.83, 0.72], 0.013, 6);
          addStrut(bMetal, [side * 0.68, 1.77, 1.32], [side * 0.68, 1.83, 1.32], 0.013, 6);
        }

        // Glass panes (Work Cab: huge upright windscreens + skylight eyebrows + full-height side windows + giant chin windows!)
        addQuad(bGlass, browC, wsBotC, wsBotL, browL);
        addQuad(bGlass, browR, wsBotR, wsBotC, browC);
        // Forward overhead skylight panes (ahead of rear roof panel)
        addQuad(bGlass, [0, 1.76, 1.42], browC, browL, [0.75, 1.70, 1.42]);
        addQuad(bGlass, [-0.75, 1.70, 1.42], browR, browC, [0, 1.76, 1.42]);
        // Huge squared side windows (upper & lower full drop doors)
        addQuad(bGlass, rearTopL, browL, doorMidL, rearMidL);
        addQuad(bGlass, rearMidR, doorMidR, browR, rearTopR);
        addTri(bGlass, browL, wsBotL, doorMidL);
        addTri(bGlass, browR, doorMidR, wsBotR);
        addQuad(bGlass, rearMidL, doorMidL, doorBotL, rearBotL);
        addQuad(bGlass, rearBotR, doorBotR, doorMidR, rearMidR);
        // Deep lower front side drop windows
        addQuad(bGlass, doorMidL, wsBotL, chinFrontL, doorBotL);
        addQuad(bGlass, doorBotR, chinFrontR, wsBotR, doorMidR);
        // Tall lower nose glass
        addQuad(bGlass, wsBotC, chinFrontC, chinFrontL, wsBotL);
        addQuad(bGlass, wsBotR, chinFrontR, chinFrontC, wsBotC);
        // MASSIVE chin floor windows!
        addQuad(bGlass, keelMid, keelFront, chinFrontL, doorBotL);
        addQuad(bGlass, doorBotR, chinFrontR, keelFront, keelMid);
        addTri(bGlass, keelFront, chinFrontC, chinFrontL);
        addTri(bGlass, keelFront, chinFrontR, chinFrontC);
      }

      // --- 9. HINGED RE-ENTRY HEAT-SHIELD SHUTTERS (armoured ceramic tile plates, heavy hinges & rams) ---
      const shutterAssemblies = [];

      // Helper: tint tile geometry darker/charred toward leading edge (scorchFrac in 0..1)
      const tintTileGeo = (geo, scorchFrac) => {
        const n = geo.attributes.position.count;
        const cols = new Float32Array(n * 3);
        const s = Math.max(0, Math.min(1, scorchFrac));
        const r = 1.0 - s * 0.46;
        const g = 0.98 - s * 0.50;
        const b = 0.94 - s * 0.52;
        for (let i = 0; i < n; i++) {
          cols[i * 3] = r;
          cols[i * 3 + 1] = g;
          cols[i * 3 + 2] = b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        return geo;
      };

      // Helper: build an armoured shutter plate (rows of ceramic tiles + steel backing + raised rim + rivets)
      const buildArmouredPlate = (tileBucket, frameBucket, rivetBucket, w, l, pos, rot, cols, rows, scorchAxis = 'z') => {
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(...pos),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'XYZ')),
          new THREE.Vector3(1, 1, 1)
        );
        const addLocal = (bucket, geo, p) => {
          geo.translate(p[0], p[1], p[2]);
          geo.applyMatrix4(m);
          bucket.push(geo);
        };
        // Riveted steel backing plate (~2.8 cm)
        addLocal(frameBucket, new THREE.BoxGeometry(w, 0.028, l), [0, 0.020, 0]);
        // Raised protective rim around all 4 edges (wraps tiles, ~7.2 cm total thickness)
        const rimH = 0.072, rimT = 0.026;
        addLocal(frameBucket, new THREE.BoxGeometry(w + 0.01, rimH, rimT), [0, -0.002, l * 0.5 - rimT * 0.5]);
        addLocal(frameBucket, new THREE.BoxGeometry(w + 0.01, rimH, rimT), [0, -0.002, -l * 0.5 + rimT * 0.5]);
        addLocal(frameBucket, new THREE.BoxGeometry(rimT, rimH, l - rimT * 2), [w * 0.5 - rimT * 0.5, -0.002, 0]);
        addLocal(frameBucket, new THREE.BoxGeometry(rimT, rimH, l - rimT * 2), [-w * 0.5 + rimT * 0.5, -0.002, 0]);
        // Interior stiffening ribs
        for (const rz of [-l * 0.28, 0, l * 0.28]) {
          addLocal(frameBucket, new THREE.BoxGeometry(w - rimT * 2, 0.024, 0.042), [0, 0.036, rz]);
        }
        // Corner/edge rivets on backing face
        for (const sx of [-1, 1]) {
          for (const sz of [-0.42, 0, 0.42]) {
            addLocal(rivetBucket, new THREE.CylinderGeometry(0.011, 0.011, 0.016, 6), [sx * (w * 0.44), 0.038, sz * l]);
          }
        }
        // Rows of dark ceramic heat-shield tiles (~4.4 cm thick) with leading-edge scorch gradient
        const innerW = w - rimT * 2 - 0.008;
        const innerL = l - rimT * 2 - 0.008;
        const tw = innerW / cols - 0.009;
        const tl = innerL / rows - 0.009;
        for (let ci = 0; ci < cols; ci++) {
          for (let ri = 0; ri < rows; ri++) {
            const tx = -innerW * 0.5 + (ci + 0.5) * (innerW / cols);
            const tz = -innerL * 0.5 + (ri + 0.5) * (innerL / rows);
            const frac = scorchAxis === 'z' ? (ri + 0.5) / rows : (ci + 0.5) / cols;
            const jitter = ((ci * 7 + ri * 13) % 5) * 0.04;
            const tGeo = tintTileGeo(new THREE.BoxGeometry(tw, 0.044, tl), frac * 0.85 + jitter);
            addLocal(tileBucket, tGeo, [tx, -0.014, tz]);
          }
        }
      };

      // Helper: hydraulic ram that dynamically extends/retracts with a shutter pivot
      const addShutterRam = (hullAnchor, shutterPivot, localAttach) => {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.24, 8), M.darkMetal);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 8), M.patchSteel);
        cyl.castShadow = true;
        rod.castShadow = true;
        bodyGroup.add(cyl, rod);
        const pA = new THREE.Vector3(...hullAnchor);
        const pBLocal = new THREE.Vector3(...localAttach);
        const pB = new THREE.Vector3();
        const dir = new THREE.Vector3();
        const up = new THREE.Vector3(0, 1, 0);
        const quat = new THREE.Quaternion();
        cyl.onBeforeRender = () => {
          pB.copy(pBLocal).applyEuler(shutterPivot.rotation).add(shutterPivot.position);
          dir.subVectors(pB, pA);
          const dist = Math.max(0.08, dir.length());
          dir.divideScalar(dist);
          quat.setFromUnitVectors(up, dir);
          cyl.position.copy(pA).addScaledVector(dir, 0.12);
          cyl.quaternion.copy(quat);
          rod.position.copy(pB).addScaledVector(dir, -0.13);
          rod.quaternion.copy(quat);
        };
      };

      // 9a. Left & Right Bi-Fold Hinged Ceramic Chin Shutters
      for (const side of [-1, 1]) {
        const outerPivot = new THREE.Group();
        outerPivot.position.set(side * 0.89, 0.02, 1.98);
        bodyGroup.add(outerPivot);

        // Two heavy hinge knuckles with visible hinge pins along outer side sill
        for (const hz of [-0.40, 0.40]) {
          bDark.push(placed(new THREE.BoxGeometry(0.07, 0.065, 0.13), [side * 0.90, 0.025, 1.98 + hz]));
          bMetal.push(placed(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8), [side * 0.90, 0.02, 1.98 + hz], [Math.PI * 0.5, 0, 0]));
        }

        // Leaf 1 (outer chin panel, armoured ~7.2 cm thick, overlaps sill & Leaf 2)
        const l1Tile = [], l1Frame = [], l1Rivets = [];
        buildArmouredPlate(l1Tile, l1Frame, l1Rivets, 0.45, 1.34, [-side * 0.21, -0.055, 0], [0, 0, side * 0.24], 3, 5, 'z');
        outerPivot.add(
          mergeBucket(l1Tile, M.shutterTile, true, true, true),
          mergeBucket(l1Frame, M.darkMetal),
          mergeBucket(l1Rivets, M.patchSteel)
        );

        // Leaf 2 (inner chin panel, hinged to tip of Leaf 1, overlaps at keel with no gap)
        const innerPivot = new THREE.Group();
        innerPivot.position.set(-side * 0.40, -0.10, 0);
        outerPivot.add(innerPivot);

        const l2Tile = [], l2Frame = [], l2Rivets = [];
        buildArmouredPlate(l2Tile, l2Frame, l2Rivets, 0.48, 1.34, [-side * 0.22, -0.032, 0], [0, 0, side * 0.14], 3, 5, 'z');
        // Two heavy hinge knuckles + pins between Leaf 1 & Leaf 2
        for (const hz of [-0.40, 0.40]) {
          l2Frame.push(placed(new THREE.BoxGeometry(0.065, 0.055, 0.11), [0, 0, hz]));
          l2Rivets.push(placed(new THREE.CylinderGeometry(0.020, 0.020, 0.16, 8), [0, 0, hz], [Math.PI * 0.5, 0, 0]));
        }
        innerPivot.add(
          mergeBucket(l2Tile, M.shutterTile, true, true, true),
          mergeBucket(l2Frame, M.darkMetal),
          mergeBucket(l2Rivets, M.patchSteel)
        );

        // Small hydraulic ram driving outer chin shutter leaf
        addShutterRam([side * 0.84, 0.16, 1.98], outerPivot, [-side * 0.24, -0.02, 0]);

        shutterAssemblies.push({ type: 'bifold', side, outerPivot, innerPivot });
      }

      // 9b. Forward Lower-Nose Hinged Ceramic Visor Shutter (overlaps chin shutters & lower nose glass)
      {
        const visorPivot = new THREE.Group();
        visorPivot.position.set(0, -0.08, 2.66);
        bodyGroup.add(visorPivot);

        // Two heavy hinge knuckles + visible pins under forward chin bar
        for (const hx of [-0.32, 0.32]) {
          bDark.push(placed(new THREE.BoxGeometry(0.11, 0.065, 0.075), [hx, -0.08, 2.65]));
          bMetal.push(placed(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), [hx, -0.08, 2.66], [0, 0, Math.PI * 0.5]));
        }

        const vTile = [], vFrame = [], vRivets = [];
        // Center armoured prow plate + angled side cheek plates (rotated so tile face points forward/down)
        buildArmouredPlate(vTile, vFrame, vRivets, 0.84, 0.56, [0, 0.26, 0.25], [Math.PI * 0.5 + 0.46, 0, 0], 4, 3, 'z');
        for (const side of [-1, 1]) {
          buildArmouredPlate(vTile, vFrame, vRivets, 0.52, 0.52, [side * 0.56, 0.25, 0.10], [Math.PI * 0.5 + 0.42, -side * 0.54, -side * 0.16], 3, 3, 'z');
        }
        visorPivot.add(
          mergeBucket(vTile, M.shutterTile, true, true, true),
          mergeBucket(vFrame, M.darkMetal),
          mergeBucket(vRivets, M.patchSteel)
        );

        // Center hydraulic ram driving visor shutter
        addShutterRam([0, 0.08, 2.52], visorPivot, [0, 0.24, 0.16]);

        shutterAssemblies.push({ type: 'visor', pivot: visorPivot });
      }

      // --- 9c. DORSAL DOCKING PORT (on dorsal spine behind canopy, ahead of twin fuel tanks) ---
      const dockZ = 0.02;
      const dockR = 0.475; // ~0.95 m outer diameter
      const dockBaseY = deckYAt(0, dockZ);
      const collarH = 0.25;
      const dockTopY = dockBaseY + collarH;
      {
        // Squat cylindrical collar rising ~0.25 m from hull (embedded slightly into curved deck)
        bHull.push(placed(new THREE.CylinderGeometry(dockR, dockR + 0.04, collarH + 0.08, 24), [0, dockBaseY + collarH * 0.5 - 0.04, dockZ]));
        // Hazard stripes around collar base (alternating ochre & dark segments)
        const stripeCount = 16;
        for (let i = 0; i < stripeCount; i++) {
          const ang = (i / stripeCount) * Math.PI * 2;
          const sx = Math.cos(ang) * (dockR + 0.032);
          const sz = dockZ + Math.sin(ang) * (dockR + 0.032);
          const bucket = i % 2 === 0 ? bPatchOchre : bDark;
          bucket.push(placed(new THREE.BoxGeometry(0.14, 0.048, 0.032), [sx, dockBaseY + 0.035, sz], [0, -ang + Math.PI * 0.5, 0]));
        }
        // Machined androgynous docking ring on top + flange bolts
        bMetal.push(placed(new THREE.TorusGeometry(dockR - 0.025, 0.028, 8, 24), [0, dockTopY, dockZ], [Math.PI * 0.5, 0, 0]));
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          bMetal.push(placed(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 6), [Math.cos(ang) * (dockR - 0.02), dockTopY + 0.022, dockZ + Math.sin(ang) * (dockR - 0.02)]));
        }
        // Three alignment guide petals (120 deg apart) + latch hooks between them
        for (let i = 0; i < 3; i++) {
          const pAng = (i / 3) * Math.PI * 2 + Math.PI / 6;
          const px = Math.cos(pAng) * (dockR - 0.03);
          const pz = dockZ + Math.sin(pAng) * (dockR - 0.03);
          const petal = new THREE.BoxGeometry(0.18, 0.11, 0.024);
          petal.translate(0, 0.055, 0);
          petal.rotateX(-0.52);
          petal.rotateY(-pAng + Math.PI * 0.5);
          petal.translate(px, dockTopY + 0.01, pz);
          bMetal.push(petal);

          // Latch hook midway between petals
          const hAng = pAng + Math.PI / 3;
          const hx = Math.cos(hAng) * (dockR - 0.035);
          const hz = dockZ + Math.sin(hAng) * (dockR - 0.035);
          bDark.push(placed(new THREE.BoxGeometry(0.06, 0.045, 0.055), [hx, dockTopY + 0.022, hz], [0, -hAng, 0]));
          bMetal.push(placed(new THREE.BoxGeometry(0.024, 0.030, 0.070), [hx, dockTopY + 0.048, hz], [0, -hAng, 0]));
        }
        // Rubber-black seal ring
        const sealMesh = new THREE.Mesh(
          placed(new THREE.TorusGeometry(0.415, 0.018, 8, 24), [0, dockTopY + 0.014, dockZ], [Math.PI * 0.5, 0, 0]),
          M.rubberSeal
        );
        bodyGroup.add(sealMesh);
        // Recessed round domed hatch lid (~0.80 m clear hatch) + wheel handle
        bDark.push(placed(new THREE.CylinderGeometry(0.40, 0.40, 0.04, 24), [0, dockTopY - 0.055, dockZ]));
        bHull.push(placed(new THREE.SphereGeometry(0.39, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.32), [0, dockTopY - 0.34, dockZ]));
        bMetal.push(placed(new THREE.TorusGeometry(0.105, 0.014, 8, 16), [0, dockTopY + 0.055, dockZ], [Math.PI * 0.5, 0, 0]));
        bRed.push(placed(new THREE.CylinderGeometry(0.024, 0.024, 0.045, 8), [0, dockTopY + 0.042, dockZ]));
        for (let i = 0; i < 3; i++) {
          const sa = (i / 3) * Math.PI * 2;
          bMetal.push(placed(new THREE.BoxGeometry(0.016, 0.014, 0.19), [0, dockTopY + 0.055, dockZ], [0, sa, 0]));
        }
        // Two red docking lights on port/starboard sides of collar
        for (const side of [-1, 1]) {
          bDark.push(placed(new THREE.CylinderGeometry(0.014, 0.018, 0.05, 6), [side * (dockR + 0.04), dockTopY - 0.04, dockZ]));
          const dLight = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), M.navRed);
          dLight.position.set(side * (dockR + 0.04), dockTopY - 0.01, dockZ);
          bodyGroup.add(dLight);
        }
        // Docking target (cross-hair plate) beside collar on starboard deck
        const tgtX = -0.62, tgtZ = dockZ + 0.04, tgtY = deckYAt(tgtX, tgtZ) + 0.025;
        bMetal.push(placed(new THREE.BoxGeometry(0.18, 0.016, 0.18), [tgtX, tgtY, tgtZ]));
        bDark.push(placed(new THREE.BoxGeometry(0.14, 0.020, 0.014), [tgtX, tgtY + 0.004, tgtZ]));
        bDark.push(placed(new THREE.BoxGeometry(0.014, 0.020, 0.14), [tgtX, tgtY + 0.004, tgtZ]));
      }
      const dockPort = {
        position: new THREE.Vector3(0, dockTopY - BODY.groundYLocal, dockZ),
        normal: new THREE.Vector3(0, 1, 0)
      };

      // --- 10. Exposed Cylindrical Dorsal Fuel Tank strapped behind cabin (shifted aft for docking port) ---
      // (Claude 12-07, Steven: two smaller tanks side by side instead of one big one)
      const tankR = 0.23;
      const tankLen = 1.46;
      const tankZ = -1.50;
      const tankGap = 0.27;   // each tank's centre offset from the middle
      const tankY = deckYAt(0, tankZ) + tankR * 0.80;
      const tankGeo = new THREE.CylinderGeometry(tankR, tankR, tankLen, 18);

      for (const tx of [-tankGap, tankGap]) {
        const tankMesh = new THREE.Mesh(tankGeo, M.fuelTank);
        tankMesh.rotation.x = Math.PI * 0.5;
        tankMesh.position.set(tx, tankY, tankZ);
        tankMesh.castShadow = true;
        tankMesh.receiveShadow = true;
        bodyGroup.add(tankMesh);
        for (const end of [-1, 1]) {
          bMetal.push(placed(
            new THREE.SphereGeometry(tankR * 0.99, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.5),
            [tx, tankY, tankZ + end * (tankLen * 0.5)],
            [end > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0, 0]
          ));
        }
        for (const frac of [-0.34, 0.34]) {   // strap bands
          bDark.push(placed(new THREE.TorusGeometry(tankR + 0.022, 0.022, 8, 18), [tx, tankY, tankZ + frac * tankLen]));
        }
        // pressure valve on top of each tank
        bCopper.push(placed(new THREE.CylinderGeometry(0.035, 0.045, 0.11, 10), [tx, tankY + tankR + 0.04, tankZ + 0.24]));
        bPatchOchre.push(placed(new THREE.TorusGeometry(0.040, 0.011, 6, 12), [tx, tankY + tankR + 0.10, tankZ + 0.24], [Math.PI * 0.5, 0, 0]));
      }
      for (const frac of [-0.34, 0.34]) {
        const sz = tankZ + frac * tankLen;
        // centre saddle between the two tanks + outer cradle blocks and bolts
        bDark.push(placed(new THREE.BoxGeometry(0.16, 0.20, 0.12), [0, deckYAt(0, sz) + 0.10, sz]));
        for (const side of [-1, 1]) {
          const ax = side * (tankGap + tankR + 0.08);
          const ay = deckYAt(ax, sz) + 0.04;
          bDark.push(placed(new THREE.BoxGeometry(0.12, 0.11, 0.12), [ax, ay, sz], [0, 0, -side * 0.35]));
          bMetal.push(placed(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6), [side * (tankGap + tankR + 0.04), ay + 0.10, sz], [0, 0, side * 0.28]));
        }
      }
      // braided copper feed lines from each tank into the aft hull
      for (const side of [-1, 1]) {
        const pZ0 = tankZ - tankLen * 0.5 - 0.08;
        const pZ1 = BODY.rearZ + 0.12;
        addStrut(bCopper, [side * tankGap, tankY - 0.03, pZ0], [side * 0.30, tankY - 0.16, pZ1], 0.024, 8);
        addStrut(bCopper, [side * 0.30, tankY - 0.16, pZ1], [side * 0.30, deckYAt(side * 0.30, pZ1) - 0.10, pZ1], 0.024, 8);
      }

      // --- 11. Small Tail Fin (reaches ~2.84 m total height on legs) ---
      const finBaseZ = BODY.rearZ + 0.16;
      const finBaseY = deckYAt(0, finBaseZ + 0.45) - 0.06;
      const finH = 0.94;
      const finLen = 1.18;
      const finShape = new THREE.Shape();
      finShape.moveTo(0, 0);
      finShape.lineTo(finLen, 0);
      finShape.lineTo(finLen * 0.40, finH);
      finShape.lineTo(0.06, finH * 0.92);
      finShape.closePath();

      const finGeo = new THREE.ExtrudeGeometry(finShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.020,
        bevelSegments: 2
      });
      finGeo.translate(0, 0, -0.055);
      finGeo.rotateY(-Math.PI * 0.5);
      finGeo.translate(0, finBaseY, finBaseZ);
      bHull.push(finGeo);

      bPatchOchre.push(placed(
        new THREE.BoxGeometry(0.135, 0.17, finLen * 0.34),
        [0, finBaseY + finH * 0.82, finBaseZ + finLen * 0.27],
        [0.14, 0, 0]
      ));
      for (const side of [-1, 1]) {
        bDark.push(placed(new THREE.BoxGeometry(0.06, 0.09, finLen * 0.80), [side * 0.085, finBaseY + 0.06, finBaseZ + finLen * 0.44]));
      }

      // --- 12. Whip Antenna with spring base & glowing orange tip light ---
      const antX = -0.54;
      const antZ = -0.58;
      const antY = deckYAt(antX, antZ) + 0.01;
      const antLen = 1.48;
      bDark.push(placed(new THREE.CylinderGeometry(0.045, 0.06, 0.08, 8), [antX, antY + 0.03, antZ]));
      bMetal.push(placed(new THREE.CylinderGeometry(0.026, 0.034, 0.11, 8), [antX, antY + 0.11, antZ]));
      const antMid = [antX - 0.02, antY + antLen * 0.52, antZ - 0.10];
      const antTip = [antX - 0.09, antY + antLen, antZ - 0.34];
      addStrut(bMetal, [antX, antY + 0.14, antZ], antMid, 0.012, 6);
      addStrut(bMetal, antMid, antTip, 0.007, 6);

      const antennaBulb = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), M.antennaLight);
      antennaBulb.position.set(...antTip);
      bodyGroup.add(antennaBulb);

      // --- 13. Four-Nozzle RCS Clusters at Nose/Cabin Corners & Tail Corners ---
      const addRCSCluster = (x, y, z, sideSign, foreSign) => {
        bDark.push(placed(new THREE.BoxGeometry(0.18, 0.15, 0.22), [x, y, z]));
        const dirs = [[sideSign, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, foreSign]];
        for (const d of dirs) {
          const v = new THREE.Vector3(...d);
          const pos = new THREE.Vector3(x, y, z).addScaledVector(v, 0.115);
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), v);
          const nozzle = new THREE.ConeGeometry(0.039, 0.09, 8, 1, true);
          nozzle.applyMatrix4(new THREE.Matrix4().compose(pos, q, new THREE.Vector3(1, 1, 1)));
          bMetal.push(nozzle);
        }
      };
      // Forward cabin cheek corners (mounted cleanly on lower nose sill, flanking the cockpit)
      for (const side of [-1, 1]) {
        addRCSCluster(side * 0.94, 0.24, 1.56, side, 1);
      }
      // Wingtip RCS clusters & Wingtip Nav Lights (port +X = red, starboard -X = green)
      const tipInfo = wingPlanAt(WING.halfSpan);
      for (const [side, mat] of [[1, M.navRed], [-1, M.navGreen]]) {
        // RCS pod tucked cleanly at wingtip aft corner
        addRCSCluster(side * (WING.halfSpan + 0.02), tipInfo.yMid + 0.02, tipInfo.teZ + 0.24, side, -1);
        // Nav light housing at wingtip leading edge
        const nx = side * (WING.halfSpan + 0.05);
        const nz = tipInfo.leZ - 0.14;
        bDark.push(placed(new THREE.BoxGeometry(0.11, 0.08, 0.18), [nx - side * 0.04, tipInfo.yMid + 0.01, nz]));
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), mat);
        bulb.position.set(nx + side * 0.01, tipInfo.yMid + 0.01, nz + 0.05);
        bodyGroup.add(bulb);
      }

      // --- 14. Main Engine Bell at Rear with Glowing Throat ---
      const engY = 0.28;
      const engZ = BODY.rearZ;
      bDark.push(placed(new THREE.CylinderGeometry(0.56, 0.62, 0.22, 20), [0, engY, engZ - 0.04], [Math.PI * 0.5, 0, 0]));
      bMetal.push(placed(new THREE.TorusGeometry(0.42, 0.045, 8, 20), [0, engY, engZ - 0.16]));

      const bellPts = [
        new THREE.Vector2(0.20, 0.0),
        new THREE.Vector2(0.17, 0.08),
        new THREE.Vector2(0.28, 0.22),
        new THREE.Vector2(0.42, 0.42),
        new THREE.Vector2(0.50, 0.58),
        new THREE.Vector2(0.53, 0.66)
      ];
      const mainBellGeo = new THREE.LatheGeometry(bellPts, 24);
      mainBellGeo.rotateX(-Math.PI * 0.5);
      const mainBell = new THREE.Mesh(mainBellGeo, M.engineBell);
      mainBell.position.set(0, engY, engZ - 0.04);
      mainBell.castShadow = true;
      mainBell.receiveShadow = true;
      bodyGroup.add(mainBell);

      for (const [r, dz] of [[0.34, 0.30], [0.46, 0.50], [0.525, 0.64]]) {
        bMetal.push(placed(new THREE.TorusGeometry(r, 0.018, 6, 20), [0, engY, engZ - 0.04 - dz]));
      }
      addStrut(bCopper, [0.32, engY + 0.30, engZ - 0.04], [0.39, engY + 0.10, engZ - 0.36], 0.038, 8);
      addStrut(bCopper, [-0.32, engY + 0.26, engZ - 0.04], [-0.36, engY + 0.04, engZ - 0.32], 0.032, 8);

      const mainThroat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.24, 0.26, 16),
        M.engineGlow
      );
      mainThroat.rotation.x = Math.PI * 0.5;
      mainThroat.position.set(0, engY, engZ - 0.22);
      bodyGroup.add(mainThroat);

      // --- 15. Three Animated Landing Legs (pads touch EXACTLY y = 0 when legs down!) ---
      const legJoints = [];
      const PAD_DROP = 0.082; // distance from padPivot center to bottom of grip ribs

      const buildLandingLeg = (cfg) => {
        const { x, z, mountY, isNose, depRotX, depRotZ, foldAxis, foldAngle } = cfg;
        const hip = new THREE.Group();
        hip.position.set(x, mountY, z);
        bodyGroup.add(hip);

        bDark.push(placed(new THREE.BoxGeometry(0.24, 0.14, 0.28), [x, mountY + 0.03, z]));

        const legPivot = new THREE.Group();
        hip.add(legPivot);

        // Compute exact legLen so bottom of horizontal pad lands precisely on BODY.groundYLocal!
        const legLen = (mountY - PAD_DROP - BODY.groundYLocal) / (Math.cos(depRotX) * Math.cos(depRotZ));

        const legDark = [], legMetal = [];
        legDark.push(placed(new THREE.CylinderGeometry(0.064, 0.054, legLen * 0.56, 10), [0, -legLen * 0.28, 0]));
        legMetal.push(placed(new THREE.CylinderGeometry(0.040, 0.038, legLen * 0.50, 10), [0, -legLen * 0.72, 0]));
        addStrut(legDark, [0, -0.04, 0.11], [0, -legLen * 0.52, 0], 0.024, 6);
        addStrut(legDark, [0, -0.04, -0.11], [0, -legLen * 0.52, 0], 0.024, 6);
        legMetal.push(placed(new THREE.CylinderGeometry(0.080, 0.080, 0.06, 10), [0, -legLen * 0.54, 0]));
        legPivot.add(mergeBucket(legDark, M.darkMetal), mergeBucket(legMetal, M.bareMetal));

        const padPivot = new THREE.Group();
        padPivot.position.set(0, -legLen, 0);
        legPivot.add(padPivot);

        const padDark = [], padMetal = [];
        padMetal.push(placed(new THREE.SphereGeometry(0.056, 8, 8), [0, 0, 0]));
        padDark.push(placed(new THREE.CylinderGeometry(0.19, 0.27, 0.068, 10), [0, -0.038, 0]));
        padDark.push(placed(new THREE.BoxGeometry(0.44, 0.028, 0.08), [0, -0.068, 0]));
        padDark.push(placed(new THREE.BoxGeometry(0.08, 0.028, 0.44), [0, -0.068, 0]));
        padPivot.add(mergeBucket(padDark, M.darkMetal), mergeBucket(padMetal, M.bareMetal));

        legJoints.push({ legPivot, padPivot, isNose, depRotX, depRotZ, foldAxis, foldAngle });
      };

      // Nose leg mounted on solid center keel between chin windows (folds aft under belly!)
      buildLandingLeg({
        x: 0,
        z: 1.24,
        mountY: -0.15,
        isNose: true,
        depRotX: 0.24,
        depRotZ: 0,
        foldAxis: 'x',
        foldAngle: -1.48
      });
      // Port & Starboard main aft legs (mounted at wing roots for a wide, stable stance)
      for (const side of [1, -1]) {
        const lx = side * 1.18;
        const lz = -0.92;
        const lp = wingPlanAt(Math.abs(lx));
        const uLeg = THREE.MathUtils.clamp((lp.leZ - lz) / lp.chord, 0.15, 0.85);
        buildLandingLeg({
          x: lx,
          z: lz,
          mountY: wingSurfaceY(Math.abs(lx), uLeg, false) + 0.02,
          isNose: false,
          depRotX: -0.08,
          depRotZ: side * 0.22,
          foldAxis: 'z',
          foldAngle: -side * 1.44
        });
      }

      // --- 16. Under-Wing Pylons, Clean Hardpoints & Wing-Mounted Orange Boosters ---
      const boosterGroups = [];
      const pylonP = wingPlanAt(BODY.boosterX);
      const pylonZ = (pylonP.leZ + pylonP.teZ) * 0.5 + 0.14;
      const pylonTopY = wingSurfaceY(BODY.boosterX, 0.42, false) + 0.04;
      const hardpointY = 0.13; // clean flat hardpoint plate below wing
      const boosterBaseY = hardpointY - BODY.boosterR - 0.03; // -0.32 -> bottom at -0.74 (clears y=-0.82 ground)
      const boosterBaseZ = pylonZ + 0.24; // slightly forward of wing

      for (const side of [-1, 1]) {
        const px = side * BODY.boosterX;
        const pylonH = Math.max(0.10, pylonTopY - hardpointY);

        // Clean under-wing pylon fairing + flat hardpoint socket plate + two lugs + status light
        bDark.push(placed(new THREE.BoxGeometry(0.14, pylonH, 1.18), [px, hardpointY + pylonH * 0.5, pylonZ]));
        bMetal.push(placed(new THREE.BoxGeometry(0.24, 0.032, 0.96), [px, hardpointY, pylonZ]));
        for (const lz of [-0.30, 0.30]) {
          bDark.push(placed(new THREE.BoxGeometry(0.10, 0.055, 0.14), [px, hardpointY - 0.035, pylonZ + lz]));
          bMetal.push(placed(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 6), [px, hardpointY - 0.042, pylonZ + lz], [0, 0, Math.PI * 0.5]));
        }
        const hpLight = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), side > 0 ? M.navGreen : M.antennaLight);
        hpLight.position.set(px + side * 0.12, hardpointY + 0.02, pylonZ + 0.38);
        bodyGroup.add(hpLight);

        // The ~4.80 m cylindrical orange booster hanging under the pylon
        const bGroup = new THREE.Group();
        bGroup.position.set(px, boosterBaseY, boosterBaseZ);
        bodyGroup.add(bGroup);

        const bodyLen = BODY.boosterLen - 1.32;
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(BODY.boosterR, BODY.boosterR, bodyLen, 22),
          M.boosterOrange
        );
        barrel.rotation.x = Math.PI * 0.5;
        barrel.castShadow = true;
        barrel.receiveShadow = true;
        bGroup.add(barrel);

        const bPartsDark = [], bPartsMetal = [], bPartsCopper = [], bPartsOchre = [];
        const noseLen = 0.84;
        const noseCone = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, BODY.boosterR, noseLen, 20),
          M.boosterOrange
        );
        noseCone.rotation.x = Math.PI * 0.5;
        noseCone.position.z = bodyLen * 0.5 + noseLen * 0.5;
        noseCone.castShadow = true;
        noseCone.receiveShadow = true;
        bGroup.add(noseCone);

        bPartsDark.push(placed(new THREE.SphereGeometry(0.095, 10, 8), [0, 0, bodyLen * 0.5 + noseLen]));
        bPartsMetal.push(placed(new THREE.TorusGeometry(BODY.boosterR + 0.012, 0.020, 6, 20), [0, 0, bodyLen * 0.5]));
        bPartsMetal.push(placed(new THREE.TorusGeometry(BODY.boosterR + 0.012, 0.020, 6, 20), [0, 0, -bodyLen * 0.5]));

        // External feed pipes, clamps & handwheels along flank
        const pAng = side > 0 ? 0.55 : Math.PI - 0.55;
        const pipeX = Math.cos(pAng) * (BODY.boosterR + 0.062);
        const pipeY = Math.sin(pAng) * (BODY.boosterR + 0.062);
        addStrut(bPartsCopper, [pipeX, pipeY, bodyLen * 0.36], [pipeX, pipeY, -bodyLen * 0.46], 0.036, 8);
        addStrut(bPartsMetal, [pipeX * 0.85, pipeY + 0.06, bodyLen * 0.14], [pipeX * 0.85, pipeY + 0.06, -bodyLen * 0.42], 0.022, 6);
        for (const vz of [bodyLen * 0.22, -0.14, -bodyLen * 0.30]) {
          bPartsDark.push(placed(new THREE.BoxGeometry(0.10, 0.10, 0.12), [pipeX, pipeY, vz]));
          bPartsOchre.push(placed(new THREE.TorusGeometry(0.056, 0.014, 6, 10), [pipeX + side * 0.06, pipeY + 0.03, vz], [0, Math.PI * 0.5, 0]));
        }
        bPartsMetal.push(placed(new THREE.SphereGeometry(0.14, 12, 10), [side * (BODY.boosterR + 0.05), -0.14, -bodyLen * 0.34]));

        // Aft skirt & booster engine bell
        bPartsDark.push(placed(new THREE.CylinderGeometry(BODY.boosterR * 0.96, BODY.boosterR * 0.82, 0.28, 18), [0, 0, -bodyLen * 0.5 - 0.13], [Math.PI * 0.5, 0, 0]));
        const bBellPts = [
          new THREE.Vector2(0.14, 0.0),
          new THREE.Vector2(0.12, 0.08),
          new THREE.Vector2(0.23, 0.26),
          new THREE.Vector2(0.35, 0.52),
          new THREE.Vector2(0.38, 0.62)
        ];
        const bBellGeo = new THREE.LatheGeometry(bBellPts, 18);
        bBellGeo.rotateX(-Math.PI * 0.5);
        const bBell = new THREE.Mesh(bBellGeo, M.engineBell);
        bBell.position.set(0, 0, -bodyLen * 0.5 - 0.18);
        bBell.castShadow = true;
        bGroup.add(bBell);

        const bThroat = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.18, 0.22, 12),
          M.engineGlow
        );
        bThroat.rotation.x = Math.PI * 0.5;
        bThroat.position.set(0, 0, -bodyLen * 0.5 - 0.36);
        bGroup.add(bThroat);

        // Booster-side dorsal hook / latch blocks that snap onto the wing hardpoint lugs
        const latchPivots = [];
        for (const lz of [-0.30, 0.30]) {
          const zLocal = (pylonZ + lz) - boosterBaseZ;
          bPartsDark.push(placed(new THREE.BoxGeometry(0.18, 0.08, 0.22), [0, BODY.boosterR + 0.01, zLocal]));
          const lPivot = new THREE.Group();
          lPivot.position.set(0, BODY.boosterR + 0.04, zLocal);
          const lHook = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.08), M.bareMetal);
          lHook.position.set(0, 0.02, 0);
          lPivot.add(lHook);
          bGroup.add(lPivot);
          latchPivots.push(lPivot);
        }

        bGroup.add(
          mergeBucket(bPartsDark, M.darkMetal),
          mergeBucket(bPartsMetal, M.bareMetal),
          mergeBucket(bPartsCopper, M.copperPipe),
          mergeBucket(bPartsOchre, M.patchOchre)
        );
        boosterGroups.push({ group: bGroup, latchPivots, side, baseX: px, baseY: boosterBaseY, baseZ: boosterBaseZ });
      }

      // --- 17. Merge all opaque buckets first, then add Canopy Glass LAST (renderOrder = 10) ---
      const addIf = (m) => { if (m) bodyGroup.add(m); };
      addIf(mergeBucket(bHull, M.hull, true, true, true));
      addIf(mergeBucket(bHeat, M.heatShield, true, true, true));
      addIf(mergeBucket(bDark, M.darkMetal, true, true));
      addIf(mergeBucket(bMetal, M.bareMetal, true, true));
      addIf(mergeBucket(bCopper, M.copperPipe, true, true));
      addIf(mergeBucket(bPatchSage, M.patchSage, true, true));
      addIf(mergeBucket(bPatchOchre, M.patchOchre, true, true));
      addIf(mergeBucket(bPatchSteel, M.patchSteel, true, true));
      addIf(mergeBucket(bIntWall, M.interiorWall, true, true));
      addIf(mergeBucket(bIntDark, M.interiorDark, true, true));
      addIf(mergeBucket(bSeat, M.seatFabric, true, true));
      addIf(mergeBucket(bHarness, M.harnessMat, false, true));
      addIf(mergeBucket(bRed, M.redAccent, true, true));
      addIf(mergeBucket(bWood, M.woodBoard, false, true));

      const glassMesh = mergeBucket(bGlass, M.canopyGlass, false, false);
      if (glassMesh) {
        glassMesh.renderOrder = 10;
        bodyGroup.add(glassMesh);
      }

      // --- 18. Local Night-Mode Lights (dim RED cockpit flood + engine + antenna) ---
      const cockpitRedFlood = new THREE.PointLight(0xff3824, 0, 3.8, 1.8);
      cockpitRedFlood.position.set(0, V.overheadY - 0.10, 1.32);
      bodyGroup.add(cockpitRedFlood);

      const dashGlowLight = new THREE.PointLight(0x88ffd8, 0, 1.8, 2.0);
      dashGlowLight.position.set(0, 0.72, 1.72);
      bodyGroup.add(dashGlowLight);

      const engineLight = new THREE.PointLight(0xff6b24, 0, 6.0, 1.8);
      engineLight.position.set(0, engY, engZ - 0.95);
      bodyGroup.add(engineLight);

      const antennaPointLight = new THREE.PointLight(0xff7722, 0, 3.2, 2.0);
      antennaPointLight.position.set(...antTip);
      bodyGroup.add(antennaPointLight);

      // --- 19. Animation, State Controller & Exported eyePos ---
      const state = {
        boostersAttached: opts.boosters !== undefined ? !!opts.boosters : true,
        legsDown: opts.legsDown !== undefined ? !!opts.legsDown : true,
        shuttersOpen: opts.shuttersOpen !== undefined ? !!opts.shuttersOpen : true,
        night: !!opts.night,
        legT: (opts.legsDown !== undefined ? !!opts.legsDown : true) ? 1 : 0,
        clampT: (opts.boosters !== undefined ? !!opts.boosters : true) ? 1 : 0,
        shutterT: (opts.shuttersOpen !== undefined ? !!opts.shuttersOpen : true) ? 1 : 0, // 1 = open, 0 = closed
        time: 0
      };

      const deployedGroundY = -BODY.groundYLocal; // 0.82 m -> pads touch y = 0
      const stowedHoverY = 1.16;                  // gentle flight-ready hover height when legs folded
      const eyePos = new THREE.Vector3(BODY.pilotX, deployedGroundY + BODY.eyeY, BODY.eyeZ);

      const applyTransforms = () => {
        // Legs (0 = folded, 1 = deployed)
        const lt = state.legT * state.legT * (3 - 2 * state.legT);
        for (const j of legJoints) {
          if (j.foldAxis === 'x') {
            j.legPivot.rotation.x = THREE.MathUtils.lerp(j.foldAngle, j.depRotX, lt);
            j.legPivot.rotation.z = 0;
            j.padPivot.rotation.x = -j.legPivot.rotation.x * lt;
          } else {
            j.legPivot.rotation.x = THREE.MathUtils.lerp(0.14, j.depRotX, lt);
            j.legPivot.rotation.z = THREE.MathUtils.lerp(j.foldAngle, j.depRotZ, lt);
            j.padPivot.rotation.z = -j.legPivot.rotation.z * lt;
            j.padPivot.rotation.x = -j.legPivot.rotation.x * lt;
          }
        }
        bodyGroup.position.y = THREE.MathUtils.lerp(stowedHoverY, deployedGroundY, lt);
        // Keep exported local-space eyePos always synced with hull height
        eyePos.set(BODY.pilotX, bodyGroup.position.y + BODY.eyeY, BODY.eyeZ);

        // Re-entry heat-shield shutters (1 = open/stowed clear of glass, 0 = closed/sealed over chin + nose)
        const st = state.shutterT * state.shutterT * (3 - 2 * state.shutterT);
        for (const s of shutterAssemblies) {
          if (s.type === 'bifold') {
            // Inner leaf folds first when opening, unfolds last when closing
            const foldIn = THREE.MathUtils.clamp(st / 0.55, 0, 1);
            const swingOut = THREE.MathUtils.clamp((st - 0.18) / 0.82, 0, 1);
            s.innerPivot.rotation.z = s.side * 2.95 * foldIn;
            s.outerPivot.rotation.z = s.side * 4.38 * swingOut;
          } else if (s.type === 'visor') {
            // Lower nose visor swings down & tucks neatly under the forward nose lip
            s.pivot.rotation.x = 3.58 * st;
          }
        }

        // Under-wing Boosters (rise ~0.4 m into hardpoint, then dorsal latch blocks snap shut)
        const ct = state.clampT * state.clampT * (3 - 2 * state.clampT);
        const dropFrac = 1 - THREE.MathUtils.clamp(ct / 0.75, 0, 1);
        const latchSnap = THREE.MathUtils.clamp((ct - 0.65) / 0.35, 0, 1);
        const visible = ct > 0.02;
        for (const b of boosterGroups) {
          b.group.visible = visible;
          b.group.position.x = b.baseX;
          b.group.position.y = b.baseY - dropFrac * 0.40;
          b.group.rotation.z = 0;
          for (const lp of b.latchPivots) {
            lp.rotation.x = THREE.MathUtils.lerp(0.55, 0, latchSnap);
          }
        }
      };

      const applyLighting = (tSec = 0) => {
        const isNight = state.night;
        const pulse = 0.85 + 0.15 * Math.sin(tSec * 3.8);
        const antBlink = isNight ? (0.42 + 0.58 * Math.pow(0.5 + 0.5 * Math.sin(tSec * 2.6), 2)) : 0.35;

        M.dashMat.emissiveIntensity = isNight ? 1.85 : 0.38;
        M.overheadMat.emissiveIntensity = isNight ? 1.45 : 0.25;
        M.compassMat.emissiveIntensity = isNight ? 1.60 : 0.30;
        M.floodBulb.emissiveIntensity = isNight ? 2.6 : 0.15;
        M.engineGlow.emissiveIntensity = (isNight ? 3.2 : 1.05) * pulse;
        M.antennaLight.emissiveIntensity = isNight ? 3.4 * antBlink : 0.7;
        M.navRed.emissiveIntensity = isNight ? 2.8 : 0.45;
        M.navGreen.emissiveIntensity = isNight ? 2.8 : 0.45;

        cockpitRedFlood.intensity = isNight ? 2.2 : 0.0;
        dashGlowLight.intensity = isNight ? 0.55 : 0.0;
        engineLight.intensity = isNight ? 3.6 * pulse : 0.0;
        antennaPointLight.intensity = isNight ? 1.6 * antBlink : 0.0;
      };

      applyTransforms();
      applyLighting(0);

      root.userData = {
        variant: V.name,
        lengthMeters: totalLength,
        widthMeters: wingSpanMeters,
        widthWithBoostersMeters: wingSpanMeters,
        wingSpanMeters,
        wingAreaM2,
        eyePos,
        dockPort,
        setBoosters(attached) { state.boostersAttached = !!attached; },
        setLegsDown(down) { state.legsDown = !!down; },
        setShutters(open) { state.shuttersOpen = !!open; },
        setNight(isNight) {
          state.night = !!isNight;
          applyLighting(state.time);
        },
        update(dt) {
          state.time += dt;
          const legTarget = state.legsDown ? 1 : 0;
          const clampTarget = state.boostersAttached ? 1 : 0;
          const shutterTarget = state.shuttersOpen ? 1 : 0;
          const speed = 2.6;
          let dirty = false;

          if (Math.abs(state.legT - legTarget) > 0.0005) {
            state.legT += Math.sign(legTarget - state.legT) * Math.min(Math.abs(legTarget - state.legT), dt * speed);
            dirty = true;
          }
          if (Math.abs(state.clampT - clampTarget) > 0.0005) {
            state.clampT += Math.sign(clampTarget - state.clampT) * Math.min(Math.abs(clampTarget - state.clampT), dt * (speed * 0.85));
            dirty = true;
          }
          if (Math.abs(state.shutterT - shutterTarget) > 0.0005) {
            state.shutterT += Math.sign(shutterTarget - state.shutterT) * Math.min(Math.abs(shutterTarget - state.shutterT), dt * 1.9);
            dirty = true;
          }
          if (dirty) applyTransforms();
          applyLighting(state.time);
        },
        dispose() {
          root.traverse((o) => {
            if (o.isMesh && o.geometry) o.geometry.dispose();
          });
          M.dashMat.dispose();
          M.overheadMat.dispose();
          M.compassMat.dispose();
          M.floodBulb.dispose();
          M.engineGlow.dispose();
          M.antennaLight.dispose();
          M.navRed.dispose();
          M.navGreen.dispose();
        }
      };

      return root;
    }
