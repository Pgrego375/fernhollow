// All pixel art is drawn by code. Sp is a tiny sprite builder; ART holds the finished canvases.
const hash = (x, y = 0, z = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const noise = (x, y, z = 0) => {
  const x0 = Math.floor(x), y0 = Math.floor(y); let u = x - x0, v = y - y0;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(x0, y0, z), b = hash(x0 + 1, y0, z), c = hash(x0, y0 + 1, z), d = hash(x0 + 1, y0 + 1, z);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
function rng(seed) { let s = seed | 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rgbCache = {};
const rgb = c => rgbCache[c] ||= [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
const INK = '#2a1f3d';
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

class Sp {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  px(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); return this; }
  dots(c, ...p) { for (let i = 0; i < p.length; i += 2) this.px(p[i], p[i + 1], c); return this; }
  // Shaded ellipse. pal runs from dark to light, lit from the top left.
  ell(cx, cy, rx, ry, pal) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry, q = u * u + v * v;
      if (q > 1) continue;
      const l = .5 - (u * .42 + v * .58) + (1 - q) * .12;
      this.px(x, y, pal[Math.max(0, Math.min(pal.length - 1, Math.floor(l * pal.length)))]);
    }
    return this;
  }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c);
    return this;
  }
  // Leafy mass made of overlapping lit spheres.
  blob(circles, pal, seed = 1, rough = .16) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      let best = -1e9, lit = 0;
      const wob = (hash(x >> 1, y >> 1, seed) - .5) * 1.6;
      for (const [cx, cy, r] of circles) {
        const u = (x + .5 - cx) / r, v = (y + .5 - cy) / r, q = u * u + v * v;
        if (q > 1 + wob * .07) continue;
        const z = Math.sqrt(Math.max(0, 1 - q)) * r - cy * .25;
        if (z > best) { best = z; lit = .5 - (u * .3 + v * .52) + Math.sqrt(Math.max(0, 1 - q)) * .12; }
      }
      if (best === -1e9) continue;
      lit += (hash(x >> 1, (y + (x >> 1)) >> 1, seed + 7) - .5) * rough * 2;
      this.px(x, y, pal[Math.max(0, Math.min(pal.length - 1, Math.floor(lit * pal.length)))]);
    }
    return this;
  }
  // Outline tinted by the neighbouring colour, which reads softer than flat black.
  outline(dark = INK, t = .68) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      const n = this.get(x, y + 1) || this.get(x, y - 1) || this.get(x + 1, y) || this.get(x - 1, y);
      if (n) add.push([x, y, mix(n, dark, t)]);
    }
    for (const [x, y, c] of add) this.px(x, y, c);
    return this;
  }
  stamp(s, ox, oy) { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.get(x, y)) this.px(x + ox, y + oy, s.get(x, y)); return this; }
  flip() { const s = new Sp(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) s.d[y * this.w + x] = this.d[y * this.w + this.w - 1 - x]; return s; }
  canvas() {
    const c = makeCanvas(this.w, this.h), g = c.getContext('2d'), im = g.createImageData(this.w, this.h);
    this.d.forEach((v, i) => { if (v) { const q = rgb(v); im.data[i * 4] = q[0]; im.data[i * 4 + 1] = q[1]; im.data[i * 4 + 2] = q[2]; im.data[i * 4 + 3] = 255; } });
    g.putImageData(im, 0, 0); return c;
  }
}

const WOOD = ['#5a3829', '#7d5237', '#a06d45', '#c4915c'];
const ROCK = ['#4f5266', '#74788a', '#9da1ae', '#c9ccd2'];
const LEAF = ['#2c6b4a', '#43925a', '#6cba62', '#a9dc74'];
const FOLIAGE = [
  { oak: [['#2c6a52', '#3f9159', '#69b65c', '#a8da6c'], ['#a24b76', '#d36f98', '#ef9fbd', '#ffd6e2']], pine: ['#1f5350', '#2f7360', '#4b9569', '#7dba74'], bush: ['#2c6a52', '#3f9159', '#69b65c', '#a8da6c'] },
  { oak: [['#1f5a4a', '#2f7f50', '#50a455', '#8dcc5f'], ['#2a6340', '#4a8d45', '#78b24c', '#b6d95f']], pine: ['#1a4c4a', '#286a58', '#428a60', '#70ae69'], bush: ['#1f5a4a', '#2f7f50', '#50a455', '#8dcc5f'] },
  { oak: [['#8a3a32', '#c25a36', '#e68b3e', '#f8c25c'], ['#8f2f45', '#bd4148', '#e06a52', '#f7a56c'], ['#9a6a28', '#cc9434', '#eab944', '#fbe07a']], pine: ['#24504a', '#356e58', '#558a5c', '#8aac67'], bush: ['#7f4a32', '#b06c38', '#d69a48', '#f0c868'] },
  { oak: [['#6d8ba3', '#9dbccd', '#d0e2ea', '#f8fcfd'], ['#7a8fae', '#a9bfd4', '#d6e3ee', '#fbfdff']], pine: ['#2f5a66', '#5f8b95', '#c3dae2', '#f8fcfd'], bush: ['#6d8ba3', '#9dbccd', '#d0e2ea', '#f8fcfd'] }
];
const GRASS = [
  ['#55a140', '#68b23c', '#7cc040', '#a6d84e'], ['#44913d', '#56a23a', '#69b13e', '#92ca4a'],
  ['#a58c38', '#b79e40', '#c9b14c', '#e0ca62'], ['#cfdfe9', '#dfebf1', '#edf5f8', '#ffffff']
];

// a rim of sunlight along the top left of a crown
function warmEdge(s) { const lit = []; for (let y = 0; y < 40; y++) for (let x = 0; x < s.w; x++) if (s.get(x, y) && (!s.get(x, y - 1) || !s.get(x - 2, y - 1)) && x < s.w * .7) lit.push([x, y]); for (const [x, y] of lit) s.px(x, y, mix(s.get(x, y), '#fff2a0', .42)); }

function treeSprite(kind, pal, seed) {
  const r = rng(seed * 97 + 5), s = new Sp(40, 54);
  if (kind === 'pine') {
    s.rect(18, 42, 5, 11, WOOD[1]).rect(18, 42, 2, 11, WOOD[2]).rect(22, 42, 1, 11, WOOD[0]);
    for (let i = 0; i < 4; i++) {
      const top = 2 + i * 10, hgt = 17, half = 7 + i * 3.1;
      for (let y = 0; y < hgt; y++) {
        const w = half * (y / hgt) + .8 + (y === hgt - 1 ? -1.5 : 0);
        for (let x = -Math.ceil(w); x <= w; x++) {
          const ragged = y > hgt - 4 && hash(x + 50, i, seed) > .62; if (ragged) continue;
          let l = .72 - x / half * .28 - (y / hgt) * .35 + (hash((x + 60) >> 1, (y + i * 9) >> 1, seed) - .5) * .3;
          if (y < 4 && i) l -= .3;
          s.px(20 + x, top + y, pal[Math.max(0, Math.min(3, Math.floor(l * 4)))]);
        }
      }
    }
  } else {
    s.rect(17, 36, 6, 17, WOOD[1]).rect(17, 36, 2, 17, WOOD[2]).rect(22, 36, 1, 17, WOOD[0]).dots(WOOD[1], 16, 52, 23, 52, 15, 52, 24, 52).dots(WOOD[0], 20, 42, 20, 46, 19, 49);
    const c = [[20, 21, 13]];
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + r() * .6; c.push([20 + Math.cos(a) * (9 + r() * 2), 21 + Math.sin(a) * (8 + r() * 2.5), 7 + r() * 2]); }
    s.blob(c, pal, seed, .2);
    for (let i = 0; i < 46; i++) {      // clumps of leaves that catch the light
      const x = 6 + r() * 28 | 0, y = 4 + r() * 32 | 0; if (!s.get(x, y) || !s.get(x + 2, y + 1)) continue;
      const lit = (20 - x) * .5 + (22 - y) > 2; s.px(x, y, lit ? mix(pal[3], '#fff6b0', .45) : pal[0]).px(x + 1, y, lit ? pal[3] : pal[0]).px(x, y + 1, lit ? pal[3] : pal[1]);
    }
  }
  warmEdge(s);
  return s.outline().canvas();
}

