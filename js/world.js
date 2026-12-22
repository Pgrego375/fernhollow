// The map: terrain, buildings, fixed scenery, collisions and path finding.
const W = 72, H = 56;
const G_GRASS = 0, G_PATH = 1, G_WATER = 2, G_SAND = 3, G_STONE = 4, G_WOOD = 5, G_GRAVEL = 6;
const riverX = y => 46.5 + 2 * Math.sin(y / 7);
const FIELD = { x0: 3, y0: 5, x1: 42, y1: 31 };              // where you may till and build
const PASTURE = { x0: 21, y0: 10, x1: 38, y1: 15 };           // where the animals roam
const QUARRY = { x0: 53, y0: 2, x1: 69, y1: 5 };              // inside the fence, on the hill north of the village
const HILL = { x0: 52, x1: 69, y0: 2, y1: 7 };                // fence at row 6, cliff face at row 7
const GATE_X = 60;                                            // its stairway is two tiles wide
const onHill = (x, y) => x >= HILL.x0 && x <= HILL.x1 && y <= HILL.y1;
const FENCE_Y = 6;
const isGate = (x, y) => y === FENCE_Y && (x === GATE_X || x === GATE_X + 1);
const CAVE_AT = [39, 2];                                       // the cave mouth, up and to the right of the barn
const onCaveRoute = (x, y) => (x >= 36 && x <= 42 && y <= 4) || (x >= 40 && x <= 41 && y <= 17);

const inWall = (x, y) => x < 2 || y < 2 || x > W - 3;           // the rock wall around the valley
const GREEN = { x0: 3, x1: 12, y0: 22, y1: 28, door: 25 };       // walls included; the door is in the right wall
const inGreen = (x, y) => x > GREEN.x0 && x < GREEN.x1 && y > GREEN.y0 && y < GREEN.y1;
const onGreen = (x, y) => x >= GREEN.x0 && x <= GREEN.x1 && y >= GREEN.y0 && y <= GREEN.y1;
const WOODS = { y0: 18, y1: 19 };                                 // the gap in the west wall
const inGap = (x, y) => x <= 2 && y >= WOODS.y0 && y <= WOODS.y1;
const GROVE_W = 26, GROVE_H = 22, GROVE_EXIT = 10;                // the way back is two tiles, on the right
// Ground that new buildings stand on. Anything growing there is cleared.
const onEstate = (x, y) => onGreen(x, y) || ['mill', 'silo'].some(id => { const b = BUILDINGS.find(b => b.id === id); return x >= b.x - 1 && x < b.x + b.w + (id === 'mill' ? 0 : -1) && y >= b.y - (id === 'mill' ? 8 : 1) && y <= b.y + (id === 'mill' ? 1 : 0); }) || (x >= 2 && x <= 10 && y >= WOODS.y0 && y <= WOODS.y1);
const LOG_TILES = [[2, 18], [2, 19]];
const terrain = new Uint8Array(W * H);
const inPond = (x, y) => ((x - 35.5) / 4.6) ** 2 + ((y - 24) / 3.2) ** 2 < 1;
(function layTerrain() {
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) terrain[y * W + x] = v; };
  const box = (x0, y0, x1, y1, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, v); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = G_GRASS;
    if (y > 44 + Math.sin(x / 5) * .9) v = G_SAND;
    if (y > 48.6 + Math.sin(x / 6 + 1) * .9) v = G_WATER;
    if (Math.abs(x - riverX(y)) < 2.1 && y < 50) v = G_WATER;
    if (inPond(x, y)) v = G_WATER;
    set(x, y, v);
  }
  const path = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (terrain[y * W + x] !== G_WATER) set(x, y, G_PATH); };
  path(0, 18, 10, 19); path(13, 20, 13, 29); path(14, 29, 16, 29); path(11, 9, 12, 18); path(11, 18, 58, 19); path(13, 12, 20, 12); path(24, 19, 25, 45); path(60, 7, 61, 45); path(61, 26, 66, 27); path(55, 26, 61, 27); path(61, 35, 66, 36); path(26, 46, 37, 46); path(55, 13, 56, 15); path(63, 13, 64, 15);
  box(55, 14, 66, 21, G_STONE);
  // paved: the road from the bridge to the square, its spurs to the shops, and the way up to the hill
  box(50, 18, 54, 19, G_STONE); box(55, 13, 56, 13, G_STONE); box(63, 13, 64, 13, G_STONE); box(GATE_X, 8, GATE_X + 1, 13, G_STONE);
  box(QUARRY.x0, QUARRY.y0, QUARRY.x1, FENCE_Y, G_GRAVEL);
  box(38, 3, 40, 4, G_GRAVEL); box(40, 4, 41, 17, G_GRAVEL);
  for (let x = 40; x <= 53; x++) for (let y = 18; y <= 19; y++) if (terrain[y * W + x] === G_WATER) set(x, y, G_WOOD);
  for (let x = 41; x <= 52; x++) if (terrain[46 * W + x] === G_WATER) set(x, 46, G_WOOD);
  box(36, 46, 37, 53, G_WOOD); box(34, 53, 39, 53, G_WOOD);
})();
const ground = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? G_WATER : terrain[y * W + x];
const isWater = (x, y) => S.loc === 'out' && x >= 0 && y >= 0 && x < W && y < H && ground(x, y) === G_WATER;
const waterKind = (x, y) => y >= 46 ? 'sea' : inPond(x, y) ? 'pond' : 'river';

