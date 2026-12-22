// The arena: the one place where friends can hurt each other. Nobody loses anything here.
const ARENA_W = 22, ARENA_H = 15, ARENA_DOOR = 10, ARENA_WIN = 5;
const PVP = .6;      // weapons hit players softer than they hit monsters
const ARENA_PILLARS = [[6, 6], [7, 6], [14, 6], [15, 6], [6, 10], [7, 10], [14, 10], [15, 10], [10, 8], [11, 8]];
const ARENA_STARTS = [[3, 4], [18, 12], [18, 4], [3, 12], [10, 4], [10, 12]];
LOCS.arena = { w: ARENA_W, h: ARENA_H, solid: new Uint8Array(ARENA_W * ARENA_H) };
for (let y = 0; y < ARENA_H; y++) for (let x = 0; x < ARENA_W; x++) {
  const gate = y >= ARENA_H - 2 && (x === ARENA_DOOR || x === ARENA_DOOR + 1);
  LOCS.arena.solid[y * ARENA_W + x] = !gate && (x < 2 || x > ARENA_W - 3 || y < 3 || y > ARENA_H - 3) || ARENA_PILLARS.some(([a, b]) => a === x && b === y) ? 1 : 0;
}
let arenaImg = null, arenaScore = {}, downed = 0, ailing = null, hpBefore = null;
function paintArena() {
  if (arenaImg) return arenaImg;
  const c = makeCanvas(ARENA_W * 16, ARENA_H * 16), g = c.getContext('2d'), r = rng(515), pal = STONES.hall;
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const open = (x, y) => x >= 0 && y >= 0 && x < ARENA_W && y < ARENA_H && !LOCS.arena.solid[y * ARENA_W + x];
  rect(0, 0, c.width, c.height, '#b98a5c');
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) { const n = noise(x / 30, y / 24, 9); if (n < .44) rect(x, y, 2, 2, '#a97a50'); else if (n > .62) rect(x, y, 2, 2, '#c99a68'); }
  for (let i = 0; i < 260; i++) { const x = r() * c.width | 0, y = r() * c.height | 0; rect(x, y, 2, 1, '#dcb584'); rect(x, y + 1, 2, 1, '#8c6240'); }
  const mx = c.width / 2, my = 8.5 * 16;      // the ring painted in the middle
  for (let i = 0; i < 220; i++) { const a = i / 220 * 6.283; rect(Math.round(mx + Math.cos(a) * 62), Math.round(my + Math.sin(a) * 48), 2, 2, '#f3e3c0'); }
  for (let y = 0; y < ARENA_H; y++) for (let x = 0; x < ARENA_W; x++) if (open(x, y) && !open(x, y - 1)) for (let i = 0; i < 8; i++) rect(x * 16, y * 16 + i, 16, 1, `rgba(40,16,20,${.4 - i * .05})`);
  for (let y = 0; y < ARENA_H; y++) for (let x = 0; x < ARENA_W; x++) if (!open(x, y)) rect(x * 16, y * 16, 16, 16, pal[0]);
  pileWalls(g, 'hall', ARENA_W, ARENA_H, open, () => false, 33);
  for (const x of [4, 8, 13, 17]) { rect(x * 16 + 2, 8, 12, 24, '#2a1f3d'); rect(x * 16 + 3, 9, 10, 20, x % 2 ? '#4d7ea8' : '#c8432f'); rect(x * 16 + 5, 12, 6, 6, '#ffd86a'); for (let i = 0; i < 5; i++) rect(x * 16 + 3 + i, 29 + i, 10 - i * 2, 1, x % 2 ? '#4d7ea8' : '#c8432f'); }
  return arenaImg = c;
}
const inArena = () => !!S && S.loc === 'arena';
const nameOf = pid => Co.on ? Co.players[pid]?.name || 'Someone' : 'You';
function arenaStart() {      // somewhere to stand, away from the others
  const [x, y] = ARENA_STARTS[(Co.on ? Co.me : 0) % ARENA_STARTS.length]; P.x = x * 16 + 8; P.y = y * 16 + 11; P.kx = P.ky = 0; P.dir = x < ARENA_W / 2 ? 2 : 3;
}
function enterArena() {
  paintArena(); hpBefore = S.hp; S.hp = maxHp(); downed = 0; ailing = null; hurtT = 2; arenaScore = {}; arenaStart();
  UI.toast(Co.on ? `Arena: first to ${ARENA_WIN} knockouts wins. Bring a weapon. You lose nothing here.` : 'The arena is for playing with friends. Practise here if you like.', 1);
}
function leaveArena() { if (hpBefore !== null) { S.hp = hpBefore; hpBefore = null; } ailing = null; downed = 0; }
function updateArena(dt) {
  if (ailing && (ailing.next -= dt) <= 0) { ailing.next = .7; const a = ailing; if (--a.left <= 0) ailing = null; arenaDamage(a.d, a.by); }
  if (downed > 0 && (downed -= dt) <= 0) { S.hp = maxHp(); hurtT = 2; ailing = null; arenaStart(); }
}
function arenaDamage(n, by) {      // no flinch: used for poison
  if (downed > 0) return; S.hp = Math.max(0, S.hp - n); fx.push({ num: String(n), x: P.x - 4, y: P.y - 30, vx: 0, vy: -20, g: 0, life: .6, t: 0 });
  if (S.hp > 0) return;
  downed = 2; ailing = null; puff(P.x, P.y - 8, ['#ffffff', '#cfc8de', '#e8554d'], 30, 60); if (Co.on) Co.sendKo(by);
}
// An attack of a friend's reached me. I decide what it does, since I know best where I am.
function arenaStruck(dmg, x, y, by, eff) {
  if (!inArena() || downed > 0 || hurtT > 0) return false;
  const n = guarded(dmg * PVP); hurtT = .45; shake = .18; const a = Math.atan2(P.y - y, P.x - x); P.kx = Math.cos(a) * 110; P.ky = Math.sin(a) * 110; P.path = null; Sound.play('hurt');
  if (eff?.venom) ailing = { left: 3, next: .7, d: Math.max(1, Math.round(eff.venom * PVP)), by };
  if (eff?.slow) P.slow = eff.slow;
  arenaDamage(n, by); return true;
}
function arenaKo(who, by) {
  if (!inArena()) return;
  arenaScore[by] = (arenaScore[by] || 0) + 1; Sound.play('goal');
  if (arenaScore[by] >= ARENA_WIN) { UI.toast(`${nameOf(by)} wins the match ${ARENA_WIN} knockouts. A new match begins.`, 1); arenaScore = {}; }
  else UI.toast(`${nameOf(by)} knocked out ${nameOf(who)}. (${arenaScore[by]} of ${ARENA_WIN})`, 1);
}
// Does a friend's swing reach me?
function arenaBlow(b) {
  for (let i = 0; i < 14; i++) { const a = b.ang - b.arc + 2 * b.arc * i / 13; fx.push({ x: b.x + Math.cos(a) * b.reach * .8, y: b.y + Math.sin(a) * b.reach * .8, vx: 0, vy: 0, g: 0, life: .16, t: 0, c: b.col, s: 3 }); }
  const dx = P.x - b.x, dy = P.y - 6 - b.y, d = Math.hypot(dx, dy); let a = Math.atan2(dy, dx) - b.ang; a = Math.atan2(Math.sin(a), Math.cos(a));
  if (d < b.reach + 6 && (Math.abs(a) < b.arc || d < 12)) arenaStruck(b.dmg, b.x, b.y, b.by, b.eff);
}
function arenaTitle() {
  const top = Object.entries(arenaScore).sort((a, b) => b[1] - a[1]).map(([pid, n]) => `${nameOf(+pid)} ${n}`).join('  ·  ');
  return top || (Co.on && Object.values(Co.others).some(o => o.loc === 'arena') ? `First to ${ARENA_WIN} knockouts` : 'Waiting for an opponent');
}
function arenaIntent(x, y) { return y >= ARENA_H - 2 && (x === ARENA_DOOR || x === ARENA_DOOR + 1) ? { label: 'Go out', far: 1, run: () => travel('hall_arena') } : null; }
