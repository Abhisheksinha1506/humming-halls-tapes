// Humming Halls Tapes — canvas renderer.
// A found-footage look: the night forest is wet grass, pines and a dense
// tree line around a crooked shed; the back halls are damp yellow carpet,
// striped wallpaper pillars and buzzing ceiling panels that flicker. The
// player carries a real flashlight cone cut out of the dark, the thing in
// the halls is a smoky shape with red eyes that flares when it chases, and
// the HUD is a camcorder viewfinder (REC, tape count, battery, health) with
// scanlines and grain. Reads the state and draws it; it never changes the
// rules. Movement is keyboard only, so the view fills the whole window.
(function (root) {
  'use strict';
  const { TILE, MAPS, PLAYER } = root.HUMMINGHALLSTAPES_DATA;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const SW = 720, SH = 450;                       // stage the camera shows
  const TAU = Math.PI * 2;
  const FONT = "'Courier New',monospace";
  const MAX_LAYER_SCALE = 2;                      // map layers are big; cap their resolution
  let cam = { x: 0, y: 0 };
  const look = { face: 0, mapId: null };
  const mask = document.createElement('canvas');  // darkness, reused every frame
  const mctx = mask.getContext('2d');

  /** Kept for game.js; the canvas is sized every frame in draw(). */
  function resize() {}

  // ---------- maps (painted once per window size) ----------
  function pine(g, x, y, s, dark) {
    g.fillStyle = 'rgba(0,0,0,.45)'; FX.disc(g, x + 6, y + 10, 20 * s, 8 * s); g.fill();
    for (let i = 0; i < 3; i++) {
      const r = (20 - i * 5) * s, yy = y - i * 6 * s;
      g.fillStyle = dark ? ['#0a1d12', '#0d2617', '#12301d'][i] : ['#0f2a18', '#143620', '#1a4429'][i];
      const pts = []; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; const rr = r * (k % 2 ? 0.72 : 1); pts.push(x + Math.cos(a) * rr, yy + Math.sin(a) * rr); }
      FX.poly(g, pts); g.fill();
    }
    g.fillStyle = 'rgba(160,220,170,.08)'; FX.disc(g, x - 5 * s, y - 14 * s, 5 * s); g.fill();
  }
  function paintForest(g) {
    const map = MAPS.forest, gw = map.w * TILE, gh = map.h * TILE;
    g.fillStyle = '#07120b'; g.fillRect(0, 0, gw, gh);
    for (let i = 0; i < 1600; i++) { g.fillStyle = i % 3 ? 'rgba(40,90,50,.18)' : 'rgba(0,0,0,.25)'; g.fillRect(FX.rnd(i) * gw, FX.rnd(i * 3) * gh, 2 + FX.rnd(i * 5) * 3, 1); }
    for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(60,120,70,.35)'; g.lineWidth = 1; const x = FX.rnd(i * 9) * gw, y = FX.rnd(i * 11) * gh; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 5); g.moveTo(x + 3, y); g.lineTo(x + 3, y - 6); g.stroke(); }
    // muddy trail from the spawn to the shed
    g.strokeStyle = 'rgba(60,45,25,.55)'; g.lineWidth = 26; g.beginPath(); g.moveTo(16.5 * TILE, 4.5 * TILE); g.quadraticCurveTo(15 * TILE, 7 * TILE, 16.5 * TILE, 9.5 * TILE); g.stroke();
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
      const ch = map.grid[ty][tx], px = tx * TILE, py = ty * TILE, cx = px + TILE / 2, cy = py + TILE / 2;
      if (ch === 'T') { for (let k = 0; k < 6; k++) { g.strokeStyle = '#2f6b3a'; g.lineWidth = 2; const ox = px + 8 + k * 4; g.beginPath(); g.moveTo(ox, py + 30); g.lineTo(ox + (k % 2 ? 3 : -3), py + 14); g.stroke(); } }
      if (ch === '#') {
        const edge = tx === 0 || ty === 0 || tx === map.w - 1 || ty === map.h - 1 || ty === 9;
        pine(g, cx, cy, edge ? 1.15 : 1, edge);
      }
      if (ch === 'D') { g.fillStyle = 'rgba(80,60,30,.6)'; g.fillRect(px + 6, py, TILE - 12, TILE); }
      if (ch === 'S') {                                                      // the shed
        g.fillStyle = '#2b1d10'; g.fillRect(px - 14, py - 26, TILE + 28, TILE + 18);
        g.fillStyle = '#3d2914'; for (let k = 0; k < 6; k++) g.fillRect(px - 12 + k * 11, py - 24, 9, TILE + 14);
        g.fillStyle = '#1a1209'; FX.poly(g, [px - 20, py - 24, px + TILE / 2, py - 46, px + TILE + 20, py - 24]); g.fill();
        g.fillStyle = '#0a0703'; g.fillRect(px + 8, py + 2, TILE - 16, TILE - 6);
        g.fillStyle = '#c8a060'; g.fillRect(px + TILE - 13, py + 18, 3, 3);
      }
    }
  }
  function paintHalls(g) {
    const map = MAPS.backhalls, gw = map.w * TILE, gh = map.h * TILE;
    g.fillStyle = '#6d5d2a'; g.fillRect(0, 0, gw, gh);
    for (let i = 0; i < 2400; i++) { g.fillStyle = i % 2 ? 'rgba(120,100,40,.25)' : 'rgba(60,50,20,.2)'; g.fillRect(FX.rnd(i) * gw, FX.rnd(i * 7) * gh, 2, 2); }
    for (let i = 0; i < 18; i++) { const x = FX.rnd(i * 13) * gw, y = FX.rnd(i * 17) * gh, r = 14 + FX.rnd(i * 3) * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(50,40,10,.35)'); gr.addColorStop(1, 'rgba(50,40,10,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }  // damp stains
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
      const ch = map.grid[ty][tx], px = tx * TILE, py = ty * TILE;
      if (ch === '#') {
        g.fillStyle = '#b8a356'; g.fillRect(px, py, TILE, TILE);
        for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(120,100,40,.35)'; g.fillRect(px + 3 + k * 8, py, 3, TILE); }
        g.fillStyle = 'rgba(255,240,170,.35)'; g.fillRect(px, py, TILE, 3);
        g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(px, py + TILE - 6, TILE, 6);
      }
      if (ch === 'D') { g.fillStyle = '#3a2f14'; g.fillRect(px + 4, py + 2, TILE - 8, TILE - 4); g.fillStyle = '#5a4a24'; g.fillRect(px + 7, py + 5, TILE - 14, TILE - 10); g.fillStyle = '#d8c070'; g.fillRect(px + TILE - 12, py + 20, 3, 3); }
      if (ch === 'E') { g.fillStyle = '#10201a'; g.fillRect(px + 2, py + 2, TILE - 4, TILE - 4); }
    }
  }

  // ---------- things ----------
  function item(it, t) {
    const bob = Math.sin(t * 3 + it.x) * 1.5, x = it.x, y = it.y + bob;
    FX.glow(ctx, x, y, 18, it.type === 'tape' ? '#ff5252' : it.type === 'battery' ? '#40c4ff' : '#fff59d', 0.35);
    if (it.type === 'tape') {
      FX.box(ctx, x - 10, y - 6, 20, 12, 2); FX.ink(ctx, '#1b1b1b', 1, '#555');
      ctx.fillStyle = '#e0e0e0'; ctx.fillRect(x - 7, y - 4, 14, 4);
      for (const ox of [-4, 4]) { FX.disc(ctx, x + ox, y + 2.5, 2.2); ctx.fillStyle = '#777'; ctx.fill(); }
    } else if (it.type === 'photo') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.25);
      ctx.fillStyle = '#f5f5f0'; ctx.fillRect(-8, -9, 16, 18); ctx.fillStyle = '#26323a'; ctx.fillRect(-6, -7, 12, 11);
      ctx.fillStyle = 'rgba(255,240,170,.5)'; FX.disc(ctx, 1, -2, 3); ctx.fill(); ctx.restore();
    } else if (it.type === 'medkit') {
      FX.box(ctx, x - 5, y - 8, 10, 15, 3); FX.ink(ctx, '#ff8a65', 1, '#3e1a10');
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 5, y - 9, 10, 4); ctx.fillRect(x - 3, y - 1, 6, 4);
    } else {
      FX.box(ctx, x - 5, y - 9, 10, 17, 2); FX.ink(ctx, '#263238', 1, '#90caf9');
      ctx.fillStyle = '#40c4ff'; ctx.fillRect(x - 3, y - 2, 6, 8); ctx.fillStyle = '#cfd8dc'; ctx.fillRect(x - 2, y - 11, 4, 2);
    }
  }
  function exitDoor(s, t) {
    if (s.mapId !== 'backhalls') return;
    const g = s.map.grid;
    for (let ty = 0; ty < s.map.h; ty++) for (let tx = 0; tx < s.map.w; tx++) if (g[ty][tx] === 'E') {
      const open = s.tapeCount >= 4, x = tx * TILE + TILE / 2, y = ty * TILE + TILE / 2;
      FX.glow(ctx, x, y, open ? 60 : 30, open ? '#69f0ae' : '#ff5252', open ? 0.5 + Math.sin(t * 4) * 0.15 : 0.25);
      FX.box(ctx, x - 14, y - 16, 28, 32, 3); FX.ink(ctx, open ? '#0f3a26' : '#1c1414', 2, open ? '#69f0ae' : '#5d4037');
      FX.box(ctx, x - 13, y - 26, 26, 9, 2); FX.ink(ctx, open ? '#1b5e20' : '#4e1010');
      FX.text(ctx, 'EXIT', x, y - 19, { size: 7, weight: 900, font: FONT, color: open ? '#b9f6ca' : '#ff8a80' });
    }
  }
  function ceilingLights(s, t) {
    if (s.mapId !== 'backhalls') return;
    for (let ty = 2; ty < s.map.h; ty += 4) for (let tx = 2; tx < s.map.w; tx += 5) {
      const x = tx * TILE + 20, y = ty * TILE + 20, k = tx * 31 + ty * 17;
      const flick = FX.view.calm ? 1 : (FX.rnd(k + Math.floor(t * 12)) > 0.96 ? 0.2 : 1);
      ctx.globalAlpha = flick; FX.glow(ctx, x, y, 70, '#fff3c4', 0.22);
      ctx.fillStyle = '#fffbe6'; ctx.fillRect(x - 18, y - 5, 36, 10); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(90,80,40,.6)'; ctx.lineWidth = 1; ctx.strokeRect(x - 18, y - 5, 36, 10);
    }
  }
  function monster(s, t) {
    const m = s.monster; if (!m) return;
    const chase = s.monState === 'chase', calm = FX.view.calm;
    FX.glow(ctx, m.x, m.y, chase ? 46 : 30, chase ? '#d50000' : '#4a0000', chase ? 0.45 : 0.3);
    for (let i = 0; i < 9; i++) {                                         // smoky body
      const a = i / 9 * TAU + (calm ? 0 : t * 0.8), rr = m.r * (0.9 + (calm ? 0 : Math.sin(t * 5 + i * 2) * 0.25));
      FX.disc(ctx, m.x + Math.cos(a) * m.r * 0.45, m.y + Math.sin(a) * m.r * 0.45, rr * 0.75);
      ctx.fillStyle = `rgba(${chase ? 30 : 12},0,0,.55)`; ctx.fill();
    }
    ctx.strokeStyle = 'rgba(10,0,0,.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {                                         // tendrils
      const a = i / 6 * TAU + (calm ? 0 : Math.sin(t * 2 + i) * 0.4);
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.quadraticCurveTo(m.x + Math.cos(a + 0.5) * m.r * 1.4, m.y + Math.sin(a + 0.5) * m.r * 1.4, m.x + Math.cos(a) * m.r * 2.1, m.y + Math.sin(a) * m.r * 2.1); ctx.stroke();
    }
    for (const ox of [-4.5, 4.5]) { FX.glow(ctx, m.x + ox, m.y - 3, 6, '#ff1744', 0.8); FX.disc(ctx, m.x + ox, m.y - 3, 2.2, 1.4); ctx.fillStyle = '#ffcdd2'; ctx.fill(); }
  }
  function player(s) {
    const p = s.player; if (!p) return;
    if (Math.hypot(p.vx, p.vy) > 0.01) look.face = Math.atan2(p.vy, p.vx);
    FX.shadow(ctx, p.x, p.y + 6, p.r, p.r * 0.45, 0.4);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(look.face);
    FX.disc(ctx, -2, 0, p.r * 0.8, p.r); FX.ink(ctx, '#3e4a52', 1.5, '#0b0f12');        // shoulders
    FX.box(ctx, 4, 3, 11, 4, 2); FX.ink(ctx, '#b0bec5', 1, '#0b0f12');                 // flashlight
    FX.disc(ctx, 0, 0, p.r * 0.55); FX.ink(ctx, '#6d4c41', 1.2, '#0b0f12');            // head
    ctx.restore();
  }

  // ---------- darkness and HUD ----------
  function darkness(s, v, sx, sy, k) {
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    if (mask.width !== cw || mask.height !== ch) { mask.width = cw; mask.height = ch; }
    const lit = s.flashlightOn && s.battery > 0, hall = s.mapId === 'backhalls';
    mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.globalCompositeOperation = 'source-over';
    mctx.clearRect(0, 0, cw, ch);
    mctx.fillStyle = hall ? 'rgba(8,6,0,.8)' : 'rgba(0,2,4,.93)'; mctx.fillRect(0, 0, cw, ch);
    mctx.globalCompositeOperation = 'destination-out';
    const ring = (r, a) => { const g = mctx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); mctx.fillStyle = g; mctx.fillRect(0, 0, cw, ch); };
    ring(PLAYER.sightDark * k * 1.4, 1);
    if (lit) {
      const flick = v.calm || s.battery > 15 ? 1 : 0.6 + FX.rnd(Math.floor(v.t * 20)) * 0.4;
      const R = PLAYER.sightLit * k * 1.15;
      mctx.save(); mctx.globalAlpha = flick;
      const g = mctx.createRadialGradient(sx, sy, 0, sx, sy, R); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.8, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = g; mctx.beginPath(); mctx.moveTo(sx, sy); mctx.arc(sx, sy, R, look.face - 0.55, look.face + 0.55); mctx.closePath(); mctx.fill();
      mctx.restore();
      ring(PLAYER.sightLit * k * 0.45, 0.6);
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(mask, 0, 0); ctx.restore();
    if (lit) {                                                             // warm beam on top
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
      const R = PLAYER.sightLit * k, g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R); g.addColorStop(0, 'rgba(255,236,170,.18)'); g.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, R, look.face - 0.5, look.face + 0.5); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  function scanlines(v) {
    const c = FX.layer('scan', 4, 4, g => { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, 4, 1); g.fillRect(0, 2, 4, 1); }, 1);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = ctx.createPattern(c, 'repeat'); ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
    if (!v.calm) for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,255,255,${0.03 + Math.random() * 0.05})`; ctx.fillRect(v.x + Math.random() * v.w, v.y + Math.random() * v.h, 2, 1); }
  }
  function viewfinder(s, v) {
    const L = v.x + 14, T = v.y + 12, R = v.x + v.w - 14, B = v.y + v.h - 12;
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
    for (const [x, y, dx, dy] of [[L, T, 1, 1], [R, T, -1, 1], [L, B, 1, -1], [R, B, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x, y + dy * 22); ctx.lineTo(x, y); ctx.lineTo(x + dx * 22, y); ctx.stroke(); }
    const on = v.calm || Math.floor(v.t * 2) % 2 === 0;
    if (on) { FX.disc(ctx, L + 18, T + 20, 5); ctx.fillStyle = '#ff1744'; ctx.fill(); }
    FX.text(ctx, 'REC', L + 30, T + 24.5, { size: 15, weight: 900, font: FONT, align: 'left', color: '#fff' });
    const tm = s.time || 0, mm = String(Math.floor(tm / 60)).padStart(2, '0'), ss = String(Math.floor(tm % 60)).padStart(2, '0'), ff = String(Math.floor((tm % 1) * 30)).padStart(2, '0');
    FX.text(ctx, `00:${mm}:${ss}:${ff}`, L + 76, T + 24.5, { size: 13, weight: 700, font: FONT, align: 'left', color: '#fff' });
    FX.text(ctx, s.map ? s.map.name.toUpperCase() : '', L + 18, T + 44, { size: 11, weight: 700, font: FONT, align: 'left', color: 'rgba(255,255,255,.75)' });
    // battery
    const bx = R - 70, by = T + 12, pct = Math.max(0, s.battery) / PLAYER.batteryMax;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(bx, by, 44, 16); ctx.fillStyle = '#fff'; ctx.fillRect(bx + 44, by + 5, 3, 6);
    for (let i = 0; i < 4; i++) if (pct > i / 4 + 0.02) { ctx.fillStyle = pct < 0.25 ? '#ff5252' : '#fff'; ctx.fillRect(bx + 3 + i * 10, by + 3, 8, 10); }
    FX.text(ctx, s.flashlightOn ? 'LIGHT' : 'OFF', bx - 8, by + 12.5, { size: 11, weight: 900, font: FONT, align: 'right', color: s.flashlightOn ? '#fff59d' : '#90a4ae' });
    FX.text(ctx, `B×${s.inventory.batteries}`, R - 26, by + 32, { size: 11, weight: 700, font: FONT, align: 'right', color: '#90caf9' });
    // tapes, health, painkillers along the bottom
    for (let i = 0; i < 4; i++) {
      const x = L + 18 + i * 30, y = B - 30, got = i < s.tapeCount;
      FX.box(ctx, x, y, 24, 15, 2); FX.ink(ctx, got ? '#212121' : 'rgba(255,255,255,.06)', 1.2, got ? '#ff5252' : 'rgba(255,255,255,.35)');
      if (got) { ctx.fillStyle = '#e0e0e0'; ctx.fillRect(x + 4, y + 3, 16, 4); }
    }
    FX.text(ctx, 'TAPES', L + 18, B - 36, { size: 10, weight: 900, font: FONT, align: 'left', color: 'rgba(255,255,255,.75)' });
    FX.text(ctx, 'HP', R - 200, B - 19, { size: 11, weight: 900, font: FONT, align: 'left', color: '#fff' });
    FX.bar(ctx, R - 176, B - 30, 110, 12, s.hp / PLAYER.maxHp, s.hp > 35 ? ['#e0e0e0', '#9e9e9e'] : ['#ff8a80', '#d50000']);
    FX.text(ctx, `H×${s.inventory.medkits}`, R - 26, B - 19, { size: 11, weight: 700, font: FONT, align: 'right', color: '#ffab91' });
    if (s.msgT > 0 && s.msg) {
      ctx.globalAlpha = Math.min(1, s.msgT * 2);
      ctx.font = `700 15px ${FONT}`; const w = ctx.measureText(s.msg).width + 30, cx = v.x + v.w / 2;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(cx - w / 2, B - 74, w, 28);
      FX.text(ctx, s.msg, cx, B - 55, { size: 15, weight: 700, font: FONT, color: '#f3e5ab' });
      ctx.globalAlpha = 1;
    }
  }

  function draw(s) {
    const v = FX.begin(ctx, SW, SH), t = v.t;
    const map = s.map || MAPS.forest, p = s.player;
    const tx = p ? p.x : SW / 2, ty = p ? p.y : SH / 2;
    if (look.mapId !== s.mapId) { look.mapId = s.mapId; cam.x = tx - SW / 2; cam.y = ty - SH / 2; }   // snap on map change
    cam.x += (tx - SW / 2 - cam.x) * 0.12; cam.y += (ty - SH / 2 - cam.y) * 0.12;
    const hall = s.mapId === 'backhalls';
    ctx.fillStyle = hall ? '#0c0a06' : '#020504'; ctx.fillRect(v.x, v.y, v.w, v.h);
    ctx.save(); ctx.translate(-cam.x, -cam.y);
    const lk = Math.min(v.k, MAX_LAYER_SCALE);
    ctx.drawImage(FX.layer(hall ? 'halls' : 'forest', map.w * TILE, map.h * TILE, hall ? paintHalls : paintForest, lk), 0, 0, map.w * TILE, map.h * TILE);
    ceilingLights(s, t);
    exitDoor(s, t);
    for (const it of s.items) if (!it.taken) item(it, t);
    monster(s, t);
    player(s);
    ctx.restore();
    if (!hall && !v.calm) for (let i = 0; i < 26; i++) {                  // fireflies, only seen when lit
      const fx = FX.rnd(i) * map.w * TILE + Math.sin(t * 0.7 + i) * 20 - cam.x, fy = FX.rnd(i * 3) * map.h * TILE + Math.cos(t * 0.5 + i) * 16 - cam.y;
      FX.glow(ctx, fx, fy, 6, '#dce775', 0.35 + Math.sin(t * 3 + i) * 0.2);
    }
    const sx = (tx - cam.x - v.x) * v.k, sy = (ty - cam.y - v.y) * v.k;
    darkness(s, v, sx, sy, v.k);
    if (s.hurtCd > 0) { ctx.globalAlpha = Math.min(1, s.hurtCd); FX.vignette(ctx, 0.85, '#b71c1c'); ctx.globalAlpha = 1; }
    if (s.monState === 'chase' && !v.calm) { ctx.globalAlpha = 0.25 + Math.sin(t * 9) * 0.1; FX.vignette(ctx, 0.7, '#4a0000'); ctx.globalAlpha = 1; }
    FX.vignette(ctx, 0.6);
    scanlines(v);
    if (s.scene === 'play') viewfinder(s, v);
  }

  /** Title, caught and escaped screens drawn over the last frame. */
  function overlay(s) {
    const v = FX.view, cx = v.x + v.w / 2, cy = v.y + v.h / 2;
    if (s.scene === 'title') {
      ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(v.x, v.y, v.w, v.h);
      const jit = v.calm ? 0 : (Math.random() < 0.06 ? (Math.random() - 0.5) * 8 : 0);
      FX.text(ctx, 'HUMMING HALLS', cx + jit, cy - 70, { size: 46, weight: 900, font: FONT, color: '#e8dca8', line: '#000', width: 6 });
      FX.text(ctx, 'TAPES', cx - jit, cy - 28, { size: 30, weight: 900, font: FONT, color: '#ff5252', line: '#000', width: 5 });
      FX.text(ctx, 'Follow the hum. Find the tapes.', cx, cy + 6, { size: 15, weight: 700, font: FONT, color: '#b0a990' });
      ['WASD / arrows — move    F — flashlight', 'H — painkillers    B — battery', 'Find 4 VHS tapes. Reach the exit. Do not let it catch you.']
        .forEach((l, i) => FX.text(ctx, l, cx, cy + 40 + i * 22, { size: 13, weight: 700, font: FONT, color: '#d0d0d0' }));
      ctx.globalAlpha = v.calm ? 1 : 0.6 + Math.sin(v.t * 3) * 0.4;
      FX.text(ctx, '▶ PLAY  — press Enter', cx, cy + 128, { size: 18, weight: 900, font: FONT, color: '#fff' });
      ctx.globalAlpha = 1;
    } else if (s.scene === 'dead') {
      ctx.fillStyle = 'rgba(30,0,0,.78)'; ctx.fillRect(v.x, v.y, v.w, v.h);
      if (!v.calm) for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`; ctx.fillRect(v.x, v.y + Math.random() * v.h, v.w, 1 + Math.random() * 2); }
      FX.text(ctx, 'IT FOUND YOU', cx, cy - 14, { size: 44, weight: 900, font: FONT, color: '#ff5252', line: '#000', width: 6 });
      FX.text(ctx, 'SIGNAL LOST', cx, cy + 20, { size: 14, weight: 900, font: FONT, color: '#bdbdbd' });
      FX.text(ctx, 'Press Enter to try again', cx, cy + 56, { size: 15, weight: 700, font: FONT, color: '#eeeeee' });
    } else if (s.scene === 'win') {
      ctx.fillStyle = 'rgba(0,14,6,.8)'; ctx.fillRect(v.x, v.y, v.w, v.h);
      FX.text(ctx, 'YOU ESCAPED', cx, cy - 30, { size: 44, weight: 900, font: FONT, color: '#69f0ae', line: '#000', width: 6 });
      FX.text(ctx, `Tapes ${s.stats.tapes} · Photos ${s.stats.photos} · Time ${s.time.toFixed(0)}s`, cx, cy + 10, { size: 15, weight: 700, font: FONT, color: '#e0e0e0' });
      FX.text(ctx, 'Press Enter to play again', cx, cy + 44, { size: 15, weight: 700, font: FONT, color: '#b9f6ca' });
    }
  }

  root.HUMMINGHALLSTAPES_RENDER = { draw, resize, overlay, getCam: () => cam };
})(typeof window !== 'undefined' ? window : globalThis);
