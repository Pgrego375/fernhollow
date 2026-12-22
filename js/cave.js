// The cave past the barn: a new layout each day, ore, spiders and sword fighting.
const CAVE_W = 40, CAVE_H = 32, CAVE_DOOR = [20, 29];
let caveImg = null, caveGlow = [], foes = [], shake = 0, hurtT = 0;
const FOES = {
  spider: { n: 'Cave spider', hp: 26, dmg: 9, speed: 34, leap: 150, sight: 92, r: 7, windup: .5, rest: .9 },
  dusk:   { n: 'Dusk spider', hp: 40, dmg: 13, speed: 42, leap: 175, sight: 104, r: 7, windup: .42, rest: .75 },
  tiny:   { n: 'Spiderling', hp: 10, dmg: 5, speed: 52, leap: 120, sight: 140, r: 5, windup: .35, rest: .6 },
  brood:  { n: 'Brood mother', hp: 210, dmg: 18, speed: 26, leap: 170, sight: 130, r: 15, windup: .7, rest: 1.2, boss: 1, calls: 'tiny', xp: 90 },
  bat:    { n: 'Cave bat', hp: 34, dmg: 13, speed: 62, leap: 190, sight: 120, r: 6, windup: .3, rest: .5, xp: 14 },
  slime:  { n: 'Mine slime', hp: 90, dmg: 17, speed: 24, leap: 130, sight: 100, r: 9, windup: .55, rest: 1, xp: 22 },
  slimelet: { n: 'Slimelet', hp: 22, dmg: 10, speed: 40, leap: 130, sight: 140, r: 6, windup: .4, rest: .7, xp: 4 },
  king:   { n: 'Slime King', hp: 560, dmg: 26, speed: 24, leap: 200, sight: 140, r: 17, windup: .65, rest: 1, boss: 1, calls: 'slimelet', xp: 230 },
  beetle: { n: 'Ember beetle', hp: 130, dmg: 24, speed: 38, leap: 240, sight: 130, r: 9, windup: .6, rest: 1, xp: 34 },
  wisp:   { n: 'Cinder wisp', hp: 75, dmg: 22, speed: 56, leap: 180, sight: 140, r: 6, windup: .4, rest: .7, xp: 28 },
  golem:  { n: 'Stone golem', hp: 1200, dmg: 38, speed: 22, leap: 0, sight: 150, r: 18, windup: .95, rest: 1.3, boss: 1, pound: 62, xp: 480 }
};
FOES.spider.xp = 9; FOES.dusk.xp = 13; FOES.tiny.xp = 2;
function beastSprite(kind, f) {
  if (kind === 'bat') { const s = new Sp(24, 16), c = ['#2a2140', '#4f3f70', '#7a66a0']; for (const d of [-1, 1]) { const tip = f ? 3 : 11; s.line(12, 8, 12 + d * 10, tip, c[1]).line(12, 9, 12 + d * 10, tip + 1, c[1]).line(12, 10, 12 + d * 6, (tip + 10) / 2 + 1, c[2]).line(12 + d * 10, tip, 12 + d * 6, 11, c[0]); } s.ell(12, 8.5, 3.6, 4, c).px(10, 7, '#ff5a4a').px(13, 7, '#ff5a4a').px(10, 3, c[1]).px(14, 3, c[1]); return s.outline('#120c20', .6); }
  if (kind === 'slime' || kind === 'slimelet' || kind === 'king') { const k = kind === 'king' ? 2.3 : kind === 'slimelet' ? .65 : 1.15, s = new Sp(Math.ceil(20 * k), Math.ceil(17 * k)), c = kind === 'king' ? ['#7a2f9a', '#b050d0', '#e8a0f8'] : ['#1f7a68', '#3fbf98', '#a8ffdc'], q = f ? 1.1 : .92;
    s.ell(10 * k, 10.5 * k, 8.4 * k * q, 6 * k / q, c).rect(6 * k | 0, 8 * k | 0, Math.max(2, 2 * k | 0), Math.max(2, 3 * k | 0), '#120c20').rect(12 * k | 0, 8 * k | 0, Math.max(2, 2 * k | 0), Math.max(2, 3 * k | 0), '#120c20').rect(5 * k | 0, 6 * k | 0, 2, 2, '#ffffff');
    if (kind === 'king') s.rect(15, 2, 16, 5, '#ffd86a').rect(15, 0, 3, 3, '#ffd86a').rect(22, 0, 3, 3, '#ffd86a').rect(28, 0, 3, 3, '#ffd86a').rect(22, 3, 3, 2, '#e8554d'); return s.outline('#120c20', .6); }
  if (kind === 'beetle') { const s = new Sp(26, 20); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) s.line(8 + i * 5, 10 + d * 4, 6 + i * 6 + ((i + f) % 2), 10 + d * 9, '#3a1a1c'); s.ell(12, 10, 9, 6.5, ['#6a1f1f', '#b0402a', '#f08a48']).line(4, 10, 19, 10, '#4a1418').ell(21, 10, 3.5, 3.5, ['#2a1014', '#5a2a2a']).px(22, 8, '#ffd86a').px(22, 11, '#ffd86a').line(23, 8, 25, 6, '#f3e3c8').line(23, 12, 25, 14, '#f3e3c8'); return s.outline('#120c20', .6); }
  if (kind === 'wisp') { const s = new Sp(18, 22); s.ell(9, 13, 6, 6.5, ['#c8401f', '#ff8a2a', '#ffd060']).line(9, 2 + f * 2, 5, 9, '#ff8a2a').line(9, 2 + f * 2, 13, 9, '#ff8a2a').line(5, 4 + f, 6, 8, '#ffd060').ell(9, 14, 3, 3, ['#ffe08a', '#fff8d0']).px(7, 13, '#3a1a1c').px(11, 13, '#3a1a1c'); return s.outline('#4a1418', .6); }
  const s = new Sp(46, 46), c = ['#4a3f48', '#75666a', '#9c8a86', '#c3b0a4'], u = f ? 2 : 0;
  s.ell(9, 26 + u, 7, 8, c).ell(37, 28 - u, 7, 8, c).rect(12, 34, 9, 10 - u, c[1]).rect(26, 34 + u, 9, 10 - u, c[1]).ell(23, 25, 14, 13, c).ell(23, 11, 9, 8, c).rect(18, 9, 3, 3, '#ffb84a').rect(26, 9, 3, 3, '#ffb84a').ell(23, 26, 5, 5, ['#a8281f', '#ff8a2a', '#ffe08a']).line(14, 18, 19, 24, '#ff8a2a').line(32, 32, 28, 28, '#ff8a2a');
  return s.outline('#120c20', .6);
}

