// Humming Halls Tapes — canvas renderer: dark top-down horror with flashlight cone
(function (root) {
  'use strict';
  const { TILE, MAPS } = root.HUMMINGHALLSTAPES_DATA;
  const SIM = root.HUMMINGHALLSTAPES_SIM;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let cam = { x: 0, y: 0 };

  function resize() {
    canvas.width = canvas.clientWidth * devicePixelRatio;
    canvas.height = canvas.clientHeight * devicePixelRatio;
  }

  function draw(s) {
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

    // tiles
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const ch2 = map.grid[ty][tx];
      const px = tx * TILE, py = ty * TILE;
      if (ch2 === '#') {
        if (s.mapId === 'backhalls') { ctx.fillStyle = '#8a7a3a'; }
        else { ctx.fillStyle = '#0e2416'; }
        ctx.fillRect(px, py, TILE, TILE);
        // wall edge highlight
        ctx.fillStyle = s.mapId === 'backhalls' ? '#a89050' : '#1d4a2c';
        ctx.fillRect(px, py, TILE, 3);
      } else {
        if (s.mapId === 'backhalls') {
          ctx.fillStyle = ((tx + ty) % 2 === 0) ? '#6e5f2e' : '#665626';
          ctx.fillStyle = '#6b5b28';
        } else {
          ctx.fillStyle = ((tx * 7 + ty * 13) % 5 === 0) ? '#0a1a10' : '#081209';
        }
        ctx.fillRect(px, py, TILE, TILE);
      }
      // transition markers
      if (ch2 === 'S') { ctx.fillStyle = '#4a3420'; ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8); ctx.fillStyle = '#c8a060'; ctx.font = '10px monospace'; ctx.fillText('▼', px + TILE / 2 - 3, py + TILE / 2 + 4); }
      if (ch2 === 'D') { ctx.fillStyle = '#3a2f14'; ctx.fillRect(px + 6, py + 6, TILE - 12, TILE - 12); ctx.fillStyle = '#d8c070'; ctx.font = '10px monospace'; ctx.fillText('◄', px + TILE / 2 - 3, py + TILE / 2 + 4); }
      if (ch2 === 'E') { ctx.fillStyle = '#123'; ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8); ctx.strokeStyle = s.tapeCount >= 4 ? '#8f8' : '#555'; ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8); ctx.fillStyle = s.tapeCount >= 4 ? '#8f8' : '#666'; ctx.font = '10px monospace'; ctx.fillText('E', px + TILE / 2 - 3, py + TILE / 2 + 4); }
    }

    // items
    for (const it of s.items) {
      if (it.taken) continue;
      const colors = { tape: '#c04040', photo: '#d0d0d0', medkit: '#e08080', battery: '#70c0ff' };
      ctx.fillStyle = colors[it.type] || '#fff';
      ctx.beginPath();
      ctx.arc(it.x, it.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.font = '8px monospace';
      ctx.fillText(it.type === 'tape' ? 'T' : it.type === 'photo' ? 'P' : it.type === 'medkit' ? 'M' : 'B', it.x - 3, it.y + 3);
    }

    // monster (dark red wisp)
    const m = s.monster;
    if (m) {
      const chase = s.monState === 'chase';
      ctx.fillStyle = chase ? '#a01010' : '#401010';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff3030';
      ctx.beginPath(); ctx.arc(m.x - 4, m.y - 3, 2, 0, Math.PI * 2); ctx.arc(m.x + 4, m.y - 3, 2, 0, Math.PI * 2); ctx.fill();
    }

    // player
    const p = s.player;
    if (p) {
      ctx.fillStyle = '#d8d8e0';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#333';
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
      // flashlight direction = movement dir or facing last move; draw small cone indicator
      if (s.flashlightOn && s.battery > 0) {
        const ang = Math.atan2(p.vy || 0.001, p.vx || 0.001);
        ctx.fillStyle = 'rgba(255,240,180,0.10)';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.arc(p.x, p.y, 160, ang - 0.5, ang + 0.5);
        ctx.closePath(); ctx.fill();
      }
    }

    ctx.restore();

    // darkness overlay: reveal around player
    const lit = s.flashlightOn && s.battery > 0;
    const rad = lit ? 170 : 80;
    const px = (p ? p.x : cam.x + cw / 2) - cam.x, py = (p ? p.y : cam.y + ch / 2) - cam.y;
    const g = ctx.createRadialGradient(px, py, rad * 0.25, px, py, rad);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0.93)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);

    // HUD
    ctx.fillStyle = '#ccc';
    ctx.font = '12px monospace';
    ctx.fillText(`HP ${Math.ceil(s.hp)}   Tapes ${s.tapeCount}/4   Meds ${s.inventory.medkits}   Batt ${Math.ceil(s.battery)}${s.flashlightOn ? '*' : ''}`, 10, 18);
    ctx.fillText(s.map ? s.map.name : '', 10, 34);
    if (s.msgT > 0) {
      ctx.fillStyle = '#e8d8a0';
      ctx.font = '14px monospace';
      ctx.fillText(s.msg, cw / 2 - ctx.measureText(s.msg).width / 2, 30);
    }
  }

  root.HUMMINGHALLSTAPES_RENDER = { draw, resize, getCam: () => cam };
})(typeof window !== 'undefined' ? window : globalThis);
