// Humming Halls Tapes — data: maps, items, monster tuning
// forest outdoor -> back halls interior, flashlight/VHS/cameroid/painkillers.

(function (root) {
'use strict';
const TILE = 40;

function makeGrid(w, h) {
  const g = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) row += (x === 0 || y === 0 || x === w - 1 || y === h - 1) ? '#' : '.';
    g.push(row.split(''));
  }
  return g;
}
function set(g, x, y, ch) { if (g[y] && g[y][x] !== undefined) g[y][x] = ch; }
function finish(g) { return g.map(r => r.join('')); }

// ---- Forest: 34x22. North half / south half split by a tree-line wall
// at y=9 with three gaps: west door (D), shed entry (S), east door (D).
function buildForest() {
  const g = makeGrid(34, 22);
  // scattered trees (single-cell obstacles)
  const trees = [
    [5,2],[12,2],[20,2],[27,2],[31,3],
    [3,4],[9,5],[15,4],[22,5],[29,4],
    [6,7],[18,7],[25,6],[11,8],[30,8],
    [4,11],[10,12],[16,11],[23,12],[28,13],
    [7,15],[14,16],[21,15],[30,16],
    [3,19],[12,19],[19,19],[26,19],
  ];
  for (const [x, y] of trees) set(g, x, y, '#');
  // grass decoration markers (walkable)
  const grass = [[8,3],[17,3],[25,2],[2,6],[13,7],[21,8],[5,13],[19,14],[27,17],[9,18]];
  for (const [x, y] of grass) set(g, x, y, 'T');
  // tree-line wall at y=9, gaps at x=4 (D), x=16 (S shed), x=28 (D)
  for (let x = 1; x < 33; x++) set(g, x, 9, '#');
  set(g, 4, 9, 'D'); set(g, 16, 9, 'S'); set(g, 28, 9, 'D');
  return finish(g);
}

// ---- back halls: 30x20 liminal interior. Pillar blocks, west door back,
// east exit (E) sealed until 4 tapes.
function buildBackHalls() {
  const g = makeGrid(30, 20);
  // 2x2 pillar blocks (wallpapered columns)
  const blocks = [
    [4,2],[12,2],[20,2],
    [8,6],[16,6],[24,6],
    [4,10],[12,10],[20,10],
    [8,14],[16,14],[24,14],
  ];
  for (const [x, y] of blocks) {
    set(g, x, y, '#'); set(g, x + 1, y, '#');
    set(g, x, y + 1, '#'); set(g, x + 1, y + 1, '#');
  }
  // return door on south wall interior marker at (14,18)
  set(g, 14, 18, 'D');
  // exit marker east side
  set(g, 27, 9, 'E');
  return finish(g);
}

const MAPS = {
  forest: {
    name: 'The Forest',
    w: 34, h: 22,
    grid: buildForest(),
    spawn: { x: 16, y: 4 },
    entryLabel: 'the shed door',
  },
  backhalls: {
    name: 'The back halls',
    w: 30, h: 20,
    grid: buildBackHalls(),
    spawn: { x: 14, y: 17 },
    entryLabel: 'the humming doorway',
  },
};

// Items per map: type, tile pos. tape = VHS, photo = cameroid, medkit = painkillers, battery
const ITEMS = {
  forest: [
    { type: 'tape', x: 8, y: 3 },
    { type: 'tape', x: 24, y: 6 },
    { type: 'photo', x: 10, y: 13 },
    { type: 'medkit', x: 26, y: 17 },
    { type: 'battery', x: 30, y: 5 },
  ],
  backhalls: [
    { type: 'tape', x: 6, y: 8 },
    { type: 'tape', x: 26, y: 12 },
    { type: 'photo', x: 14, y: 4 },
    { type: 'photo', x: 22, y: 16 },
    { type: 'medkit', x: 4, y: 17 },
    { type: 'battery', x: 27, y: 3 },
  ],
};

const PLAYER = {
  speed: 110,
  radius: 11,
  maxHp: 100,
  sightDark: 70,
  sightLit: 190,
  batteryMax: 100,
  batteryDrain: 1.6,
  hurtCooldown: 0.9,
};

const MONSTER = {
  speedWander: 42,
  speedChase: 118,
  radius: 13,
  sightRange: 150,
  hearRange: 90,
  attackRange: 26,
  damage: 22,
  attackCooldown: 1.1,
  loseSightAfter: 4.0,
};

root.HUMMINGHALLSTAPES_DATA = { TILE, MAPS, ITEMS, PLAYER, MONSTER };
})(typeof window !== 'undefined' ? window : globalThis);
