// Where the farm's own buildings stand. Pick a plan for a new farm, and move things around later.
// S.layout holds only what has been moved: { id: [left, bottom] }.
const HOME_AT = { house: [9, 8], coop: [23, 8], barn: [31, 8], mill: [14, 28], silo: [37, 10], green: [3, 28], well: [17, 10], bin: [15, 9] };
const PLOTS = { house: { n: 'House', w: 5, h: 3 }, coop: { n: 'Coop', w: 4, h: 2 }, barn: { n: 'Barn', w: 5, h: 3 }, mill: { n: 'Old mill', w: 5, h: 3 }, silo: { n: 'Silo', w: 2, h: 2 },
  green: { n: 'Greenhouse', w: 10, h: 7 }, well: { n: 'Well', w: 2, h: 1 }, bin: { n: 'Shipping box', w: 1, h: 1 } };
const LAYOUTS = {
  classic: { n: 'Classic', d: 'House top left, greenhouse and mill to the south.', at: {} },
  lake:    { n: 'Lakeside', d: 'Live down by the pond.', at: { house: [27, 31], well: [34, 30], bin: [33, 30] } },
  west:    { n: 'West garden', d: 'House on the west side, greenhouse in the middle.', at: { house: [3, 15], well: [8, 12], bin: [9, 15], green: [14, 28], mill: [3, 28] } }
};
const spotOf = id => S?.layout?.[id] || HOME_AT[id];
const rectOf = (id, at = spotOf(id)) => ({ x: at[0], y: at[1] - PLOTS[id].h + 1, w: id === 'house' ? BUILDINGS[0].w : PLOTS[id].w, h: PLOTS[id].h });
const within = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y <= r.y + r.h - 1;
let applied = '';
const layoutKey = () => JSON.stringify(S?.layout || {}) + BUILDINGS[0].w;
function applyLayout() {
  applied = layoutKey();
  for (const b of BUILDINGS) {
    if (!HOME_AT[b.id]) continue; const [x, y] = spotOf(b.id), off = b.id === 'house' ? HOUSE_X[b.w - 5] - HOME_AT.house[0] : 0;      // a wider house spreads both ways from its door
    b.x = x + off; b.y = y; b.door = x + (b.id === 'house' ? 2 : b.id === 'silo' ? 0 : 2);
  }
  { const [x, y] = spotOf('green'); Object.assign(GREEN, { x0: x, x1: x + 9, y0: y - 6, y1: y, door: y - 3 }); }
  for (const t of ['well', 'bin']) { const [x, y] = spotOf(t), p = PROPS.find(p => p.t === t); p.x = x; p.y = y; if (t === 'well') { const q = PROPS.find(p => p.t === 'well2'); q.x = x + 1; q.y = y; } }
  // the pasture fence closes up where the coop or the barn used to stand
  for (let i = PROPS.length - 1; i >= 0; i--) if (PROPS[i].added) PROPS.splice(i, 1);
  for (const [id, x0, x1] of [['coop', 22, 27], ['barn', 30, 36]]) if (S?.layout?.[id] && String(S.layout[id]) !== String(HOME_AT[id])) for (let x = x0; x <= x1; x++) PROPS.push({ t: 'fence', x, y: 8, solid: true, added: 1 });
  PROPS.fence = new Set(PROPS.filter(p => p.t === 'fence').map(p => K(p.x, p.y)));
  const covers = p => BUILDINGS.some(b => p.x >= b.x && p.x < b.x + b.w && p.y > b.y - b.dy && p.y <= b.y) || onGreen(p.x, p.y) || PROPS.some(q => q.added && q.x === p.x && q.y === p.y);
  for (const p of PROPS) if (p.t === 'bush') p.off = covers(p);
  laySolids();
}
// Can `id` stand with its bottom left corner here? Returns why not, or nothing.
function whyNot(id, x, y) {
  const r = rectOf(id, [x, y]), others = Object.keys(PLOTS).filter(o => o !== id).map(o => [o, rectOf(o)]);
  if (id === 'house') r.x += HOUSE_X[BUILDINGS[0].w - 5] - HOME_AT.house[0];
  if (others.length && r.x < 2 || r.x + r.w > 45 || r.y < (id === 'bin' || id === 'well' ? 4 : 5) || y > 43) return 'That is outside your land.';
  const doorstep = { green: [r.x + r.w, r.y + 3], well: null, bin: null, house: [x + 2, y + 1], silo: [x, y + 1] }[id];
  const front = doorstep === undefined ? [x + 2, y + 1] : doorstep;
  const tiles = []; for (let ty = r.y; ty < r.y + r.h; ty++) for (let tx = r.x; tx < r.x + r.w; tx++) tiles.push([tx, ty]);
  const home = String([x, y]) === String(HOME_AT[id]);
  for (const [tx, ty] of tiles) {
    if (ground(tx, ty) !== G_GRASS) return 'Not on paths or water.';
    if (!home && tx >= PASTURE.x0 - 1 && tx <= PASTURE.x1 + 1 && ty > 8 && ty <= PASTURE.y1 + 1) return 'The animals need the pasture.';
    if (onHill(tx, ty) || isSignTile(tx, ty) || onCaveRoute(tx, ty) || (tx <= 10 && (ty === WOODS.y0 || ty === WOODS.y1))) return 'Something else needs that ground.';
    const mine = p => (id === 'well' && /^well/.test(p.t)) || (id === 'bin' && p.t === 'bin');
    if (PROPS.some(p => p.x === tx && p.y === ty && !p.added && p.t !== 'bush' && p.t !== 'fence' && !mine(p))) return 'Something is standing there.';
    if (S.obj[K(tx, ty)] || S.soil[K(tx, ty)]) return 'Clear the ground there first.';
  }
  if (front) { const [tx, ty] = front; if (ground(tx, ty) === G_WATER || S.obj[K(tx, ty)] || PROPS.some(p => p.x === tx && p.y === ty && p.solid && !p.off && p.t !== 'bush' && !(id === 'well' || id === 'bin')) || others.some(([, q]) => within(q, tx, ty))) return 'The door would be blocked.'; }
  for (const [o, q] of others) {
    if (tiles.some(([tx, ty]) => within(q, tx, ty))) return `The ${PLOTS[o].n.toLowerCase()} is there.`;
    const step = o === 'green' ? [q.x + q.w, q.y + 3] : o === 'well' || o === 'bin' ? null : [BUILDINGS.find(b => b.id === o).door, q.y + q.h];
    if (step && tiles.some(([tx, ty]) => tx === step[0] && ty === step[1]) && !(front && front[0] === step[0] && front[1] === step[1])) return `That blocks the door of the ${PLOTS[o].n.toLowerCase()}.`;
  }
  if (id === 'green') for (let ty = GREEN.y0; ty <= GREEN.y1; ty++) for (let tx = GREEN.x0; tx <= GREEN.x1; tx++) if (S.soil[K(tx, ty)] || S.obj[K(tx, ty)]) return 'Empty the greenhouse before moving it.';
  return null;
}
// A new farm: nothing grows where the buildings stand.
function clearFootprints() {
  applyLayout();
  for (const id in PLOTS) {
    if (!S.layout[id] && id !== 'house') continue; const r = rectOf(id);
    for (let y = r.y - 1; y <= r.y + r.h + 1; y++) for (let x = r.x - 1; x <= r.x + r.w; x++) { delete S.obj[K(x, y)]; delete S.soil[K(x, y)]; }
  }
}

