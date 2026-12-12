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
    if (s.scene === 'title') {
      c.fillStyle = 'rgba(0,0,0,0.82)'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d8cfa8'; c.font = '28px monospace'; c.textAlign = 'center';
      c.fillText('HUMMING HALLS TAPES', w / 2, h / 2 - 60);
      c.font = '14px monospace'; c.fillStyle = '#999';
      c.fillText('Follow the hum. Find the tapes.', w / 2, h / 2 - 30);
      c.fillText('WASD / arrows — move     F — flashlight     H — painkillers     B — battery', w / 2, h / 2 + 10);
      c.fillText('Find 4 VHS tapes. Reach the exit. Do not let it catch you.', w / 2, h / 2 + 34);
      c.fillStyle = '#e8d8a0'; c.fillText('Press ENTER to begin', w / 2, h / 2 + 80);
    } else if (s.scene === 'dead') {
      c.fillStyle = 'rgba(20,0,0,0.85)'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#a04040'; c.font = '30px monospace'; c.textAlign = 'center';
      c.fillText('IT FOUND YOU', w / 2, h / 2 - 20);
      c.fillStyle = '#ccc'; c.font = '14px monospace';
      c.fillText('Press ENTER to try again', w / 2, h / 2 + 20);
    } else if (s.scene === 'win') {
      c.fillStyle = 'rgba(0,10,0,0.85)'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#80c080'; c.font = '30px monospace'; c.textAlign = 'center';
      c.fillText('YOU ESCAPED', w / 2, h / 2 - 20);
      c.fillStyle = '#ccc'; c.font = '14px monospace';
      c.fillText(`Tapes ${s.stats.tapes} · Photos ${s.stats.photos} · Time ${s.time.toFixed(0)}s`, w / 2, h / 2 + 10);
      c.fillText('Press ENTER to play again', w / 2, h / 2 + 40);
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
