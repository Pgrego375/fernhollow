// The dungeons: the entrance hall and its shopkeeper, levels, abilities, food buffs, armor and weapon upgrades.

// ---------- the three levels ----------
const DUNGEONS = {
  cave:  { n: 'Web Hollow',   boss: 'brood', meal: 'salad', door: 6,  reward: 'Dash', floor: ['#57496b', '#66567b', '#75648a', '#8a789c'], face: ['#332647', '#443459', '#57456c', '#6d5a82'], top: ['#1c1430', '#241a3a', '#2e2247'], near: ['spider'], far: ['spider', 'dusk'], ores: [['copper', .3, 4], ['iron', .26, 6], ['coal', .22, 3], ['gem', .06, 5]] },
  cave2: { n: 'Flooded Mine', boss: 'king',  meal: 'stew',  door: 11, reward: 'Ground slam', floor: ['#3f5a66', '#4b6a75', '#587a83', '#6b9096'], face: ['#223945', '#2e4a56', '#3d5f68', '#52787e'], top: ['#10222e', '#16303c', '#1d3a47'], near: ['bat'], far: ['bat', 'slime'], ores: [['iron', .34, 6], ['crystal', .2, 6], ['coal', .2, 3], ['gem', .1, 5]] },
  cave3: { n: 'Ember Depths', boss: 'golem', meal: 'curry', door: 16, reward: 'Phase dash', floor: ['#6b4540', '#7b4f46', '#8c5b4e', '#a06c57'], face: ['#3f2228', '#532d30', '#6b3b39', '#834c43'], top: ['#241018', '#331620', '#421e27'], near: ['beetle'], far: ['beetle', 'wisp'], ores: [['crystal', .34, 6], ['iron', .24, 6], ['gem', .18, 5], ['coal', .12, 3]] }
};
const isDungeon = loc => loc === 'cave' || loc === 'cave2' || loc === 'cave3';
const dun = () => S[S.loc];
const prevOf = { cave2: 'cave', cave3: 'cave2' };
const canEnter = id => !!S.delve.keys[id] && (!prevOf[id] || !!S.delve.beaten[prevOf[id]]);
const newFloor = () => ({ day: 0, dead: [], obj: {}, brood: 0 });      // brood: the day the boss was last beaten

// ---------- the person playing: experience, gym, armor, upgrades, meals ----------
const newHero = () => ({ xp: 0, str: 0, agi: 0, vit: 0, armor: null, armors: [], forge: {}, buff: null, gymDay: 0 });
const MAX_LEVEL = 15, XP_AT = l => 30 * (l - 1) * (l + 2);             // total experience needed to reach level l
const heroLevel = (xp = S.hero.xp) => { let l = 1; while (l < MAX_LEVEL && xp >= XP_AT(l + 1)) l++; return l; };
const ARMORS = {
  vest:  { n: 'Padded vest', cost: 500, need: [['wool', 3], ['cubar', 4]], cut: .15, speed: 0, d: 'Take 15% less damage.' },
  silkw: { n: 'Silkweave', cost: 1500, need: [['silk', 12], ['febar', 4]], cut: .22, speed: .1, d: 'Take 22% less damage and walk 10% faster.' },
  plate: { n: 'Golem plate', cost: 3000, need: [['golemcore', 1], ['febar', 8], ['crystal', 6]], cut: .4, speed: 0, d: 'Take 40% less damage.' }
};
const BUFFS = { dmg: { n: 'Strength', d: '+20% damage' }, speed: { n: 'Swiftness', d: '+20% walking speed' }, haste: { n: 'Fury', d: '+20% attack speed' } };
const MEAL_BUFF = { grilled: 'dmg', pie: 'dmg', curry: 'dmg', salad: 'speed', tart: 'speed', omelette: 'haste', chowder: 'haste', stew: 'haste' };
const buffNow = k => S.hero.buff && S.hero.buff.day === S.day && S.hero.buff.k === k;
const armorNow = () => ARMORS[S.hero.armor] || { cut: 0, speed: 0 };
const maxHp = () => 100 + (heroLevel() - 1) * 4 + S.hero.vit * 4;
const speedMul = () => (1 + S.hero.agi * .02 + armorNow().speed) * (buffNow('speed') ? 1.2 : 1);
const hasteMul = () => buffNow('haste') ? 1.2 : 1;
const damageMul = w => (1 + (heroLevel() - 1) * .02 + S.hero.str * .02) * (1 + .15 * (S.hero.forge[w] || 0)) * (buffNow('dmg') ? 1.2 : 1);
const guarded = n => Math.max(1, Math.round(n * (1 - armorNow().cut)));
function ensureDelve(s) { s.hero = Object.assign(newHero(), s.hero); }
function gainXp(n) {
  const before = heroLevel(); S.hero.xp = Math.min(XP_AT(MAX_LEVEL), S.hero.xp + n); const after = heroLevel();
  if (after > before) { S.hp = maxHp(); Sound.play('goal'); UI.toast(`Level ${after}!${after >= 4 && before < 4 ? ' Your dash now strikes anything you pass through.' : after >= 7 && before < 7 ? ' You learned Ember bolt (R).' : after >= 10 && before < 10 ? ' Your ground slam reaches further.' : ' A little more health and strength.'}`, 1); }
}
const knows = a => ({ dash: !!S.delve.beaten.cave, slam: !!S.delve.beaten.cave2, phase: !!S.delve.beaten.cave3, strike: heroLevel() >= 4, bolt: heroLevel() >= 7 })[a];

