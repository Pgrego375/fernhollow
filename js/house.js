// The house: furniture art, painting the room, and decorate mode.
const DOOR_X = 6;                                   // the doorway column, the same at every size
const kindOf = id => FURNITURE[id].kind || 'floor';
const furnitureArt = {};
function furnitureSprite(id) {
  const F = FURNITURE[id], wd = F.w * 16 + 2, W4 = WOOD, D = ['#4d3230', '#6e4538', '#8f5f42', '#b17f54'];
  const make = (h, fn, outline = true) => { const s = new Sp(wd, h); fn(s, h); if (outline) s.outline(); return s.canvas(); };
  const legs = (s, h, xs, c = W4[0], l = 4) => xs.forEach(x => s.rect(x, h - 1 - l, 2, l, c));
  const top = (s, x, y, w, t = 3) => s.rect(x, y, w, t, W4[3]).rect(x, y, w, 1, '#dcb07c').rect(x, y + t, w, 1, W4[1]);
  const knob = (s, ...p) => { for (let i = 0; i < p.length; i += 2) s.px(p[i], p[i + 1], '#ffd86a'); };
  const bed = (q, frame, canopy) => make(canopy ? 60 : 46, (s, h) => {
    const y = h - 45, f = frame;
    s.rect(2, y + 1, 30, 14, f[2]).rect(2, y + 1, 30, 2, f[3]).rect(5, y + 4, 24, 8, f[1]).rect(6, y + 5, 22, 1, f[2]).rect(1, y, 3, 16, f[3]).rect(30, y, 3, 16, f[1]);
    s.rect(3, y + 13, 28, 28, '#fffaf0').rect(29, y + 13, 2, 28, '#d9d6e0');
    for (const x of [5, 18]) s.rect(x, y + 13, 11, 7, '#ffffff').rect(x, y + 19, 11, 1, '#cfd6e2').rect(x + 10, y + 14, 1, 5, '#dde3ec');
    s.rect(3, y + 22, 28, 19, q[1]).rect(3, y + 22, 28, 3, q[2]).rect(3, y + 25, 28, 1, q[0]).rect(29, y + 22, 2, 19, q[0]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const a = 6 + i * 7 - j % 2 * 2, b = y + 28 + j * 5; s.px(a, b, q[3]).px(a - 1, b + 1, q[3]).px(a + 1, b + 1, q[3]).px(a, b + 2, q[3]); }
    s.rect(1, y + 38, 3, 6, f[3]).rect(30, y + 38, 3, 6, f[1]).rect(3, y + 40, 28, 4, f[2]).rect(3, y + 40, 28, 1, f[3]);
    if (canopy) { s.rect(1, 1, 32, 5, '#c9b2ea').rect(1, 1, 32, 1, '#efe4ff').rect(1, 6, 32, 1, '#8d74b8'); for (let i = 0; i < 8; i++) s.rect(1 + i * 4, 6, 3, 2 + i % 2, '#c9b2ea'); for (const x of [1, 29]) { s.rect(x, 6, 4, 34, '#dccaf5').rect(x + 1, 8, 1, 30, '#f8f2ff').rect(x + 3, 8, 1, 30, '#a891cf').rect(x, 28, 4, 2, '#ffd86a'); } }
  });
  switch (id) {
    case 'gym': return make(30, s => { s.rect(3, 18, 27, 5, '#a84448').rect(3, 18, 27, 2, '#cc6455').rect(5, 23, 3, 6, '#4f5266').rect(25, 23, 3, 6, '#4f5266').rect(6, 8, 2, 11, '#74788a').rect(25, 8, 2, 11, '#74788a').rect(1, 8, 31, 2, '#c9ccd2').rect(1, 4, 4, 10, '#3a3550').rect(28, 4, 4, 10, '#3a3550').rect(5, 6, 2, 6, '#5b5570').rect(26, 6, 2, 6, '#5b5570'); });
    case 'bed': return bed(['#2f6668', '#4f8f8a', '#8cc8bb', '#ffd86a'], W4);
    case 'bed_rose': return bed(['#8d3a55', '#c25a72', '#f0a3ab', '#fff0e0'], ['#a89b98', '#cfc5bf', '#ece5dc', '#ffffff']);
    case 'bed_master': return make(48, (s, h) => { const f = WOOD, q = ['#5a2f5e', '#86508a', '#b77fb6', '#ffd86a']; s.rect(2, 2, 46, 16, f[2]).rect(2, 2, 46, 2, f[3]).rect(6, 6, 38, 9, f[1]).rect(8, 7, 34, 1, f[2]).rect(1, 1, 3, 18, f[3]).rect(46, 1, 3, 18, f[1]); s.rect(3, 16, 44, 28, '#fffaf0').rect(45, 16, 2, 28, '#d9d6e0'); for (const x of [6, 27]) s.rect(x, 16, 17, 7, '#ffffff').rect(x, 22, 17, 1, '#cfd6e2').rect(x + 16, 17, 1, 5, '#dde3ec'); s.rect(3, 25, 44, 19, q[1]).rect(3, 25, 44, 3, q[2]).rect(3, 28, 44, 1, q[0]).rect(45, 25, 2, 19, q[0]); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const a = 7 + i * 7 - j % 2 * 2, b = 31 + j * 5; s.px(a, b, q[3]).px(a - 1, b + 1, q[3]).px(a + 1, b + 1, q[3]).px(a, b + 2, q[3]); } s.rect(1, 41, 3, 6, f[3]).rect(46, 41, 3, 6, f[1]).rect(3, 43, 44, 4, f[2]).rect(3, 43, 44, 1, f[3]); });
    case 'bed_canopy': return bed(['#3b3f78', '#575da3', '#8a92d6', '#ffe9a8'], D, 1);
    case 'wardrobe': return make(42, (s, h) => { s.rect(2, 3, 30, 36, W4[2]).rect(1, 1, 32, 3, W4[3]).rect(1, 4, 32, 1, W4[0]); for (const x of [4, 18]) s.rect(x, 7, 12, 22, W4[1]).rect(x + 1, 8, 10, 20, W4[2]).rect(x + 1, 8, 10, 1, W4[3]).rect(x + 3, 11, 6, 13, W4[1]).rect(x + 4, 12, 4, 11, '#b98254'); s.rect(4, 31, 26, 6, W4[1]).rect(5, 32, 24, 4, W4[2]).rect(30, 5, 2, 34, W4[1]); knob(s, 15, 18, 18, 18, 11, 34, 22, 34); legs(s, h, [3, 29], W4[0], 2); });
    case 'dresser': return make(30, (s, h) => { s.rect(2, 11, 30, 16, W4[2]).rect(30, 12, 2, 15, W4[1]); top(s, 1, 9, 32); for (const y of [14, 20]) for (const x of [4, 18]) { s.rect(x, y, 12, 5, W4[1]).rect(x + 1, y, 10, 4, '#b98254').rect(x + 1, y, 10, 1, W4[3]); knob(s, x + 5, y + 2, x + 6, y + 2); } s.rect(5, 4, 5, 5, '#6fa8c9').rect(6, 1, 1, 3, LEAF[1]).rect(8, 0, 1, 4, LEAF[2]).dots('#ff8a80', 5, 1, 6, 0, 7, 1).dots('#ffe08a', 8, 0, 9, 1).rect(20, 3, 9, 6, '#ffd86a').rect(21, 4, 7, 4, '#a4d4e6').rect(22, 6, 3, 2, LEAF[1]); legs(s, h, [3, 29], W4[0], 2); });
    case 'nightstand': return make(30, (s, h) => { s.rect(3, 17, 12, 10, W4[2]); top(s, 2, 15, 14, 2); s.rect(5, 20, 8, 5, W4[1]).rect(6, 20, 6, 4, '#b98254'); knob(s, 8, 22, 9, 22); s.rect(8, 9, 2, 6, '#8c94a8').rect(6, 14, 6, 1, '#5a5f73').rect(5, 4, 8, 5, '#ffe08a').rect(6, 2, 6, 2, '#fff3c0').rect(12, 4, 1, 5, '#e9b85c'); legs(s, h, [3, 13], W4[0], 2); });
    case 'chest': return make(20, s => { s.rect(1, 8, 16, 10, W4[1]).rect(1, 8, 16, 1, W4[0]).rect(1, 2, 16, 6, W4[2]).rect(2, 1, 14, 2, W4[3]).rect(1, 5, 16, 1, W4[1]).rect(1, 13, 16, 1, W4[0]).rect(3, 1, 2, 17, '#8c94a8').rect(13, 1, 2, 17, '#6d758a').rect(7, 7, 4, 4, '#ffd86a').rect(8, 9, 2, 1, W4[0]); });
    case 'stove': return make(50, (s, h) => { s.rect(12, 0, 7, 24, '#5a5f73').rect(12, 0, 2, 24, '#8c94a8').rect(11, 8, 9, 2, '#8c94a8').rect(2, 23, 30, 23, '#4b5066').rect(1, 21, 32, 4, '#8c94a8').rect(1, 21, 32, 1, '#c8d0dc').rect(1, 25, 32, 1, '#343850').rect(30, 26, 2, 20, '#3b3f55'); s.rect(5, 28, 14, 14, '#343850').rect(7, 30, 10, 10, '#241a2c').rect(8, 35, 8, 5, '#e8702c').rect(9, 33, 2, 4, '#f5a63c').rect(13, 34, 2, 3, '#f5a63c').rect(10, 36, 4, 4, '#ffe08a'); for (const x of [9, 12, 15]) s.rect(x, 30, 1, 10, '#5a5f73'); s.rect(22, 28, 7, 6, '#5a5f73').rect(22, 36, 7, 6, '#5a5f73'); knob(s, 25, 30, 25, 38); s.rect(22, 15, 9, 6, '#c8553d').rect(22, 15, 9, 1, '#f08a70').rect(21, 17, 1, 2, '#343850').rect(31, 17, 1, 2, '#343850').rect(25, 13, 3, 2, '#343850').rect(4, 19, 6, 2, '#343850'); legs(s, h, [3, 29], '#343850', 3); });
    case 'counter': return make(34, (s, h) => { s.rect(1, 15, 32, 17, '#e8dcc2').rect(31, 15, 2, 17, '#c9b896'); s.rect(1, 11, 32, 4, '#8d99ab').rect(1, 11, 32, 1, '#d5dde8').rect(1, 15, 32, 1, '#5d6880'); for (const x of [3, 17]) s.rect(x, 18, 13, 12, '#cdbb98').rect(x + 1, 19, 11, 10, '#f3e9d2').rect(x + 2, 20, 9, 8, '#e2d4b4'); knob(s, 14, 23, 18, 23); s.rect(1, 31, 32, 1, '#8f7c60').rect(4, 4, 6, 7, '#d9604f').rect(4, 4, 2, 7, '#f08a70').rect(4, 3, 6, 1, '#fff3dc').rect(12, 6, 5, 5, '#e9c46a').rect(12, 5, 5, 1, '#fff3dc').rect(20, 9, 10, 2, W4[3]).rect(22, 6, 5, 3, '#eeb86a').rect(22, 6, 5, 1, '#ffdf9f'); });
    case 'sink': return make(34, (s, h) => { s.rect(1, 15, 32, 17, '#e8dcc2').rect(31, 15, 2, 17, '#c9b896').rect(1, 11, 32, 4, '#8d99ab').rect(1, 11, 32, 1, '#d5dde8').rect(1, 15, 32, 1, '#5d6880').rect(8, 12, 17, 6, '#ffffff').rect(9, 12, 15, 2, '#6cbcd8').rect(23, 14, 2, 4, '#cfd6e2').rect(15, 4, 2, 8, '#8c94a8').rect(15, 3, 6, 2, '#c8d0dc').rect(20, 5, 1, 2, '#8c94a8').rect(20, 7, 1, 5, '#a4d4e6').rect(3, 6, 4, 5, '#6fa8c9').rect(27, 5, 4, 6, LEAF[1]).rect(28, 3, 2, 3, LEAF[2]); for (const x of [3, 17]) s.rect(x, 20, 13, 10, '#cdbb98').rect(x + 1, 21, 11, 8, '#f3e9d2'); knob(s, 14, 24, 18, 24); s.rect(1, 31, 32, 1, '#8f7c60'); });
    case 'table': return make(27, (s, h) => { legs(s, h, [3, 28], W4[0], 9); s.rect(4, 18, 26, 2, W4[1]); s.rect(1, 9, 32, 7, W4[3]).rect(1, 9, 32, 1, '#dcb07c').rect(1, 16, 32, 2, W4[1]).rect(9, 9, 15, 7, '#f3e3c3').rect(9, 16, 15, 3, '#d9705c').rect(9, 12, 15, 1, '#d9705c').rect(14, 6, 6, 6, '#6fa8c9').rect(14, 6, 2, 6, '#a4d4e6').rect(15, 3, 1, 3, LEAF[1]).rect(18, 2, 1, 4, LEAF[1]).ell(15.5, 2.5, 2, 1.8, ['#d9604f', '#ff9a8a']).ell(19, 2, 2, 1.8, ['#e0a030', '#ffe08a']).ell(4.5, 12.5, 2.5, 1.8, ['#cfd6e2', '#ffffff']).ell(28.5, 12.5, 2.5, 1.8, ['#cfd6e2', '#ffffff']); });
    case 'roundtable': return make(24, (s, h) => { s.rect(8, 14, 3, 7, W4[1]).rect(5, 21, 9, 2, W4[0]).ell(9, 11, 8, 4.4, [W4[2], W4[3], '#dcb07c']).rect(4, 14, 10, 1, W4[1]).ell(8, 8, 3.4, 2.8, ['#4d7ea8', '#8fb8d8', '#dcecf6']).rect(11, 7, 2, 1, '#8fb8d8').px(7, 5, '#ffd86a').rect(13, 10, 3, 2, '#ffffff'); });
    case 'chair': return make(25, (s, h) => { legs(s, h, [4, 12], W4[0], 6); s.rect(4, 2, 10, 12, W4[2]).rect(4, 2, 10, 2, W4[3]).rect(6, 6, 6, 6, W4[0]).rect(8, 5, 2, 8, W4[2]).rect(3, 13, 12, 4, '#c8553d').rect(3, 13, 12, 1, '#ee8a6e').rect(3, 17, 12, 1, W4[1]); });
    case 'armchair': return make(25, (s, h) => { const a = ['#2f6668', '#478a84', '#6db3a4', '#a3dccb']; s.rect(3, 2, 12, 13, a[1]).rect(4, 1, 10, 2, a[2]).rect(5, 4, 8, 8, a[2]).dots(a[0], 7, 6, 11, 6, 9, 9).rect(1, 9, 4, 12, a[2]).rect(1, 9, 4, 1, a[3]).rect(13, 9, 4, 12, a[1]).rect(13, 9, 4, 1, a[2]).rect(5, 13, 8, 4, a[3]).rect(5, 17, 8, 4, a[1]); legs(s, h, [2, 14], W4[0], 3); });
    case 'sofa': return make(26, (s, h) => { const a = ['#8a3b45', '#b5525a', '#d97a74', '#f3ab9a']; s.rect(3, 3, 28, 13, a[1]).rect(4, 2, 26, 2, a[2]).rect(17, 4, 1, 9, a[0]).rect(1, 9, 5, 13, a[2]).rect(1, 9, 5, 1, a[3]).rect(28, 9, 5, 13, a[1]).rect(28, 9, 5, 1, a[2]).rect(6, 13, 11, 4, a[3]).rect(17, 13, 11, 4, a[2]).rect(6, 17, 22, 5, a[1]).rect(6, 17, 22, 1, a[0]).rect(7, 7, 7, 7, '#ffd86a').rect(7, 7, 7, 1, '#fff0b0').rect(9, 9, 3, 3, '#e0a030'); legs(s, h, [3, 29], W4[0], 3); });
    case 'bookcase': return make(46, (s, h) => { s.rect(1, 2, 32, 41, W4[1]).rect(1, 1, 32, 3, W4[3]).rect(3, 5, 28, 36, '#3f2a30'); const cs = ['#d9604f', '#4d7ea8', '#e8a83a', '#5a9f6a', '#8a62ad', '#f3e3c3', '#33748a']; for (let r = 0; r < 3; r++) { const y = 5 + r * 12; let x = 4, i = 0; while (x < 29) { const w = 2 + (hash(i, r, 3) * 2 | 0), t = hash(i, r, 5) * 3 | 0; if (hash(i, r, 8) > .13) { const c = cs[hash(i, r, 9) * 7 | 0]; s.rect(x, y + 1 + t, w, 9 - t, c).px(x, y + 3 + t, '#fff3dc'); } x += w + (hash(i, r, 6) > .8 ? 1 : 0); i++; } s.rect(3, y + 10, 28, 2, W4[2]).rect(3, y + 10, 28, 1, W4[3]); } s.rect(31, 4, 2, 39, W4[0]).rect(22, 19, 6, 7, '#6fa8c9').rect(23, 17, 4, 3, LEAF[2]); legs(s, h, [2, 30], W4[0], 2); });
    case 'fireplace': return make(52, (s, h) => { const r = rng(5); s.rect(6, 0, 22, 20, ROCK[1]); for (let y = 0; y < 20; y += 5) for (let x = 6 + (y / 5 % 2) * 3; x < 28; x += 7) s.rect(x, y, Math.min(6, 28 - x), 4, ROCK[1 + (r() * 2 | 0)]); s.rect(2, 22, 30, 28, ROCK[1]); for (let y = 23; y < 50; y += 5) for (let x = 2 + (y % 2) * 3; x < 32; x += 7) s.rect(x, y, Math.min(6, 32 - x), 4, ROCK[1 + (r() * 2 | 0)]).rect(x, y, Math.min(6, 32 - x), 1, ROCK[3]); s.rect(1, 18, 32, 4, W4[2]).rect(1, 18, 32, 1, W4[3]).rect(8, 29, 18, 21, '#241a2c').rect(10, 27, 14, 2, '#241a2c').rect(9, 46, 16, 3, W4[0]).rect(11, 44, 12, 2, W4[1]).rect(12, 37, 10, 8, '#e8702c').rect(14, 33, 3, 5, '#e8702c').rect(18, 35, 3, 4, '#f5a63c').rect(14, 39, 6, 6, '#ffb84a').rect(16, 41, 3, 4, '#fff0a0').rect(4, 12, 3, 6, '#fffaf0').rect(5, 10, 1, 2, '#ffb84a').rect(26, 13, 5, 5, '#6fa8c9'); });
    case 'clock': return make(46, s => { s.rect(3, 2, 12, 13, D[2]).rect(2, 1, 14, 2, D[3]).ell(9, 8.5, 4.6, 4.6, ['#e9d9b0', '#fff9e8']).line(9, 8, 9, 5, INK).line(9, 8, 11, 9, INK).rect(4, 15, 10, 21, D[1]).rect(6, 17, 6, 17, '#2a1f3d').rect(8, 17, 1, 11, '#e0a030').ell(8.5, 29, 2.4, 2.4, ['#e0a030', '#ffe08a']).rect(2, 36, 14, 8, D[2]).rect(2, 36, 14, 1, D[3]).rect(4, 38, 10, 4, D[1]); });
    case 'gramophone': return make(34, (s, h) => { s.rect(2, 19, 14, 9, D[2]).rect(2, 19, 14, 1, D[3]).rect(4, 22, 10, 3, D[1]).ell(7, 18, 5, 1.8, ['#2a1f3d', '#4a3a5d']).rect(11, 11, 2, 7, '#c98a2a').ell(9, 6.5, 7, 5.6, ['#a86a1c', '#e0a030', '#ffd86a', '#fff0b0']).ell(9.5, 7, 3.4, 2.6, ['#5a3414', '#8a5a1c']); legs(s, h, [3, 13], D[0], 5); });
    case 'aquarium': return make(38, (s, h) => { s.rect(2, 25, 30, 10, D[1]).rect(2, 25, 30, 1, D[3]).rect(4, 28, 12, 6, D[2]).rect(18, 28, 12, 6, D[2]); knob(s, 14, 31, 19, 31); s.rect(2, 3, 30, 22, '#3f98c4').rect(2, 3, 30, 3, '#8fd6e6').rect(1, 1, 32, 2, '#5a5f73').rect(3, 21, 28, 4, '#ecd29a').rect(6, 13, 1, 9, LEAF[2]).rect(8, 10, 1, 12, LEAF[1]).rect(26, 12, 1, 10, LEAF[2]).rect(28, 15, 1, 7, LEAF[3]).ell(20, 20.5, 3, 2, ROCK).rect(12, 9, 5, 3, '#ff9a4a').rect(17, 8, 2, 5, '#ff9a4a').px(12, 10, INK).rect(20, 14, 4, 2, '#ffe08a').rect(24, 13, 1, 4, '#ffe08a').px(20, 14, INK).rect(4, 5, 1, 14, '#d9f4f4').dots('#d9f4f4', 10, 7, 11, 5, 23, 9); });
    case 'floorlamp': return make(44, s => { s.rect(8, 14, 2, 26, '#8a6a3a').rect(8, 14, 1, 26, '#c9a05a').rect(4, 40, 10, 2, '#8a6a3a').rect(4, 5, 10, 10, '#ffe6a0').rect(5, 2, 8, 3, '#fff6d4').rect(3, 11, 12, 4, '#f7cf74').rect(3, 14, 12, 1, '#d98f3c').rect(12, 16, 1, 4, '#c9a05a'); });
    case 'catbed': return make(17, s => { s.ell(9, 10, 8, 5.5, ['#7a4f2c', '#b17f4a', '#d9ab6a']).ell(9, 9, 5.6, 3.2, ['#c8553d', '#e88a70', '#f7b8a0']); for (let i = 0; i < 5; i++) s.px(3 + i * 3, 13, '#7a4f2c'); });
    case 'fern': case 'bigleaf': case 'flowers': return make(id === 'bigleaf' ? 40 : 30, (s, h) => {
      s.rect(4, h - 12, 10, 10, '#c8703d').rect(3, h - 13, 12, 3, '#e29563').rect(12, h - 10, 2, 8, '#9a4f2a').rect(5, h - 2, 8, 1, '#9a4f2a');
      if (id === 'fern') for (let i = -4; i < 5; i++) { const a = i / 4; s.line(9, h - 13, 9 + a * 7, h - 24 + Math.abs(a) * 8, LEAF[1 + (i & 1)]).line(9 + a * 7, h - 24 + Math.abs(a) * 8, 9 + a * 8, h - 19 + Math.abs(a) * 7, LEAF[2]); }
      else if (id === 'bigleaf') { s.rect(8, 10, 2, h - 23, LEAF[0]); for (const [x, y, r] of [[5, 17, 4], [13, 15, 4], [6, 8, 4.4], [12, 6, 4.4], [9, 21, 3.6]]) s.ell(x, y, r, r * .8, LEAF).line(x - 2, y, x + 2, y, LEAF[0]); }
      else for (const [x, y, c] of [[5, 11, 0], [13, 10, 1], [9, 7, 2], [6, 5, 1], [12, 5, 0]]) s.line(9, h - 13, x, y, LEAF[1]).ell(x, y, 2.6, 2.4, [['#c0394f', '#ff8a90', '#ffd0d0'], ['#d9962a', '#ffd86a', '#fff3b8'], ['#7a5ab0', '#b69ae0', '#e8dcff']][c]);
    });
    case 'rug_teal': return make(32, s => { s.rect(1, 1, 48, 30, '#2f6668').rect(3, 3, 44, 26, '#5b97a0').rect(6, 6, 38, 20, '#f1dfb8').rect(8, 8, 34, 16, '#5b97a0'); for (let i = 0; i < 5; i++) { const x = 13 + i * 6; for (let k = 0; k < 4; k++) s.rect(x - k, 12 + k, k * 2 + 1, 1, '#ffd86a').rect(x - k, 19 - k, k * 2 + 1, 1, '#ffd86a'); s.rect(x, 15, 1, 2, '#d9705c'); } for (let y = 2; y < 30; y += 2) s.px(0, y, '#f1dfb8').px(49, y, '#f1dfb8'); }, false);
    case 'rug_red': return make(48, s => { s.rect(1, 1, 64, 46, '#7d2f3c').rect(3, 3, 60, 42, '#c0504a').rect(6, 6, 54, 36, '#f3d79a').rect(8, 8, 50, 32, '#a83f45'); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { const X = 13 + x * 8, Y = 13 + y * 7, c = (x + y) % 2 ? '#f3d79a' : '#4f8f8a'; s.rect(X - 1, Y, 3, 1, c).rect(X, Y - 1, 1, 3, c).dots('#ffffff', X, Y); } for (let i = 0; i < 16; i++) s.rect(4 + i * 4, 4, 2, 1, '#ffd86a').rect(4 + i * 4, 43, 2, 1, '#ffd86a'); for (let y = 2; y < 46; y += 2) s.px(0, y, '#f3d79a').px(65, y, '#f3d79a'); }, false);
    case 'rug_round': return make(48, s => { for (const [r, c] of [[24, '#6a4a7d'], [22, '#a884c4'], [18, '#f4e9f7'], [15, '#a884c4'], [11, '#f0a3ab'], [7, '#fff3dc'], [3, '#a884c4']]) s.ell(25, 24, r, r * .94, [c]); for (let y = 0; y < 48; y++) for (let x = 0; x < 50; x++) if (s.get(x, y) && hash(x, y, 4) > .9) s.px(x, y, mix(s.get(x, y), '#ffffff', .25)); }, false);
    case 'window': return make(30, s => { s.rect(5, 3, 24, 22, W4[0]).rect(6, 4, 22, 20, '#fff3dc').rect(8, 6, 18, 16, '#8fd0e4').rect(8, 16, 18, 6, '#8cc66a').rect(8, 15, 7, 2, '#6cab5a').rect(20, 14, 6, 3, '#6cab5a').rect(16, 6, 2, 16, '#fff3dc').rect(8, 13, 18, 1, '#fff3dc').rect(4, 25, 26, 3, W4[3]).rect(4, 27, 26, 1, W4[1]).rect(1, 1, 32, 2, W4[2]).rect(1, 1, 32, 1, W4[3]); for (const [x, d] of [[2, 1], [26, -1]]) { s.rect(x, 3, 6, 20, '#d9705c'); for (let i = 0; i < 6; i += 2) s.rect(x + i, 3, 1, 20, '#ee9a80'); s.rect(x, 15, 6, 2, '#ffd86a'); } });
    case 'art_hill': return make(24, s => { s.rect(3, 2, 28, 19, '#b5823c').rect(3, 2, 28, 1, '#ffd86a').rect(5, 4, 24, 15, '#a9d8e6').ell(24, 8, 2.6, 2.6, ['#ffe08a', '#fff6c8']).ell(11, 18, 9, 6, ['#4f9a5a', '#7cc06a']).ell(24, 19, 9, 6, ['#3f8552', '#5fae62']).rect(5, 19, 24, 2, '#b5823c').rect(11, 10, 4, 3, '#fff3dc').rect(10, 9, 6, 1, '#d9604f').rect(8, 6, 5, 1, '#ffffff'); });
    case 'art_sea': return make(22, s => { s.rect(2, 2, 14, 17, D[1]).rect(2, 2, 14, 1, D[3]).rect(4, 4, 10, 13, '#ffd9b0').rect(4, 10, 10, 7, '#2f7fae').rect(4, 12, 4, 1, '#8fd6e6').rect(9, 14, 4, 1, '#8fd6e6').rect(8, 5, 1, 6, W4[0]).rect(9, 5, 3, 4, '#ffffff').rect(6, 10, 6, 2, '#c8553d'); });
    case 'shelf': return make(24, s => { s.rect(1, 17, 32, 3, W4[3]).rect(1, 19, 32, 1, W4[1]).rect(5, 20, 2, 3, W4[0]).rect(27, 20, 2, 3, W4[0]).rect(3, 9, 5, 8, '#e8a83a').rect(3, 8, 5, 1, '#fff3dc').rect(10, 11, 5, 6, '#6fa8c9').rect(10, 10, 5, 1, '#dcecf6').rect(18, 12, 5, 5, '#c8703d').rect(17, 6, 3, 6, LEAF[2]).rect(20, 8, 4, 4, LEAF[1]).rect(18, 5, 2, 2, LEAF[3]).rect(26, 7, 3, 10, '#d9604f').rect(29, 9, 2, 8, '#4d7ea8'); });
    case 'mirror': return make(26, s => { s.ell(9, 12, 7.6, 10.6, ['#8a5a1c', '#c98a2a', '#ffd86a']).ell(9, 12, 5.6, 8.6, ['#9cc8d8', '#c4e4ec', '#f2fbff']).line(6, 14, 11, 7, '#ffffff').rect(8, 0, 2, 2, '#ffd86a'); });
    case 'trophy': return make(22, s => { s.ell(9, 11, 8, 8, [W4[1], W4[2], W4[3]]).ell(9, 11, 6.4, 6.4, [W4[1], W4[1], W4[2]]); const p = FISH.perch.pal; s.ell(8, 11, 5, 2.8, p).rect(12, 9, 1, 4, p[1]).rect(13, 8, 2, 6, p[1]).rect(6, 9, 1, 4, FISH.perch.stripe).rect(9, 9, 1, 4, FISH.perch.stripe).px(4, 10, INK); });
  }
  return make(18, s => s.rect(2, 2, wd - 4, 14, WOOD[2]));
}
const furnitureImg = id => furnitureArt[id] ||= furnitureSprite(id);