// People: slim, big-headed farm folk, drawn from their "look". Every part is optional, so old saves still work.
function personSprites(L) {
  const skin = L.skin, skinD = mix(skin, '#8a3f4a', .28), skinL = mix(skin, '#fff6e0', .25);
  const hair = L.hair, hairL = mix(hair, '#fff0d0', .34), hairD = mix(hair, INK, .34);
  const tones = c => [mix(c, INK, .32), c, mix(c, '#ffffff', .24)];
  const top = L.top || 'tee', bottom = L.bottom || 'pants', feet = L.feet || 'shoes', hat = L.hat || 'none', st = L.style || 'short';
  const [shD, sh, shL] = tones(L.shirt), [paD, pa, paL] = tones(L.pants), [soD, so] = tones(L.shoes || '#5a3a34'), [haD, ha, haL] = tones(L.hatc || '#c8553d');
  const eye = L.eyes || '#3f6fb0', [meD, me, meL] = tones('#a9b0c0'), GOLD = '#ffd86a', BELT = '#4a3038';
  const frame = (dir, f) => {
    const s = new Sp(18, 30), step = f === 1 || f === 3, sm = L.small ? 3 : 0;
    const t = sm - (step ? 1 : 0);                       // the whole upper body bobs while walking
    const hy = 5 + t, ty = 16 + t, hip = 22 + t, side = dir === 2;
    // ---------- legs and feet ----------
    const long = top === 'robe' || top === 'dress';
    const leg = (x, w, lift, col, dk) => {
      const end = 27 - lift;
      for (let y = hip; y <= end; y++) { const bare = (bottom === 'shorts' && y > hip + 1) || bottom === 'skirt'; s.rect(x, y, w, 1, bare ? skin : col); s.px(x, y, bare ? skinD : dk); }
      if (feet === 'boots') s.rect(x, end - 2, w, 3, so).px(x, end - 2, soD).rect(x, end - 2, w, 1, mix(so, '#ffffff', .2));
    };
    const shoe = (x, w, lift) => { const y = 28 - lift; s.rect(x, y, w, 1, soD).rect(x + 1, y - (feet === 'sandals' ? 0 : 1), Math.max(1, w - 2), 1, feet === 'sandals' ? soD : so); if (feet === 'sandals') s.rect(x, y - 1, w, 1, skin); };
    if (side) {
      const a = f === 1 ? 2 : f === 3 ? -2 : 0;
      leg(8 - a, 2, step ? 1 : 0, paD, paD); shoe(8 - a, 3, step ? 1 : 0);
      leg(8 + a, 3, 0, pa, paD); shoe(8 + a, 4, 0);
    } else {
      const l = f === 1 ? 1 : 0, r = f === 3 ? 1 : 0;
      leg(6, 2, l, pa, paD); leg(10, 2, r, pa, paD); shoe(5, 3, l); shoe(10, 3, r);
      if (bottom !== 'skirt') s.rect(8, hip, 2, 1, paD);
    }
    // ---------- body ----------
    const bx = side ? 7 : 6, bw = side ? 5 : 6;
    if (side) s.rect(bx, ty, bw, 6, sh).rect(bx, ty, 1, 6, shD).rect(bx + bw - 1, ty, 1, 3, shL);
    else s.rect(5, ty, 8, 1, sh).rect(bx, ty + 1, bw, 5, sh).rect(bx + bw - 1, ty + 1, 1, 5, shD).px(bx, ty + 1, shL).px(bx, ty + 2, shL);
    if (bottom === 'skirt' && !long) { s.rect(bx - 1, hip, bw + 2, 3, pa).rect(bx - (side ? 1 : 2), hip + 2, bw + (side ? 3 : 4), 1, pa).rect(bx - 1, hip, bw + 2, 1, paL).px(bx + 2, hip + 1, paD).px(bx + 2, hip + 2, paD).px(bx + bw - 2, hip + 2, paD); }
    else s.rect(bx, hip - 1, bw, 1, BELT).rect(bx, hip, bw, 1, pa);
    if (top === 'overalls') { s.rect(bx + 1, ty + 2, bw - 2, 4, pa).rect(bx + 1, ty + 2, bw - 2, 1, paL).rect(bx, hip - 1, bw, 1, pa); if (dir === 0) s.rect(bx + 1, ty, 1, 2, pa).rect(bx + bw - 2, ty, 1, 2, pa).px(bx + 1, ty + 2, GOLD).px(bx + bw - 2, ty + 2, GOLD); if (dir === 1) s.line(bx + 1, ty, bx + bw - 2, ty + 2, pa).line(bx + bw - 2, ty, bx + 1, ty + 2, pa); }
    else if (top === 'vest') { const v = '#6b4a35', vD = '#4a3038'; if (dir === 0) s.rect(bx, ty, 2, 5, v).rect(bx + bw - 2, ty, 2, 5, vD).rect(8, ty, 2, 5, sh).px(8, ty + 2, GOLD).px(8, ty + 4, GOLD); else s.rect(bx, ty, bw, 5, v).rect(bx + bw - 1, ty, 1, 5, vD); }
    else if (top === 'jacket') { s.rect(bx, ty, bw, 6, sh).rect(bx + bw - 1, ty, 1, 6, shD); if (dir === 0) s.rect(8, ty, 2, 6, '#f4ecdc').px(7, ty, shL).px(10, ty, shL).px(7, ty + 1, shL).px(10, ty + 1, shL).rect(bx, hip - 1, bw, 1, shD); }
    else if (top === 'tunic') { s.rect(bx - (side ? 0 : 1), hip - 1, bw + (side ? 0 : 2), 4, sh).rect(bx - (side ? 0 : 1), hip + 2, bw + (side ? 0 : 2), 1, GOLD).rect(bx, hip - 1, bw, 1, BELT); if (dir === 0) s.px(8, hip - 1, GOLD).px(8, ty, skinD).px(9, ty, skinD).px(8, ty + 1, shD).px(9, ty + 1, shD); }
    else if (top === 'dress' || top === 'robe') {
      const end = top === 'robe' ? 27 + Math.min(0, t) : hip + 3;
      for (let y = hip - 1; y <= end; y++) { const g = Math.min(2, (y - hip + 2) >> 1), x0 = bx - (side ? g >> 1 : g), x1 = bx + bw - 1 + (side ? g >> 1 : g); s.rect(x0, y, x1 - x0 + 1, 1, sh).px(x0, y, shL).px(x1, y, shD); if (!side) s.px(8, y, y > hip ? shD : sh); }
      s.rect(bx, hip - 1, bw, 1, top === 'robe' ? GOLD : haD); if (top === 'robe') s.rect(bx - 1, end, bw + 2, 1, GOLD);
    } else if (top === 'armor') {
      s.rect(bx, ty, bw, 5, me).rect(bx, ty, bw, 1, meL).rect(bx + bw - 1, ty, 1, 5, meD).rect(bx, ty + 4, bw, 1, meD);
      if (dir === 0) s.rect(8, ty + 1, 2, 4, sh).px(8, ty + 1, shL);
      if (!side) s.rect(3, ty, 3, 2, me).rect(3, ty, 3, 1, meL).rect(12, ty, 3, 2, me).rect(12, ty, 3, 1, meL); else s.rect(7, ty, 3, 2, meL);
    } else if (top === 'tee' && dir === 0) s.px(8, ty, skinD).px(9, ty, skinD);
    if (L.apron && dir !== 1) { const ax = side ? bx + bw - 2 : bx + 1, aw = side ? 2 : bw - 2; s.rect(ax, ty + 2, aw, 7, L.apron).rect(ax, ty + 2, aw, 1, mix(L.apron, '#ffffff', .3)).rect(ax, ty + 8, aw, 1, mix(L.apron, INK, .2)); if (!side) s.px(bx + 1, ty + 1, L.apron).px(bx + bw - 2, ty + 1, L.apron); }
    // ---------- arms ----------
    const sleeve = top === 'armor' ? meD : top === 'overalls' || top === 'vest' || top === 'tee' ? sh : shD;
    const full = top === 'jacket' || top === 'robe' || top === 'tunic' || top === 'armor';
    const arm = (x, len, col, hand) => { for (let i = 0; i < len; i++) s.px(x, ty + 1 + i, i < (full ? len : 2) ? col : hand).px(x + 1, ty + 1 + i, i < (full ? len : 2) ? col : hand); s.rect(x, ty + 1 + len, 2, 1, hand); };
    if (side) { const sw = f === 1 ? 2 : f === 3 ? -2 : 0; for (let i = 0; i < 5; i++) { const x = 8 + Math.round(sw * i / 4); s.rect(x, ty + 1 + i, 2, 1, i < (full ? 4 : 2) ? mix(sleeve, INK, .16) : skin); } s.rect(8 + sw, ty + 6, 2, 1, skin); }
    else { const la = f === 1 ? -1 : 0, ra = f === 3 ? -1 : 0; arm(4, 4 + la, sleeve === sh ? shL : sleeve, skin); arm(12, 4 + ra, sleeve === sh ? shD : sleeve, skinD); }
    // ---------- head ----------
    if (side) s.rect(7, hy, 7, 1, skin).rect(6, hy + 1, 9, 8, skin).rect(7, hy + 9, 7, 1, skin).rect(9, hy + 10, 4, 1, skinD).px(15, hy + 6, skin);
    else s.rect(6, hy, 6, 1, skin).rect(5, hy + 1, 8, 8, skin).rect(6, hy + 9, 6, 1, skin).rect(8, hy + 10, 2, 1, skinD).px(4, hy + 6, skin).px(13, hy + 6, skinD);
    const eyeAt = (x, flip) => { s.rect(x, hy + 5, 2, 1, INK); s.px(x + (flip ? 1 : 0), hy + 6, '#ffffff').px(x + (flip ? 0 : 1), hy + 6, eye); s.px(x + (flip ? 1 : 0), hy + 7, skinD).px(x + (flip ? 0 : 1), hy + 7, mix(eye, INK, .4)); };
    if (dir === 0) { eyeAt(6, false); eyeAt(10, true); s.px(8, hy + 8, skinD).px(9, hy + 8, skinD).px(5, hy + 8, '#f0948c').px(12, hy + 8, '#f0948c'); if (L.beard) s.rect(6, hy + 8, 6, 2, hair).rect(7, hy + 10, 4, 1, hairD).rect(5, hy + 6, 1, 3, hair).rect(12, hy + 6, 1, 3, hairD).rect(8, hy + 8, 2, 1, skinD); }
    if (side) { s.rect(11, hy + 5, 2, 1, INK).px(11, hy + 6, '#ffffff').px(12, hy + 6, eye).px(12, hy + 7, mix(eye, INK, .4)).px(10, hy + 8, '#f0948c').px(13, hy + 8, skinD); if (L.beard) s.rect(9, hy + 8, 5, 2, hair).rect(10, hy + 10, 3, 1, hairD); }
    // ---------- hair ----------
    if (st !== 'bald') {
      if (dir === 0) {
        s.rect(6, hy - 2, 6, 1, hair).rect(5, hy - 1, 8, 2, hair).rect(4, hy, 10, 2, hair).rect(4, hy + 2, 1, 4, hair).rect(13, hy + 2, 1, 4, hairD)
          .rect(5, hy + 2, 3, 1, hair).px(5, hy + 3, hair).px(9, hy + 2, hair).rect(11, hy + 2, 2, 1, hair).px(12, hy + 3, hairD)
          .rect(6, hy - 1, 3, 1, hairL).px(5, hy, hairL).rect(12, hy, 2, 2, hairD);
      } else if (dir === 1) {
        s.rect(6, hy - 2, 6, 1, hair).rect(5, hy - 1, 8, 2, hair).rect(4, hy, 10, 8, hair).rect(5, hy + 8, 8, 1, hairD).rect(6, hy - 1, 3, 2, hairL).rect(12, hy + 1, 2, 7, hairD).px(7, hy + 4, hairD).px(8, hy + 6, hairD);
      } else {
        s.rect(8, hy - 2, 5, 1, hair).rect(6, hy - 1, 8, 2, hair).rect(5, hy, 10, 2, hair).rect(5, hy + 2, 4, 5, hair).rect(5, hy + 4, 2, 4, hairD).rect(9, hy + 2, 1, 2, hair).px(13, hy + 2, hair).px(14, hy + 2, hair).rect(8, hy - 1, 4, 1, hairL);
      }
    }
    const front = dir === 0, back = dir === 1;
    if (st === 'long') { if (front) s.rect(3, hy + 3, 2, 10, hair).rect(13, hy + 3, 2, 10, hairD).px(4, hy + 13, hairD); if (back) s.rect(4, hy + 6, 10, 9, hair).rect(11, hy + 7, 3, 8, hairD).rect(6, hy + 7, 1, 6, hairL); if (side) s.rect(3, hy + 3, 4, 11, hair).rect(3, hy + 6, 2, 9, hairD); }
    else if (st === 'bob') { if (front) s.rect(3, hy + 2, 2, 8, hair).rect(13, hy + 2, 2, 8, hairD); if (back) s.rect(3, hy + 3, 12, 7, hair).rect(12, hy + 4, 3, 6, hairD); if (side) s.rect(4, hy + 2, 5, 8, hair).rect(4, hy + 7, 3, 3, hairD); }
    else if (st === 'bun') { if (side) s.ell(5, hy, 3, 3, [hairD, hair, hairL]); else s.ell(9, hy - 2, 3.2, 2.6, [hairD, hair, hairL]); }
    else if (st === 'messy') s.dots(hair, 4, hy - 2, 7, hy - 3, 8, hy - 3, 12, hy - 2, 14, hy, 3, hy + 2, 14, hy + 4, 3, hy + 5);
    else if (st === 'spiky') { s.dots(hair, 4, hy - 2, 5, hy - 2, 4, hy - 3, 8, hy - 3, 9, hy - 3, 9, hy - 4, 12, hy - 2, 13, hy - 3, 14, hy - 1, 3, hy, 14, hy + 1, 3, hy + 3); s.dots(hairL, 8, hy - 2, 5, hy - 1); }
    else if (st === 'ponytail') { if (side) s.rect(3, hy + 1, 3, 3, hair).rect(2, hy + 3, 3, 8, hair).rect(2, hy + 8, 2, 4, hairD).rect(4, hy + 1, 1, 2, haD); if (back) s.rect(7, hy + 4, 4, 11, hair).rect(9, hy + 5, 2, 10, hairD).rect(7, hy + 4, 4, 1, ha); if (front) s.rect(14, hy + 2, 2, 8, hairD).px(15, hy + 10, hairD).px(14, hy + 2, ha); }
    else if (st === 'pigtails') { if (side) s.rect(4, hy + 5, 3, 8, hair).rect(4, hy + 10, 2, 3, hairD).rect(5, hy + 5, 2, 1, ha); else s.rect(2, hy + 5, 3, 7, hair).rect(13, hy + 5, 3, 7, hairD).rect(3, hy + 4, 2, 1, ha).rect(13, hy + 4, 2, 1, ha).px(3, hy + 12, hairD).px(14, hy + 12, hairD); }
    else if (st === 'braid') { const x = side ? 4 : back ? 8 : 13; for (let i = 0; i < (side || back ? 10 : 9); i++) s.rect(x, hy + 6 + i, 2, 1, i % 3 === 2 ? hairD : hair).px(x + (i % 3 === 0 ? 0 : 1), hy + 6 + i, i % 3 === 0 ? hairL : hair); s.rect(x, hy + (side || back ? 15 : 14), 2, 1, ha); }
    else if (st === 'curly') { for (const [x, y] of side ? [[6, 0], [9, -2], [12, -1], [4, 3], [4, 7], [6, 8]] : back ? [[5, 0], [9, -2], [13, 0], [4, 4], [14, 4], [5, 8], [9, 9], [13, 8]] : [[5, 0], [9, -2], [13, 0], [3, 4], [15, 4], [3, 8], [15, 8]]) s.ell(x, hy + y, 2.3, 2.3, [hairD, hair, hairL]); }
    else if (st === 'mohawk') { if (side) s.rect(7, hy - 3, 6, 4, hair).rect(8, hy - 4, 4, 1, hairL); else s.rect(8, hy - 4, 2, 6, hair).px(8, hy - 4, hairL).rect(9, hy - 3, 1, 5, hairD); const bare = side ? [[5, 1], [6, 0]] : [[4, 0], [4, 1], [5, -1], [13, 0], [13, 1], [12, -1]]; for (const [x, y] of bare) s.px(x, hy + y, skinD); }
    // ---------- hats ----------
    if (hat === 'straw') s.rect(2, hy, 14, 2, '#e9c46a').rect(2, hy + 1, 14, 1, '#c4963f').rect(5, hy - 3, 8, 3, '#e9c46a').rect(6, hy - 3, 3, 2, '#f9e3a0').rect(5, hy - 1, 8, 1, ha);
    else if (hat === 'cap') { s.rect(5, hy - 3, 8, 2, ha).rect(4, hy - 1, 10, 2, ha).rect(6, hy - 3, 3, 1, haL).rect(4, hy + 1, 10, 1, haD); if (dir === 0) s.rect(5, hy + 2, 8, 1, haD); if (side) s.rect(13, hy + 1, 4, 1, haD); }
    else if (hat === 'wizard') { const x = side ? 8 : 9; for (let i = 0; i < 6; i++) s.rect(x - (i >> 1) - (i ? 1 : 0), hy - 5 + i, i + 1 + (i ? 1 : 0), 1, ha); s.rect(2, hy + 1, 14, 2, ha).rect(2, hy + 2, 14, 1, haD).rect(5, hy, 8, 1, GOLD).px(x - 1, hy - 3, GOLD); }
    else if (hat === 'beanie') s.rect(6, hy - 3, 6, 1, ha).rect(4, hy - 2, 10, 3, ha).rect(6, hy - 2, 3, 1, haL).rect(4, hy + 1, 10, 2, haD).rect(8, hy - 5, 2, 2, haL);
    else if (hat === 'bandana') { s.rect(4, hy - 1, 10, 3, ha).rect(5, hy - 2, 8, 1, ha).rect(4, hy + 1, 10, 1, haD).px(7, hy, '#fff6dc').px(11, hy - 1, '#fff6dc'); if (side || back) s.rect(side ? 3 : 8, hy + 2, 2, 3, haD); }
    else if (hat === 'cowboy') s.rect(1, hy + 1, 16, 1, '#8a5a35').rect(2, hy, 14, 1, '#a8713f').dots('#8a5a35', 1, hy, 16, hy).rect(5, hy - 3, 8, 3, '#a8713f').rect(6, hy - 4, 6, 1, '#c4915c').rect(8, hy - 4, 2, 1, '#8a5a35').rect(5, hy - 1, 8, 1, haD);
    else if (hat === 'flowers') { s.rect(4, hy, 10, 1, LEAF[1]); for (let i = 0; i < 5; i++) s.rect(4 + i * 2, hy - 1 + (i & 1), 2, 2, ['#ff8a90', '#ffd86a', '#ffffff', '#b69ae0', '#ff8a90'][i]).px(5 + i * 2, hy - 1 + (i & 1), '#f2a33a'); }
    else if (hat === 'headband') { s.rect(4, hy + 1, 10, 1, ha).px(5, hy + 1, haL); if (side) s.rect(3, hy + 2, 2, 3, ha); }
    else if (hat === 'helmet') { s.rect(6, hy - 3, 6, 1, meL).rect(4, hy - 2, 10, 4, me).rect(5, hy - 2, 3, 2, meL).rect(4, hy + 2, 10, 1, meD).rect(8, hy - 5, 2, 3, ha); if (front) s.rect(4, hy + 3, 1, 4, me).rect(13, hy + 3, 1, 4, meD); if (side) s.rect(5, hy + 3, 3, 4, meD); if (back) s.rect(4, hy + 3, 10, 4, me); }
    return s.outline();
  };
  const out = [[], [], [], []];
  for (let f = 0; f < 4; f++) { for (let d = 0; d < 3; d++) out[d].push(frame(d, f).canvas()); out[3].push(frame(2, f).flip().canvas()); }
  return out;   // out[direction][frame]; directions: 0 down, 1 up, 2 right, 3 left
}