// ---------- abilities ----------
const abilityNews = id => UI.toast(`New ability: ${DUNGEONS[id].reward}. ${{ cave: 'Press Shift to dash. A crevice in the entrance hall is waiting.', cave2: 'Press Q to slam the ground. It can break a cracked wall.', cave3: 'Your dash now passes through flames and blows.' }[id]}`, 1);
const DASH = { t: 0, cool: 0, dx: 0, dy: 0, safe: null, hit: null }, CD = { slam: 0, bolt: 0 };
let shots = [];
// Crevices can be dashed over. Flames need the phase dash.
const GAPS = () => S.loc !== 'hall' ? [] : [...HALL.crevice, ...(knows('phase') ? HALL.flame : [])];
const isGap = (x, y) => GAPS().some(([a, b]) => a === x && b === y);
function dash() {
  if (!knows('dash') || DASH.cool > 0 || paused || FISHING || P.tool) return;
  let [ix, iy] = Input.axis(); if (Math.hypot(ix, iy) < .1) [ix, iy] = DIR[P.dir]; const l = Math.hypot(ix, iy);
  P.path = null; Object.assign(DASH, { t: .2, cool: 1.2, dx: ix / l, dy: iy / l, safe: [P.x, P.y], hit: new Set() }); faceTo(P.x + ix * 20, P.y + iy * 20);
  if (knows('phase')) hurtT = Math.max(hurtT, .4); Sound.play('leap'); puff(P.x, P.y - 4, ['#f4f0f4', '#cfc8de'], 8);
}
function dashStep(dt) {
  const step = 280 * Math.min(dt, DASH.t), blocked = (x, y) => [[-4, -4], [4, -4], [-4, 1], [4, 1]].some(([a, b]) => { const tx = Math.floor((x + a) / 16), ty = Math.floor((y + b) / 16); return !isGap(tx, ty) && solidAt(tx, ty); });
  DASH.t -= dt; const nx = P.x + DASH.dx * step, ny = P.y + DASH.dy * step;
  if (!blocked(nx, P.y)) P.x = nx; if (!blocked(P.x, ny)) P.y = ny;
  const over = [[-4, -4], [4, -4], [-4, 1], [4, 1]].some(([a, b]) => isGap(Math.floor((P.x + a) / 16), Math.floor((P.y + b) / 16)));
  if (!over) DASH.safe = [P.x, P.y];
  fx.push({ x: P.x, y: P.y - 10, vx: 0, vy: 0, g: 0, life: .18, t: 0, c: knows('phase') ? '#ffb86a' : '#cfe8ff', s: 4 });
  if (knows('strike') && isDungeon(S.loc)) for (const f of [...foes]) if (!DASH.hit.has(f) && Math.hypot(f.x - P.x, f.y - P.y + 6) < 14 + FOES[f.type].r) { DASH.hit.add(f); const w = swordHeld() ? held() : 'sword1'; hurtFoe(f, Math.round(item(w).dmg * damageMul(w)), Math.atan2(DASH.dy, DASH.dx)); }
  if (DASH.t <= 0 && over) { [P.x, P.y] = DASH.safe; }
}
function needSword() { if (swordHeld()) return true; UI.toast('Hold a weapon for that.'); return false; }
function slam() {
  if (!knows('slam') || CD.slam > 0 || paused || !(isDungeon(S.loc) || S.loc === 'hall') || !needSword()) return;
  CD.slam = 6; const r = heroLevel() >= 10 ? 62 : 46, w = held(); shake = .3; Sound.play('mine'); Sound.play('slash');
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; fx.push({ x: P.x + Math.cos(a) * 8, y: P.y - 4 + Math.sin(a) * 6, vx: Math.cos(a) * r * 3, vy: Math.sin(a) * r * 2.2, g: 0, life: .28, t: 0, c: '#ffe6a0', s: 3 }); }
  for (const f of [...foes]) { const d = Math.hypot(f.x - P.x, f.y - P.y + 6); if (d < r + FOES[f.type].r) hurtFoe(f, Math.round(item(w).dmg * 1.5 * damageMul(w)), Math.atan2(f.y - P.y, f.x - P.x)); }
  if (S.loc === 'hall' && !S.delve.cracked && HALL.cracked.some(([x, y]) => Math.hypot(x * 16 + 8 - P.x, y * 16 + 8 - P.y) < r)) { S.delve.cracked = 1; laySolidsHall(); paintHall(); puff(HALL.cracked[1][0] * 16 + 8, HALL.cracked[1][1] * 16 + 8, ROCK, 40, 70); Sound.play('fall'); UI.toast('The cracked wall comes down.', 1); }
}
function bolt() {
  if (!knows('bolt') || CD.bolt > 0 || paused || !isDungeon(S.loc) || !needSword()) return;
  CD.bolt = 2.5; let [dx, dy] = DIR[P.dir], best = 150; for (const f of foes) { const d = Math.hypot(f.x - P.x, f.y - P.y + 8); if (d < best) { best = d; dx = (f.x - P.x) / d; dy = (f.y - P.y + 8) / d; } }
  faceTo(P.x + dx * 20, P.y + dy * 20); shots.push({ x: P.x, y: P.y - 8, dx, dy, t: .8, w: held() }); Sound.play('leap');
}
function updateShots(dt) {
  DASH.cool -= dt; CD.slam -= dt; CD.bolt -= dt;
  for (const s of shots) {
    s.t -= dt; s.x += s.dx * 220 * dt; s.y += s.dy * 220 * dt;
    fx.push({ x: s.x + rnd(-2, 2), y: s.y + rnd(-2, 2), vx: 0, vy: 0, g: 0, life: .16, t: 0, c: pickOf(['#ffd86a', '#ff9a3c', '#fff6c8']), s: 3 });
    const f = foes.find(f => Math.hypot(f.x - s.x, f.y - s.y) < FOES[f.type].r + 5);
    if (f) { s.t = 0; hurtFoe(f, Math.round(item(s.w).dmg * .9 * damageMul(s.w)), Math.atan2(s.dy, s.dx)); } else if (solidAt(Math.floor(s.x / 16), Math.floor((s.y + 6) / 16))) s.t = 0;
  }
  shots = shots.filter(s => s.t > 0);
}