// ---------- state ----------
const starterHome = () => ({
  size: 0, wall: 'cream', floor: 'oak', walls: ['cream'], floors: ['oak'], stored: {},
  items: [['stove', 1, 3], ['counter', 3, 3], ['bookcase', 6, 3], ['bed', 10, 3], ['nightstand', 9, 3], ['fern', 1, 8], ['rug_teal', 5, 5], ['table', 3, 6], ['chair', 2, 6], ['chest', 11, 6], ['window', 7, 1], ['art_hill', 4, 1], ['art_sea', 9, 1]].map(([id, x, y]) => ({ id, x, y }))
});
// A shared house gets a wing: a master bedroom, then one small bedroom for each player after the second.
const wingWidth = () => { const n = S.players || 1; return n > 1 ? 7 + 5 * (n - 2) : 0; };
const houseDims = () => ({ w: HOUSE_SIZES[S.home.size].w + wingWidth(), h: HOUSE_SIZES[S.home.size].h });
// Columns that carry a low dividing wall. Each has a doorway at the bottom, three tiles tall.
const partitions = () => { const n = S.players || 1, w = HOUSE_SIZES[S.home.size].w; return n > 1 ? [w - 1, ...Array.from({ length: n - 2 }, (_, i) => w + 6 + 5 * i)] : []; };
const partitionAt = (x, y) => y < houseDims().h - 4 && partitions().includes(x);
function furnishWing() {
  const n = S.players || 1, w = HOUSE_SIZES[S.home.size].w, add = (id, x, y) => S.home.items.push({ id, x, y });
  if (n < 2) return;
  add('bed_master', w + 1, 3); add('wardrobe', w + 4, 3); add('window', w + 2, 1); add('rug_red', w + 1, 6); add('fern', w + 5, 8);
  for (let i = 0; i < n - 2; i++) { const p = w + 6 + 5 * i; add('bed', p + 1, 3); add('nightstand', p + 3, 3); add('window', p + 1, 1); add('rug_round', p + 1, 5); }
}
function comfort() { const seen = new Set(), H = S.home; let c = (H.wall !== 'cream' ? 4 : 0) + (H.floor !== 'oak' ? 4 : 0) + H.size * 10; for (const f of H.items) c += seen.has(f.id) ? 1 : FURNITURE[f.id].c; for (const f of H.items) seen.add(f.id); return c; }
const comfortEnergy = () => Math.min(80, Math.floor(comfort() / 3));
function rebuildHouse(repaint = true) {
  const d = houseDims(), L = LOCS.house; L.w = d.w; L.h = d.h; L.solid = new Uint8Array(d.w * d.h);
  for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (y < 3 || x < 1 || x > d.w - 2 || y > d.h - 2) L.solid[y * d.w + x] = 1;
  for (const x of partitions()) for (let y = 3; y < d.h - 4; y++) L.solid[y * d.w + x] = 1;
  L.solid[(d.h - 1) * d.w + DOOR_X] = 0;
  for (const f of S.home.items) if (kindOf(f.id) === 'floor') for (let j = 0; j < FURNITURE[f.id].h; j++) for (let i = 0; i < FURNITURE[f.id].w; i++) L.solid[(f.y + j) * d.w + f.x + i] = 1;
  S.maxEnergy = 120 + comfortEnergy(); S.energy = Math.min(S.energy, S.maxEnergy);
  if (repaint) paintHouse();
}
const furnitureAt = (x, y) => S.home.items.find(f => kindOf(f.id) === 'floor' && x >= f.x && x < f.x + FURNITURE[f.id].w && y >= f.y && y < f.y + FURNITURE[f.id].h);

