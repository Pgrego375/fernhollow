// The places you unlock: the forest grove, the greenhouse, the old mill, the silo and beehives.
// What it takes to restore each one.
const PROJECTS = {
  mill:  { n: 'The old mill', gold: 1500, need: [['wood', 100], ['stone', 60], ['cubar', 4]], d: 'The sails are torn and the stones have seized. Restored, it grinds and presses your harvest into goods worth more.' },
  green: { n: 'The greenhouse', gold: 5000, need: [['wood', 150], ['stone', 80], ['hardwood', 20], ['febar', 10], ['glass', 16], ['gem', 3]], d: 'Only the footings are left. Rebuilt, any crop grows inside it, all year. Hardwood grows in the grove, and glass comes from the furnace.' },
  silo:  { n: 'The silo', gold: 600, need: [['wood', 60], ['stone', 50], ['cubar', 2]], d: 'Once it stands, it stores summer grass and fills the trough every morning except in winter.' }
};
const MILL = [
  { id: 'cornmeal', need: [['corn', 1]], minutes: 30 },
  { id: 'oil', need: [['sunflower', 1]], minutes: 30 },
  { id: 'sugar', need: [['beet', 1]], minutes: 30 },
  { id: 'starch', need: [['potato', 1]], minutes: 30 },
  { id: 'hay', need: [['radish', 1]], minutes: 10 }
];

LOCS.grove = { w: GROVE_W, h: GROVE_H, solid: new Uint8Array(GROVE_W * GROVE_H) };
const groveExit = (x, y) => x >= GROVE_W - 3 && (y === GROVE_EXIT || y === GROVE_EXIT + 1);
for (let y = 0; y < GROVE_H; y++) for (let x = 0; x < GROVE_W; x++) if ((x < 3 || y < 3 || x > GROVE_W - 4 || y > GROVE_H - 4) && !groveExit(x, y)) LOCS.grove.solid[y * GROVE_W + x] = 1;
for (let y = CAR_SPOT.y; y < CAR_SPOT.y + 2; y++) for (let x = CAR_SPOT.x; x < CAR_SPOT.x + 2; x++) LOCS.grove.solid[y * GROVE_W + x] = 1;

// The grove grows back a little every night.
function fillGrove(grove) {
  const se = season(), count = f => Object.values(grove).filter(f).length;
  const add = (o, most, tries) => {
    for (let i = 0; i < 60 && tries > 0 && count(q => q.t === o.t && q.id === o.id) < most; i++) {
      const x = 4 + Math.random() * (GROVE_W - 9) | 0, y = 4 + Math.random() * (GROVE_H - 8) | 0;
      let clear = y !== GROVE_EXIT && y !== GROVE_EXIT + 1 && !(y >= ROAD_Y - 1 && y <= ROAD_Y + 3); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (grove[K(x + a, y + b)]) clear = false;
      if (clear) { grove[K(x, y)] = { ...o }; tries--; }
    }
  };
  const first = !Object.keys(grove).length;
  add({ t: 'hardtree', hp: 9 }, 7, first ? 7 : 2);
  for (const k in grove) { const [x, y] = k.split(',').map(Number); if (grove[k].t === 'berry' || (y >= ROAD_Y - 1 && y <= ROAD_Y + 3)) delete grove[k]; }      // the road goes here now
  if (se === 3) add({ t: 'forage', id: 'snowdrop' }, 4, 2);
  add({ t: 'forage', id: 'mushroom' }, 3, first ? 2 : 1);
  if (Math.random() < .3 || first) add({ t: 'forage', id: 'truffle' }, 1, 1);
}