function animalSprites() {
  const both = fn => { const a = [fn(0), fn(1)].map(s => s.outline()); return [a.map(s => s.canvas()), a.map(s => s.flip().canvas())]; };
  const A = {};
  A.chicken = both(f => {
    const s = new Sp(18, 17), w = ['#c9b8a8', '#efe3d2', '#fffaf0'];
    s.ell(8, 9.5, 5.5, 4, w).rect(1, 5, 3, 4, w[1]).px(1, 4, w[2]).ell(12.5, 6, 2.8, 3, w).rect(11, 1, 3, 2, '#e14b4b').px(12, 0, '#e14b4b');
    s.rect(15, 6, 2, 1, '#f2a33a').px(14, 8, '#e14b4b').px(13, 5, INK).rect(5, 9, 5, 2, w[0]);
    return f ? s.rect(6, 13, 1, 3, '#e08a30').rect(10, 13, 1, 2, '#e08a30') : s.rect(7, 13, 1, 2, '#e08a30').rect(9, 13, 1, 3, '#e08a30');
  });
  A.cow = both(f => {
    const s = new Sp(32, 25), w = ['#cbbdb4', '#f1e7dc', '#fffaf2'], b = '#6b4438';
    for (const [x, d] of [[6, 0], [10, 1], [18, 1], [22, 0]]) s.rect(x, 17, 3, d === f ? 6 : 5, d ? w[0] : w[1]).rect(x, d === f ? 22 : 21, 3, 1, '#4a3038');
    s.ell(14, 12, 11, 6.8, w).rect(1, 9, 1, 8, b).px(1, 17, INK);
    s.ell(9, 9.5, 4, 3, [b, b, '#87594a']).ell(17, 13, 3.5, 3, [b, b, '#87594a']).rect(12, 18, 5, 1, '#f0a5a0');
    s.ell(26, 9, 4.2, 4.6, w).rect(23, 4, 2, 2, b).rect(28, 4, 2, 2, b).rect(25, 3, 1, 2, '#e8d5a8').rect(27, 3, 1, 2, '#e8d5a8');
    return s.rect(25, 11, 6, 3, '#f0a5a0').dots('#b0605f', 27, 12, 29, 12).px(27, 8, INK).px(24, 8, b).px(24, 7, b);
  });
  A.sheep = both(f => {
    const s = new Sp(28, 22), w = ['#c3b9c4', '#e6dfe2', '#fffdf8'], b = '#4d4152';
    for (const [x, d] of [[7, 0], [10, 1], [16, 1], [19, 0]]) s.rect(x, 15, 2, d === f ? 5 : 4, b);
    s.blob([[8, 10, 5.5], [13, 8, 6], [18, 10, 5.5], [13, 12, 6], [8, 13, 4], [18, 13, 4]], w, 3, .1);
    return s.ell(23, 9, 3, 4, [b, '#65566c']).rect(20, 7, 2, 2, b).ell(21.5, 5, 3, 2.2, w).px(24, 8, '#ffffff').px(24, 9, INK);
  });
  A.cat = both(f => {
    const s = new Sp(20, 16), o = ['#b0602c', '#e08b3c', '#f7b45e'], w = '#fff3de';
    s.ell(8, 9.5, 5.5, 3.5, o).ell(14, 7, 3.6, 3.4, o).rect(11, 2, 2, 3, o[1]).rect(15, 2, 2, 3, o[1]).px(14, 6, INK).px(16, 6, INK).rect(14, 8, 3, 1, w).px(15, 7, '#f08a8a');
    s.rect(1, f ? 3 : 4, 2, 5, o[1]).rect(2, 8, 2, 2, o[1]).px(1, f ? 2 : 3, w).dots(o[0], 6, 7, 8, 7, 10, 8);
    for (const [x, d] of [[4, 0], [6, 1], [10, 1], [12, 0]]) s.rect(x, 12, 1, d === f ? 3 : 2, d ? o[0] : o[1]);
    return s;
  });
  return A;
}

