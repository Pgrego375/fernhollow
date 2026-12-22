// The road behind the log: the car you can buy, and the race track it leads to.
const CAR_PRICE = 100000, LAPS = 3, PRIZE = 2000;
const ROAD_Y = 14, CAR_SPOT = { x: 9, y: 14 };      // in the grove: the road's top row, and where the car is parked
const onCar = (x, y) => x >= CAR_SPOT.x && x <= CAR_SPOT.x + 1 && y >= CAR_SPOT.y && y <= CAR_SPOT.y + 1;
const TRACK_W = 64, TRACK_H = 44, HALF = 32, PIT = [232, 296];
LOCS.race = { w: TRACK_W, h: TRACK_H, solid: new Uint8Array(TRACK_W * TRACK_H) };

// the middle of the road, as points a few pixels apart, going round once
const TRACK = (() => {
  const C = [[180, 600], [520, 612], [830, 590], [940, 480], [860, 370], [690, 362], [612, 270], [710, 184], [900, 160], [890, 72], [700, 66], [500, 84], [390, 170], [420, 300], [310, 390], [190, 320], [150, 190], [76, 170], [64, 420], [90, 560]], out = [];
  for (let i = 0; i < C.length; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(k => C[(i + k + C.length) % C.length]), n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 8);
    for (let j = 0; j < n; j++) { const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); out.push([f(0), f(1)]); }
  }
  let from = 0; out.forEach((p, i) => { if (Math.hypot(p[0] - 340, p[1] - 606) < Math.hypot(out[from][0] - 340, out[from][1] - 606)) from = i; });
  return [...out.slice(from), ...out.slice(0, from)];      // the start line is point 0
})();
const at = i => TRACK[((i % TRACK.length) + TRACK.length) % TRACK.length];
const heading = i => Math.atan2(at(i + 1)[1] - at(i)[1], at(i + 1)[0] - at(i)[0]);
const offRoad = (x, y) => !(x > PIT[0] && x < PIT[1] && y > 600) && !TRACK.some(([a, b]) => (a - x) ** 2 + (b - y) ** 2 < HALF * HALF);

const CAR = { a: 0, v: 0 };
const RACE = { phase: 'idle', t: 0, prog: 0, place: 1, time: 0, finished: [] };
const RIVALS = [{ n: 'Rusty', col: '#4d7ea8', speed: 132, lane: -14 }, { n: 'Juniper', col: '#6aa84f', speed: 147, lane: 12 }, { n: 'Blaze', col: '#8a5ab0', speed: 160, lane: 0 }];
const CAR_COLS = ['#d8443a', '#f0a53c', '#e86aa0', '#3fb6b0', '#e8e0d0', '#54506a'];