// Returns '' when the piece fits there, or the reason why not.
function fitProblem(id, x, y, self) {
  const F = FURNITURE[id], k = kindOf(id), d = houseDims(), over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  if (k === 'wall') { if (y !== 1 || x < 1 || x + F.w > d.w - 1) return 'That hangs on the back wall.'; }
  else if (x < 1 || y < 3 || x + F.w > d.w - 1 || y + F.h > d.h - 1) return 'It does not fit there.';
  if (partitions().some(p => p >= x && p < x + F.w && (k === 'wall' || y < d.h - 4))) return 'A dividing wall is there.';
  for (const f of S.home.items) if (f !== self && kindOf(f.id) === k && over({ x, y, w: F.w, h: F.h }, { x: f.x, y: f.y, w: FURNITURE[f.id].w, h: FURNITURE[f.id].h })) return 'Something is already there.';
  if (k !== 'floor') return '';
  // The doorway must stay open and everything you use must stay reachable.
  const w = d.w, blocked = new Set(), add = (F2, X, Y) => { for (let j = 0; j < F2.h; j++) for (let i = 0; i < F2.w; i++) blocked.add((Y + j) * w + X + i); };
  add(F, x, y); for (const p of partitions()) for (let j = 3; j < d.h - 4; j++) blocked.add(j * w + p); for (const f of S.home.items) if (f !== self && kindOf(f.id) === 'floor') add(FURNITURE[f.id], f.x, f.y);
  const start = (d.h - 2) * w + DOOR_X; if (blocked.has(start)) return 'Keep the doorway clear.';
  const seen = new Set([start]), q = [start]; for (const c of q) for (const n of [c + 1, c - 1, c + w, c - w]) { const X = n % w, Y = n / w | 0; if (X < 1 || X > w - 2 || Y < 3 || Y > d.h - 2 || seen.has(n) || blocked.has(n)) continue; seen.add(n); q.push(n); }
  for (const f of [{ id, x, y }, ...S.home.items.filter(f => f !== self)]) { const G = FURNITURE[f.id]; if (!G.use || kindOf(f.id) !== 'floor') continue; let ok = false; for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) for (const [a, b] of DIR) if (seen.has((f.y + j + b) * w + f.x + i + a)) ok = true; if (!ok) return `You could not reach the ${G.n.toLowerCase()}.`; }
  return '';
}
function firstSpot(id) { const d = houseDims(), k = kindOf(id); for (let y = k === 'wall' ? 1 : 3; y < (k === 'wall' ? 2 : d.h - 1); y++) for (let x = 1; x < d.w - 1; x++) if (!fitProblem(id, x, y)) return [x, y]; return null; }