let houseArt = null;
function buildingSprite(o) {
  const { w, h, wall, roof, wallH = 30, snow } = o, s = new Sp(w, h), wy = h - wallH, r = rng(w * 7 + h);
  s.rect(4, wy, w - 8, wallH, wall[1]);
  for (let y = wy + 4; y < h; y += 5) { s.rect(4, y, w - 8, 1, wall[0]); s.rect(4, y + 1, w - 8, 1, wall[2]); }
  s.rect(4, wy, w - 8, 5, wall[0]).rect(4, wy, 3, wallH, WOOD[2]).rect(w - 7, wy, 3, wallH, WOOD[1]).rect(6, wy, 1, wallH, WOOD[0]);
  for (let x = 4; x < w - 4; x += 6) s.rect(x, h - 4, 5, 4, ROCK[1 + (r() * 2 | 0)]).rect(x + 5, h - 4, 1, 4, ROCK[0]);
  s.rect(4, h - 5, w - 8, 1, ROCK[0]);
  if (o.chimney) { const cx = w - 24; s.rect(cx, 0, 9, 16, ROCK[1]).rect(cx, 0, 3, 16, ROCK[2]).rect(cx - 1, 0, 11, 3, ROCK[2]).rect(cx + 7, 3, 2, 13, ROCK[0]).dots(ROCK[0], cx + 2, 6, cx + 4, 9, cx + 1, 11); if (snow) s.rect(cx - 1, 0, 11, 2, '#f8fcfd'); }
  const ry = 6, rh = wy + 4 - ry;
  for (let y = 0; y < rh; y++) {
    const inset = Math.max(0, Math.round(9 * (1 - y / rh))), row = Math.floor(y / 5), k = y % 5;
    for (let x = inset; x < w - inset; x++) {
      const n = hash((x + row % 2 * 4) >> 3, row, w); let l = 1 + (n > .7) + (y < rh * .35) - (y > rh * .8 && n < .4);
      if (k === 4) l = 0; else if ((x + row % 2 * 4) % 8 === 0) l = 0; else if (k === 0) l = Math.min(3, l + 1);
      let c = roof[Math.max(0, Math.min(3, l))];
      if (snow && y < rh * .62 + noise(x / 6, 3, w) * 9) c = k === 4 ? '#d6e5ed' : '#f4fafc';
      s.px(x, ry + y, c);
    }
  }
  s.rect(0, wy + 3, w, 2, roof[0]).rect(9, ry - 1, w - 18, 2, snow ? '#ffffff' : roof[3]);
  s.rect(4, wy + 5, w - 8, 2, mix(wall[0], INK, .35));
  const dx = o.doorX ?? (w >> 1) - 7, dc = o.door || ['#7a3f3a', '#a85a48', '#c97a5a'];
  if (o.wide) { s.rect(dx - 8, h - 23, 30, 23, WOOD[0]).rect(dx - 6, h - 21, 13, 21, dc[1]).rect(dx + 7, h - 21, 13, 21, dc[1]); for (const q of [dx - 6, dx + 7]) { s.line(q, h - 21, q + 12, h - 2, WOOD[3]).line(q + 12, h - 21, q, h - 2, WOOD[3]).rect(q, h - 21, 13, 1, WOOD[3]).rect(q, h - 11, 13, 1, WOOD[3]); } }
  else { s.rect(dx - 1, h - 22, 16, 22, WOOD[0]).rect(dx + 1, h - 20, 12, 20, dc[1]).rect(dx + 1, h - 20, 12, 1, dc[2]).rect(dx + 4, h - 20, 1, 20, dc[0]).rect(dx + 8, h - 20, 1, 20, dc[0]).rect(dx + 10, h - 11, 2, 2, '#ffd86a').rect(dx - 1, h - 1, 16, 1, ROCK[2]); }
  const wins = [];
  for (const x of o.windows || []) {
    const y = wy + 10; wins.push([x + 2, y + 2]);
    s.rect(x, y, 14, 13, WOOD[0]).rect(x + 1, y + 1, 12, 10, '#fff3dc').rect(x + 2, y + 2, 10, 8, '#6fa8c9').line(x + 3, y + 7, x + 7, y + 3, '#c9ecf5').line(x + 4, y + 7, x + 8, y + 3, '#a4d4e6').rect(x + 6, y + 2, 1, 8, '#fff3dc').rect(x + 2, y + 5, 10, 1, '#fff3dc');
    if (o.flowers && !snow) { s.rect(x - 1, y + 11, 16, 3, WOOD[2]); for (let i = 0; i < 7; i++) s.px(x + i * 2 + 1, y + 10 - (i % 2), i % 2 ? ['#ff8a80', '#ffd86a', '#fff'.padEnd(7, 'f')][i % 3] : LEAF[1]).px(x + i * 2, y + 10, LEAF[2]); }
  }
  if (o.sign) { const sx = dx - 3; s.rect(sx, h - 43, 20, 20, o.sign).rect(sx + 1, h - 42, 18, 18, '#fdf4e0'); }
  if (o.broken) {
    for (let i = 0; i < 5; i++) { const x = 8 + r() * (w - 28) | 0, y = 12 + r() * (rh - 14) | 0; s.rect(x, y, 6 + r() * 7 | 0, 5, '#3a2a3a').rect(x + 1, y + 1, 4, 3, '#241a2c'); }
    s.line(dx - 3, h - 18, dx + 17, h - 5, WOOD[3]).line(dx - 3, h - 17, dx + 17, h - 4, WOOD[2]).line(dx - 3, h - 5, dx + 17, h - 18, WOOD[3]).line(dx - 3, h - 4, dx + 17, h - 17, WOOD[2]);
  }
  s.outline();
  const img = s.canvas(); if (o.sign) img.getContext('2d').drawImage(itemSprite(o.icon), dx - 2, h - 42); return { img, wins };
}

function cropSprite(id, stage) {   // stage 0 to 4, 4 is ripe. 16 x 28, soil line near the bottom
  const c = CROPS[id], s = new Sp(18, 28), P = c.pal, G = LEAF, by = 25;
  if (stage === 0) { return s.dots('#f3dfae', 5, 21, 11, 20, 8, 23, 13, 23).dots('#c9a86a', 5, 22, 11, 21, 8, 24, 13, 24).canvas(); }
  if (stage === 1) { s.rect(8, 20, 1, 5, G[1]).dots(G[2], 7, 20, 6, 19, 9, 19, 10, 18).dots(G[3], 6, 18, 10, 17); return s.outline(INK, .5).canvas(); }
  if (c.look === 'root') {
    const n = stage === 2 ? 5 : 8;
    if (stage === 4) s.ell(9, 22.5, 4.2, 3.4, P);
    for (const [dx, k] of [[-4, 1], [4, 1], [-2, 2], [2, 0], [0, 2]]) { const t = stage === 4 ? 20 : 24; s.line(9, t, 9 + dx * n / 6, t - n + Math.abs(dx) * .6, G[k]).line(10, t, 10 + dx * n / 6, t - n + 1 + Math.abs(dx) * .6, G[k + 1]); }
  } else if (c.look === 'bush') {
    const r = stage === 2 ? 4 : 5.5; s.blob([[9 - r * .6, by - r + 1, r], [9 + r * .6, by - r + 1, r], [9, by - r * 1.3, r]], G, 4, .12);
    if (stage === 3) s.dots('#ffffff', 5, 19, 12, 18, 9, 21);
    if (stage === 4) for (const [x, y] of [[4, 19], [11, 17], [8, 21], [13, 21], [7, 16]]) s.rect(x, y, 2, 2, P[1]).px(x, y, P[3]).px(x + 1, y + 1, P[0]);
  } else if (c.look === 'vine') {
    s.rect(8, 6, 2, 20, WOOD[2]).rect(9, 6, 1, 20, WOOD[1]);
    const t = stage === 2 ? 17 : stage === 3 ? 12 : 9;
    for (let y = 24; y > t; y -= 4) s.blob([[6, y, 3.6], [12, y - 1, 3.6]], G, y, .12);
    if (stage === 4) for (const [x, y] of [[3, 19], [12, 20], [11, 13], [4, 12]]) s.ell(x + 1.5, y + 1.5, 2, 2, P);
  } else if (c.look === 'stalk') {
    const t = stage === 2 ? 15 : stage === 3 ? 8 : 3;
    s.rect(8, t, 2, 26 - t, G[1]).rect(8, t, 1, 26 - t, G[2]);
    for (let y = 22, k = 0; y > t + 2; y -= 4, k++) { const d = k % 2 ? 1 : -1; s.line(9, y, 9 + d * 5, y - 4, G[2]).line(9, y + 1, 9 + d * 6, y - 2, G[1]).px(9 + d * 6, y - 1, G[1]); }
    if (stage === 4) { s.ell(12.5, 13, 2, 4, P).ell(5.5, 17, 2, 3.6, P).dots('#f7e3a0', 8, 2, 9, 1, 10, 2, 7, 1); }
  } else if (c.look === 'flower') {
    const t = stage === 2 ? 16 : stage === 3 ? 10 : 8;
    s.rect(8, t, 2, 26 - t, G[1]).ell(5.5, 21, 3, 1.8, G).ell(12.5, 19, 3, 1.8, G);
    if (stage === 3) s.ell(9, 9, 3, 3, G); if (stage === 4) s.ell(9, 8, 6.2, 6.2, P).ell(9, 8, 3, 3, ['#4a2a24', '#6d4030', '#8a5a3a']);
  } else if (c.look === 'gourd') {
    s.blob([[5, 22, 3.6], [13, 22, 3.6], [9, 20, 3.8]], G, 9, .12);
    if (stage === 4) { s.ell(5.5, 20, 3.8, 4.6, P).ell(12.5, 20, 3.8, 4.6, P).ell(9, 20, 3.8, 5.2, P).rect(8, 13, 2, 3, G[0]).px(10, 13, G[1]); }
  } else if (c.look === 'leaf') {
    const r = stage === 2 ? 3 : stage === 3 ? 4.5 : 5.5; s.blob([[9 - r * .7, 22 - r * .4, r], [9 + r * .7, 22 - r * .4, r], [9, 20 - r * .8, r]], P, 6, .3);
  }
  return s.outline(INK, .6).canvas();
}

