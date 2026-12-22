// Over the water: the boat, Gull Island, the arms dealer and the terrorists' hideout under the hill.
// Everyone here is made up.
const BOAT_PRICE = 25000, ISLE_W = 30, ISLE_H = 22;
const onBoat = (x, y) => x >= 40 && x <= 43 && y >= 46 && y <= 48;      // the boat beside the dock at home
const ISLE = { dock: [14, 15], boat: [16, 19], door: [14, 5], stall: [7, 11] };
LOCS.island = { w: ISLE_W, h: ISLE_H, solid: new Uint8Array(ISLE_W * ISLE_H) };
const isleLand = (x, y) => ((x + .5 - 15) / 12.5) ** 2 + ((y + .5 - 11) / 8) ** 2 < 1;
const isleDock = (x, y) => (x === ISLE.dock[0] || x === ISLE.dock[1]) && y >= 17 && y <= 20;
const onStall = (x, y) => x >= ISLE.stall[0] - 1 && x <= ISLE.stall[0] + 1 && y >= ISLE.stall[1] - 1 && y <= ISLE.stall[1];
const onBunker = (x, y) => x >= ISLE.door[0] - 2 && x <= ISLE.door[0] + 3 && y >= 2 && y <= ISLE.door[1];
for (let y = 0; y < ISLE_H; y++) for (let x = 0; x < ISLE_W; x++) LOCS.island.solid[y * ISLE_W + x] = !(isleLand(x, y) || isleDock(x, y)) || onStall(x, y) || (onBunker(x, y) && !(y === ISLE.door[1] && (x === ISLE.door[0] || x === ISLE.door[0] + 1))) ? 1 : 0;

// ---------- the hideout: a level like the caves, with people who shoot back ----------
DUNGEONS.hideout = { n: 'The hideout', boss: 'warlord', reward: '', guard: 'heavy', floor: ['#5c5c52', '#686759', '#74725f', '#8a866c'], face: ['#2e3128', '#3e4234', '#535844', '#6a6f56'],
  near: ['thug', 'gunner', 'gunner', 'breacher'], far: ['gunner', 'rifleman', 'breacher', 'grenadier', 'thug'], ores: [['iron', .3, 6], ['coal', .25, 3], ['gem', .12, 5]] };
