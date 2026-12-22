// Input, saving, the title screen and the main loop.
let title = true;

const Input = (() => {
  const keys = new Set(); let sx = 0, sy = 0; const o = { hold: false, pointer: false, touch: false, axis() { let x = sx, y = sy; if (keys.has('l')) x -= 1; if (keys.has('r')) x += 1; if (keys.has('u')) y -= 1; if (keys.has('d')) y += 1; return [x, y]; }, release() { keys.clear(); o.hold = false; o.pointer = false; endStick(); } };
  const MAP = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd' };
  const busy = () => UI.isOpen || title;
  addEventListener('keydown', e => {
    Sound.start(); if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) { if (e.key === 'Escape') UI.close(); return; }
    if (e.key === 'Escape') { if (MOVING && !UI.isOpen) { MOVING = null; return; } if (DECOR.on && !UI.isOpen) { stopDecor(); return; } if (UI.isOpen) { if (UI.view === 'ask' || !['letter'].includes(UI.view)) UI.close(); } else if (!title) UI.open('menu'); return; }
    if (e.key === '*' && !title && !DECOR.on && !(Co.on && !Co.host)) { e.preventDefault(); if (UI.view === 'dev') UI.close(); else if (!UI.isOpen) UI.dev(); return; }
    if (DECOR.on) { if (e.key === 'Enter') stopDecor(); if (e.key === 'Delete' || e.key === 'Backspace') decorStore(); return; }
    if (busy()) { if (!title && UI.view === 'menu' && ['KeyB', 'KeyJ'].includes(e.code)) UI.close(); return; }
    if (e.code === 'Tab' || e.code === 'KeyB' || e.code === 'KeyI') { e.preventDefault(); UI.open('menu', 'bag'); return; }
    if (e.code === 'KeyJ') { UI.open('menu', 'journal'); return; }
    if (MAP[e.code]) { keys.add(MAP[e.code]); e.preventDefault(); }
    if (/^Digit[1-8]$/.test(e.code)) UI.select(+e.code[5] - 1);
    if (!e.repeat && !paused) { if (e.key === 'Shift') dash(); if (e.code === 'KeyQ') slam(); if (e.code === 'KeyR') bolt(); }
    if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); if (!e.repeat) { o.hold = true; if (!paused) act(); } }
  });
  addEventListener('keyup', e => { if (MAP[e.code]) keys.delete(MAP[e.code]); if (e.code === 'Space' || e.code === 'KeyE') o.hold = false; });
  addEventListener('blur', () => o.release());
  addEventListener('wheel', e => { if (!busy() && S && !DECOR.on) UI.select((S.sel + (e.deltaY > 0 ? 1 : HOTBAR - 1)) % HOTBAR); }, { passive: true });
  addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
  // Canvas: a tap acts or walks there, a drag is a joystick.
  const stick = $('stick'), knob = stick.firstElementChild, world = e => [e.clientX / view.css + Math.round(cam.x), e.clientY / view.css + Math.round(cam.y)];
  let drag = null;
  function endStick() { sx = sy = 0; drag = null; knob.style.translate = ''; stick.style.cssText = ''; }
  const useTouch = t => { if (t !== o.touch) { o.touch = t; document.body.classList.toggle('touch', t); UI.resetHud(); if (S) UI.hud(); } };
  if (matchMedia('(pointer: coarse)').matches) useTouch(true);
  addEventListener('pointerdown', e => { Sound.start(); if (e.pointerType === 'touch') useTouch(true); else if (e.pointerType === 'mouse') useTouch(false); }, true);
  cv.addEventListener('pointerdown', e => {
    if (DECOR.on && !UI.isOpen) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {} decorDown(...world(e)); return; }
    if (busy() || paused) return; e.preventDefault(); if (FISHING) { o.hold = true; o.pointer = true; try { cv.setPointerCapture(e.pointerId); } catch {} if (FISHING.st !== 'reel') fishAction(); drag = { id: e.pointerId, fish: 1 }; return; }
    if (e.pointerType === 'touch' || e.pointerType === 'pen') { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; try { cv.setPointerCapture(e.pointerId); } catch {} } else if (e.button === 0) tapWorld(...world(e));
  });
  cv.addEventListener('pointermove', e => {
    if (DECOR.on) { decorMove(...world(e)); return; }
    if (e.pointerType === 'mouse') { mouseAt = world(e); const [x, y] = world(e); mouseTile = [Math.floor(x / 16), Math.floor(y / 16)]; }
    if (!drag || drag.id !== e.pointerId || drag.fish) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, d = Math.hypot(dx, dy);
    if (!drag.on && d > 9) { drag.on = true; const r = 52; stick.style.cssText = `left:${drag.x - r}px;top:${drag.y - r}px;bottom:auto`; }
    if (drag.on) { const m = Math.min(1, d / 40); sx = d ? dx / d * m : 0; sy = d ? dy / d * m : 0; knob.style.translate = `${sx * 40}px ${sy * 40}px`; if (m < .25) sx = sy = 0; }
  });
  const up = e => { if (DECOR.on) { decorUp(); return; } if (!drag || drag.id !== e.pointerId) return; const d = drag; o.hold = o.pointer ? false : o.hold; o.pointer = false; endStick(); if (!d.fish && !d.on && e.type === 'pointerup' && !busy() && !paused) tapWorld(...world(e)); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { mouseTile = mouseAt = null; });
  const a = $('act'); a.addEventListener('pointerdown', e => { e.preventDefault(); if (paused) return; try { a.setPointerCapture(e.pointerId); } catch {} o.hold = true; act(); });
  for (const t of ['pointerup', 'pointercancel']) a.addEventListener(t, () => { o.hold = false; });
  a.addEventListener('click', e => { if (e.detail === 0 && !paused) act(); });
  $('decorBtn').addEventListener('click', () => { if (!paused) startDecor(); }); $('menuBtn').addEventListener('click', () => { if (!paused) UI.open('menu'); }); $('status').addEventListener('click', () => { if (!paused) UI.open('menu', 'cal'); }); $('goal').addEventListener('click', () => { if (!paused) UI.open('menu', 'journal'); });
  return o;
})();