function itemSprite(id) {
  const s = new Sp(18, 18), W = WOOD;
  const metal = l => [['#6d6f7e', '#9b9dab', '#d5d7dd'], ['#96532f', '#cf7f45', '#f7bb80'], ['#4a7f95', '#7cc0cc', '#d2f5f0']][(l || 1) - 1];
  const handle = () => s.line(4, 14, 12, 6, W[2]).line(4, 15, 13, 6, W[1]);
  if (id.startsWith('jam:')) { const P = CROPS[id.slice(4)].pal; return s.rect(4, 6, 10, 10, P[1]).rect(4, 6, 2, 10, P[2]).rect(12, 6, 2, 10, P[0]).rect(5, 9, 7, 4, '#fff3dc').rect(7, 10, 3, 2, P[2]).rect(4, 3, 10, 3, '#e9c46a').rect(4, 3, 10, 1, '#fbe7a8').outline().canvas(); }
  if (id.startsWith('seed_')) { const P = CROPS[id.slice(5)].pal; return s.rect(4, 3, 10, 13, '#f3e2bf').rect(12, 3, 2, 13, '#d3b98a').rect(4, 3, 10, 2, '#fff6e0').rect(4, 5, 10, 1, '#c9a870').ell(9, 10.5, 3.2, 3.2, P).rect(9, 6, 1, 2, LEAF[1]).px(10, 6, LEAF[2]).outline().canvas(); }
  if (FISH[id]) {
    const f = FISH[id], P = f.pal;
    if (f.squid) { s.ell(9, 6, 4, 5, P).rect(4, 4, 10, 2, P[2]); for (let i = 0; i < 5; i++) s.rect(5 + i * 2, 10, 1, 4 + i % 2 * 2, P[1]); return s.px(7, 9, INK).px(11, 9, INK).outline().canvas(); }
    const rx = f.long ? 6.5 : 5.5, ry = f.tall ? 4.6 : f.long ? 2.8 : 3.6, Q = [P[3], P[2], P[1], P[0]].reverse();
    s.ell(7.5, 9, rx, ry, Q);
    for (let i = 0; i < 4; i++) s.rect(12 + i, 9 - i, 1, 1 + i * 2, P[1]); s.rect(15, 6, 1, 2, P[0]);
    s.rect(6, 9 - ry - 1 | 0, 4, 1, P[0]).rect(7, 9 + ry | 0, 3, 1, P[1]);
    if (f.stripe) for (const x of [6, 9, 11]) s.rect(x, 7, 1, 3, f.stripe); if (f.spots) s.dots(f.spots, 6, 7, 8, 8, 10, 7, 9, 10, 7, 10);
    return s.rect(3, 7, 2, 2, '#ffffff').px(3, 8, INK).outline().canvas();
  }
  if (CROPS[id]) {
    const c = CROPS[id], P = c.pal;
    const top = (x = 9, y = 5) => s.line(x, y, x - 3, y - 4, LEAF[1]).line(x, y, x + 3, y - 4, LEAF[2]).line(x, y, x, y - 4, LEAF[3]);
    if (id === 'potato') s.ell(9, 9, 6.5, 5, P).dots(P[0], 6, 8, 10, 10, 12, 7);
    else if (id === 'radish' || id === 'beet') { s.ell(9, 10, 5, 4.8, P).rect(8, 14, 2, 2, P[1]).px(8, 16, P[2]); top(); }
    else if (id === 'strawberry') { s.ell(9, 8.5, 5, 4.5, P).ell(9, 11.5, 3, 4, P).dots('#ffe08a', 7, 8, 10, 7, 9, 10, 12, 9, 8, 12, 6, 10).rect(6, 3, 6, 2, LEAF[2]).dots(LEAF[1], 5, 5, 9, 5, 12, 5, 9, 2); }
    else if (id === 'tomato') s.ell(9, 10, 6, 5.4, P).rect(7, 4, 4, 1, LEAF[2]).dots(LEAF[1], 6, 5, 9, 5, 11, 5, 9, 3);
    else if (id === 'corn') { s.ell(9, 8, 3.4, 7, P); for (let y = 3; y < 14; y += 2) s.dots(P[0], 8, y, 10, y); s.line(4, 8, 7, 15, LEAF[2]).line(5, 8, 8, 15, LEAF[1]).line(14, 8, 11, 15, LEAF[1]).line(13, 9, 10, 15, LEAF[2]); }
    else if (id === 'blueberry') { s.ell(6, 11, 3.6, 3.6, P).ell(12, 11, 3.6, 3.6, P).ell(9, 7, 3.6, 3.6, P).dots(P[0], 9, 6, 6, 10, 12, 10).rect(9, 2, 3, 2, LEAF[2]); }
    else if (id === 'grape') { for (const [x, y] of [[5, 7], [9, 7], [13, 7], [7, 10], [11, 10], [9, 13]]) s.ell(x, y, 2.6, 2.6, P); s.rect(8, 2, 2, 3, WOOD[1]).rect(10, 2, 3, 2, LEAF[2]); }
    else if (id === 'sunflower') s.rect(8, 11, 2, 6, LEAF[1]).ell(9, 8, 6.6, 6.6, P).ell(9, 8, 3.2, 3.2, ['#4a2a24', '#6d4030', '#8a5a3a']);
    else if (id === 'pumpkin') s.ell(5, 10.5, 3.8, 4.8, P).ell(13, 10.5, 3.8, 4.8, P).ell(9, 10.5, 4, 5.6, P).rect(8, 2, 2, 4, LEAF[0]).px(10, 2, LEAF[1]);
    else if (id === 'kale') s.blob([[6, 7, 4], [12, 7, 4], [9, 5, 4], [9, 10, 4]], P, 2, .35).rect(8, 11, 2, 6, '#d9efc4');
    return s.outline().canvas();
  }
  if (typeof GUNS !== 'undefined' && (GUNS[id] || id === 'kevlar' || id === 'tactic')) return gunSprite(id);
  if (id === 'venom' || ARMS[id]) return armSprite(id);
  if (id.startsWith('sword')) {
    const l = +id[5], B = [['#8a7a6a', '#b5a48e', '#ddd0b8'], ['#96532f', '#cf7f45', '#f7bb80'], ['#7a8a9e', '#b4c4d4', '#f0f8ff'], ['#5a3f8a', '#a07ad8', '#e8d4ff']][l - 1];
    s.line(6, 11, 14, 3, B[1]).line(6, 10, 13, 3, B[2]).line(7, 11, 15, 3, B[0]).px(15, 2, B[2]).px(14, 2, B[2]);
    s.line(3, 9, 8, 14, l === 4 ? '#e8486a' : '#d9a03c').line(4, 9, 8, 13, l === 4 ? '#ff9ab0' : '#ffd86a').line(2, 15, 5, 12, W[1]).line(3, 15, 5, 13, W[2]).px(2, 16, l === 4 ? '#7ce0de' : '#d9a03c').px(1, 15, '#d9a03c'); if (l === 4) s.px(10, 6, '#7ce0de').px(12, 4, '#7ce0de');
    return s.outline().canvas();
  }
  const m = metal(typeof S !== 'undefined' && S ? S.tools[id] : 1);
  switch (id) {
    case 'hoe': handle(); s.rect(10, 3, 5, 2, m[1]).rect(10, 3, 5, 1, m[2]).rect(9, 4, 2, 4, m[1]).px(9, 8, m[0]); break;
    case 'axe': handle(); s.rect(8, 3, 6, 4, '#c8433a').rect(8, 3, 6, 1, '#ee7a62').rect(13, 7, 2, 1, '#8f2c33').rect(6, 2, 2, 8, m[1]).rect(5, 1, 1, 10, m[2]).rect(4, 3, 1, 6, m[2]).rect(8, 7, 2, 2, m[0]); break;
    case 'pick': handle(); s.line(6, 3, 12, 4, m[2]).line(12, 4, 15, 11, m[1]).line(7, 4, 12, 5, m[1]).line(11, 5, 14, 11, m[0]); break;
    case 'can': s.rect(5, 7, 8, 8, m[1]).rect(5, 7, 2, 8, m[2]).rect(11, 7, 2, 8, m[0]).rect(4, 6, 10, 1, m[2]).line(13, 12, 16, 7, m[1]).rect(15, 6, 2, 2, m[2]).line(6, 5, 9, 2, m[0]).line(9, 2, 12, 5, m[0]).rect(6, 7, 6, 1, '#6fc3e8'); break;
    case 'rod': s.line(3, 15, 14, 3, W[2]).line(3, 16, 6, 13, W[0]).rect(5, 11, 3, 3, m[1]).rect(14, 3, 1, 8, '#ffffff').rect(13, 11, 3, 2, '#e8554d').rect(13, 13, 3, 1, '#ffffff'); break;
    case 'wood': s.rect(2, 9, 13, 5, W[1]).rect(2, 9, 13, 2, W[2]).ell(14, 11.5, 2.5, 2.8, [W[3], '#e3bd85']).rect(4, 4, 11, 5, W[1]).rect(4, 4, 11, 2, W[3]).ell(14, 6.5, 2.5, 2.8, [W[3], '#e3bd85']).px(14, 6, W[1]).px(14, 11, W[1]); break;
    case 'stone': s.ell(9, 10, 6.5, 5, ROCK).dots(ROCK[0], 7, 9, 8, 10, 11, 12); break;
    case 'copper': s.ell(9, 10, 6.5, 5, ROCK).ell(6, 9, 2, 1.8, ['#a8562c', '#ef9a55', '#ffd0a0']).ell(11, 11, 2.4, 1.8, ['#a8562c', '#ef9a55', '#ffd0a0']).ell(10, 7, 1.5, 1.2, ['#ef9a55', '#ffd0a0']); break;
    case 'iron': s.ell(9, 10, 6.5, 5, ROCK).ell(6, 9, 2, 1.8, ['#8a4a4a', '#c98078', '#f3c4b4']).ell(11, 11, 2.4, 1.8, ['#8a4a4a', '#c98078', '#f3c4b4']).rect(9, 6, 3, 2, '#e8dfe4'); break;
    case 'coal': s.ell(9, 10.5, 6, 4.8, ['#1f1a2c', '#332c44', '#4d4562', '#7a7192']).dots('#a9a0c0', 7, 8, 11, 9, 8, 12).rect(11, 6, 3, 3, '#332c44').px(12, 6, '#7a7192'); break;
    case 'cubar': case 'febar': { const b = id === 'cubar' ? ['#96532f', '#cf7f45', '#f7bb80', '#ffe2c0'] : ['#5f6b80', '#93a3b8', '#c8d4e0', '#ffffff']; for (let i = 0; i < 4; i++) s.rect(5 - i, 6 + i, 9 + i, 1, i ? b[2] : b[3]); s.rect(1, 10, 13, 4, b[1]).rect(1, 13, 13, 1, b[0]).rect(14, 7, 1, 6, b[0]).rect(15, 8, 1, 4, b[0]).rect(3, 11, 6, 1, b[2]); break; }
    case 'silk': s.ell(9, 9, 6, 6, ['#b0a6c8', '#dcd6ea', '#ffffff']).line(4, 8, 13, 6, '#a398c0').line(4, 11, 14, 9, '#a398c0').line(6, 13, 13, 12, '#a398c0').line(12, 14, 16, 16, '#ffffff'); break;
    case 'fang': for (let i = 0; i < 12; i++) s.rect(5 + (i * i / 18 | 0), 3 + i, Math.max(1, 6 - (i >> 1)), 1, i < 3 ? '#7a4f8a' : '#f3e3c8'); for (let i = 3; i < 11; i++) s.px(5 + (i * i / 18 | 0), 3 + i, '#ffffff'); break;
    case 'furnace': s.rect(3, 4, 12, 13, ROCK[1]).rect(3, 4, 12, 1, ROCK[3]); for (let y = 5; y < 16; y += 4) for (let x = 3; x < 15; x += 4) s.rect(x, y, 3, 3, ROCK[2]); s.rect(6, 1, 6, 3, ROCK[1]).rect(6, 1, 6, 1, ROCK[2]).rect(5, 9, 8, 7, '#241a2c').rect(6, 12, 6, 4, '#8a3a2c').rect(7, 13, 4, 3, '#e8702c'); break;
    case 'chairicon': s.rect(5, 2, 2, 14, W[2]).rect(5, 2, 2, 1, W[3]).rect(5, 9, 9, 3, '#c8553d').rect(5, 9, 9, 1, '#ee8a6e').rect(12, 12, 2, 4, W[1]).rect(7, 4, 4, 1, W[2]).rect(10, 3, 1, 6, W[2]); break;
    case 'hand': s.rect(6, 7, 8, 7, '#fff6e8').rect(4, 8, 3, 3, '#fff6e8').rect(6, 3, 2, 5, '#fff6e8').rect(8, 2, 2, 6, '#fff6e8').rect(10, 2, 2, 6, '#fff6e8').rect(12, 3, 2, 5, '#fff6e8').rect(7, 14, 6, 2, '#d9705c').dots('#dcc6b4', 8, 4, 10, 4, 12, 5, 8, 6, 10, 6, 12, 6).rect(9, 10, 4, 3, '#f3b0a4').rect(6, 13, 8, 1, '#e3cfbc'); break;
    case 'gem': s.rect(6, 4, 6, 2, '#c8fff4').rect(4, 6, 10, 3, '#7ce0de').rect(4, 6, 3, 3, '#e4fffa'); for (let i = 0; i < 5; i++) s.rect(4 + i, 9 + i, 10 - i * 2, 1, i % 2 ? '#4a9fc4' : '#62c4d4'); s.rect(11, 6, 3, 3, '#5a86cf').px(8, 5, '#ffffff'); break;
    case 'acorn': s.ell(9, 11, 3.8, 5, ['#8a5a30', '#c08a48', '#e8bd78']).ell(9, 6.5, 5, 3, [W[0], W[1], W[2]]).rect(8, 2, 2, 2, W[1]); break;
    case 'hay': s.rect(3, 5, 12, 10, '#e2b84c').rect(3, 5, 12, 2, '#f7dd85').rect(6, 5, 1, 10, '#b5523a').rect(11, 5, 1, 10, '#b5523a').dots('#b98a30', 4, 9, 8, 8, 9, 12, 13, 10, 5, 13, 13, 13); break;
    case 'egg': s.ell(9, 9.5, 4.8, 6, ['#d9b48f', '#f3dcc0', '#fff4e4']); break;
    case 'milk': s.rect(5, 6, 8, 10, '#eef4f8').rect(5, 6, 2, 10, '#ffffff').rect(11, 6, 2, 10, '#c3d3e0').rect(7, 3, 4, 3, '#dfeaf2').rect(7, 2, 4, 1, '#4f8fc9').rect(5, 9, 8, 4, '#4f8fc9').rect(7, 10, 4, 2, '#ffffff'); break;
    case 'wool': s.blob([[6, 9, 4], [12, 9, 4], [9, 7, 4.5], [9, 12, 4]], ['#c3b9c4', '#e6dfe2', '#fffdf8'], 5, .15); break;
    case 'bait': s.rect(4, 8, 10, 7, '#8fa3b5').rect(4, 8, 10, 2, '#c8d6e0').ell(8, 6, 2, 2, ['#c9606a', '#f09a98']).ell(11, 6, 1.8, 2, ['#c9606a', '#f09a98']); break;
    case 'boot': s.rect(5, 3, 5, 9, '#7a5a40').rect(5, 11, 10, 4, '#7a5a40').rect(5, 3, 2, 9, '#9a7858').rect(5, 15, 10, 1, '#3f2f2a').dots('#5fa070', 8, 6, 12, 12, 9, 13); break;
    case 'bread': s.ell(9, 9.5, 7, 4.5, ['#9a5a28', '#cf8a42', '#eeb86a', '#ffdf9f']).line(5, 7, 7, 10, '#ffeec4').line(8, 6, 10, 9, '#ffeec4').line(11, 7, 13, 9, '#ffeec4'); break;
    case 'shell': s.ell(9, 10, 6, 5, ['#c98a80', '#f0b8a0', '#ffe4cc']).ell(9, 10, 3.5, 3, ['#ffe4cc', '#e8a090']).ell(9, 10, 1.6, 1.4, ['#b06a68']); break;
    case 'primrose': case 'poppy': case 'snowdrop': {
      const q = { primrose: ['#e8c23a', '#fbe27a', '#fff6c0', '#e08a2a'], poppy: ['#b02a34', '#e54a44', '#ff8a70', '#3a2436'], snowdrop: ['#b9cfe6', '#eef6ff', '#ffffff', '#7fbf6a'] }[id];
      s.rect(8, 9, 2, 8, LEAF[1]).line(9, 15, 4, 11, LEAF[2]).line(9, 15, 14, 12, LEAF[1]);
      for (const [x, y] of [[9, 3.5], [5.5, 6], [12.5, 6], [7, 9.5], [11, 9.5]]) s.ell(x, y, 2.6, 2.4, q.slice(0, 3)); s.rect(8, 6, 2, 2, q[3]); break;
    }
    case 'leek': s.rect(7, 7, 4, 9, '#f3f7e0').rect(10, 7, 1, 9, '#cfdcae').line(8, 7, 3, 1, LEAF[1]).line(9, 7, 8, 0, LEAF[2]).line(9, 7, 14, 2, LEAF[1]).line(8, 6, 4, 1, LEAF[3]).dots('#d8c9a0', 7, 16, 9, 16); break;
    case 'raspberry': for (const [x, y] of [[6, 7], [9, 6], [12, 7], [7, 10], [11, 10], [9, 13], [9, 9]]) s.ell(x, y, 2.4, 2.4, ['#a12458', '#dd4478', '#ff90ac']); s.rect(7, 3, 5, 1, LEAF[2]).px(9, 2, LEAF[1]); break;
    case 'mushroom': s.rect(7, 9, 4, 7, '#f3e3c8').rect(10, 9, 1, 7, '#cfb898').ell(9, 7, 6.6, 4.4, ['#a8501f', '#dd8a30', '#f8bc55']).dots('#fff1c8', 6, 6, 10, 5, 12, 8, 8, 8); break;
    case 'hazelnut': s.ell(6.5, 10, 3.8, 4.2, ['#7d4a28', '#b57a40', '#dfae70']).ell(12, 11, 3.6, 4, ['#7d4a28', '#b57a40', '#dfae70']).rect(4, 4, 6, 3, LEAF[2]).rect(10, 6, 5, 2, LEAF[1]); break;
    case 'hardwood': s.rect(2, 8, 13, 6, '#5a3840').rect(2, 8, 13, 2, '#7a5050').ell(14, 11, 2.6, 3.2, ['#9a5a48', '#d08a68']).rect(5, 3, 10, 5, '#5a3840').rect(5, 3, 10, 2, '#8a5a58').ell(14, 5.5, 2.4, 2.8, ['#9a5a48', '#d08a68']); break;
    case 'glass': s.rect(3, 3, 12, 13, '#7aa9b5').rect(4, 4, 10, 11, '#bfe8f0').line(5, 12, 10, 5, '#ffffff').line(8, 13, 13, 7, '#e8fbff'); break;
    case 'wildberry': for (const [x, y] of [[6, 9], [11, 8], [8, 13], [12, 12], [9, 10]]) s.ell(x, y, 2.6, 2.6, ['#4a1f6a', '#8a3aa0', '#d090e8']); s.rect(8, 3, 2, 4, LEAF[1]).rect(10, 3, 4, 2, LEAF[2]); break;
    case 'truffle': s.blob([[9, 10, 5.5], [6, 11, 3], [12, 11, 3]], ['#1f1620', '#3a2a30', '#5a4448'], 8, .2).dots('#8a7070', 7, 8, 11, 9, 9, 12); break;
    case 'cornmeal': case 'starch': case 'sugar': s.rect(4, 6, 10, 10, '#d9c49a').rect(4, 6, 2, 10, '#efe0bc').rect(12, 6, 2, 10, '#b89c70').rect(6, 3, 6, 3, '#d9c49a').rect(6, 5, 6, 1, '#8a5a35').ell(9, 11, 2.6, 2.6, id === 'cornmeal' ? ['#c98a1f', '#ffd95c'] : id === 'sugar' ? ['#c25590', '#ffffff'] : ['#8a5a35', '#dba964']); break;
    case 'oil': s.rect(6, 6, 7, 10, '#e2a21c').rect(6, 6, 2, 10, '#ffd850').rect(8, 3, 3, 3, '#c9d8dc').rect(8, 2, 3, 1, '#8a5a35').rect(7, 9, 5, 4, '#fff3dc'); break;
    case 'honey': s.rect(4, 7, 10, 9, '#e8a024').rect(4, 7, 2, 9, '#ffd060').rect(4, 4, 10, 3, '#a8643a').rect(7, 10, 4, 3, '#fff3dc'); break;
    case 'hive': s.rect(4, 6, 10, 4, '#e9c46a').rect(3, 10, 12, 4, '#d9a840').rect(6, 3, 6, 3, '#f4d888').rect(4, 14, 2, 3, W[1]).rect(12, 14, 2, 3, W[1]).rect(7, 11, 4, 2, '#3a2a2a'); break;
    case 'spear': s.line(3, 16, 13, 6, W[2]).line(4, 16, 14, 6, W[1]).line(12, 6, 16, 2, '#d5d7dd').line(11, 5, 15, 1, '#9b9dab').line(13, 7, 16, 4, '#9b9dab').rect(10, 8, 3, 2, '#e8e0f0'); break;
    case 'hammer': s.line(3, 16, 10, 9, W[2]).line(4, 16, 11, 9, W[1]).rect(7, 2, 9, 8, '#4a7f95').rect(7, 2, 9, 3, '#7cc0cc').rect(8, 3, 3, 1, '#d2f5f0').rect(14, 4, 2, 6, '#2f5a70'); break;
    case 'emberblade': s.line(6, 12, 15, 3, '#e0401f').line(7, 12, 16, 3, '#ff9a3c').line(7, 11, 14, 4, '#ffe08a').line(5, 9, 9, 13, '#5b3a3a').line(3, 16, 6, 13, W[1]); break;
    case 'vest': case 'silkw': case 'plate': { const c = id === 'vest' ? ['#96683f', '#c4915c', '#e3bd85'] : id === 'silkw' ? ['#a398c0', '#dcd6ea', '#ffffff'] : ['#5f4a40', '#a8603a', '#f0a060']; s.rect(4, 5, 10, 11, c[1]).rect(2, 4, 4, 4, c[1]).rect(12, 4, 4, 4, c[1]).rect(7, 4, 4, 3, c[0]).rect(4, 5, 2, 11, c[2]).rect(12, 8, 2, 8, c[0]).rect(5, 11, 8, 1, c[0]); break; }
    case 'crystal': s.rect(7, 3, 4, 12, '#8a62d0').rect(7, 3, 2, 12, '#d9b6ff').rect(4, 8, 3, 8, '#b48cf0').rect(11, 6, 3, 10, '#6a46b0').rect(4, 16, 10, 1, '#443459'); break;
    case 'slimegel': s.ell(9, 11, 6, 5, ['#2f8f7a', '#4fd0a8', '#b8ffe4']).dots('#ffffff', 7, 9, 8, 9); break;
    case 'slimecore': s.ell(9, 10, 6.5, 6, ['#7a2f9a', '#c060d8', '#f4b8ff']).rect(6, 2, 6, 3, '#ffd86a').dots('#ffd86a', 6, 1, 9, 0, 11, 1); break;
    case 'ember': s.line(9, 2, 5, 10, '#ff9a3c').line(9, 2, 13, 10, '#ff9a3c').ell(9, 11, 4.2, 4.5, ['#a8281f', '#e8602a', '#ffc860']); break;
    case 'golemcore': s.ell(9, 9.5, 6.5, 6.5, ROCK).ell(9, 9.5, 3.4, 3.4, ['#a8281f', '#ff8a2a', '#ffe08a']); break;
    case 'stew': bowl(); s.ell(9, 8, 6, 2.5, ['#1f6f78', '#7fe6d6']).dots('#d9fff4', 7, 7, 10, 8, 12, 7); break;
    case 'curry': bowl(); s.ell(9, 8, 6, 2.5, ['#a8381f', '#ff8a2a']).dots('#ffe08a', 7, 7, 10, 8).dots(LEAF[1], 12, 7); break;
    case 'sprinkler': s.rect(8, 7, 2, 7, '#8c94a8').rect(5, 14, 8, 2, '#cf7f45').ell(9, 6, 3.4, 2.4, ['#96532f', '#cf7f45', '#f7bb80']).dots('#8fdcff', 3, 4, 2, 7, 15, 4, 16, 7, 9, 1, 5, 2, 13, 2); break;
    case 'lantern': s.rect(5, 6, 8, 9, W[0]).rect(6, 7, 6, 7, '#ffd86a').rect(7, 8, 3, 4, '#fff6c8').rect(4, 4, 10, 2, W[1]).rect(4, 15, 10, 1, W[1]).rect(7, 2, 4, 1, W[2]).px(7, 3, W[2]).px(10, 3, W[2]); break;
    case 'fence': s.rect(3, 4, 3, 12, W[2]).rect(12, 4, 3, 12, W[2]).rect(5, 4, 1, 12, W[1]).rect(14, 4, 1, 12, W[1]).rect(1, 7, 16, 2, W[3]).rect(1, 11, 16, 2, W[3]); break;
    case 'slab': s.rect(3, 4, 7, 5, ROCK[3]).rect(11, 4, 4, 5, ROCK[2]).rect(3, 10, 4, 5, ROCK[2]).rect(8, 10, 7, 5, ROCK[3]); break;
    case 'jar': s.rect(4, 6, 10, 10, '#a7cfd6').rect(4, 6, 2, 10, '#e4fafa').rect(12, 6, 2, 10, '#7aa9b5').rect(4, 3, 10, 3, '#cf7f45').rect(4, 3, 10, 1, '#f7bb80'); break;
    case 'anvil': s.rect(4, 5, 11, 4, '#74788a').rect(4, 5, 11, 1, '#c9ccd2').rect(2, 6, 2, 2, '#74788a').rect(7, 9, 5, 3, '#4f5266').rect(5, 12, 9, 2, '#4f5266'); break;
    case 'salad': bowl(); s.blob([[6, 8, 3], [12, 8, 3], [9, 6, 3.4]], LEAF, 3, .3).rect(7, 7, 2, 2, '#e8554d').rect(11, 6, 2, 2, '#f7a050'); break;
    case 'grilled': s.ell(9, 13, 8, 2.6, ['#c8d2dc', '#ffffff']).ell(8, 9.5, 5.5, 3, ['#6d3f28', '#a86a3a', '#dd9f58']).rect(13, 7, 2, 5, '#8a5230').dots('#4a2a20', 6, 8, 8, 8, 10, 8, 6, 10, 8, 10, 10, 10); break;
    case 'omelette': s.ell(9, 13, 8, 2.6, ['#c8d2dc', '#ffffff']).ell(9, 10, 6.4, 4, ['#d9962a', '#f7c645', '#ffe68a']).dots(LEAF[1], 6, 9, 10, 8, 12, 10, 8, 11); break;
    case 'chowder': bowl(); s.ell(9, 8, 6, 2.5, ['#f0dcb0', '#fff3d4']).dots('#ef8a60', 6, 7, 11, 8).dots(LEAF[1], 8, 8, 10, 7); break;
    case 'pie': case 'tart': s.rect(3, 9, 12, 5, '#d99a50').rect(4, 14, 10, 1, '#a86a34').rect(2, 8, 14, 2, '#f3c47c').ell(9, 7.5, 6, 2.6, id === 'pie' ? ['#c8621f', '#f0923a'] : ['#8f2350', '#d8406f']).rect(8, 4, 3, 3, '#fffaf0'); break;
    default: s.rect(5, 5, 8, 8, '#ff00ff');
  }
  function bowl() { s.ell(9, 10, 7.5, 5.5, ['#3f6d8a', '#6aa0b8', '#a9d2de']).rect(1, 4, 16, 4, null).rect(2, 8, 14, 1, '#cfeaf0'); }
  return s.outline().canvas();
}