// b: buildings. x is the left tile, y the last solid row, w the width in tiles, dy how many rows are solid, door the door tile.
const BUILDINGS = [
  { id: 'house', x: 9, y: 8, w: 5, dy: 3, door: 11 },
  { id: 'mill', x: 14, y: 28, w: 5, dy: 3, door: 16 },
  { id: 'silo', x: 37, y: 10, w: 2, dy: 2, door: 37 },
  { id: 'coop', x: 23, y: 8, w: 4, dy: 2, door: 25 },
  { id: 'barn', x: 31, y: 8, w: 5, dy: 3, door: 33 },
  { id: 'store', x: 53, y: 12, w: 5, dy: 3, door: 55, owner: 'odette' },
  { id: 'smith', x: 62, y: 12, w: 5, dy: 3, door: 64, owner: 'sunniva' },
  { id: 'ranch', x: 64, y: 25, w: 5, dy: 3, door: 66, owner: 'bram' },
  { id: 'cottage', x: 53, y: 25, w: 5, dy: 3, door: 55, owner: 'pim' },
  { id: 'workshop', x: 63, y: 34, w: 5, dy: 3, door: 65, owner: 'maren' },
  { id: 'hut', x: 29, y: 45, w: 4, dy: 2, door: 30, owner: 'tove' }
];
// Wooden signs teach the controls. Click or tap one to read it. k is for a keyboard and mouse, m for a phone.
const SIGNS = [
  { x: 9, y: 9, t: 'Around the farm', parts: [
    { t: 'Home', k: 'Move with W A S D or click where to go. 1 to 8 pick an item. Space or E uses it. Tab opens your bag.', m: 'Drag to move. Tap an item below to hold it. Tap things, or press the big button, to use them.' },
    { t: 'Farming', k: 'Till grass with the hoe, hold seeds to plant, then water. Click a tile or press Space.', m: 'Till grass with the hoe, hold seeds to plant, then water. Tap the tile.' },
    { t: 'Well and box', k: 'Click the well to refill your can. Put things in the box to sell them overnight.', m: 'Tap the well to refill your can. Put things in the box to sell them overnight.' },
    { t: 'Animals', k: 'Click an animal to take what it has made, then click again to pet it.', m: 'Tap an animal to take what it has made, then tap again to pet it.' }] },
  { x: 30, y: 24, t: 'Fishing', k: 'Hold the rod and click the water. Press when the float dips, then hold to raise the bar.', m: 'Hold the rod and tap the water. Tap when the float dips, then hold to raise the bar.' },
  { x: 38, y: 3, t: 'The cave', k: 'Gorm waits inside and sells weapons. Each boss holds the key to the next door. Space or left click swings a weapon.', m: 'Gorm waits inside and sells weapons. Each boss holds the key to the next door. Tap or press the big button to swing a weapon.' },
  { x: 59, y: 8, t: 'Quarry', k: 'Up the stairs. The gate is locked, and something in the cave holds the key. Hold the pickaxe and click a rock to mine.', m: 'Up the stairs. The gate is locked, and something in the cave holds the key. Hold the pickaxe and tap a rock to mine.' },
  { x: 54, y: 17, t: 'Village square', k: 'Click someone to talk or give a gift. Knock on a door to visit. J opens your journal.', m: 'Tap someone to talk or give a gift. Knock on a door to visit. The journal is in the menu.' }
];
const CAVE_SIGN = { x: 26, y: 37, t: 'Spiders ahead', k: 'Press Space or left click to swing your sword. Wait a moment between swings, and step aside when a spider crouches.', m: 'Tap or press the big button to swing your sword. Wait a moment between swings, and step aside when a spider crouches.' };
const isSignTile = (x, y) => SIGNS.some(s => s.x === x && s.y === y);
const PROPS = [];          // { t, x, y, solid } fixed scenery, in tiles
(function layProps() {
  const add = (t, x, y, solid = true, extra) => PROPS.push({ t, x, y, solid, ...extra });
  add('bin', 15, 9); add('well', 17, 10); add('well2', 18, 10); add('cave', CAVE_AT[0], CAVE_AT[1], false); add('barrel', 68, 34);
  add('trough', 28, 10); add('trough2', 29, 10);
  for (let x = 20; x <= 39; x++) { add('fence', x, 16); if (x < 22 || x > 36 || (x > 27 && x < 30)) add('fence', x, 8); }
  for (let y = 9; y < 16; y++) { add('fence', 39, y); if (y !== 12) add('fence', 20, y); }
  add('fountain', 60, 17); for (const [x, y] of [[59, 16], [60, 16], [61, 16], [62, 16], [59, 17], [61, 17], [62, 17]]) add('fountain2', x, y);
  for (const [x, y] of [[55, 21], [66, 21], [66, 14]]) add('planter', x, y, true, { v: (x + y) % 3 });
  for (const s of SIGNS) add('sign', s.x, s.y); add('board', 58, 14); add('board2', 59, 14);
  for (const [x, y] of [[14, 17], [27, 17], [39, 17], [54, 20], [54, 14], [67, 14], [67, 20], [59, 30], [62, 38], [23, 34], [35, 47], [8, 9], [51, 17]]) add('lamp', x, y);
  add('crate', 52, 13); add('crate', 58, 12); add('barrel', 52, 12); add('anvil', 62, 13); add('barrel', 28, 45); add('crate', 33, 45); add('barrel', 33, 46);
  add('bench', 63, 21); add('bench2', 64, 21); add('bench', 57, 21); add('bench2', 58, 21); add('boat', 41, 47); add('boat2', 42, 47);
  for (const [x, y] of [[8, 8], [14, 8], [68, 13], [51, 25], [58, 25], [63, 25], [69, 25], [22, 8], [27, 8], [30, 8], [36, 8], [52, 30], [68, 31], [57, 33], [62, 33], [53, 38], [66, 41]]) add('bush', x, y);
})();

