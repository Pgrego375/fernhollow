// The dungeons: floors, secret rooms, sealed boss rooms, enemies and sword fighting.
const CAVE_W = 56, CAVE_H = 42, CAVE_DOOR = [28, 39];
const BOSS_ROOM = { x0: 22, x1: 34, y0: 3, y1: 13 }, BOSS_GATE = [[27, 15], [28, 15], [29, 15]];
let caveImg = null, caveOpen = null, caveGlow = [], caveFires = [], caveGates = [], caveChests = [], foes = [], bullets = [], shake = 0, hurtT = 0, sealed = false;
// moves: what an enemy does after its warning. ai: how it gets about.
const FOES = {
  spider: { n: 'Cave spider', hp: 26, dmg: 9, speed: 34, leap: 150, sight: 92, r: 7, windup: .5, rest: .9, xp: 9 },
  dusk:   { n: 'Dusk spider', hp: 40, dmg: 13, speed: 42, leap: 175, sight: 104, r: 7, windup: .42, rest: .75, xp: 13 },
  spitter:{ n: 'Venom spitter', hp: 22, dmg: 9, speed: 30, sight: 130, r: 7, windup: .6, rest: 1.3, xp: 11, ai: 'shoot', moves: ['shot'], col: '#9be060' },
  popper: { n: 'Blast mite', hp: 16, dmg: 18, speed: 68, sight: 120, r: 6, windup: .65, rest: 1, xp: 10, ai: 'boom', blast: 34, col: '#9be060' },
  tiny:   { n: 'Spiderling', hp: 10, dmg: 5, speed: 52, leap: 120, sight: 140, r: 5, windup: .35, rest: .6, xp: 2 },
  brood:  { n: 'Brood mother', hp: 260, dmg: 17, speed: 28, leap: 190, sight: 170, r: 15, windup: .75, rest: 1.1, boss: 1, calls: 'tiny', moves: ['leap', 'volley', 'leap', 'summon'], col: '#c890ff', xp: 90 },
  bat:    { n: 'Cave bat', hp: 34, dmg: 13, speed: 62, sight: 130, r: 6, windup: .45, rest: .6, xp: 14, moves: ['charge'] },
  slime:  { n: 'Mine slime', hp: 70, dmg: 16, speed: 24, leap: 130, sight: 100, r: 9, windup: .55, rest: 1, xp: 18, split: 'slimelet' },
  slimelet: { n: 'Slimelet', hp: 18, dmg: 9, speed: 44, leap: 130, sight: 150, r: 6, windup: .4, rest: .7, xp: 4 },
  squirt: { n: 'Brine slime', hp: 55, dmg: 13, speed: 22, sight: 140, r: 8, windup: .65, rest: 1.4, xp: 22, ai: 'shoot', moves: ['spread'], col: '#7fe6ff' },
  puffer: { n: 'Puffer', hp: 34, dmg: 26, speed: 72, sight: 130, r: 7, windup: .6, rest: 1, xp: 20, ai: 'boom', blast: 42, col: '#7fe6ff' },
  king:   { n: 'Slime King', hp: 640, dmg: 24, speed: 26, leap: 210, sight: 180, r: 17, windup: .7, rest: 1, boss: 1, calls: 'slimelet', pound: 48, moves: ['hop', 'ring', 'hop', 'summon', 'spread'], col: '#e8a0f8', xp: 230 },
  beetle: { n: 'Ember beetle', hp: 130, dmg: 24, speed: 38, sight: 140, r: 9, windup: .6, rest: 1, xp: 34, moves: ['charge'] },
  wisp:   { n: 'Cinder wisp', hp: 70, dmg: 20, speed: 54, sight: 150, r: 6, windup: .5, rest: 1.1, xp: 28, ai: 'shoot', moves: ['spread'], col: '#ffb030' },
  cinder: { n: 'Cinder bomb', hp: 50, dmg: 40, speed: 74, sight: 130, r: 7, windup: .6, rest: 1, xp: 26, ai: 'boom', blast: 46, col: '#ffb030' },
  totem:  { n: 'Flame totem', hp: 110, dmg: 18, speed: 0, sight: 150, r: 9, windup: .8, rest: 2, xp: 32, ai: 'turret', moves: ['ring'], col: '#ff8a3c' },
  golem:  { n: 'Stone golem', hp: 1300, dmg: 36, speed: 24, sight: 200, r: 18, windup: .95, rest: 1.1, boss: 1, pound: 62, moves: ['pound', 'rocks', 'charge', 'pound'], col: '#d8c0a8', xp: 480 },
  matron: { n: 'Old matron', hp: 240, dmg: 18, speed: 34, leap: 180, sight: 130, r: 11, windup: .6, rest: .9, xp: 70, sprite: 'dusk', scale: 1.7, moves: ['leap', 'volley'], col: '#c890ff', elite: 1 },
  ooze:   { n: 'Elder ooze', hp: 420, dmg: 24, speed: 26, leap: 170, sight: 140, r: 13, windup: .65, rest: 1, xp: 130, sprite: 'squirt', scale: 1.8, pound: 40, moves: ['hop', 'ring'], col: '#7fe6ff', elite: 1 },
  tyrant: { n: 'Beetle tyrant', hp: 700, dmg: 32, speed: 36, sight: 150, r: 14, windup: .65, rest: .9, xp: 210, sprite: 'beetle', scale: 1.7, moves: ['charge', 'rocks'], col: '#ffb030', elite: 1 },
  warden: { n: 'The Warden', hp: 2200, dmg: 40, speed: 30, leap: 220, sight: 220, r: 20, windup: .8, rest: .85, boss: 1, calls: 'wisp', pound: 66, moves: ['charge', 'ring', 'pound', 'volley', 'summon', 'rocks'], col: '#ff70c0', xp: 900, sprite: 'golem', scale: 1.15, tint: '#8a30b0' }
};
function beastSprite(kind, f, brine) {
  if (kind === 'bat') { const s = new Sp(24, 16), c = ['#2a2140', '#4f3f70', '#7a66a0']; for (const d of [-1, 1]) { const tip = f ? 3 : 11; s.line(12, 8, 12 + d * 10, tip, c[1]).line(12, 9, 12 + d * 10, tip + 1, c[1]).line(12, 10, 12 + d * 6, (tip + 10) / 2 + 1, c[2]).line(12 + d * 10, tip, 12 + d * 6, 11, c[0]); } s.ell(12, 8.5, 3.6, 4, c).px(10, 7, '#ff5a4a').px(13, 7, '#ff5a4a').px(10, 3, c[1]).px(14, 3, c[1]); return s.outline('#120c20', .6); }
  if (kind === 'slime' || kind === 'slimelet' || kind === 'king') { const k = kind === 'king' ? 2.3 : kind === 'slimelet' ? .65 : 1.15, s = new Sp(Math.ceil(20 * k), Math.ceil(17 * k)), c = kind === 'king' ? ['#7a2f9a', '#b050d0', '#e8a0f8'] : brine ? ['#1f4f8a', '#3f8fd0', '#b8e8ff'] : ['#1f7a68', '#3fbf98', '#a8ffdc'], q = f ? 1.1 : .92;
    s.ell(10 * k, 10.5 * k, 8.4 * k * q, 6 * k / q, c).rect(6 * k | 0, 8 * k | 0, Math.max(2, 2 * k | 0), Math.max(2, 3 * k | 0), '#120c20').rect(12 * k | 0, 8 * k | 0, Math.max(2, 2 * k | 0), Math.max(2, 3 * k | 0), '#120c20').rect(5 * k | 0, 6 * k | 0, 2, 2, '#ffffff');
    if (kind === 'king') s.rect(15, 2, 16, 5, '#ffd86a').rect(15, 0, 3, 3, '#ffd86a').rect(22, 0, 3, 3, '#ffd86a').rect(28, 0, 3, 3, '#ffd86a').rect(22, 3, 3, 2, '#e8554d'); return s.outline('#120c20', .6); }
  if (kind === 'beetle') { const s = new Sp(26, 20); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) s.line(8 + i * 5, 10 + d * 4, 6 + i * 6 + ((i + f) % 2), 10 + d * 9, '#3a1a1c'); s.ell(12, 10, 9, 6.5, ['#6a1f1f', '#b0402a', '#f08a48']).line(4, 10, 19, 10, '#4a1418').ell(21, 10, 3.5, 3.5, ['#2a1014', '#5a2a2a']).px(22, 8, '#ffd86a').px(22, 11, '#ffd86a').line(23, 8, 25, 6, '#f3e3c8').line(23, 12, 25, 14, '#f3e3c8'); return s.outline('#120c20', .6); }
  if (kind === 'wisp') { const s = new Sp(18, 22); s.ell(9, 13, 6, 6.5, ['#c8401f', '#ff8a2a', '#ffd060']).line(9, 2 + f * 2, 5, 9, '#ff8a2a').line(9, 2 + f * 2, 13, 9, '#ff8a2a').line(5, 4 + f, 6, 8, '#ffd060').ell(9, 14, 3, 3, ['#ffe08a', '#fff8d0']).px(7, 13, '#3a1a1c').px(11, 13, '#3a1a1c'); return s.outline('#4a1418', .6); }
  const s = new Sp(46, 46), c = ['#4a3f48', '#75666a', '#9c8a86', '#c3b0a4'], u = f ? 2 : 0;
  s.ell(9, 26 + u, 7, 8, c).ell(37, 28 - u, 7, 8, c).rect(12, 34, 9, 10 - u, c[1]).rect(26, 34 + u, 9, 10 - u, c[1]).ell(23, 25, 14, 13, c).ell(23, 11, 9, 8, c).rect(18, 9, 3, 3, '#ffb84a').rect(26, 9, 3, 3, '#ffb84a').ell(23, 26, 5, 5, ['#a8281f', '#ff8a2a', '#ffe08a']).line(14, 18, 19, 24, '#ff8a2a').line(32, 32, 28, 28, '#ff8a2a');
  return s.outline('#120c20', .6);
}