// ---------- the entrance hall ----------
const HALL_W = 22, HALL_H = 16;
const col = (x, y0, y1) => Array.from({ length: y1 - y0 + 1 }, (_, i) => [x, y0 + i]);
const HALL = { keeper: [3, 6], counter: [[2, 7], [3, 7], [4, 7]], exit: 10,
  crevice: col(16, 5, 8), cracked: col(5, 10, 13), flame: col(16, 11, 13),
  ledge: { x0: 17, x1: 20, y0: 5, y1: 8 }, vault: { x0: 1, x1: 4, y0: 10, y1: 13 }, shrine: { x0: 17, x1: 20, y0: 11, y1: 13 } };
LOCS.hall = { w: HALL_W, h: HALL_H, solid: new Uint8Array(HALL_W * HALL_H) };
function laySolidsHall() {
  const L = LOCS.hall, put = (x, y) => { L.solid[y * HALL_W + x] = 1; }; L.solid.fill(0);
  for (let y = 0; y < HALL_H; y++) for (let x = 0; x < HALL_W; x++) if (y < 4 || x < 1 || x > HALL_W - 2 || (y === HALL_H - 1 && x !== HALL.exit && x !== HALL.exit + 1)) put(x, y);
  for (let x = 1; x <= 4; x++) put(x, 9);                      // the walls of the three side chambers
  for (let x = 16; x <= 20; x++) { put(x, 4); put(x, 9); put(x, 10); put(x, 14); }
  for (let x = 1; x <= 5; x++) put(x, 14);
  put(5, 9); put(16, 14);
  for (const [x, y] of [...HALL.counter, HALL.keeper, ...HALL.crevice, ...HALL.flame, ...(S?.delve?.cracked ? [] : HALL.cracked)]) put(x, y);
}
let hallImg = null;
const BRAZIERS = [[8, 4], [9, 4], [13, 4], [14, 4]].filter((_, i) => i % 3 === 0).concat([[1, 4], [20, 3]]).map(([x, y]) => [x * 16 + 8, y * 16 + 14]);
function paintHall() {
  const pw = HALL_W * 16, ph = HALL_H * 16, c = makeCanvas(pw, ph), g = c.getContext('2d'), r = rng(808), pal = STONES.hall;
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const F = ['#4a4362', '#554e6e', '#60597a', '#77708f'];
  rect(0, 0, pw, ph, F[1]);
  for (let y = 0; y < ph; y += 2) for (let x = 0; x < pw; x += 2) { const n = noise(x / 34, y / 28, 5); if (n < .44) rect(x, y, 2, 2, F[0]); else if (n > .66) rect(x, y, 2, 2, F[2]); }
  for (let i = 0; i < 200; i++) { const x = r() * pw | 0, y = r() * ph | 0; rect(x, y, 2, 1, F[3]); rect(x, y + 1, 2, 1, F[0]); }
  for (let i = 0; i < 26; i++) { let a = r() * pw | 0, b = r() * ph | 0; for (let q = 0; q < 14; q++) { rect(a, b, 2, 1, pal[1]); rect(a, b + 1, 2, 1, F[3]); a += 1; b += Math.round(r() * 2 - 1); } }
  laySolidsHall(); const L = LOCS.hall;
  const inMap = (x, y) => x >= 0 && y >= 0 && x < HALL_W && y < HALL_H, special = (x, y) => [...HALL.crevice, ...HALL.flame, ...HALL.counter, HALL.keeper, ...HALL.cracked].some(([a, b]) => a === x && b === y);
  const floorAt = (x, y) => inMap(x, y) && (!L.solid[y * HALL_W + x] || special(x, y));
  for (let y = 0; y < HALL_H; y++) for (let x = 0; x < HALL_W; x++) { if (!floorAt(x, y)) rect(x * 16, y * 16, 16, 16, pal[0]); else if (inMap(x, y - 1) && !floorAt(x, y - 1)) for (let i = 0; i < 9; i++) rect(x * 16, y * 16 + i, 16, 1, `rgba(10,4,18,${.45 - i * .045})`); }

  // the crevice: a ragged split with rock strata dropping into the dark
  const top = HALL.crevice[0][1] * 16 - 6, bottom = (HALL.crevice.at(-1)[1] + 1) * 16 + 6, mid = HALL.crevice[0][0] * 16 + 8;
  const jag = (y, side) => Math.round((noise(y / 7, side * 9, 2) - .5) * 9 + (noise(y / 2.5, side * 5, 8) - .5) * 3);
  for (let y = top; y < bottom; y++) {
    const x0 = mid - 10 + jag(y, 1), x1 = mid + 10 + jag(y, 2), w = x1 - x0;
    rect(x0 - 2, y, 2, 1, F[3]); rect(x1, y, 3, 1, pal[1]); rect(x0, y, w, 1, '#05030a');
    rect(x0, y, 2, 1, pal[1]); rect(x0 + 2, y, 2, 1, '#14101f');
    const ledge = (y + jag(y, 3)) % 9;                                      // the far wall catches the light
    rect(x1 - 3, y, 3, 1, pal[ledge < 2 ? 4 : 3]); rect(x1 - 6, y, 3, 1, pal[ledge < 2 ? 3 : 2]); rect(x1 - 8, y, 2, 1, pal[1]); if (ledge === 2) rect(x1 - 6, y, 6, 1, pal[0]);
    rect(x0 - 1, y, 1, 1, pal[0]); rect(x1, y, 1, 1, pal[5]);
  }
  for (let i = 0; i < 9; i++) putStone(g, 'hall', 'bit', i, mid + (i % 2 ? 14 : -14) + jag(i * 7, 4), top + 14 + i * 7);

  // scorched ground under the flames
  for (const [x, y] of HALL.flame) { rect(x * 16 - 2, y * 16, 20, 16, '#2a1418'); for (let i = 0; i < 9; i++) rect(x * 16 + hash(i, x, y) * 14 | 0, y * 16 + hash(y, i) * 15 | 0, 3, 1, i % 3 ? '#e8601c' : '#ffb838'); }

  pileWalls(g, 'hall', HALL_W, HALL_H, (x, y) => !inMap(x, y) ? false : floorAt(x, y), () => false, 21);

  for (const [id, d] of Object.entries(DUNGEONS)) {          // a stone arch for each level
    const x = d.door * 16 + 8, n = +(id.slice(4) || 1);
    rect(x - 17, 27, 34, 37, '#d6d9e2'); rect(x - 13, 21, 26, 6, '#d6d9e2'); rect(x - 15, 24, 30, 3, '#d6d9e2'); rect(x - 15, 28, 30, 36, '#07040e'); rect(x - 11, 23, 22, 5, '#07040e'); rect(x - 13, 25, 26, 3, '#07040e');
    const glow = ['150,100,230', '50,200,200', '255,120,40'][n - 1]; for (let i = 0; i < 9; i++) rect(x - 13, 64 - (i + 1) * 3, 26, 3, `rgba(${glow},${.5 - i * .055})`);
    for (let i = 0; i < 3; i++) rect(x - 11 + i * 2, 58 + i * 2, 22 - i * 4, 2, ['#1c1530', '#2c2446', '#40365e'][i]);
    for (const [dx, dy, size, v] of [[-19, 36, 'mid', 1], [19, 36, 'mid', 4], [-20, 50, 'mid', 2], [20, 50, 'mid', 0], [-19, 66, 'big', 3], [19, 66, 'big', 1], [-12, 27, 'mid', 3], [12, 27, 'mid', 2], [0, 23, 'mid', 0]]) putStone(g, 'rock', size, v, x + dx * 1.08, dy);
    for (let i = 0; i < n; i++) g.drawImage(crystals(['violet', 'teal', 'amber'][n - 1]), x - 10 + (i - (n - 1) / 2) * 11, -1);
  }

  for (const [x, y] of HALL.cracked) {                        // brittle rock, split through
    const X = x * 16 + 8, Y = y * 16 + 16;
    if (S?.delve?.cracked) { for (let i = 0; i < 5; i++) putStone(g, 'brittle', i ? 'bit' : 'small', i + y, X - 9 + hash(i, y) * 18, Y - 12 + hash(y, i) * 14); continue; }
    putStone(g, 'brittle', 'big', y, X, Y + 3);
  }
  if (!S?.delve?.cracked) {
    for (const [x, y] of HALL.cracked) {
      const X = x * 16 + 8, Y = y * 16;
      const crack = (a, b, dx, dy, len, k) => { for (let i = 0; i < len; i++) { rect(a, b, 2, 2, '#140a08'); rect(a + 2, b, 1, 1, STONES.brittle[5]); a += dx + Math.round(hash(i, k) * 2 - 1); b += dy + Math.round(hash(k, i) * 2 - 1) * (dx ? 1 : 0); } };
      crack(X - 1, Y - 3, 0, 1, 17, y); crack(X, Y + 5, 1, 0, 8, y + 3); crack(X - 1, Y + 9, -1, 0, 7, y + 7);
    }
    for (let i = 0; i < 6; i++) putStone(g, 'brittle', 'bit', i, HALL.cracked[0][0] * 16 + (i % 2 ? 19 : -3), HALL.cracked[0][1] * 16 + 10 + i * 10);
  }

  for (const [x, y] of BRAZIERS) { putStone(g, 'hall', 'small', 2, x, y + 4); rect(x - 7, y - 4, 14, 4, pal[0]); rect(x - 6, y - 4, 12, 2, pal[3]); }
  const x0 = HALL.counter[0][0] * 16, y0 = HALL.counter[0][1] * 16;      // the shop counter and rugs
  rect(x0 - 7, 5 * 16 - 1, 62, 34, pal[0]); rect(x0 - 6, 5 * 16, 60, 32, '#8a4448'); rect(x0 - 3, 5 * 16 + 3, 54, 26, '#b25052'); rect(x0 - 1, 5 * 16 + 5, 50, 22, '#a04448');
  rect(x0 - 1, y0 - 3, 50, 20, '#20142a'); rect(x0 + 1, y0 - 1, 46, 7, '#d8a468'); rect(x0 + 1, y0 + 6, 46, 9, '#8a5a3c'); for (let i = 1; i < 4; i++) rect(x0 + i * 12, y0 + 6, 1, 9, '#5c3a28');
  for (const [a, col] of [[6, '#e8554d'], [20, '#8fd6e6'], [34, '#ffd86a']]) { rect(x0 + a, y0 - 7, 6, 7, '#2a1f3d'); rect(x0 + a + 1, y0 - 6, 4, 5, col); rect(x0 + a + 1, y0 - 6, 1, 3, '#fff6e0'); }
  for (let i = 0; i < 5; i++) rect(HALL.exit * 16 + 2 - i, (HALL_H - 1) * 16 + i * 3, 28 + i * 2, 3, ['#8a789c', '#a899b8', '#c5b8d0', '#e0d6e6', '#fff6e0'][i]);
  hallImg = c; return c;
}
const HALL_STOCK = [['crevice', 'ledge', [['glowcap', 4], ['seed_glowcap', 2]], null, 'cave'], ['cracked', 'vault', [['seed_pepper', 2]], ['crystal', 4], 'cave2'], ['flame', 'shrine', [['seed_starfruit', 2]], ['crystal', 2], 'cave3']];
function fillHall(hall) {       // the chambers grow back every night
  for (const [, area, finds, ore] of HALL_STOCK) {
    const a = HALL[area], free = () => { for (let i = 0; i < 40; i++) { const x = a.x0 + 1 + Math.random() * (a.x1 - a.x0) | 0, y = a.y0 + Math.random() * (a.y1 - a.y0 + 1) | 0; if (!hall[x + ',' + y]) return x + ',' + y; } };
    const have = f => Object.entries(hall).filter(([k, o]) => f(o) && +k.split(',')[0] >= a.x0 && +k.split(',')[0] <= a.x1 && +k.split(',')[1] >= a.y0 && +k.split(',')[1] <= a.y1).length;
    for (const [id, n] of finds) for (let i = have(o => o.id === id); i < n; i++) { const k = free(); if (k) hall[k] = { t: 'forage', id }; }
    if (ore) for (let i = have(o => o.t === ore[0]); i < ore[1]; i++) { const k = free(); if (k) hall[k] = { t: ore[0], hp: 6 }; }
  }
}
function hallIntent(x, y, key, h) {
  if (y >= HALL_H - 1 && (x === HALL.exit || x === HALL.exit + 1)) return { label: 'Leave', far: 1, run: () => travel('quarry') };
  if (x >= 2 && x <= 4 && y >= 5 && y <= 7) return { label: 'Talk', far: 1, run: () => { Sound.play('ui'); gormPanel(); } };
  for (const [id, d] of Object.entries(DUNGEONS)) if (y <= 3 && y >= 1 && (x === d.door || x === d.door - 1 || x === d.door + 1)) return { label: canEnter(id) ? 'Enter' : 'Locked', far: 1, run: () => openDoor(id) };
  if (!S.delve.cracked && HALL.cracked.some(([a, b]) => a === x && b === y)) return { label: 'Look', far: 1, run: () => UI.toast(knows('slam') ? 'Stand close and slam the ground (Q).' : 'The wall is cracked, but you cannot break it yet.') };
  if (HALL.crevice.some(([a, b]) => a === x && b === y)) return { label: 'Look', far: 1, run: () => UI.toast(knows('dash') ? 'Face across and dash (Shift).' : 'Too wide to step over. If only you could dash.') };
  if (HALL.flame.some(([a, b]) => a === x && b === y)) return { label: 'Look', far: 1, run: () => UI.toast(knows('phase') ? 'Dash straight through (Shift).' : 'The flames are too fierce to cross.') };
  const o = S.hall[key]; if (!o) return null;
  if (o.t === 'forage') return { label: 'Pick', far: 1, run: () => { if (give(o.id)) { delete S.hall[key]; Sound.play('pick'); } } };
  return h === 'pick' ? { label: 'Mine', far: 1, run: () => hit(x, y, o) } : null;
}
function openDoor(id) {
  const d = DUNGEONS[id];
  if (prevOf[id] && !S.delve.beaten[prevOf[id]]) { UI.toast(`Sealed until the ${FOES[DUNGEONS[prevOf[id]].boss].n.toLowerCase()} is beaten.`); Sound.play('no'); return; }
  if (!S.delve.keys[id]) { UI.toast(`Locked. Gorm has the key, and he wants a ${item(d.meal).n.toLowerCase()}.`); Sound.play('no'); return; }
  travel(id);
}