// ---------- decorate mode: drag to move, buttons to flip or put away ----------
const DECOR = { on: false, sel: null, drag: null, bad: '', from: null, pan: 0 };
function startDecor() { if (S.loc !== 'house') return; DECOR.on = true; DECOR.sel = null; P.path = null; Input.release(); P.x = DOOR_X * 16 + 8; P.y = (houseDims().h - 2) * 16 + 11; P.dir = 1; UI.decor(); resize(); DECOR.pan = P.x - view.w / 2; snapCamera(); }
function stopDecor() { DECOR.on = false; DECOR.sel = DECOR.drag = null; rebuildHouse(); UI.decor(); resize(); Save.write(true); }
const boxOf = f => { const im = furnitureImg(f.id), F = FURNITURE[f.id], X = f.x * 16 - 1, B = kindOf(f.id) === 'wall' ? 38 : (f.y + F.h) * 16; return { im, x: X, y: B - im.height, b: B }; };
const ORDER = { rug: 0, wall: 1, floor: 2 };
function decorDown(wx, wy) {
  const hits = S.home.items.filter(f => { const b = boxOf(f); return wx >= b.x && wx < b.x + b.im.width && wy >= b.y && wy < b.b; }).sort((a, b) => ORDER[kindOf(b.id)] - ORDER[kindOf(a.id)] || boxOf(b).b - boxOf(a).b), f = hits[0] || null;
  DECOR.sel = f; DECOR.bad = ''; DECOR.from = f ? null : wx - cam.x; DECOR.drag = f ? { ox: wx - f.x * 16, oy: wy - f.y * 16, x: f.x, y: f.y } : null; if (f) Sound.play('ui'); UI.decor();
}
function decorMove(wx, wy) { if (DECOR.from !== null && DECOR.from !== undefined) { const at = wx - cam.x, max = houseDims().w * 16 - view.w; DECOR.pan = clamp(clamp(DECOR.pan, 0, Math.max(0, max)) - (at - DECOR.from), 0, Math.max(0, max)); DECOR.from = at; snapCamera(); return; } const g = DECOR.drag, f = DECOR.sel; if (!g || !f) return; const x = Math.round((wx - g.ox) / 16), y = kindOf(f.id) === 'wall' ? 1 : Math.round((wy - g.oy) / 16); if (x === f.x && y === f.y) return; f.x = x; f.y = y; DECOR.bad = fitProblem(f.id, x, y, f); }
function decorUp() { DECOR.from = null; const g = DECOR.drag, f = DECOR.sel; if (!g) return; DECOR.drag = null; if (DECOR.bad) { UI.toast(DECOR.bad); Sound.play('no'); f.x = g.x; f.y = g.y; DECOR.bad = ''; } else if (f.x !== g.x || f.y !== g.y) { Sound.play('plant'); rebuildHouse(false); } }
function decorStore() { const f = DECOR.sel; if (!f) return; if (FURNITURE[f.id].use === 'sleep' && S.home.items.filter(i => FURNITURE[i.id].use === 'sleep').length < 2) { UI.toast('You need at least one bed.'); Sound.play('no'); return; } if (FURNITURE[f.id].use === 'chest' && S.home.items.filter(i => i.id === 'chest').length < 2 && S.chest.some(Boolean)) { UI.toast('Empty the chest first.'); Sound.play('no'); return; } S.home.items.splice(S.home.items.indexOf(f), 1); S.home.stored[f.id] = (S.home.stored[f.id] || 0) + 1; DECOR.sel = null; rebuildHouse(false); Sound.play('pick'); UI.decor(); }
function decorPlace(id) { const p = firstSpot(id); if (!p) { UI.toast('There is no room for that. Put something away first.'); Sound.play('no'); return; } if (!--S.home.stored[id]) delete S.home.stored[id]; const f = { id, x: p[0], y: p[1] }; S.home.items.push(f); DECOR.sel = f; rebuildHouse(false); Sound.play('plant'); UI.decor(); }
function buyFurniture(id) { const F = FURNITURE[id]; spend(F.cost); (F.need || []).forEach(([i, n]) => take(i, n)); S.home.stored[id] = (S.home.stored[id] || 0) + 1; S.stats.furnished++; }