DOOR_COL.hideout = 'teal';
LOCS.hideout = { w: 56, h: 42, solid: new Uint8Array(56 * 42).fill(1) };
STONES.hideout = ['#15170f', '#2c3024', '#444a36', '#5e654a', '#828a68', '#aab08c'];
LOOT.hideout = { dash: [2000, [['gem', 3], ['iron', 15]]], slam: [3000, [['crystal', 8], ['gem', 4]]], phase: [6000, [['golemcore', 1], ['gem', 6]]] };
Object.assign(SHOTS, { rifle: [1, 0, 215, 3], burst: [3, .09, 180, 2] });
Object.assign(FOES, {
  thug:     { n: 'Masked raider', hp: 90, dmg: 24, speed: 60, sight: 130, r: 7, windup: .45, rest: .7, xp: 30, moves: ['charge'], human: '#6a4438' },
  gunner:   { n: 'Terrorist gunner', hp: 100, dmg: 20, speed: 36, sight: 170, r: 7, windup: .55, rest: 1.1, xp: 36, ai: 'shoot', moves: ['rifle'], col: '#ffd86a', human: '#56643c' },
  breacher: { n: 'Terrorist breacher', hp: 150, dmg: 18, speed: 32, sight: 140, r: 8, windup: .65, rest: 1.3, xp: 42, ai: 'shoot', moves: ['spread'], col: '#ffb060', human: '#4a4a58' },
  rifleman: { n: 'Terrorist rifleman', hp: 130, dmg: 18, speed: 30, sight: 180, r: 7, windup: .7, rest: 1.4, xp: 46, ai: 'shoot', moves: ['burst'], col: '#ffe9a0', human: '#3f5a52' },
  grenadier:{ n: 'Terrorist grenadier', hp: 120, dmg: 22, speed: 28, sight: 160, r: 7, windup: .85, rest: 1.8, xp: 48, ai: 'shoot', moves: ['ring'], col: '#9be060', human: '#6a5a30' },
  heavy:    { n: 'The Enforcer', hp: 900, dmg: 34, speed: 30, sight: 160, r: 11, windup: .7, rest: 1, xp: 240, scale: 1.6, moves: ['burst', 'charge', 'spread'], col: '#ffd86a', human: '#3a3a44', elite: 1 },
  warlord:  { n: 'The Warlord', hp: 3200, dmg: 42, speed: 30, sight: 230, r: 15, windup: .8, rest: .8, xp: 900, boss: 1, calls: 'thug', pound: 66, scale: 2, moves: ['volley', 'pound', 'burst', 'summon', 'rocks', 'ring'], col: '#ff8a5a', human: '#7a2a2a' }
});
function humanSprite(kind, f) {      // a masked figure with a weapon in hand, facing right
  const c = makeCanvas(24, 30), g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const shirt = FOES[kind].human, im = personSprites({ skin: '#c98d62', hair: '#1d1a24', style: 'short', shirt, pants: '#35352a', shoes: '#1d1a24' })[2][f ? 3 : 1];
  g.drawImage(im, 2, 0);
  g.globalCompositeOperation = 'source-atop'; R(0, 3, 24, 13, '#23202c'); R(0, 9, 24, 3, '#c98d62'); g.globalCompositeOperation = 'source-over';      // the mask, open at the eyes
  R(12, 10, 2, 1, '#2a1414'); R(6, 6, 11, 2, kind === 'warlord' ? '#c8332f' : shirt);
  if (kind === 'thug') { R(16, 21, 2, 2, '#5a3a2a'); R(18, 17, 2, 5, '#e8f0f8'); }
  else { R(11, 20, 12, 3, INK); R(12, 21, 10, 1, '#8d8794'); R(13, 23, 2, 3, INK); if (kind === 'breacher' || kind === 'heavy') R(19, 19, 4, 5, INK); if (kind === 'grenadier') R(20, 18, 4, 4, '#6aa84f'); }
  const wrap = src => ({ canvas: () => src, flip: () => { const d = makeCanvas(24, 30), q = d.getContext('2d'); q.translate(24, 0); q.scale(-1, 1); q.drawImage(src, 0, 0); return wrap(d); } });
  return wrap(c);
}

