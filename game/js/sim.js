// Humming Halls Tapes — simulation core (headless-testable)
// Top-down horror exploration: forest -> back halls, flashlight,
// collectibles (VHS tapes, cameroid photos, painkillers, batteries),
// one stalking entity. Win: reach the exit with all 4 tapes.

(function (root) {
  'use strict';

  const { TILE, MAPS, ITEMS, PLAYER, MONSTER } = root.HUMMINGHALLSTAPES_DATA;

  function tileAt(map, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return '#';
    return map.grid[ty][tx];
  }
  function isWall(ch) { return ch === '#' || ch === undefined; }

  function worldPos(tx, ty) { return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE }; }
  function tileOf(px, py) { return { tx: Math.floor(px / TILE), ty: Math.floor(py / TILE) }; }

  function collides(map, x, y, r) {
    // check the 4 corners + center against wall tiles
    const pts = [[x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r], [x, y]];
    for (const [px, py] of pts) {
      if (isWall(tileAt(map, Math.floor(px / TILE), Math.floor(py / TILE)))) return true;
    }
    return false;
  }

  function tryMove(map, ent, dx, dy) {
    if (!collides(map, ent.x + dx, ent.y, ent.r)) ent.x += dx;
    if (!collides(map, ent.x, ent.y + dy, ent.r)) ent.y += dy;
  }

  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function hasLOS(map, ax, ay, bx, by) {
    // sample along the segment; blocked by walls
    const d = dist({ x: ax, y: ay }, { x: bx, y: by });
    const steps = Math.max(1, Math.ceil(d / 8));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      if (isWall(tileAt(map, Math.floor(x / TILE), Math.floor(y / TILE)))) return false;
    }
    return true;
  }

  function newGame() {
    const s = {
      scene: 'title',   // title | play | dead | win
      mapId: 'forest',
      player: null,
      monster: null,
      items: [],
      tapeCount: 0,
      inventory: { medkits: 1, batteries: 1 },
      flashlightOn: true,
      battery: PLAYER.batteryMax,
      hp: PLAYER.maxHp,
      time: 0,
      msg: '',
      msgT: 0,
      hurtCd: 0,
      monState: 'wander',
      monTarget: null,
      monLoseT: 0,
      monAttackCd: 0,
      stats: { tapes: 0, photos: 0, meds: 0 },
      rng: 12345,
    };
    enterMap(s, 'forest', true);
    s.scene = 'title';
    return s;
  }

  function loadMapState(s, mapId) {
    const map = MAPS[mapId];
    const spawn = worldPos(map.spawn.x, map.spawn.y);
    s.map = map;
    s.mapId = mapId;
    s.player = { x: spawn.x, y: spawn.y, r: PLAYER.radius, vx: 0, vy: 0 };
    // monster spawns away from player
    let mx = spawn.x, my = spawn.y, tries = 0;
    do {
      const tx = 2 + Math.floor(Math.random() * (map.w - 4));
      const ty = 2 + Math.floor(Math.random() * (map.h - 4));
      const p = worldPos(tx, ty);
      if (!collides(map, p.x, p.y, MONSTER.radius) && dist(p, spawn) > 300) { mx = p.x; my = p.y; break; }
      tries++;
    } while (tries < 200);
    s.monster = { x: mx, y: my, r: MONSTER.radius, vx: 0, vy: 0, tx: mx, ty: my, repathT: 0 };
    s.monState = 'wander'; s.monLoseT = 0; s.monAttackCd = 0;
    s.items = (ITEMS[mapId] || []).map(it => {
      const p = worldPos(it.x, it.y);
      return { type: it.type, x: p.x, y: p.y, taken: false };
    });
    s.flashlightOn = true;
    s.battery = Math.max(s.battery, 40); // entering a new area gives partial charge
  }

  function enterMap(s, mapId, initial) {
    if (initial) {
      // keep persistent state; just build world
      loadMapState(s, mapId);
    } else {
      loadMapState(s, mapId);
    }
  }

  function say(s, text, dur) { s.msg = text; s.msgT = dur || 3; }

  function startGame(s) {
    s.scene = 'play';
    s.time = 0;
    say(s, 'Something is out there. Find the tapes.', 4);
  }

  function setMove(s, dx, dy) {
    s.player.vx = dx; s.player.vy = dy;
  }

  function toggleFlashlight(s) {
    if (s.battery <= 0 && !s.flashlightOn) { say(s, 'The flashlight is dead. Find a battery.', 2.5); return; }
    s.flashlightOn = !s.flashlightOn;
  }

  function useMedkit(s) {
    if (s.inventory.medkits <= 0) { say(s, 'No painkillers left.', 2); return; }
    if (s.hp >= PLAYER.maxHp) { say(s, 'You are not hurt.', 2); return; }
    s.inventory.medkits--;
    s.hp = Math.min(PLAYER.maxHp, s.hp + 45);
    say(s, 'Painkillers. The world steadies.', 2.5);
  }

  function useBattery(s) {
    if (s.inventory.batteries <= 0) { say(s, 'No spare batteries.', 2); return; }
    if (s.battery >= PLAYER.batteryMax - 1) { say(s, 'Battery is already full.', 2); return; }
    s.inventory.batteries--;
    s.battery = PLAYER.batteryMax;
    say(s, 'Fresh battery installed.', 2);
  }

  // tile transitions: 'S' in forest -> back halls; 'D' in back halls -> forest; 'E' -> win check
  function checkTransitions(s) {
    const t = tileOf(s.player.x, s.player.y);
    const ch = tileAt(s.map, t.tx, t.ty);
    if (s.mapId === 'forest' && ch === 'S') {
      loadMapState(s, 'backhalls');
      say(s, 'The humming. The yellow walls. Do not look back.', 4);
    } else if (s.mapId === 'backhalls' && ch === 'D') {
      loadMapState(s, 'forest');
      say(s, 'Fresh air. For a moment.', 3);
    } else if (s.mapId === 'backhalls' && ch === 'E') {
      if (s.tapeCount >= 4) {
        s.scene = 'win';
      } else {
        say(s, `The exit is sealed. ${4 - s.tapeCount} tape(s) still missing.`, 3);
      }
    }
  }

  function update(s, dt) {
    if (s.scene !== 'play') return;
    s.time += dt;
    if (s.msgT > 0) s.msgT -= dt;
    if (s.hurtCd > 0) s.hurtCd -= dt;
    if (s.monAttackCd > 0) s.monAttackCd -= dt;

    const p = s.player;
    const speed = Math.hypot(p.vx, p.vy);
    const moving = speed > 0.01;

    // movement (normalized)
    if (moving) {
      const n = Math.hypot(p.vx, p.vy);
      const sp = PLAYER.speed * (s.flashlightOn && s.battery <= 0 ? 1 : 1);
      tryMove(s.map, p, (p.vx / n) * sp * dt, (p.vy / n) * sp * dt);
    }

    // flashlight battery
    if (s.flashlightOn) {
      s.battery = Math.max(0, s.battery - PLAYER.batteryDrain * dt);
      if (s.battery <= 0) { s.flashlightOn = false; say(s, 'The light gutters out.', 2.5); }
    }

    // pickups
    for (const it of s.items) {
      if (it.taken) continue;
      if (dist(it, p) < PLAYER.radius + 14) {
        it.taken = true;
        if (it.type === 'tape') { s.tapeCount++; s.stats.tapes++; say(s, `VHS tape recovered (${s.tapeCount}/4).`, 2.5); }
        else if (it.type === 'photo') { s.stats.photos++; say(s, 'A cameroid photo. Someone was here before you.', 3); }
        else if (it.type === 'medkit') { s.inventory.medkits++; say(s, 'Painkillers found. [+1]', 2.5); }
        else if (it.type === 'battery') { s.inventory.batteries++; say(s, 'Spare battery found. [+1]', 2.5); }
      }
    }

    checkTransitions(s);
    if (s.scene !== 'play') return;

    updateMonster(s, dt, moving);

    // death
    if (s.hp <= 0) { s.hp = 0; s.scene = 'dead'; }
  }

  function updateMonster(s, dt, playerMoving) {
    const m = s.monster, p = s.player;
    if (m.dormant) return;
    const d = dist(m, p);
    const lit = s.flashlightOn && s.battery > 0;
    const seeRange = lit ? MONSTER.sightRange * 1.35 : MONSTER.sightRange;

    // perception: sight (needs LOS) or hearing (player sprinting/moving)
    let sees = false;
    if (d < seeRange && hasLOS(s.map, m.x, m.y, p.x, p.y)) {
      // flashlight makes you more visible
      sees = lit ? d < seeRange : d < seeRange * 0.7;
    }
    const hears = playerMoving && d < MONSTER.hearRange && hasLOS(s.map, m.x, m.y, p.x, p.y);

    if (sees || hears) {
      s.monState = 'chase';
      s.monLoseT = MONSTER.loseSightAfter;
      s.monTarget = { x: p.x, y: p.y };
    } else if (s.monState === 'chase') {
      s.monLoseT -= dt;
      // keep last known target, drift toward it
      if (s.monTarget) {
        if (dist(m, s.monTarget) < 20) s.monTarget = null;
      }
      if (s.monLoseT <= 0) { s.monState = 'wander'; s.monTarget = null; }
    }

    // movement
    let tx, ty, sp;
    if (s.monState === 'chase') {
      if (s.monTarget) { tx = s.monTarget.x; ty = s.monTarget.y; }
      else { tx = p.x; ty = p.y; }
      sp = MONSTER.speedChase;
    } else {
      // wander: pick random reachable-ish target
      s.monster.repathT -= dt;
      if (!s.monster.tx || s.monster.repathT <= 0 || dist(s.monster, { x: s.monster.tx, y: s.monster.ty }) < 20) {
        for (let i = 0; i < 40; i++) {
          const cx = 2 + Math.floor(Math.random() * (s.map.w - 4));
          const cy = 2 + Math.floor(Math.random() * (s.map.h - 4));
          const wp = worldPos(cx, cy);
          if (!collides(s.map, wp.x, wp.y, MONSTER.radius)) {
            s.monster.tx = wp.x; s.monster.ty = wp.y; break;
          }
        }
        s.monster.repathT = 4 + Math.random() * 4;
      }
      tx = s.monster.tx; ty = s.monster.ty; sp = MONSTER.speedWander;
    }

    // steer toward target, slide along walls
    const dx = tx - m.x, dy = ty - m.y;
    const n = Math.hypot(dx, dy) || 1;
    const mx = (dx / n) * sp * dt, my = (dy / n) * sp * dt;
    tryMove(s.map, m, mx, my);

    // attack
    if (s.monAttackCd <= 0 && dist(m, p) < MONSTER.attackRange + p.r) {
      s.monAttackCd = MONSTER.attackCooldown;
      s.hp -= MONSTER.damage;
      s.hurtCd = PLAYER.hurtCooldown;
      // knockback
      const kx = (p.x - m.x) / (n || 1), ky = (p.y - m.y) / (n || 1);
      tryMove(s.map, p, kx * 26, ky * 26);
      say(s, 'It found you.', 1.5);
    }
  }

  root.HUMMINGHALLSTAPES_SIM = { newGame, startGame, update, setMove, toggleFlashlight, useMedkit, useBattery, tileAt, isWall, hasLOS, worldPos, tileOf };
})(typeof window !== 'undefined' ? window : globalThis);