// ---------- moving things by hand ----------
let MOVING = null;      // the id being placed
const cornerFor = (id, x, y) => [x - (PLOTS[id].w >> 1), y];
function startMoving(id) {
  if (S.loc !== 'out') { UI.toast('Step outside first.'); return; }
  MOVING = id; UI.close(); UI.toast(`Click or tap where the ${PLOTS[id].n.toLowerCase()} should go. Green fits. Esc cancels.`, 1);
}
function placeAt(wx, wy) {
  const id = MOVING, [x, y] = cornerFor(id, Math.floor(wx / 16), Math.floor(wy / 16)), why = whyNot(id, x, y);
  if (why) { UI.toast(why); Sound.play('no'); return; }
  S.layout = { ...S.layout, [id]: [x, y] }; MOVING = null; applyLayout(); showSeason(); Sound.play('pick'); UI.toast(`The ${PLOTS[id].n.toLowerCase()} is moved.`, 1); UI.dirty();
}
function arrangePanel() {
  UI.panel('arrange', [el('div', { class: 'head' }, el('h2', {}, 'Arrange the farm'), btn('Close', UI.close, 'alt')),
    el('p', {}, 'Move anything here. The ground it goes to must be clear grass. The pasture stays where it is.'),
    el('div', { class: 'list' }, Object.entries(PLOTS).map(([id, p]) => el('div', { class: 'item' }, el('div', {}, el('b', {}, p.n)), el('div', { class: 'btns' }, btn('Move', () => startMoving(id)))))),
    el('div', { class: 'choices' }, btn('Put it all back', () => {
      const old = S.layout; S.layout = {}; applyLayout();
      const blocked = Object.keys(old).find(id => { const r = rectOf(id); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (S.soil[K(x, y)] || S.obj[K(x, y)]) return true; return false; });
      if (blocked) { S.layout = old; applyLayout(); UI.toast(`Clear the old spot of the ${PLOTS[blocked].n.toLowerCase()} first.`); Sound.play('no'); return; }
      showSeason(); UI.close(); Sound.play('pick');
    }, 'alt', !Object.keys(S.layout || {}).length))]);
}
function drawPlacing(g, tile) {
  if (!MOVING || !tile || S.loc !== 'out') return;
  const [x, y] = cornerFor(MOVING, ...tile), r = rectOf(MOVING, [x, y]); if (MOVING === 'house') r.x += HOUSE_X[BUILDINGS[0].w - 5] - HOME_AT.house[0];
  const ok = !whyNot(MOVING, x, y);
  g.fillStyle = ok ? 'rgba(120,230,120,.45)' : 'rgba(240,90,80,.45)'; g.fillRect(r.x * 16, r.y * 16, r.w * 16, r.h * 16);
  g.strokeStyle = '#fff6dc'; g.lineWidth = 1; g.strokeRect(r.x * 16 + .5, r.y * 16 + .5, r.w * 16 - 1, r.h * 16 - 1);
}
