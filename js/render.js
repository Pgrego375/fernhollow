// Drawing. The world is drawn small, one canvas pixel per art pixel, then scaled up by a whole number.
const cv = document.getElementById('game'), g2 = cv.getContext('2d');
const view = { w: 320, h: 180, scale: 3, css: 1 }, cam = { x: 0, y: 0 };
const lightCv = makeCanvas(8, 8), lg = lightCv.getContext('2d');
let mouseTile = null, mouseAt = null, cursorNow = '';
const CURSOR = {};
function cursorFor(id) { return CURSOR[id] ||= (() => { const im = icon(id), c = makeCanvas(36, 36), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, 36, 36); const [x, y] = id === 'hand' ? [18, 14] : [30, 5]; return `url(${c.toDataURL()}) ${x} ${y}, pointer`; })(); }
function setCursor() {
  let c = 'pointer'; if (mouseAt && !title && !paused) { const a = critterAt(...mouseAt); if (a && needsPet(a) && !a.a?.ready) c = cursorFor('hand'); else if (isDungeon(S.loc) && swordHeld()) c = cursorFor(held()); } else if (DECOR.on) c = DECOR.drag ? 'grabbing' : 'grab';
  if (c !== cursorNow) cv.style.cursor = cursorNow = c;
}
function resize() {
  const dpr = Math.min(3, window.devicePixelRatio || 1), W0 = innerWidth * dpr, H0 = innerHeight * dpr;
  view.scale = Math.max(1, Math.round(Math.min(W0 / (12.5 * 16), H0 / (14.5 * 16)))); if (DECOR.on) { const d = houseDims(); view.scale = Math.max(1, Math.min(view.scale, Math.floor((H0 - 250 * dpr) / (d.h * 16)), Math.floor(W0 / (Math.min(d.w, 15) * 16)))); }
  view.w = Math.ceil(W0 / view.scale); view.h = Math.ceil(H0 / view.scale); view.css = view.scale / dpr;
  lb.width = view.w * view.scale; lb.height = view.h * view.scale; lb.style.width = view.w * view.css + 'px'; lb.style.height = view.h * view.css + 'px';
  cv.width = lightCv.width = view.w; cv.height = lightCv.height = view.h; cv.style.width = view.w * view.css + 'px'; cv.style.height = view.h * view.css + 'px'; if (S) snapCamera();
}
function camGoal() {
  const L = LOCS[S.loc], mw = L.w * 16, mh = L.h * 16, f = (p, v, m) => m <= v ? (m - v) / 2 : clamp(p - v / 2, 0, m - v);
  if (DECOR.on) return [mw <= view.w ? (mw - view.w) / 2 : clamp(DECOR.pan, 0, mw - view.w), (mh - view.h + 232 / view.css) / 2];
  return [f(P.x, view.w, mw), f(P.y - 8, view.h, mh)];
}
function snapCamera() { [cam.x, cam.y] = camGoal(); }