// ---------- Gorm, who keeps the keys and sells the gear ----------
const GORM_LOOK = { skin: '#c98d62', hair: '#c9c2da', style: 'short', shirt: '#6a4f86', pants: '#3b2a55', apron: '#c4915c', beard: 1 };
const WEAPONS = [
  { id: 'sword1', cost: 150, need: [] }, { id: 'sword2', cost: 400, need: [['cubar', 4]] },
  { id: 'spear', cost: 700, need: [['silk', 6], ['febar', 2]], after: 'cave' }, { id: 'sword3', cost: 1200, need: [['febar', 5]], after: 'cave' },
  { id: 'hammer', cost: 2000, need: [['febar', 6], ['crystal', 4]], after: 'cave2' }, { id: 'sword4', cost: 2500, need: [['febar', 6], ['silk', 8], ['fang', 1]], after: 'cave' },
  { id: 'emberblade', cost: 4000, need: [['golemcore', 1], ['crystal', 8], ['ember', 10]], after: 'cave3' }
];
const FORGE = [{ cost: 300, need: [['cubar', 3]] }, { cost: 900, need: [['febar', 4], ['slimegel', 6]] }, { cost: 2000, need: [['crystal', 5], ['ember', 6]] }];
let gormTab = 'keys';
function gormPanel() {
  const have = id => S.bag.concat(S.chest).some(b => b && b[0] === id);
  const afford = (need, cost) => S.gold >= cost && need.every(([i, n]) => count(i) >= n);
  const pay = (need, cost) => { need.forEach(([i, n]) => take(i, n)); spend(cost); Sound.play('goal'); };
  const price = (need, cost) => [el('p', {}, need.length ? ['Needs ', needText(need)] : null), el('p', { class: 'price' }, money(cost))];
  const row = (icon, title, body, button) => el('div', { class: 'item' }, icon, el('div', {}, el('b', {}, title), body), el('div', { class: 'btns' }, button));
  const again = f => () => { f(); gormPanel(); };
  let list;
  if (gormTab === 'keys') list = Object.entries(DUNGEONS).map(([id, d], i) => {
    const open = S.delve.keys[id], sealed = prevOf[id] && !S.delve.beaten[prevOf[id]], recipe = COOK.find(r => r.id === d.meal);
    return row(ic(d.meal), `Level ${i + 1}: ${d.n}`, [el('p', {}, `Boss: ${FOES[d.boss].n}. Beating it teaches ${d.reward}.`), el('p', {}, open ? (sealed ? 'You have the key. The door is still sealed.' : S.delve.beaten[id] ? 'Cleared. The boss comes back after a week.' : 'You have the key. The door is open.') : ['The key costs one ', item(d.meal).n.toLowerCase(), '. Cook it with ', needText(recipe.need), '.'])],
      !open && btn('Give meal', again(() => { take(d.meal); S.delve.keys[id] = 1; Sound.play('goal'); UI.toast(`Gorm hands you the key to the ${d.n}.`, 1); }), '', !count(d.meal)));
  });
  if (gormTab === 'weapons') list = [...WEAPONS.filter(w => !w.after || S.delve.beaten[w.after]).map(w => row(ic(w.id), item(w.id).n, [el('p', {}, `${item(w.id).d} Damage ${item(w.id).dmg}.`), price(w.need, w.cost)], btn(have(w.id) ? 'Owned' : 'Buy', again(() => { if (give(w.id)) pay(w.need, w.cost); }), '', have(w.id) || !afford(w.need, w.cost) || !room(w.id)))),
    ...[['seed_glowcap', 'cave', 60], ['seed_pepper', 'cave2', 90], ['seed_starfruit', 'cave3', 300]].filter(([, a]) => S.delve.beaten[a]).map(([id, , c]) => row(ic(id), item(id).n, [el('p', {}, item(id).d), price([], c)], btn('Buy', again(() => { if (give(id)) pay([], c); }), '', S.gold < c || !room(id))))];
  if (gormTab === 'forge') { const owned = WEAPONS.filter(w => have(w.id)); list = owned.length ? owned.map(w => { const lv = S.hero.forge[w.id] || 0, next = FORGE[lv]; return row(ic(w.id), `${item(w.id).n}${lv ? ' +' + lv : ''}`, next ? [el('p', {}, `Upgrade to +${lv + 1}: 15% more damage.`), price(next.need, next.cost)] : el('p', {}, 'As sharp as it will ever be.'), next && btn('Upgrade', again(() => { pay(next.need, next.cost); S.hero.forge[w.id] = lv + 1; }), '', !afford(next.need, next.cost))); }) : [el('p', {}, 'Bring me a weapon and I will make it better.')]; }
  if (gormTab === 'armor') list = Object.entries(ARMORS).map(([id, a]) => { const own = S.hero.armors.includes(id), on = S.hero.armor === id; return row(ic(id), a.n, [el('p', {}, a.d), !own && price(a.need, a.cost)], own ? btn(on ? 'Wearing' : 'Wear', again(() => { S.hero.armor = id; }), '', on) : btn('Make', again(() => { pay(a.need, a.cost); S.hero.armors.push(id); S.hero.armor = id; }), '', !afford(a.need, a.cost))); });
  const lv = heroLevel();
  UI.panel('gorm', [el('div', { class: 'head' }, el('h2', {}, 'Gorm'), btn('Close', UI.close, 'alt')),
    el('p', {}, 'Keys for good cooking, steel for good coin. I do love a hot meal.'),
    el('p', {}, `You are level ${lv}. ${lv < MAX_LEVEL ? `${XP_AT(lv + 1) - S.hero.xp} experience to the next.` : 'There is nothing left to teach you.'}`),
    el('div', { class: 'tabs' }, [['keys', 'Dungeons'], ['weapons', 'Weapons'], ['forge', 'Upgrade'], ['armor', 'Armor']].map(([id, n]) => btn(n, () => { gormTab = id; gormPanel(); }, gormTab === id ? '' : 'alt', false, { 'aria-pressed': String(gormTab === id) }))),
    el('div', { class: 'list' }, list)]);
}

