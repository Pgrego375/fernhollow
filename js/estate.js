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

// The grove grows back a little every night.
function fillGrove(grove) {
  const se = season(), count = f => Object.values(grove).filter(f).length;
  const add = (o, most, tries) => {
    for (let i = 0; i < 60 && tries > 0 && count(q => q.t === o.t && q.id === o.id) < most; i++) {
      const x = 4 + Math.random() * (GROVE_W - 9) | 0, y = 4 + Math.random() * (GROVE_H - 8) | 0;
      let clear = y !== GROVE_EXIT && y !== GROVE_EXIT + 1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (grove[K(x + a, y + b)]) clear = false;
      if (clear) { grove[K(x, y)] = { ...o }; tries--; }
    }
  };
  const first = !Object.keys(grove).length;
  add({ t: 'hardtree', hp: 9 }, 7, first ? 7 : 2);
  if (se !== 3) add({ t: 'berry' }, 8, first ? 8 : 4); else add({ t: 'forage', id: 'snowdrop' }, 4, 2);
  add({ t: 'forage', id: 'mushroom' }, 3, first ? 2 : 1);
  if (Math.random() < .3 || first) add({ t: 'forage', id: 'truffle' }, 1, 1);
}

// ---------- using them ----------
function groveIntent(x, y, key, h) {
  if (x >= GROVE_W - 2 && (y === GROVE_EXIT || y === GROVE_EXIT + 1)) return { label: 'Go back', far: 1, run: () => travel('woodsOut') };
  const o = S.grove[key]; if (!o) return null;
  if (o.t === 'forage') return { label: 'Pick', far: 1, run: () => { if (give(o.id)) { delete S.grove[key]; Sound.play('pick'); } } };
  if (o.t === 'berry') return { label: 'Pick', far: 1, run: () => { if (give('wildberry', 2 + (Math.random() * 2 | 0))) { delete S.grove[key]; Sound.play('pick'); puff(x * 16 + 8, y * 16 + 8, ['#4f8f4a', '#7a3a8a'], 8); } } };
  if (o.t === 'hardtree' && h === 'axe') return { label: 'Chop', far: 1, run: () => { if (S.tools.axe < 2) { UI.toast('This wood turns a plain axe. Sunniva can make yours copper.'); Sound.play('no'); } else hit(x, y, o); } };
  return null;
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
  for (let y = 0; y < ph; y += 4) for (let x = 0; x < pw; x += 4) { const n = noise(x / 40, y / 40, 71); if (n < .42) rect(x, y, 4, 4, gr[0]); else if (n > .64) rect(x, y, 4, 4, gr[2]); }
  for (let i = 0; i < 700; i++) { const x = r() * pw | 0, y = r() * ph | 0; rect(x, y, 1, 3, gr[3]); if (i % 9 === 0 && season !== 3) rect(x, y, 2, 2, ['#f7e6f0', '#ffd86a', '#c9a0f0'][i % 3]); }
  for (let x = 4 * 16; x < pw; x += 2) rect(x, GROVE_EXIT * 16 + 3 + (noise(x / 9, 0, 72) * 5 | 0), 2, 24, '#b98f5f');
  const exit = y => y > (GROVE_EXIT - 1) * 16 && y < (GROVE_EXIT + 3) * 16;
  const trees = [];      // a thick ring of trees, with a gap for the path
  for (let y = 24; y < ph + 16; y += 15) for (let x = 0; x < pw; x += 17) {
    const tx = x + (r() * 8 | 0) - 4, ty = y + (r() * 6 | 0) - 3, edge = tx < 34 || tx > pw - 40 || ty < 46 || ty > ph - 30;
    if (edge && !(tx > pw - 70 && exit(ty))) trees.push([tx, ty, r() * 9 | 0]);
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
function paintEstate(g, season) {       // fixed ground under the greenhouse
  const x0 = GREEN.x0 * 16, y0 = GREEN.y0 * 16, w = (GREEN.x1 - GREEN.x0 + 1) * 16, h = (GREEN.y1 - GREEN.y0 + 1) * 16;
  g.fillStyle = '#8d857c'; g.fillRect(x0, y0, w, h); g.fillStyle = GRASS[season === 3 ? 0 : season][1]; g.fillRect(x0 + 16, y0 + 16, w - 32, h - 32);
  for (let i = 0; i < 260; i++) { const x = x0 + 17 + hash(i, 81) * (w - 36) | 0, y = y0 + 17 + hash(i, 82) * (h - 36) | 0; g.fillStyle = GRASS[season === 3 ? 0 : season][i % 2 ? 0 : 3]; g.fillRect(x, y, 2, 2); }
  g.fillStyle = '#8d857c'; g.fillRect((GREEN.x1) * 16, GREEN.door * 16, 16, 16); g.fillStyle = '#b5ada2'; g.fillRect((GREEN.x1) * 16 + 2, GREEN.door * 16 + 2, 12, 12);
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
// The greenhouse walls, drawn in rows so people and crops sit inside them.
function drawGreenhouse(g, add, built) {
  const x0 = GREEN.x0 * 16, x1 = (GREEN.x1 + 1) * 16, pane = (x, y, w, h) => { g.fillStyle = INK; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(190,232,240,.82)'; g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = '#f4ffff'; g.fillRect(x + 3, y + 3, 1, Math.max(1, h - 8)); };
  if (!built) {          // only broken posts and footings
    for (let x = x0 + 4; x < x1; x += 30) add(GREEN.y0 * 16 + 12, () => { const t = 8 + (x % 3) * 5; g.fillStyle = INK; g.fillRect(x - 1, GREEN.y0 * 16 + 11 - t, 6, t + 2); g.fillStyle = '#a8774c'; g.fillRect(x, GREEN.y0 * 16 + 12 - t, 4, t); });
    add((GREEN.y1 + 1) * 16, () => { for (let x = x0 + 4; x < x1; x += 46) { g.fillStyle = INK; g.fillRect(x - 1, GREEN.y1 * 16 + 1, 6, 14); g.fillStyle = '#a8774c'; g.fillRect(x, GREEN.y1 * 16 + 2, 4, 12); } });
    return;
  }
  add(GREEN.y0 * 16 + 14, () => { const b = (GREEN.y0 + 1) * 16; for (let x = x0; x < x1; x += 20) pane(x, b - 34, 20, 32); g.fillStyle = INK; g.fillRect(x0 - 2, b - 40, x1 - x0 + 4, 8); g.fillStyle = '#e8f4f0'; g.fillRect(x0 - 1, b - 39, x1 - x0 + 2, 6); });
  for (let y = GREEN.y0 + 1; y < GREEN.y1; y++) add(y * 16 + 15, () => { pane(x0 + 2, y * 16 - 8, 9, 24); if (y !== GREEN.door) pane(x1 - 11, y * 16 - 8, 9, 24); });
  add((GREEN.y1 + 1) * 16, () => { for (let x = x0; x < x1; x += 20) pane(x, GREEN.y1 * 16 + 2, 20, 13); });
}
