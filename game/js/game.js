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
    R.overlay(s);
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