// ---------- guns and better armor, sold only on the island ----------
const GUNS = {
  pistol:  { n: 'Pistol', p: 1000, cost: 3000, dmg: 24, wait: .42, d: 'Quick and reliable.' },
  smg:     { n: 'Submachine gun', p: 3000, cost: 9000, dmg: 15, wait: .14, auto: 1, jitter: .14, d: 'Hold the button and it keeps firing.' },
  shotgun: { n: 'Shotgun', p: 4500, cost: 14000, dmg: 16, wait: .9, pellets: 6, gap: .12, life: .28, d: 'Six pellets. Deadly up close.' },
  rifle:   { n: 'Marksman rifle', p: 10000, cost: 30000, dmg: 90, wait: .75, pierce: 2, d: 'One heavy round, through two enemies.' }
};
for (const [id, w] of Object.entries(GUNS)) ITEMS[id] = { ...w, k: 'sword', kind: 'gun' };
Object.assign(ARMORS, {
  kevlar: { n: 'Flak vest', cost: 8000, need: [], cut: .55, speed: 0, isle: 1, d: 'Take 55% less damage.' },
  tactic: { n: 'Commando armor', cost: 25000, need: [], cut: .7, speed: .05, isle: 1, d: 'Take 70% less damage and walk a little faster.' }
});
Object.assign(ITEMS, { kevlar: { n: 'Flak vest', d: 'Armor.' }, tactic: { n: 'Commando armor', d: 'Armor.' } });
function gunSprite(id) {
  const s = new Sp(18, 18), M = ['#3a3848', '#6d6a80', '#b4b2c4'], W = ['#5b3a2a', '#8a5a35'];
  if (id === 'kevlar' || id === 'tactic') { const c = id === 'kevlar' ? ['#3f5236', '#5f7a4a', '#86a068'] : ['#22222c', '#3d3d4c', '#64647a']; s.rect(4, 4, 10, 12, c[1]).rect(3, 4, 4, 4, c[1]).rect(11, 4, 4, 4, c[1]).rect(7, 3, 4, 3, '#1d1a24').rect(5, 9, 3, 4, c[0]).rect(10, 9, 3, 4, c[0]).rect(5, 5, 8, 1, c[2]); }
  else if (id === 'pistol') s.rect(4, 6, 11, 4, M[1]).rect(4, 6, 11, 1, M[2]).rect(5, 10, 4, 6, W[1]).rect(9, 10, 2, 2, M[0]);
  else if (id === 'smg') s.rect(2, 6, 12, 5, M[0]).rect(2, 6, 12, 1, M[2]).rect(14, 7, 3, 2, M[1]).rect(5, 11, 3, 5, M[1]).rect(10, 11, 3, 3, M[0]).rect(1, 7, 2, 6, M[1]);
  else if (id === 'shotgun') s.rect(6, 6, 11, 2, M[2]).rect(6, 9, 11, 2, M[0]).rect(1, 7, 6, 4, W[1]).rect(1, 11, 3, 4, W[0]).rect(10, 8, 4, 3, W[1]);
  else s.rect(5, 8, 13, 2, M[1]).rect(1, 8, 6, 4, W[1]).rect(1, 12, 3, 3, W[0]).rect(7, 4, 7, 3, M[0]).rect(14, 4, 1, 3, '#8fe4ff').rect(8, 7, 1, 1, M[0]).rect(9, 10, 2, 4, M[0]);
  return s.outline().canvas();
}
function dealerPanel() {
  const have = id => S.bag.concat(S.chest).some(b => b && b[0] === id), again = f => () => { f(); dealerPanel(); };
  const row = (id, title, body, cost, button) => el('div', { class: 'item' }, ic(id), el('div', {}, el('b', {}, title), el('p', {}, body), cost ? el('p', { class: 'price' }, money(cost)) : null), el('div', { class: 'btns' }, button));
  UI.panel('dealer', [el('div', { class: 'head' }, el('h2', {}, 'Sable’s stall'), btn('Close', UI.close, 'alt')),
    el('p', {}, 'You did not get these from me. Bring armor. The people under the hill do not miss often.'),
    el('div', { class: 'list' },
      Object.entries(GUNS).map(([id, w]) => row(id, w.n, `${w.d} Damage ${w.dmg}${w.pellets ? ' a pellet' : ''}.`, w.cost, btn(have(id) ? 'Owned' : 'Buy', again(() => { if (S.gold >= w.cost && give(id)) { spend(w.cost); Sound.play('goal'); } }), '', have(id) || S.gold < w.cost))),
      Object.entries(ARMORS).filter(([, a]) => a.isle).map(([id, a]) => { const own = S.hero.armors.includes(id), on = S.hero.armor === id; return row(id, a.n, a.d, own ? 0 : a.cost, own ? btn(on ? 'Wearing' : 'Wear', again(() => { S.hero.armor = id; }), '', on) : btn('Buy', again(() => { if (S.gold < a.cost) return; spend(a.cost); S.hero.armors.push(id); S.hero.armor = id; Sound.play('goal'); }), '', S.gold < a.cost)); }))]);
}

// ---------- using things ----------
function buyBoat() {
  if (S.gold < BOAT_PRICE) { UI.toast(`For sale: ${BOAT_PRICE.toLocaleString('en-US')} gold. You have ${Math.floor(S.gold).toLocaleString('en-US')}.`); Sound.play('no'); return; }
  UI.ask(`Buy the boat for ${BOAT_PRICE.toLocaleString('en-US')} gold? Everyone on the farm can sail it.`, [['Buy it', () => { if (S.boat || S.gold < BOAT_PRICE) return; spend(BOAT_PRICE); S.boat = 1; Sound.play('goal'); UI.toast('The boat is yours. Get in to sail to Gull Island.', 1); }], ['Not now']]);
}
const boatIntent = () => S.boat ? { label: 'Sail', far: 1, run: () => travel('island') } : { label: 'Buy', far: 1, run: buyBoat };
function isleIntent(x, y) {
  if (x >= ISLE.boat[0] && x <= ISLE.boat[0] + 2 && y >= ISLE.boat[1] - 1 && y <= ISLE.boat[1] + 1) return { label: 'Sail home', far: 1, run: () => travel('boat_home') };
  if (onStall(x, y)) return { label: 'Trade', far: 1, run: () => { Sound.play('ui'); dealerPanel(); } };
  if (y >= ISLE.door[1] - 1 && y <= ISLE.door[1] && (x === ISLE.door[0] || x === ISLE.door[0] + 1)) return { label: 'Enter', far: 1, auto: 1, run: () => travel('hideout') };
  return null;
}