const LOCS = { out: { w: W, h: H, solid: new Uint8Array(W * H), spots: {} }, house: { w: 13, h: 10, solid: new Uint8Array(130) }, cave: { w: 56, h: 42, solid: new Uint8Array(56 * 42).fill(1) }, cave2: { w: 56, h: 42, solid: new Uint8Array(56 * 42).fill(1) }, cave3: { w: 56, h: 42, solid: new Uint8Array(56 * 42).fill(1) }, cave4: { w: 56, h: 42, solid: new Uint8Array(56 * 42).fill(1) } };
function laySolids() {
  const L = LOCS.out, put = (x, y) => { L.solid[y * W + x] = 1; }; L.solid.fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (terrain[y * W + x] === G_WATER || inWall(x, y)) put(x, y);
  // the quarry: an iron fence down its west side and along the front, then the cliff. Only the stairs cross it.
  for (let y = HILL.y0; y <= FENCE_Y; y++) put(HILL.x0, y);
  for (let x = HILL.x0; x <= HILL.x1; x++) { if (!isGate(x, FENCE_Y)) put(x, FENCE_Y); if (x !== GATE_X && x !== GATE_X + 1) put(x, HILL.y1); }
  for (const b of BUILDINGS) { for (let y = b.y - b.dy + 1; y <= b.y; y++) for (let x = b.x; x < b.x + b.w; x++) put(x, y); }
  for (const p of PROPS) if (p.solid && !p.off) put(p.x, p.y);
  for (let x = CAVE_AT[0] - 2; x <= CAVE_AT[0] + 3; x++) put(x, CAVE_AT[1]);
  for (let y = GREEN.y0; y <= GREEN.y1; y++) for (let x = GREEN.x0; x <= GREEN.x1; x++) if (!inGreen(x, y) && !(x === GREEN.x1 && y === GREEN.door)) put(x, y);
  for (const [x, y] of LOG_TILES) put(x, y);
  for (let y = WOODS.y0; y <= WOODS.y1; y++) for (let x = 0; x < 2; x++) L.solid[y * W + x] = 0;
}
laySolids();
// Things that start on the map and change as you play: trees, rocks, weeds, forage and what you build.
const BIG = { crystal: 1, hardtree: 1, berry: 1, hive: 1, shrub: 1, tree: 1, rock: 1, copper: 1, gem: 1, coal: 1, iron: 1, furnace: 1, log: 1, lantern: 1, jar: 1, fence: 1, sprinkler: 1 };
function freshObjects() {
  const o = {}, r = rng(4242);
  const free = (x, y) => !o[x + ',' + y] && !LOCS.out.solid[y * W + x] && ground(x, y) === G_GRASS;
  const doorway = (x, y) => BUILDINGS.some(b => Math.abs(b.door - x) <= 2 && y > b.y && y <= b.y + 2);
  const nearPath = (x, y) => [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => { const g = ground(x + a, y + b); return g === G_PATH || g === G_STONE; });
  const put = (x, y, v) => { if (free(x, y) && !inWall(x, y) && !onEstate(x, y) && !doorway(x, y) && !onCaveRoute(x, y) && !isSignTile(x, y) && !onHill(x, y)) o[x + ',' + y] = v; };
  const tree = () => ({ t: 'tree', k: r() < .3 ? 'pine' : 'oak', v: r() * 6 | 0, hp: 6, g: 4 });
  for (let y = 2; y < 45; y++) for (let x = 1; x < W - 1; x++) {
    if (ground(x, y) !== G_GRASS) continue;
    const edge = x < 3 || y < 4 || x > W - 4, forest = y > 32 && x < 43, east = x > 50, np = nearPath(x, y);
    if (edge && r() < .62 && !np) put(x, y, tree());
    else if (forest && !np) { const n = noise(x / 5, y / 5, 9); if (r() < (n > .45 ? .36 : .1)) put(x, y, tree()); else if (r() < .1) put(x, y, { t: 'weed', v: r() * 3 | 0 }); else if (r() < .03) put(x, y, { t: 'log', hp: 3 }); }
    else if (east && !np && y > 28 && r() < .1) put(x, y, tree());
    else if (east && !np && y > 21 && r() < .06) put(x, y, { t: 'weed', v: r() * 3 | 0 });
    else if (x >= FIELD.x0 && x <= FIELD.x1 && y >= 10 && y <= 32 && !np) {
      if (x >= 19 && x <= 40 && y <= 17) continue;
      const near = Math.hypot(x - 8, y - 14) < 4.2; if (near) continue;
      const q = r();
      if (q < .05) put(x, y, tree()); else if (q < .12) put(x, y, { t: 'rock', v: r() * 2 | 0, hp: 3 }); else if (q < .23) put(x, y, { t: 'weed', v: r() * 3 | 0 }); else if (q < .245) put(x, y, { t: 'log', hp: 3 });
    }
  }
  return o;
}