// ---------- the home gym ----------
const GYM = [{ k: 'str', n: 'Strength', d: '+2% damage', need: [['milk', 1]] }, { k: 'agi', n: 'Agility', d: '+2% walking speed', need: [['egg', 2]] }, { k: 'vit', n: 'Vitality', d: '+4 health', need: [['bread', 2]] }];
const GYM_CAP = 8;
function gymPanel() {
  const done = S.hero.gymDay === S.day;
  UI.panel('gym', [el('div', { class: 'head' }, el('h2', {}, 'Home gym'), btn('Close', UI.close, 'alt')), el('p', {}, done ? 'You have trained today. Come back tomorrow.' : 'One workout a day. Eat well and the gain stays with you.'),
    el('div', { class: 'list' }, GYM.map(q => el('div', { class: 'item' }, ic(q.need[0][0]), el('div', {}, el('b', {}, `${q.n} ${S.hero[q.k]} of ${GYM_CAP}`), el('p', {}, `${q.d} each time.`), el('p', {}, 'Needs ', needText(q.need))), el('div', { class: 'btns' }, btn('Train', () => { q.need.forEach(([i, n]) => take(i, n)); S.hero[q.k]++; S.hero.gymDay = S.day; Sound.play('goal'); gymPanel(); }, '', done || S.hero[q.k] >= GYM_CAP || !q.need.every(([i, n]) => count(i) >= n))))))]);
}