function spiderSprite(kind, f) {
  const big = kind === 'brood', c = { spider: ['#3a2c52', '#684c88', '#9370b5', '#cbaae0'], dusk: ['#5a2836', '#953f4c', '#cf6258', '#f79a72'], tiny: ['#4a4560', '#6f688a', '#9a92b3', '#c9c2da'], brood: ['#231a38', '#3b2a55', '#5d4080', '#8c66ae'], spitter: ['#22401f', '#3f6e2c', '#6aa83c', '#b4e070'] }[kind];
  const s = new Sp(big ? 54 : kind === 'tiny' ? 18 : 26, big ? 40 : kind === 'tiny' ? 14 : 20), cx = s.w / 2, cy = s.h / 2, u = big ? 2.1 : kind === 'tiny' ? .68 : 1;
  for (const d of [-1, 1]) for (let i = 0; i < 4; i++) {
    const lift = (i + f) % 2 ? -1.6 * u : .4 * u, a = [-4.2, -1.5, 1.4, 4][i] * u, kx = cx + a * 1.45 + (i < 2 ? -1 : 1) * 1.4 * u, ky = cy + d * 6 * u + (d < 0 ? 0 : 1) + lift * .5, tx = cx + a * 1.95 + (i < 2 ? -1.6 : 1.6) * u, ty = cy + d * 8.6 * u + lift;
    s.line(cx + a * .6, cy + d * 2 * u, kx, ky, c[1]).line(kx, ky, tx, ty, c[2]); if (big) s.line(cx + a * .6 + 1, cy + d * 2 * u, kx + 1, ky, c[1]).line(kx + 1, ky, tx + 1, ty, c[1]);
  }
  s.ell(cx - 3.4 * u, cy, 5.8 * u, 5 * u, c).ell(cx + 3.8 * u, cy, 3.3 * u, 3 * u, c);
  const ex = Math.round(cx + 5.2 * u), ey = Math.round(cy);
  if (big) { s.rect(ex, ey - 4, 2, 2, '#ff5a4a').rect(ex, ey + 2, 2, 2, '#ff5a4a').rect(ex + 2, ey - 2, 2, 1, '#ffb84a').rect(ex + 2, ey + 1, 2, 1, '#ffb84a').rect(ex + 3, ey - 4, 3, 1, '#f3e3c8').rect(ex + 3, ey + 3, 3, 1, '#f3e3c8'); for (const [x, y] of [[-14, -3], [-10, -5], [-10, 3], [-6, -1], [-13, 1]]) s.ell(cx + x + 2, cy + y + .5, 1.7, 1.7, ['#e8703a', '#ffb84a']); }
  else { s.px(ex, ey - 2, '#ff5a4a').px(ex, ey + 1, '#ff5a4a'); if (kind !== 'tiny') s.px(ex + 1, ey - 1, '#ffb84a').px(ex + 1, ey, '#ffb84a').dots(c[3], cx - 6, cy - 1, cx - 4, cy - 2, cx - 4, cy + 1); }
  return s.outline('#120c20', .6);
}
function bombSprite(kind, f) {      // round, angry and about to burst
  const c = { popper: ['#2f5a22', '#5c9c34', '#a8e060'], puffer: ['#1c4a6a', '#2f86a8', '#8fe0f0'], cinder: ['#6a1f10', '#c0441c', '#ffa040'] }[kind], s = new Sp(18, 18), u = f ? 1 : 0;
  for (const [a, b] of [[9, 1], [2, 5], [16, 5], [1, 11], [17, 11]]) s.line(9, 10, a, b, c[0]);
  s.ell(9, 10, 6 + u * .6, 6, c).rect(5, 8, 3, 2, '#fff6c8').rect(11, 8, 3, 2, '#fff6c8').px(7, 9, INK).px(11, 9, INK).line(6, 13, 12, 13, '#2a1414');
  s.line(5, 15, 4 + u * 2, 17, c[0]).line(13, 15, 14 - u * 2, 17, c[0]);
  return s.outline('#120c20', .6);
}
function totemSprite(kind, f) {
  const s = new Sp(20, 30); s.stamp(boulder(16, 12, 4, STONES.cave3), 2, 17).stamp(boulder(14, 11, 9, STONES.cave3), 3, 9).stamp(boulder(16, 12, 2, STONES.cave3), 2, 0);
  const eye = f ? '#fff2b0' : '#ffa21e'; s.rect(6, 5, 3, 3, eye).rect(11, 5, 3, 3, eye).rect(7, 14, 6, 2, '#f4561a').rect(8, 23, 4, 2, '#f4561a');
  return s.outline('#120c20', .6);
}
function foeSprite(kind, f) {
  if (FOES[kind].human) return humanSprite(kind, f);
  if (['spider', 'dusk', 'tiny', 'brood', 'spitter'].includes(kind)) return spiderSprite(kind, f);
  if (['popper', 'puffer', 'cinder'].includes(kind)) return bombSprite(kind, f);
  if (kind === 'totem') return totemSprite(kind, f);
  return beastSprite(kind === 'squirt' ? 'slime' : kind, f, kind === 'squirt');
}
function flash(img) { const c = makeCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); return c; }
function buildCaveArt() {
  ART.foes = {}; for (const k in FOES) {
    const F = FOES[k], a = [0, 1].map(f => foeSprite(F.sprite || k, f)), shape = s => {
      const im = s.canvas(); if (!F.scale) return im;
      const c = makeCanvas(Math.round(im.width * F.scale), Math.round(im.height * F.scale)), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, c.width, c.height);
      if (F.tint) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .45; g.fillStyle = F.tint; g.fillRect(0, 0, c.width, c.height); }
      return c;
    };
    ART.foes[k] = [a.map(shape), a.map(s => shape(s.flip()))]; ART.foes[k + '!'] = ART.foes[k].map(l => l.map(flash));
  }
  const s = new Sp(98, 46), r = rng(9);
  s.blob([[16, 34, 15], [30, 20, 17], [49, 15, 17], [68, 20, 17], [82, 34, 15], [49, 32, 20]], ['#4a4560', '#6d6880', '#918c9f', '#bdb9c4'], 5, .3);
  for (let y = 0; y < 46; y++) for (let x = 0; x < 98; x++) if (s.get(x, y) && r() < .02) s.rect(x, y, 3, 1, '#4a4560');
  for (let y = 14; y < 46; y++) for (let x = 30; x < 68; x++) { const u = (x - 48.5) / 15, v = (y - 32) / 16; if (u * u + (y < 32 ? v * v : 0) < 1) s.px(x, y, u * u + (y < 32 ? v * v : 0) > .78 ? '#2f2745' : '#140e22'); }
  s.rect(32, 14, 3, 32, WOOD[1]).rect(32, 14, 1, 32, WOOD[3]).rect(63, 14, 3, 32, WOOD[1]).rect(63, 14, 1, 32, WOOD[3]).rect(29, 11, 40, 5, WOOD[2]).rect(29, 11, 40, 1, WOOD[3]).rect(29, 15, 40, 1, WOOD[0]);
  s.line(35, 17, 44, 17, '#d9d2e6').line(35, 26, 44, 17, '#d9d2e6').line(35, 17, 40, 22, '#d9d2e6').line(35, 21, 39, 17, '#d9d2e6');
  for (const [x, y, w] of [[18, 26, 7], [74, 22, 8], [48, 6, 9]]) s.rect(x, y, w, 2, '#74a35c').rect(x + 1, y - 1, w - 3, 1, '#9acb70');
  ART.caveMouth = s.outline().canvas();
  const w = new Sp(18, 18); for (const [a, b] of [[1, 1], [16, 2], [2, 16], [16, 15], [9, 0], [9, 17], [0, 9], [17, 9]]) w.line(9, 9, a, b, '#cfc8de'); for (const q of [3, 5, 7]) for (let i = 0; i < 8; i++) { const A = i / 8 * 6.283, B = (i + 1) / 8 * 6.283; w.line(9 + Math.cos(A) * q, 9 + Math.sin(A) * q, 9 + Math.cos(B) * q, 9 + Math.sin(B) * q, q === 5 ? '#ffffff' : '#b8b0cc'); } ART.web = w.canvas();
  const v = new Sp(24, 34), R = ROCK; v.rect(1, 14, 22, 18, R[1]); for (let y = 15; y < 32; y += 4) for (let x = 1 + (y >> 2) % 2 * 3; x < 23; x += 6) v.rect(x, y, Math.min(5, 23 - x), 3, R[2]).rect(x, y, Math.min(5, 23 - x), 1, R[3]);
  ART.well = (() => { const s = new Sp(36, 42); s.ell(18, 32, 14, 8.5, R); s.rect(4, 24, 28, 8, R[1]); for (let y = 25; y < 38; y += 4) for (let x = 5 + (y >> 2) % 2 * 3; x < 31; x += 7) if (s.get(x + 5, y + 3)) s.rect(x, y, 6, 3, R[2]).rect(x, y, 6, 1, R[3]); s.ell(18, 24, 14, 5.5, [R[2], R[3]]).ell(18, 24, 10.5, 3.6, ['#2f7fae', '#4ba4c8', '#8fd6e6']); s.rect(4, 8, 3, 17, WOOD[2]).rect(29, 8, 3, 17, WOOD[1]).rect(6, 12, 24, 2, WOOD[3]).rect(17, 13, 1, 6, '#e3bd85').rect(14, 17, 7, 5, WOOD[1]).rect(14, 17, 7, 1, '#8c94a8'); for (let i = 0; i < 6; i++) s.rect(5 - i + 3, 3 + i, 20 + i * 2, 1, i % 3 === 2 ? '#a84448' : '#cc6455'); s.rect(1, 9, 34, 2, '#7d2f3c'); return s.outline().canvas(); })();
}