function spiderSprite(kind, f) {
  const big = kind === 'brood', c = { spider: ['#3a2c52', '#684c88', '#9370b5', '#cbaae0'], dusk: ['#5a2836', '#953f4c', '#cf6258', '#f79a72'], tiny: ['#4a4560', '#6f688a', '#9a92b3', '#c9c2da'], brood: ['#231a38', '#3b2a55', '#5d4080', '#8c66ae'] }[kind];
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
function flash(img) { const c = makeCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); return c; }
function buildCaveArt() {
  ART.foes = {}; for (const k in FOES) { const a = [0, 1].map(f => (['spider', 'dusk', 'tiny', 'brood'].includes(k) ? spiderSprite : beastSprite)(k, f)); ART.foes[k] = [a.map(s => s.canvas()), a.map(s => s.flip().canvas())]; ART.foes[k + '!'] = ART.foes[k].map(l => l.map(flash)); }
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
function carveCave(day) {
  const r = rng(day * 7919 + 13), open = new Uint8Array(CAVE_W * CAVE_H), dig = (cx, cy, rx, ry) => { for (let y = 3; y < CAVE_H - 2; y++) for (let x = 2; x < CAVE_W - 2; x++) { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (q < 1 - (hash(x, y, day) - .5) * .35) open[y * CAVE_W + x] = 1; } };
  const j = n => Math.round((r() - .5) * 2 * n), rooms = [[20, 26, 4, 3], [9 + j(1), 21 + j(1), 5, 3.4], [31 + j(1), 20 + j(1), 5, 3.6], [20 + j(2), 15 + j(1), 4.6, 3], [8 + j(1), 9 + j(1), 4.4, 3.4], [33 + j(1), 9 + j(1), 4, 3.6], [20, 6.6, 7.4, 3.7]];
  rooms.forEach(q => dig(...q)); const walk = (a, b) => { let [x, y] = rooms[a], [X, Y] = rooms[b]; while (Math.hypot(X - x, Y - y) > 1) { const d = Math.hypot(X - x, Y - y); x += (X - x) / d * .7 + (r() - .5) * .8; y += (Y - y) / d * .7 + (r() - .5) * .8; dig(x, y, 1.7, 1.6); } };
  walk(0, 1); walk(0, 2); walk(1, 3); walk(2, 3); walk(r() < .5 ? 1 : 3, 4); walk(r() < .5 ? 2 : 3, 5); walk(r() < .5 ? 4 : 5, 6); if (r() < .4) walk(4, 6); if (r() < .4) walk(5, 6);
  for (let y = 25; y <= 29; y++) for (let x = 19; x <= 21; x++) open[y * CAVE_W + x] = 1;
  return { open, rooms, r };
}
function enterCave(id = 'cave') {   // builds today's level; ore already mined and foes already beaten stay gone
  const D = DUNGEONS[id], level = Object.keys(DUNGEONS).indexOf(id), { open, rooms, r } = carveCave(S.day + level * 1000), L = LOCS[id], floor = S[id]; L.solid = open.map(v => v ? 0 : 1); L.solid[(CAVE_DOOR[1] + 1) * CAVE_W + CAVE_DOOR[0]] = 1;
  const free = (x, y) => open[y * CAVE_W + x] && !(Math.abs(x - 20) < 4 && y > 22), spots = []; for (let y = 3; y < CAVE_H - 2; y++) for (let x = 2; x < CAVE_W - 2; x++) if (free(x, y)) spots.push([x, y]);
  const obj = {}, reach = K => { const s = new Set([CAVE_DOOR[1] * CAVE_W + 20]), q = [...s]; for (const c of q) for (const n of [c + 1, c - 1, c + CAVE_W, c - CAVE_W]) { const x = n % CAVE_W, y = n / CAVE_W | 0; if (open[n] && !s.has(n) && !obj[x + ',' + y]) { s.add(n); q.push(n); } } return rooms.every(([x, y]) => s.has(Math.round(y) * CAVE_W + Math.round(x))); };
  for (let i = 0; i < 400 && Object.keys(obj).length < 24; i++) {
    const [x, y] = spots[r() * spots.length | 0], k = K(x, y), wall = !open[y * CAVE_W + x + 1] || !open[y * CAVE_W + x - 1] || !open[(y - 1) * CAVE_W + x]; if (obj[k] || (!wall && r() < .75) || (y < 11 && Math.abs(x - 20) < 6)) continue;
    let q = r(); const ore = D.ores.find(([, share]) => (q -= share) < 0); obj[k] = ore ? { t: ore[0], hp: ore[2] } : { t: 'web' }; if (!reach()) delete obj[k];
  }
  for (const [x, y] of [[14, 4], [26, 4], [15, 9], [25, 8]]) if (open[y * CAVE_W + x] && !obj[K(x, y)]) obj[K(x, y)] = { t: 'web' };
  if (floor.day !== S.day) { floor.day = S.day; floor.dead = []; floor.obj = obj; }
  foes = []; let seq = 0; const put = (type, x, y) => { const F = FOES[type], n = seq++; const spot = [...spots].filter(([a, b]) => !obj[K(a, b)]).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0]; [x, y] = spot; if (floor.dead.includes(n)) return; foes.push({ id: n, type, x: x * 16 + 8, y: y * 16 + 8, hx: x * 16 + 8, hy: y * 16 + 8, hp: F.hp, st: 'idle', t: rnd(.5, 2), vx: 0, vy: 0, anim: 0, f: 0, hit: 0 }); };
  rooms.forEach(([cx, cy], i) => { if (!i || i === 6) return; const n = i < 3 ? 1 + (r() < .5) : 2; for (let k = 0; k < n; k++) { const x = Math.round(cx + (r() - .5) * 4), y = Math.round(cy + (r() - .5) * 2); put(i > 2 && r() < .55 ? D.far[D.far.length - 1] : D.near[0], open[y * CAVE_W + x] ? x : Math.round(cx), open[y * CAVE_W + x] ? y : Math.round(cy)); } });
  seq = 50; if (!floor.brood || S.day - floor.brood >= 7) put(D.boss, 20, 6);
  paintCave(open, D); if (S.hp === undefined) S.hp = maxHp();
}
let caveFires = [];
function paintCave(open, D) {
  const theme = S.loc, pw = CAVE_W * 16, ph = CAVE_H * 16, c = makeCanvas(pw, ph), g = c.getContext('2d'), im = g.createImageData(pw, ph), buf = new Uint32Array(im.data.buffer), u32 = h => { const q = rgb(h); return (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; };
  const fl = D.floor.map(u32), dark = u32(STONES[theme][0]), O = (x, y) => x < 0 || y < 0 || x >= CAVE_W || y >= CAVE_H ? 0 : open[y * CAVE_W + x];
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    const tx = x >> 4, ty = y >> 4, h = hash(x, y, 4);
    if (!O(tx, ty)) { buf[y * pw + x] = dark; continue; }
    const n = noise(x / 26, y / 20, 5); let l = n < .46 ? 0 : n < .72 ? 1 : 2; if (h > .992) l = 3; if (h < .012) l = 0; buf[y * pw + x] = fl[l];
  }
  g.putImageData(im, 0, 0); caveGlow = []; caveFires = [];
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let y = 3; y < CAVE_H - 2; y++) for (let x = 2; x < CAVE_W - 2; x++) {      // cracks, pebbles and mushrooms on the floor
    if (!O(x, y)) continue; const h = hash(x, y, S.day), X = x * 16, Y = y * 16, byWall = !O(x - 1, y) || !O(x + 1, y) || !O(x, y - 1) || !O(x, y + 1);
    if (h > .94) { let a = X + 2, b = Y + 4 + (h * 997 % 8 | 0); for (let i = 0; i < 12; i++) { R(a, b, 2, 1, D.face[0]); R(a, b + 1, 2, 1, D.floor[3]); a += 1; b += Math.round(hash(i, x, y) * 2 - 1); } }
    if (byWall && h < .4) putStone(g, theme, 'bit', x + y, X + 3 + h * 24, Y + 8 + h * 18);
    if (byWall && h > .88 && h < .93 && y < 27) { for (const [a, b, s] of [[3, 11, 3], [9, 13, 2], [6, 7, 2]]) { R(X + a + s - 1, Y + b - 1, 2, s + 1, '#d9f4ea'); R(X + a - 1, Y + b - s, s * 2 + 2, 2, '#10242c'); R(X + a, Y + b - s, s * 2, 2, '#35c4b4'); R(X + a + 1, Y + b - s - 1, s * 2 - 2, 1, '#a8fff0'); } caveGlow.push([X + 8, Y + 8, 40, '#3fb8b0']); }
    if (theme === 'cave3' && byWall && O(x, y + 1) && h > .55 && h < .61 && y < 27) { caveFires.push([X + 8, Y + 13]); putStone(g, theme, 'small', 1, X + 2, Y + 16); putStone(g, theme, 'small', 3, X + 14, Y + 16); }
  }
  for (let y = 0; y < ph; y += 1) for (let x = 0; x < pw; x += 16) { const tx = x >> 4, ty = y >> 4; if (O(tx, ty) && !O(tx, ty - 1) && (y & 15) < 9) { g.fillStyle = `rgba(10,4,18,${.45 - (y & 15) * .045})`; g.fillRect(x, y, 16, 1); } }      // shadow at the foot of the walls
  pileWalls(g, theme, CAVE_W, CAVE_H, O, () => false, S.day);
  const col = { cave: 'violet', cave2: 'teal', cave3: 'amber' }[theme];
  for (let y = 3; y < CAVE_H - 2; y++) for (let x = 2; x < CAVE_W - 2; x++) if (!O(x, y) && O(x, y + 1) && hash(x, y, S.day) > .84) { g.drawImage(crystals(col), x * 16 - 2, y * 16 - 4); caveGlow.push([x * 16 + 8, y * 16 + 10, 34, CRYSTALS[col][2]]); }
  const [dx, dy] = CAVE_DOOR; for (let i = 0; i < 5; i++) { R(dx * 16 - 6, dy * 16 + 1 + i * 3, 28, 3, ['#8a789c', '#a899b8', '#c5b8d0', '#e0d6e6', '#fff6e0'][i]); R(dx * 16 - 6, dy * 16 + 3 + i * 3, 28, 1, '#57496b'); }
  putStone(g, theme, 'mid', 1, dx * 16 - 14, dy * 16 + 17); putStone(g, theme, 'mid', 2, dx * 16 + 30, dy * 16 + 17);
  caveGlow.push([dx * 16 + 8, dy * 16 + 14, 70, '#ffe6b8']); caveImg = c;
}