function gridSpot(n) { const i = -5 - (n >> 1) * 4, a = heading(i), lane = n % 2 ? 13 : -13; return { x: at(i)[0] - Math.sin(a) * lane, y: at(i)[1] + Math.cos(a) * lane, a }; }
function toGrid() { const s = gridSpot(Co.on ? Co.me : 0); P.x = s.x; P.y = s.y; CAR.a = s.a; CAR.v = 0; RACE.prog = -5 - ((Co.on ? Co.me : 0) >> 1) * 4; }
function enterRace() { RACE.phase = 'idle'; RACE.finished = []; toGrid(); }
function startRace(mine) {
  if (S.loc !== 'race' || RACE.phase === 'count' || RACE.phase === 'go') return;
  toGrid(); Object.assign(RACE, { phase: 'count', t: 3, time: 0, finished: [] }); Sound.play('ui'); if (mine && Co.on) Co.sendRace({ k: 'start' });
}
function raceAction() { if (RACE.phase === 'idle' || RACE.phase === 'done') startRace(true); }
const rivalDist = r => { const t = Math.max(0, RACE.time); return r.speed * (t - (1 - Math.exp(-t)) ) ; };      // they need a moment to get going too
const myDist = () => RACE.prog * 8;
function drive(dt) {
  let [ix, iy] = Input.axis(); const held = Math.hypot(ix, iy) > .2;
  if (RACE.phase === 'count') { CAR.v = 0; P.moving = false; }
  else {
    const rough = offRoad(P.x, P.y), top = rough ? 70 : 190;
    if (held) {      // steer towards where the keys or the stick point
      let turn = Math.atan2(iy, ix) - CAR.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      CAR.a += clamp(turn, -3.6 * dt, 3.6 * dt);
      CAR.v += (Math.abs(turn) > 2.3 ? -260 : 150) * dt;
    } else CAR.v -= 90 * dt;
    CAR.v = clamp(CAR.v, 0, Math.max(top, CAR.v - 260 * dt));
    P.x = clamp(P.x + Math.cos(CAR.a) * CAR.v * dt, 14, TRACK_W * 16 - 14); P.y = clamp(P.y + Math.sin(CAR.a) * CAR.v * dt, 14, TRACK_H * 16 - 8);
    P.moving = CAR.v > 5;
    if (rough && CAR.v > 40 && Math.random() < dt * 20) puff(P.x - Math.cos(CAR.a) * 10, P.y - Math.sin(CAR.a) * 10, ['#b98f5f', '#d8c49a'], 2);
  }
  if ((RACE.phase === 'idle' || RACE.phase === 'done') && P.y > TRACK_H * 16 - 20 && P.x > PIT[0] && P.x < PIT[1]) { CAR.v = 0; travel('grove_car'); }
}
function updateRace(dt) {
  if (S.loc !== 'race') return;
  if (RACE.phase === 'count') { const was = Math.ceil(RACE.t); RACE.t -= dt; if (RACE.t <= 0) { RACE.phase = 'go'; Sound.play('goal'); } else if (Math.ceil(RACE.t) !== was) Sound.play('ui'); return; }
  if (RACE.phase !== 'go' && RACE.phase !== 'done') return;
  RACE.time += dt;
  if (RACE.phase !== 'go') return;
  // only the stretch just ahead or behind counts, so cutting across the grass gains nothing
  let best = null, near = (HALF + 14) ** 2;
  for (let k = -6; k <= 14; k++) { const [a, b] = at(RACE.prog + k), d = (a - P.x) ** 2 + (b - P.y) ** 2; if (d < near) { near = d; best = k; } }
  if (best !== null) RACE.prog += best;
  RACE.place = 1 + RIVALS.filter(r => rivalDist(r) - 40 > myDist()).length;
  if (RACE.prog >= TRACK.length * LAPS) finishRace();
}
const clockTime = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
function finishRace() {
  RACE.phase = 'done'; const place = RACE.place, paid = place === 1 && S.hero.raceDay !== S.day;
  if (paid) { S.hero.raceDay = S.day; pay(PRIZE); }
  if (!S.hero.raceBest || RACE.time < S.hero.raceBest) S.hero.raceBest = Math.round(RACE.time * 10) / 10;
  Sound.play('goal'); UI.toast(`Finished ${['1st', '2nd', '3rd', '4th'][place - 1]} in ${clockTime(RACE.time)}.${paid ? ` You win ${PRIZE} gold.` : ''}`, 1);
  if (Co.on) Co.sendRace({ k: 'done', time: RACE.time });
}
function raceNews(m, who) { if (S.loc !== 'race') return; if (m.k === 'start') startRace(false); else UI.toast(`${who} finished in ${clockTime(m.time)}.`, 1); }
function raceTitle() {
  if (RACE.phase === 'count') return `${Math.ceil(RACE.t)}...`;
  if (RACE.phase === 'go') return `${RACE.time < 1 ? 'Go!  ' : ''}Lap ${clamp(Math.floor(RACE.prog / TRACK.length) + 1, 1, LAPS)} of ${LAPS}  ·  ${['1st', '2nd', '3rd', '4th'][RACE.place - 1]}  ·  ${clockTime(RACE.time)}`;
  return `${RACE.phase === 'done' ? 'Again' : 'Start'}: Space or tap${S.hero.raceBest ? `  ·  best ${clockTime(S.hero.raceBest)}` : ''}`;
}