// ---------- layout ----------
// The main floor is in the middle, the boss room at the top, and the secret rooms out in the side margins.
const SECRETS = [{ gate: 'dash', x0: 2, x1: 7, room: 1, side: -1 }, { gate: 'slam', x0: 48, x1: 53, room: 2, side: 1 }, { gate: 'phase', x0: 2, x1: 7, room: 4, side: -1 }];
const LOOT = {
  cave:  { dash: [300, [['iron', 9], ['seed_glowcap', 5]]], slam: [500, [['crystal', 4], ['gem', 2]]], phase: [900, [['ember', 8], ['seed_starfruit', 3]]] },
  cave2: { dash: [400, [['slimegel', 8], ['seed_glowcap', 6]]], slam: [700, [['crystal', 6], ['iron', 12]]], phase: [1300, [['gem', 3], ['seed_starfruit', 4]]] },
  cave3: { dash: [600, [['ember', 6], ['seed_pepper', 6]]], slam: [900, [['gem', 4], ['iron', 24]]], phase: [2000, [['golemcore', 1], ['seed_starfruit', 5]]] }
};
function carveCave(day, lair) {
  const r = rng(day * 7919 + 13), open = new Uint8Array(CAVE_W * CAVE_H), set = (x, y, v = 1) => { open[y * CAVE_W + x] = v; }, box = (x0, x1, y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y); };
  if (lair) { box(BOSS_ROOM.x0, BOSS_ROOM.x1, 25, 35); box(27, 29, 35, CAVE_DOOR[1]); return { open, rooms: [[28, 30]], r, gates: [], chests: [] }; }
  const dig = (cx, cy, rx, ry) => { for (let y = 17; y < CAVE_H - 2; y++) for (let x = 10; x <= 45; x++) { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (q < 1 - (hash(x, y, day) - .5) * .35) set(x, y); } };
  const j = n => Math.round((r() - .5) * 2 * n), rooms = [[28, 36, 4, 3], [17 + j(1), 31, 5, 3.4], [39 + j(1), 30 + j(1), 5, 3.6], [28 + j(2), 25 + j(1), 4.6, 3], [16 + j(1), 20, 4.4, 3], [40 + j(1), 20 + j(1), 4.2, 3.2]];
  rooms.forEach(q => dig(...q)); const walk = (a, b) => { let [x, y] = a; const [X, Y] = b; while (Math.hypot(X - x, Y - y) > 1) { const d = Math.hypot(X - x, Y - y); x += (X - x) / d * .7 + (r() - .5) * .8; y += (Y - y) / d * .7 + (r() - .5) * .8; dig(x, y, 1.7, 1.6); } };
  const W = (a, b) => walk(rooms[a], rooms[b]); W(0, 1); W(0, 2); W(1, 3); W(2, 3); W(r() < .5 ? 1 : 3, 4); W(r() < .5 ? 2 : 3, 5); walk(rooms[3], [28, 19]);
  box(27, 29, 35, CAVE_DOOR[1]); box(27, 29, BOSS_ROOM.y1 + 1, 19); box(BOSS_ROOM.x0, BOSS_ROOM.x1, BOSS_ROOM.y0, BOSS_ROOM.y1);
  const gates = [], chests = [];
  for (const s of SECRETS) {
    const [rx, ry] = rooms[s.room].map(Math.round), gx = s.side < 0 ? 8 : 47;
    box(s.x0, s.x1, ry - 2, ry + 2); box(Math.min(gx, rx), Math.max(gx, rx), ry, ry + 1);
    gates.push({ gate: s.gate, tiles: [[gx, ry], [gx, ry + 1]] }); chests.push({ gate: s.gate, x: s.side < 0 ? s.x0 + 1 : s.x1 - 1, y: ry });
  }
  return { open, rooms, r, gates, chests };
}
const brokenKey = () => S.loc;
const gateShut = g => !(g.gate === 'slam' && S.delve.broken[brokenKey()]);
function enterCave(id = 'cave') {   // builds today's level; ore already mined and foes already beaten stay gone
  const D = DUNGEONS[id], level = Object.keys(DUNGEONS).indexOf(id), lair = !!D.lair, { open, rooms, r, gates, chests } = carveCave(S.day + level * 1000, lair), L = LOCS[id], floor = S[id];
  caveOpen = open; caveGates = gates; caveChests = chests; bullets = []; L.solid = open.map(v => v ? 0 : 1); L.solid[(CAVE_DOOR[1] + 1) * CAVE_W + CAVE_DOOR[0]] = 1;
  for (const g of gates) if (gateShut(g)) for (const [x, y] of g.tiles) L.solid[y * CAVE_W + x] = 1;
  for (const c of chests) L.solid[c.y * CAVE_W + c.x] = 1;
  // ore and webs on the main floor, never cutting a room off
  const main = (x, y) => open[y * CAVE_W + x] && x >= 10 && x <= 45 && y >= 17, obj = {}, start = CAVE_DOOR[1] * CAVE_W + CAVE_DOOR[0];
  const reached = () => { const s = new Set([start]), q = [...s]; for (const c of q) for (const n of [c + 1, c - 1, c + CAVE_W, c - CAVE_W]) { const x = n % CAVE_W, y = n / CAVE_W | 0; if (open[n] && x >= 10 && x <= 45 && !s.has(n) && !obj[x + ',' + y]) { s.add(n); q.push(n); } } return s; };
  const fine = () => { const s = reached(); return rooms.every(([x, y]) => s.has(Math.round(y) * CAVE_W + Math.round(x))) && s.has(19 * CAVE_W + 28); };
  const list = []; for (let y = 17; y < CAVE_H - 2; y++) for (let x = 10; x <= 45; x++) if (main(x, y) && !(Math.abs(x - 28) < 4 && y > 32) && !(Math.abs(x - 28) < 3 && y < 20)) list.push([x, y]);
  if (!lair) for (let i = 0; i < 500 && Object.keys(obj).length < 24; i++) {
    const [x, y] = list[r() * list.length | 0], k = K(x, y), wall = !open[y * CAVE_W + x + 1] || !open[y * CAVE_W + x - 1] || !open[(y - 1) * CAVE_W + x]; if (obj[k] || (!wall && r() < .75)) continue;
    let q = r(); const ore = D.ores.find(([, share]) => (q -= share) < 0); obj[k] = ore ? { t: ore[0], hp: ore[2] } : { t: 'web' }; if (!fine()) delete obj[k];
  }
  if (!lair) for (const c of chests) for (const [dx, dy, t, hp] of [[0, -2, 'crystal', 6], [c.x < 20 ? 3 : -3, 2, 'gem', 5]]) obj[K(c.x + dx, c.y + dy)] = { t, hp };
  if (floor.day !== S.day) { floor.day = S.day; floor.dead = []; floor.obj = obj; }
  foes = [];
  const add = (n, type, x, y) => { if (floor.dead.includes(n)) return; const F = FOES[type]; foes.push({ id: n, type, x: x * 16 + 8, y: y * 16 + 8, hx: x * 16 + 8, hy: y * 16 + 8, hp: F.hp, st: 'idle', t: rnd(.5, 2), vx: 0, vy: 0, anim: 0, f: 0, hit: 0, m: 0, aim: 0 }); };
  if (!lair) {
    const can = reached(), spots = list.filter(([x, y]) => can.has(y * CAVE_W + x) && !obj[K(x, y)] && !(Math.abs(x - 28) < 6 && y > 30)), taken = new Set(); let n = 0;
    rooms.forEach(([cx, cy], i) => {
      if (!i) return; const count = i < 3 ? 2 : 2 + (r() < .5);
      for (let k = 0; k < count; k++) {
        const kinds = i > 2 ? D.far : D.near, type = kinds[(r() * kinds.length) | 0], x = cx + (r() - .5) * 5, y = cy + (r() - .5) * 3;
        const spot = spots.filter(q => !taken.has(q)).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0];
        if (spot) { taken.add(spot); add(n, type, ...spot); } n++;
      }
    });
    const guard = chests.find(c => c.gate === 'phase'); add(60, D.guard, guard.x + 2, guard.y);
  }
  if (!floor.brood || S.day - floor.brood >= 7) add(50, D.boss, 28, lair ? 28 : 7);
  sealed = !lair && foes.some(f => f.id < 50); setGate();
  paintCave(open, D); if (S.hp === undefined) S.hp = maxHp();
}
function setGate() { const L = LOCS[S.loc]; if (!DUNGEONS[S.loc].lair) for (const [x, y] of BOSS_GATE) L.solid[y * CAVE_W + x] = sealed ? 1 : 0; }
const enemiesLeft = () => foes.filter(f => f.id < 50).length;
function updateSeal() {
  const shut = !DUNGEONS[S.loc].lair && enemiesLeft() > 0; if (shut === sealed) return; sealed = shut; setGate();
  if (!shut) { Sound.play('fall'); shake = .3; puff(28 * 16 + 8, 15 * 16 + 8, ROCK, 30, 60); UI.toast(foes.some(f => f.id === 50) ? 'The boss gate grinds open.' : 'The gate opens on an empty lair. The boss comes back after a week.', 1); }
}
function openChest(c) {
  const id = S.loc + '-' + c.gate; if (S.delve.chests[id]) return;
  const [gold, items] = LOOT[S.loc][c.gate]; if (items.some(([i]) => !room(i)) || S.bag.filter(s => !s).length < items.length) { UI.toast('Make some room in your bag first.'); Sound.play('no'); return; }
  S.delve.chests[id] = 1; for (const [i, n] of items) give(i, n); pay(gold); Sound.play('goal'); puff(c.x * 16 + 8, c.y * 16 + 4, ['#ffd86a', '#fff6c8'], 24, 50);
  UI.toast(`In the chest: ${gold} gold, ${items.map(([i, n]) => `${n} ${item(i).n.toLowerCase()}`).join(', ')}.`, 1);
}
let caveGate = null, chestArt = null;
function chestSprite(open) {
  const s = new Sp(20, 18); s.rect(2, 7, 16, 10, '#8a5a3c').rect(2, 7, 16, 2, '#c4915c').rect(3, 12, 14, 1, '#5c3a28').rect(4, 7, 2, 10, '#d9a441').rect(14, 7, 2, 10, '#d9a441');
  if (open) s.rect(2, 1, 16, 4, '#5c3a28').rect(3, 6, 14, 3, '#2a1a14').dots('#ffd86a', 6, 8, 9, 7, 12, 8); else s.rect(2, 3, 16, 5, '#a86e44').rect(3, 2, 14, 2, '#c4915c').rect(4, 2, 2, 6, '#ffd86a').rect(14, 2, 2, 6, '#ffd86a').rect(8, 7, 4, 4, '#ffd86a').rect(9, 9, 2, 2, '#5c3a28');
  return s.outline().canvas();
}