const SOIL = {}, GLOW = {};
function soilTile(m, wet, win) {     // m bits: 1 left, 2 right, 4 up, 8 down neighbours
  return SOIL[m + '-' + wet + win] ||= (() => {
    const s = new Sp(16, 16), c = wet ? ['#4a3036', '#5f3f3c', '#6d4a42', '#7d5648'] : ['#7a5038', '#966645', '#aa7850', '#bd8b60'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const L = !(m & 1), R = !(m & 2), U = !(m & 4), D = !(m & 8), e = (L && x < 1) || (R && x > 14) || (U && y < 1) || (D && y > 14); if (e) continue;
      const cr = (a, b, q) => a && b && q < 4; if (cr(L, U, x + y) || cr(R, U, 15 - x + y) || cr(L, D, x + 15 - y) || cr(R, D, 30 - x - y)) continue;
      const k = y % 5, h = hash(x, y, m); let l = k === 0 ? 3 : k === 4 ? 0 : k === 3 ? 1 : 2; if (h > .93) l = 3; if (h < .06) l = 1; if ((L && x < 2) || (U && y < 2)) l = 0; s.px(x, y, c[l]);
    } return s.canvas();
  })();
}
function glow(r, col) { return GLOW[r + col] ||= (() => { const c = makeCanvas(r * 2, r * 2), g = c.getContext('2d'), a = g.createRadialGradient(r, r, 0, r, r, r); a.addColorStop(0, col); a.addColorStop(.45, col + '88'); a.addColorStop(1, col + '00'); g.fillStyle = a; g.fillRect(0, 0, r * 2, r * 2); return c; })(); }
const clouds = (() => { const c = makeCanvas(256, 256), g = c.getContext('2d'); g.fillStyle = '#20163a'; const n = (x, y, p) => { const f = 256 / p, a = x / f, b = y / f, w = v => ((v % p) + p) % p, i = Math.floor(a), j = Math.floor(b); let u = a - i, v = b - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (A, B) => hash(w(A), w(B), p); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; for (let y = 0; y < 256; y += 2) for (let x = 0; x < 256; x += 2) if (n(x, y, 3) * .65 + n(x, y, 8) * .35 > .57) g.fillRect(x, y, 2, 2); return c; })();

const TINT = [[360, '#ffdcc4'], [440, '#fff4e6'], [560, '#ffffff'], [990, '#ffffff'], [1110, '#ffcf9a'], [1185, '#d58fa0'], [1250, '#7a6bb4'], [1330, '#4b4a94'], [1560, '#3f4088']];
function ambientLight() {
  if (isDungeon(S.loc)) return S.loc === 'cave' ? '#4a4272' : S.loc === 'cave2' ? '#41607a' : S.loc === 'cave3' ? '#77484a' : '#6a3c68';
  if (S.loc === 'hall') return '#8a80b4';
  if (S.loc === 'arena') return '#fff0dc';
  if (S.loc === 'hideout') return '#6c7060';
  if (S.loc === 'race') return '#ffffff';
  if (S.loc === 'house') return mix('#ffffff', '#a391bd', clamp((S.time - 1080) / 150, 0, 1));
  let c = TINT[TINT.length - 1][1]; for (let i = 1; i < TINT.length; i++) if (S.time < TINT[i][0]) { const [a, x] = TINT[i - 1], [b, y] = TINT[i]; c = mix(x, y, clamp((S.time - a) / (b - a), 0, 1)); break; }
  if (S.weather === 'rain') c = hex(rgb(c).map((v, i) => v * [.74, .8, .92][i])); if (S.weather === 'snow') c = hex(rgb(c).map((v, i) => v * [.9, .94, 1][i])); return c;
}

function render() {
  if (title && Co.on) return;      // the lobby is open, so the title scene stays as it was
  labels = [];
  if (!title && !!S.built.green !== paintedGreen) showSeason();
  setCursor();
  const g = g2, [gx, gy] = camGoal(), k = title ? 1 : .22; cam.x += (gx - cam.x) * k; cam.y += (gy - cam.y) * k;
  const quake = shake > 0 ? Math.sin(T * 90) * shake * 12 : 0, cx = Math.round(cam.x + quake), cy = Math.round(cam.y + quake * .6), cave = isDungeon(S.loc), hall = S.loc === 'hall', out = S.loc === 'out', pen = PENS[S.loc], grove = S.loc === 'grove', vw = view.w, vh = view.h;
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.fillStyle = cave ? '#1c1430' : '#2a2138'; g.fillRect(0, 0, vw, vh);
  g.translate(-cx, -cy); g.drawImage(out ? groundImg : cave ? caveImg : pen ? penImg(S.loc) : grove ? groveImg : hall ? hallImg : inArena() ? paintArena() : S.loc === 'race' ? paintTrack() : S.loc === 'island' ? paintIsland() : houseImg, 0, 0);
  const lights = [], list = [], add = (y, f) => list.push([y, f]), sh = (w, x, y) => { const s = ART.shadow[w]; g.drawImage(s, Math.round(x - w / 2), Math.round(y - s.height / 2)); };
  const lamp = clamp((S.time - 1110) / 130, 0, 1), night = lamp > 0;
  if (out && !S.boat) labels.push({ x: 42 * 16, y: 47 * 16 - 10, text: `${BOAT_PRICE.toLocaleString('en-US')} g` });
  if (out) {
    const x0 = Math.max(0, (cx >> 4) - 2), x1 = Math.min(W - 1, (cx + vw >> 4) + 2), y0 = Math.max(0, (cy >> 4) - 1), y1 = Math.min(H - 1, (cy + vh >> 4) + 4);
    // moving water highlights
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (terrain[y * W + x] === G_WATER) {
      const h = hash(x, y, 31), t = (T * .35 + h * 7) % 1.6; if (t < 1) { const l = Math.round(Math.sin(t * Math.PI) * 5); g.fillStyle = 'rgba(217,244,244,.75)'; g.fillRect(x * 16 + 3 + h * 6 - l / 2 + t * 3 | 0, y * 16 + 4 + hash(x, y, 32) * 9 | 0, l, 1); }
    }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const key = K(x, y), s = S.soil[key], o = S.obj[key], X = x * 16, Y = y * 16;
      if (s) {
        const m = (S.soil[K(x - 1, y)] ? 1 : 0) | (S.soil[K(x + 1, y)] ? 2 : 0) | (S.soil[K(x, y - 1)] ? 4 : 0) | (S.soil[K(x, y + 1)] ? 8 : 0); g.drawImage(soilTile(m, s.w ? 1 : 0, 0), X, Y);
        if (s.c) { const st = stageOf(s.c), im = cropImg(s.c.id, st), sway = st > 1 ? Math.round(Math.sin(T * 1.6 + x * .9 + y) * .6) : 0; add(Y + (st ? 12 : 1), () => { g.drawImage(im, 0, 0, 18, 18, X - 1 + sway, Y - 14, 18, 18); g.drawImage(im, 0, 18, 18, 10, X - 1, Y + 4, 18, 10); }); }
      }
      if (!o) continue;
      const jig = o.shake > 0 ? Math.round(Math.sin(o.shake * 60) * 1.5) : 0; if (o.shake > 0) o.shake -= 1 / 60;
      if (o.t === 'slab') { const b = icon('slab'); g.fillStyle = 'rgba(42,31,61,.22)'; g.fillRect(X + 1, Y + 2, 14, 13); g.drawImage(b, 2, 3, 14, 13, X, Y + 1, 16, 14); continue; }
      if (o.t === 'tree') {
        if (o.g < 2) { add(Y + 12, () => g.drawImage(ART.sapling[0], X - 2 + jig, Y - 9)); continue; } if (o.g < 4) { add(Y + 12, () => g.drawImage(ART.sapling[1], X - 2 + jig, Y - 9)); continue; }
        const im = o.k === 'pine' ? ART.pine[o.v % 3] : ART.oak[o.v % 6]; sh(26, X + 8, Y + 13); const behind = Math.abs(P.x - X - 8) < 17 && P.y < Y + 9 && P.y > Y - 34;
        add(Y + 14, () => { if (behind) g.globalAlpha = .5; drawTree(g, im, X - 12 + jig, Y - 38, x * 1.7 + y); g.globalAlpha = 1; });
        if (Math.random() < .0016 && S.time < 1200) fx.push({ x: X + 8 + rnd(-13, 13), y: Y - 24 + rnd(-8, 8), vx: rnd(-9, 3), vy: rnd(9, 16), life: rnd(1.6, 2.6), t: 0, leaf: 1, c: o.k === 'pine' && season() !== 3 ? '#5f9a5c' : pickOf(FOLIAGE[season()].oak[0].slice(1)) });
      } else {
        const im = { shrub: ART.bush[o.v || 0], rock: ART.rock[o.v || 0], copper: ART.copperRock, gem: ART.gemRock, coal: ART.coalRock, weed: ART.weed[o.v || 0], log: ART.log }[o.t];
        if (im) { if (o.t !== 'weed') sh(14, X + 8, Y + 13); add(Y + 12, () => g.drawImage(im, X + 8 - (im.width >> 1) + jig, Y + 15 - im.height)); }
        else if (o.t === 'fence') { const f = (a, b) => S.obj[K(a, b)]?.t === 'fence', m = (f(x - 1, y) ? 1 : 0) | (f(x + 1, y) ? 2 : 0) | (f(x, y - 1) ? 4 : 0) | (f(x, y + 1) ? 8 : 0); add(Y + 12, () => g.drawImage(ART.fence[m], X - 1, Y - 5)); }
        else if (o.t === 'hive' && o.done) { sh(14, X + 8, Y + 13); add(Y + 11, () => { g.drawImage(icon('hive'), X - 1, Y - 3); bubble(g, X + 8, Y - 6, 'honey'); }); }
        else { const id = o.t === 'forage' ? o.id : o.t, im2 = icon(id); if (o.t !== 'forage') sh(14, X + 8, Y + 13); add(Y + 11, () => { g.drawImage(im2, X - 1, Y - 3); if (o.done) bubble(g, X + 8, Y - 6, 'jam:' + o.id); else if (o.id && o.t === 'jar') { g.fillStyle = CROPS[o.id].pal[1]; g.fillRect(X + 4, Y + 6, 8, 5); } }); if (o.t === 'lantern' && night) lights.push([X + 8, Y + 6, 54, '#ffc46a']); if (o.t === 'furnace') { const st = smeltState(o); if (o.job && st.left) { add(Y + 11.5, () => { g.fillStyle = Math.sin(T * 14) > 0 ? '#ffd86a' : '#ff9a3c'; g.fillRect(X + 6, Y + 10 - (Math.sin(T * 9) > 0 ? 1 : 0), 4, 4); for (let i = 0; i < 3; i++) { const t = (T * .5 + i / 3) % 1; g.globalAlpha = (1 - t) * .6; g.fillStyle = '#d8d0dc'; const r = 2 + t * 4 | 0; g.fillRect(X + 7 + Math.sin(t * 6 + i) * 2 + t * 5 | 0, Y - 4 - t * 20 | 0, r, r); } g.globalAlpha = 1; }); lights.push([X + 8, Y + 10, 40, '#ff9a4a']); } if (st.ready > 0) add(Y + 11.6, () => bubble(g, X + 8, Y - 6, o.job.id)); } }
      }
    }
    drawGreenhouse(g, add, S.built.green);
    drawIronFence(g, add, S.gate);
    if (!S.woods) add(20 * 16 - 1, () => g.drawImage(ART.log2, 2 * 16 - 8, WOODS.y0 * 16 - 6));
    for (const b of BUILDINGS) {
      const X = b.x * 16, Y = (b.y + 1) * 16; if (X > cx + vw || X + b.w * 16 < cx || Y < cy || Y - 90 > cy + vh) continue; const q = ART[['coop', 'barn', 'mill', 'silo'].includes(b.id) && !S.built[b.id] ? b.id + 'Old' : b.id];
      if (b.id === 'silo') { add(Y - 3, () => g.drawImage(q, X, Y - q.height)); continue; }
      g.fillStyle = 'rgba(32,22,58,.26)'; g.fillRect(X + 3, Y - 2, b.w * 16 - 2, 5); g.fillRect(X + b.w * 16 - 6, Y - 20, 8, 22);
      const behind = P.x > X - 4 && P.x < X + b.w * 16 + 4 && P.y < Y - b.dy * 16 + 2 && P.y > Y - 90; add(Y - 3, () => { if (behind) g.globalAlpha = .55; g.drawImage(q.img, X, Y - q.img.height); g.globalAlpha = 1; if (night) for (const [wx, wy] of q.wins) { g.fillStyle = '#ffe08a'; g.fillRect(X + wx, Y - q.img.height + wy, 4, 3); g.fillRect(X + wx + 5, Y - q.img.height + wy, 5, 3); g.fillRect(X + wx, Y - q.img.height + wy + 4, 4, 4); g.fillRect(X + wx + 5, Y - q.img.height + wy + 4, 5, 4); } });
      if (night) for (const [wx, wy] of q.wins) lights.push([X + wx + 5, Y - q.img.height + wy + 6, 38, '#ffb85a']);
      if (b.id === 'house' || b.id === 'smith' || b.id === 'cottage') { const px = X + b.w * 16 - 20, py = Y - q.img.height; add(Y - 2, () => { for (let i = 0; i < 4; i++) { const t = (T * .3 + i / 4) % 1; g.globalAlpha = (1 - t) * .5; g.fillStyle = '#f4f0f4'; const r = 2 + t * 5 | 0; g.fillRect(px + Math.sin(t * 5 + i) * 3 + t * 7 - r / 2 | 0, py - 2 - t * 26 | 0, r, r); } g.globalAlpha = 1; }); }
    }
    {      // the mill's sails: they turn once it is mended
      const mb = BUILDINGS.find(b => b.id === 'mill'), mx = mb.door * 16 + 8, base = (mb.y + 1) * 16, my = base - 56;
      add(base - 2, () => { const a = S.built.mill ? T * .9 : .5; g.save(); g.translate(mx, my); g.rotate(a); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillStyle = INK; g.fillRect(-2, 0, 4, 32); g.fillStyle = '#a8774c'; g.fillRect(-1, 0, 2, 31); if (S.built.mill || i % 2) { g.fillStyle = INK; g.fillRect(1, 8, 10, 24); g.fillStyle = S.built.mill ? '#f4ead2' : '#aca097'; g.fillRect(2, 9, 8, S.built.mill ? 22 : 9); } } g.restore(); g.fillStyle = INK; g.fillRect(mx - 3, my - 3, 7, 7); g.fillStyle = '#c99a68'; g.fillRect(mx - 2, my - 2, 5, 5); if (S.built.mill && smeltState(S.mill).ready > 0) bubble(g, mx, base - 20, S.mill.job.id); });
    }
    for (const p of PROPS) {
      const X = p.x * 16, Y = p.y * 16; if (p.off || X < cx - 48 || X > cx + vw + 32 || Y < cy - 48 || Y > cy + vh + 48) continue; let im, ox = 0;
      if (p.t === 'fence') { const f = (a, b) => PROPS.fence.has(K(a, b)), m = (f(p.x - 1, p.y) ? 1 : 0) | (f(p.x + 1, p.y) ? 2 : 0) | (f(p.x, p.y - 1) ? 4 : 0) | (f(p.x, p.y + 1) ? 8 : 0); im = ART.fence[m]; add(Y + 12, () => g.drawImage(im, X - 1, Y - 5)); continue; }
      if (/2$/.test(p.t)) continue;
      if (p.t === 'cave') { add(Y + 14, () => g.drawImage(ART.caveMouth, X + 8 - 49, Y + 16 - 46)); continue; }
      if (p.t === 'well') { im = ART.well; ox = 8; sh(36, X + 16, Y + 13); }
      else if (p.t === 'fountain') { im = ART.fountain[T * 7 & 3]; ox = 8; } else if (p.t === 'stall') { im = ART.stall[p.v]; ox = 8; } else if (p.t === 'planter') im = ART.planter[p.v]; else if (p.t === 'sign') im = ART.sign; else if (p.t === 'trough') { im = ART.trough[S.trough > 0 ? 1 : 0]; ox = 8; } else if (p.t === 'bush') im = ART.bush[(p.x + p.y) % 2]; else { im = ART[p.t]; if (['board', 'bench', 'boat'].includes(p.t)) ox = 8; }
      if (p.t === 'lamp' && night) lights.push([X + 8, Y - 10, 64, '#ffc87a']); if (['lamp', 'barrel', 'crate', 'bin', 'bush'].includes(p.t)) sh(14, X + 8, Y + 14);
      add(Y + 13, () => g.drawImage(im, X + 8 + ox - (im.width >> 1), Y + 15 - im.height));
    }
    for (const [y, sag] of [[14, 14]]) add(y * 16 - 8, () => {       // strings of flags between the lamps of the square
      const x0 = 54 * 16 + 8, x1 = 67 * 16 + 8, top = y * 16 - 20, n = 52, col = ['#d9604f', '#ffd86a', '#5a9f6a', '#4d7ea8'];
      if (x1 < cx || x0 > cx + vw) return;
      for (let i = 0; i <= n; i++) { const q = i / n, X = x0 + (x1 - x0) * q | 0, Y = top + Math.sin(q * Math.PI * 2) ** 2 * sag | 0; g.fillStyle = INK; g.fillRect(X, Y, Math.ceil((x1 - x0) / n), 1); if (i % 2) { g.fillStyle = col[(i >> 1) % 4]; g.fillRect(X - 2, Y + 1, 5, 2); g.fillRect(X - 1, Y + 3, 3, 2); g.fillRect(X, Y + 5, 1, 1); } }
    });
    for (const c of critters) {
      const t = c.a?.type || 'cat', im = ART.animals[t][c.f][c.moving ? Math.floor(c.anim) % 2 : 0], X = Math.round(c.x), Y = Math.round(c.y); sh(t === 'cow' ? 26 : t === 'sheep' ? 20 : 14, X, Y);
      add(Y, () => { g.drawImage(im, X - (im.width >> 1), Y - im.height + 1); if (c.a?.ready) bubble(g, X, Y - im.height - 2, ANIMALS[t].gives); });
    }
    for (const n of npcs) if (!n.hidden) { const im = ART.people[n.id][n.dir][n.moving ? Math.floor(n.anim) % 4 : 0], X = Math.round(n.x), Y = Math.round(n.y); sh(14, X, Y); add(Y, () => { g.drawImage(im, X - 9, Y - 29); if (!title && (!S.people[n.id].met || (S.job && !S.jobDone && S.job.who === n.id && count(S.job.id) >= S.job.n))) { const b = Math.sin(T * 4) * 1.5 | 0; drawGlyphs(g, '!', X - 1, Y - 37 + b, '#ffd86a'); } }); }
  } else if (grove) {
    { const X = (CAR_SPOT.x + 1) * 16, Y = CAR_SPOT.y * 16 + 16; add(Y + 8, () => { g.save(); g.translate(X, Y); g.scale(1.5, 1.5); drawCar(g, 0, 0, 0, CAR_COLS[0]); g.restore(); }); if (!S.car) labels.push({ x: X, y: Y - 14, text: `${CAR_PRICE.toLocaleString('en-US')} g` }); }
    for (const k in S.grove) { const o = S.grove[k], [x, y] = k.split(',').map(Number), X = x * 16, Y = y * 16, jig = o.shake > 0 ? Math.round(Math.sin(o.shake * 60) * 1.5) : 0; if (o.shake > 0) o.shake -= 1 / 60;
      if (o.t === 'hardtree') { sh(26, X + 8, Y + 13); const behind = Math.abs(P.x - X - 8) < 17 && P.y < Y + 9 && P.y > Y - 34; add(Y + 14, () => { if (behind) g.globalAlpha = .5; g.drawImage(ART.hardtree, X - 10 + jig, Y - 32); g.globalAlpha = 1; }); }
      else if (o.t === 'berry') { sh(14, X + 8, Y + 13); add(Y + 12, () => g.drawImage(ART.berry[(x + y) % 2], X - 2, Y - 3)); }
      else { const im = icon(o.id); add(Y + 11, () => g.drawImage(im, X - 1, Y - 3)); } }
  } else if (pen) {
    const d = penDoor(S.loc);
    living(S.loc).forEach((a, i) => labels.push({ x: 32 + i * 32, y: i % 2 ? 42 : 27, text: a.name }));      // two heights so long names fit
    add(PEN_BOARD_Y * 16 + 13, () => g.drawImage(ART.board, (d + 1) * 16 - (ART.board.width >> 1), PEN_BOARD_Y * 16 + 15 - ART.board.height));
    lights.push([(d + 1) * 16, 72, 110, '#ffc87a']);
  } else if (S.loc === 'island') {
    const kx = ISLE.stall[0] * 16 + 8, ky = ISLE.stall[1] * 16 + 2, sable = ART.sable ||= personSprites({ skin: '#8a5a40', hair: '#2a2030', style: 'short', shirt: '#3f5236', pants: '#2f2a3a', hat: 'none' });
    add(ky - 14, () => g.drawImage(sable[0][0], kx - 9, ky - 29)); labels.push({ x: kx, y: ky - 30, text: 'Sable' });
    labels.push({ x: (ISLE.door[0] + 1) * 16, y: 2 * 16, text: 'Hideout' });
    add((ISLE.boat[1] + 1) * 16, () => g.drawImage(ART.boat, ISLE.boat[0] * 16 - 2, ISLE.boat[1] * 16 - 2 + Math.round(Math.sin(T * 2))));
  } else if (S.loc === 'race') {
    drawRacers(g, add, labels); labels.push({ x: cx + vw / 2, y: cy + vh * .2, text: raceTitle() });
  } else if (inArena()) {
    labels.push({ x: ARENA_W * 8, y: 46, text: arenaTitle() });
    for (const x of [3, 18]) { add(13 * 16, () => drawFlame(g, x * 16 + 8, 12 * 16 + 15, x)); add(4 * 16, () => drawFlame(g, x * 16 + 8, 3 * 16 + 9, x + 4)); }
  } else if (hall) {
    labels.push({ x: (HALL_W - 2) * 16, y: HALL_ARENA[0] * 16, text: 'Arena' }); lights.push([(HALL_W - 1) * 16, 10 * 16, 40, '#ff9a5a']);
    const keeper = ART.gorm ||= personSprites(GORM_LOOK), kx = HALL.keeper[0] * 16 + 8, ky = HALL.keeper[1] * 16 + 14;
    add(ky, () => g.drawImage(keeper[0][0], kx - 9, ky - 29)); labels.push({ x: kx, y: ky - 29, text: 'Gorm' }); lights.push([kx, ky - 8, 80, '#ffc87a']);
    for (const [id, d] of Object.entries(DUNGEONS).filter(([, d]) => d.door !== undefined)) { lights.push([d.door * 16 + 8, 34, 46, CRYSTALS[DOOR_COL[id]][2]]); }
    for (const [x, y] of HALL.flame) { add(y * 16 + 8, () => drawFlame(g, x * 16 + 5, y * 16 + 9, x + y * 3)); add(y * 16 + 16, () => drawFlame(g, x * 16 + 11, y * 16 + 17, y * 5)); lights.push([x * 16 + 8, y * 16 + 8, 34, '#ff8a3a']); }
    BRAZIERS.forEach(([x, y], i) => { add(y + 2, () => drawFlame(g, x, y - 2, i * 3, .66)); lights.push([x, y - 12, 52, '#ff9a3c']); });
    lights.push([P.x, P.y - 8, 90, '#ffd9a0']);
  } else if (cave) {
    for (const c of caveChests) add(c.y * 16 + 14, () => g.drawImage(chestArt[S.delve.chests[S.loc + '-' + c.gate] ? 1 : 0], c.x * 16 - 2, c.y * 16 - 3));
    for (const c of caveChests) if (!S.delve.chests[S.loc + '-' + c.gate]) lights.push([c.x * 16 + 8, c.y * 16 + 6, 40, '#ffd86a']);
    for (const gt of caveGates) if (gt.gate === 'phase') for (const [x, y] of gt.tiles) { add(y * 16 + 8, () => drawFlame(g, x * 16 + 6, y * 16 + 9, x + y * 3)); add(y * 16 + 16, () => drawFlame(g, x * 16 + 10, y * 16 + 17, y * 5)); lights.push([x * 16 + 8, y * 16 + 8, 34, '#ff8a3a']); }
    if (sealed) { for (const [x, y] of BOSS_GATE) add(y * 16 + 15, () => { const X = x * 16, Y = y * 16; g.fillStyle = INK; g.fillRect(X, Y - 12, 16, 4); for (let i = 1; i < 16; i += 5) { g.fillStyle = INK; g.fillRect(X + i - 1, Y - 10, 5, 26); g.fillStyle = '#9da1ae'; g.fillRect(X + i, Y - 9, 3, 24); g.fillStyle = '#c9ccd2'; g.fillRect(X + i, Y - 9, 1, 24); } g.fillStyle = '#74788a'; g.fillRect(X, Y - 3, 16, 3); });
      labels.push({ x: 28 * 16 + 8, y: 15 * 16 - 12, text: `${enemiesLeft()} left` }); lights.push([28 * 16 + 8, 15 * 16 + 4, 44, '#ff7a5a']); }
    caveFires.forEach(([x, y], i) => { add(y, () => drawFlame(g, x, y, i * 3)); lights.push([x, y - 10, 48, '#ff8a3a']); });
    if (S.loc === 'cave') add(CAVE_SIGN.y * 16 + 13, () => g.drawImage(ART.sign, CAVE_SIGN.x * 16 - 1, CAVE_SIGN.y * 16 - 4));
    lights.push([CAVE_SIGN.x * 16 + 8, CAVE_SIGN.y * 16 + 4, 34, '#ffd9a0']);
    for (const k in dun().obj) { const o = dun().obj[k], [x, y] = k.split(',').map(Number), X = x * 16, Y = y * 16; if (X < cx - 24 || X > cx + vw + 24 || Y < cy - 24 || Y > cy + vh + 24) continue; const jig = o.shake > 0 ? Math.round(Math.sin(o.shake * 60) * 1.5) : 0; if (o.shake > 0) o.shake -= 1 / 60; if (o.t === 'web') { add(Y + 1, () => { g.globalAlpha = .8; g.drawImage(ART.web, X - 1, Y - 2); g.globalAlpha = 1; }); continue; } const im = { copper: ART.copperRock, iron: ART.ironRock, coal: ART.coalRock, gem: ART.gemRock, crystal: crystals(DOOR_COL[S.loc]), rock: ART.rock[0] }[o.t]; sh(14, X + 8, Y + 13); add(Y + 12, () => g.drawImage(im, X - 2 + jig, Y - 3)); }
    for (const f of foes) { add(f.y + 5, () => drawFoe(g, f)); if (Math.hypot(f.x - P.x, f.y - P.y) < 150) lights.push([f.x, f.y, FOES[f.type].boss ? 46 : 20, '#a0405a']); }
    for (const l of caveGlow) if (l[0] > cx - 80 && l[0] < cx + vw + 80 && l[1] > cy - 80 && l[1] < cy + vh + 80) lights.push(l);
    lights.push([P.x, P.y - 8, 92, '#ffd9a0']);
  } else {
    const day = 1 - clamp((S.time - 1080) / 100, 0, 1), dusk = 1 - day;
    for (const f of [...S.home.items].sort((a, b) => ORDER[kindOf(a.id)] - ORDER[kindOf(b.id)])) {
      const F = FURNITURE[f.id], b = boxOf(f), k = kindOf(f.id), sel = DECOR.on && DECOR.sel === f, lift = sel && DECOR.drag ? 3 : 0;
      const draw = () => { if (sel && DECOR.bad) g.globalAlpha = .5; g.drawImage(b.im, b.x, b.y - lift); g.globalAlpha = 1; if (sel) { g.fillStyle = DECOR.bad ? '#e8554d' : '#ffd86a'; const x0 = f.x * 16, y0 = k === 'wall' ? b.y : f.y * 16, w0 = F.w * 16, h0 = k === 'wall' ? b.im.height : F.h * 16; g.fillRect(x0, y0, w0, 1); g.fillRect(x0, y0 + h0 - 1, w0, 1); g.fillRect(x0, y0, 1, h0); g.fillRect(x0 + w0 - 1, y0, 1, h0); } };
      if (k !== 'floor') draw(); else { g.fillStyle = 'rgba(32,20,48,.28)'; g.fillRect(f.x * 16 + 1, (f.y + F.h) * 16 - 3, F.w * 16, 4); add(sel && DECOR.drag ? 9e3 : (f.y + F.h) * 16 - 3, draw); }
      if (f.id === 'window' && day > 0 && S.weather === 'sun') { g.fillStyle = `rgba(255,240,190,${.2 * day})`; for (let i = 0; i < 40; i++) g.fillRect(f.x * 16 + 6 + i * .45 | 0, 50 + i, 9, 1), g.fillRect(f.x * 16 + 17 + i * .45 | 0, 50 + i, 9, 1); }
      if (f.id === 'window' && dusk > 0) { g.fillStyle = `rgba(30,28,80,${.7 * dusk})`; g.fillRect(b.x + 8, b.y + 6, 18, 16); g.fillStyle = '#fff3dc'; g.fillRect(b.x + 16, b.y + 6, 2, 16); g.fillRect(b.x + 8, b.y + 13, 18, 1); }
      if (F.glow) lights.push([f.x * 16 + F.w * 8, b.y + (f.id === 'stove' || f.id === 'fireplace' ? 38 : 8), f.id === 'fireplace' ? 100 : 74, f.id === 'aquarium' ? '#5fb0d0' : '#ffc46a']);
      if (f.id === 'stove' || f.id === 'fireplace') add((f.y + F.h) * 16 - 2.5, () => { const [x, y] = f.id === 'stove' ? [8, 33] : [13, 36]; g.fillStyle = Math.sin(T * 13) > 0 ? '#ffd86a' : '#ff9a3c'; g.fillRect(b.x + x + (Math.sin(T * 7) > 0 ? 1 : 3), b.y + y, 2, 3); g.fillRect(b.x + x + 4, b.y + y + 1 + (Math.sin(T * 10) > 0 ? 1 : 0), 2, 3); });
    }
    if (DECOR.on) { const d = houseDims(); g.fillStyle = 'rgba(255,246,220,.16)'; for (let x = 2; x < d.w - 1; x++) g.fillRect(x * 16, 48, 1, (d.h - 4) * 16); for (let y = 4; y < d.h - 1; y++) g.fillRect(16, y * 16, (d.w - 2) * 16, 1); }
  }
  // the player
  if (!title && !DECOR.on && S.loc !== 'race') {
    if ((cave || inArena()) && swordHeld()) add(P.y + (Math.sin(SLASH.ang) < -.3 ? -1 : 1), () => drawSlash(g));
    const blink = downed > 0 || (hurtT > 0 && Math.sin(T * 50) > 0);
    const X = Math.round(P.x), Y = Math.round(P.y) + 1, fr = P.moving ? Math.floor(P.anim) % 4 : 0, b = P.bump > 0 ? -1 : 0; sh(14, X, Y - 1);
    add(P.y, () => {
      const tool = P.tool || (FISHING ? { id: 'rod', t: FISHING.st === 'fly' ? FISHING.t : .3 } : null), im = P.sprites[P.dir][tool ? 0 : fr], drawTool = () => { if (!tool || tool.id === 'cut') return;
        const t = clamp(tool.t / .22, 0, 1), im2 = icon(tool.id), side = P.dir === 3 ? -1 : 1; g.save(); g.translate(X + (P.dir < 2 ? 5 : 6) * side, Y - 11); g.scale(side, 1);
        if (tool.id === 'can') { g.rotate(t * .5); g.drawImage(im2, 0, -8); } else { g.rotate(tool.id === 'rod' ? -.9 + t * .9 : -1.3 + t * t * 2.1); g.drawImage(im2, -3, -16); } g.restore(); };
      if (P.dir === 1) drawTool(); if (blink) g.globalAlpha = .35; g.drawImage(im, X - 9, Y - 29 + b); g.globalAlpha = 1; if (P.dir !== 1) drawTool(); if (swordHeld() && SLASH.t > .2 && !tool) { const sd = P.dir === 3 ? -1 : 1; g.save(); g.translate(X + (P.dir === 2 || P.dir === 3 ? 2 : 6) * sd, Y - 8); g.scale(sd, 1); g.rotate(P.dir === 1 ? -.5 : .35); g.drawImage(icon(held()), -2, -15); g.restore(); }
      if (P.petting > 0) { const sd = P.dir === 3 ? -1 : 1, q = Math.sin(T * 16) * 2; g.drawImage(icon('hand'), X + DIR[P.dir][0] * 13 - 9 + (P.dir < 2 ? q : 0) | 0, Y - 20 + DIR[P.dir][1] * 9 + (P.dir > 1 ? q : 0) | 0); }
    });
    if (night && out) lights.push([P.x, P.y - 10, 44, '#c9a0a0']);
  }
  // friends
  if (Co.on && !title) for (const [pid, o] of Object.entries(Co.others)) {
    const p = Co.players[pid]; if (!p || o.loc !== S.loc) continue; const X = Math.round(o.x), Y = Math.round(o.y) + 1, asleep = o.zz || p.asleep;
    if (S.loc === 'race') { add(o.y, () => drawCar(g, o.x, o.y, o.a || 0, CAR_COLS[+pid % CAR_COLS.length])); labels.push({ x: X, y: Y - 11, text: p.name }); continue; }
    if (!asleep) sh(14, X, Y - 1);
    add(o.y, () => { if (!asleep) { g.drawImage(Co.spritesFor(p.look)[o.dir][o.m ? Math.floor(o.anim) % 4 : 0], X - 9, Y - 29); if (o.tool && o.tool !== 'cut') g.drawImage(icon(o.tool), X + (o.dir === 3 ? -20 : 3), Y - 24); else if (o.hold?.startsWith('sword') && o.loc === 'cave') g.drawImage(icon(o.hold), X + (o.dir === 3 ? -18 : 1), Y - 22); if (o.pet) g.drawImage(icon('hand'), X + DIR[o.dir][0] * 13 - 9, Y - 20 + DIR[o.dir][1] * 9); } });
    labels.push({ x: X, y: Y - (asleep ? 6 : 29), text: asleep ? p.name + ' zz' : p.name });
    if (inArena() && o.hp !== null && o.hp !== undefined) add(o.y + 1, () => { g.fillStyle = INK; g.fillRect(X - 11, Y + 2, 22, 4); g.fillStyle = '#e8554d'; g.fillRect(X - 10, Y + 3, Math.max(0, o.hp / 5), 2); });
  }
  // a small hand over the nearest animal that still wants petting
  if (out && !title && !FISHING) { let c = null, d = 60; for (const q of critters) { const e = Math.hypot(q.x - P.x, q.y - P.y); if (needsPet(q) && !q.a?.ready && e < d) { d = e; c = q; } } if (c && !(P.petting > 0)) { const h = ART.animals[c.a?.type || 'cat'][0][0].height; add(9e3, () => g.drawImage(icon('hand'), c.x - 9 | 0, c.y - h - (c.a?.ready ? 34 : 15) + Math.sin(T * 4) * 1.5 | 0)); } }
  list.sort((a, b) => a[0] - b[0]); for (const l of list) l[1]();
  // the name of the animal under the pointer, or the one just tapped
  if (out && !title) { const over = mouseAt && !Input.touch ? critterAt(...mouseAt) : null, c = over || (tagged && T < tagged.until ? tagged.c : null); if (c?.a) nameTag(c); }
  // the tile you are about to use
  if (!title && !paused && !FISHING && !P.tool) { let t = null; if (mouseTile && !Input.touch && !(cave && swordHeld())) { const it = intent(...mouseTile); t = it && it.label !== 'Eat' && Math.hypot(mouseTile[0] * 16 + 8 - P.x, mouseTile[1] * 16 + 8 - P.y) < 160 ? { x: mouseTile[0], y: mouseTile[1] } : null; } if (!t) { const q = target(); if (q.it && q.it.label !== 'Eat') t = q; } if (t) corner(g, t.x * 16, t.y * 16); }
  if (FISHING) {
    const f = FISHING, X = P.x + [6, 6, 20, -20][P.dir], Y = P.y - [22, 26, 24, 24][P.dir], t = f.st === 'fly' ? f.t / .4 : 1, bx = X + (f.x - X) * t, dip = f.st === 'bite' ? 3 + Math.sin(T * 30) : f.st === 'reel' ? Math.sin(T * 20) * 2 : Math.sin(T * 3) * .8, by = Y + (f.y - Y) * t - (f.st === 'fly' ? Math.sin(t * 3.14) * 24 : 0) + dip;
    g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i <= 24; i++) { const q = i / 24; g.fillRect(X + (bx - X) * q | 0, Y + (by - Y) * q + Math.sin(q * 3.14) * (f.st === 'reel' ? 1 : 7) | 0, 1, 1); }
    g.fillStyle = INK; g.fillRect(bx - 2 | 0, by - 3 | 0, 5, 6); g.fillStyle = '#e8554d'; g.fillRect(bx - 1 | 0, by - 2 | 0, 3, 2); g.fillStyle = '#ffffff'; g.fillRect(bx - 1 | 0, by | 0, 3, 2);
    if (f.st === 'bite') { const X2 = P.x | 0, Y2 = (P.y | 0) - 42; g.fillStyle = INK; g.fillRect(X2 - 6, Y2 - 3, 13, 14); g.fillStyle = '#ffd86a'; g.fillRect(X2 - 5, Y2 - 2, 11, 12); g.fillStyle = '#c8332f'; g.fillRect(X2 - 1, Y2, 3, 5); g.fillRect(X2 - 1, Y2 + 6, 3, 2); }
    if (f.st === 'reel') reelBar(g, f);
  }
  for (const f of fx) drawFx(g, f);
  for (const p of pops) { const y = p.y - Math.min(1, p.t * 3) * 10 - pops.indexOf(p) * 0, i = pops.filter(q => q !== p && q.t > p.t).length; g.globalAlpha = clamp((1.3 - p.t) * 3, 0, 1); g.drawImage(icon(p.id), p.x - 14 | 0, y - 12 + i * 14 - pops.length * 7 | 0); drawGlyphs(g, '+' + p.n, p.x + 5 | 0, y - 5 + i * 14 - pops.length * 7 | 0, '#fff6dc'); g.globalAlpha = 1; }
  drawLabels(cx, cy);
  // weather and light
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (out && S.weather === 'sun' && !night) { g.globalAlpha = .1; const ox = ((cx - T * 7) % 512 + 512) % 512, oy = (cy + T * 2) % 512; for (let x = -ox; x < vw; x += 512) for (let y = -oy; y < vh; y += 512) g.drawImage(clouds, x | 0, y | 0, 512, 512); g.globalAlpha = 1; }
  const amb = ambientLight();
  if (amb !== '#ffffff') { lg.globalCompositeOperation = 'source-over'; lg.fillStyle = amb; lg.fillRect(0, 0, vw, vh); lg.globalCompositeOperation = 'lighter'; lg.globalAlpha = out || grove ? lamp * .8 : cave ? .85 : clamp((S.time - 1080) / 150, 0, 1) * .75; for (const [x, y, r, c] of lights) lg.drawImage(glow(r, c), x - r - cx | 0, y - r - cy | 0); lg.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.drawImage(lightCv, 0, 0); g.globalCompositeOperation = 'source-over'; }
  if (cave) drawWarnings(g, cx, cy);
  drawPlacing(g, mouseTile);
  drawShots(g, cx, cy);
  if ((out || grove) && S.weather === 'rain') { g.fillStyle = 'rgba(190,220,245,.55)'; const n = vw * vh / 700 | 0; for (let i = 0; i < n; i++) { const sp = 260 + hash(i, 2) * 120, x = ((hash(i, 1) * (vw + 60) - T * 50 - cx) % (vw + 20) + vw + 20) % (vw + 20), y = ((hash(i, 3) * vh + T * sp - cy) % vh + vh) % vh; g.fillRect(x | 0, y | 0, 1, 3); g.fillRect((x | 0) - 1, (y | 0) + 3, 1, 3); if (i % 5 === 0) g.fillRect(hash(i, T * 6 | 0) * vw | 0, hash(i, T * 6 | 0, 9) * vh | 0, 2, 1); } }
  if ((out || grove) && S.weather === 'snow') { g.fillStyle = 'rgba(255,255,255,.9)'; const n = vw * vh / 900 | 0; for (let i = 0; i < n; i++) { const s = i % 4 ? 1 : 2, x = ((hash(i, 1) * vw + Math.sin(T + i) * 6 - T * 8 - cx) % vw + vw) % vw, y = ((hash(i, 3) * vh + T * (18 + hash(i, 2) * 18) - cy) % vh + vh) % vh; g.fillRect(x | 0, y | 0, s, s); } }
}
let tagged = null;
function nameTag(c) {
  const a = c.a, im = ART.animals[a.type][0][0];
  labels.push({ x: Math.round(c.x), y: Math.round(c.y) - im.height - (a.ready ? 22 : 1), text: a.name, hearts: happiness(a) });
}
// Names are written on their own layer at the screen's full resolution, so they stay sharp.
const lb = document.getElementById('labels'), lbg = lb.getContext('2d');
let labels = [];
function drawLabels(cx, cy) {
  lbg.clearRect(0, 0, lb.width, lb.height);
  const dpr = Math.min(3, window.devicePixelRatio || 1), k = view.scale, size = Math.round(Math.max(20 * dpr, k * 8)), u = Math.max(2, Math.round(size / 10));
  lbg.font = `${size}px 'Jersey 10', monospace`; lbg.textAlign = 'center'; lbg.textBaseline = 'middle';
  for (const l of labels) {       // x, y: the world point the label sits on
    const w = Math.round(Math.max(lbg.measureText(l.text).width + size * .7, l.hearts ? u * 32 : 0)), h = Math.round(size * 1.15 + (l.hearts ? u * 7 : 0)), X = Math.round((l.x - cx) * k - w / 2), Y = Math.round((l.y - cy) * k - h);
    lbg.fillStyle = '#fff6dc'; lbg.fillRect(X - u, Y - u, w + u * 2, h + u * 2); lbg.fillStyle = '#2a1f3d'; lbg.fillRect(X, Y, w, h);
    lbg.fillStyle = '#ffffff'; lbg.fillText(l.text, X + w / 2, Y + size * .6);
    for (let i = 0; l.hearts && i < 5; i++) { const x = Math.round(X + w / 2 - u * 14.5 + i * u * 6), y = Y + Math.round(size * 1.1); lbg.fillStyle = i < l.hearts ? '#ff5a7e' : '#6f5f86'; for (const [a, b, c, d] of [[0, 0, 2, 1], [3, 0, 2, 1], [0, 1, 5, 2], [1, 3, 3, 1], [2, 4, 1, 1]]) lbg.fillRect(x + a * u, y + b * u, c * u, d * u); }
  }
  labels = [];
}
function corner(g, x, y) { const o = Math.sin(T * 5) > 0 ? 0 : 1; for (const [c, d] of [[INK, 1], ['#fff6dc', 0]]) { g.fillStyle = c; for (const [a, b, u, v] of [[0, 0, 1, 1], [15, 0, -1, 1], [0, 15, 1, -1], [15, 15, -1, -1]]) { const X = x + a - u * o, Y = y + b - v * o + d; for (let i = 0; i < 4; i++) { g.fillRect(X + u * i, Y, 1, 1); g.fillRect(X, Y + v * i, 1, 1); } } } }
function bubble(g, x, y, id) { const b = Math.sin(T * 3 + x) * 1.2 | 0; g.fillStyle = INK; g.fillRect(x - 10, y - 18 + b, 20, 18); g.fillStyle = '#fff6dc'; g.fillRect(x - 9, y - 17 + b, 18, 16); g.fillStyle = INK; g.fillRect(x - 2, y + b, 4, 1); g.drawImage(icon(id), x - 9, y - 18 + b); }
function reelBar(g, f) {
  const right = P.x - cam.x < view.w / 2, x = Math.round(P.x + (right ? 24 : -44)), y = Math.round(clamp(P.y - 76, cam.y + 6, cam.y + view.h - 120)), H2 = 104;
  g.fillStyle = INK; g.fillRect(x - 2, y - 2, 25, H2 + 4); g.fillStyle = '#fdf4e0'; g.fillRect(x - 1, y - 1, 23, H2 + 2); g.fillStyle = '#2f7fae'; g.fillRect(x + 1, y + 1, 13, 102); g.fillStyle = '#4ba4c8'; for (let i = 0; i < 6; i++) g.fillRect(x + 2 + (i * 5) % 9, y + 100 - ((T * 14 + i * 19) % 98) | 0, 2, 2);
  const zy = y + 102 - f.pos - f.zone; g.fillStyle = f.in ? '#8bd45c' : '#5f9d6a'; g.fillRect(x + 1, zy | 0, 13, f.zone); g.fillStyle = f.in ? '#d6f7a0' : '#8fbf8a'; g.fillRect(x + 1, zy | 0, 13, 2); g.fillRect(x + 1, zy | 0, 1, f.zone);
  const fy = y + 102 - f.fish - 9 | 0; if (S.found[f.id]) g.drawImage(icon(f.id), x - 1, fy); else { g.fillStyle = INK; g.fillRect(x + 2, fy + 5, 9, 7); g.fillRect(x + 10, fy + 4, 3, 9); g.fillStyle = '#ffffff'; g.fillRect(x + 4, fy + 7, 1, 1); }
  g.fillStyle = '#d8c9b4'; g.fillRect(x + 16, y + 1, 4, 102); const p = clamp(f.prog, 0, 1) * 102 | 0; g.fillStyle = f.prog < .3 ? '#e8554d' : f.prog < .65 ? '#f5b52b' : '#6cba62'; g.fillRect(x + 16, y + 103 - p, 4, p);
}
function drawFx(g, f) {
  if (f.t < 0) return; const x = f.x | 0, y = f.y | 0;
  if (f.num) { drawGlyphs(g, f.num, x, y, f.bad ? '#ff8a8a' : '#fff6dc'); return; }
  if (f.heart) { g.globalAlpha = clamp((f.life - f.t) * 3, 0, 1); g.fillStyle = '#e8486a'; g.fillRect(x - 2, y, 2, 2); g.fillRect(x + 1, y, 2, 2); g.fillRect(x - 2, y + 1, 5, 2); g.fillRect(x - 1, y + 3, 3, 1); g.fillRect(x, y + 4, 1, 1); g.fillStyle = '#ffc0cc'; g.fillRect(x - 2, y, 1, 1); g.globalAlpha = 1; }
  else if (f.ring) { const r = 3 + f.t / f.life * 5 | 0; g.globalAlpha = 1 - f.t / f.life; g.fillStyle = '#fff6dc'; for (let i = 0; i < 12; i++) g.fillRect(x + Math.cos(i / 12 * 6.28) * r | 0, y + Math.sin(i / 12 * 6.28) * r * .7 | 0, 1, 1); g.globalAlpha = 1; }
  else if (f.fall) { const o = f.fall, im = o.k === 'pine' ? ART.pine[o.v % 3] : ART.oak[o.v % 6], t = f.t / f.life; g.save(); g.translate(x, y); g.rotate(t * t * 1.5 * f.d); g.globalAlpha = 1 - t * t; g.drawImage(im, -20, -53); g.restore(); g.globalAlpha = 1; }
  else if (f.fly) { const a = .5 + .5 * Math.sin(T * 5 + f.life * 9); g.globalAlpha = a; g.fillStyle = '#eaff8a'; g.fillRect(x, y, 2, 2); g.globalAlpha = a * .4; g.fillRect(x - 1, y - 1, 4, 4); g.globalAlpha = 1; }
  else if (f.leaf) { g.globalAlpha = clamp((f.life - f.t) * 2, 0, 1); g.fillStyle = f.c; const w = Math.sin(T * 6 + f.life * 9) > 0; g.fillRect(x + Math.sin(f.t * 3) * 4 | 0, y, w ? 3 : 2, w ? 1 : 2); g.globalAlpha = 1; }
  else { g.fillStyle = f.c; g.fillRect(x, y, f.s, f.s); }
}
PROPS.fence = new Set(PROPS.filter(p => p.t === 'fence').map(p => K(p.x, p.y)));

// The crown leans with a slow breeze while the trunk stays put, and now and then a leaf glints in the sun.
function drawTree(g, im, x, y, seed) {
  const gust = Math.sin(T * 1.3 + seed) + Math.sin(T * .47 + seed * .3), lean = gust > .8 ? 1 : gust < -.9 ? -1 : 0;
  g.drawImage(im, 0, 0, 40, 18, x + lean, y, 40, 18); g.drawImage(im, 0, 18, 40, 20, x + Math.round(lean * .5), y + 18, 40, 20); g.drawImage(im, 0, 38, 40, 16, x, y + 38, 40, 16);
  const t = (T * .45 + hash(seed | 0, 3)) % 3;
  if (t < .35 && S.time < 1100 && S.weather === 'sun') { const k = (T * .45 / 3 + seed) | 0, gx = x + 9 + (hash(k, seed | 0) * 15 | 0), gy = y + 8 + (hash(seed | 0, k) * 18 | 0); g.fillStyle = '#fffbe0'; g.fillRect(gx, gy - 1, 1, 3); g.fillRect(gx - 1, gy, 3, 1); }
}
