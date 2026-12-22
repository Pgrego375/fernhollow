// Weapons you make yourself: blades, bows and spell staffs, and everything that flies through the air.
// Every weapon is k 'sword' so the rest of the game treats it as "something you fight with".
const ARMS = {
  dagger:    { n: 'Copper daggers', p: 120, dmg: 7, wait: .34, reach: 22, arc: 1.1, col: '#ffc48a', d: 'Two quick little blades.', need: [['copper', 8], ['wood', 6]] },
  mace:      { n: 'Stone mace', p: 160, dmg: 20, wait: .95, reach: 26, arc: 1.5, shove: 2, col: '#d8d0c8', d: 'Knocks things a long way back.', need: [['stone', 30], ['wood', 10], ['copper', 4]] },
  battleaxe: { n: 'Iron battle axe', p: 500, dmg: 30, wait: 1.05, reach: 29, arc: 2.4, col: '#d8f0ff', d: 'A wide, heavy chop.', need: [['iron', 10], ['wood', 20], ['coal', 6]] },
  venomblade:{ n: 'Venom blade', p: 600, dmg: 17, wait: .7, venom: 5, col: '#b8f07a', d: 'The wound keeps hurting.', need: [['venom', 5], ['iron', 6], ['silk', 4]] },
  reaper:    { n: 'Silk reaper', p: 1100, dmg: 24, wait: .9, reach: 39, arc: 2.6, col: '#f4f0ff', d: 'A scythe that sweeps the whole front.', need: [['iron', 10], ['silk', 12], ['fang', 1]] },
  shortbow:  { n: 'Short bow', p: 80, kind: 'bow', dmg: 9, wait: .65, wood: '#a8743c', d: 'Shoots arrows. They never run out.', need: [['wood', 15], ['silk', 3]] },
  longbow:   { n: 'Long bow', p: 400, kind: 'bow', dmg: 20, wait: 1.05, pierce: 3, wood: '#7a4a2c', d: 'A hard shot that passes through enemies.', need: [['wood', 40], ['silk', 10], ['iron', 4]] },
  venombow:  { n: 'Venom bow', p: 500, kind: 'bow', dmg: 12, wait: .75, venom: 5, wood: '#4f8a3a', d: 'Arrows that keep hurting.', need: [['wood', 25], ['silk', 6], ['venom', 6]] },
  emberbow:  { n: 'Ember bow', p: 1500, kind: 'bow', dmg: 30, wait: .95, burst: 30, wood: '#c8432f', d: 'Arrows that burst into flame.', need: [['ember', 8], ['iron', 8], ['silk', 6]] },
  sparkwand: { n: 'Spark wand', p: 180, kind: 'spell', dmg: 11, wait: .8, chain: 2, gem: '#ffe66a', d: 'Lightning that jumps to two more enemies.', need: [['copper', 8], ['silk', 4], ['coal', 5]] },
  froststaff:{ n: 'Frost staff', p: 450, kind: 'spell', dmg: 12, wait: .9, slow: 2.5, pierce: 3, gem: '#8fe4ff', d: 'Slows everything it passes through.', need: [['wood', 15], ['venom', 3], ['copper', 10]] },
  firestaff: { n: 'Fire staff', p: 900, kind: 'spell', dmg: 22, wait: 1.4, burst: 36, gem: '#ff8a3a', d: 'A ball of fire that hits everything nearby.', need: [['wood', 20], ['coal', 15], ['fang', 1]] },
  starstaff: { n: 'Crystal staff', p: 1800, kind: 'spell', dmg: 18, wait: 1.1, spread: 3, gem: '#d08aff', d: 'Throws three crystal bolts at once.', need: [['crystal', 8], ['iron', 6], ['gem', 2]] }
};
for (const [id, w] of Object.entries(ARMS)) ITEMS[id] = { ...w, k: 'sword' };
ITEMS.venom = { n: 'Venom sac', p: 35, d: 'From spitters and poppers. Used in blades, bows and staffs.' };