// ---------- using them ----------
function groveIntent(x, y, key, h) {
  if (x >= GROVE_W - 2 && (y === GROVE_EXIT || y === GROVE_EXIT + 1)) return { label: 'Go back', far: 1, run: () => travel('woodsOut') };
  if (onCar(x, y)) return S.car ? { label: 'Drive', far: 1, run: () => travel('race') } : { label: 'Buy', far: 1, run: buyCar };
  const o = S.grove[key]; if (!o) return null;
  if (o.t === 'forage') return { label: 'Pick', far: 1, run: () => { if (give(o.id)) { delete S.grove[key]; Sound.play('pick'); } } };
  if (o.t === 'berry') return { label: 'Pick', far: 1, run: () => { if (give('wildberry', 2 + (Math.random() * 2 | 0))) { delete S.grove[key]; Sound.play('pick'); puff(x * 16 + 8, y * 16 + 8, ['#4f8f4a', '#7a3a8a'], 8); } } };
  if (o.t === 'hardtree' && h === 'axe') return { label: 'Chop', far: 1, run: () => { if (S.tools.axe < 2) { UI.toast('This wood turns a plain axe. Sunniva can make yours copper.'); Sound.play('no'); } else hit(x, y, o); } };
  return null;
}
function buyCar() {
  if (S.gold < CAR_PRICE) { UI.toast(`For sale: ${CAR_PRICE.toLocaleString('en-US')} gold. You have ${Math.floor(S.gold).toLocaleString('en-US')}.`); Sound.play('no'); return; }
  UI.ask(`Buy the car for ${CAR_PRICE.toLocaleString('en-US')} gold? Everyone on the farm can drive it.`, [['Buy it', () => { if (S.car || S.gold < CAR_PRICE) return; spend(CAR_PRICE); S.car = 1; Sound.play('goal'); UI.toast('The car is yours. Get in to drive to the race track.', 1); }], ['Not now']]);
}
function openWoods() {
  if (S.tools.axe < 2 || held() !== 'axe') { UI.toast(S.tools.axe < 2 ? 'A huge fallen log. A plain axe only bounces off. It would take a copper axe.' : 'Hold your axe to clear the log.'); Sound.play('no'); return; }
  swing('axe', 2, Math.floor((P.y - 2) / 16), () => { if (S.woods) return; S.woods = 1; Sound.play('fall'); Sound.play('goal'); puff(40, WOODS.y0 * 16 + 16, ['#a06d45', '#c4915c'], 40, 60); UI.toast('The log gives way. There is a path into the woods.', 1); UI.dirty(); });
}
function projectIntent(x, y) {
  if (!S.woods && x === 2 && (y === WOODS.y0 || y === WOODS.y1)) return { label: 'Clear', far: 1, run: openWoods };
  if (S.woods && x <= 1 && (y === WOODS.y0 || y === WOODS.y1)) return { label: 'Enter', far: 1, run: () => travel('grove') };
  if (!S.built.green && onGreen(x, y)) return { label: 'Repair', far: 1, run: () => UI.open('project', 'green') };
  if (x >= 37 && x <= 38 && y >= 9 && y <= 10) return S.built.silo ? { label: 'Look', far: 1, run: () => UI.toast('The silo is stocked. The trough fills itself, except in winter.') } : { label: 'Repair', far: 1, run: () => UI.open('project', 'silo') };
  return null;
}
function estateNight() {       // run once a night, by whoever keeps the farm
  fillGrove(S.grove);
  if (S.built.silo && season() !== 3) S.trough = Math.max(S.trough, Math.max(8, S.animals.length * 2));
  for (const k in S.obj) { const o = S.obj[k]; if (o.t === 'hive' && !o.done && season() !== 3) { o.d = (o.d || 0) + 1; if (o.d >= 3) { o.done = 1; o.d = 0; } } }
}

