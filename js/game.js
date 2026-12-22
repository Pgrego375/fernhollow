// Game state and rules. S is everything that gets saved; P and FISHING are only for the moment.
let S = null;
const P = { x: 0, y: 0, dir: 0, anim: 0, moving: false, tool: null, path: null, goal: null, sprites: null, bump: 0 };
let FISHING = null, npcs = [], critters = [], fx = [], pops = [], T = 0, paused = true;
const rnd = (a, b) => a + Math.random() * (b - a), pickOf = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const season = () => Math.floor((S.day - 1) / DAYS_PER_SEASON) % 4;
const dayOf = () => (S.day - 1) % DAYS_PER_SEASON + 1;
const year = () => Math.floor((S.day - 1) / (DAYS_PER_SEASON * 4)) + 1;
const clock = (m = S.time) => { const q = Math.floor(m / 10) * 10 % 1440, h = Math.floor(q / 60); return `${h % 12 || 12}:${String(q % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const K = (x, y) => x + ',' + y;
const DIR = [[0, 1], [0, -1], [1, 0], [-1, 0]];

function newState(opts) {
  const people = {}; for (const id in PEOPLE) people[id] = { pts: 0, met: false, talked: false, gifted: false };
  return {
    name: opts.name, farm: opts.farm, look: opts.look, day: 1, time: DAY_START, gold: 300, energy: 120, maxEnergy: 120,
    bag: [['hoe', 1], ['can', 1], ['axe', 1], ['pick', 1], ['rod', 1], ['seed_radish', 12], ['bread', 2], null, ...Array(BAG_SIZE - 8).fill(null)], sel: 0,
    tools: { hoe: 1, can: 1, axe: 1, pick: 1, rod: 1 }, obj: freshObjects(), soil: {}, animals: [], trough: 0, built: {}, people, ship: [], found: {}, weather: 'sun', tomorrow: 'sun',
    v: 8, delve: newDelve(), hall: {}, cave2: newFloor(), cave3: newFloor(), cave4: newFloor(), hideout: newFloor(), layout: { ...(LAYOUTS[opts.layout]?.at || {}) }, hero: newHero(), grove: {}, woods: 0, mill: {}, key: 0, gate: 0, hp: 100, water: CAN_HOLDS[1], home: starterHome(), chest: Array(BAG_SIZE).fill(null), cave: { day: 0, dead: [], obj: {}, brood: 0 }, catPet: 0,
    stats: { planted: 0, watered: 0, fish: 0, shipped: 0, cooked: 0, earned: 0, smelted: 0, spiders: 0, brood: 0, furnished: 0 }, done: [], job: null, jobDone: false, loc: 'out', x: ((LAYOUTS[opts.layout]?.at.house || HOME_AT.house)[0] + 2.5) * 16, y: ((LAYOUTS[opts.layout]?.at.house || HOME_AT.house)[1] + 1.8) * 16, dir: 0, at: Date.now()
  };
}

// Brings a farm saved by an earlier version up to date. Nothing the player owns is lost.
function migrate(s) {
  for (const k in s.obj || {}) { const [x, y] = k.split(',').map(Number); if (inWall(x, y)) delete s.obj[k]; }
  if (s.v < 2) {
    const order = ['plant', 'water', 'meet', 'fish', 'ship', 'coop', 'hen', 'tool', 'cook', 'friend', 'barn', 'species', 'rich']; s.done = order.slice(0, s.goal); delete s.goal;
    Object.assign(s, { hp: 100, water: CAN_HOLDS[s.tools.can], home: starterHome(), chest: Array(BAG_SIZE).fill(null), cave: { day: 0, dead: [], obj: {}, brood: 0 }, catPet: 0 }); Object.assign(s.stats, { smelted: 0, spiders: 0, brood: 0, furnished: 0 });
    if (s.loc === 'house') { s.x = DOOR_X * 16 + 8; s.y = 8 * 16 + 8; }
    // New buildings and the well may stand where something was growing.
    for (const k in s.obj) { const [x, y] = k.split(',').map(Number), b = BUILDINGS.find(b => b.id === 'workshop'); if (LOCS.out.solid[y * W + x] || ground(x, y) === G_PATH && BIG[s.obj[k].t] || (Math.abs(x - b.door) < 2 && y > b.y && y < b.y + 3)) delete s.obj[k]; }
    for (const k in s.soil) { const [x, y] = k.split(',').map(Number); if (LOCS.out.solid[y * W + x]) { const c = s.soil[k].c; if (c) { const id = 'seed_' + c.id, q = s.bag.find(b => b && b[0] === id), i = s.bag.indexOf(null); if (q) q[1]++; else if (i >= 0) s.bag[i] = [id, 1]; } delete s.soil[k]; } }
    s.v = 2; s.isNew = 2;
  }
  if (s.v < 3) {
    // Seasons grew from 14 days to 30. You keep your year, season and day of the season.
    const old = s.day, d = old - 1, day = Math.floor(d / 56) * 120 + Math.floor(d % 56 / 14) * 30 + d % 14 + 1, shift = day - old;
    s.day = day; if (s.cave) { s.cave.day = 0; if (s.cave.brood) s.cave.brood += shift; } if (s.catPet) s.catPet += shift;
    // The new cave and its gravel path may run through things that were there before.
    for (const k in s.obj) { const [x, y] = k.split(',').map(Number); if (onCaveRoute(x, y) || isSignTile(x, y)) delete s.obj[k]; }
    for (const k in s.soil) { const [x, y] = k.split(',').map(Number); if (onCaveRoute(x, y) || LOCS.out.solid[y * W + x]) { const c = s.soil[k].c; if (c) { const id = 'seed_' + c.id, q = s.bag.find(b => b && b[0] === id), i = s.bag.indexOf(null); if (q) q[1]++; else if (i >= 0) s.bag[i] = [id, 1]; } delete s.soil[k]; } }
    for (const k in s.obj) { const [x, y] = k.split(',').map(Number); if (LOCS.out.solid[y * W + x]) delete s.obj[k]; }
    s.v = 3; s.isNew = 3;
  }
  if (s.v < 4) {
    // The quarry moved to the top of a locked hill. Anyone who already beat the brood mother has the key.
    for (const k in s.obj) { const [x, y] = k.split(',').map(Number); if (onHill(x, y) || isSignTile(x, y) || LOCS.out.solid[y * W + x]) delete s.obj[k]; }
    s.key = s.stats.brood > 0 ? 1 : 0; s.gate = 0; s.v = 4; s.isNew = 4;
  }
  if (s.v < 5) {
    // A grove, a greenhouse, a mill and a silo appeared. Whatever stood on their ground is cleared, and seeds come back.
    const taken = (x, y) => onEstate(x, y) || BUILDINGS.some(b => (b.id === 'mill' || b.id === 'silo') && x >= b.x && x < b.x + b.w && y > b.y - b.dy && y <= b.y);
    for (const k in s.obj) { const [x, y] = k.split(',').map(Number); if (taken(x, y)) delete s.obj[k]; }
    for (const k in s.soil) { const [x, y] = k.split(',').map(Number); if (taken(x, y)) { const c = s.soil[k].c; if (c) { const id = 'seed_' + c.id, q = s.bag.find(b => b && b[0] === id), i = s.bag.indexOf(null); if (q) q[1]++; else if (i >= 0) s.bag[i] = [id, 1]; } delete s.soil[k]; } }
    // The quarry also came down to the main map, behind a fence.
    for (const k in s.obj) { const [x, y] = k.split(',').map(Number); if (onHill(x, y) || isSignTile(x, y)) delete s.obj[k]; }
    for (const k in s.soil) { const [x, y] = k.split(',').map(Number); if (onHill(x, y)) delete s.soil[k]; }
    delete s.hill; fillQuarry(s.obj); if (s.loc === 'hill') { s.loc = 'out'; s.x = (GATE_X + 1) * 16; s.y = 9 * 16; }
    for (const r of Object.values(s.crew || {})) if (r.mine?.loc === 'hill') Object.assign(r.mine, { loc: 'out', x: (GATE_X + 1) * 16, y: 9 * 16 });
    s.grove = {}; s.woods = 0; s.mill = {}; const now = S; S = s; fillGrove(s.grove); S = now; s.v = 5; s.isNew = 5;
  }
  if (s.v < 6) {
    // The greenhouse and the mill moved up beside the farm. Nothing of yours on their new ground is lost.
    const to = (list, id, n) => { const q = list.find(b => b && b[0] === id), i = list.indexOf(null); if (q) q[1] += n; else if (i >= 0) list[i] = [id, n]; else return false; return true; };
    const refund = (id, n = 1) => to(s.bag, id, n) || to(s.chest, id, n) || s.ship.push([id, n]);
    for (const k in s.obj) { const [x, y] = k.split(',').map(Number), o = s.obj[k]; if (!onEstate(x, y)) continue;
      if (ITEMS[o.t]?.k === 'place') { refund(o.t); if (o.done) refund(o.t === 'hive' ? 'honey' : 'jam:' + o.id); else if (o.id) refund(o.id); if (o.job) refund(o.job.id, o.job.n - o.job.taken); } delete s.obj[k]; }
    for (const k in s.soil) { const [x, y] = k.split(',').map(Number); if (!onEstate(x, y)) continue; const c = s.soil[k].c; if (c) refund('seed_' + c.id); delete s.soil[k]; }
    // Whatever was growing or standing inside the old greenhouse moves with it.
    if (s.built.green) for (const list of [s.soil, s.obj]) for (let x = 15; x <= 22; x++) for (let y = 35; y <= 39; y++) if (list[K(x, y)]) { list[K(x - 11, y - 12)] = list[K(x, y)]; delete list[K(x, y)]; }
    s.v = 6;
  }
  if (s.v < 7) {
    // Three dungeon levels. Anyone who has fought in the cave keeps the first key, and a beaten brood mother teaches the dash.
    s.delve = { keys: s.stats.brood || s.stats.spiders ? { cave: 1 } : {}, beaten: s.stats.brood ? { cave: 1 } : {}, cracked: 0 };
    s.hall = {}; s.cave2 = newFloor(); s.cave3 = newFloor(); s.hero = newHero(); if (s.loc === 'cave') s.loc = 'out'; s.v = 7; s.isNew = 7;
  }
  s.layout ||= {}; s.hideout ||= newFloor(); if (s.loc === 'island') s.loc = 'out';
  if (s.v < 8) {      // the floors were redrawn: keep who has been beaten, lay the rooms out afresh
    s.cave = { ...newFloor(), brood: s.cave?.brood || 0 }; s.cave2 = { ...newFloor(), brood: s.cave2?.brood || 0 }; s.cave3 = { ...newFloor(), brood: s.cave3?.brood || 0 }; s.cave4 = newFloor(); s.hall = {};
    if (isDungeon(s.loc) || s.loc === 'hall' || s.loc === 'arena' || s.loc === 'race') s.loc = 'out'; s.v = 8; s.isNew ||= 8;
  }
  ensureDelve(s);
  for (const id in PEOPLE) s.people[id] ||= { pts: 0, met: false, talked: false, gifted: false };
  if (s.loc === 'out') { const x = Math.floor(s.x / 16), y = Math.floor((s.y - 1) / 16); if (LOCS.out.solid[y * W + x]) { const h = s.layout?.house || HOME_AT.house; s.x = (h[0] + 2.5) * 16; s.y = (h[1] + 1.8) * 16; } }
  return s;
}

// ---------- bag ----------
const held = () => S.bag[S.sel]?.[0];
const count = id => { const ids = GROUPS[id]?.ids || [id]; return S.bag.reduce((n, s) => n + (s && ids.includes(s[0]) ? s[1] : 0), 0); };
function give(id, n = 1, quiet) {
  let slot = S.bag.find(s => s && s[0] === id);
  if (slot) slot[1] += n; else { const i = S.bag.indexOf(null); if (i < 0) { UI.toast('Your bag is full.'); Sound.play('no'); return false; } S.bag[i] = [id, n]; }
  if (item(id).k !== 'tool') S.found[id] = (S.found[id] || 0) + n;
  if (!quiet) pops.push({ x: P.x, y: P.y - 26, id, n, t: 0 });
  UI.dirty(); return true;
}
const room = id => S.bag.some(s => !s || s[0] === id);
function take(id, n = 1) {
  const ids = GROUPS[id]?.ids || [id];
  for (let i = 0; i < S.bag.length && n > 0; i++) { const s = S.bag[i]; if (s && ids.includes(s[0])) { const q = Math.min(n, s[1]); s[1] -= q; n -= q; if (!s[1]) S.bag[i] = null; } }
  UI.dirty();
}
const canMake = r => r.need.every(([id, n]) => count(id) >= n);
function make(r, cooking) { if (!canMake(r)) return; const used = S.bag.map(s => s && [...s]); r.need.forEach(([id, n]) => take(id, n)); if (!give(r.id, r.make, true)) { S.bag = used; return; } if (cooking) S.stats.cooked++; Sound.play('pick'); UI.toast(`Made ${item(r.id).n}${r.make > 1 ? ' x' + r.make : ''}.`); }
function pay(n) { S.gold += n; S.stats.earned += n; Sound.play('coin'); UI.dirty(); }
function spend(n) { S.gold -= n; Sound.play('coin'); UI.dirty(); }
function tire(n) {
  if (S.energy <= 0) { UI.toast('You are too tired. Eat something or go to bed.'); Sound.play('no'); return false; }
  S.energy = Math.max(0, S.energy - n); if (S.energy === 0) UI.toast('You are worn out.'); else if (S.energy < 20 && S.energy + n >= 20) UI.toast('You are getting tired.'); UI.dirty(); return true;
}
function eat(i) { const s = S.bag[i]; if (!s || !item(s[0]).e) return; const e = item(s[0]).e; S.energy = Math.min(S.maxEnergy, S.energy + e); S.hp = Math.min(maxHp(), S.hp + Math.ceil(e * .7)); const b = MEAL_BUFF[s[0]]; if (b) { S.hero.buff = { k: b, day: S.day }; UI.toast(`${BUFFS[b].n}: ${BUFFS[b].d} until you sleep.`, 1); } if (!--s[1]) S.bag[i] = null; Sound.play('eat'); UI.dirty(); puff(P.x, P.y - 14, '#ffd86a', 6); }

// ---------- small effects ----------
function puff(x, y, col, n = 6, pow = 26) { for (let i = 0; i < n; i++) fx.push({ x: x + rnd(-4, 4), y: y + rnd(-3, 3), vx: rnd(-pow, pow), vy: rnd(-pow * 1.4, -4), g: 90, life: rnd(.3, .65), t: 0, c: Array.isArray(col) ? pickOf(col) : col, s: Math.random() < .4 ? 2 : 1 }); }
const heart = (x, y) => { for (let i = 0; i < 3; i++) fx.push({ x: x + i * 6 - 6, y: y - i % 2 * 4, vx: 0, vy: -14, g: 0, life: .9, t: -i * .1, heart: 1 }); };

// ---------- what the player can do with a tile ----------
const inField = (x, y) => S.loc === 'out' && x >= FIELD.x0 && x <= FIELD.x1 && y >= FIELD.y0 && y <= FIELD.y1 && !(x >= 20 && x <= 39 && y <= 16) && !behindRoof(x, y);
// Not where a roof would hide it, and not on a doorstep.
const behindRoof = (x, y) => BUILDINGS.some(b => (x >= b.x && x < b.x + b.w && y <= b.y && y >= b.y - 3) || (y === b.y + 1 && (x === b.door || (b.id === 'barn' && x === b.door + 1))));
const tillable = (x, y) => (inField(x, y) || (S.loc === 'out' && S.built.green && inGreen(x, y))) && ground(x, y) === G_GRASS && !solidAt(x, y) && !objAt(x, y) && !S.soil[K(x, y)];
const ripe = s => s && s.c && s.c.a >= CROPS[s.c.id].days;
const stageOf = c => { const d = CROPS[c.id].days; return c.a >= d ? 4 : c.a === 0 ? 0 : Math.max(1, Math.min(3, Math.floor(c.a / d * 4))); };
const animalPos = a => critters.find(c => c.a === a);

// Returns { label, run, far } or null. far: worth walking to when tapped from a distance.
function intent(x, y) {
  const key = K(x, y), out = S.loc === 'out', h = held(), hi = h && item(h);
  if (isDungeon(S.loc)) return caveIntent(x, y, key, h);
  if (S.loc === 'hall') return hallIntent(x, y, key, h);
  if (inArena()) return arenaIntent(x, y);
  if (S.loc === 'race') return null;
  if (S.loc === 'island') return isleIntent(x, y);
  if (out && onBoat(x, y)) return boatIntent();
  if (S.loc === 'grove') return groveIntent(x, y, key, h);
  if (PENS[S.loc]) {
    const d = penDoor(S.loc), id = S.loc;
    if (y >= PENS[id].h - 1 && (x === d || x === d + 1)) return { label: 'Go out', far: 1, auto: 1, run: () => travel('leave_' + id) };
    if (y <= 3 || (y === PEN_BOARD_Y && (x === d || x === d + 1))) return { label: 'Names', far: 1, run: () => { Sound.play('ui'); UI.open(id); } };
    return null;
  }
  if (!out) {
    if (x === DOOR_X && y >= houseDims().h - 1) return { label: 'Go out', far: 1, auto: 1, run: () => travel('out') };
    const f = furnitureAt(x, y), use = f && FURNITURE[f.id].use; if (!use) return null;
    return { far: 1, ...{
      sleep: { label: 'Sleep', run: askSleep }, cook: { label: 'Cook', run: () => UI.open('cook') }, chest: { label: 'Open', run: () => { Sound.play('door'); UI.open('chest'); } }, dress: { label: 'Dress', run: () => UI.dress() },
      gym: { label: 'Train', run: () => { Sound.play('ui'); gymPanel(); } }, read: { label: 'Read', run: () => UI.toast(pickOf(TIPS)) }, music: { label: 'Play', run: () => { Sound.start(); Sound.toggle('music'); UI.toast(Sound.prefs.music ? 'The music starts up.' : 'The music stops.'); } }, fill: { label: 'Refill', run: refill }
    }[use] };
  }
  const cx = x * 16 + 8, cy = y * 16 + 10;
  const n = npcs.find(n => !n.hidden && Math.abs(n.x - cx) < 13 && Math.abs(n.y - cy) < 13);
  if (n) return { label: 'Talk', far: 1, run: () => { n.pause = 4; faceTo(n.x, n.y); n.dir = [1, 0, 3, 2][P.dir]; UI.talk(n.id); } };
  const cr = critters.filter(c => Math.abs(c.x - cx) < 14 && Math.abs(c.y - 4 - cy) < 13).sort((a, b) => (b.a?.ready || 0) - (a.a?.ready || 0) || needsPet(b) - needsPet(a))[0];
  if (cr && !(h === 'rod')) {
    if (cr.a?.ready) return { label: 'Collect', far: 1, run: () => collect(cr) };
    if (needsPet(cr)) return { label: 'Pet', far: 1, pet: 1, run: () => pet(cr) };
  }
  const project = projectIntent(x, y); if (project) return project;
  const b = BUILDINGS.find(b => b.id !== 'silo' && (x === b.door || x === b.door + (b.id === 'barn' ? 1 : 0)) && y === b.y);
  if (b) {
    if (b.id === 'house') return { label: 'Go in', far: 1, auto: 1, run: () => travel('house') };
    if (b.id === 'mill') return { label: S.built.mill ? 'Grind' : 'Repair', far: 1, run: () => { Sound.play('ui'); UI.open(S.built.mill ? 'mill' : 'project', 'mill'); } };
    if (b.id === 'coop' || b.id === 'barn') return { label: S.built[b.id] ? 'Go in' : 'Repair', far: 1, auto: S.built[b.id], run: () => S.built[b.id] ? travel(b.id) : UI.open(b.id) };
    return { label: 'Knock', far: 1, run: () => { const open = S.time >= 480 && S.time < 1260; if (!open) { UI.toast(`Nobody answers. ${PEOPLE[b.owner].n} is around from 8 AM to 9 PM.`); Sound.play('no'); } else if (PEOPLE[b.owner].shop) UI.open('shop', b.owner); else UI.talk(b.owner); } };
  }
  const p = PROPS.find(p => p.x === x && p.y === y);
  if (p?.t === 'sign') return { label: 'Read', far: 1, run: () => UI.sign(SIGNS.find(s => s.x === x && s.y === y)) };
  if (!S.gate && isGate(x, y)) return { label: S.key ? 'Unlock' : 'Locked', far: 1, run: openGate };
  if (p?.t === 'cave') return { label: 'Enter', far: 1, auto: 1, run: () => travel('hall') };
  if (p?.t.startsWith('well')) return { label: 'Refill', far: 1, run: refill };
  if (p?.t === 'bin') return { label: 'Sell', far: 1, run: () => UI.open('ship') };
  if (p?.t.startsWith('board')) return { label: 'Read', far: 1, run: () => UI.open('board') };
  if (p?.t.startsWith('trough')) return { label: 'Fill', far: 1, run: fillTrough };
  const s = S.soil[key], o = S.obj[key];
  if (ripe(s)) return { label: 'Harvest', far: 1, run: () => harvest(x, y) };
  if (o) {
    if (o.t === 'forage') return { label: 'Pick', far: 1, run: () => { if (give(o.id)) { delete S.obj[key]; Sound.play('pick'); } } };
    if (o.t === 'weed' || o.t === 'shrub') return { label: 'Cut', far: 1, run: () => swing('cut', x, y, () => { delete S.obj[key]; puff(cx, cy, FOLIAGE[season()].bush, 10); Sound.play('till'); if (o.t === 'shrub') give('wood', 1); else if (Math.random() < .3) give('hay'); }) };
    if (o.t === 'hive' && o.done) return { label: 'Take honey', far: 1, run: () => { if (give('honey')) { o.done = 0; Sound.play('pick'); } } };
    if (o.t === 'furnace' && h !== 'pick') return { label: smeltState(o).ready ? 'Collect' : 'Smelt', far: 1, run: () => { Sound.play('ui'); UI.open('furnace', key); } };
    if (o.t === 'jar') {
      if (o.done) return { label: 'Take jam', far: 1, run: () => { if (give('jam:' + o.id)) { o.done = 0; o.id = null; Sound.play('pick'); } } };
      if (!o.id && hi?.k === 'crop') return { label: 'Fill jar', far: 1, run: () => { o.id = h; take(h); Sound.play('plant'); UI.toast('Come back tomorrow for jam.'); } };
    }
    if (o.t === 'tree' && (h === 'axe' || (o.g < 2 && h === 'pick'))) return { label: 'Chop', far: 1, run: () => hit(x, y, o) };
    if (o.t === 'log' && h === 'axe') return { label: 'Chop', far: 1, run: () => hit(x, y, o) };
    if (ORES.includes(o.t) && h === 'pick') return { label: 'Mine', far: 1, run: () => hit(x, y, o) };
    if (['sprinkler', 'lantern', 'fence', 'slab', 'jar', 'furnace', 'hive'].includes(o.t) && h === 'pick') return { label: 'Pick up', run: () => o.job ? UI.toast('Empty the furnace first.') : swing('pick', x, y, () => { if (give(o.t)) { if (o.done) give(o.t === 'hive' ? 'honey' : 'jam:' + o.id); delete S.obj[key]; Sound.play('mine'); } }) };
  }
  if (h === 'rod') { const w = waterFrom(x, y); if (w) return { label: 'Cast', far: 1, run: () => cast(w) }; }
  if (h === 'can' && isWater(x, y) && waterKind(x, y) !== 'sea') return { label: 'Refill', far: 1, run: () => swing('can', x, y, () => { puff(cx, cy, '#8fd6e6', 8); refill(); }) };
  if (h === 'can' && s && !s.w) return { label: 'Water', far: 1, run: () => useCan(x, y) };
  if (hi?.k === 'seed' && s && !s.c) return { label: 'Plant', far: 1, run: () => plant(x, y, hi.crop) };
  if (h === 'hoe' && tillable(x, y)) return { label: 'Till', run: () => useHoe(x, y) };
  if (h === 'pick' && s && !s.c) return { label: 'Clear', run: () => swing('pick', x, y, () => { delete S.soil[key]; puff(cx, cy, '#9a6a45', 6); Sound.play('till'); }) };
  if (hi?.k === 'sword') return null;
  if (hi?.k === 'place' && (inField(x, y) || (S.built.green && inGreen(x, y) && h !== 'acorn')) && !objAt(x, y) && !s && !solidAt(x, y) && ground(x, y) !== G_WATER) return { label: h === 'acorn' ? 'Plant' : 'Place', run: () => place(x, y, h) };
  if (hi?.e && hi.k !== 'fish' && h !== 'egg' && !(hi.k === 'crop')) return { label: 'Eat', run: () => UI.ask(`Eat the ${hi.n.toLowerCase()}? It gives back ${hi.e} energy.`, [['Eat it', () => eat(S.sel)], ['Not now']]) };
  return null;
}
const ORES = ['rock', 'copper', 'gem', 'coal', 'iron', 'crystal'];
function openGate() {
  if (!S.key) { UI.toast('The gate is locked. Something in the cave holds the key.'); Sound.play('no'); return; }
  S.gate = 1; Sound.play('goal'); UI.toast('The key turns. The quarry is open.', 1); UI.dirty();
}
function caveIntent(x, y, key, h) {
  if (x === CAVE_SIGN.x && y === CAVE_SIGN.y) return { label: 'Read', far: 1, run: () => UI.sign(CAVE_SIGN) };
  if (y >= CAVE_DOOR[1] && Math.abs(x - CAVE_DOOR[0]) <= 1) return { label: 'Leave', far: 1, auto: 1, run: () => travel(S.loc === 'hideout' ? 'island_cave' : 'hall_' + S.loc) };
  const chest = caveChests.find(c => c.x === x && c.y === y); if (chest) return S.delve.chests[S.loc + '-' + chest.gate] ? null : { label: 'Open', far: 1, run: () => openChest(chest) };
  const o = dun().obj[key]; if (!o) return null;
  if (o.t === 'web') return { label: 'Cut', far: 1, run: () => swing('cut', x, y, () => { delete dun().obj[key]; puff(x * 16 + 8, y * 16 + 8, ['#ffffff', '#cfc8de'], 10); Sound.play('till'); if (Math.random() < .45) give('silk'); }) };
  if (ORES.includes(o.t) && h === 'pick') return { label: 'Mine', far: 1, run: () => hit(x, y, o) };
  return null;
}
// ---------- petting, water and the furnace ----------
const needsPet = c => c.a ? !c.a.pet : S.catPet !== S.day;
function pet(c) { c.wait = 2.5; P.petting = .5; if (c.a) { c.a.pet = true; c.a.love = Math.min(100, c.a.love + 8); } else S.catPet = S.day; faceTo(c.x, c.y); heart(c.x, c.y - 16); Sound.play(c.a ? c.a.type : 'cat'); setTimeout(() => Sound.play('love'), 220); }
const critterAt = (wx, wy) => S.loc !== 'out' ? null : critters.filter(c => { const im = ART.animals[c.a?.type || 'cat'][0][0]; return Math.abs(wx - c.x) < im.width / 2 + 1 && wy < c.y + 3 && wy > c.y - im.height - (c.a?.ready ? 20 : 1); }).sort((a, b) => b.y - a.y)[0] || null;
const canHolds = () => CAN_HOLDS[S.tools.can];
function refill() { if (held() !== 'can' && !S.bag.some(b => b && b[0] === 'can')) return; if (S.water >= canHolds()) { UI.toast('Your watering can is already full.'); return; } S.water = canHolds(); Sound.play('plop'); Sound.play('water'); puff(P.x, P.y - 12, ['#8fd6e6', '#d9f4f4'], 10); UI.toast(`Filled up: water for ${S.water} tiles.`); UI.dirty(); }
const now = () => S.day * 1440 + S.time;
const smeltInfo = id => SMELT.find(r => r.id === id) || MILL.find(r => r.id === id);
function smeltState(o) { if (!o.job) return { ready: 0, left: 0, wait: 0 }; const m = smeltInfo(o.job.id).minutes, made = Math.min(o.job.n, Math.max(0, Math.floor((now() - o.job.start) / m))); return { ready: made - o.job.taken, left: o.job.n - made, wait: made < o.job.n ? Math.ceil(m * (made + 1) - (now() - o.job.start)) : 0 }; }
function startSmelt(o, r, n) { if (o.job || !r.need.every(([id, q]) => count(id) >= q * n)) return; r.need.forEach(([id, q]) => take(id, q * n)); o.job = { id: r.id, n, taken: 0, start: now() }; Sound.play('smelt'); }
function takeSmelt(o) { const s = smeltState(o); if (s.ready < 1 || !give(o.job.id, s.ready)) return; if (o.job.id === 'cubar' || o.job.id === 'febar') S.stats.smelted += s.ready; o.job.taken += s.ready; if (o.job.taken >= o.job.n) o.job = null; Sound.play('pick'); checkGoal(); }

// Why nothing happened, said once when the player presses the button on something they cannot use yet.
function hintFor(x, y) {
  const o = objAt(x, y), h = held(), s = S.loc === 'out' && S.soil[K(x, y)];
  if (o?.t === 'tree' || o?.t === 'log') return 'You need the axe for that.';
  if (ORES.includes(o?.t)) return 'You need the pickaxe for that.';
  if (o?.t === 'hardtree') return 'You need a copper axe for that.';
  if (o?.t === 'jar' && o.id) return 'The jam needs until morning.';
  if (o?.t === 'jar') return 'Hold a crop to fill the jar.';
  if (s?.c && s.w) return `${CROPS[s.c.id].n}: ${Math.max(0, CROPS[s.c.id].days - s.c.a)} more watered day${CROPS[s.c.id].days - s.c.a === 1 ? '' : 's'} to go.`;
  if (h === 'can' && S.loc === 'out' && isWater(x, y)) return 'Salt water would kill your crops. Use the well, the pond or the river.';
  if (h === 'hoe' && S.loc === 'out' && !inField(x, y)) return 'You can only till on your own farm, west of the river.';
  return '';
}

function faceTo(x, y) { const dx = x - P.x, dy = y - P.y; P.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 3) : dy > 0 ? 0 : 1; }
function swing(id, x, y, fn) { faceTo(x * 16 + 8, y * 16 + 10); P.tool = { id, t: 0, fn, done: false }; }
const patch = (x, y, lv) => { const [a, b] = DIR[P.dir]; if (lv === 1) return [[x, y]]; if (lv === 2) return [0, 1, 2].map(i => [x + a * i, y + b * i]); const c = []; for (let i = 0; i < 3; i++) for (let j = -1; j < 2; j++) c.push([x + a * i + (a ? 0 : j), y + b * i + (a ? j : 0)]); return c; };
function useHoe(x, y) { swing('hoe', x, y, () => { if (!tire(2)) return; for (const [a, b] of patch(x, y, S.tools.hoe)) if (tillable(a, b)) { S.soil[K(a, b)] = { w: S.weather === 'rain' ? 1 : 0 }; puff(a * 16 + 8, b * 16 + 8, ['#8a5a3a', '#b17b4e'], 6); } Sound.play('till'); }); }
function useCan(x, y) {
  if (S.water < 1) { UI.toast('Your watering can is empty. Refill it at the well by your house, the pond or the river.'); Sound.play('no'); return; }
  swing('can', x, y, () => { if (!tire(1.5)) return; for (const [a, b] of patch(x, y, S.tools.can)) { const s = S.soil[K(a, b)]; if (s && !s.w && S.water > 0) { s.w = 1; S.water--; if (!S.water) UI.toast('That was the last of the water.'); if (s.c) S.stats.watered++; puff(a * 16 + 8, b * 16 + 6, ['#8fd6e6', '#d9f4f4'], 6, 18); } } Sound.play('water'); checkGoal(); }); }
function plant(x, y, id) {
  const c = CROPS[id]; if (!c.seasons.includes(season()) && !inGreen(x, y)) { UI.toast(`${c.n} will not grow in ${SEASONS[season()].toLowerCase()}.`); Sound.play('no'); return; }
  S.soil[K(x, y)].c = { id, a: 0 }; take('seed_' + id); S.stats.planted++; Sound.play('plant'); puff(x * 16 + 8, y * 16 + 10, '#b17b4e', 4, 14); checkGoal();
}
function harvest(x, y) { const s = S.soil[K(x, y)], c = CROPS[s.c.id]; if (!give(s.c.id, (c.yield || 1) + (Math.random() < .12 ? 1 : 0))) return; Sound.play('pick'); puff(x * 16 + 8, y * 16 + 6, LEAF, 8); if (c.again) s.c.a = c.days - c.again; else s.c = null; P.bump = .15; }
function place(x, y, id) { S.obj[K(x, y)] = id === 'acorn' ? { t: 'tree', k: Math.random() < .3 ? 'pine' : 'oak', v: Math.random() * 6 | 0, hp: 6, g: 0 } : { t: id }; if (solidAt(x, y) && x === Math.floor(P.x / 16) && y === Math.floor(P.y / 16)) { delete S.obj[K(x, y)]; return; } take(id); Sound.play('plant'); }
function hit(x, y, o) {
  const all = objects(), tool = o.t === 'tree' || o.t === 'log' || o.t === 'hardtree' ? 'axe' : 'pick', key = K(x, y), cx = x * 16 + 8, cy = y * 16 + 8;
  swing(tool, x, y, () => {
    if (all[key] !== o || !tire(2)) return; o.hp -= S.tools[tool]; o.shake = .25; Sound.play(tool === 'axe' ? 'chop' : 'mine');
    puff(cx, cy, tool === 'axe' ? ['#a06d45', '#c4915c'] : ROCK, 6);
    if (o.t === 'tree') puff(cx, cy - 26, FOLIAGE[season()].oak[0], 5);
    if (o.hp > 0 && !(o.t === 'tree' && o.g < 2)) return;
    delete all[key];
    if (o.t === 'tree') { if (o.g < 2) return; fx.push({ fall: o, x: cx, y: cy + 8, t: 0, life: .7, d: P.x < cx ? 1 : -1 }); Sound.play('fall'); give('wood', o.g < 4 ? 2 : 6 + (Math.random() * 4 | 0)); if (Math.random() < .35) give('acorn'); }
    else if (o.t === 'log') give('wood', 4);
    else if (o.t === 'hardtree') { give('hardwood', 2 + (Math.random() < .35 ? 1 : 0)); give('wood', 3); fx.push({ fall: { k: 'oak', v: 2 }, x: cx, y: cy + 8, t: 0, life: .7, d: P.x < cx ? 1 : -1 }); Sound.play('fall'); }
    else { give('stone', 2 + (Math.random() * 3 | 0)); if (o.t === 'copper') give('copper', 1 + (Math.random() * 3 | 0)); if (o.t === 'iron') give('iron', 1 + (Math.random() * 3 | 0)); if (o.t === 'coal') give('coal', 2 + (Math.random() * 3 | 0)); if (o.t === 'gem') give('gem'); if (o.t === 'crystal') give('crystal', 1 + (Math.random() * 2 | 0)); puff(cx, cy, ROCK, 14, 40); }
  });
}
function fillTrough() {
  const need = Math.max(8, S.animals.length * 2) - S.trough, n = Math.min(need, count('hay'));
  if (n > 0) { take('hay', n); S.trough += n; Sound.play('till'); UI.toast(`The trough holds ${S.trough} hay.`); } else UI.toast(need <= 0 ? `The trough is full, with ${S.trough} hay.` : `The trough holds ${S.trough} hay. Bram sells more.`);
}
function collect(c) { const a = c.a, A = ANIMALS[a.type]; a.next ||= dropSize(a); if (!give(A.gives, a.next)) return; delete a.next; a.ready = false; a.love = Math.min(100, a.love + 2); c.wait = 2; heart(c.x, c.y - 16); Sound.play(a.type); }
function buyAnimal(type) {
  const A = ANIMALS[type]; if (S.gold < A.cost) return; spend(A.cost);
  const used = S.animals.map(a => a.name), name = pickOf(PET_NAMES.filter(n => !used.includes(n))) || 'Friend';
  S.animals.push({ type, name, love: 20, pet: false, ready: false, wait: A.every }); spawnCritters(); checkGoal(); return name;
}

// ---------- fishing ----------
function waterFrom(x, y) {     // the water tile a cast would reach
  if (isWater(x, y)) { const d = Math.hypot(x * 16 + 8 - P.x, y * 16 + 8 - P.y); if (d < 100) return [x, y]; }
  const px = Math.floor(P.x / 16), py = Math.floor(P.y / 16);
  if (Math.abs(x - px) + Math.abs(y - py) === 1) { const a = x - px, b = y - py; let w = null; for (let i = 0; i < 4; i++) if (isWater(px + a * (i + 1), py + b * (i + 1))) w = [px + a * (i + 1), py + b * (i + 1)]; else if (w) break; return w; }
  return null;
}
function cast([x, y]) {
  if (!tire(3)) return; faceTo(x * 16 + 8, y * 16 + 8); P.path = null; const bait = count('bait') > 0; if (bait) take('bait');
  FISHING = { st: 'fly', t: 0, x: x * 16 + 8, y: y * 16 + 8, kind: waterKind(x, y), wait: rnd(2, 6.5) * (bait ? .45 : 1) }; Sound.play('cast');
}
function rollFish(kind) {
  const night = S.time >= 1140, c = Object.entries(FISH).filter(([, f]) => f.at.includes(kind) && f.s.includes(season()) && (!f.rain || S.weather === 'rain') && (!f.night || night));
  const w = c.map(([, f]) => f.rare ? .07 : 1 / f.diff); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < c.length; i++) if ((r -= w[i]) <= 0) return c[i][0]; return c[0][0];
}
function fishAction() {
  const f = FISHING; if (!f) return false;
  if (f.st === 'bite') {
    if (Math.random() < .06) { FISHING = null; give('boot'); Sound.play('plop'); UI.toast('You reeled in a soggy boot.'); return true; }
    const id = rollFish(f.kind), lv = S.tools.rod; Object.assign(f, { st: 'reel', id, t: 0, pos: 20, vel: 0, fish: 30, aim: 40, retarget: 0, prog: .32, zone: [0, 27, 36, 46][lv], diff: FISH[id].diff * (lv === 3 ? .85 : 1) }); Sound.play('bite');
  } else if (f.st === 'wait' || f.st === 'fly') { FISHING = null; Sound.play('plop'); }
  return true;
}
function updateFishing(dt) {
  const f = FISHING; f.t += dt;
  if (f.st === 'fly' && f.t > .4) { f.st = 'wait'; f.t = 0; Sound.play('plop'); puff(f.x, f.y, '#d9f4f4', 6, 16); }
  else if (f.st === 'wait' && f.t > f.wait) { f.st = 'bite'; f.t = 0; Sound.play('bite'); puff(f.x, f.y, '#ffffff', 8, 20); }
  else if (f.st === 'bite' && f.t > 1.3) { f.st = 'wait'; f.t = 0; f.wait = rnd(2, 5); UI.toast('It got away. Act when the float dips.'); }
  else if (f.st === 'reel') {
    const up = Input.hold; f.vel += (up ? 230 : -190) * dt; f.vel *= 1 - dt * 1.4; f.pos += f.vel * dt;
    if (f.pos < 0) { f.pos = 0; f.vel = Math.abs(f.vel) * .35; } if (f.pos > 100 - f.zone) { f.pos = 100 - f.zone; f.vel = -Math.abs(f.vel) * .2; }
    if ((f.retarget -= dt) < 0) { f.retarget = rnd(.5, 1.6) / Math.sqrt(f.diff); f.aim = clamp(f.fish + rnd(-32, 32) * f.diff, 4, 96); }
    f.fish += clamp(f.aim - f.fish, -38 * f.diff * dt, 38 * f.diff * dt);
    f.in = f.fish > f.pos - 3 && f.fish < f.pos + f.zone + 3; f.prog += (f.in ? .27 : f.t < 1.2 ? 0 : -.17) * dt;
    if (f.prog >= 1) { const first = !S.found[f.id]; if (give(f.id)) { S.stats.fish++; Sound.play('catch'); UI.toast(`${first ? 'New catch! ' : 'Caught: '}${FISH[f.id].n}.`); puff(P.x, P.y - 20, ['#8fd6e6', '#fff'.padEnd(7, 'f')], 12); } FISHING = null; Input.release(); checkGoal(); }
    else if (f.prog <= 0) { FISHING = null; Input.release(); UI.toast('The fish slipped away.'); Sound.play('no'); }
  }
}

// ---------- people and animals that move ----------
function spawnPeople() { npcs = Object.entries(PEOPLE).map(([id, p]) => ({ id, x: p.home[0] * 16 + 8, y: p.home[1] * 16 + 12, hx: p.home[0], hy: p.home[1], dir: 0, anim: 0, pause: rnd(1, 4), to: null })); }
function spawnCritters() {
  const old = new Map(critters.filter(c => c.a).map(c => [c.a, c])), cat = critters.find(c => !c.a);
  critters = S.animals.map(a => old.get(a) || { a, x: rnd(PASTURE.x0 + 1, PASTURE.x1 - 1) * 16, y: rnd(PASTURE.y0 + 2, PASTURE.y1) * 16, f: 0, wait: rnd(0, 3), anim: 0, zone: PASTURE });
  critters.push(cat || { x: 13.5 * 16, y: 10.5 * 16, f: 0, wait: 2, anim: 0, zone: { x0: 6, y0: 10, x1: 17, y1: 17 } });
}
function updateCreatures(dt) {
  for (const n of npcs) {
    n.hidden = S.time >= 1290 || S.time < 420; if (n.hidden || S.loc !== 'out') continue;
    if (n.pause > 0) { n.pause -= dt; n.moving = false; continue; }
    if (!n.to) { const x = n.hx + (Math.random() * 5 | 0) - 2, y = n.hy + (Math.random() * 3 | 0); if (solidAt(x, y) || solidAt(x, Math.floor(n.y / 16)) || solidAt(Math.floor((x * 16 + 8 + n.x) / 32), Math.floor(n.y / 16))) { n.pause = 1; continue; } n.to = [x * 16 + 8, y * 16 + 12]; }
    const dx = n.to[0] - n.x, dy = n.to[1] - n.y, st = 26 * dt; n.moving = true; n.anim += dt * 6;
    if (Math.hypot(P.x - n.x, P.y - n.y) < 16) { n.pause = 2; n.moving = false; n.dir = Math.abs(P.x - n.x) > Math.abs(P.y - n.y) ? (P.x > n.x ? 2 : 3) : P.y > n.y ? 0 : 1; }
    else if (Math.abs(dx) > 1) { n.x += clamp(dx, -st, st); n.dir = dx > 0 ? 2 : 3; } else if (Math.abs(dy) > 1) { n.y += clamp(dy, -st, st); n.dir = dy > 0 ? 0 : 1; } else { n.to = null; n.pause = rnd(2, 7); n.moving = false; n.dir = 0; }
  }
  for (const c of critters) {
    if (c.wait > 0) { c.wait -= dt; c.moving = false; continue; }
    if (!c.to) c.to = [rnd(c.zone.x0, c.zone.x1 + 1) * 16, rnd(c.zone.y0 + 1, c.zone.y1 + 1) * 16];
    const dx = c.to[0] - c.x, dy = c.to[1] - c.y, d = Math.hypot(dx, dy), sp = (c.a ? { chicken: 20, cow: 12, sheep: 14 }[c.a.type] : 30) * dt;
    if (d < 2) { c.to = null; c.wait = rnd(1.5, 7); continue; }
    const nx = c.x + dx / d * sp, ny = c.y + dy / d * sp;
    if (S.loc === 'out' && solidAt(Math.floor(nx / 16), Math.floor((ny - 2) / 16))) { c.to = null; c.wait = rnd(.3, 1.5); continue; }
    c.x = nx; c.y = ny; c.f = dx > 0 ? 0 : 1; c.moving = true; c.anim += dt * 7;
  }
}

// ---------- days ----------
function travel(loc) {
  Sound.play('door'); foes = []; shots = []; UI.fade(() => { if (inArena() && loc !== 'arena') leaveArena(); S.loc = loc; P.path = null; P.slow = 0; fx = []; Input.release(); if (loc === 'island') { P.x = (ISLE.dock[0] + 1) * 16; P.y = 17 * 16 + 8; P.dir = 1; } else if (loc === 'island_cave') { S.loc = 'island'; P.x = (ISLE.door[0] + 1) * 16; P.y = (ISLE.door[1] + 2) * 16; P.dir = 0; } else if (loc === 'boat_home') { S.loc = 'out'; P.x = 39 * 16 + 4; P.y = 47 * 16 + 11; P.dir = 3; } else if (loc === 'race') { enterRace(); } else if (loc === 'grove_car') { S.loc = 'grove'; P.x = (CAR_SPOT.x + 3) * 16; P.y = (CAR_SPOT.y + 1) * 16 + 4; P.dir = 3; } else if (loc === 'arena') enterArena(); else if (loc === 'house') { rebuildHouse(); P.x = DOOR_X * 16 + 8; P.y = (houseDims().h - 2) * 16 + 11; P.dir = 1; } else if (isDungeon(loc)) { enterCave(loc); P.x = CAVE_DOOR[0] * 16 + 8; P.y = (CAVE_DOOR[1] - 1) * 16; P.dir = 1; if (!S.bag.some(b => b && item(b[0]).k === 'sword')) UI.toast(loc === 'hideout' ? 'Voices ahead. You will want a gun. Sable sells them outside.' : 'Something is moving in here. Gorm sells weapons.'); } else if (loc === 'hall' || loc.startsWith('hall_')) { const from = DUNGEONS[loc.slice(5)]; S.loc = 'hall'; paintHall(); P.x = from ? from.door * 16 + 8 : (HALL.exit + 1) * 16; P.y = from ? 4 * 16 + 12 : (HALL_H - 2) * 16 + 10; P.dir = from ? 0 : 1; if (loc === 'hall_arena') { P.x = (HALL_W - 2) * 16; P.y = 10 * 16 + 11; P.dir = 3; } } else if (PENS[loc]) { P.x = (penDoor(loc) + 1) * 16; P.y = (PENS[loc].h - 2) * 16 + 11; P.dir = 1; } else if (loc.startsWith('leave_')) { const b = BUILDINGS.find(b => b.id === loc.slice(6)); S.loc = 'out'; P.x = b.door * 16 + (b.id === 'barn' ? 16 : 8); P.y = (b.y + 1) * 16 + 11; P.dir = 0; } else if (loc === 'grove') { P.x = (GROVE_W - 4) * 16 + 8; P.y = (GROVE_EXIT + 1) * 16 + 4; P.dir = 3; } else if (loc === 'woodsOut') { S.loc = 'out'; P.x = 4 * 16; P.y = (WOODS.y0 + 1) * 16 + 4; P.dir = 2; } else if (loc === 'quarry') { S.loc = 'out'; P.x = CAVE_AT[0] * 16 + 8; P.y = 3 * 16 + 12; P.dir = 0; } else { P.x = BUILDINGS[0].door * 16 + 8; P.y = (BUILDINGS[0].y + 1) * 16 + 11; P.dir = 0; } snapCamera(); });
}
function askSleep() { if (Co.on) return UI.ask('Go to bed? The day ends when everyone is asleep.', [['Sleep', () => Co.sleep(true)], ['Stay up']]); UI.ask('Go to bed? This ends the day and saves your farm.', [['Sleep', () => endDay(false)], ['Stay up']]); }
function rollWeather(se) { return Math.random() < [.24, .16, .28, .4][se] ? (se === 3 ? 'snow' : 'rain') : 'sun'; }
function newJob() {
  const se = season(), pool = [...Object.keys(CROPS).filter(c => CROPS[c].seasons.includes(se) && dayOf() > CROPS[c].days), ...FORAGE[se], ...Object.keys(FISH).filter(f => FISH[f].s.includes(se) && !FISH[f].rare && !FISH[f].rain), 'wood', 'stone', 'copper'];
  const id = pickOf(pool), bulk = id === 'wood' || id === 'stone', n = bulk ? 15 : 1 + (Math.random() * 3 | 0); S.job = { id, n, who: pickOf(Object.keys(PEOPLE)), pay: Math.round((item(id).p * n * 1.8 + 60) / 10) * 10 }; S.jobDone = false;
}
function fillQuarry(hill) {
  let rocks = Object.entries(hill).filter(([k, o]) => ORES.includes(o.t) && onHill(...k.split(',').map(Number))).length;
  for (let i = 0; i < 200 && rocks < 22; i++) { const x = QUARRY.x0 + Math.random() * (QUARRY.x1 - QUARRY.x0 + 1) | 0, y = QUARRY.y0 + Math.random() * (QUARRY.y1 - QUARRY.y0 + 1) | 0; if (hill[K(x, y)] || x === GATE_X || x === GATE_X + 1) continue; const r = Math.random(); hill[K(x, y)] = r < .06 ? { t: 'gem', hp: 5 } : r < .42 ? { t: 'copper', hp: 4 } : r < .64 ? { t: 'coal', hp: 3 } : { t: 'rock', v: 0, hp: 3 }; rocks++; }
}
function scatter() {      // forage, quarry and stray weeds
  const se = season(); let n = 0;
  for (const k in S.obj) if (S.obj[k].t === 'forage') n++;
  for (let i = 0; i < 300 && n < 14; i++) {
    const beach = Math.random() < .25, x = 3 + Math.random() * (beach ? 60 : 38) | 0, y = beach ? 45 + Math.random() * 4 | 0 : 31 + Math.random() * 13 | 0, g = ground(x, y);
    if (S.obj[K(x, y)] || LOCS.out.solid[y * W + x] || onEstate(x, y) || g !== (beach ? G_SAND : G_GRASS)) continue; S.obj[K(x, y)] = { t: 'forage', id: beach ? 'shell' : pickOf(FORAGE[se]) }; n++;
  }
  fillQuarry(S.obj);
  if (!Object.keys(S.grove).length) fillGrove(S.grove);
}
// A few bushes, young trees and rocks turn up around the house over time, never more than a dozen.
const YARD = { x0: 3, y0: 5, x1: 19, y1: 24 };
function grow() {
  let have = Object.values(S.obj).filter(o => o.wild).length, add = Math.random() < .25 ? 2 : Math.random() < .7 ? 1 : 0;
  const b = BUILDINGS[0];
  for (let i = 0; i < 200 && add && have < 12; i++) {
    const x = YARD.x0 + Math.random() * (YARD.x1 - YARD.x0 + 1) | 0, y = YARD.y0 + Math.random() * (YARD.y1 - YARD.y0 + 1) | 0;
    if (ground(x, y) !== G_GRASS || LOCS.out.solid[y * W + x] || isSignTile(x, y) || onEstate(x, y) || (x >= b.x - 1 && x <= b.x + b.w && y <= b.y + 3)) continue;
    let clear = true; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const k = K(x + a, y + c); if (S.soil[k] || S.obj[k] || ground(x + a, y + c) === G_PATH) clear = false; }
    if (!clear) continue;
    const q = Math.random(); S.obj[K(x, y)] = q < .45 ? { t: 'shrub', v: Math.random() * 2 | 0, wild: 1 } : q < .7 ? { t: 'tree', k: Math.random() < .3 ? 'pine' : 'oak', v: Math.random() * 6 | 0, hp: 6, g: 1, wild: 1 } : { t: 'rock', v: Math.random() * 2 | 0, hp: 3, wild: 1 };
    add--; have++;
  }
}
function endDay(fainted) {
  Sound.play('sleep'); P.path = null; FISHING = null; Input.release();
  UI.fade(() => morningMe(nightWorld(fainted), fainted), 700);
}
// What happens to the farm overnight. With several players the host runs this once for everyone.
function nightWorld(fainted) {
    const oldSeason = season(), notes = [], sold = S.ship.map(([id, n]) => [id, n, item(id).p * n]), total = sold.reduce((a, s) => a + s[2], 0);
    if (total) { S.gold += total; S.stats.earned += total; S.stats.shipped += S.ship.reduce((a, s) => a + s[1], 0); } S.ship = [];
    S.day++; S.time = DAY_START; const se = season(); S.weather = S.tomorrow || 'sun'; if (se === 3 && S.weather === 'rain') S.weather = 'snow'; if (se !== 3 && S.weather === 'snow') S.weather = 'rain'; S.tomorrow = rollWeather(Math.floor(S.day / DAYS_PER_SEASON) % 4);
    // crops
    let grown = 0, dead = 0;
    for (const k in S.soil) { const s = S.soil[k], under = S.built.green && inGreen(...k.split(',').map(Number)); if (s.c) { if (!under && !CROPS[s.c.id].seasons.includes(se)) { s.c = null; dead++; } else if (s.w && s.c.a < CROPS[s.c.id].days) { s.c.a++; if (ripe(s)) grown++; } } else if (!s.w && Math.random() < .12) { delete S.soil[k]; continue; } s.w = S.weather === 'rain' && !under ? 1 : 0; }
    for (const k in S.obj) {
      const o = S.obj[k], [x, y] = k.split(',').map(Number);
      if (o.t === 'sprinkler') for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const s = S.soil[K(x + a, y + b)]; if (s) s.w = 1; }
      if (o.t === 'jar' && o.id) o.done = 1; if (o.t === 'tree' && o.g < 4) o.g++; if (o.t === 'tree') o.hp = 6;
      if (o.t === 'forage' && oldSeason !== se && o.id !== 'shell') delete S.obj[k];
    }
    if (grown) notes.push(`${grown} crop${grown > 1 ? 's are' : ' is'} ready to harvest.`); if (dead) notes.push(`${dead} crop${dead > 1 ? 's' : ''} withered with the change of season.`);
    // animals
    let hungry = 0; for (const a of S.animals) {
      let fed = true; if (S.weather !== 'sun' || se === 3) { if (S.trough > 0) S.trough--; else fed = false; }
      a.love = clamp(a.love + (fed ? 2 : -12) + (a.pet ? 0 : -3), 0, 100); a.pet = false; if (!fed) { hungry++; continue; } if (!a.ready && --a.wait <= 0) { a.ready = true; a.wait = ANIMALS[a.type].every; }
    }
    if (hungry) notes.push(`${hungry} animal${hungry > 1 ? 's' : ''} went hungry. Fill the trough with hay when it rains or snows.`);
    estateNight();
    for (const id in S.people) { const p = S.people[id]; p.talked = p.gifted = false; }
    scatter(); grow(); newJob(); if (se !== oldSeason) notes.push(`${SEASONS[se]} has begun.`);
    if (fainted) { const lost = Math.min(250, Math.floor(S.gold * .1)); S.gold -= lost; notes.push(`${fainted === 'cave' ? 'The spiders got the better of you. Sunniva heard the noise and carried you home' : fainted === 'late' ? 'It got very late and everyone nodded off where they stood' : 'You fell asleep on your feet. Someone carried you home'}${lost ? `, and ${lost} gold went missing on the way` : ''}.`); }
    if (S.weather === 'rain') notes.push('It is raining, so your crops are already watered.');
    return { sold, total, notes };
}
// What happens to the person playing when the new day starts.
let seasonShown = -1;
function morningMe({ sold, total, notes }, fainted) {
  Sound.play('sleep'); P.path = null; FISHING = null; Input.release(); DECOR.on && stopDecor();
  if (season() !== seasonShown) showSeason();
  fx = []; S.loc = 'house'; foes = []; rebuildHouse(); S.hp = fainted === 'cave' ? 60 : maxHp(); S.energy = fainted ? S.maxEnergy * .6 : S.maxEnergy; wakeUp(); spawnPeople(); if (Co.on) spawnCritters(); snapCamera(); Save.write(true); UI.morning(sold, total, notes); checkGoal();
}
function showSeason() { seasonShown = season(); buildSeason(seasonShown); paintGround(seasonShown); }
function wakeUp() {      // stand on a free tile beside the bed
  const beds = S.home.items.filter(f => FURNITURE[f.id].use === 'sleep'), b = beds[Co.on ? Co.me % (beds.length || 1) : 0], d = houseDims(); let x = DOOR_X, y = d.h - 2;
  if (b) out: for (const [a, c] of [[-1, 1], [2, 1], [-1, 0], [2, 0], [0, 2], [1, 2]]) if (!solidAt(b.x + a, b.y + c)) { x = b.x + a; y = b.y + c; break out; }
  P.x = x * 16 + 8; P.y = y * 16 + 11; P.dir = 0;
}
const goalNow = () => GOALS.find(g => !S.done.includes(g.id));
function checkGoal() {
  if (Co.on && !Co.host) { const g = goalNow(); if (g && g.at(S) >= g.of) Co.claim(g.id); UI.dirty(); return; }
  for (let g; (g = goalNow()) && g.at(S) >= g.of;) { S.done.push(g.id); S.gold += g.pay; UI.toast(`Goal done: ${g.t}. You earned ${g.pay} gold.`, 1); Sound.play('goal'); if (!goalNow()) setTimeout(() => UI.open('win'), 1200); }
  UI.dirty();
}

// ---------- per frame ----------
function move(dt) {
  let [ix, iy] = Input.axis(); const manual = ix || iy;
  if (manual) { P.path = null; P.goal = null; }
  if (downed > 0) { P.moving = false; return; }
  if (S.loc === 'race') return drive(dt);
  P.slow = Math.max(0, (P.slow || 0) - dt);
  if (P.tool || FISHING || P.petting > 0) { P.petting -= dt; P.moving = false; return; }
  if (!manual && P.path) {
    if (!P.path.length) { const g = P.goal; P.path = null; P.goal = null; if (g) { faceTo(g[0] * 16 + 8, g[1] * 16 + 10); const it = intent(...g); if (it) it.run(); } P.moving = false; return; }
    const [tx, ty] = P.path[0], dx = tx * 16 + 8 - P.x, dy = ty * 16 + 11 - P.y, d = Math.hypot(dx, dy); if (d < 2.5) { P.path.shift(); return move(dt); } ix = dx / d; iy = dy / d;
  }
  if (DASH.t > 0) { dashStep(dt); P.moving = true; return; }
  const len = Math.hypot(ix, iy); P.moving = len > .1; if (!P.moving) return;
  if (len > 1) { ix /= len; iy /= len; }
  const tx = Math.floor(P.x / 16), ty = Math.floor(P.y / 16), slab = objAt(tx, ty)?.t === 'slab' || (S.loc === 'out' && [G_PATH, G_STONE, G_WOOD].includes(ground(tx, ty))), sp = (P.slow > 0 ? .55 : 1) * speedMul() * (slab ? 88 : 78) * (S.energy <= 0 ? .65 : 1) * (SLASH.t < .18 ? .55 : 1) * dt;
  if (SLASH.t > .18) P.dir = Math.abs(ix) > Math.abs(iy) ? (ix > 0 ? 2 : 3) : iy > 0 ? 0 : 1;
  const hitAt = (x, y) => [[-4, -4], [4, -4], [-4, 1], [4, 1]].some(([a, b]) => solidAt(Math.floor((x + a) / 16), Math.floor((y + b) / 16))), stuck = hitAt(P.x, P.y), ox = P.x, oy = P.y;
  if (stuck || !hitAt(P.x + ix * sp, P.y)) P.x += ix * sp; if (stuck || !hitAt(P.x, P.y + iy * sp)) P.y += iy * sp;
  if (P.path && Math.hypot(P.x - ox, P.y - oy) < sp * .2) { if ((P.stuck = (P.stuck || 0) + dt) > .4) { P.path = null; P.goal = null; P.stuck = 0; } } else P.stuck = 0;
  const before = Math.floor(P.anim); P.anim += dt * 8 * Math.min(1, len + .2); if (Math.floor(P.anim) !== before && Math.floor(P.anim) % 2) Sound.play('step');
  if (S.loc === 'house' && P.y > (houseDims().h - .65) * 16) travel('out');
  if (S.loc === 'hall' && P.x > (HALL_W - 1) * 16 - 2 && HALL_ARENA.includes(Math.floor(P.y / 16))) travel('arena');
  if (S.loc === 'arena' && P.y > (ARENA_H - .6) * 16) travel('hall_arena');
  if (S.loc === 'out' && S.woods && P.x < 14 && Math.abs(P.y - (WOODS.y0 + 1) * 16) < 20) travel('grove');
  if (S.loc === 'grove' && P.x > (GROVE_W - .7) * 16) travel('woodsOut');
  if (PENS[S.loc] && P.y > (PENS[S.loc].h - .65) * 16) travel('leave_' + S.loc);
  if ((ix || iy) && T > doorWait) walkThrough(ix, iy);
}
let doorWait = 0;
function walkThrough(ix, iy) {      // pushing into a doorway goes through it, with no extra click
  const tx = Math.floor((P.x + ix * 9) / 16), ty = Math.floor((P.y - 2 + iy * 11) / 16);
  let it = intent(tx, ty);
  if (S.loc === 'out' && iy < -.5 && ty <= CAVE_AT[1] && Math.abs(P.x - (CAVE_AT[0] * 16 + 8)) < 22) it = intent(...CAVE_AT);
  if (!it?.auto) return;
  const along = it.label === 'Leave' || it.label === 'Go out' ? iy > .5 : iy < -.5;      // out is down, in is up
  if (along) { doorWait = T + 1.2; P.path = null; it.run(); }
}
function target() {      // the tile the action button works on
  const [a, b] = DIR[P.dir], fx = Math.floor((P.x + a * 13) / 16), fy = Math.floor((P.y - 3 + b * 13) / 16), px = Math.floor(P.x / 16), py = Math.floor((P.y - 2) / 16);
  const front = intent(fx, fy); if (front && !(front.label === 'Eat')) return { x: fx, y: fy, it: front };
  const here = intent(px, py); if (here && ['Harvest', 'Pick', 'Water', 'Plant'].includes(here.label)) return { x: px, y: py, it: here };
  return { x: fx, y: fy, it: front };
}
function act() {
  if (S.loc === 'race') return raceAction(); if (FISHING) return fishAction(); if (P.tool) return; const t = target(), sw = swordHeld(); if (sw && (!t.it || foes.some(f => Math.hypot(f.x - P.x, f.y - P.y) < 44))) { slash(); return; } if (t.it) { P.path = null; t.it.run(); } else { const h = hintFor(t.x, t.y); if (h) UI.toast(h); }
}
function tapWorld(wx, wy) {
  if (MOVING) return placeAt(wx, wy);
  if (S.loc === 'race') return raceAction();
  if (FISHING) return fishAction(); if (P.tool) return;
  if (swordHeld() && (isDungeon(S.loc) || inArena())) {      // a click or tap swings towards that point, enemy or not
    const x = Math.floor(wx / 16), y = Math.floor(wy / 16), it = intent(x, y);
    if (it?.label === 'Leave' && Math.abs(x * 16 + 8 - P.x) < 40 && Math.abs(y * 16 + 8 - P.y) < 40) return it.run();
    if (it?.label === 'Cut' && Math.hypot(x * 16 + 8 - P.x, y * 16 + 8 - P.y) < 30) return it.run();
    return slash(wx, wy);
  }
  let x = Math.floor(wx / 16), y = Math.floor(wy / 16), it = intent(x, y);
  if (it?.label === 'Eat' && Math.hypot(wx - P.x, wy - P.y + 10) > 16) it = null;
  // Tall things: a tap on a roof, a treetop or someone's head means the tile they stand on.
  if (!it?.far) { const n = npcs.find(n => !n.hidden && S.loc === 'out' && Math.abs(n.x - wx) < 9 && wy < n.y + 2 && wy > n.y - 30); if (n) { x = Math.floor(n.x / 16); y = Math.floor((n.y - 2) / 16); it = intent(x, y); } }
  const cr = critterAt(wx, wy); if (cr?.a) tagged = { c: cr, until: T + 2.5 }; if (cr && (needsPet(cr) || cr.a?.ready) && held() !== 'rod') { x = Math.floor(cr.x / 16); y = Math.floor((cr.y - 4) / 16); it = intent(x, y); cr.wait = 6; cr.to = null; }
  if (S.loc === 'out' && wy < 46 && wx > (CAVE_AT[0] - 2) * 16 && wx < (CAVE_AT[0] + 3) * 16 + 16 && y < 3) { x = CAVE_AT[0]; y = CAVE_AT[1]; it = intent(x, y); }
  if (S.loc === 'out' && !it?.far && x >= 17 && x <= 18 && y >= 8 && y <= 9) { y = 10; it = intent(x, y); }
  if (S.loc === 'out' && !it?.far && isSignTile(x, y + 1)) { y++; it = intent(x, y); }
  if (S.loc === 'house' && !it) { const f = S.home.items.filter(f => kindOf(f.id) === 'floor' && FURNITURE[f.id].use).find(f => { const b = boxOf(f); return wx > b.x && wx < b.x + b.im.width && wy > b.y && wy < b.b; }); if (f) { x = f.x; y = f.y + FURNITURE[f.id].h - 1; it = intent(x, y); } }
  if (!it?.far && S.loc === 'out') { const b = BUILDINGS.find(b => wx > b.x * 16 && wx < (b.x + b.w) * 16 && wy < (b.y + 1) * 16 && wy > (b.y + 1) * 16 - 72 && x !== b.door); if (b) { x = b.door; y = b.y; it = intent(x, y); } }
  if (!it?.far) for (let d = 1; d < 3; d++) { const o = objAt(x, y + d), q = o && (o.t === 'tree' && o.g >= 2 || d === 1 && o.t !== 'slab') && intent(x, y + d); if (q?.far) { y += d; it = q; break; } }
  const px = Math.floor(P.x / 16), py = Math.floor((P.y - 2) / 16), dx = Math.abs(x - px), dy = Math.abs(y - py);
  if (it && (it.label === 'Cast' || dx <= 1 && dy <= 1)) { P.path = null; if (dx + dy) faceTo(x * 16 + 8, y * 16 + 10); it.run(); return; }
  if (it && !it.far && it.label !== 'Eat' && dx + dy <= 2) { it.run(); return; }
  if (!it?.far && dx <= 1 && dy <= 1) { const h = hintFor(x, y); if (h) { faceTo(x * 16 + 8, y * 16 + 10); UI.toast(h); return; } }
  const near = it?.far || solidAt(x, y), r = findPath(px, py, x, y, near);
  P.path = r.path; P.goal = it?.far && r.reached ? [x, y] : null; fx.push({ ring: 1, x: x * 16 + 8, y: y * 16 + 8, t: 0, life: .4 });
}
let ambient = 0, hudT = 0, repeatT = 0;
function update(dt) {
  T += dt;
  for (const f of fx) { f.t += dt; if (f.vx !== undefined && f.t > 0) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.g || 0) * dt; } } fx = fx.filter(f => f.t < f.life);
  for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 1.3);
  if (layoutKey() !== applied) { applyLayout(); showSeason(); }
  if (MOVING && S.loc !== 'out') MOVING = null;
  if (paused) return;
  if (!Co.on && !(FISHING && FISHING.st === 'reel')) S.time += dt * MIN_PER_SEC; P.bump = Math.max(0, P.bump - dt);
  move(dt); updateRace(dt); updateCombat(dt); if (paused) return; if (!Co.on) updateCreatures(dt); else Co.smooth(dt);
  if (P.tool) { P.tool.t += dt; if (!P.tool.done && P.tool.t > .16) { P.tool.done = true; P.tool.fn(); } if (P.tool.t > .3) P.tool = null; }
  if (FISHING) updateFishing(dt);
  else if (Input.hold && swordHeld()?.auto && (isDungeon(S.loc) || inArena())) slash();
  else if (Input.hold && !P.tool && !Input.pointer && !swordHeld()) { repeatT += dt; if (repeatT > .34) { const t = target(); if (t.it && ['Till', 'Water', 'Plant', 'Harvest', 'Chop', 'Mine', 'Cut', 'Pick', 'Place'].includes(t.it.label)) { t.it.run(); repeatT = .2; } } } else repeatT = 0;
  // drifting leaves, petals, butterflies and fireflies
  if (S.loc === 'out' && (ambient -= dt) < 0) { ambient = .35; const se = season(), n = S.time > 1200; const x = cam.x + rnd(0, view.w), y = cam.y + rnd(-10, view.h);
    if (n && se < 2) fx.push({ x, y, vx: rnd(-6, 6), vy: rnd(-6, 2), life: rnd(2, 4), t: 0, fly: 1 }); else if (!n && se !== 3 && S.weather === 'sun') fx.push({ x, y: y - 30, vx: rnd(-16, -5), vy: rnd(8, 16), life: rnd(2.5, 4), t: 0, leaf: 1, c: pickOf(se === 0 ? ['#ffd3e0', '#ee9dbb', '#ffffff'] : se === 1 ? ['#b6d95f', '#8dcc5f'] : ['#e68b3e', '#f8c25c', '#c25a36']) }); }
  if (!Co.on && S.time >= DAY_END) { S.time = DAY_END - 1; paused = true; endDay(true); }
  if ((hudT -= dt) < 0) { hudT = .15; UI.hud(); }
}