function armSprite(id) {
  const w = ARMS[id], s = new Sp(18, 18), W = ['#5b3a2a', '#8a5a35', '#b98148'];
  const haft = (a, b, c, d) => s.line(a, b, c, d, W[2]).line(a + 1, b, c + 1, d, W[1]);
  if (id === 'venom') return s.ell(9, 11, 5, 5, ['#4f8a3a', '#86c04a', '#d0f48a']).rect(8, 3, 2, 3, '#cfc8de').px(7, 9, '#ffffff').outline().canvas();
  if (w.kind === 'bow') {
    s.line(4, 2, 11, 4, w.wood).line(11, 4, 14, 9, w.wood).line(14, 9, 15, 15, w.wood).line(4, 3, 10, 5, w.wood).line(13, 9, 14, 15, w.wood).line(4, 3, 15, 15, '#f4f0ff');
    s.line(2, 16, 12, 6, '#d9b27a').line(11, 4, 14, 4, '#e8f0f8').line(13, 4, 13, 7, '#e8f0f8').px(2, 14, '#e8554d').px(4, 16, '#e8554d');
  } else if (w.kind === 'spell') {
    haft(3, 16, 11, 8); s.ell(12, 5, 4, 4, ['#4a3a6a', w.gem, '#ffffff']).px(9, 9, '#ffd86a').px(10, 10, '#ffd86a').px(16, 2, w.gem).px(8, 2, w.gem);
  } else if (id === 'dagger') {
    for (const [x, y] of [[0, 0], [6, 4]]) { s.line(5 + x, 8 + y, 10 + x, 3 + y, '#f7bb80').line(6 + x, 8 + y, 11 + x, 3 + y, '#cf7f45').line(3 + x, 7 + y, 6 + x, 10 + y, '#d9a03c').line(2 + x, 11 + y, 4 + x, 9 + y, W[1]); }
  } else if (id === 'mace') {
    haft(3, 16, 10, 9); s.ell(11.5, 6, 4.6, 4.6, ['#5f5a66', '#8d8794', '#c5bfc9']).dots('#e8e4ec', 6, 3, 17, 5, 13, 11, 11, 1);
  } else if (id === 'battleaxe') {
    haft(3, 16, 12, 5); s.ell(7.5, 5.5, 4, 4.5, ['#5a6a80', '#9fb0c4', '#f0f8ff']).ell(13.5, 10.5, 3.6, 4, ['#5a6a80', '#9fb0c4', '#f0f8ff']);
  } else if (id === 'venomblade') {
    s.line(6, 11, 14, 3, '#86c04a').line(6, 10, 13, 3, '#d0f48a').line(7, 11, 15, 3, '#4f8a3a').px(15, 2, '#d0f48a').line(3, 9, 8, 14, '#6a4f86').line(2, 15, 5, 12, W[1]).line(3, 15, 5, 13, W[2]).px(12, 8, '#d0f48a');
  } else {
    haft(3, 17, 12, 4); s.line(12, 3, 7, 2, '#f0f8ff').line(7, 2, 3, 4, '#d5d7dd').line(3, 4, 1, 8, '#9b9dab').line(12, 4, 6, 4, '#b4c4d4').rect(10, 4, 3, 2, '#e8e0f0');
  }
  return s.outline().canvas();
}