// ---------- painting the room ----------
function wallPixel(w, x, y) {
  if (w.pat === 'stripe') return x % 12 < 5 ? w.a : x % 12 === 5 || x % 12 === 11 ? mix(w.a, w.b, .5) : w.b;
  if (w.pat === 'dot') { const a = x % 10, b = (y + (x / 10 & 1) * 5) % 10; return (a === 4 || a === 5) && (b === 4 || b === 5) ? w.b : w.a; }
  if (w.pat === 'leaf') { const a = x % 14, b = (y + (x / 14 & 1) * 6) % 12; return (a === 6 && b > 2 && b < 10) || (b === 5 && (a === 4 || a === 8)) || (b === 4 && (a === 3 || a === 9)) || (b === 7 && (a === 5 || a === 7)) ? w.b : w.a; }
  if (w.pat === 'log') { const k = y % 8; return k === 7 ? w.trim : k === 0 ? mix(w.a, '#ffffff', .22) : k > 4 ? w.b : hash(x >> 2, y, 3) > .85 ? w.b : w.a; }
  const h = hash(x, y, 21); return h > .994 ? w.b : h > .985 ? mix(w.a, w.b, .4) : y > 26 ? mix(w.a, '#6a5a9a', (y - 26) / 30) : w.a;
}
function floorPixel(f, x, y) {
  const c = f.c, h = hash(x, y, 2);
  if (f.pat === 'board') { const row = y >> 3, sx = x + row % 3 * 13, e = y % 8 === 7 || sx % 40 === 39, n = hash(sx / 40 | 0, row, 3); if (e) return c[0]; if (sx % 40 === 2 && y % 8 === 3) return c[0]; if (y % 8 === 0) return c[3]; return h > .96 || (hash(sx >> 3, y, 6) > .9) ? c[1] : c[n < .3 ? 1 : n > .75 ? 3 : 2]; }
  if (f.pat === 'herring') { const a = Math.floor(x / 8), up = a % 2, v = y + (up ? x % 8 : 7 - x % 8), k = v % 6; return k === 5 || x % 8 === 0 ? c[0] : c[1 + hash(a, v / 6 | 0, 4) * 3 | 0]; }
  if (f.pat === 'check') { const e = x % 16 === 15 || y % 16 === 15, o = (x >> 4) + (y >> 4) & 1; if (e) return c[0]; return x % 16 < 1 || y % 16 < 1 ? mix(c[1 + o], '#ffffff', .35) : h > .97 ? mix(c[1 + o], INK, .1) : c[1 + o]; }
  const row = y >> 3, sx = x + (row % 2) * 7, e = y % 8 === 7 || sx % 15 === 14; return e ? c[0] : c[1 + hash(sx / 15 | 0, row, 7) * 3 | 0];
}
function paintHouse() {
  const d = houseDims(), pw = d.w * 16, ph = d.h * 16, c = makeCanvas(pw, ph), g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const wl = WALLS[S.home.wall], fl = FLOORS[S.home.floor], x0 = 16, x1 = pw - 16, y1 = ph - 16;
  R(0, 0, pw, ph, '#2a2138');
  R(x0 - 5, 0, x1 - x0 + 10, y1 + 5, INK); R(x0 - 4, 1, x1 - x0 + 8, y1 + 3, WOOD[1]); R(x0 - 4, 1, 1, y1 + 3, WOOD[2]); R(x1 + 3, 1, 1, y1 + 3, WOOD[0]); R(x0 - 4, 1, x1 - x0 + 8, 2, WOOD[3]);
  for (let y = 5; y < 48; y++) for (let x = x0; x < x1; x++) R(x, y, 1, 1, wallPixel(wl, x - x0, y));
  // picture rail, panelling and skirting board
  const tr = wl.trim, tl = mix(tr, '#ffffff', .28), td = mix(tr, INK, .35);
  R(x0, 4, x1 - x0, 3, tr); R(x0, 4, x1 - x0, 1, tl); R(x0, 7, x1 - x0, 1, 'rgba(42,31,61,.25)');
  if (wl.pat !== 'log') { R(x0, 36, x1 - x0, 12, mix(tr, '#ffffff', .12)); R(x0, 35, x1 - x0, 2, tl); R(x0, 37, x1 - x0, 1, td); for (let x = x0 + 3; x < x1 - 8; x += 13) { R(x, 40, 10, 5, tr); R(x, 40, 10, 1, td); R(x, 44, 10, 1, tl); } }
  R(x0, 46, x1 - x0, 2, td);
  for (let y = 48; y < y1; y++) for (let x = x0; x < x1; x++) R(x, y, 1, 1, floorPixel(fl, x - x0, y - 48));
  R(x0, 48, x1 - x0, 2, 'rgba(42,31,61,.34)'); R(x0, 50, x1 - x0, 3, 'rgba(42,31,61,.16)'); R(x0, 48, 2, y1 - 48, 'rgba(42,31,61,.2)'); R(x1 - 2, 48, 2, y1 - 48, 'rgba(42,31,61,.12)');
  const walls = partitions(), tints = ['rgba(150,90,170,.16)', 'rgba(70,130,190,.16)', 'rgba(90,160,90,.16)'];
  walls.forEach((p, i) => { const to = walls[i + 1] !== undefined ? walls[i + 1] * 16 : x1; R(p * 16 + 8, 48, to - p * 16 - 8, y1 - 48, tints[i % 3]); });   // each bedroom has its own shade of floor
  for (const p of walls) {          // walls between the rooms, with a doorway at the bottom
    const X = p * 16, Y = (d.h - 4) * 16;
    R(X + 14, 50, 5, Y - 36, 'rgba(42,31,61,.26)');
    R(X + 1, 2, 14, Y - 6, INK); R(X + 2, 3, 12, Y - 8, WOOD[2]); R(X + 2, 3, 3, Y - 8, WOOD[3]); R(X + 12, 3, 2, Y - 8, WOOD[0]);       // the top of the wall
    R(X + 1, Y - 5, 14, 22, INK); for (let y = Y - 4; y < Y + 16; y++) for (let x = X + 2; x < X + 14; x++) R(x, y, 1, 1, wallPixel(wl, x - x0, 14 + y - Y)); R(X + 2, Y - 4, 12, 2, tl); R(X + 2, Y + 10, 12, 4, tr); R(X + 2, Y + 14, 12, 2, td);      // and its end
  }
  // doorway and mat
  const dx = DOOR_X * 16; R(dx - 2, y1 - 1, 20, 17, WOOD[0]); for (let y = y1; y < ph; y++) for (let x = dx; x < dx + 16; x++) R(x, y, 1, 1, floorPixel(fl, x - x0, y - 48)); R(dx - 2, y1, 2, 16, WOOD[2]); R(dx + 16, y1, 2, 16, WOOD[2]);
  R(dx - 1, y1 - 11, 18, 10, '#8f3a35'); R(dx, y1 - 10, 16, 8, '#c8553d'); R(dx + 2, y1 - 8, 12, 4, '#f0c878'); R(dx + 4, y1 - 7, 8, 2, '#c8553d');
  houseImg = c;
}