// ---------- pictures ----------
const carArt = {};
function carSprite(col) {
  if (carArt[col]) return carArt[col];
  const c = makeCanvas(28, 16), g = c.getContext('2d'), R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  for (const x of [3, 19]) for (const y of [0, 13]) R(x, y, 6, 3, '#1f1a2c');
  R(1, 2, 26, 12, INK); R(2, 3, 24, 10, col); R(2, 3, 24, 2, 'rgba(255,255,255,.35)'); R(2, 11, 24, 2, 'rgba(0,0,0,.25)');
  R(8, 4, 11, 8, INK); R(9, 5, 9, 6, col); R(16, 5, 3, 6, '#bfe8f0'); R(8, 5, 2, 6, '#7aa9b5'); R(10, 7, 6, 2, '#ffffff');
  R(25, 4, 2, 2, '#fff1a0'); R(25, 10, 2, 2, '#fff1a0'); R(1, 4, 2, 2, '#ff5a4a'); R(1, 10, 2, 2, '#ff5a4a');
  return carArt[col] = c;
}
function drawCar(g, x, y, a, col) { g.save(); g.translate(Math.round(x), Math.round(y)); g.fillStyle = 'rgba(20,12,30,.3)'; g.beginPath(); g.ellipse(1, 3, 14, 9, a, 0, 6.283); g.fill(); g.rotate(a); g.drawImage(carSprite(col), -14, -8); g.restore(); }
let trackImg = null;
function paintTrack() {
  if (trackImg) return trackImg;
  const pw = TRACK_W * 16, ph = TRACK_H * 16, c = makeCanvas(pw, ph), g = c.getContext('2d'), gr = GRASS[0], r = rng(909);
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  rect(0, 0, pw, ph, gr[1]);
  for (let y = 0; y < ph; y += 2) for (let x = 0; x < pw; x += 2) { const n = noise(x / 34, y / 30, 71) * .65 + noise(x / 11, y / 9, 73) * .35; if (n < .4) rect(x, y, 2, 2, gr[0]); else if (n > .6) rect(x, y, 2, 2, gr[2]); }
  meadow(g, pw, ph, 0, () => true, 909);
  const line = (w, col, dash) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash(dash || []); g.beginPath(); TRACK.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke(); g.setLineDash([]); };
  rect(PIT[0] + 6, 610, PIT[1] - PIT[0] - 12, ph - 610, '#6a6478');
  line(HALF * 2 + 12, '#f2eee4'); line(HALF * 2 + 12, '#d8443a', [12, 12]); line(HALF * 2, '#5c566b'); line(HALF * 2 - 10, '#645e74'); line(2, '#f5d96a', [10, 14]);
  const sa = heading(0); g.save(); g.translate(...at(0)); g.rotate(sa); for (let i = -HALF; i < HALF; i += 8) for (let j = 0; j < 2; j++) rect(j * 8 - 8, i, 8, 8, ((i + HALF) / 8 + j) % 2 ? '#1f1a2c' : '#f2eee4'); g.restore();
  const trees = [];
  for (let y = 30; y < ph; y += 34) for (let x = 10; x < pw; x += 34) { const tx = x + (r() * 20 | 0) - 10, ty = y + (r() * 16 | 0) - 8, keep = r();
    if (keep < .3 && !TRACK.some(([a, b]) => (a - tx) ** 2 + (b - ty + 8) ** 2 < 70 * 70) && !(tx > PIT[0] - 30 && tx < PIT[1] + 30 && ty > 600)) trees.push([tx, ty, r() * 9 | 0]); }
  for (const [x, y, v] of trees.sort((a, b) => a[1] - b[1])) { const im = v < 3 ? ART.pine[v] : ART.oak[v - 3]; g.drawImage(im, x - (im.width >> 1), y - im.height + 8); }
  return trackImg = c;
}
function drawRacers(g, add, labels) {
  if (RACE.phase !== 'idle') for (const r of RIVALS) {
    const d = rivalDist(r) / 8 - 5, i = Math.floor(d), t = d - i, a = heading(i), x = at(i)[0] + (at(i + 1)[0] - at(i)[0]) * t - Math.sin(a) * r.lane, y = at(i)[1] + (at(i + 1)[1] - at(i)[1]) * t + Math.cos(a) * r.lane;
    add(y, () => drawCar(g, x, y, a, r.col)); labels.push({ x, y: y - 10, text: r.n });
  }
  add(P.y + .5, () => drawCar(g, P.x, P.y, CAR.a, CAR_COLS[(Co.on ? Co.me : 0) % CAR_COLS.length]));
}