const objects = () => S.loc === 'out' ? S.obj : S.loc === 'grove' ? S.grove : S.loc === 'hall' ? S.hall : isDungeon(S.loc) ? S[S.loc].obj : {};
const objAt = (x, y) => objects()[x + ',' + y];
function solidAt(x, y) {
  const L = LOCS[S.loc]; if (x < 0 || y < 0 || x >= L.w || y >= L.h) return true;
  if (S.loc === 'out') {
    if (inGap(x, y)) return !S.woods;
    if (isGate(x, y) && !S.gate) return true;
    if (!S.built.green && onGreen(x, y)) return true;
  }
  if (L.solid[y * L.w + x]) return true;
  const o = objAt(x, y); if (!o) return false;
  return !!BIG[o.t] && !(o.t === 'tree' && o.g < 2);
}

// Breadth-first path. near: stop beside the goal, for things you cannot stand on.
function findPath(sx, sy, tx, ty, near) {
  const L = LOCS[S.loc], w = L.w, from = new Int32Array(w * L.h).fill(-1), q = [sy * w + sx]; from[q[0]] = q[0];
  let best = q[0], bestD = 1e9;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % w, y = c / w | 0, d = Math.abs(x - tx) + Math.abs(y - ty);
    if (near ? d === 1 : d === 0) { best = c; bestD = 0; break; }
    if (d < bestD) { bestD = d; best = c; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, n = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < L.h && from[n] < 0 && !solidAt(X, Y)) { from[n] = c; q.push(n); } }
  }
  const out = []; for (let c = best; c !== from[c]; c = from[c]) out.push([c % w, c / w | 0]);
  return { path: out.reverse(), reached: bestD === 0 };
}