// ---------- the ability buttons ----------
const ABILITIES = [['dash', 'Dash', 'Shift', dash, () => DASH.cool], ['slam', 'Slam', 'Q', slam, () => CD.slam], ['bolt', 'Bolt', 'R', bolt, () => CD.bolt]];
let abilShown = '';
function heroHud() {
  const box = document.getElementById('abil'), buff = S.hero.buff && S.hero.buff.day === S.day ? BUFFS[S.hero.buff.k].n : '';
  const show = ABILITIES.filter(([a]) => knows(a) && (a === 'dash' || isDungeon(S.loc) || S.loc === 'hall')), lv = heroLevel(), fighting = isDungeon(S.loc) || S.loc === 'hall';
  const sig = `${show.map(a => a[0])}|${fighting || S.hero.xp ? lv : ''}|${buff}`;
  if (sig !== abilShown) {
    abilShown = sig;
    box.replaceChildren(...(fighting || S.hero.xp ? [el('span', { class: 'lvl' }, `Lv ${lv}${buff ? ' · ' + buff : ''}`)] : buff ? [el('span', { class: 'lvl' }, buff)] : []), ...show.map(([a, n, key, run]) => el('button', { type: 'button', 'data-a': a, onpointerdown: e => { e.preventDefault(); run(); } }, n, el('small', {}, key))));
  }
  for (const [a, , , , cd] of ABILITIES) box.querySelector(`[data-a="${a}"]`)?.classList.toggle('wait', cd() > 0);
}