function paintCave(open, D) {
  const theme = S.loc, pw = CAVE_W * 16, ph = CAVE_H * 16, c = makeCanvas(pw, ph), g = c.getContext('2d'), im = g.createImageData(pw, ph), buf = new Uint32Array(im.data.buffer), u32 = h => { const q = rgb(h); return (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; };
  const fl = D.floor.map(u32), dark = u32(STONES[theme][0]), O = (x, y) => x < 0 || y < 0 || x >= CAVE_W || y >= CAVE_H ? 0 : open[y * CAVE_W + x];
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    const tx = x >> 4, ty = y >> 4, h = hash(x, y, 4);
    if (!O(tx, ty)) { buf[y * pw + x] = dark; continue; }
    const n = noise(x / 26, y / 20, 5); let l = n < .46 ? 0 : n < .72 ? 1 : 2; if (h > .992) l = 3; if (h < .012) l = 0; buf[y * pw + x] = fl[l];
  }
  g.putImageData(im, 0, 0); caveGlow = []; caveFires = []; chestArt ||= [chestSprite(false), chestSprite(true)];
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const B = D.lair ? { ...BOSS_ROOM, y0: 25, y1: 35 } : BOSS_ROOM;      // the boss room is paved
  for (let y = B.y0; y <= B.y1; y++) for (let x = B.x0; x <= B.x1; x++) { const X = x * 16, Y = y * 16; R(X, Y, 16, 16, D.floor[(x + y) % 2]); R(X, Y, 16, 1, D.floor[3]); R(X, Y, 1, 16, D.floor[2]); R(X, Y + 15, 16, 1, D.face[0]); R(X + 15, Y, 1, 16, D.face[1]); }
  for (let y = 17; y < CAVE_H - 2; y++) for (let x = 2; x < CAVE_W - 2; x++) {      // cracks, pebbles and mushrooms on the floor
    if (!O(x, y)) continue; const h = hash(x, y, S.day), X = x * 16, Y = y * 16, byWall = !O(x - 1, y) || !O(x + 1, y) || !O(x, y - 1) || !O(x, y + 1);
    if (h > .94) { let a = X + 2, b = Y + 4 + (h * 997 % 8 | 0); for (let i = 0; i < 12; i++) { R(a, b, 2, 1, D.face[0]); R(a, b + 1, 2, 1, D.floor[3]); a += 1; b += Math.round(hash(i, x, y) * 2 - 1); } }
    if (byWall && h < .4) putStone(g, theme, 'bit', x + y, X + 3 + h * 24, Y + 8 + h * 18);
    if (byWall && h > .88 && h < .93 && y < 37) { for (const [a, b, s] of [[3, 11, 3], [9, 13, 2], [6, 7, 2]]) { R(X + a + s - 1, Y + b - 1, 2, s + 1, '#d9f4ea'); R(X + a - 1, Y + b - s, s * 2 + 2, 2, '#10242c'); R(X + a, Y + b - s, s * 2, 2, '#35c4b4'); R(X + a + 1, Y + b - s - 1, s * 2 - 2, 1, '#a8fff0'); } caveGlow.push([X + 8, Y + 8, 40, '#3fb8b0']); }
    if (theme === 'cave3' && byWall && O(x, y + 1) && h > .55 && h < .61 && y < 37) { caveFires.push([X + 8, Y + 13]); putStone(g, theme, 'small', 1, X + 2, Y + 16); putStone(g, theme, 'small', 3, X + 14, Y + 16); }
  }
  for (let y = 0; y < ph; y += 1) for (let x = 0; x < pw; x += 16) { const tx = x >> 4, ty = y >> 4; if (O(tx, ty) && !O(tx, ty - 1) && (y & 15) < 9) { g.fillStyle = `rgba(10,4,18,${.45 - (y & 15) * .045})`; g.fillRect(x, y, 16, 1); } }      // shadow at the foot of the walls
  pileWalls(g, theme, CAVE_W, CAVE_H, O, () => false, S.day);
  const col = DOOR_COL[theme];
  for (const gt of caveGates) for (const [x, y] of gt.tiles) {      // what bars the way to a secret room
    const X = x * 16, Y = y * 16;
    if (gt.gate === 'dash' && y === gt.tiles[0][1]) for (let q = -5; q < gt.tiles.length * 16 + 5; q++) {      // a ragged split across the passage
      const end = Math.min(1, Math.min(q + 6, gt.tiles.length * 16 + 6 - q) / 10), jag = s => Math.round((noise(q / 6, s * 9, 2) - .5) * 7 + (noise(q / 2.5, s * 5, 8) - .5) * 3), a = X + 8 - Math.round(6 * end) + jag(1), b = X + 8 + Math.round(6 * end) + jag(2);
      R(a - 2, Y + q, 2, 1, D.floor[3]); R(a, Y + q, b - a, 1, '#05030a'); R(a, Y + q, 2, 1, D.face[1]); R(b - 3, Y + q, 3, 1, D.face[(q + jag(3)) % 7 < 2 ? 3 : 2]); R(b, Y + q, 1, 1, D.floor[3]); R(b + 1, Y + q, 2, 1, D.face[0]);
    }
    if (gt.gate === 'phase') { R(X, Y, 16, 16, '#2a1418'); for (let i = 0; i < 9; i++) R(X + (hash(i, x, y) * 14 | 0), Y + (hash(y, i) * 15 | 0), 3, 1, i % 3 ? '#e8601c' : '#ffb838'); }
    if (gt.gate === 'slam') { if (gateShut(gt)) { putStone(g, 'brittle', 'big', y, X + 8, Y + 18); for (const [a, b, w, h] of [[7, -2, 2, 6], [5, 3, 4, 2], [5, 4, 2, 6], [6, 9, 6, 2], [10, 10, 2, 6]]) R(X + a, Y + b, w, h, '#140a08'); } else for (let i = 0; i < 3; i++) putStone(g, 'brittle', 'bit', i + y, X + 3 + i * 5, Y + 8 + hash(i, y) * 8); }
  }
  for (let y = 3; y < CAVE_H - 2; y++) for (let x = 2; x < CAVE_W - 2; x++) if (theme !== 'hideout' && !O(x, y) && O(x, y + 1) && hash(x, y, S.day) > .84) { g.drawImage(crystals(col), x * 16 - 2, y * 16 - 4); caveGlow.push([x * 16 + 8, y * 16 + 10, 34, CRYSTALS[col][2]]); }
  const [dx, dy] = CAVE_DOOR; for (let i = 0; i < 5; i++) { R(dx * 16 - 6, dy * 16 + 1 + i * 3, 28, 3, ['#8a789c', '#a899b8', '#c5b8d0', '#e0d6e6', '#fff6e0'][i]); R(dx * 16 - 6, dy * 16 + 3 + i * 3, 28, 1, '#57496b'); }
  putStone(g, theme, 'mid', 1, dx * 16 - 14, dy * 16 + 17); putStone(g, theme, 'mid', 2, dx * 16 + 30, dy * 16 + 17);
  caveGlow.push([dx * 16 + 8, dy * 16 + 14, 70, '#ffe6b8']); caveImg = c;
}