// Saves go to this browser, and to the owner's private online storage when the page is hosted where that exists.
const Save = (() => {
  const KEY = 'fernhollow-save', SHARED = 'fernhollow-shared-save'; let doc = null, cloudOK = false, localOK = true, busy = false, queued = null, lastCloud = 0;
  const readLocal = k => { try { return JSON.parse(localStorage.getItem(k || KEY)); } catch { return null; } };
  const readShared = () => readLocal(SHARED);
  function write(now) {
    if (!S || title) return; if (Co.on && !Co.host) { Co.saveMine(); return; } const shared = S.players > 1; S.x = P.x; S.y = P.y; S.dir = P.dir; S.at = Date.now(); const text = JSON.stringify(S, (k, v) => k === 'shake' ? undefined : v);
    try { localStorage.setItem(shared ? SHARED : KEY, text); localOK = true; } catch { localOK = false; }
    if (!shared && cloudOK && (now || Date.now() - lastCloud > 90000)) push(text, S.at);
  }
  async function push(json, at) { if (busy) { queued = [json, at]; return; } busy = true; lastCloud = Date.now(); try { await doc.set({ json, at }); } catch { } busy = false; if (queued) { const q = queued; queued = null; push(...q); } }
  async function connect(onNewer) {
    try {
      if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
      doc = db.doc(`data/users/${id}/farm`); const snap = await doc.get(); if (!snap.exists && snap.metadata?.fromCache) return;
      const d = snap.exists ? snap.data() : null; let far = null; try { far = d && JSON.parse(d.json); } catch { } const here = title ? readLocal() : S;
      if (far?.v && (!here || far.at > here.at + 5000) ) onNewer(far, () => { cloudOK = true; }); else cloudOK = true;
    } catch { }
  }
  return { write, readLocal, readShared, connect, status: () => cloudOK ? 'Your farm saves by itself, every night and every few seconds. It is also stored with your account, so you can carry on from another device.' : localOK ? 'Your farm saves by itself in this browser, every night and every few seconds.' : 'This browser is blocking storage, so your farm will be lost when you close the page.' };
})();

let cloudSave = null, cloudReady = null, cloudShown = false;
function toTitle() {
  if (Co.on) Co.leave();
  title = true; paused = true; S = null; foes = []; DECOR.on = false; $('hud').hidden = true; $('title').hidden = false; P.path = null; FISHING = null; fx = []; pops = [];
  demo(); titleButtons();
}
function demo() {      // the scene behind the title
  setCrew(1); S = newState({ name: '', farm: '', look: PEOPLE.pim.look }); rebuildHouse(); S.time = 1040; S.x = 11.5 * 16; S.built = { coop: true, barn: true }; S.trough = 5; S.weather = 'sun';
  S.animals = [['cow', 26], ['sheep', 31], ['chicken', 23], ['chicken', 25]].map(([type]) => ({ type, name: '', love: 50 }));
  const ids = ['radish', 'strawberry', 'potato', 'corn', 'sunflower', 'pumpkin']; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = 5 + i, y = 12 + j; delete S.obj[K(x, y)]; S.soil[K(x, y)] = { w: j % 2, c: { id: ids[j], a: i < 5 ? 9 : 3 } }; }
  seasonShown = 0; buildSeason(0); paintGround(0); critters = []; spawnCritters(); spawnPeople(); P.sprites = personSprites(S.look); P.x = 14 * 16; P.y = 13 * 16; ART.icons = {}; snapCamera();
}
function titleButtons() {
  const s = cloudSave || Save.readLocal(), b = []; cloudShown = !!cloudSave;
  const join = new URLSearchParams(location.search).get('join');
  const tag = document.getElementById('version'); if (tag) tag.textContent = `Version ${Co.VERSION}`;
  if (join && Co.available()) b.push(btn(`Join farm ${join.toUpperCase().slice(0, 5)}`, () => UI.join(join), 'red'));
  if (s?.v) b.push(btn(`Continue ${s.farm}`, () => load(s), b.length ? '' : 'red')); b.push(btn('New farm', () => s?.v ? UI.ask(`Starting over replaces ${s.farm} once you play. Is that all right?`, [['Start a new farm', () => UI.create()], ['Keep it']]) : UI.create(), s?.v || b.length ? 'alt' : 'red'));
  if (Co.available()) b.push(btn('Play with friends', () => UI.together()));
  $('titleBtns').replaceChildren(...b);
}
function begin() {
  title = false; ensureDelve(S); setCrew(S.players || 1); laySolidsHall(); if (isDungeon(S.loc) || S.loc === 'hall' || S.loc === 'arena' || S.loc === 'race' || S.loc === 'island') { S.loc = 'out'; S.x = CAVE_AT[0] * 16 + 8; S.y = 3 * 16 + 12; } rebuildHouse(); paused = false; $('title').hidden = true; $('hud').hidden = false; critters = []; spawnCritters(); spawnPeople(); fx = []; P.tool = null; P.path = null; FISHING = null; ART.icons = {}; P.sprites = personSprites(S.look); P.x = S.x; P.y = S.y; P.dir = S.dir; showSeason(); if (solidAt(Math.floor(P.x / 16), Math.floor((P.y - 1) / 16))) { P.x = DOOR_X * 16 + 8; P.y = (houseDims().h - 2) * 16 + 11; if (S.loc === 'out') { P.x = 11.5 * 16; P.y = 9.8 * 16; } } snapCamera(); UI.resetHud(); UI.hud(); if (cloudReady) { cloudReady(); cloudReady = null; } cloudSave = null; }
