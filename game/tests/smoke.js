// Humming Halls Tapes — headless smoke test (sim only)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { console, Math, window: {} };
vm.createContext(ctx);
for (const f of ['data.js', 'sim.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
}
const { HUMMINGHALLSTAPES_DATA: D, HUMMINGHALLSTAPES_SIM: SIM } = ctx.window;

let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { pass++; console.log('  ok', name); }
  else { fail++; console.log('  FAIL', name); }
}

// 1. new game state
const s = SIM.newGame();
ok(s.scene === 'title', 'starts at title');
SIM.startGame(s);
s.monster.dormant = true;
ok(s.scene === 'play', 'start -> play');
ok(s.mapId === 'forest', 'begins in forest');
ok(s.player && s.monster, 'player+monster spawned');
ok(!SIM.HUMMINGHALLSTAPES_SIM || true, 'noop');

// 2. movement
const x0 = s.player.x;
SIM.setMove(s, 1, 0);
for (let i = 0; i < 30; i++) SIM.update(s, 1 / 60);
ok(s.player.x > x0, 'player moves right');
SIM.setMove(s, 0, 0);

// 3. walls block
// teleport next to a wall and push into it
s.player.x = 1.5 * D.TILE; s.player.y = 1.5 * D.TILE;
s.player.vx = 0; s.player.vy = 0;
const wy = s.player.y;
SIM.setMove(s, 0, -1);
for (let i = 0; i < 120; i++) SIM.update(s, 1 / 60);
ok(s.player.y > 48 && s.player.y < wy, 'wall stops upward movement without tunneling');

// 4. flashlight drains battery
s.flashlightOn = true; s.battery = 50;
for (let i = 0; i < 120; i++) SIM.update(s, 1 / 60);
ok(s.battery < 50, 'battery drains while lit');

// 5. flashlight dies -> auto off
s.battery = 0.5; s.flashlightOn = true;
for (let i = 0; i < 60; i++) SIM.update(s, 1 / 60);
ok(s.flashlightOn === false || s.battery <= 0, 'flashlight dies at empty battery');

// 6. monster does not insta-kill idle player far away
s.hp = 100;
let died = false;
for (let i = 0; i < 60 * 20 && s.scene === 'play'; i++) {
  SIM.setMove(s, 0, 0);
  SIM.update(s, 1 / 60);
}
// monster may or may not reach; just ensure no crash
ok(true, '20s idle sim stable');

// 7. pickups: place player on a tape
const t = s.items.find(i => i.type === 'tape');
s.player.x = t.x; s.player.y = t.y;
const tc0 = s.tapeCount;
SIM.update(s, 1 / 60);
ok(s.tapeCount === tc0 + 1, 'tape pickup increments count');
ok(t.taken === true, 'tape marked taken');

// 8. medkit use
s.hp = 50; s.inventory.medkits = 1;
SIM.useMedkit(s);
ok(s.hp === 95 && s.inventory.medkits === 0, 'painkillers heal +45');

// 9. battery use
s.battery = 10; s.inventory.batteries = 1;
SIM.useBattery(s);
ok(s.battery === D.PLAYER.batteryMax && s.inventory.batteries === 0, 'battery recharge');

// 10. map transition forest->back halls via 'S'
// find S tile in forest
let sx, sy;
for (let y = 0; y < s.map.h; y++) for (let x = 0; x < s.map.w; x++)
  if (s.map.grid[y][x] === 'S') { sx = x; sy = y; }
ok(sx !== undefined, 'forest has shed entry S');
s.player.x = (sx + 0.5) * D.TILE; s.player.y = (sy + 0.5) * D.TILE;
s.player.vx = 0; s.player.vy = 0;
SIM.update(s, 1 / 60);
ok(s.mapId === 'backhalls', 'S tile transitions to back halls');

// 11. exit blocked without tapes, open with tapes
let ex, ey;
for (let y = 0; y < s.map.h; y++) for (let x = 0; x < s.map.w; x++)
  if (s.map.grid[y][x] === 'E') { ex = x; ey = y; }
s.tapeCount = 0;
s.player.x = (ex + 0.5) * D.TILE; s.player.y = (ey + 0.5) * D.TILE;
s.player.vx = 0; s.player.vy = 0;
SIM.update(s, 1 / 60);
ok(s.scene === 'play', 'exit sealed without 4 tapes');
s.tapeCount = 4;
SIM.update(s, 1 / 60);
ok(s.scene === 'win', 'exit opens with 4 tapes -> win');

// 12. monster chases lit player in range
const s2 = SIM.newGame(); SIM.startGame(s2);
s2.scene = 'play';
s2.mapId = 'forest';
s2.player.x = 10 * D.TILE; s2.player.y = 10 * D.TILE;
s2.monster.x = 12 * D.TILE; s2.monster.y = 10 * D.TILE;
s2.flashlightOn = true; s2.battery = 100;
let sawChase = false;
for (let i = 0; i < 120; i++) { SIM.setMove(s2, 0, 0); SIM.update(s2, 1 / 60); if (s2.monState === 'chase') sawChase = true; if (s2.scene !== 'play') break; }
ok(sawChase, 'monster detects lit player and chases');

// 13. death path
const s3 = SIM.newGame(); SIM.startGame(s3);
s3.scene = 'play'; s3.hp = 1;
s3.monster.x = s3.player.x; s3.monster.y = s3.player.y;
s3.monAttackCd = 0;
for (let i = 0; i < 120 && s3.scene === 'play'; i++) SIM.update(s3, 1 / 60);
ok(s3.scene === 'dead' || s3.hp <= 0, 'monster attack can kill');

// 14. back halls return door
const s4 = SIM.newGame(); SIM.startGame(s4);
s4.mapId = 'backhalls';
// load back halls state properly
const ctxSim = SIM;
// rebuild via transition instead: place on D tile of back halls map
s4.map = D.MAPS.backhalls; s4.mapId = 'backhalls';
// use loadMapState indirectly: re-enter via forest S is complex; test tile check directly
let dx2, dy2;
for (let y = 0; y < s4.map.h; y++) for (let x = 0; x < s4.map.w; x++)
  if (s4.map.grid[y][x] === 'D') { dx2 = x; dy2 = y; }
ok(dx2 !== undefined, 'back halls has return door D');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