// Meadow detail: slanting blades of light, little tufts and flowers with soft shadows. isGrass keeps it off paths and water.
function meadow(g, w, h, season, isGrass, seed) {
  const gr = GRASS[season], r = rng(seed), dot = (x, y, col, a = 1, b = 1) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
  const blade = ['#c4e65a', '#b4da52', '#ecd574', '#ffffff'][season], shade = mix(gr[0], INK, .1), snow = season === 3;
  const clear = (x, y) => x > 6 && y > 8 && x < w - 8 && y < h - 6 && isGrass(x - 4, y - 5) && isGrass(x + 6, y + 3) && isGrass(x + 6, y - 5) && isGrass(x - 4, y + 3);
  const area = w * h;
  for (let i = 0; i < area / 150; i++) {      // blades, two or three side by side
    const x = r() * w | 0, y = r() * h | 0; if (!clear(x, y)) continue;
    const lit = noise(x / 40, y / 40, 21) > .46, col = lit ? blade : gr[3], n = 1 + (r() * 3 | 0);
    for (let k = 0; k < n; k++) { const bx = x + k * 3, by = y + (k % 2), len = 2 + (r() * 3 | 0); for (let j = 0; j < len; j++) { dot(bx - j + 1, by - j + 1, shade); dot(bx - j, by - j, j === len - 1 ? blade : col, 1, 1); if (j < len - 1) dot(bx - j + 1, by - j, col); } }
  }
  for (let i = 0; i < area / 900; i++) {      // tufts
    const x = r() * w | 0, y = r() * h | 0; if (!clear(x, y)) continue;
    const dk = mix(gr[0], INK, .2); dot(x, y - 3, dk, 1, 2); dot(x + 1, y - 1, dk, 1, 2); dot(x + 2, y, dk); dot(x + 3, y - 2, dk, 1, 2); dot(x + 4, y - 4, dk, 1, 2); dot(x + 2, y - 3, blade, 1, 2);
  }
  if (snow) { for (let i = 0; i < area / 1400; i++) { const x = r() * w | 0, y = r() * h | 0; if (clear(x, y)) { dot(x, y, '#ffffff', 2, 2); dot(x, y + 2, '#c2d4e2', 2, 1); } } return; }
  const big = [['#ffffff', '#f2a33a'], ['#ff9a3a', '#ffe07a'], ['#ffd9ea', '#f2c13a'], ['#ffe45a', '#e8862a']], tiny = ['#ff9ac8', '#7fd0ff', '#ffffff', '#ff9a3a', '#d6a8ff'];
  for (let i = 0; i < area / 1500; i++) {      // flowers gather in loose patches
    const x = r() * w | 0, y = r() * h | 0, q = r(); if (!clear(x, y) || noise(x / 70, y / 70, 33) < .44) continue;
    if (q < .45) {
      const [petal, heart] = big[season === 2 ? (q < .3 ? 1 : 3) : q * 8.8 | 0];
      dot(x - 2, y + 2, mix(gr[0], INK, .22), 6, 2); dot(x - 1, y - 3, petal, 3, 6); dot(x - 3, y - 1, petal, 7, 2); dot(x - 2, y - 2, petal, 5, 4); dot(x - 1, y - 1, heart, 3, 2); dot(x, y - 1, '#fff6d0');
    } else for (let k = 0; k < 2 + (q * 7 | 0) % 2; k++) { const fx = x + (k * 5 | 0) - 3, fy = y + (hash(i, k) * 6 | 0) - 3, c = tiny[(i + k) % 5]; dot(fx, fy + 2, mix(gr[0], INK, .18), 2, 1); dot(fx, fy, c, 2, 2); }
  }
}