// ---------- pictures ----------
let groveImg = null;
function paintGrove(season) {
  const pw = GROVE_W * 16, ph = GROVE_H * 16, c = makeCanvas(pw, ph), g = c.getContext('2d'), gr = GRASS[season], r = rng(515);
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  rect(0, 0, pw, ph, gr[1]);
  for (let y = 0; y < ph; y += 2) for (let x = 0; x < pw; x += 2) { const n = noise(x / 34, y / 30, 71) * .65 + noise(x / 11, y / 9, 73) * .35 + (hash(x >> 1, y >> 1, 6) - .5) * .07; if (n < .4) rect(x, y, 2, 2, gr[0]); else if (n > .6) rect(x, y, 2, 2, gr[2]); }
  meadow(g, pw, ph, season, () => true, 515);
  for (let x = 4 * 16; x < pw; x += 2) rect(x, GROVE_EXIT * 16 + 3 + (noise(x / 9, 0, 72) * 5 | 0), 2, 24, '#b98f5f');
  const exit = y => y > (GROVE_EXIT - 1) * 16 && y < (GROVE_EXIT + 3) * 16;
  { const y0 = ROAD_Y * 16 - 4; rect(0, y0 - 3, pw - 56, 46, '#d8d2c0'); rect(0, y0, pw - 58, 40, '#5c566b'); for (let x = 6; x < pw - 70; x += 24) rect(x, y0 + 19, 12, 2, '#f5d96a'); }
  const trees = [];      // a thick ring of trees, with a gap for the path
  for (let y = 24; y < ph + 16; y += 15) for (let x = 0; x < pw; x += 17) {
    const tx = x + (r() * 8 | 0) - 4, ty = y + (r() * 6 | 0) - 3, edge = tx < 34 || tx > pw - 40 || ty < 46 || ty > ph - 30;
    if (edge && !(tx > pw - 70 && exit(ty)) && !(tx < 60 && ty > ROAD_Y * 16 - 6 && ty < ROAD_Y * 16 + 72)) trees.push([tx, ty, r() * 9 | 0]);
  }
  for (const [x, y, v] of trees.sort((a, b) => a[1] - b[1])) { const im = v < 3 ? ART.pine[v] : ART.oak[v - 3]; g.drawImage(im, x - (im.width >> 1), y - im.height + 8); }
  return c;
}
function buildEstateArt(season) {
  const snow = season === 3, wood = ['#5a3829', '#7d5236', '#a8774c', '#c99a68'];
  ART.mill = buildingSprite({ w: 80, h: 84, wallH: 40, wall: ['#8d857c', '#b5ada2', '#d6cfc2'], roof: ['#4f3440', '#73504c', '#966c58', '#bd9270'], windows: [10, 56], snow });
  ART.millOld = buildingSprite({ w: 80, h: 84, wallH: 40, wall: ['#6e6260', '#918580', '#aca097'], roof: ['#4f3440', '#63484a', '#80605a', '#9d7f6c'], broken: 1, snow });
  const silo = built => { const s = new Sp(32, 58), wall = built ? ['#8a3836', '#b54d44', '#d06a56'] : ['#6e6260', '#918580', '#aca097']; s.rect(3, 16, 26, 40, wall[1]).rect(3, 16, 7, 40, wall[2]).rect(23, 16, 6, 40, wall[0]); for (let y = 24; y < 56; y += 10) s.rect(3, y, 26, 2, '#5f5a70'); if (built) s.ell(16, 16, 13.5, 11, ['#5f6b80', '#93a3b8', '#c8d4e0']).rect(14, 2, 4, 4, '#93a3b8'); else s.rect(5, 12, 9, 6, wall[0]).rect(18, 9, 8, 9, wall[0]); s.rect(12, 42, 9, 14, wood[0]).rect(13, 43, 7, 13, wood[1]); if (snow && built) s.rect(9, 7, 14, 4, '#f8fcfd'); return s.outline().canvas(); };
  ART.silo = silo(true); ART.siloOld = silo(false);
  ART.hardtree = (() => { const s = new Sp(36, 46), bark = ['#3d2630', '#5a3840', '#7a5050'], leaf = snow ? ['#3f6a6a', '#6f9a98', '#a8ccc8', '#eef8f6'] : ['#1f4a44', '#2f6a52', '#468a58', '#74ac62']; s.rect(14, 26, 8, 19, bark[1]).rect(14, 26, 3, 19, bark[2]).rect(20, 26, 2, 19, bark[0]).line(14, 44, 9, 45, bark[1]).line(21, 44, 27, 45, bark[0]); s.blob([[18, 14, 13], [10, 21, 8], [27, 21, 8], [18, 24, 9]], leaf, 9); return s.outline().canvas(); })();
  ART.berry = [1, 2].map(k => { const s = new Sp(20, 18); s.blob([[10, 9, 7], [6, 12, 4.5], [14, 12, 4.5]], FOLIAGE[season].bush || LEAF, k + 4); for (const [x, y] of [[6, 8], [11, 6], [14, 11], [8, 13], [12, 13]]) s.ell(x, y, 1.6, 1.6, ['#5a2a7a', '#9a4ab0', '#e0a0f0']); return s.outline().canvas(); });
  ART.log2 = (() => { const s = new Sp(32, 44); s.line(8, 12, 2, 6, wood[1]).line(8, 13, 2, 7, wood[0]).line(24, 26, 30, 21, wood[1]).line(24, 27, 30, 22, wood[0]).rect(7, 4, 18, 34, wood[1]).rect(7, 4, 6, 34, wood[2]).rect(21, 4, 4, 34, wood[0]); for (let y = 7; y < 34; y += 6) s.rect(14 + y % 4, y, 2, 4, wood[0]); s.ell(16, 38, 9.5, 4.5, [wood[3], '#e3bd85']).ell(16, 38, 5, 2.4, [wood[1], wood[3]]).rect(8, 3, 12, 4, snow ? '#ffffff' : '#74b05c').rect(18, 18, 6, 4, snow ? '#ffffff' : '#74b05c'); return s.outline().canvas(); })();
  groveImg = paintGrove(season);
}
let paintedGreen = false;       // which floor the ground picture has: the ruin's or the rebuilt one
function paintEstate(g, season) {       // under the greenhouse: rubble and weeds, or a swept floor once rebuilt
  paintedGreen = !!S?.built.green;
  const x0 = GREEN.x0 * 16, y0 = GREEN.y0 * 16, w = (GREEN.x1 - GREEN.x0 + 1) * 16, h = (GREEN.y1 - GREEN.y0 + 1) * 16, gr = GRASS[season], snow = season === 3;
  const rect = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
  const stone = (x, y, a, b, i) => { rect(x - 1, y - 1, a + 2, b + 2, '#4a4258'); rect(x, y, a, b, hash(i, 83) < .5 ? '#8d857c' : '#a59d93'); rect(x, y, a, 2, snow ? '#f8fcfd' : '#c3bbb0'); };
  if (paintedGreen) {
    const gg = GRASS[snow ? 0 : season];
    rect(x0, y0, w, h, '#a59d93'); rect(x0 + 16, y0 + 16, w - 32, h - 32, gg[1]);
    for (let i = 0; i < 220; i++) rect(x0 + 17 + hash(i, 81) * (w - 36) | 0, y0 + 17 + hash(i, 82) * (h - 36) | 0, 2, 2, gg[i % 2 ? 0 : 3]);
    rect(GREEN.x1 * 16, GREEN.door * 16, 16, 16, '#c3bbb0');
    return;
  }
  for (let i = 0; i < 90; i++) { const x = x0 + 14 + hash(i, 81) * (w - 34) | 0, y = y0 + 14 + hash(i, 82) * (h - 34) | 0; rect(x, y, 5 + i % 4 * 2, 3, snow ? '#d0e2ea' : i % 2 ? '#8a6a4a' : '#9d7d58'); }
  for (let i = 0, x = x0 + 2; x < x0 + w - 8; x += 13, i++) { if (hash(i, 84) > .25) stone(x, y0 + 7 + (hash(i, 85) * 4 | 0), 9, 6, i); if (hash(i, 86) > .35) stone(x, y0 + h - 11 + (hash(i, 87) * 4 | 0), 9, 6, i + 40); }
  for (let i = 0, y = y0 + 20; y < y0 + h - 16; y += 11, i++) { if (hash(i, 88) > .3) stone(x0 + 4, y, 7, 8, i + 80); if (Math.abs(y + 4 - GREEN.door * 16 - 8) > 12 && hash(i, 89) > .3) stone(x0 + w - 11, y, 7, 8, i + 99); }
  for (let i = 0; i < 26; i++) stone(x0 + 8 + hash(i, 91) * (w - 22) | 0, y0 + 12 + hash(i, 92) * (h - 24) | 0, 3 + i % 3, 3, i + 130);
  for (let i = 0; i < 60; i++) { const x = x0 + 6 + hash(i, 93) * (w - 16) | 0, y = y0 + 8 + hash(i, 94) * (h - 20) | 0, t = 4 + (hash(i, 95) * 6 | 0); rect(x, y - t, 1, t, gr[0]); rect(x + 2, y - t + 2, 1, t - 2, gr[3]); rect(x - 2, y - t + 3, 1, t - 3, gr[2]); }
}
// Iron railings round the quarry, with a gate at the top of the stairs.
function drawIronFence(g, add, open) {
  const iron = (x, y, w, h, col = '#8f93a8') => { g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = col; g.fillRect(x, y, w, h); };
  const run = (x0, x1, y) => { iron(x0, y - 14, x1 - x0, 2); iron(x0, y - 5, x1 - x0, 2); for (let x = x0 + 2; x < x1; x += 6) { iron(x, y - 18, 2, 18); g.fillStyle = '#d8dcea'; g.fillRect(x, y - 19, 2, 2); } };
  const y = FENCE_Y * 16 + 15, gx = GATE_X * 16, post = x => { iron(x - 3, y - 23, 6, 24, '#6d7088'); iron(x - 4, y - 27, 8, 4, '#c8cbda'); };
  add(y, () => { run(HILL.x0 * 16 + 8, gx, y); run(gx + 32, (HILL.x1 + 1) * 16, y); });
  add(y + .1, () => {
    if (!open) { run(gx + 2, gx + 30, y); iron(gx + 12, y - 12, 8, 8, '#f5c542'); iron(gx + 14, y - 15, 4, 3, '#c8cbda'); g.fillStyle = INK; g.fillRect(gx + 15, y - 9, 2, 3); }
    else for (const x of [gx + 3, gx + 27]) { iron(x, y - 30, 2, 24); iron(x - 3 + (x > gx + 16 ? 6 : 0), y - 27, 2, 24); }
    post(gx - 1); post(gx + 33);
  });
  for (let r = HILL.y0; r < FENCE_Y; r++) add(r * 16 + 15, () => { const x = HILL.x0 * 16 + 7; iron(x, r * 16 - 3, 3, 19); iron(x - 1, r * 16 - 6, 5, 3, '#d8dcea'); });
}
// A rusted, half fallen frame with a few cracked panes left in it.
function drawRuin(g, add) {
  const x0 = GREEN.x0 * 16, back = GREEN.y0 * 16 + 14, front = (GREEN.y1 + 1) * 16 - 2, x1 = (GREEN.x1 + 1) * 16;
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const beam = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay)); for (let i = 0; i <= n; i++) rect(ax + (bx - ax) * i / n - 2, ay + (by - ay) * i / n - 1, 5, 4, INK); for (let i = 0; i <= n; i++) rect(ax + (bx - ax) * i / n - 1, ay + (by - ay) * i / n, 3, 2, i % 11 < 4 ? '#a8603a' : '#8f8a86'); };
  const post = (x, y, t, lean = 0) => beam(x, y, x + lean, y - t);
  const pane = (x, y, w, h, cut) => {      // glass with its top smashed into points
    for (let i = 0; i < w; i++) { const top = y + Math.round(cut * Math.abs((i % 9) - 4) / 4 + hash(x + i, 96) * 3); rect(x + i, top, 1, y + h - top, 'rgba(176,220,228,.72)'); rect(x + i, top, 1, 1, '#f4ffff'); }
    for (let i = 0; i < h * .6; i++) rect(x + 4 + i * .5, y + h - 2 - i, 1, 1, '#3d4a63'); rect(x + w * .4, y + h * .7, 6, 1, '#f4ffff'); };
  const vine = (x, y, t) => { for (let i = 0; i < t; i += 3) { const X = x + Math.round(Math.sin(i / 4) * 3); rect(X, y - i, 2, 3, '#2f6a44'); rect(X + (i % 2 ? 2 : -3), y - i, 3, 2, '#5a9f55'); } };
  add(back, () => {
    pane(x0 + 24, back - 22, 19, 20, 9); pane(x0 + 104, back - 28, 19, 26, 14);
    for (const [x, t, l] of [[2, 32, 0], [22, 26, 0], [44, 14, 3], [70, 30, 7], [102, 33, 0], [124, 32, 0], [146, 10, -2], [158, 24, -6]]) post(x0 + x, back, t, l);
    beam(x0 + 2, back - 32, x0 + 22, back - 26); beam(x0 + 22, back - 26, x0 + 50, back - 6); beam(x0 + 102, back - 33, x0 + 124, back - 32); beam(x0 + 124, back - 32, x0 + 141, back - 13);
    vine(x0 + 3, back, 30); vine(x0 + 103, back, 24);
  });
  for (let y = GREEN.y0 + 1; y < GREEN.y1; y++) add(y * 16 + 14, () => {
    const Y = y * 16 + 13, k = y - GREEN.y0;
    post(x0 + 6, Y, [15, 6, 19, 11, 4][k % 5], k % 2 ? 2 : -1); if (y !== GREEN.door) post(x1 - 8, Y, [8, 17, 5, 14, 20][k % 5], k % 2 ? -3 : 0);
    if (k === 3) { pane(x0 + 3, Y - 12, 8, 12, 6); vine(x0 + 7, Y, 16); }
    if (k === 1) beam(x1 - 8, Y - 16, x1 - 24, Y + 2);
  });
  add(front, () => {
    pane(x0 + 46, front - 9, 18, 9, 5); pane(x0 + 126, front - 11, 18, 11, 7);
    for (const [x, t, l] of [[3, 13, -2], [24, 7, 0], [46, 11, 0], [66, 11, 0], [96, 5, 4], [126, 13, 0], [146, 13, 0], [156, 6, 2]]) post(x0 + x, front, t, l);
    beam(x0 + 3, front - 12, x0 + 24, front - 7); beam(x0 + 74, front - 1, x0 + 94, front - 6);
    for (let i = 0; i < 16; i++) { const x = x0 + 8 + hash(i, 97) * 144, y = front - 2 - hash(i, 98) * 10; rect(x, y, 3, 1, '#d9f4f4'); rect(x + 1, y - 1, 1, 1, '#f4ffff'); }
    vine(x0 + 147, front, 14);
  });
}
// The greenhouse walls, drawn in rows so people and crops sit inside them.
function drawGreenhouse(g, add, built) {
  const x0 = GREEN.x0 * 16, x1 = (GREEN.x1 + 1) * 16, pane = (x, y, w, h) => { g.fillStyle = INK; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(190,232,240,.82)'; g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = '#f4ffff'; g.fillRect(x + 3, y + 3, 1, Math.max(1, h - 8)); };
  if (!built) return drawRuin(g, add);
  const sill = (x, y, w, h) => { g.fillStyle = INK; g.fillRect(x, y, w, h); g.fillStyle = '#a59d93'; g.fillRect(x + 1, y + 1, w - 2, h - 2); };
  add(GREEN.y0 * 16 + 13, () => sill(x0, GREEN.y0 * 16 + 6, x1 - x0, 11));
  for (let y = GREEN.y0 + 1; y < GREEN.y1; y++) add(y * 16 + 14, () => { sill(x0, y * 16, 15, 17); if (y !== GREEN.door) sill(x1 - 15, y * 16, 15, 17); });
  add((GREEN.y1 + 1) * 16 - 1, () => sill(x0, GREEN.y1 * 16, x1 - x0, 16));
  add(GREEN.y0 * 16 + 14, () => { const b = (GREEN.y0 + 1) * 16; for (let x = x0; x < x1; x += 20) pane(x, b - 34, 20, 32); g.fillStyle = INK; g.fillRect(x0 - 2, b - 40, x1 - x0 + 4, 8); g.fillStyle = '#e8f4f0'; g.fillRect(x0 - 1, b - 39, x1 - x0 + 2, 6); });
  for (let y = GREEN.y0 + 1; y < GREEN.y1; y++) add(y * 16 + 15, () => { pane(x0 + 2, y * 16 - 8, 9, 24); if (y !== GREEN.door) pane(x1 - 11, y * 16 - 8, 9, 24); });
  add((GREEN.y1 + 1) * 16, () => { for (let x = x0; x < x1; x += 20) pane(x, GREEN.y1 * 16 + 2, 20, 13); });
}