const ART = { icons: {}, crops: {} };
function icon(id) { return ART.icons[id] ||= itemSprite(id); }
function cropImg(id, st) { return ART.crops[id + st] ||= cropSprite(id, st); }

function rockSprite(kind, seed) {
  const s = new Sp(20, 18); s.stamp(boulder(20, 17, seed + 40, STONES.rock), 0, 1);
  const nugget = (x, y, w, h, c) => s.stamp(boulder(w, h, x + y, c), x, y);
  const ORE = { copper: ['#4a1c10', '#8a3c1c', '#b0602f', '#d87c42', '#f8a864', '#ffdcb0'], iron: ['#3c1c20', '#70363a', '#96504e', '#c07870', '#e2a498', '#fbd8cc'], coal: ['#08060c', '#15111c', '#221d2e', '#342c44', '#4e4464', '#8a80a8'] }[kind];
  if (ORE) for (const [x, y, w] of [[3, 4, 8], [11, 6, 7], [6, 10, 7]]) nugget(x, y, w, w - 1, ORE);
  if (kind === 'gem') for (const [x, y] of [[6, 6], [12, 9], [7, 12]]) s.rect(x, y + 1, 4, 2, '#3fc0c8').rect(x + 1, y, 2, 4, '#7ce0de').px(x + 1, y + 1, '#f0fffb');
  return s.canvas();
}