// ---------- pictures ----------
let isleImg = null;
function paintIsland() {
  if (isleImg) return isleImg;
  const pw = ISLE_W * 16, ph = ISLE_H * 16, c = makeCanvas(pw, ph), g = c.getContext('2d'), gr = GRASS[1], r = rng(303);
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let y = 0; y < ph; y += 2) for (let x = 0; x < pw; x += 2) {
    const d = Math.sqrt(((x / 16 - 15) / 12.5) ** 2 + ((y / 16 - 11) / 8) ** 2) + (noise(x / 22, y / 18, 61) - .5) * .12, n = noise(x / 30, y / 24, 62);
    rect(x, y, 2, 2, d < .72 ? gr[n < .45 ? 0 : n > .62 ? 2 : 1] : d < 1.02 ? (n < .5 ? '#e8cd94' : '#f1dba6') : d < 1.08 ? '#d9f4f4' : d < 1.22 ? '#5fb4c8' : n < .5 ? '#3a86ad' : '#3f90b6');
  }
  for (let i = 0; i < 260; i++) { const x = r() * pw | 0, y = r() * ph | 0; if (isleLand(x >> 4, y >> 4)) rect(x, y, 2, 1, '#fff3d0'); }
  for (let y = 17 * 16; y < 21 * 16; y += 6) { rect(ISLE.dock[0] * 16, y, 32, 6, '#8a5a35'); rect(ISLE.dock[0] * 16, y, 32, 4, '#b98148'); }
  for (const x of [ISLE.dock[0] * 16 - 2, ISLE.dock[1] * 16 + 14]) for (let y = 17 * 16; y <= 21 * 16; y += 20) rect(x, y - 4, 4, 10, '#5b3a2a');
  // the bunker in the hill
  const bx = (ISLE.door[0] - 2) * 16, by = 2 * 16, bw = 6 * 16, bh = 4 * 16;
  rect(bx - 2, by + 6, bw + 4, bh - 6, '#22201c'); rect(bx, by + 8, bw, bh - 8, '#77755f'); for (let y = by + 14; y < by + bh - 6; y += 10) rect(bx, y, bw, 1, '#5c5a48'); rect(bx - 4, by, bw + 8, 12, '#22201c'); rect(bx - 2, by + 2, bw + 4, 8, '#8f8d74'); rect(bx - 2, by + 2, bw + 4, 2, '#aaa88c');
  const dx = ISLE.door[0] * 16; rect(dx - 2, by + 30, 36, bh - 30, '#22201c'); rect(dx, by + 32, 32, bh - 32, '#07060a'); for (let i = 0; i < 32; i += 8) rect(dx + i, by + 32, 4, 4, '#f5c542');
  rect(bx + 8, by + 24, 16, 5, '#07060a'); rect(bx + bw - 24, by + 24, 16, 5, '#07060a');
  // the dealer's stall
  const sx = (ISLE.stall[0] - 1) * 16, sy = (ISLE.stall[1] - 1) * 16;
  for (const x of [sx + 1, sx + 43]) rect(x, sy - 16, 4, 40, '#5b3a2a');
  for (let i = 0; i < 6; i++) rect(sx - 2 + i * 9, sy - 22, 9, 12, i % 2 ? '#3f5236' : '#d9c49a');
  rect(sx - 2, sy + 12, 52, 18, '#2a1f1a'); rect(sx, sy + 14, 48, 14, '#8a5a3c'); rect(sx, sy + 14, 48, 3, '#c4915c');
  g.drawImage(gunSprite('pistol'), sx + 4, sy + 2); g.drawImage(gunSprite('rifle'), sx + 26, sy + 2);
  for (const [x, y, v] of [[4, 9, 0], [5, 15, 1], [10, 6, 2], [21, 6, 0], [25, 9, 1], [24, 15, 2], [20, 12, 0], [9, 16, 1]]) { const im = v < 3 ? ART.oak[v] : ART.pine[0]; g.drawImage(im, x * 16 - (im.width >> 1), y * 16 - im.height + 8); }
  return isleImg = c;
}
