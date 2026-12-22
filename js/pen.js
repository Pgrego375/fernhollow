// The insides of the coop and the barn: a stall for every animal, and a board with their names.
const PENS = { coop: { w: 14, h: 10, stalls: 6 }, barn: { w: 18, h: 10, stalls: 8 } };
const penDoor = id => PENS[id].w / 2 - 1;                                  // the doorway is two tiles wide
const PEN_BOARD_Y = 6;
const living = id => S.animals.filter(a => ANIMALS[a.type].home === id);    // in stall order
const happiness = a => a.love >= 90 ? 5 : a.love >= 70 ? 4 : a.love >= 50 ? 3 : a.love >= 30 ? 2 : 1;
// Always at least one. Each happiness level above the first is a coin toss for one more.
function dropSize(a) { let n = 1; for (let i = 1; i < happiness(a); i++) if (Math.random() < .5) n++; return n; }
for (const [id, P0] of Object.entries(PENS)) {
  const { w, h } = P0, L = LOCS[id] = { w, h, solid: new Uint8Array(w * h) }, d = penDoor(id);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (y < 4 || x < 1 || x > w - 2 || (y === h - 1 && x !== d && x !== d + 1) || (y === PEN_BOARD_Y && (x === d || x === d + 1))) L.solid[y * w + x] = 1;
}
const penImgs = {};
function penImg(id) {
  return penImgs[id] ||= (() => {
    const { w, h, stalls } = PENS[id], c = makeCanvas(w * 16, h * 16), g = c.getContext('2d'), d = penDoor(id), r = rng(w * 31);
    const rect = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
    const red = id === 'barn', wall = red ? ['#6e3330', '#8c423a', '#a35243'] : ['#7a5433', '#97693f', '#ac7c4c'];
    rect(0, 0, w * 16, h * 16, '#b18a55');
    for (let y = 48; y < h * 16; y += 16) for (let x = 0; x < w * 16; x += 32) rect(x + (y % 32 ? 16 : 0), y + 15, 32, 1, '#9b7646');
    for (let i = 0; i < w * h * 5; i++) { const x = r() * w * 16 | 0, y = 48 + r() * (h * 16 - 48) | 0, col = ['#e3c16f', '#cfa95a', '#f0d68c'][r() * 3 | 0]; if (r() < .5) rect(x, y, 4, 1, col); else rect(x, y, 1, 3, col); }
    for (let x = 0; x < w * 16; x += 8) { rect(x, 0, 7, 48, wall[(x / 8) % 3 ? 1 : 2]); rect(x + 7, 0, 1, 48, wall[0]); }
    rect(0, 0, w * 16, 6, '#4a3040'); rect(0, 46, w * 16, 3, '#4a3040');
    for (let i = 0; i <= stalls; i++) { const x = 16 + i * 32; rect(x - 2, 40, 4, 34, '#5a3d2a'); rect(x - 1, 40, 2, 33, '#c4915c'); rect(x - 3, 38, 6, 4, '#8a5f3c'); }
    for (let i = 0; i < stalls; i++) {
      const x = 16 + i * 32;
      for (let j = 0; j < 70; j++) rect(x + 3 + r() * 24 | 0, 50 + r() * 12 | 0, 4, 1, j % 2 ? '#f0d68c' : '#cfa95a');
      rect(x + 9, 49, 14, 7, '#4a3040'); rect(x + 10, 50, 12, 5, '#8a5f3c'); rect(x + 11, 50, 10, 2, '#e3c16f');
    }
    for (const x of [0, w * 16 - 16]) { rect(x, 48, 16, h * 16 - 48, wall[1]); rect(x + (x ? 0 : 13), 48, 3, h * 16 - 48, '#4a3040'); }
    rect(0, h * 16 - 16, d * 16, 16, wall[1]); rect((d + 2) * 16, h * 16 - 16, (w - d - 2) * 16, 16, wall[1]);
    rect(0, h * 16 - 16, d * 16, 3, '#4a3040'); rect((d + 2) * 16, h * 16 - 16, (w - d - 2) * 16, 3, '#4a3040');
    rect(d * 16 + 2, h * 16 - 9, 28, 9, '#8a5f3c'); rect(d * 16 + 4, h * 16 - 7, 24, 7, '#6e4a30');
    return c;
  })();
}
