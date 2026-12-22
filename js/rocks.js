// Stone, crystal and fire art for the cave and the quarry.

// outline, deep shade, shade, middle, light, highlight
const STONES = {
  rock:  ['#22232e', '#3c3e50', '#5b5e72', '#80849a', '#a9adbe', '#d6d9e2'],
  hall:  ['#181422', '#332f46', '#4b4763', '#696583', '#918da9', '#c3c0d6'],
  cave:  ['#171024', '#33274a', '#4b3b66', '#685685', '#8f7daa', '#bcadd4'],
  cave2: ['#0a1822', '#1f3947', '#315263', '#4a7180', '#6f98a2', '#a9ccca'],
  cave3: ['#1e0a0e', '#431f27', '#602f36', '#834442', '#ac6752', '#dd9a70'],
  cave4: ['#190a1c', '#3a1a3e', '#542a5a', '#73407a', '#9a5ea0', '#d29ad4'],
  brittle: ['#2a1c18', '#57402f', '#7b5d43', '#a07f5c', '#c4a57c', '#ead2a6']
};

// A faceted boulder: an uneven outline with a flat base, split into flat faces lit from the top left.
function boulder(w, h, seed, pal) {
  const s = new Sp(w, h), r = rng(seed * 131 + 7), cx = w / 2, cy = h / 2, rx = w / 2 - 1, ry = h / 2 - 1, n = 9;
  const poly = Array.from({ length: n }, (_, i) => { const a = (i + r() * .6) / n * 6.283, q = .82 + r() * .26; return [cx + Math.cos(a) * rx * q, Math.min(h - 1.5, cy + Math.sin(a) * ry * q * (Math.sin(a) > 0 ? 1.15 : 1))]; });
  const inside = (x, y) => { let hit = false; for (let i = 0, j = n - 1; i < n; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit; } return hit; };
  const faces = [[-.45, -.5], [.3, -.55], [-.55, .2], [.05, -.05], [.55, .15], [-.1, .6], [.45, .65]].map(([u, v]) => { u += (r() - .5) * .3; v += (r() - .5) * .3; return { x: cx + u * rx, y: cy + v * ry, l: Math.max(1, Math.min(4, Math.round(2.6 - u * 1.3 - v * 2 + (r() - .5)))) }; });
  const face = new Int8Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!inside(x + .5, y + .5)) continue; let best = 1e9; faces.forEach((f, i) => { const d = Math.abs(x + .5 - f.x) * .9 + Math.abs(y + .5 - f.y) + Math.hypot(x + .5 - f.x, y + .5 - f.y); if (d < best) { best = d; face[y * w + x] = i; } }); }
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : face[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(x, y); if (i < 0) continue; let l = faces[i].l;
    const up = at(x, y - 1), left = at(x - 1, y), down = at(x, y + 1), right = at(x + 1, y);
    if ((up >= 0 && up !== i) || (left >= 0 && left !== i && w > 10)) l += 1; else if (down >= 0 && down !== i) l -= 1;
    if (up < 0) l += 1; if (down < 0 || right < 0) l = Math.min(l, 2);
    if (hash(x, y, seed) > .95) l -= 1;
    s.px(x, y, pal[Math.max(1, Math.min(5, l))]);
  }
  const edge = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y) < 0 && (at(x - 1, y) >= 0 || at(x + 1, y) >= 0 || at(x, y - 1) >= 0 || at(x, y + 1) >= 0)) edge.push([x, y]);
  for (const [x, y] of edge) s.px(x, y, pal[0]);
  return s;
}
const SIZES = { big: [28, 26], mid: [21, 19], small: [13, 11], bit: [8, 7] };
const stoneCache = {};
function stones(theme) {
  return stoneCache[theme] ||= Object.fromEntries(Object.entries(SIZES).map(([k, [w, h]], n) => [k, [1, 2, 3, 4, 5].map(i => boulder(w, h, i + n * 11, STONES[theme]).canvas())]));
}
// draws a boulder standing on (x, y)
const putStone = (g, theme, size, v, x, y) => { const im = stones(theme)[size][v % 5]; g.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height)); };

