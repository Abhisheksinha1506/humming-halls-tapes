// Humming Halls Tapes — shell: input, menus, loop
(function () {
  'use strict';
  const SIM = window.HUMMINGHALLSTAPES_SIM;
  const R = window.HUMMINGHALLSTAPES_RENDER;
  const s = SIM.newGame();

  const keys = {};
  let raf;

  function start() { SIM.startGame(s); }

  window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    if (s.scene === 'title' && (e.key === 'Enter' || e.key === ' ')) start();
    else if (s.scene === 'dead' && e.key === 'Enter') { const n = SIM.newGame(); Object.assign(s, n); }
    else if (s.scene === 'win' && e.key === 'Enter') { const n = SIM.newGame(); Object.assign(s, n); }
    else if (s.scene === 'play') {
      if (e.key.toLowerCase() === 'f') SIM.toggleFlashlight(s);
      if (e.key.toLowerCase() === 'h') SIM.useMedkit(s);
      if (e.key.toLowerCase() === 'b') SIM.useBattery(s);
    }
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

  window.addEventListener('resize', () => R.resize());

  // title/dead/win overlay drawn by render? draw simple overlays here
  function overlay() {
    const cv = document.getElementById('game');
    const c = cv.getContext('2d');
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const w = cv.clientWidth, h = cv.clientHeight;
    const FX = window.FX;
    if (s.scene === 'title') {
      c.fillStyle = 'rgba(0,0,0,0.82)'; c.fillRect(0, 0, w, h);
      FX.panel(c, w / 2 - 260, h / 2 - 140, 520, 290, { radius: 18, fill: 'rgba(8,8,6,0.94)', border: '#d8cfa8' });
      FX.text(c, 'HUMMING HALLS TAPES', w / 2, h / 2 - 90, 30, '#d8cfa8', { bold: true, stroke: true });
      FX.text(c, '— follow the hum. find the tapes. —', w / 2, h / 2 - 58, 13, '#999');
      FX.text(c, 'WASD / arrows — move     F — flashlight     H — painkillers     B — battery', w / 2, h / 2 - 18, 12, '#ccc');
      FX.text(c, 'Find 4 VHS tapes. Reach the exit. Do not let it catch you.', w / 2, h / 2 + 6, 12, '#ccc');
      FX.text(c, 'The forest gives way to the back halls. Something hums there.', w / 2, h / 2 + 30, 11, '#887');
      FX.text(c, 'PRESS ENTER', w / 2, h / 2 + 92, 15, '#e8d8a0', { bold: true });
    } else if (s.scene === 'dead') {
      c.fillStyle = 'rgba(20,0,0,0.85)'; c.fillRect(0, 0, w, h);
      FX.panel(c, w / 2 - 200, h / 2 - 80, 400, 170, { radius: 16, fill: 'rgba(20,4,4,0.95)', border: '#a04040' });
      FX.text(c, 'IT FOUND YOU', w / 2, h / 2 - 38, 30, '#a04040', { bold: true, stroke: true });
      FX.text(c, 'The hum follows you into the dark…', w / 2, h / 2 - 4, 12, '#999');
      FX.text(c, 'Tapes ' + s.tapeCount + '/4 · Time ' + s.time.toFixed(0) + 's', w / 2, h / 2 + 24, 12, '#ccc');
      FX.text(c, 'Press ENTER to try again', w / 2, h / 2 + 58, 13, '#e8d8a0', { bold: true });
    } else if (s.scene === 'win') {
      c.fillStyle = 'rgba(0,10,0,0.85)'; c.fillRect(0, 0, w, h);
      FX.panel(c, w / 2 - 220, h / 2 - 90, 440, 190, { radius: 16, fill: 'rgba(4,16,6,0.95)', border: '#80c080' });
      FX.text(c, 'YOU ESCAPED', w / 2, h / 2 - 48, 30, '#80c080', { bold: true, stroke: true });
      FX.text(c, `Tapes ${s.stats.tapes} · Photos ${s.stats.photos} · Time ${s.time.toFixed(0)}s`, w / 2, h / 2 - 8, 14, '#ccc');
      FX.text(c, 'The hum fades behind you.', w / 2, h / 2 + 22, 12, '#999');
      FX.text(c, 'Press ENTER to play again', w / 2, h / 2 + 56, 13, '#e8d8a0', { bold: true });
    }
  }

  function loop() {
    const dt = Math.min(0.05, (loop.last ? performance.now() - loop.last : 16) / 1000);
    loop.last = performance.now();
    let dx = 0, dy = 0;
    if (keys['w'] || keys['arrowup']) dy -= 1;
    if (keys['s'] || keys['arrowdown']) dy += 1;
    if (keys['a'] || keys['arrowleft']) dx -= 1;
    if (keys['d'] || keys['arrowright']) dx += 1;
    SIM.setMove(s, dx, dy);
    SIM.update(s, dt);
    R.draw(s);
    overlay();
    raf = requestAnimationFrame(loop);
  }

  R.resize();
  loop();

  // test hook
  window.__HUMMINGHALLSTAPES__ = { state: s, sim: SIM, start };
})();