// A shared farm: a new one, or the one saved on this device. Both go through the lobby.
function hostNew(o, players) {
  setCrew(players); S = newState(o); S.players = players; S.crew = {}; applyLayout(); scatter(); newJob(); clearPlot(); clearFootprints(); furnishWing(); rebuildHouse(); S.energy = S.maxEnergy; Co.openLobby(S);
}
function clearPlot() { const b = BUILDINGS[0]; for (let y = b.y - b.dy + 1; y <= b.y; y++) for (let x = b.x; x < b.x + b.w; x++) { delete S.obj[K(x, y)]; delete S.soil[K(x, y)]; } }
function hostSaved() { const s = Save.readShared(); if (!s?.v) return; setCrew(s.players); S = migrate(s); S.begun = 1; if (isDungeon(S.loc) || S.loc === 'hall' || S.loc === 'arena' || S.loc === 'race' || S.loc === 'island') { S.loc = 'out'; S.x = CAVE_AT[0] * 16 + 8; S.y = 3 * 16 + 12; } Co.openLobby(S); }
function startNew(o) {
  UI.fade(() => {
    // A farm from another device can turn up while this one is being created: ask before replacing it.
    const far = !cloudShown && cloudSave, ok = cloudReady; if (far) cloudReady = null;
    S = newState(o); applyLayout(); scatter(); newJob(); clearFootprints(); begin(); S.energy = S.maxEnergy; if (far) return UI.ask(`Your account already has a farm, ${far.farm}. Which one do you want?`, [[`Continue ${far.farm}`, () => { ok(); load(far); }], ['Replace it with the new one', () => { ok(); Save.write(true); UI.letter(); }]]);
    Save.write(true); UI.letter();
  });
}
function load(s) { Sound.start(); UI.fade(() => { S = migrate(s); begin(); if (S.isNew) { delete S.isNew; UI.open('news'); } }); }

function boot(hot) {
  buildStatic(); buildCaveArt(); resize(); demo(); titleButtons();
  addEventListener('resize', resize); if (document.fonts?.ready) document.fonts.ready.then(() => UI.resetHud());
  if (hot?.playing) { const s = Save.readLocal() || hot.save; if (s?.v) { S = migrate(s); begin(); if (S.isNew) { delete S.isNew; UI.open('news'); } } }
  Save.connect((far, ok) => { if (title) { cloudSave = far; cloudReady = ok; if (!UI.isOpen) titleButtons(); else { const t = setInterval(() => { if (!title) clearInterval(t); else if (!UI.isOpen) { clearInterval(t); titleButtons(); } }, 500); } } else UI.ask(`There is a newer save of ${far.farm} from another device. Which one do you want?`, [['Use the newer one', () => { ok(); load(far); }], ['Keep playing this one', ok]]); });
  setInterval(() => { if (!paused || Co.on) Save.write(); }, 8000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { Input.release(); Save.write(true); } }); addEventListener('pagehide', e => { Save.write(true); if (!e.persisted) Co.leave(); });
  let last = performance.now(); const frame = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; if (!window.STOP) { if (!document.hidden) update(dt); render(); } requestAnimationFrame(frame); }; requestAnimationFrame(frame);
}
const hotApi = window.claude?.hot; hotApi?.snapshot?.(() => { Save.write(true); return { playing: !title, save: title ? null : S }; });
if (hotApi?.ready) hotApi.ready(boot); else boot(hotApi?.data || {});