// A cluster of pointed crystals.
const CRYSTALS = { rose: ['#4a0c34', '#a81c6a', '#ee4a9c', '#ffd0e8'], violet: ['#2c1a52', '#6a46b0', '#a478e8', '#ead8ff'], teal: ['#0c3a44', '#1f8a8c', '#4fd8c8', '#d9fff4'], amber: ['#5a1a10', '#c04a1c', '#ff9a3c', '#ffe6b0'] };
const crystalCache = {};
function crystals(col) {
  return crystalCache[col] ||= (() => {
    const s = new Sp(20, 22), p = CRYSTALS[col];
    for (const [x, top, half, lean] of [[5, 8, 2, -2], [14, 6, 2, 2], [10, 1, 3, 0], [8, 13, 2, -1]])
      for (let y = top; y < 21; y++) { const k = Math.min(half, (y - top) * .8), mid = x + lean * (1 - (y - top) / (21 - top)); for (let i = Math.round(mid - k); i <= Math.round(mid + k); i++) s.px(i, y, i < mid - .5 ? p[2] : i > mid + .5 ? p[1] : p[3]); }
    return s.outline(p[0], .9).canvas();
  })();
}

// Eight frames of a flame: red outside, then orange, yellow and pale at the heart, with loose sparks.
let flameCache = null;
function flames() {
  return flameCache ||= Array.from({ length: 8 }, (_, f) => {
    const s = new Sp(20, 30), ph = f / 8 * 6.283;
    for (let y = 0; y < 30; y++) for (let x = 0; x < 20; x++) {
      let heat = 0;
      [[10, 7.6, 22], [5.5, 3.8, 14], [14.5, 3.8, 16]].forEach(([bx, bw, bh], i) => {
        const t = (29 - y) / (bh * (1 + .18 * Math.sin(ph + i * 2.1))); if (t < 0 || t >= 1) return;
        const half = bw * Math.pow(1 - t, .7) * (t < .26 ? .34 + Math.sqrt(t / .26) * .66 : 1), mid = bx + Math.sin(ph + t * 6 + i * 2) * t * 2.8, d = Math.abs(x + .5 - mid) / half;
        if (d < 1) heat = Math.max(heat, (1 - d * d) * (1 - t * .72));
      });
      if (heat > 0) s.px(x, y, heat > .8 ? '#fff6c8' : heat > .62 ? '#ffd83c' : heat > .42 ? '#ffa21e' : heat > .2 ? '#f4561a' : '#c4221a');
    }
    s.outline('#5c0c10', .75);
    for (let i = 0; i < 4; i++) { const t = (f / 8 + i * .27) % 1; s.px(3 + hash(i, 4) * 14 + Math.sin(ph + i) * 1.5, 14 - t * 13, t < .5 ? '#ffd83c' : '#f4561a'); }
    return s.canvas();
  });
}
function drawFlame(g, x, y, offset = 0, k = 1) { const im = flames()[(Math.floor(T * 11) + offset) % 8]; g.drawImage(im, Math.round(x - 10 * k), Math.round(y - 29 * k), Math.round(20 * k), Math.round(30 * k)); }

// Lays boulders over every solid tile of a room, so the walls read as piled rock.
function pileWalls(g, theme, W, H, floorAt, skip = () => false, seed = 0) {
  const near = (x, y, d) => { for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (floorAt(x + i, y + j)) return true; return false; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (floorAt(x, y) || skip(x, y)) continue;
    const h = hash(x, y, seed + 3), v = hash(x, y, seed + 9) * 5 | 0, X = x * 16 + 8, Y = y * 16 + 16, jx = (h - .5) * 5;
    if (!near(x, y, 1)) {      // deeper in: dim boulders fading into the dark
      if (h > .45) { g.globalAlpha = near(x, y, 2) ? .55 : .2; putStone(g, theme, h > .72 ? 'big' : 'mid', v, X + jx, Y + 2); g.globalAlpha = 1; }
    } else if (floorAt(x, y + 1)) {      // a face you look at: a tall stack
      putStone(g, theme, 'mid', v + 2, X - jx, Y - 10); putStone(g, theme, 'big', v, X + jx * .6, Y + 2);
      if (h > .6) putStone(g, theme, 'small', v + 1, X + (h > .8 ? 8 : -8), Y + 3);
    } else {
      putStone(g, theme, 'mid', v + 3, X - jx, Y - 7); putStone(g, theme, h > .5 ? 'big' : 'mid', v, X + jx * .7, Y + (h > .5 ? 3 : 2));
    }
  }
}