// Seasonal art. Called at load and whenever the season changes.
function buildSeason(season) {
  const F = FOLIAGE[season], snow = season === 3;
  ART.season = season;
  ART.oak = []; for (let i = 0; i < 6; i++) ART.oak.push(treeSprite('oak', F.oak[i % 3 === 2 ? F.oak.length - 1 : 0], i + 1));
  if (season === 2) ART.oak = [0, 1, 2, 0, 1, 2].map((p, i) => treeSprite('oak', F.oak[p], i + 1));
  if (season < 2) for (const i of [1, 4]) {      // blossom in spring, red fruit in summer
    const g = ART.oak[i].getContext('2d'), r = rng(i * 53 + season), px = g.getImageData(0, 0, 40, 54).data;
    for (let n = 0, tries = 0; n < 9 && tries < 200; tries++) { const x = 8 + r() * 23 | 0, y = 7 + r() * 27 | 0; if (!px[(y * 40 + x) * 4 + 3] || !px[((y + 2) * 40 + x + 2) * 4 + 3]) continue; n++; g.fillStyle = season ? '#b8283a' : '#ffd6e6'; g.fillRect(x, y, 3, 3); g.fillStyle = season ? '#ff8a7a' : '#ffffff'; g.fillRect(x, y, 2, 1); g.fillStyle = season ? '#7a1830' : '#f2a0c0'; g.fillRect(x + 1, y + 2, 2, 1); }
  }
  ART.pine = [1, 2, 3].map(i => treeSprite('pine', F.pine, i));
  ART.sapling = [0, 1].map(k => { const s = new Sp(20, 24); s.rect(9, 14, 2, 9, WOOD[1]).blob(k ? [[10, 9, 6], [6, 12, 4], [14, 12, 4]] : [[10, 13, 3.6]], F.bush, 3); return s.outline().canvas(); });
  ART.bush = [1, 2].map(i => { const s = new Sp(24, 18); s.blob([[7, 11, 5.5], [16, 11, 5.5], [12, 8, 6]], F.bush, i * 5); if (season < 2) for (let k = 0; k < 5; k++) { const x = 5 + hash(k, i) * 14 | 0, y = 5 + hash(k, i, 3) * 8 | 0; s.px(x, y, season ? '#ff8a8a' : '#ffffff').px(x + 1, y, season ? '#e04a5a' : '#ffd0e0'); } return s.outline().canvas(); });
  ART.weed = [1, 2, 3].map(i => { const s = new Sp(18, 16), p = F.bush; for (let k = 0; k < 9; k++) { const x = 3 + k * 1.4, hgt = 5 + hash(k, i) * 7; s.line(x, 14, x + (hash(k, i, 2) - .5) * 5, 14 - hgt, p[1 + (k + i) % 3]); } return s.outline(INK, .55).canvas(); });
  ART.rock = [1, 2].map(i => rockSprite('rock', i)); ART.copperRock = rockSprite('copper', 1); ART.gemRock = rockSprite('gem', 1); ART.ironRock = rockSprite('iron', 1); ART.coalRock = rockSprite('coal', 1);
  ART.log = (() => { const s = new Sp(22, 16); s.rect(3, 6, 14, 8, WOOD[1]).rect(3, 6, 14, 3, WOOD[2]).rect(3, 6, 14, 1, WOOD[3]).rect(3, 13, 14, 1, WOOD[0]).ell(17, 10, 3, 4.2, [WOOD[3], '#e3bd85']).ell(17, 10, 1.4, 2, [WOOD[1]]).rect(6, 5, 5, 2, snow ? '#ffffff' : '#74b05c'); return s.outline().canvas(); })();
  const red = ['#7d2f3c', '#a84448', '#cc6455', '#e88d6c'], teal = ['#22505e', '#337482', '#4f9a9e', '#83c4b8'], blue = ['#39406e', '#4f5c95', '#6d80b8', '#9cb2da'], brown = ['#4f3440', '#73504c', '#966c58', '#bd9270'], gold = ['#8f5a2a', '#bd8038', '#dfa84e', '#f6d07e'], green = ['#2d5548', '#437a5c', '#639c6a', '#93c07e'];
  const cream = ['#c9ab85', '#ead4ac', '#f8e9c8'], pale = ['#a9b3b8', '#d3dcdc', '#eef3ee'], barnR = ['#8a3836', '#b54d44', '#d06a56'], old = ['#6e6260', '#918580', '#aca097'];
  houseArt = winter => { const b = BUILDINGS[0], w = b.w * 16, dx = (b.door - b.x) * 16 + 1; ART.house = buildingSprite({ w, h: 76, wall: cream, roof: red, doorX: b.w > 5 ? dx : undefined, windows: b.w === 5 ? [10, 56] : [10, w - 24, ...(b.w > 7 ? [w - 46] : [])].filter(x => x + 14 < dx - 2 || x > dx + 16), chimney: 1, flowers: 1, snow: winter }); }; houseArt(snow);
  ART.coop = buildingSprite({ w: 64, h: 58, wallH: 26, wall: cream, roof: teal, door: ['#8a5230', '#b8743f', '#dda060'], snow, windows: [6, 44] });
  ART.coopOld = buildingSprite({ w: 64, h: 58, wallH: 26, wall: old, roof: brown, snow, broken: 1 });
  ART.barn = buildingSprite({ w: 80, h: 78, wallH: 34, wall: barnR, roof: brown, wide: 1, door: ['#7a3030', '#93403c', '#b05a4c'], snow });
  ART.barnOld = buildingSprite({ w: 80, h: 78, wallH: 34, wall: old, roof: brown, broken: 1, snow });
  ART.store = buildingSprite({ w: 80, h: 74, wall: cream, roof: gold, windows: [8, 58], flowers: 1, sign: '#a83a32', icon: 'radish', snow });
  ART.smith = buildingSprite({ w: 80, h: 74, wall: pale, roof: blue, windows: [8, 58], chimney: 1, sign: '#39406e', icon: 'anvil', snow });
  ART.ranch = buildingSprite({ w: 80, h: 74, wall: cream, roof: green, windows: [8, 58], flowers: 1, sign: '#2d5548', icon: 'egg', snow });
  ART.cottage = buildingSprite({ w: 80, h: 74, wall: pale, roof: red, windows: [10, 56], chimney: 1, flowers: 1, snow });
  ART.workshop = buildingSprite({ w: 80, h: 74, wall: ['#a9784c', '#cf9f69', '#e6c08c'], roof: ['#4a3560', '#6a4f86', '#8a6da6', '#b699cc'], windows: [8, 58], chimney: 1, flowers: 1, sign: '#4a3560', icon: 'chairicon', snow });
  ART.hut = buildingSprite({ w: 64, h: 64, wallH: 28, wall: ['#7da3ab', '#a8cccd', '#d2e8e2'], roof: brown, windows: [44], doorX: 14, sign: '#2a5f8a', icon: 'perch', snow });
}

