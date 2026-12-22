// Playing together. One player hosts and keeps the farm; friends connect straight to them,
// or through a relay (relay.js) when their networks will not allow that.
// Everyone runs the game themselves. Ten times a second each one sends what they changed on the
// shared farm, and the host passes it on. The host also runs the clock, the animals and the night.
const Co = (() => {
  const VERSION = 18;      // bump with every release, together with the ?v= numbers in index.html
  const C = { VERSION, on: false, host: false, started: false, me: 0, max: 1, code: '', players: {}, sleeping: false };
  const PERSONAL = ['hero', 'bag', 'sel', 'tools', 'energy', 'maxEnergy', 'hp', 'water', 'loc', 'x', 'y', 'dir', 'name', 'look'];
  const HOSTS = ['day', 'time', 'weather', 'tomorrow'];                 // only the host changes these
  const OWN = new Set([...PERSONAL, ...HOSTS, 'at', 'crew', 'players', 'code', 'farm', 'v', 'isNew']);
  C.PERSONAL = PERSONAL;
  C.available = () => !window.claude?.use && !!window.WebSocket && !!window.crypto?.subtle;
  const pick = (o, keys) => Object.fromEntries(keys.map(k => [k, o[k]]));
  const clone = v => JSON.parse(JSON.stringify(v, (k, x) => k === 'shake' ? undefined : x));

  // ---------- the connection ----------
  let peer = null, up = null, links = new Map();      // up: a guest's line to the host; links: the host's lines to guests
  function options() {
    const b = new URLSearchParams(location.search).get('broker');       // a local broker, for testing only
    if (b && ['localhost', '127.0.0.1'].includes(location.hostname)) { const [host, port] = b.split(':'); return { host, port: +port, path: '/', secure: false, config: { iceServers: [] } }; }
    // Only address finders here. The library's own relay servers no longer answer, so relaying is done by relay.js.
    return { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], sdpSemantics: 'unified-plan' } };
  }
  const noDirect = () => ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('nodirect');   // for testing the relay
  const newPeer = (id) => { try { return window.Peer && window.RTCPeerConnection ? id ? new Peer(id, options()) : new Peer(options()) : null; } catch { return null; } };
  let relay = null, ticket = 0;      // ticket: which hosting or joining attempt the timers belong to
  const peerId = code => 'fernhollow-farm-' + code.toLowerCase();
  const newCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('');
  const myKey = () => { let k; try { k = localStorage.getItem('fernhollow-player'); if (!k) localStorage.setItem('fernhollow-player', k = Math.random().toString(36).slice(2, 10)); } catch { k = Math.random().toString(36).slice(2, 10); } return k; };
  const send = (c, m) => { try { if (c?.open) c.send(JSON.stringify(m, (k, x) => k === 'shake' ? undefined : x)); } catch { } };
  const toHost = m => send(up, m);
  const toAll = (m, not) => { for (const [pid, c] of links) if (pid !== not) send(c, m); };

  C.leave = () => {
    C.on = C.started = C.sleeping = false; C.players = {}; ticket++; const p = peer, r = relay; peer = up = relay = null; links = new Map(); try { (r?.close || r?.stop)?.(); } catch { } try { p?.destroy(); } catch { }
  };

  // ---------- hosting ----------
  C.openLobby = (farm, tries = 0) => {       // farm: a new or saved shared farm, already in S
    const code = farm.code || newCode(); farm.code = code; farm.crew ||= {};
    C.leave(); Object.assign(C, { on: true, host: true, me: 0, max: farm.players, code, ready: false });
    C.players[0] = { name: farm.name, look: farm.look };
    lobby();
    const mine = ticket, accept = c => {
      let pid = null;
      c.on('data', raw => { const m = JSON.parse(raw); if (m.t === 'hello') pid = welcome(c, m); else if (pid !== null && links.get(pid) === c) hostGets(pid, m); });
      const gone = () => { if (pid === null || links.get(pid) !== c) return; links.delete(pid); const n = C.players[pid]?.name; delete C.players[pid]; delete others[pid]; if (C.started) { UI.toast(`${n} has left the farm.`); Save.write(true); allAsleep(); } else lobby(); tellPlayers(); };
      c.on('close', gone); c.on('error', gone);
    };
    let matched = false, taken = false;
    const ready = () => { if (mine !== ticket) return; const was = C.ready; C.ready = matched || !!relay?.up; C.relays = relay?.count; if (!was || C.ready) lobby(); };
    relay = Relay.host(code, accept, ready);
    peer = newPeer(peerId(code));
    peer?.on('open', () => { matched = true; ready(); });
    peer?.on('error', e => {
      if (e.type !== 'unavailable-id' || matched || mine !== ticket) return;
      taken = true;
      if (tries < 5) setTimeout(() => { if (mine === ticket) C.openLobby(farm, tries + 1); }, 2500);
    });
    peer?.on('disconnected', () => { try { peer?.reconnect(); } catch { } });
    peer?.on('connection', accept);
    setTimeout(() => { if (mine === ticket && !C.ready && !taken) fail('Could not get online: neither the meeting server nor the backup relay answered. Check your internet connection, or try another network.'); }, 15000);
  };
  function welcome(c, m) {
    let key = m.key; while (S.crew[key] && links.has(S.crew[key].slot)) key += '+';
    let r = S.crew[key];
    const taken = new Set([0, ...links.keys()]);
    if (taken.size >= C.max) { send(c, { t: 'no', why: `That farm is full. It was set up for ${C.max} players.` }); return null; }
    if (!r) {      // a new face: keep a seat for them
      const used = new Set(Object.values(S.crew).map(q => q.slot)); let slot = 1; while (used.has(slot) && slot < C.max) slot++;
      if (slot >= C.max) { const [old, q] = Object.entries(S.crew).find(([, q]) => !links.has(q.slot)) || []; if (old) { slot = q.slot; delete S.crew[old]; } }
      const fresh = newState({ name: m.name, farm: S.farm, look: m.look });
      Object.assign(fresh, { loc: 'out', x: (BUILDINGS[0].door - .5 + slot) * 16, y: (BUILDINGS[0].y + 1.8) * 16 });
      r = S.crew[key] = { slot, mine: pick(fresh, PERSONAL) };
    } else Object.assign(r.mine, { name: m.name, look: m.look });
    ensureDelve(r.mine);      // farms from before levels existed
    const pid = r.slot; r.key = key; links.set(pid, c); C.players[pid] = { name: r.mine.name, look: r.mine.look };
    flush();
    send(c, { t: 'welcome', ver: VERSION, pid, max: C.max, code: C.code, started: C.started, world: worldOf(), mine: r.mine });
    if (C.started) UI.toast(`${r.mine.name} has joined the farm.`, 1); else lobby();
    tellPlayers(); return pid;
  }
  const crewOf = pid => Object.values(S.crew).find(r => r.slot === pid);
  const tellPlayers = () => { toAll({ t: 'players', players: C.players }); if (!C.started) lobby(); };
  function hostGets(pid, m) {
    if (m.t === 'ops') { apply(m.ops); toAll({ t: 'ops', ops: m.ops }, pid); send(links.get(pid), { t: 'ops', ops: m.ops.filter(o => o[0] !== '+') }); if (C.started) checkGoal(); }   // the sender hears its own values back, so all copies end up in the same order
    else if (m.t === 'pos') seen(pid, m.p);
    else if (m.t === 'mine') { const r = crewOf(pid); if (r) r.mine = m.mine; if (C.players[pid] && JSON.stringify(C.players[pid].look) !== JSON.stringify(m.mine.look)) { C.players[pid].look = m.mine.look; tellPlayers(); } }
    else if (m.t === 'sleep') { if (C.players[pid]) { C.players[pid].asleep = m.v; if (m.v) UI.toast(`${C.players[pid].name} has gone to bed.`); tellPlayers(); redrawWait(); allAsleep(); } }
    else if (m.t === 'claim') { if (goalNow()?.id === m.id) award(); }
    else if (m.t === 'foes') { toAll(m, pid); foesFrom(m); }
    else if (m.t === 'xp') { toAll(m, pid); if (S.loc === m.loc && m.not !== C.me) gainXp(m.n); }
    else if (m.t === 'hit') { if (m.to === 0) remoteHit(m, pid); else send(links.get(m.to), { ...m, from: pid }); }
    else if (m.t === 'shot') { toAll(m, pid); shotFrom(m); }
    else if (m.t === 'blow') { toAll(m, pid); if (inArena()) arenaBlow(m.b); }
    else if (m.t === 'ko') { toAll(m); arenaKo(m.who, m.by); }
    else if (m.t === 'race') { toAll(m, pid); raceNews(m.r, m.who); }
    else if (m.t === 'loot') { if (m.to === 0) foeLoot(m.type); else send(links.get(m.to), m); }
  }
  C.start = () => {
    C.started = true; flush();
    for (const [pid, c] of links) send(c, { t: 'start', world: worldOf(), mine: crewOf(pid).mine });
    UI.close(); enter();
  };
  function enter() {
    const fresh = !S.begun; S.begun = 1; const farm = S;
    UI.fade(() => { S = farm; begin(); base = flatten(); if (C.host) Save.write(true); if (fresh && C.host) UI.letter(); });
  }

  // ---------- joining ----------
  C.join = (code, me) => {
    C.leave(); Object.assign(C, { on: true, host: false, code: code.toUpperCase(), joining: true, step: 'Knocking on the farm gate...' }); lobby();
    const mine = ticket, live = () => mine === ticket && C.joining;
    let answered = false, met = false, tried = false;
    const use = line => {      // whichever road opens first is the one we take
      if (up || !live()) return false;
      up = line; C.step = 'Found the farm. Bringing it over...'; lobby();
      line.on('data', raw => { answered = true; guestGets(JSON.parse(raw)); });
      line.on('close', () => { if (mine !== ticket || up !== line) return; fail(C.joining ? 'The line to the farm dropped while joining. Please try again.' : 'Lost the line to the host. What you did is saved with them. Join again with the same code.'); });
      toHost({ t: 'hello', key: myKey(), name: me.name, look: me.look });
      return true;
    };
    const longWay = () => {
      if (tried || up || !live()) return; tried = true;
      C.step = 'No direct road. Trying the long way round...'; lobby();
      relay = Relay.join(C.code, line => { if (use(line)) { const p = peer; peer = null; try { p?.destroy(); } catch { } } else line.close(); });
    };
    peer = noDirect() ? null : newPeer();
    peer?.on('error', () => { if (live()) longWay(); });
    peer?.on('open', () => {
      met = true;
      const c = peer.connect(peerId(C.code), { reliable: true });
      c.on('open', () => { if (use(c)) { const r = relay; relay = null; r?.stop(); } });
      c.on('error', () => longWay());
    });
    setTimeout(longWay, peer ? 7000 : 0);
    setTimeout(() => {
      if (!live()) return;
      fail(answered ? 'The farm answered but never finished loading. Please try again.'
        : up ? 'Found the farm, but it did not answer. Ask the host to keep the game open on screen, then try again.'
        : relay?.reached ? `No farm answered to the code ${C.code} (version ${VERSION}, backup relays ${relay.count}). Check that the host's title screen also says version ${VERSION}, that their lobby shows this code, and that it stays open on screen.`
        : met ? `No direct road to the farm, and your network would not let the backup relays through either (version ${VERSION}). Try another network, such as mobile data.`
        : 'Could not get online: neither the meeting server nor the backup relay answered. Check your internet connection, or try another network.');
    }, 30000);
  };
  function guestGets(m) {
    if (m.t === 'no') fail(m.why);
    else if (m.t === 'welcome') { if (m.ver !== VERSION) return fail(`The host is on ${m.ver > VERSION ? 'a newer' : 'an older'} version of the game. You have version ${VERSION}. Both reload the page, check the number on the title screen matches, then host and join again.`); C.joining = false; Object.assign(C, { me: m.pid, max: m.max }); guestState(m); if (m.started) { C.started = true; UI.close(); enter(); } else lobby(); }
    else if (m.t === 'start') { guestState(m); C.started = true; UI.close(); enter(); }
    else if (m.t === 'players') { C.players = m.players; if (!C.started) lobby(); redrawWait(); }
    else if (!S) return;
    else if (m.t === 'ops') apply(m.ops);
    else if (m.t === 'who') { for (const pid in m.p) if (+pid !== C.me) seen(+pid, m.p[pid]); for (const pid in others) if (!(pid in m.p)) delete others[pid]; }
    else if (m.t === 'clock') Object.assign(S, pick(m, HOSTS));
    else if (m.t === 'crit') { moving(npcs, m.n); moving(critters, m.c); }
    else if (m.t === 'morning') { flush(); Object.assign(S, m.world); C.sleeping = false; base = flatten(); if (C.started && !title) UI.fade(() => morningMe(m.night, m.late), 700); }
    else if (m.t === 'foes') foesFrom(m);
    else if (m.t === 'xp') { if (S.loc === m.loc && m.not !== C.me) gainXp(m.n); }
    else if (m.t === 'hit') remoteHit(m, m.from);
    else if (m.t === 'loot') foeLoot(m.type);
    else if (m.t === 'shot') shotFrom(m);
    else if (m.t === 'blow') { if (inArena()) arenaBlow(m.b); }
    else if (m.t === 'ko') arenaKo(m.who, m.by);
    else if (m.t === 'race') raceNews(m.r, m.who);
  }
  const worldOf = () => { const w = {}; for (const k in S) if (!OWN.has(k)) w[k] = S[k]; return clone({ ...w, ...pick(S, [...HOSTS, 'farm', 'players', 'code', 'v']) }); };
  function guestState(m) { S = { ...clone(m.world), ...clone(m.mine), begun: 1 }; base = flatten(); }
  function fail(why) {
    const playing = C.started; C.leave(); if (playing) toTitle(); else UI.close();
    UI.ask(why, [['All right']]);
  }

  // ---------- the shared farm ----------
  // The farm is flattened into one long list of small entries, so that two players changing
  // different things never overwrite each other. Counts are sent as "add this much".
  let base = {};
  const isCount = p => p === 'gold' || p === 'trough' || /^(stats|found|ship)\||^home\|stored\||^people\|[^|]+\|pts$/.test(p);
  function flatten() {
    const out = {}, put = (p, v) => { out[p] = isCount(p) ? v : JSON.stringify(v, (k, x) => k === 'shake' ? undefined : x); };
    for (const k in S) {
      if (OWN.has(k) || k === 'begun') continue; const v = S[k];
      if (['soil', 'obj', 'grove', 'hall', 'built', 'animals', 'chest', 'stats', 'found'].includes(k)) for (const q in v) put(k + '|' + q, v[q]);
      else if (k === 'people') for (const id in v) for (const f in v[id]) put(`people|${id}|${f}`, v[id][f]);
      else if (k === 'ship') for (const [id, n] of v) out['ship|' + id] = (out['ship|' + id] || 0) + n;
      else if (k === 'done') for (const id of v) put('done|' + id, 1);
      else if (isDungeon(k)) { put(k + '|day', v.day); put(k + '|brood', v.brood); for (const n of v.dead) put(`${k}|dead|${v.day}|${n}`, 1); for (const q in v.obj) put(k + '|obj|' + q, v.obj[q]); }
      else if (k === 'delve') { for (const g in v) if (typeof v[g] === 'object') { for (const q in v[g]) put(`delve|${g}|${q}`, v[g][q]); } else put('delve|' + g, v[g]); }
      else if (k === 'home') { for (const f in v) if (f !== 'stored') put('home|' + f, v[f]); for (const id in v.stored) put('home|stored|' + id, v.stored[id]); }
      else put(k, v);
    }
    return out;
  }
  function diff() {
    const now = flatten(), ops = [];
    for (const p in now) if (now[p] !== base[p]) ops.push(isCount(p) ? ['+', p, now[p] - (base[p] || 0)] : ['=', p, now[p]]);
    for (const p in base) if (!(p in now)) { if (isCount(p)) { if (base[p]) ops.push(['+', p, -base[p]]); } else if (!/^(done\||cave\d?\|dead\|)/.test(p)) ops.push(['-', p]); }
    base = now; return ops.filter(o => o[0] !== '+' || o[2]);
  }
  function flush() {
    if (!S || !C.on || (!C.started && !C.host)) return; const ops = diff(); if (!ops.length) return;
    if (C.host) toAll({ t: 'ops', ops }); else toHost({ t: 'ops', ops });
  }
  function write(op, p, v) {
    const k = p.split('|');
    if (k[0] === 'ship') { let q = S.ship.find(s => s[0] === k[1]); if (!q) S.ship.push(q = [k[1], 0]); q[1] += v; if (q[1] <= 0) S.ship.splice(S.ship.indexOf(q), 1); return; }
    if (k[0] === 'done') { if (op === '=' && !S.done.includes(k[1])) { S.done.push(k[1]); const g = GOALS.find(g => g.id === k[1]); if (g && C.started) UI.toast(`Goal done: ${g.t}.`, 1); } return; }
    if (isDungeon(k[0]) && k[1] === 'dead') { const F = S[k[0]]; if (+k[2] === F.day && !F.dead.includes(+k[3])) F.dead.push(+k[3]); return; }
    let o = S; while (k.length > 1) o = o[k.shift()] ||= {}; const last = k[0];
    if (op === '+') o[last] = (o[last] || 0) + v;
    else if (op === '-') delete o[last];
    else {
      const nv = JSON.parse(v), cur = o[last];
      if (cur && nv && typeof cur === 'object' && !Array.isArray(cur)) { for (const q in cur) if (!(q in nv)) delete cur[q]; Object.assign(cur, nv); } else o[last] = nv;
    }
  }
  function apply(ops) {
    if (S && !S.key && ops.some(o => o[1] === 'key' && o[2] === '1') && C.started) UI.toast('The key to the quarry gate has been found.', 1);
    if (!ops.length || !S) return;
    flush();               // send my own changes first, so they are not mistaken for theirs
    let house = false, herd = false;
    for (const [op, p, v] of ops) {
      const [floor, what] = p.split('|'); if (isDungeon(floor) && what === 'day' && op === '=' && JSON.parse(v) !== S[floor].day) { S[floor].dead = []; S[floor].obj = {}; }
      write(op, p, v); if (p.startsWith('home|')) house = true; if (p.startsWith('animals|')) herd = true;
    }
    base = flatten();
    if (ops.some(o => /^delve\|(cracked|broken|beaten)/.test(o[1]))) refreshGates();
    if (!C.started || title) return;
    for (const [op, p] of ops) if (op === '=' && p.startsWith('delve|beaten|')) abilityNews(p.slice(13));
    if (house) { if (DECOR.on) { DECOR.sel = DECOR.drag = null; } rebuildHouse(); if (DECOR.on) UI.decor(); }
    if (herd) spawnCritters();
    UI.dirty(); UI.hud(); UI.refresh();
  }

  // ---------- the clock, sleeping and goals ----------
  function award() { const g = goalNow(); if (!g) return; S.done.push(g.id); S.gold += g.pay; UI.toast(`Goal done: ${g.t}. You all earned ${g.pay} gold.`, 1); Sound.play('goal'); UI.dirty(); }
  let claimed = '';
  C.claim = id => { if (claimed !== id) { claimed = id; flush(); toHost({ t: 'claim', id }); } };
  C.asleep = () => Object.values(C.players).filter(p => p.asleep).length;
  C.count = () => Object.keys(C.players).length;
  C.sleep = v => {
    if (C.sleeping === v) return; C.sleeping = v; C.players[C.me] && (C.players[C.me].asleep = v); flush();
    if (v) { Sound.play('door'); UI.waiting(); }
    if (C.host) { tellPlayers(); allAsleep(); } else toHost({ t: 'sleep', v });
  };
  const redrawWait = () => { if (UI.view === 'waiting') UI.waiting(); };
  function allAsleep() { if (C.host && C.started && Object.values(C.players).every(p => p.asleep)) night(false); }
  let nightNow = false;
  function night(late) {
    if (nightNow) return; nightNow = true;
    flush();
    const result = nightWorld(late ? 'late' : false);
    C.sleeping = false; for (const p of Object.values(C.players)) p.asleep = false;
    for (const r of Object.values(S.crew)) if (!links.has(r.slot)) Object.assign(r.mine, { energy: r.mine.maxEnergy, hp: 100, loc: 'out', x: (BUILDINGS[0].door - .5 + r.slot) * 16, y: (BUILDINGS[0].y + 1.8) * 16 });
    base = flatten();
    toAll({ t: 'morning', world: worldOf(), night: result, late }); tellPlayers();
    UI.fade(() => { morningMe(result, late); nightNow = false; }, 700);
  }
  C.knockedOut = () => {       // spiders: you are carried home, and the day carries on for everyone
    const lost = Math.min(100, Math.floor(S.gold * .05)); S.gold -= lost; S.hp = 60; flush();
    travel('house'); setTimeout(() => UI.toast(`They got the better of you, and someone carried you home${lost ? `. ${lost} gold went missing on the way` : ''}.`), 500);
  };

  // ---------- seeing each other ----------
  const others = {}, sprites = {};
  C.others = others;
  C.spritesFor = look => sprites[JSON.stringify(look)] ||= personSprites(look);
  function seen(pid, p) {
    if (!C.players[pid]) return; const o = others[pid];
    if (!o || o.loc !== p.loc || Math.hypot(o.x - p.x, o.y - p.y) > 60) others[pid] = { ...p, tx: p.x, ty: p.y };
    else Object.assign(o, p, { x: o.x, y: o.y, tx: p.x, ty: p.y });
  }
  const mine = () => ({ x: Math.round(P.x), y: Math.round(P.y), dir: P.dir, loc: S.loc, m: P.moving && !paused, tool: P.tool?.id || (FISHING ? 'rod' : ''), pet: P.petting > 0, hp: inArena() ? Math.ceil(S.hp / maxHp() * 100) : null, down: downed > 0, a: S.loc === 'race' ? +CAR.a.toFixed(2) : null, hold: held() || '', zz: C.sleeping });
  function moving(list, data) { data.forEach((d, i) => { const e = list[i]; if (!e) return; if (Math.hypot(e.x - d[0], e.y - d[1]) > 60) { e.x = d[0]; e.y = d[1]; } e.gx = d[0]; e.gy = d[1]; e.moving = !!d[2]; e.hidden = !!d[5]; if (d[3] !== null) e.f = d[3]; if (d[4] !== null) e.dir = d[4]; }); }
  C.smooth = dt => {       // glide towards the latest positions between messages
    const k = Math.min(1, dt * 14);
    for (const o of Object.values(others)) { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; o.anim = o.m ? (o.anim || 0) + dt * 8 : 0; }
    if (!C.host) for (const e of [...npcs, ...critters]) if (e.gx !== undefined) { e.x += (e.gx - e.x) * k; e.y += (e.gy - e.y) * k; e.anim = e.moving ? e.anim + dt * 7 : e.anim; }
    if (C.foeOwner() !== C.me) for (const f of foes) if (f.tx !== undefined) { f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; f.hit -= dt; f.t -= dt; }
  };

  // ---------- spiders: the first player into the cave moves them for everyone there ----------
  const inCave = (loc = S.loc) => isDungeon(loc) ? Object.entries(others).filter(([, o]) => o.loc === loc).map(([pid]) => +pid) : [];      // others on my level
  C.foeOwner = () => !C.on ? C.me : Math.min(...inCave(), isDungeon(S.loc) ? C.me : Infinity);
  C.targets = () => [...(S.hp > 0 ? [{ x: P.x, y: P.y }] : []), ...Object.values(others).filter(o => o.loc === S.loc)];
  C.shareXp = (n, not) => { const m = { t: 'xp', loc: S.loc, n, not }; if (C.host) toAll(m); else toHost(m); };
  function foesFrom(m) {
    if (S?.loc !== m.loc || C.foeOwner() === C.me) return;
    const old = new Map(foes.map(f => [f.id, f]));
    const seen = new Set(m.f.map(q => q[0]));
    for (const f of foes) if (!seen.has(f.id) && f.st === 'wind' && f.t < .2 && FOES[f.type].ai === 'boom') blast(f);
    foes = m.f.map(([id, type, x, y, st, t, face, hp, hit, anim, move, aim]) => {
      const f = old.get(id) || { id, type, x, y, hx: x, hy: y, vx: 0, vy: 0 }, was = f.st, how = f.st && moveOf(f);
      Object.assign(f, { tx: x, ty: y, st, t, f: face, hp, hit, anim, m: move, aim });
      if (was === 'wind' && st === 'rest' && how !== 'summon') release(f); else if (was === 'leap' && st === 'rest' && how === 'hop') pound(f);
      return f;
    });
  }
  C.sendShot = s => { const m = { t: 'shot', loc: S.loc, s: { ...s, hit: [], ghost: 1 } }; if (C.host) toAll(m); else toHost(m); };
  function shotFrom(m) { if (S?.loc === m.loc) shots.push(m.s); }
  C.sendBlow = b => { const m = { t: 'blow', b }; if (C.host) toAll(m); else toHost(m); };
  C.sendRace = r => { const m = { t: 'race', r, who: C.players[C.me]?.name }; if (C.host) toAll(m); else toHost(m); };
  C.sendKo = by => { const m = { t: 'ko', who: C.me, by }; if (C.host) { toAll(m); arenaKo(m.who, by); } else toHost(m); };
  C.sendHit = (f, dmg, ang, eff) => { const to = C.foeOwner(), m = { t: 'hit', to, id: f.id, dmg, ang, eff }; if (C.host) send(links.get(to), { ...m, from: 0 }); else toHost(m); f.hit = .14; };
  function remoteHit(m, from) { const f = foes.find(f => f.id === m.id); if (f) hurtFoe(f, m.dmg, m.ang, from, m.eff); }
  C.sendLoot = (to, type) => { const m = { t: 'loot', to, type }; if (C.host) send(links.get(to), m); else toHost(m); };

  // ---------- ten times a second ----------
  let beat = 0, last = performance.now();
  setInterval(() => {
    const t = performance.now(), dt = Math.min(1.5, (t - last) / 1000); last = t;
    if (!C.on || !C.started || title || !S || nightNow) return; beat++;
    S.time = Math.min(DAY_END, S.time + dt * MIN_PER_SEC);
    flush();
    const owner = C.foeOwner();
    if (isDungeon(S.loc) && owner === C.me && inCave().length) { const m = { t: 'foes', loc: S.loc, f: foes.map(f => [f.id, f.type, Math.round(f.x), Math.round(f.y), f.st, +f.t.toFixed(2), f.f, f.hp, Math.max(0, +f.hit.toFixed(2)), +f.anim.toFixed(1), f.m, +f.aim.toFixed(2)]) }; if (C.host) toAll(m); else toHost(m); }
    if (C.host) {
      const loc = S.loc; S.loc = 'out'; updateCreatures(Math.min(.2, dt)); S.loc = loc;
      const p = { 0: mine() }; for (const pid in others) if (links.has(+pid)) p[pid] = others[pid];
      toAll({ t: 'who', p });
      const pack = e => [Math.round(e.x), Math.round(e.y), e.moving ? 1 : 0, e.f ?? null, e.dir ?? null, e.hidden ? 1 : 0];
      toAll({ t: 'crit', n: npcs.map(pack), c: critters.map(pack) });
      if (beat % 10 === 0) toAll({ t: 'clock', ...pick(S, HOSTS) });
      if (S.time >= DAY_END) night(true);
    } else {
      toHost({ t: 'pos', p: mine() });
      if (beat % 10 === 0) toHost({ t: 'mine', mine: pick(S, PERSONAL.concat()) });
      S.time = Math.min(DAY_END - 1, S.time);
    }
  }, 100);
  C.saveMine = () => { if (C.on && !C.host && C.started && S) { S.x = P.x; S.y = P.y; S.dir = P.dir; toHost({ t: 'mine', mine: pick(S, PERSONAL) }); } };

  // ---------- the screens before the game ----------
  const link = () => `${location.origin}${location.pathname}?join=${C.code}`;
  function lobby() {
    if (C.started || !C.on) return;
    const list = el('div', { class: 'list' }, Object.entries(C.players).map(([pid, p]) => { const c = el('canvas', { class: 'mini', width: 18, height: 30 }); c.getContext('2d').drawImage(C.spritesFor(p.look)[0][0], 0, 0); return el('div', { class: 'who' }, c, el('b', {}, p.name), el('span', {}, +pid === 0 ? 'host' : +pid === C.me ? 'you' : 'ready')); }));
    const top = t => el('div', { class: 'head' }, el('h2', {}, t), btn('Leave', () => { C.leave(); UI.close(); toTitle(); }, 'alt'));
    if (C.host) {
      const copy = btn('Copy invite link', () => { navigator.clipboard?.writeText(link()).then(() => UI.toast('Link copied.', 1), () => UI.toast('Copy it by hand from the box above.')); });
      UI.panel('lobby', [top(`${S.farm}: lobby`), C.ready ? [el('p', {}, 'Send your friends this link, or tell them the code.'), el('div', { class: 'code' }, C.code), el('input', { type: 'text', readonly: true, value: link(), 'aria-label': 'Invite link', onfocus: e => e.target.select() }), el('div', { class: 'choices' }, copy)] : el('p', {}, 'Opening the lobby...'),
        el('h3', {}, `Players: ${C.count()} of ${C.max}`), list, el('div', { class: 'choices' }, btn(C.count() >= C.max ? 'Start farming' : `Start with ${C.count()} of ${C.max}`, C.start, C.count() >= C.max ? '' : 'alt', !C.ready)), el('p', {}, `Version ${VERSION}. Backup relays connected: ${C.relays || '0 of 3'}.${/^0|undefined/.test(C.relays || '0') ? ' Friends on some networks may not get in.' : ''}`), el('p', {}, 'Keep the game open on your screen while others play. The farm lives on your device.')]);
    } else UI.panel('lobby', [top(`Joining ${C.code}`), C.joining ? el('p', {}, C.step) : [el('p', {}, `You are in. ${C.count()} of ${C.max} players are here.`), list, el('p', {}, 'Waiting for the host to start.')]]);
  }
  return C;
})();