// ---------- fighting ----------
const SWING_WAIT = .75;      // seconds between sword swings
const SLASH = { t: 1, ang: 0, hit: null, cool: 0 };
const swordHeld = () => { const h = held(); return h && item(h).k === 'sword' ? item(h) : null; };
function slash(ax, ay) {
  const w = swordHeld(); if (!w || SLASH.cool > 0 || P.tool) return; let aim = null, best = 46;
  if (ax === undefined) { for (const f of foes) { const d = Math.hypot(f.x - P.x, f.y - P.y + 6); if (d < best + FOES[f.type].r) { best = d; aim = f; } } if (aim) { ax = aim.x; ay = aim.y; } else { ax = P.x + DIR[P.dir][0] * 20; ay = P.y - 6 + DIR[P.dir][1] * 20; } }
  faceTo(ax, ay + 6); SLASH.t = 0; SLASH.cool = (w.wait || SWING_WAIT) / hasteMul(); SLASH.ang = Math.atan2(ay - (P.y - 7), ax - P.x); SLASH.hit = new Set(); Sound.play('slash');
}
function foeLoot(type) {      // what the person who struck the last blow gets
  const coins = (lo, extra) => { const c = lo + Math.random() * extra | 0; S.gold += c; S.stats.earned += c; };
  gainXp(FOES[type].xp);
  if (type === 'brood') { give('fang'); give('silk', 6); give('febar', 2); pay(400); UI.toast('The brood mother is beaten. You found 400 gold in her nest.', 1); }
  else if (type === 'king') { give('slimecore'); give('slimegel', 8); give('crystal', 3); pay(900); UI.toast('The Slime King bursts, leaving 900 gold behind.', 1); }
  else if (type === 'golem') { give('golemcore'); give('ember', 8); give('crystal', 5); pay(2000); UI.toast('The golem falls apart. There was 2,000 gold inside.', 1); }
  else if (type === 'spider' || type === 'dusk') { if (Math.random() < .6) give('silk', type === 'dusk' ? 2 : 1); coins(6, 12); }
  else if (type === 'bat') coins(12, 16);
  else if (type === 'slime') { give('slimegel', 1 + (Math.random() * 2 | 0)); coins(10, 16); }
  else if (type === 'beetle' || type === 'wisp') { if (Math.random() < .8) give('ember'); coins(18, 26); }
  if (FOES[type].boss) { Sound.play('goal'); shake = .5; }
  checkGoal();
}
function hurtFoe(f, dmg, ang, by) {
  if (by === undefined && Co.on && Co.foeOwner() !== Co.me) { fx.push({ num: String(dmg), x: f.x - 4, y: f.y - 16, vx: 0, vy: -22, g: 0, life: .7, t: 0 }); puff(f.x, f.y, ['#8fd06a', '#c7f08a'], 5); Sound.play('squish'); Co.sendHit(f, dmg, ang); return; }
  const F = FOES[f.type]; f.hp -= dmg; f.hit = .14; const k = (F.boss ? 40 : 150); f.vx = Math.cos(ang) * k; f.vy = Math.sin(ang) * k; f.kb = .16; if (f.st === 'idle' || (f.st === 'wind' && !F.boss)) { f.st = 'chase'; f.t = .3; }
  fx.push({ num: String(dmg), x: f.x - 4, y: f.y - 16, vx: 0, vy: -22, g: 0, life: .7, t: 0 }); puff(f.x, f.y, ['#8fd06a', '#c7f08a'], 5); Sound.play('squish');
  if (F.calls && f.hp < F.hp / 2 && !f.called) { f.called = 1; for (let i = 0; i < 3; i++) foes.push({ id: 900 + i, type: F.calls, x: f.x + rnd(-14, 14), y: f.y + rnd(-8, 14), hx: f.hx, hy: f.hy, hp: FOES[F.calls].hp, st: 'chase', t: .6, vx: 0, vy: 0, anim: 0, f: 0, hit: 0 }); }
  if (f.hp > 0) return;
  foes.splice(foes.indexOf(f), 1); puff(f.x, f.y, ['#8fd06a', '#5a3f7a', '#c7f08a'], F.boss ? 50 : 16, 48); if (f.id < 900) dun().dead.push(f.id);
  if (F.boss) {
    const first = !S.delve.beaten[S.loc], D = DUNGEONS[S.loc]; dun().brood = S.day; S.delve.beaten[S.loc] = 1;
    if (f.type === 'brood') { S.stats.brood++; if (!S.key) { S.key = 1; UI.toast('She dropped a heavy iron key. It fits the gate on the hill.', 1); } }
    if (first) abilityNews(S.loc);
  } else if (f.type !== 'tiny' && f.type !== 'slimelet') S.stats.spiders++;
  const half = Math.ceil(F.xp / 2);      // whoever struck last gets it all; everyone else on the floor gets half
  if (by === undefined) foeLoot(f.type); else { Co.sendLoot(by, f.type); gainXp(half); checkGoal(); }
  if (Co.on) Co.shareXp(half, by);
}
function hurtPlayer(n, x, y) {
  if (hurtT > 0 || paused) return; n = guarded(n); S.hp = Math.max(0, S.hp - n); hurtT = .9; shake = .22; const a = Math.atan2(P.y - y, P.x - x); P.kx = Math.cos(a) * 150; P.ky = Math.sin(a) * 150; P.path = null; Sound.play('hurt'); puff(P.x, P.y - 10, ['#e8486a', '#ff9aa8'], 7); fx.push({ num: '-' + n, bad: 1, x: P.x - 6, y: P.y - 30, vx: 0, vy: -20, g: 0, life: .8, t: 0 }); UI.hud();
  if (S.hp <= 0) { if (Co.on) Co.knockedOut(); else { paused = true; endDay('cave'); } }
}
function updateCombat(dt) {
  SLASH.t += dt; SLASH.cool -= dt; hurtT -= dt; shake = Math.max(0, shake - dt); updateShots(dt);
  if (!isDungeon(S.loc)) { S.hp = Math.min(maxHp(), S.hp + dt * .8); return; }
  const bump = (x, y, r) => [[-r, 0], [r, 0], [0, -r], [0, r]].some(([a, b]) => solidAt(Math.floor((x + a) / 16), Math.floor((y + b) / 16)));
  if (P.kx || P.ky) { const nx = P.x + P.kx * dt, ny = P.y + P.ky * dt; if (!bump(nx, P.y - 1, 4)) P.x = nx; if (!bump(P.x, ny - 1, 4)) P.y = ny; const d = Math.exp(-dt * 11); P.kx *= d; P.ky *= d; if (Math.hypot(P.kx, P.ky) < 8) P.kx = P.ky = 0; }
  const w = swordHeld();
  if (w && SLASH.t < .18) for (const f of [...foes]) { if (SLASH.hit.has(f)) continue; const dx = f.x - P.x, dy = f.y - (P.y - 6), d = Math.hypot(dx, dy); let a = Math.atan2(dy, dx) - SLASH.ang; a = Math.atan2(Math.sin(a), Math.cos(a)); if (d < (w.reach || 27) + FOES[f.type].r && (Math.abs(a) < (w.arc || 1.35) || d < 12)) { SLASH.hit.add(f); hurtFoe(f, Math.round(w.dmg * damageMul(held()) * rnd(.85, 1.2)), Math.atan2(dy, dx)); } }
  if (Co.on && Co.foeOwner() !== Co.me) {      // someone else is moving the spiders; I only feel their bites
    for (const f of foes) { const F = FOES[f.type]; if (Math.hypot(P.x - f.x, P.y - 6 - f.y) < F.r + 6 && f.st !== 'rest') hurtPlayer(f.st === 'leap' ? F.dmg : Math.ceil(F.dmg * .6), f.x, f.y); if (paused) return; }
    return;
  }
  const targets = Co.on ? Co.targets() : [P];
  for (const f of foes) {
    let near = P, best = 1e9; for (const q of targets) { const e = Math.hypot(q.x - f.x, q.y - f.y); if (e < best) { best = e; near = q; } }
    const F = FOES[f.type], dx = near.x - f.x, dy = near.y - 6 - f.y, d = Math.hypot(dx, dy) || 1; f.hit -= dt; f.t -= dt; let vx = 0, vy = 0;
    if (f.kb > 0) { f.kb -= dt; vx = f.vx; vy = f.vy; }
    else if (f.st === 'idle') { if (d < F.sight) { f.st = 'chase'; f.t = .4; } else if (f.t < 0) { f.t = rnd(1, 3); const a = rnd(0, 6.28), far = Math.hypot(f.x - f.hx, f.y - f.hy) > 30; f.wx = far ? (f.hx - f.x) / 2 : Math.cos(a) * 14; f.wy = far ? (f.hy - f.y) / 2 : Math.sin(a) * 14; } vx = f.t > .8 ? f.wx || 0 : 0; vy = f.t > .8 ? f.wy || 0 : 0; }
    else if (f.st === 'chase') { if (d > F.sight * 1.9) { f.st = 'idle'; f.t = 1; } else if (d < 52 + F.r && f.t < 0) { f.st = 'wind'; f.t = F.windup; } else { const s = Math.sin(T * 2 + f.id) * .5; vx = (dx / d - dy / d * s) * F.speed; vy = (dy / d + dx / d * s) * F.speed; } }
    else if (f.st === 'wind') { if (f.t < 0 && F.pound) { f.st = 'rest'; f.t = F.rest; pound(f); } else if (f.t < 0) { f.st = 'leap'; f.t = .38; f.lx = dx / d * F.leap; f.ly = dy / d * F.leap; Sound.play('leap'); } }
    else if (f.st === 'leap') { vx = f.lx; vy = f.ly; if (f.t < 0) { f.st = 'rest'; f.t = F.rest; } }
    else if (f.st === 'rest' && f.t < 0) { f.st = 'chase'; f.t = .35; }
    for (const o of foes) if (o !== f) { const a = f.x - o.x, b = f.y - o.y, q = Math.hypot(a, b) || 1, m = F.r + FOES[o.type].r; if (q < m) { vx += a / q * 30; vy += b / q * 30; } }
    const r = Math.min(7, F.r), nx = f.x + vx * dt, ny = f.y + vy * dt; if (!bump(nx, f.y, r)) f.x = nx; else if (f.st === 'leap') f.t = 0; if (!bump(f.x, ny, r)) f.y = ny;
    f.anim += Math.hypot(vx, vy) * dt * .16; if (Math.abs(dx) > 3 && f.st !== 'leap' && f.st !== 'rest') f.f = dx > 0 ? 0 : 1;
    if (Math.hypot(P.x - f.x, P.y - 6 - f.y) < F.r + 6 && !(f.kb > 0) && f.st !== 'rest') { hurtPlayer(f.st === 'leap' ? F.dmg : Math.ceil(F.dmg * .6), f.x, f.y); if (f.st === 'leap') { f.st = 'rest'; f.t = F.rest; } }
    if (paused) return;
  }
}
function pound(f) {      // the golem strikes the floor: get clear of the ring
  const F = FOES[f.type]; shake = .35; Sound.play('mine');
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283; fx.push({ x: f.x, y: f.y + 6, vx: Math.cos(a) * F.pound * 3.4, vy: Math.sin(a) * F.pound * 3, g: 0, life: .3, t: 0, c: '#ffb860', s: 3 }); }
  if (Math.hypot(P.x - f.x, P.y - 6 - f.y) < F.pound) hurtPlayer(F.dmg, f.x, f.y);
}
function drawFoe(g, f) {
  const F = FOES[f.type], set = ART.foes[f.type + (f.hit > 0 ? '!' : '')][f.f], im = set[Math.floor(f.anim) % 2], j = f.st === 'wind' ? Math.round(Math.sin(T * 60)) : 0, h = f.st === 'leap' ? Math.sin(clamp(f.t / .38, 0, 1) * Math.PI) * 9 : 0, sq = f.st === 'wind' ? 2 : 0, X = Math.round(f.x), Y = Math.round(f.y);
  g.drawImage(ART.shadow[F.r > 10 ? 36 : F.r > 6 ? 20 : 14], X - (F.r > 10 ? 18 : F.r > 6 ? 10 : 7), Y + (F.r > 10 ? 4 : 2));
  g.drawImage(im, X - (im.width >> 1) + j, Y - (im.height >> 1) - h + sq | 0, im.width, im.height - sq);
  if (f.hp < F.hp) { const w = F.r > 10 ? 36 : 16; g.fillStyle = INK; g.fillRect(X - w / 2 - 1, Y - (im.height >> 1) - 3, w + 2, 4); g.fillStyle = '#e8554d'; g.fillRect(X - w / 2, Y - (im.height >> 1) - 2, Math.max(1, w * f.hp / F.hp | 0), 2); }
}
function drawWarnings(g, cx, cy) {      // drawn after the darkness, so they always read clearly
  for (const f of foes) if (f.st === 'wind') { const X = Math.round(f.x) - cx, Y = Math.round(f.y) - cy - (ART.foes[f.type][0][0].height >> 1) - 17; g.fillStyle = INK; g.fillRect(X - 5, Y - 1, 11, 13); g.fillStyle = '#ffd86a'; g.fillRect(X - 4, Y, 9, 11); g.fillStyle = '#c8332f'; g.fillRect(X - 1, Y + 2, 3, 4); g.fillRect(X - 1, Y + 7, 3, 2); }
}
function drawSlash(g) {
  if (SLASH.t > .2) return; const t = SLASH.t / .2, w = held(), col = { sword1: '#e8e8f0', sword2: '#ffc48a', sword3: '#d8f0ff', sword4: '#c8a0ff', hammer: '#9fe8ee', emberblade: '#ff9a3c' }[w] || '#ffffff', cx = P.x, cy = P.y - 8;
  for (let i = 0; i < 26; i++) { const q = i / 25, a = SLASH.ang - 1.3 + 2.6 * q, on = q < t * 1.6 && q > t * 1.6 - .75; if (!on) continue; for (let r = 17; r < 27; r += 1) { const thick = Math.sin(q * Math.PI) * 6; if (r < 25 - thick) continue; g.globalAlpha = (1 - t) * .5 + .4; g.fillStyle = r > 24 ? '#ffffff' : col; g.fillRect(cx + Math.cos(a) * r | 0, cy + Math.sin(a) * r * .85 | 0, 2, 2); } } g.globalAlpha = 1;
  const a = SLASH.ang - 1.3 + 2.6 * Math.min(1, t * 1.2); g.save(); g.translate(cx + Math.cos(a) * 7, cy + Math.sin(a) * 6); g.rotate(a + Math.PI / 4); g.drawImage(icon(w), -2, -16); g.restore();
}