function buildStatic() {
  ART.animals = animalSprites();
  ART.people = {}; for (const [id, p] of Object.entries(PEOPLE)) ART.people[id] = personSprites(p.look);
  const mk = (w, h, f, o = true) => { const s = new Sp(w, h); f(s); if (o) s.outline(); return s.canvas(); };
  ART.bin = mk(20, 20, s => s.rect(2, 7, 16, 11, WOOD[1]).rect(2, 11, 16, 1, WOOD[0]).rect(2, 14, 16, 1, WOOD[0]).rect(1, 3, 18, 5, WOOD[2]).rect(1, 3, 18, 1, WOOD[3]).rect(8, 7, 4, 3, '#ffd86a').rect(2, 7, 2, 11, WOOD[2]));
  ART.lamp = mk(12, 34, s => s.rect(5, 12, 2, 20, '#4a4560').rect(5, 12, 1, 20, '#6d6888').rect(3, 31, 6, 2, '#4a4560').rect(2, 3, 8, 9, '#4a4560').rect(3, 4, 6, 7, '#ffe08a').rect(4, 5, 2, 4, '#fffbe0').rect(1, 2, 10, 2, '#6d6888').rect(5, 0, 2, 2, '#6d6888'));
  ART.board = mk(28, 28, s => { s.rect(4, 6, 3, 21, WOOD[1]).rect(21, 6, 3, 21, WOOD[1]).rect(1, 7, 26, 14, WOOD[2]).rect(2, 8, 24, 12, '#b98a5a').rect(1, 4, 26, 3, WOOD[3]).rect(4, 9, 7, 8, '#fff6e0').rect(13, 10, 6, 7, '#ffe6a0').rect(20, 9, 5, 6, '#dff0ea').dots('#e8554d', 7, 9, 16, 10, 22, 9); s.rect(5, 12, 5, 1, '#a898a0').rect(5, 14, 4, 1, '#a898a0').rect(14, 13, 4, 1, '#c0a060'); });
  ART.fountain = [0, 1, 2, 3].map(f => mk(66, 64, s => {
    const water = ['#3f8fb8', '#5fb0d0', '#8fd6e6'], foam = '#e4fbfc';
    s.ell(33, 49, 32, 14, ROCK).ell(33, 46, 32, 13, ['#8e889c', '#b8b3c3', '#d8d5df']).ell(33, 46, 28, 10, water);
    for (let i = 0; i < 12; i++) { const A = i / 12 * 6.283; s.rect(33 + Math.cos(A) * 30 - 1 | 0, 46 + Math.sin(A) * 11.5 - 1 | 0, 2, 2, i % 3 ? '#a9a4b3' : '#d9a441'); }
    for (let i = 0; i < 5; i++) { const r = (f + i * 2) % 8; s.rect(14 + i * 9, 45 + (i % 3) * 3, 2 + r % 4, 1, foam); }
    s.rect(29, 30, 9, 18, ROCK[2]).rect(35, 30, 3, 18, ROCK[1]).rect(29, 30, 2, 18, ROCK[3]).rect(27, 44, 13, 4, ROCK[2]);
    s.ell(33, 31, 17, 6.5, ['#8e889c', '#b8b3c3', '#d8d5df']).ell(33, 29.5, 14, 4, water);
    for (const x of [17, 49]) for (let y = 0; y < 14; y++) if ((y + f) % 4 < 3) s.rect(x + (x < 33 ? -y / 7 : y / 7) | 0, 32 + y, 1, 1, (y + f) % 2 ? foam : water[2]);
    for (const x of [24, 42]) for (let y = 0; y < 10; y++) if ((y + f * 2) % 4 < 2) s.px(x, 34 + y, water[2]);
    s.rect(31, 16, 5, 13, ROCK[2]).rect(34, 16, 2, 13, ROCK[1]).ell(33.5, 17, 8, 3.4, ['#8e889c', '#b8b3c3', '#d8d5df']).ell(33.5, 16, 6, 2, water);
    for (let y = 0; y < 9; y++) if ((y + f) % 3) s.px(26 - y / 5 | 0, 18 + y, foam).px(41 + y / 5 | 0, 18 + y, foam);
    s.ell(33.5, 11, 3, 3.6, ['#a86a1c', '#e0a030', '#ffd86a', '#fff0b0']).rect(33, 3 + f % 2, 1, 5, foam).dots(foam, 31, 5 + f % 3, 35, 4 + (f + 1) % 3, 29, 9 + f, 37, 9 + (f + 2) % 4);
  }));
  ART.planter = [['#ff8a90', '#ffd0d0'], ['#ffd86a', '#fff3b8'], ['#b69ae0', '#e8dcff']].map(([c, l]) => mk(18, 20, s => { s.rect(2, 12, 14, 7, WOOD[2]).rect(2, 12, 14, 2, WOOD[3]).rect(2, 18, 14, 1, WOOD[0]).rect(3, 9, 12, 4, LEAF[0]); for (const [x, y] of [[4, 8], [8, 6], [12, 8], [6, 10], [11, 11], [14, 10]]) s.ell(x, y, 2, 2, [c, c, l]).px(x, y, '#f2a33a'); s.rect(5, 5, 1, 3, LEAF[2]).rect(13, 4, 1, 4, LEAF[1]); }));
  ART.stall = [['#c8553d', '#fff3dc'], ['#33748a', '#fff3dc']].map(([a, b], v) => mk(36, 46, s => {
    for (const x of [2, 31]) s.rect(x, 12, 3, 33, WOOD[2]).rect(x + 2, 12, 1, 33, WOOD[0]);
    for (let i = 0; i < 9; i++) { const c = i % 2 ? b : a; s.rect(i * 4, 4, 4, 11, c).rect(i * 4, 4, 4, 2, mix(c, '#ffffff', .3)).rect(i * 4 + 1, 15, 2, 2, c); }
    s.rect(1, 3, 34, 2, WOOD[1]).rect(1, 29, 34, 14, WOOD[2]).rect(1, 28, 34, 3, WOOD[3]).rect(1, 42, 34, 2, WOOD[0]); for (const x of [9, 18, 27]) s.rect(x, 31, 1, 11, WOOD[1]);
    const goods = v ? [['#6fa8c9', '#a4d4e6'], ['#e8a83a', '#ffe08a'], ['#8a62ad', '#c9b2ea']] : [['#c0394f', '#ff8a90'], ['#e8702c', '#ffb45c'], ['#4f9a5a', '#a9dc74']];
    goods.forEach(([c, l], i) => { const x = 5 + i * 10; s.rect(x, 25, 8, 3, '#8a5a35').ell(x + 2.5, 24, 2.4, 2.4, [c, c, l]).ell(x + 5.5, 24, 2.4, 2.4, [c, c, l]).ell(x + 4, 21.5, 2.4, 2.4, [c, c, l]); });
  }));
  ART.sign = mk(18, 20, s => { s.rect(8, 11, 3, 8, WOOD[1]).rect(8, 11, 1, 8, WOOD[2]).rect(1, 2, 16, 10, WOOD[2]).rect(1, 2, 16, 2, WOOD[3]).rect(1, 11, 16, 1, WOOD[0]).rect(3, 5, 12, 1, '#4a3038').rect(3, 7, 9, 1, '#4a3038').rect(3, 9, 11, 1, '#4a3038'); });
  ART.trough = [0, 1].map(f => mk(34, 14, s => { s.rect(2, 5, 30, 7, WOOD[1]).rect(2, 5, 30, 2, WOOD[3]).rect(3, 7, 28, 2, f ? '#e2b84c' : '#3f2a28').rect(4, 11, 3, 2, WOOD[0]).rect(27, 11, 3, 2, WOOD[0]); if (f) for (let i = 0; i < 12; i++) s.px(4 + i * 2.2, 4 + i % 2 * 2, '#f7dd85'); }));
  ART.crate = mk(18, 18, s => s.rect(2, 4, 14, 13, WOOD[2]).rect(2, 4, 14, 2, WOOD[3]).rect(2, 9, 14, 1, WOOD[0]).rect(2, 13, 14, 1, WOOD[0]).rect(2, 4, 2, 13, WOOD[1]).rect(14, 4, 2, 13, WOOD[1]).ell(6, 4, 2.4, 2.4, ['#c0392f', '#ef6a50']).ell(11, 4, 2.4, 2.4, ['#d98a1c', '#ffd850']));
  ART.barrel = mk(16, 20, s => s.ell(8, 10, 6.5, 8.5, [WOOD[0], WOOD[1], WOOD[2]]).rect(2, 6, 12, 1, '#8c94a8').rect(2, 13, 12, 1, '#8c94a8').ell(8, 3.5, 5, 2, ['#4d9cc4', '#8fd6e6']));
  ART.bench = mk(30, 16, s => s.rect(2, 2, 26, 3, WOOD[3]).rect(2, 6, 26, 2, WOOD[2]).rect(1, 9, 28, 3, WOOD[3]).rect(3, 12, 2, 3, WOOD[0]).rect(25, 12, 2, 3, WOOD[0]));
  ART.anvil = mk(18, 14, s => s.rect(3, 2, 13, 4, '#8c94a8').rect(3, 2, 13, 1, '#c8d0dc').rect(1, 3, 2, 2, '#8c94a8').rect(7, 6, 5, 3, '#5a5f73').rect(5, 9, 9, 3, '#5a5f73'));
  ART.boat = mk(38, 18, s => { for (let i = 0; i < 8; i++) s.rect(2 + i, 6 + i, 34 - i * 2, 1, i < 2 ? '#fff3dc' : i % 3 ? '#d9604f' : '#a84448'); s.rect(4, 5, 30, 2, WOOD[0]).rect(10, 5, 3, 3, WOOD[3]).rect(24, 5, 3, 3, WOOD[3]); });
  ART.fence = {}; for (let m = 0; m < 16; m++) ART.fence[m] = mk(18, 22, s => {   // bits: 1 left, 2 right, 4 up, 8 down
    if (m & 4) s.rect(8, 0, 2, 12, WOOD[2]); if (m & 8) s.rect(8, 10, 2, 12, WOOD[2]);
    if (m & 1) s.rect(0, 8, 8, 2, WOOD[3]).rect(0, 13, 8, 2, WOOD[2]); if (m & 2) s.rect(10, 8, 8, 2, WOOD[3]).rect(10, 13, 8, 2, WOOD[2]);
    s.rect(7, 5, 4, 14, WOOD[2]).rect(7, 5, 1, 14, WOOD[3]).rect(10, 5, 1, 14, WOOD[0]).rect(7, 4, 4, 1, WOOD[3]);
  });
  ART.shadow = (() => { const o = {}; for (const w of [10, 14, 20, 26, 36]) { const c = makeCanvas(w, Math.ceil(w * .45)), g = c.getContext('2d'); g.fillStyle = 'rgba(32,22,58,.28)'; const h = c.height; for (let y = 0; y < h; y++) { const q = Math.sqrt(Math.max(0, 1 - ((y + .5) / h * 2 - 1) ** 2)) * w / 2; g.fillRect(Math.round(w / 2 - q), y, Math.round(q * 2), 1); } o[w] = c; } return o; })();
}

// 3 x 5 pixel digits for pop-ups drawn in the world.
const GLYPH = { '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [7, 1, 7, 4, 7], '3': [7, 1, 7, 1, 7], '4': [5, 5, 7, 1, 1], '5': [7, 4, 7, 1, 7], '6': [7, 4, 7, 5, 7], '7': [7, 1, 1, 2, 2], '8': [7, 5, 7, 5, 7], '9': [7, 5, 7, 1, 7], '+': [0, 2, 7, 2, 0], '-': [0, 0, 7, 0, 0], '!': [2, 2, 2, 0, 2] };
function drawGlyphs(g, str, x, y, col) {
  for (const pass of [INK, col]) {
    g.fillStyle = pass; let cx = x;
    for (const ch of str) {
      const G = GLYPH[ch]; if (!G) { cx += 4; continue; }
      G.forEach((row, j) => { for (let i = 0; i < 3; i++) if (row >> (2 - i) & 1) pass === INK ? g.fillRect(cx + i - 1, y + j - 1, 3, 3) : g.fillRect(cx + i, y + j, 1, 1); });
      cx += 4;
    }
  }
}