// ---------- everything that flies ----------
// A shot is plain data so it can be sent to friends. Theirs are only for show (ghost).
let shots = [];
const SHOT_LOOK = { arrow: ['#f4f0ff', '#d9b27a'], bolt: ['#ffd86a', '#ff9a3c', '#fff6c8'] };
function fireShot(o) {
  const s = { x: P.x, y: P.y - 8, t: .8, speed: 220, style: 'bolt', hit: [], by: Co.on ? Co.me : 0, ...o };
  shots.push(s); if (Co.on) Co.sendShot(s);
}
function looseWeapon(id, ang) {      // one attack with a bow or a staff, aimed at an angle
  const w = item(id), n = w.pellets || w.spread || 1, arrow = w.kind === 'bow', gun = w.kind === 'gun';
  for (let i = 0; i < n; i++) {
    const a = ang + (i - (n - 1) / 2) * (w.gap || .28) + (w.jitter ? rnd(-w.jitter, w.jitter) : 0);
    fireShot({ dx: Math.cos(a), dy: Math.sin(a), w: id, dmg: Math.round(w.dmg * damageMul(id)), style: gun ? 'bullet' : arrow ? 'arrow' : 'bolt', col: gun ? '#ffd86a' : arrow ? w.wood : w.gem, speed: gun ? 420 : arrow ? 260 : w.burst ? 150 : 210,
      t: w.life || (gun ? .5 : arrow ? .75 : .85), pierce: w.pierce || 0, burst: w.burst || 0, chain: w.chain || 0, eff: w.venom || w.slow ? { venom: w.venom, slow: w.slow } : null });
  }
  Sound.play(gun ? 'mine' : arrow ? 'slash' : 'leap');
}
function burstAt(x, y, r, col) {
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; fx.push({ x, y, vx: Math.cos(a) * r * 3, vy: Math.sin(a) * r * 3, g: 0, life: .28, t: 0, c: i % 3 ? col : '#fff6c8', s: 3 }); }
}
function zap(a, b) { for (let i = 1; i < 8; i++) fx.push({ x: a.x + (b.x - a.x) * i / 8 + rnd(-2, 2), y: a.y + (b.y - a.y) * i / 8 + rnd(-2, 2), vx: 0, vy: 0, g: 0, life: .2, t: 0, c: i % 2 ? '#ffe66a' : '#ffffff', s: 2 }); }
function shotHits(s, f) {
  const ang = Math.atan2(s.dy, s.dx);
  if (s.burst) {
    burstAt(s.x, s.y, s.burst, s.col); shake = Math.max(shake, .15);
    if (!s.ghost) for (const q of [...foes]) if (Math.hypot(q.x - s.x, q.y - s.y) < s.burst + FOES[q.type].r) hurtFoe(q, s.dmg, Math.atan2(q.y - s.y, q.x - s.x), undefined, s.eff);
    return;
  }
  if (s.ghost) return;
  hurtFoe(f, s.dmg, ang, undefined, s.eff);
  let from = f;
  for (let i = 0; i < s.chain; i++) {
    const next = foes.filter(q => !s.hit.includes(q.id) && Math.hypot(q.x - from.x, q.y - from.y) < 70).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
    if (!next) break; s.hit.push(next.id); zap(from, next); hurtFoe(next, Math.round(s.dmg * .7), Math.atan2(next.y - from.y, next.x - from.x), undefined, s.eff); from = next;
  }
}
function sendBlow(ang, arc, reach, dmg, eff) { if (Co.on) Co.sendBlow({ x: Math.round(P.x), y: Math.round(P.y - 6), ang, arc, reach, dmg, eff, col: item(held()).col || '#ffffff', by: Co.me }); }
// in the arena a friend's shot can hit me, and my own stop when they reach a friend
function arenaShot(s) {
  if (s.ghost) {
    if (Math.hypot(P.x - s.x, P.y - 7 - s.y) >= (s.burst ? 14 : 8) || downed > 0) return;
    arenaStruck(s.dmg, s.x - s.dx * 8, s.y - s.dy * 8, s.by, s.eff);
  } else if (!Object.values(Co.others).some(o => o.loc === 'arena' && Math.hypot(o.x - s.x, o.y - 7 - s.y) < 8)) return;
  if (s.burst) burstAt(s.x, s.y, s.burst, s.col);
  s.t = 0;
}
function updateShots(dt) {
  DASH.cool -= dt; CD.slam -= dt; CD.bolt -= dt;
  for (const s of shots) {
    s.t -= dt; s.x += s.dx * s.speed * dt; s.y += s.dy * s.speed * dt;
    if (s.style === 'bolt') fx.push({ x: s.x + rnd(-2, 2), y: s.y + rnd(-2, 2), vx: 0, vy: 0, g: 0, life: .16, t: 0, c: s.col ? (Math.random() < .3 ? '#ffffff' : s.col) : pickOf(SHOT_LOOK.bolt), s: s.burst ? 5 : 3 });
    if (inArena() && Co.on && s.t > 0) arenaShot(s);
    const f = foes.find(f => !s.hit.includes(f.id) && Math.hypot(f.x - s.x, f.y - s.y) < FOES[f.type].r + 5);
    if (f) { s.hit.push(f.id); shotHits(s, f); if (s.burst || !s.pierce || s.hit.length > s.pierce) s.t = 0; }
    else if (solidAt(Math.floor(s.x / 16), Math.floor((s.y + 6) / 16))) { if (s.burst) shotHits(s); s.t = 0; }
  }
  shots = shots.filter(s => s.t > 0);
}
function drawShots(g, cx, cy) {
  for (const s of shots) if (s.style === 'bullet') { const x = s.x - cx, y = s.y - cy; for (let i = 0; i < 6; i++) { g.fillStyle = i < 2 ? '#fff6c8' : '#ffb838'; g.fillRect(Math.round(x - s.dx * i), Math.round(y - s.dy * i), 2, 2); } }
  else if (s.style === 'arrow') {
    const x = s.x - cx, y = s.y - cy;
    for (let i = 0; i < 11; i++) { g.fillStyle = i < 3 ? '#e8f0f8' : i > 8 ? s.col : '#d9b27a'; g.fillRect(Math.round(x - s.dx * i), Math.round(y - s.dy * i), 2, 2); }
  }
}
// Poison and frost, worked out by whoever is moving the enemy.
function afflict(f, eff, by) {
  if (!eff) return;
  if (eff.slow) f.slow = eff.slow * (FOES[f.type].boss ? .5 : 1);
  if (eff.venom) f.venom = { left: 3, next: .7, d: eff.venom, by };
}
function sufferFoe(f, dt) {
  if (f.slow > 0) { f.slow -= dt; if (Math.random() < dt * 8) fx.push({ x: f.x + rnd(-6, 6), y: f.y + rnd(-8, 4), vx: 0, vy: 8, g: 0, life: .35, t: 0, c: '#bfeaff', s: 2 }); }
  const v = f.venom; if (!v || (v.next -= dt) > 0) return;
  v.next = .7; if (--v.left <= 0) f.venom = null;
  if (f.hp > v.d) { f.hp -= v.d; fx.push({ num: String(v.d), x: f.x - 4, y: f.y - 16, vx: 0, vy: -18, g: 0, life: .5, t: 0 }); puff(f.x, f.y, ['#86c04a', '#d0f48a'], 4); }
  else hurtFoe(f, v.d, 0, v.by);
}