// ---------- fighting ----------
const SWING_WAIT = .75;      // seconds between sword swings
const SLASH = { t: 1, ang: 0, hit: null, cool: 0 };
const swordHeld = () => { const h = held(); return h && item(h).k === 'sword' ? item(h) : null; };
function slash(ax, ay) {
  const w = swordHeld(); if (!w || SLASH.cool > 0 || P.tool || downed > 0) return; let aim = null, best = 46;
  if (w.kind) best = 170;
  if (ax === undefined) { for (const f of foes) { const d = Math.hypot(f.x - P.x, f.y - P.y + 6); if (d < best + FOES[f.type].r) { best = d; aim = f; } } if (aim) { ax = aim.x; ay = aim.y; } else { ax = P.x + DIR[P.dir][0] * 20; ay = P.y - 6 + DIR[P.dir][1] * 20; } }
  faceTo(ax, ay + 6); SLASH.t = 0; SLASH.cool = (w.wait || SWING_WAIT) / hasteMul(); SLASH.ang = Math.atan2(ay - (P.y - 7), ax - P.x); SLASH.hit = new Set(); if (w.kind) looseWeapon(held(), SLASH.ang); else { Sound.play('slash'); if (inArena()) sendBlow(SLASH.ang, w.arc || 1.35, w.reach || 27, Math.round(w.dmg * damageMul(held())), w.venom ? { venom: w.venom } : null); }
}
function foeLoot(type) {      // what the person who struck the last blow gets
  const coins = (lo, extra) => { const c = lo + Math.random() * extra | 0; S.gold += c; S.stats.earned += c; };
  gainXp(FOES[type].xp);
  if (type === 'warden') { give('golemcore', 2); give('gem', 5); give('crystal', 10); pay(4000); UI.toast('The Warden falls. Its hoard held 4,000 gold.', 1); }
  else if (type === 'brood') { give('fang'); give('silk', 6); give('febar', 2); pay(400); UI.toast('The brood mother is beaten. You found 400 gold in her nest.', 1); }
  else if (type === 'king') { give('slimecore'); give('slimegel', 8); give('crystal', 3); pay(900); UI.toast('The Slime King bursts, leaving 900 gold behind.', 1); }
  else if (type === 'golem') { give('golemcore'); give('ember', 8); give('crystal', 5); pay(2000); UI.toast('The golem falls apart. There was 2,000 gold inside.', 1); }
  else if (type === 'spider' || type === 'dusk') { if (Math.random() < .6) give('silk', type === 'dusk' ? 2 : 1); coins(6, 12); }
  else if (type === 'spitter' || type === 'popper') { if (Math.random() < .75) give('venom'); coins(8, 12); }
  else if (type === 'matron') { give('silk', 4); coins(80, 40); }
  else if (type === 'ooze') { give('slimegel', 4); give('crystal', 2); coins(160, 60); }
  else if (type === 'tyrant') { give('ember', 5); give('gem', 1); coins(300, 100); }
  else if (type === 'bat' || type === 'puffer') coins(12, 16);
  else if (type === 'slime' || type === 'squirt') { give('slimegel', 1 + (Math.random() * 2 | 0)); coins(10, 16); }
  else if (type === 'warlord') { give('gem', 10); give('golemcore', 2); pay(8000); UI.toast('The Warlord is down. There was 8,000 gold in the strongroom.', 1); }
  else if (type === 'heavy') { give('gem', 3); coins(900, 300); }
  else if (FOES[type].human) coins(70, 70);
  else if (['beetle', 'wisp', 'cinder', 'totem'].includes(type)) { if (Math.random() < .8) give('ember'); coins(18, 26); }
  if (FOES[type].boss) { Sound.play('goal'); shake = .5; }
  checkGoal();
}
function hurtFoe(f, dmg, ang, by, eff) {
  if (by === undefined && Co.on && Co.foeOwner() !== Co.me) { fx.push({ num: String(dmg), x: f.x - 4, y: f.y - 16, vx: 0, vy: -22, g: 0, life: .7, t: 0 }); puff(f.x, f.y, ['#8fd06a', '#c7f08a'], 5); Sound.play('squish'); Co.sendHit(f, dmg, ang, eff); return; }
  const F = FOES[f.type]; afflict(f, eff, by); f.hp -= dmg; f.hit = .14; const k = F.boss || F.elite ? 40 : F.ai === 'turret' ? 0 : 150; f.vx = Math.cos(ang) * k; f.vy = Math.sin(ang) * k; f.kb = .16; if (f.st === 'idle' || (f.st === 'wind' && !F.boss && !F.elite && F.ai !== 'boom')) { f.st = 'chase'; f.t = .3; }
  fx.push({ num: String(dmg), x: f.x - 4, y: f.y - 16, vx: 0, vy: -22, g: 0, life: .7, t: 0 }); puff(f.x, f.y, F.human ? ['#ffffff', '#ffd86a'] : ['#8fd06a', '#c7f08a'], 5); Sound.play(F.human ? 'mine' : 'squish');
  if (f.hp > 0) return;
  foes.splice(foes.indexOf(f), 1); puff(f.x, f.y, F.human ? ['#d8c49a', '#8d8794', '#ffffff'] : ['#8fd06a', '#5a3f7a', '#c7f08a'], F.boss ? 50 : 16, 48); if (f.id < 900) dun().dead.push(f.id);
  if (F.split) for (let i = 0; i < 2; i++) spawn(F.split, f.x + (i ? 9 : -9), f.y, f);
  if (F.boss) {
    const first = !S.delve.beaten[S.loc]; dun().brood = S.day; S.delve.beaten[S.loc] = 1;
    if (f.type === 'brood') { S.stats.brood++; if (!S.key) { S.key = 1; UI.toast('She also dropped a heavy iron key. It fits the gate on the hill.', 1); } }
    if (first) abilityNews(S.loc);
  } else if (f.type !== 'tiny' && f.type !== 'slimelet' && !F.human) S.stats.spiders++;
  const half = Math.ceil(F.xp / 2);      // whoever struck last gets it all; everyone else on the floor gets half
  if (by === undefined) foeLoot(f.type); else { Co.sendLoot(by, f.type); gainXp(half); checkGoal(); }
  if (Co.on) Co.shareXp(half, by);
}
function spawn(type, x, y, from) {
  let n = 900; while (foes.some(f => f.id === n)) n++; if (n > 911) return;
  if (solidAt(Math.floor(x / 16), Math.floor(y / 16))) { x = from.x; y = from.y; }
  foes.push({ id: n, type, x, y, hx: from.hx, hy: from.hy, hp: FOES[type].hp, st: 'chase', t: .8, vx: 0, vy: 0, anim: 0, f: 0, hit: 0, m: 0, aim: 0 });
}
function hurtPlayer(n, x, y) {
  if (hurtT > 0 || paused) return; n = guarded(n); S.hp = Math.max(0, S.hp - n); hurtT = .9; shake = .22; const a = Math.atan2(P.y - y, P.x - x); P.kx = Math.cos(a) * 150; P.ky = Math.sin(a) * 150; P.path = null; Sound.play('hurt'); puff(P.x, P.y - 10, ['#e8486a', '#ff9aa8'], 7); fx.push({ num: '-' + n, bad: 1, x: P.x - 6, y: P.y - 30, vx: 0, vy: -20, g: 0, life: .8, t: 0 }); UI.hud();
  if (S.hp <= 0) { bullets = []; if (Co.on) Co.knockedOut(); else { paused = true; endDay('cave'); } }
}
const moveOf = f => FOES[f.type].moves?.[f.m] || 'leap';
const enraged = f => FOES[f.type].boss && f.hp < FOES[f.type].hp / 2;
const SHOTS = { shot: [1, 0, 105, 3], spread: [3, .32, 100, 3], volley: [5, .26, 110, 3], rocks: [5, .34, 90, 5] };      // count, angle apart, speed, size
// What happens when a warning runs out. Everyone on the floor does this for themselves, so shots and blasts hit whoever they touch.
function release(f) {
  const F = FOES[f.type], move = moveOf(f), col = F.col || '#ffffff', fire = (a, speed, size) => bullets.push({ x: f.x + Math.cos(a) * F.r, y: f.y + Math.sin(a) * F.r, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, size, dmg: Math.ceil(F.dmg * .7), col, t: 2.6 });
  if (SHOTS[move]) { const [n, gap, speed, size] = SHOTS[move], more = enraged(f) ? 2 : 0; for (let i = 0; i < n + more; i++) fire(f.aim + (i - (n + more - 1) / 2) * gap, speed, size); Sound.play('leap'); }
  if (move === 'ring') { const n = F.boss ? (enraged(f) ? 18 : 12) : 8; for (let i = 0; i < n; i++) fire(f.aim + i / n * 6.283, 74, 3); Sound.play('mine'); }
  if (move === 'pound') pound(f);
}
function blast(f) {      // a bomb going off
  const F = FOES[f.type]; shake = .3; Sound.play('mine'); puff(f.x, f.y, ['#ffe08a', '#ff9a3c', '#e8501f', F.col], 40, 90);
  if (Math.hypot(P.x - f.x, P.y - 6 - f.y) < F.blast) hurtPlayer(F.dmg, f.x, f.y);
}
function updateBullets(dt) {
  for (const b of bullets) {
    b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (solidAt(Math.floor(b.x / 16), Math.floor(b.y / 16))) b.t = 0;
    else if (Math.hypot(P.x - b.x, P.y - 7 - b.y) < 4 + b.size) { if (hurtT <= 0) { hurtPlayer(b.dmg, b.x - b.vx, b.y - b.vy); b.t = 0; } }
    if (paused) return;
  }
  bullets = bullets.filter(b => b.t > 0);
}
const bump = (x, y, r) => [[-r, 0], [r, 0], [0, -r], [0, r]].some(([a, b]) => solidAt(Math.floor((x + a) / 16), Math.floor((y + b) / 16)));
function knock(dt) {      // being thrown back by a blow
  if (P.kx || P.ky) { const nx = P.x + P.kx * dt, ny = P.y + P.ky * dt; if (!bump(nx, P.y - 1, 4)) P.x = nx; if (!bump(P.x, ny - 1, 4)) P.y = ny; const d = Math.exp(-dt * 11); P.kx *= d; P.ky *= d; if (Math.hypot(P.kx, P.ky) < 8) P.kx = P.ky = 0; }
}
function updateCombat(dt) {
  SLASH.t += dt; SLASH.cool -= dt; hurtT -= dt; shake = Math.max(0, shake - dt); updateShots(dt);
  if (inArena()) { knock(dt); updateArena(dt); return; }
  if (!isDungeon(S.loc)) { S.hp = Math.min(maxHp(), S.hp + dt * .8); return; }
  updateSeal(); updateBullets(dt); if (paused) return;
  knock(dt);
  const w = swordHeld();
  if (w && !w.kind && SLASH.t < .18) for (const f of [...foes]) { if (SLASH.hit.has(f)) continue; const dx = f.x - P.x, dy = f.y - (P.y - 6), d = Math.hypot(dx, dy); let a = Math.atan2(dy, dx) - SLASH.ang; a = Math.atan2(Math.sin(a), Math.cos(a)); if (d < (w.reach || 27) + FOES[f.type].r && (Math.abs(a) < (w.arc || 1.35) || d < 12)) { SLASH.hit.add(f); hurtFoe(f, Math.round(w.dmg * damageMul(held()) * rnd(.85, 1.2)), Math.atan2(dy, dx), undefined, w.venom ? { venom: w.venom } : null); if (w.shove && !FOES[f.type].boss) { f.vx *= w.shove; f.vy *= w.shove; } } }
  const bite = f => { const F = FOES[f.type]; if (F.ai === 'boom' || f.kb > 0 || f.st === 'rest' || Math.hypot(P.x - f.x, P.y - 6 - f.y) >= F.r + 6) return false; hurtPlayer(f.st === 'leap' || f.st === 'charge' ? F.dmg : Math.ceil(F.dmg * .6), f.x, f.y); return true; };
  if (Co.on && Co.foeOwner() !== Co.me) {      // someone else is moving the enemies; I only feel their bites
    for (const f of foes) { bite(f); if (paused) return; }
    return;
  }
  const targets = Co.on ? Co.targets() : [P];
  for (const f of [...foes]) {
    let near = P, best = 1e9; for (const q of targets) { const e = Math.hypot(q.x - f.x, q.y - f.y); if (e < best) { best = e; near = q; } }
    sufferFoe(f, dt); if (!foes.includes(f)) continue;
    const F = FOES[f.type], dx = near.x - f.x, dy = near.y - 6 - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; f.hit -= dt; f.t -= dt; let vx = 0, vy = 0;
    const gated = f.id === 50 && sealed;      // the boss waits behind its gate
    if (f.kb > 0) { f.kb -= dt; vx = f.vx; vy = f.vy; }
    else if (f.st === 'idle') { if (d < F.sight && !gated) { f.st = 'chase'; f.t = F.boss ? 1 : .4; } else if (f.t < 0) { f.t = rnd(1, 3); const a = rnd(0, 6.28), far = Math.hypot(f.x - f.hx, f.y - f.hy) > 30; f.wx = far ? (f.hx - f.x) / 2 : Math.cos(a) * 14; f.wy = far ? (f.hy - f.y) / 2 : Math.sin(a) * 14; } if (F.speed) { vx = f.t > .8 ? f.wx || 0 : 0; vy = f.t > .8 ? f.wy || 0 : 0; } }
    else if (f.st === 'chase') {
      const reach = F.boom ? 0 : F.ai === 'boom' ? F.blast * .6 : F.ai === 'shoot' ? 100 : F.ai === 'turret' ? 140 : F.boss || F.elite ? 110 : F.moves?.[0] === 'charge' ? 84 : 52 + F.r;
      if (d > F.sight * 1.9) { f.st = 'idle'; f.t = 1; }
      else if (d < reach && f.t < 0) {
        f.st = 'wind'; f.t = F.windup * (enraged(f) ? .75 : 1); f.aim = Math.atan2(dy, dx);
        if (F.moves) { f.m = F.boss || F.elite ? (f.m + 1 + (Math.random() < .25)) % F.moves.length : 0; const mv = moveOf(f); if (mv === 'pound' && d > F.pound + 20) f.m = (f.m + 1) % F.moves.length; }
      } else {
        const s = Math.sin(T * 2 + f.id) * .5, away = F.ai === 'shoot' && d < 60 ? -1 : F.ai === 'shoot' && d < 96 ? 0 : 1;      // shooters keep their distance
        vx = (ux * away - uy * s) * F.speed; vy = (uy * away + ux * s) * F.speed;
      }
    }
    else if (f.st === 'wind') {
      if (f.t < 0) {
        const mv = moveOf(f);
        if (F.ai === 'boom') { blast(f); foes.splice(foes.indexOf(f), 1); dun().dead.push(f.id); continue; }
        if (mv === 'leap' || mv === 'hop') { f.st = 'leap'; f.t = .38; f.lx = Math.cos(f.aim) * F.leap; f.ly = Math.sin(f.aim) * F.leap; Sound.play('leap'); }
        else if (mv === 'charge') { f.st = 'charge'; f.t = .62; f.lx = Math.cos(f.aim) * 215; f.ly = Math.sin(f.aim) * 215; Sound.play('leap'); }
        else { f.st = 'rest'; f.t = F.rest; if (mv === 'summon') { for (let i = 0; i < (enraged(f) ? 4 : 3); i++) if (foes.length < 12) spawn(F.calls, f.x + rnd(-26, 26), f.y + rnd(-6, 26), f); Sound.play('squish'); } else release(f); }
      }
    }
    else if (f.st === 'leap') { vx = f.lx; vy = f.ly; if (f.t < 0) { f.st = 'rest'; f.t = F.rest; if (moveOf(f) === 'hop') pound(f); } }
    else if (f.st === 'charge') { vx = f.lx; vy = f.ly; if (f.t < 0) { f.st = 'rest'; f.t = F.rest; } }
    else if (f.st === 'rest' && f.t < 0) { f.st = 'chase'; f.t = F.ai === 'turret' ? 0 : .35; }
    for (const o of foes) if (o !== f && F.speed) { const a = f.x - o.x, b = f.y - o.y, q = Math.hypot(a, b) || 1, m = F.r + FOES[o.type].r; if (q < m) { vx += a / q * 30; vy += b / q * 30; } }
    if (f.slow > 0 && !(f.kb > 0)) { vx *= .45; vy *= .45; }
    const r = Math.min(7, F.r), nx = f.x + vx * dt, ny = f.y + vy * dt, dashing = f.st === 'leap' || f.st === 'charge'; if (!bump(nx, f.y, r)) f.x = nx; else if (dashing) f.t = 0; if (!bump(f.x, ny, r)) f.y = ny; else if (f.st === 'charge') f.t = 0;
    f.anim += (F.ai === 'turret' ? dt * 3 : Math.hypot(vx, vy) * dt * .16); if (Math.abs(dx) > 3 && !dashing && f.st !== 'rest') f.f = dx > 0 ? 0 : 1;
    if (bite(f) && f.st === 'leap') { f.st = 'rest'; f.t = F.rest; }
    if (paused) return;
  }
}
function pound(f) {      // a blow to the floor: get clear of the ring
  const F = FOES[f.type]; shake = .35; Sound.play('mine');
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283; fx.push({ x: f.x, y: f.y + 6, vx: Math.cos(a) * F.pound * 3.4, vy: Math.sin(a) * F.pound * 3, g: 0, life: .3, t: 0, c: F.col || '#ffb860', s: 3 }); }
  if (Math.hypot(P.x - f.x, P.y - 6 - f.y) < F.pound) hurtPlayer(F.dmg, f.x, f.y);
}
function drawFoe(g, f) {
  const F = FOES[f.type], set = ART.foes[f.type + (f.hit > 0 ? '!' : '')][f.f], im = set[Math.floor(f.anim) % 2], j = f.st === 'wind' ? Math.round(Math.sin(T * 60)) : 0, h = f.st === 'leap' ? Math.sin(clamp(f.t / .38, 0, 1) * Math.PI) * 9 : 0, sq = f.st === 'wind' ? 2 : 0, X = Math.round(f.x), Y = Math.round(f.y);
  g.drawImage(ART.shadow[F.r > 10 ? 36 : F.r > 6 ? 20 : 14], X - (F.r > 10 ? 18 : F.r > 6 ? 10 : 7), Y + (F.r > 10 ? 4 : 2));
  g.drawImage(im, X - (im.width >> 1) + j, Y - (im.height >> 1) - h + sq | 0, im.width, im.height - sq);
  if (F.ai === 'boom' && f.st === 'wind' && Math.floor(T * 14) % 2) g.drawImage(ART.foes[f.type + '!'][f.f][0], X - (im.width >> 1) + j, Y - (im.height >> 1) + sq);
  if (f.hp < F.hp) { const w = F.r > 10 ? 36 : 16; g.fillStyle = INK; g.fillRect(X - w / 2 - 1, Y - (im.height >> 1) - 3, w + 2, 4); g.fillStyle = '#e8554d'; g.fillRect(X - w / 2, Y - (im.height >> 1) - 2, Math.max(1, w * f.hp / F.hp | 0), 2); }
}
function drawWarnings(g, cx, cy) {      // drawn after the darkness, so they always read clearly
  const dots = (x, y, r, col) => { g.fillStyle = col; const n = Math.round(r); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + T; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * .9), 2, 2); } };
  for (const f of foes) if (f.st === 'wind') {
    const F = FOES[f.type], X = Math.round(f.x) - cx, Y = Math.round(f.y) - cy, top = Y - (ART.foes[f.type][0][0].height >> 1) - 17, move = moveOf(f);
    if (F.ai === 'boom') dots(X, Y + 4, F.blast, '#ff7a5a');
    if (move === 'pound') dots(X, Y + 6, F.pound, '#ff7a5a');
    if (move === 'charge') { g.fillStyle = '#ff7a5a'; for (let d = F.r + 6; d < 130; d += 8) g.fillRect(Math.round(X + Math.cos(f.aim) * d), Math.round(Y + Math.sin(f.aim) * d), 3, 3); }
    g.fillStyle = INK; g.fillRect(X - 5, top - 1, 11, 13); g.fillStyle = '#ffd86a'; g.fillRect(X - 4, top, 9, 11); g.fillStyle = '#c8332f'; g.fillRect(X - 1, top + 2, 3, 4); g.fillRect(X - 1, top + 7, 3, 2);
  }
  for (const b of bullets) { const X = Math.round(b.x) - cx, Y = Math.round(b.y) - cy, s = b.size; g.fillStyle = INK; g.fillRect(X - s / 2 - 1 | 0, Y - s / 2 - 1 | 0, s + 3, s + 3); g.fillStyle = b.col; g.fillRect(X - s / 2 | 0, Y - s / 2 | 0, s + 1, s + 1); g.fillStyle = '#ffffff'; g.fillRect(X - 1, Y - 1, 2, 2); }
}
function drawSlash(g) {
  if (SLASH.t > .2) return;
  if (item(held()).kind === 'gun') { g.save(); g.translate(P.x + Math.cos(SLASH.ang) * 8, P.y - 8 + Math.sin(SLASH.ang) * 6); g.rotate(SLASH.ang); if (Math.cos(SLASH.ang) < 0) g.scale(1, -1); g.drawImage(icon(held()), -7, -9); if (SLASH.t < .05) { g.fillStyle = '#fff6c8'; g.fillRect(10, -4, 4, 4); } g.restore(); return; }
  if (item(held()).kind) { g.save(); g.translate(P.x + Math.cos(SLASH.ang) * 9, P.y - 8 + Math.sin(SLASH.ang) * 7); g.rotate(SLASH.ang + (item(held()).kind === 'bow' ? 0 : Math.PI / 4)); g.drawImage(icon(held()), -9, -9); g.restore(); return; }
  const t = SLASH.t / .2, w = held(), col = { sword1: '#e8e8f0', sword2: '#ffc48a', sword3: '#d8f0ff', sword4: '#c8a0ff', hammer: '#9fe8ee', emberblade: '#ff9a3c' }[w] || item(w).col || '#ffffff', cx = P.x, cy = P.y - 8;
  for (let i = 0; i < 26; i++) { const q = i / 25, a = SLASH.ang - 1.3 + 2.6 * q, on = q < t * 1.6 && q > t * 1.6 - .75; if (!on) continue; for (let r = 17; r < 27; r += 1) { const thick = Math.sin(q * Math.PI) * 6; if (r < 25 - thick) continue; g.globalAlpha = (1 - t) * .5 + .4; g.fillStyle = r > 24 ? '#ffffff' : col; g.fillRect(cx + Math.cos(a) * r | 0, cy + Math.sin(a) * r * .85 | 0, 2, 2); } } g.globalAlpha = 1;
  const a = SLASH.ang - 1.3 + 2.6 * Math.min(1, t * 1.2); g.save(); g.translate(cx + Math.cos(a) * 7, cy + Math.sin(a) * 6); g.rotate(a + Math.PI / 4); g.drawImage(icon(w), -2, -16); g.restore();
}
