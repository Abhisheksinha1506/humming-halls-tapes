// Humming Halls Tapes — canvas renderer: dark top-down horror with flashlight cone
(function (root) {
  'use strict';
  const { TILE, MAPS } = root.HUMMINGHALLSTAPES_DATA;
  const SIM = root.HUMMINGHALLSTAPES_SIM;
  const FX = root.FX;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let cam = { x: 0, y: 0 };
  let T = 0;
  const decor = [];
  for (let i = 0; i < 160; i++) decor.push({ x: (i * 197 + 13) % 1200, y: (i * 331 + 7) % 900, r: 1 + (i % 3), k: i % 5 });

  function resize() {
    canvas.width = canvas.clientWidth * devicePixelRatio;
    canvas.height = canvas.clientHeight * devicePixelRatio;
  }

  function itemSprite(it, t) {
    // returns draw routine for a glowing pickup
    const pulse = 0.75 + 0.25 * Math.sin(t * 3 + it.x * 0.1);
    if (it.type === 'tape') {
      FX.glow(ctx, it.x, it.y, 16, '#c04040', 0.5 * pulse);
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(-0.3);
      ctx.fillStyle = '#2b2b33'; ctx.fillRect(-7, -10, 14, 20);
      ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.strokeRect(-7, -10, 14, 20);
      ctx.fillStyle = '#c04040'; ctx.fillRect(-5, -8, 10, 8);
      ctx.fillStyle = '#e8e8f0'; ctx.fillRect(-4, -7, 8, 6);
      ctx.fillStyle = '#666'; ctx.fillRect(-4, -3, 8, 1.5); ctx.fillRect(-4, -0.5, 8, 1.5);
      ctx.restore();
    } else if (it.type === 'photo') {
      FX.glow(ctx, it.x, it.y, 14, '#d0d0d0', 0.45 * pulse);
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(0.25);
      ctx.fillStyle = '#f5f5f0'; ctx.fillRect(-7, -8, 14, 16);
      ctx.strokeStyle = '#999'; ctx.lineWidth = 1; ctx.strokeRect(-7, -8, 14, 16);
      ctx.fillStyle = '#7a9cc4'; ctx.fillRect(-5, -6, 10, 8);
      ctx.fillStyle = '#334'; ctx.fillRect(-5, 4, 10, 3);
      ctx.restore();
    } else if (it.type === 'medkit') {
      FX.glow(ctx, it.x, it.y, 15, '#e08080', 0.5 * pulse);
      ctx.save(); ctx.translate(it.x, it.y);
      ctx.fillStyle = '#f0f0f0'; ctx.fillRect(-8, -7, 16, 14);
      ctx.strokeStyle = '#c04040'; ctx.lineWidth = 2; ctx.strokeRect(-8, -7, 16, 14);
      ctx.fillStyle = '#c04040'; ctx.fillRect(-2, -5, 4, 10); ctx.fillRect(-6, -2, 12, 4);
      ctx.restore();
    } else if (it.type === 'battery') {
      FX.glow(ctx, it.x, it.y, 15, '#70c0ff', 0.55 * pulse);
      ctx.save(); ctx.translate(it.x, it.y);
      ctx.fillStyle = '#2e4a66'; ctx.fillRect(-4, -9, 8, 16);
      ctx.strokeStyle = '#90caf9'; ctx.lineWidth = 1.5; ctx.strokeRect(-4, -9, 8, 16);
      ctx.fillStyle = '#90caf9'; ctx.fillRect(1, -11, 2, 3);
      ctx.fillStyle = '#e1f5fe'; ctx.fillRect(-2, -7, 4, 8);
      ctx.restore();
    }
  }

  function draw(s) {
    T += 1 / 60;
    const map = s.map || MAPS.forest;
    const w = canvas.width, h = canvas.height;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;

    // camera follows player
    cam.x += ((s.player ? s.player.x : cw / 2) - cw / 2 - cam.x) * 0.12;
    cam.y += ((s.player ? s.player.y : ch / 2) - cw / 2 - cam.y) * 0.12;

    // background
    ctx.fillStyle = s.mapId === 'backhalls' ? '#0c0a06' : '#05070a';
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1), x1 = Math.min(map.w - 1, Math.ceil((cam.x + cw) / TILE) + 1);
    const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1), y1 = Math.min(map.h - 1, Math.ceil((cam.y + ch) / TILE) + 1);
    const halls = s.mapId === 'backhalls';

    // tiles
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const ch2 = map.grid[ty][tx];
      const px = tx * TILE, py = ty * TILE;
      if (ch2 === '#') {
        if (halls) {
          // wallpapered column block: damask-ish
          ctx.fillStyle = '#6e5f2e'; ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = 'rgba(216,192,112,0.25)';
          ctx.fillRect(px + 6, py + 6, TILE - 12, TILE - 12);
          ctx.strokeStyle = 'rgba(120,100,40,0.5)'; ctx.lineWidth = 1;
          ctx.strokeRect(px + 8, py + 8, TILE - 16, TILE - 16);
          ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2, 6, 0, 7); ctx.stroke();
        } else {
          // tree: canopy + trunk
          ctx.fillStyle = '#2c1f14'; ctx.fillRect(px + TILE / 2 - 5, py + TILE / 2 + 4, 10, TILE / 2 - 6);
          const cg = ctx.createRadialGradient(px + TILE / 2 - 5, py + TILE / 2 - 8, 4, px + TILE / 2, py + TILE / 2, TILE * 0.75);
          cg.addColorStop(0, '#1d4a2c'); cg.addColorStop(1, '#0e2416');
          ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2 - 4, TILE * 0.72, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(60,130,70,0.35)';
          ctx.beginPath(); ctx.arc(px + TILE / 2 - 8, py + TILE / 2 - 14, TILE * 0.3, 0, 7); ctx.fill();
        }
        // wall edge highlight toward floor
        const near = [[0, 1], [0, -1], [1, 0], [-1, 0]];
        for (const [dx, dy] of near) {
          const nx = tx + dx, ny = ty + dy;
          if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h || map.grid[ny][nx] === '#') continue;
          ctx.fillStyle = halls ? 'rgba(216,192,112,0.18)' : 'rgba(60,140,80,0.18)';
          if (dy === 1) ctx.fillRect(px, py + TILE - 4, TILE, 4);
          if (dy === -1) ctx.fillRect(px, py, TILE, 4);
          if (dx === 1) ctx.fillRect(px + TILE - 4, py, 4, TILE);
          if (dx === -1) ctx.fillRect(px, py, 4, TILE);
        }
      } else {
        if (halls) {
          // checkerboard corridor floor
          ctx.fillStyle = ch2 === 'T' ? '#665626' : ((tx + ty) % 2 === 0 ? '#6b5b28' : '#655522');
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = 'rgba(0,0,0,0.15)';
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
        } else {
          // forest floor: dark moss + tufts
          const dk = ((tx * 7 + ty * 13) % 5 === 0);
          ctx.fillStyle = dk ? '#081209' : '#0a1a10';
          ctx.fillRect(px, py, TILE, TILE);
          if (ch2 === 'T') {
            // grass tuft
            ctx.strokeStyle = '#1d4a2c'; ctx.lineWidth = 1.5;
            for (let b = -2; b <= 2; b++) {
              ctx.beginPath(); ctx.moveTo(px + TILE / 2 + b * 5, py + TILE / 2 + 6);
              ctx.lineTo(px + TILE / 2 + b * 7, py + TILE / 2 - 4); ctx.stroke();
            }
            if ((tx + ty) % 3 === 0) { ctx.fillStyle = '#d8cfa8'; ctx.fillRect(px + TILE / 2 + 6, py + TILE / 2 - 2, 2, 2); }
          }
        }
      }
      // transition markers
      if (ch2 === 'S') {
        // shed door
        FX.glow(ctx, px + TILE / 2, py + TILE / 2, 18, '#c8a060', 0.4);
        ctx.fillStyle = '#4a3420'; ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
        ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.strokeRect(px + 6, py + 6, TILE - 12, TILE - 12);
        ctx.fillStyle = '#c8a060'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText('▼', px + TILE / 2, py + TILE / 2 + 5); ctx.textAlign = 'left';
      }
      if (ch2 === 'D') {
        // doorway
        FX.glow(ctx, px + TILE / 2, py + TILE / 2, 16, halls ? '#d8c070' : '#7ab86a', 0.35);
        ctx.fillStyle = halls ? '#3a2f14' : '#1a3018'; ctx.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
        ctx.strokeStyle = halls ? '#8a7a3a' : '#2e6b3e'; ctx.lineWidth = 2;
        ctx.strokeRect(px + 7, py + 7, TILE - 14, TILE - 14);
        ctx.fillStyle = halls ? '#d8c070' : '#7ab86a'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
        ctx.fillText('◄', px + TILE / 2, py + TILE / 2 + 5); ctx.textAlign = 'left';
      }
      if (ch2 === 'E') {
        // sealed exit
        const open = s.tapeCount >= 4;
        FX.glow(ctx, px + TILE / 2, py + TILE / 2, open ? 26 : 10, open ? '#8f8' : '#555', open ? 0.6 : 0.2);
        ctx.fillStyle = '#123'; ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
        ctx.strokeStyle = open ? '#8f8' : '#555'; ctx.lineWidth = 2; ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
        ctx.fillStyle = open ? '#8f8' : '#666'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
        ctx.fillText('E', px + TILE / 2 - 3, py + TILE / 2 + 5); ctx.textAlign = 'left';
        if (open) {
          ctx.fillStyle = 'rgba(140,255,140,0.15)';
          ctx.beginPath(); ctx.moveTo(px + TILE / 2, py + TILE / 2); ctx.lineTo(px + TILE - 4, py + 6); ctx.lineTo(px + TILE - 4, py + TILE - 6); ctx.closePath(); ctx.fill();
        }
      }
    }

    // floor decoration scatter (world-space, subtle)
    for (const d of decor) {
      const dx = d.x % (map.w * TILE), dy = d.y % (map.h * TILE);
      if (dx < cam.x - 20 || dx > cam.x + cw + 20 || dy < cam.y - 20 || dy > cam.y + ch + 20) continue;
      if (halls) {
        ctx.fillStyle = 'rgba(216,192,112,0.06)';
        ctx.fillRect(dx, dy, 3, 3);
      } else {
        ctx.strokeStyle = 'rgba(40,110,60,0.4)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + 3, dy - 5); ctx.stroke();
      }
    }

    // items
    for (const it of s.items) {
      if (it.taken) continue;
      itemSprite(it, T);
    }

    // monster (dark red wisp)
    const m = s.monster;
    if (m && !m.dormant) {
      const chase = s.monState === 'chase';
      // tendrils
      ctx.strokeStyle = chase ? 'rgba(160,16,16,0.7)' : 'rgba(64,16,16,0.6)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        const ta = i * Math.PI / 3 + T * (chase ? 3 : 1);
        const tl = m.r + 6 + Math.sin(T * 6 + i * 2) * 3;
        ctx.beginPath();
        ctx.moveTo(m.x + Math.cos(ta) * m.r * 0.7, m.y + Math.sin(ta) * m.r * 0.7);
        ctx.quadraticCurveTo(m.x + Math.cos(ta + 0.4) * tl * 0.7, m.y + Math.sin(ta + 0.4) * tl * 0.7, m.x + Math.cos(ta) * tl, m.y + Math.sin(ta) * tl);
        ctx.stroke();
      }
      const mg = ctx.createRadialGradient(m.x - m.r * 0.3, m.y - m.r * 0.3, 2, m.x, m.y, m.r * 1.4);
      mg.addColorStop(0, chase ? '#c02020' : '#5a1a1a'); mg.addColorStop(1, chase ? '#5a0a0a' : '#2a0808');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      // hollow eyes
      const lookA = Math.atan2((s.player ? s.player.y : m.y) - m.y, (s.player ? s.player.x : m.x) - m.x);
      ctx.fillStyle = '#ff3030';
      for (const eo of [-0.35, 0.35]) {
        const ex = m.x + Math.cos(lookA + eo) * m.r * 0.45;
        const ey = m.y + Math.sin(lookA + eo) * m.r * 0.45;
        FX.glow(ctx, ex, ey, 7, '#ff3030', 0.8);
        ctx.beginPath(); ctx.arc(ex, ey, 2.2, 0, 7); ctx.fill();
      }
      // maw
      ctx.strokeStyle = '#1a0505'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(m.x + Math.cos(lookA) * m.r * 0.5, m.y + Math.sin(lookA) * m.r * 0.5, m.r * 0.3, lookA - 0.8, lookA + 0.8); ctx.stroke();
    }

    // player
    const p = s.player;
    if (p) {
      const ang = Math.atan2(p.vy || 0.001, p.vx || 0.001);
      // flashlight cone in world space
      const lit = s.flashlightOn && s.battery > 0;
      const range = lit ? 170 : 0;
      if (lit) {
        const flick = 0.92 + Math.sin(T * 30) * 0.04 + Math.sin(T * 47) * 0.03;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const cone = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, range);
        cone.addColorStop(0, `rgba(255,240,180,${0.28 * flick})`);
        cone.addColorStop(0.6, `rgba(255,230,160,${0.12 * flick})`);
        cone.addColorStop(1, 'rgba(255,230,160,0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.arc(p.x, p.y, range, ang - 0.55, ang + 0.55);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r * 0.8, p.r * 0.9, p.r * 0.35, 0, 0, 7); ctx.fill();
      // body: survivor in jacket
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang + Math.PI / 2);
      const pg = ctx.createRadialGradient(-2, -3, 2, 0, 0, p.r + 2);
      pg.addColorStop(0, '#eceff4'); pg.addColorStop(1, '#90a4ae');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#37474f'; ctx.lineWidth = 2; ctx.stroke();
      // hood
      ctx.fillStyle = '#546e7a';
      ctx.beginPath(); ctx.arc(0, -p.r * 0.3, p.r * 0.65, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#37474f'; ctx.lineWidth = 1.5; ctx.stroke();
      // face shadow
      ctx.fillStyle = '#263238';
      ctx.beginPath(); ctx.arc(0, -p.r * 0.35, p.r * 0.35, 0, 7); ctx.fill();
      // eyes
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.arc(-p.r * 0.15, -p.r * 0.4, 1.6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(p.r * 0.15, -p.r * 0.4, 1.6, 0, 7); ctx.fill();
      // flashlight held forward
      if (lit) {
        ctx.fillStyle = '#37474f'; ctx.fillRect(p.r * 0.4, -3, 10, 6);
        FX.glow(ctx, p.r * 1.1, 0, 10, '#fff9c4', 0.9);
        ctx.fillStyle = '#fff9c4'; ctx.fillRect(p.r * 1.35, -2, 3, 4);
      }
      ctx.restore();
    }

    ctx.restore();

    // darkness overlay: reveal around player
    const lit = s.flashlightOn && s.battery > 0;
    const rad = lit ? 190 : 95;
    const px = (p ? p.x : cam.x + cw / 2) - cam.x, py = (p ? p.y : cam.y + ch / 2) - cam.y;
    const g = ctx.createRadialGradient(px, py, rad * 0.2, px, py, rad);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    g.addColorStop(0.85, 'rgba(0,0,0,0.8)');
    g.addColorStop(1, 'rgba(0,0,0,0.96)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);

    // vignette + subtle film grain feel via vignette
    if (FX.vignette) FX.vignette(ctx, cw, ch, 0.5);

    // HUD
    FX.panel(ctx, 8, 8, 400, 40, { radius: 10, fill: 'rgba(5,5,8,0.85)', border: 'rgba(216,207,168,0.35)' });
    FX.text(ctx, `HP`, 16, 20, 11, '#e8d8a0', { align: 'left', bold: true });
    FX.bar(ctx, 40, 15, 70, 10, s.hp / 100, { fg: s.hp > 35 ? '#7ee08a' : '#ef5350', bg: 'rgba(60,20,20,0.6)' });
    FX.text(ctx, `TAPES ${s.tapeCount}/4`, 120, 20, 12, '#e8d8a0', { align: 'left', bold: true });
    FX.text(ctx, `Meds ${s.inventory.medkits}`, 220, 20, 11, '#e08080', { align: 'left' });
    FX.text(ctx, `Batt ${Math.ceil(s.battery)}${s.flashlightOn ? '*' : ''}`, 310, 20, 11, s.flashlightOn && s.battery > 20 ? '#70c0ff' : '#666', { align: 'left' });
    FX.text(ctx, s.map ? s.map.name : '', cw - 10, 20, 11, '#999', { align: 'right' });
    if (s.msgT > 0) {
      FX.panel(ctx, cw / 2 - 160, 52, 320, 30, { radius: 9, fill: 'rgba(10,8,4,0.9)', border: '#e8d8a0' });
      FX.text(ctx, s.msg, cw / 2, 68, 14, '#e8d8a0', { bold: true });
    }
  }

  root.HUMMINGHALLSTAPES_RENDER = { draw, resize, getCam: () => cam };
})(typeof window !== 'undefined' ? window : globalThis);