// Paints the whole outdoor ground once per season. Tile shapes are blended and warped so edges look natural.
let groundImg = null, houseImg = null;
const rockFace = (g, x0, y0, w, h, seed) => {       // layered stone, lit from above
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const n = noise((x0 + x) / 11, (y0 + y) / 5, seed), ledge = (y + Math.round(noise((x0 + x) / 19, y / 30, seed + 1) * 9)) % 14; g.fillStyle = ledge < 2 ? ROCK[3] : ledge > 11 ? ROCK[0] : n > .55 ? ROCK[2] : n > .3 ? ROCK[1] : mix(ROCK[0], ROCK[1], .5); g.fillRect(x0 + x, y0 + y, 2, 2); }
};
const stairway = (g, x0, y0, w, h) => { for (let y = 0; y < h; y += 5) { g.fillStyle = '#d2cfd6'; g.fillRect(x0, y0 + y, w, 2); g.fillStyle = '#a9a4b3'; g.fillRect(x0, y0 + y + 2, w, 2); g.fillStyle = '#5f5a70'; g.fillRect(x0, y0 + y + 4, w, 1); } g.fillStyle = INK; g.fillRect(x0 - 2, y0, 2, h); g.fillRect(x0 + w, y0, 2, h); };
function paintCliff(g, season) {
  const gr = GRASS[season], x0 = HILL.x0 * 16, w = (HILL.x1 - HILL.x0 + 1) * 16, lip = HILL.y1 * 16 - 2, foot = lip + 22;
  rockFace(g, x0, lip, w, foot - lip, 21);
  g.fillStyle = INK; g.fillRect(x0, lip - 3, w, 1); g.fillStyle = gr[0]; g.fillRect(x0, lip - 2, w, 3); g.fillStyle = 'rgba(42,31,61,.35)'; g.fillRect(x0, lip + 1, w, 3); g.fillRect(x0, foot - 3, w, 3);
  for (let x = 0; x < w; x += 2) { const d = Math.round(noise(x / 9, 4, 8) * 5); g.fillStyle = gr[1]; if (x < 10) g.fillRect(x0 + x, lip - 3, 2, 14 - x); g.fillStyle = INK; g.fillRect(x0 + x, foot - d % 2, 2, 1); }
  stairway(g, GATE_X * 16 + 2, lip - 4, 28, foot - lip + 6);
}
function paintWalls(g, season) {
  const gr = GRASS[season], pw = W * 16, ph = H * 16, face = makeCanvas(pw, ph), f = face.getContext('2d');
  rockFace(f, 0, 0, pw, 40, 61); rockFace(f, 0, 0, 40, ph, 62); rockFace(f, pw - 40, 0, 40, ph, 63);
  const wet = (x, y) => ground(x >> 4, y >> 4) === G_WATER, rim = (x, y, w, h) => { g.fillStyle = gr[0]; g.fillRect(x, y, w, h); };
  const piece = (x, y, w, h) => g.drawImage(face, x, y, w, h, x, y, w, h);
  for (let y = 0; y < ph; y += 2) {                // the two sides, down to the sea
    for (const left of [true, false]) {
      const d = 28 + Math.round(noise(y / 11, left ? 1 : 2, 64) * 8), x = left ? 0 : pw - d;
      if (wet(left ? 8 : pw - 8, y) || (left && y >= WOODS.y0 * 16 && y < (WOODS.y1 + 1) * 16)) continue;
      piece(x, y, d, 2); g.fillStyle = INK; g.fillRect(left ? d : x - 2, y, 2, 2); rim(left ? d - 3 : x, y, 3, 2); g.fillStyle = 'rgba(42,31,61,.3)'; g.fillRect(left ? d + 2 : x - 5, y, 3, 2);
    }
  }
  for (let x = 0; x < pw; x += 2) {                // the far side, with a gap where the river comes through
    const d = 27 + Math.round(noise(x / 11, 3, 65) * 9), side = x < 30 || x > pw - 32;
    if (wet(x, 8)) continue;
    piece(x, 0, 2, side ? 32 : d); rim(x, 0, 2, 3); if (side) continue; g.fillStyle = INK; g.fillRect(x, d, 2, 2); g.fillStyle = 'rgba(42,31,61,.3)'; g.fillRect(x, d + 2, 2, 3);
  }
}
function paintHilltop(season) {
  const pw = HILL_W * 16, ph = HILL_H * 16, c = makeCanvas(pw, ph), g = c.getContext('2d'), gr = GRASS[season], grav = season === 3 ? ['#b9c2cc', '#cdd6de', '#dfe6ec'] : ['#87808c', '#9a939c', '#aea7ac'];
  for (let y = 0; y < ph; y += 2) for (let x = 0; x < pw; x += 2) { const n = noise(x / 28, y / 28, 31), m = noise(x / 6, y / 6, 32); g.fillStyle = n > .46 ? grav[m < .35 ? 0 : m < .65 ? 1 : 2] : gr[m < .4 ? 0 : m < .7 ? 1 : 2]; g.fillRect(x, y, 2, 2); }
  rockFace(g, 0, 0, pw, 48, 41); rockFace(g, 0, 48, 32, ph - 80, 42); rockFace(g, pw - 32, 48, 32, ph - 80, 43);
  g.fillStyle = 'rgba(42,31,61,.3)'; g.fillRect(32, 48, pw - 64, 4); g.fillRect(32, 48, 3, ph - 80); g.fillRect(pw - 35, 48, 3, ph - 80);
  const edge = 14 * 16 + 8; rockFace(g, 0, edge, pw, ph - edge, 44); g.fillStyle = gr[0]; g.fillRect(0, edge - 4, pw, 4); g.fillStyle = INK; g.fillRect(0, edge, pw, 2);
  stairway(g, HILL_STAIRS * 16 + 1, edge - 4, 30, ph - edge + 4);
  return c;
}
function paintGround(season) {
  const cw = W * TILE, ch = H * TILE, c = makeCanvas(cw, ch), g = c.getContext('2d'), im = g.createImageData(cw, ch), buf = new Uint32Array(im.data.buffer);
  const u32 = h => { const q = rgb(h); return (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; };
  const P = a => a.map(u32), gr = P(GRASS[season]), win = season === 3;
  const path = P(win ? ['#a99f9c', '#bdb5b0', '#cfc9c4', '#e2dedb'] : ['#b08858', '#c79f6b', '#d6b27d', '#e6c896']), pathE = u32(win ? '#968e92' : '#8f6b45');
  const sand = P(['#dfc184', '#ecd29a', '#f4deac', '#fbecc6']), stone = P(['#8e889c', '#a9a4b3', '#bcb8c3', '#d2cfd6']), grav = P(['#87808c', '#9a939c', '#aea7ac', '#c2bcbe']);
  const water = P(['#2f7fae', '#3a90bb', '#4ba4c8', '#74c2d8']), foam = u32('#d9f4f4'), bank = P(['#5c4338', '#7a5943']), wood = P(['#6d4a34', '#94673f', '#ae7d4e', '#c79862']);
  const kind = new Uint8Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const tx = x >> 4, ty = y >> 4, base = terrain[ty * W + tx];
    let k = base;
    if (base !== G_WOOD && base !== G_STONE) {
      const fx = x / 16 - .5, fy = y / 16 - .5, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
      const at = (a, b) => { let t = terrain[Math.max(0, Math.min(H - 1, b)) * W + Math.max(0, Math.min(W - 1, a))]; return t === G_WOOD ? G_WATER : t === G_STONE ? G_PATH : t; };
      const a = at(ix, iy), b = at(ix + 1, iy), d = at(ix, iy + 1), e = at(ix + 1, iy + 1);
      if (a === b && b === d && d === e) k = a;
      else {
        const s = [0, 0, 0, 0, 0, 0, 0]; s[a] += (1 - u) * (1 - v); s[b] += u * (1 - v); s[d] += (1 - u) * v; s[e] += u * v;
        let bs = -9; for (let i = 0; i < 7; i++) if (s[i] > 0) { const q = s[i] + (noise(x / 5, y / 5, i) - .5) * .34; if (q > bs) { bs = q; k = i; } }
      }
    }
    kind[y * cw + x] = k;
  }
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = y * cw + x, k = kind[i], h = hash(x, y, 1); let o;
    const up = d => y >= d ? kind[i - d * cw] : k, sideDiff = (x && kind[i - 1] !== k) || (x < cw - 1 && kind[i + 1] !== k) || (y && kind[i - cw] !== k) || (y < ch - 1 && kind[i + cw] !== k);
    if (k === G_GRASS) {
      const n = noise(x / 34, y / 30, 2) * .65 + noise(x / 11, y / 9, 3) * .35 + (hash(x >> 1, y >> 1, 6) - .5) * .07; let l = n < .4 ? 0 : n < .6 ? 1 : 2;      // layered greens with ragged edges
      if (h > .975) l = Math.min(3, l + 1); else if (h < .03) l = Math.max(0, l - 1);
      if (sideDiff) l = 0; o = gr[l];
    } else if (k === G_PATH) {
      const n = noise(x / 7, y / 7, 4); let l = n < .32 ? 0 : n < .72 ? 1 : 2; if (h > .985) l = 3; if (h < .015) l = 0;
      o = path[l]; if (up(1) === G_GRASS || up(2) === G_GRASS) o = pathE; 
    } else if (k === G_SAND) {
      const n = noise(x / 18, y / 6, 5); let l = n < .35 ? 1 : 2; if (h > .985) l = 3; if (h < .02) l = 0; o = sand[l];
    } else if (k === G_GRAVEL) {
      const n = noise(x / 6, y / 6, 6); let l = n < .35 ? 0 : n < .65 ? 1 : 2; if (h > .97) l = 3; if (h < .03) l = 0; if (up(2) === G_GRASS) l = 0; o = grav[l];
    } else if (k === G_STONE) {
      const row = y >> 3, sx = x + (row % 2 ? 6 : 0), col = Math.floor(sx / 12), e = y % 8 === 7 || sx % 12 === 11; o = stone[e ? 0 : hash(col, row, 5) < .3 ? 1 : hash(col, row, 6) > .75 ? 3 : 2]; if (!e && h < .03) o = stone[1];
    } else if (k === G_WOOD) {
      const tx = x >> 4, ty = y >> 4, dock = tx >= 34 && tx <= 39 && ty >= 46, a = dock && ty < 53 ? y : x, b = dock && ty < 53 ? x : y;
      const e = a % 6 === 5, n = hash(a / 6 | 0, 3, 8); o = wood[e ? 0 : n < .3 ? 1 : n > .75 ? 3 : 2]; if (!e && h < .05) o = wood[1];
      if (b % 16 === 3 && a % 6 === 2) o = wood[0];
    } else {
      let depth = 9; for (let d = 1; d < 9; d++) if (up(d) !== G_WATER) { depth = d; break; }
      const above = up(depth), side = [3, 6, 10].findIndex(d => (x >= d && kind[i - d] !== G_WATER && kind[i - d] !== G_WOOD) || (x < cw - d && kind[i + d] !== G_WATER && kind[i + d] !== G_WOOD) || (y < ch - d && kind[i + d * cw] !== G_WATER && kind[i + d * cw] !== G_WOOD));
      const n = noise(x / 22, y / 10, 7); let l = n < .45 ? 0 : 1; if (side === 0) l = 3; else if (side === 1 || (side === 2 && n > .5)) l = 2;
      o = water[l];
      if (above === G_SAND) { if (depth < 3) o = foam; else if (depth < 8) o = water[3]; }
      else if (above === G_WOOD) { if (depth < 5) o = u32('#2a5f8a'); }
      else if (depth < 5) o = bank[depth < 3 ? 1 : 0]; else if (depth < 7) o = foam; else if (depth < 9) o = water[0];
      if (sideDiff && depth > 5) o = foam;
    }
    buf[i] = o;
  }
  g.putImageData(im, 0, 0);
  // Grass tufts, flowers, pebbles and reeds, scattered on top.
  const r = rng(77 + season), dot = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let i = 0; i < 5200; i++) {
    const x = 3 + r() * (cw - 6) | 0, y = 3 + r() * (ch - 6) | 0, k = kind[y * cw + x];
    if ((k === G_PATH || k === G_SAND) && r() < .22) { const l = k === G_SAND; dot(x, y, l ? '#fff8e2' : '#a89a94', 2, 1); dot(x, y + 1, l ? '#d2ab70' : '#7d6a62', 2, 1); }
    else if (k === G_WATER && y < 700 && !win && r() < .8 && kind[y * cw + Math.min(cw - 1, x + 6)] === G_GRASS) { for (let j = 0; j < 4; j++) dot(x + j * 2, y - 5 - j % 2 * 3, j % 2 ? '#3f8a5a' : '#5fa963', 1, 8 + j % 2 * 2); dot(x + 2, y - 9, '#8a5a35', 1, 3); }
  }
  meadow(g, cw, ch, season, (x, y) => kind[y * cw + x] === G_GRASS, 91 + season);
  { // the village square: a brick border, rings and spokes around the fountain
    const cx = 61 * 16, cy = 17 * 16 + 6, brick = win ? ['#b9b2bd', '#d3ced8'] : ['#b9705a', '#d08a6c'], light = win ? '#eceaf0' : '#e6dccb', dark = win ? '#9c96a8' : '#857d90';
    for (let y = 14 * 16; y < 22 * 16; y++) for (let x = 55 * 16; x < 67 * 16; x++) {
      const e = Math.min(x - 55 * 16, 67 * 16 - 1 - x, y - 14 * 16, 22 * 16 - 1 - y), d = Math.hypot(x - cx, (y - cy) * 1.5), a = Math.atan2((y - cy) * 1.5, x - cx);
      let col = null;
      if (e < 8) col = e === 0 || e === 7 || ((x + y) % 8 === 0) ? dark : brick[(x >> 3) + (y >> 3) & 1];
      else if (d < 66 && d > 38) col = d > 63 || d < 41 || Math.abs((a * 16 / Math.PI) % 1) < .08 ? dark : d > 52 ? brick[Math.floor(a * 16 / Math.PI) & 1] : light;
      else if (d >= 66 && d < 92 && Math.abs(Math.sin(a * 4)) < .1 * (92 - d) / 26) col = light;
      else if (d < 38) col = hash(x >> 2, y >> 2, 9) > .5 ? light : '#cfc4bb';
      if (col) dot(x, y, col);
    }
  }
  paintCliff(g, season);
  paintWalls(g, season);
  paintEstate(g, season);
  buildEstateArt(season);
  if (!win) for (const [x, y] of [[33, 23], [38, 25], [35, 26], [36, 22]]) { const X = x * 16 + 3, Y = y * 16 + 5; dot(X + 1, Y, '#3f8f5a', 9, 5); dot(X, Y + 1, '#3f8f5a', 11, 3); dot(X + 2, Y + 1, '#6cba62', 5, 2); dot(X + 6, Y + 2, '#4ba4c8', 5, 1); if (x % 2 && season < 2) { dot(X + 3, Y - 2, '#ffb3cf', 4, 3); dot(X + 4, Y - 3, '#ffe1ec', 2, 3); } }
  groundImg = c;
}

// With more players the house grows one tile wider for each of them. The door stays put.
const HOUSE_X = [9, 9, 8, 8];
function setCrew(n) {
  const b = BUILDINGS[0]; b.x = HOUSE_X[n - 1]; b.w = 4 + n + (n === 1 ? 0 : 0);
  b.w = 5 + (n - 1);
  for (const p of PROPS) if (p.t === 'bush') p.off = p.y > b.y - b.dy && p.y <= b.y && p.x >= b.x && p.x < b.x + b.w;
  applyLayout(); if (ART.house) houseArt(seasonShown === 3);
}