// A dungeon doorway: an arch of cut crystal in the floor's own colour, closed by a banded plank door until the key is won.
function drawDoorway(g, x, col, open) {
  const p = CRYSTALS[col], cy = 40, inner = 13, outer = 21, bottom = 64, rect = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
  const block = (dx, dy) => {      // which stone of the arch a pixel falls in
    if (dy >= cy) return Math.abs(dx) >= inner && Math.abs(dx) < outer && dy < bottom ? (dx < 0 ? 100 : 200) + Math.floor((dy - cy) / 8) : -1;
    const r = Math.hypot(dx, dy - cy); return r >= inner && r < outer ? Math.floor((Math.atan2(cy - dy, dx) / Math.PI) * 7) : -1;
  };
  for (let y = cy - outer; y < bottom; y++) for (let dx = -outer; dx < outer; dx++) {
    const b = block(dx + .5, y + .5);
    if (b >= 0) {
      const same = (a, c) => block(dx + .5 + a, y + .5 + c) === b;
      rect(x + dx, y, 1, 1, !same(1, 0) || !same(0, 1) ? p[0] : !same(-1, 0) || !same(0, -1) ? p[3] : !same(-2, 0) || !same(0, -2) || hash(dx, y, b) > .93 ? p[2] : p[1]);
      continue;
    }
    const inside = y >= cy ? Math.abs(dx + .5) < inner : Math.hypot(dx + .5, y + .5 - cy) < inner; if (!inside) continue;
    if (open) { rect(x + dx, y, 1, 1, '#07040e'); continue; }
    const q = (dx + 13) % 5, rim = y >= cy ? Math.abs(dx + .5) > inner - 2 : Math.hypot(dx + .5, y + .5 - cy) > inner - 2;
    rect(x + dx, y, 1, 1, rim || q === 0 ? '#2a1210' : q === 1 ? '#a85a3a' : hash(dx, y >> 2, 3) > .86 ? '#6a2e22' : '#84402c');
  }
  if (open) { for (let i = 0; i < 9; i++) { g.globalAlpha = .5 - i * .055; rect(x - 13, bottom - (i + 1) * 3, 26, 3, p[1]); } g.globalAlpha = 1; for (let i = 0; i < 3; i++) rect(x - 11 + i * 2, 58 + i * 2, 22 - i * 4, 2, ['#1c1530', '#2c2446', '#40365e'][i]); }
  else {
    for (const y of [37, 49, 59]) { rect(x - 12, y, 24, 3, '#17121c'); rect(x - 12, y, 24, 1, '#5a5468'); for (let i = -10; i < 12; i += 5) rect(x + i, y + 1, 1, 1, '#9a94a8'); }
    rect(x - 3, 33, 7, 9, '#17121c'); rect(x - 4, 34, 9, 7, '#17121c'); rect(x - 2, 35, 5, 5, '#05030a');      // the spy hole
    rect(x + 6, 46, 5, 9, '#17121c'); rect(x + 7, 47, 3, 3, '#8c8698'); rect(x + 8, 52, 1, 2, '#e8c860');      // the lock
  }
  rect(x - outer - 1, bottom, outer * 2 + 2, 4, p[0]); rect(x - outer, bottom, outer * 2, 1, p[3]); rect(x - outer, bottom + 1, outer * 2, 2, p[1]);
}
