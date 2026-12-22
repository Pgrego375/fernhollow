// Menus and the heads-up display. Everything here is ordinary HTML on top of the canvas.
const $ = id => document.getElementById(id);
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) { if (v === undefined || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else e.setAttribute(k, v); }
  e.append(...kids.flat(Infinity).filter(k => k !== null && k !== undefined && k !== false)); return e;
}
function ic(id) { const c = el('canvas', { class: 'ic', width: 18, height: 18 }); c.getContext('2d').drawImage(icon(id), 0, 0); return c; }
const btn = (label, fn, cls = '', off = false, more = {}) => el('button', { type: 'button', class: 'btn ' + cls, disabled: off, onclick: () => { Sound.play('ui'); fn && fn(); }, ...more }, label);
const slotEl = (s, i, on, fn, cls = '') => el('button', { type: 'button', class: `slot ${on ? 'on' : ''} ${cls}`, 'aria-label': s ? `${item(s[0]).n}${s[1] > 1 ? ', ' + s[1] : ''}` : 'Empty', onclick: () => fn(i) }, s && ic(s[0]), s && s[1] > 1 && el('small', {}, String(s[1])), s && s[0] === 'can' && el('span', { class: 'gauge' }, el('i', { style: `width:${S.water / canHolds() * 100}%` })));
function pic(im, max, tall) { const k = Math.max(1, Math.min(3, Math.floor(Math.min(max / im.width, (tall || max) / im.height) * 2) / 2)), c = el('canvas', { width: im.width, height: im.height, style: `width:${im.width * k}px;height:${im.height * k}px` }); c.getContext('2d').drawImage(im, 0, 0); return c; }
const money = n => n.toLocaleString('en-US') + ' g';
const needText = need => need.map(([id, n], i) => el('span', { class: count(id) >= n ? 'ok' : 'short' }, `${i ? ', ' : ''}${n} ${(GROUPS[id]?.n || item(id).n.toLowerCase())}${GROUPS[id] ? '' : ` (${count(id)})`}`));

const UI = (() => {
  let current = null, tab = 'bag', selBag = -1, hotDirty = true, lastFocus = null;
  const panel = $('panel'), shade = $('shade');
  function show(kids, low) { const top = panel.scrollTop, same = panel.dataset.v === current; panel.replaceChildren(...kids.flat().filter(Boolean)); panel.dataset.v = current; shade.className = low ? 'low' : ''; if (!same) $('toasts').replaceChildren(); if (shade.hidden) lastFocus = document.activeElement; shade.hidden = false; paused = true; Input.release(); if (same) panel.scrollTop = top; else { panel.scrollTop = 0; panel.focus({ preventScroll: true }); } hud(); }
  function close() { if (shade.hidden) return; if (current === 'lobby' && Co.on && !Co.started) return; if (current === 'waiting') Co.sleep(false); shade.hidden = true; current = null; panel.dataset.v = ''; if (!title) paused = false; hotDirty = true; hud(); checkIf(); }
  const checkIf = () => { if (S && !title) checkGoal(); };
  const head = (t, x) => el('div', { class: 'head' }, el('h2', {}, t), btn(x || 'Close', close, 'alt'));

  // ----- heads-up display -----
  let cache = {};
  const set = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } };
  function hud() {
    if (!S || title) return;
    set('date', `${SEASONS[season()]} ${dayOf()}`); set('time', clock()); set('gold', money(S.gold)); set('sky', { sun: S.time > 1140 ? 'Clear night' : 'Sunny', rain: 'Rain', snow: 'Snow' }[S.weather]);
    const e = Math.ceil(S.energy); if (cache.e !== e) { cache.e = e; const m = $('energy'); m.firstElementChild.style.width = S.energy / S.maxEnergy * 100 + '%'; m.lastElementChild.textContent = `Energy ${e}`; m.className = e < 25 ? 'low' : ''; m.setAttribute('aria-valuenow', e); m.setAttribute('aria-valuemax', S.maxEnergy); }
    const hv = S.loc === 'cave' || S.hp < 99.5, hp = Math.ceil(S.hp); if (cache.hv !== hv) { cache.hv = hv; $('health').hidden = !hv; $('hud').classList.toggle('hurt', hv); } if (cache.hp !== hp) { cache.hp = hp; const m = $('health'); m.firstElementChild.style.width = hp + '%'; m.lastElementChild.textContent = `Health ${hp}`; m.setAttribute('aria-valuenow', hp); }
    const dv = S.loc !== 'house'; if (cache.dv !== dv) { cache.dv = dv; $('decorBtn').hidden = dv; }
    const g = goalNow(); $('goal').hidden = !g; if (g) { set('goalText', g.t); set('goalNum', `${Math.min(g.of, g.at(S)).toLocaleString('en-US')} of ${g.of.toLocaleString('en-US')}`); }
    if (hotDirty) { hotDirty = false; $('hotbar').replaceChildren(...S.bag.slice(0, HOTBAR).map((s, i) => slotEl(s, i, i === S.sel, select))); }
    if (document.body.classList.contains('touch')) { const f = FISHING, l = f ? { fly: 'Reel in', wait: 'Reel in', bite: 'Hook it!', reel: 'Hold' }[f.st] : target().it?.label || (swordHeld() ? 'Slash' : ''); if (cache.act !== l) { cache.act = l; $('act').firstElementChild.textContent = l || 'Use'; $('act').className = l ? '' : 'idle'; } }
  }
  let nameT; function select(i) { if (!S || FISHING) return; S.sel = i; hotDirty = true; hud(); const h = held(); if (h) { $('heldName').textContent = item(h).n; $('heldName').classList.add('show'); clearTimeout(nameT); nameT = setTimeout(() => $('heldName').classList.remove('show'), 1100); } }

  // ----- the main menu -----
  const TABS = [['bag', 'Bag'], ['craft', 'Craft'], ['journal', 'Journal'], ['people', 'People'], ['book', 'Finds'], ['options', 'Options']];
  const tabs = t => el('div', { class: 'tabs' }, TABS.map(([id, n]) => btn(n, () => { tab = id; selBag = -1; open('menu', id); }, id === t ? '' : 'alt', false, { 'aria-pressed': String(id === t) })));
  const recipe = (r, cooking) => el('div', { class: 'item' }, ic(r.id), el('div', {}, el('b', {}, item(r.id).n + (r.make > 1 ? ` x${r.make}` : '')), el('p', {}, item(r.id).d + (item(r.id).e ? ` Gives ${item(r.id).e} energy.` : '')), el('p', {}, needText(r.need))), el('div', { class: 'btns' }, btn(cooking ? 'Cook' : 'Make', () => { make(r, cooking); redraw(); }, '', !canMake(r))));
  let arg; const redraw = () => open(current, arg);
  const hearts = pts => { const n = Math.min(5, Math.floor(pts / 100)); return el('span', { class: 'hearts', role: 'img', 'aria-label': `${n} of 5 hearts` }, '♥'.repeat(n), el('i', {}, '♥'.repeat(5 - n))); };
  function face(id) { const c = el('canvas', { class: 'face', width: 18, height: 18, 'aria-hidden': 'true' }), o = PEOPLE[id].look.small ? 3 : 0; c.getContext('2d').drawImage(ART.people[id][0][0], 0, -o); return c; }

  const V = {
    menu(t) {
      const top = [el('div', { class: 'head' }, el('h2', {}, S.farm), btn('Back to game', close, 'alt')), tabs(t)];
      if (t === 'bag') {
        const s = S.bag[selBag], it = s && item(s[0]);
        return [top, el('div', { class: 'grid bag' }, S.bag.map((b, i) => slotEl(b, i, i === selBag, i => { Sound.play('ui'); if (selBag >= 0 && selBag !== i) { [S.bag[selBag], S.bag[i]] = [S.bag[i], S.bag[selBag]]; selBag = -1; } else selBag = selBag === i || !S.bag[i] ? -1 : i; hotDirty = true; redraw(); }))),
          el('div', { class: 'info' }, it ? [el('b', {}, it.n), el('p', {}, it.d + (it.e ? ` Gives ${it.e} energy.` : '')), el('p', {}, it.p ? `Sells for ${it.p} g each.` : 'Tap another slot to move it.'), el('div', { class: 'btns' }, it.e && btn('Eat one', () => { eat(selBag); if (!S.bag[selBag]) selBag = -1; redraw(); }), it.k !== 'tool' && btn('Throw away', () => ask(`Throw away ${s[1] > 1 ? `all ${s[1]} ` : ''}${it.n.toLowerCase()}?`, [['Throw away', () => { S.bag[selBag] = null; selBag = -1; hotDirty = true; open('menu', 'bag'); }], ['Keep', () => open('menu', 'bag')]]), 'alt'))] : el('p', {}, 'Tap an item to see what it does, then tap another slot to move it. The top row is what you carry in hand.'))];
      }
      if (t === 'craft') return [top, el('div', { class: 'list' }, CRAFT.map(r => recipe(r))), el('p', {}, 'Hold a crafted object to place it on your farm. The pickaxe picks it up again.')];
      if (t === 'journal') return [top, el('div', { class: 'list' }, [...GOALS].sort((a, b) => S.done.includes(b.id) - S.done.includes(a.id)).map(g => { const i = S.done.includes(g.id) ? 0 : g === goalNow() ? 1 : 2; return el('div', { class: 'item ' + (i < 1 ? 'done' : '') , style: 'grid-template-columns:1fr auto' }, el('div', {}, el('b', {}, g.t), (i === 1) && el('p', {}, g.hint)), el('span', { class: i < 1 ? 'ok' : 'price' }, i < 1 ? 'Done' : i === 1 ? `${Math.min(g.of, g.at(S))} of ${g.of}` : money(g.pay))); }))];
      if (t === 'people') return [top, el('div', { class: 'list' }, Object.entries(PEOPLE).map(([id, p]) => { const q = S.people[id], known = p.likes.filter(l => q['l_' + l]); return el('div', { class: 'item', style: 'grid-template-columns:auto 1fr' }, face(id), el('div', {}, el('b', {}, q.met ? p.n : 'Someone new'), ' ', hearts(q.pts), el('p', {}, q.met ? p.job : 'You have not met yet.'), q.met && el('p', {}, known.length ? 'Loves ' + known.map(k => item(k).n.toLowerCase()).join(', ') + '.' : 'Bring gifts to learn what they love.'), q.met && el('p', {}, `${q.talked ? 'Talked today' : 'Not talked today'}. ${q.gifted ? 'Gift given today' : 'No gift yet today'}.`))); })), S.animals.length ? el('h3', {}, 'Animals') : null, el('div', { class: 'list' }, S.animals.map(a => el('div', { class: 'item', style: 'grid-template-columns:auto 1fr' }, ic(ANIMALS[a.type].gives), el('div', {}, el('b', {}, a.name), ' ', hearts(a.love * 5), el('p', {}, `${ANIMALS[a.type].n}. ${a.pet ? 'Petted today' : 'Wants petting'}.`)))))];
      if (t === 'book') { const sec = (n, ids) => { const have = ids.filter(i => S.found[i]).length; return [el('h3', {}, `${n}: ${have} of ${ids.length}`), el('div', { class: 'grid' }, ids.map(i => { const s = slotEl([i, 1], i, false, () => toast(S.found[i] ? `${item(i).n}: ${S.found[i]} found.` : FISH[i] ? `Something in the ${FISH[i].at.join(' or ')}, in ${FISH[i].s.map(q => SEASONS[q].toLowerCase()).join(', ')}${FISH[i].night ? ', at night' : ''}${FISH[i].rain ? ', in the rain' : ''}.` : 'Not found yet.'), S.found[i] ? '' : 'dim'); if (!S.found[i]) s.setAttribute('aria-label', 'Not found yet'); return s; }))]; };
        return [top, sec('Fish', Object.keys(FISH)), sec('Crops', Object.keys(CROPS)), sec('Wild finds', [...new Set(FORAGE.flat()), 'shell', 'hay', 'acorn', 'copper', 'iron', 'coal', 'gem', 'silk', 'fang']), sec('Farm goods and meals', ['egg', 'milk', 'wool', ...COOK.map(r => r.id)])]; }
      const sp = Sound.prefs, tg = (k, n) => btn(`${n}: ${sp[k] ? 'on' : 'off'}`, () => { Sound.start(); Sound.toggle(k); redraw(); }, sp[k] ? '' : 'alt');
      return [top, el('div', { class: 'choices', style: 'margin-top:0' }, tg('music', 'Music'), tg('sfx', 'Sounds')), el('h3', {}, 'Controls'), el('div', { class: 'keys' }, ...[['Move', 'W A S D or arrow keys, or click where to go. On a phone, drag anywhere.'], ['Use or talk', 'Space or E, or click the thing itself. On a phone, tap it or press the big button.'], ['Choose item', 'Keys 1 to 8, the mouse wheel, or tap the bar.'], ['Menu', 'Tab or B. J opens the journal, Esc closes.'], ['Fishing', 'Hold to raise the bar, let go to lower it.'], ['Fighting', 'Hold a sword and use Space, click towards a spider, or press the big button. Hold to keep swinging.'], ['Decorating', 'Inside your house, press Decorate, then drag things around.']].flatMap(([a, b]) => [el('b', {}, a), el('span', {}, b)])), el('h3', {}, 'Saving'), el('p', {}, Save.status()), el('div', { class: 'choices' }, btn('Save now', () => { Save.write(true); toast('Saved.'); }), btn('Save and go to title', () => { Save.write(true); close(); toTitle(); }, 'alt'))];
    },
    cook: () => [head('Cook'), el('p', {}, 'Meals restore a lot of energy and sell well.'), el('div', { class: 'list' }, COOK.map(r => recipe(r, true)))],
    ship() {
      const sellable = S.bag.map((s, i) => [s, i]).filter(([s]) => s && item(s[0]).p), total = S.ship.reduce((a, [id, n]) => a + item(id).p * n, 0);
      const move = (from, to, id, n) => { const f = from.find(s => s && s[0] === id); f[1] -= n; const t = to.find(s => s && s[0] === id); if (t) t[1] += n; else to.push([id, n]); };
      return [head('Shipping box'), el('p', {}, 'Tap things to put them in. Odette collects overnight and pays you in the morning.'), el('h3', {}, 'Your bag'), sellable.length ? el('div', { class: 'grid' }, sellable.map(([s, i]) => slotEl(s, i, false, () => { Sound.play('plant'); move([s], S.ship, s[0], s[1]); S.bag[i] = null; hotDirty = true; redraw(); }))) : el('p', {}, 'Nothing to sell right now.'),
        el('h3', {}, `In the box: ${money(total)}`), S.ship.length ? el('div', { class: 'grid' }, S.ship.map((s, i) => slotEl(s, i, false, () => { if (give(s[0], s[1], true)) { S.found[s[0]] -= s[1]; S.ship.splice(i, 1); Sound.play('pick'); redraw(); } }))) : el('p', {}, 'Empty.')];
    },
    board() { const j = S.job; return [head('Notice board'), j ? el('div', { class: 'item ' + (S.jobDone ? 'done' : '') }, ic(j.id), el('div', {}, el('b', {}, `${PEOPLE[j.who].n} wants ${j.n} ${item(j.id).n.toLowerCase()}`), el('p', {}, S.jobDone ? 'Done. A new job goes up tomorrow.' : `Hand it over in person today. You have ${count(j.id)}.`)), el('span', { class: 'price' }, money(j.pay))) : el('p', {}, 'Nothing today. Look again tomorrow.'), el('p', {}, `Tomorrow’s weather: ${{ sun: 'clear skies', rain: 'rain', snow: 'snow' }[S.tomorrow]}. Season ends in ${DAYS_PER_SEASON - dayOf() + 1} day${dayOf() === DAYS_PER_SEASON ? '' : 's'}.`)]; },
    coop: () => home('coop', 'The coop', [['wood', 30], ['stone', 15]], 0, 'Dusty, but the frame is good. Fixed up, it holds 6 hens.'),
    barn: () => home('barn', 'The barn', [['wood', 80], ['stone', 40]], 800, 'It needs a proper rebuild. It will hold 4 cows and 4 sheep.'),
    shop(who) {
      const p = PEOPLE[who], rows = [], row = (ico, name, desc, cost, buy, off, five) => rows.push(el('div', { class: 'item' }, typeof ico === 'string' ? ic(ico) : ico, el('div', {}, el('b', {}, name), el('p', {}, desc), el('p', { class: 'price' }, money(cost))), el('div', { class: 'btns' }, btn('Buy', () => { buy(1); redraw(); }, '', off || S.gold < cost), five && btn('Buy 5', () => { buy(5); redraw(); }, 'alt', off || S.gold < cost * 5))));
      const goods = (id, cost, five = true) => row(id, item(id).n, item(id).d, cost, n => { if (give(id, n, true)) { S.found[id] -= n; spend(cost * n); } }, !room(id), five);
      if (who === 'odette') { for (const id in CROPS) if (CROPS[id].seasons.includes(season())) goods('seed_' + id, CROPS[id].seed); goods('bread', 45); goods('acorn', 20); }
      if (who === 'bram') { goods('hay', 12); for (const t in ANIMALS) { const A = ANIMALS[t], n = S.animals.filter(a => a.type === t).length, need = !S.built[A.home]; row(A.gives, A.n, need ? `You need a repaired ${A.home} first.` : n >= A.max ? 'No more room.' : `Gives ${item(A.gives).n.toLowerCase()} every ${A.every > 1 ? A.every + ' days' : 'day'}. You have ${n} of ${A.max}.`, A.cost, () => { const nm = buyAnimal(t); toast(`${nm} is waiting in your pasture.`, 1); }, need || n >= A.max); } }
      if (who === 'maren') return furnish();
      if (who === 'sunniva') { rows.push(el('h3', {}, 'Swords')); for (const w of SWORDS) row(w.id, item(w.id).n, [`Damage ${item(w.id).dmg}. ${item(w.id).d} `, w.need.length ? ['Needs ', needText(w.need), '.'] : ''], w.cost, () => { if (give(w.id, 1, true)) { w.need.forEach(([i, n]) => take(i, n)); spend(w.cost); Sound.play('goal'); } }, !room(w.id) || !w.need.every(([i, n]) => count(i) >= n)); rows.push(el('h3', {}, 'Tool upgrades')); for (const t in UPGRADES) { const l = S.tools[t], u = UPGRADES[t][l + 1]; if (u) { const lack = count(u.bar) < u.n; row(t, `${['', 'Copper', 'Iron'][l]} ${item(t).n.toLowerCase()}`, [u.d + '. Needs ', needText([[u.bar, u.n]]), '.'], u.cost, () => { take(u.bar, u.n); spend(u.cost); S.tools[t]++; if (t === 'can') S.water = canHolds(); ART.icons = {}; hotDirty = true; Sound.play('goal'); }, lack); } } rows.push(el('h3', {}, 'Supplies')); goods('coal', 20); goods('wood', 10); goods('stone', 10); goods('copper', 45); }
      if (who === 'tove') { const l = S.tools.rod, u = RODS[l + 1]; if (u) row('rod', ['', 'Copper rod', 'Iron rod'][l], u.d + '.', u.cost, () => { spend(u.cost); S.tools.rod++; ART.icons = {}; hotDirty = true; Sound.play('goal'); }); goods('bait', 6); }
      return [head(`${p.n}: ${p.job.toLowerCase()}`), el('p', {}, 'You have ', el('span', { class: 'price' }, money(S.gold))), el('div', { class: 'list' }, rows)];
    },
    furnace(key) {
      const o = S.obj[key]; if (!o) return [head('Furnace')]; const s = smeltState(o), j = o.job;
      if (j) { const r = smeltInfo(j.id), done = (j.taken + s.ready) / j.n; return [head('Furnace'), el('div', { class: 'item', style: 'grid-template-columns:auto 1fr' }, ic(j.id), el('div', {}, el('b', {}, `${item(j.id).n}: ${j.taken + s.ready} of ${j.n} made`), el('p', {}, s.left ? `Next one in about ${s.wait} minutes, game time. It keeps burning while you work or sleep.` : 'All done.'))), el('div', { class: 'meter' }, el('i', { style: `width:${done * 100}%` })), el('div', { class: 'choices' }, btn(s.ready ? `Take ${s.ready} ${item(j.id).n.toLowerCase()}` : 'Nothing ready yet', () => { takeSmelt(o); redraw(); }, '', !s.ready), btn('Close', close, 'alt'))]; }
      return [head('Furnace'), el('p', {}, 'Choose what to smelt. It works on its own once it is lit.'), el('div', { class: 'list' }, SMELT.map(r => { const max = Math.min(10, ...r.need.map(([id, n]) => Math.floor(count(id) / n))), go = n => { startSmelt(o, r, n); redraw(); }; return el('div', { class: 'item' }, ic(r.id), el('div', {}, el('b', {}, item(r.id).n), el('p', {}, needText(r.need)), el('p', {}, `${r.minutes} minutes each`)), el('div', { class: 'btns' }, btn('Smelt 1', () => go(1), '', max < 1), max > 1 && btn(`Smelt ${max}`, () => go(max), 'alt'))); }))];
    },
    chest() {
      const put = (from, to, i) => { const s = from[i]; if (!s) return; const t = to.find(q => q && q[0] === s[0]); if (t) t[1] += s[1]; else { const f = to.indexOf(null); if (f < 0) { toast('There is no room.'); Sound.play('no'); return; } to[f] = s; } from[i] = null; Sound.play('plant'); hotDirty = true; redraw(); };
      return [head('Storage chest'), el('p', {}, 'Tap a stack to move it across.'), el('h3', {}, 'In the chest'), el('div', { class: 'grid bag plain' }, S.chest.map((s, i) => slotEl(s, i, false, () => put(S.chest, S.bag, i)))), el('h3', {}, 'Your bag'), el('div', { class: 'grid bag' }, S.bag.map((s, i) => slotEl(s, i, false, () => put(S.bag, S.chest, i))))];
    },
    news: () => [head('What’s new', 'Play'), el('p', {}, 'Your farm came along safely. Here is what changed while you were away.'), el('div', { class: 'list' }, [['chairicon', 'A house worth coming home to', 'New furniture is already in place. Press Decorate indoors to move it, and visit Maren south of the village square to buy more.'], ['hand', 'Petting', 'A hand appears on animals that have not been petted today.'], ['can', 'Water runs out', 'Refill the can at the new well by your house, the pond or the river. Upgrades hold more.'], ['furnace', 'Smelting', 'Make a furnace on the Craft page. Tool upgrades now need metal bars.'], ['sword2', 'The cave', 'Behind the quarry. It has iron, silk and spiders. Sunniva sells swords.']].map(([i, t, d]) => el('div', { class: 'item', style: 'grid-template-columns:auto 1fr' }, ic(i), el('div', {}, el('b', {}, t), el('p', {}, d)))))],
    win: () => [head('Fernhollow is home', 'Keep playing'), el('p', {}, `${S.name}, a year ago nobody lit the lamps out here. Now there is smoke from your chimney, your jam in Odette’s window and six people who wave when you cross the bridge.`), el('p', {}, 'You finished every goal in the journal. The farm goes on for as long as you like: fill the Finds page, catch the moon koi, or plant one more field.')]
  };
  // Maren's shop
  let cat = 'Bedroom';
  function furnish() {
    const cats = [...new Set(Object.values(FURNITURE).map(f => f.cat)), 'Wallpaper', 'Floors', 'House'], c = comfort(), H = S.home;
    const card = (im, name, lines, cost, label, fn, off) => el('div', { class: 'card' }, el('div', { class: 'pic' }, im), el('b', {}, name), el('p', {}, lines), btn([label, cost ? ` ${money(cost)}` : ''].join(''), () => { fn(); redraw(); }, '', off)); let cards;
    const swatch = fn => { const im = makeCanvas(60, 36), g = im.getContext('2d'); for (let y = 0; y < 36; y++) for (let x = 0; x < 60; x++) { g.fillStyle = fn(x, y); g.fillRect(x, y, 1, 1); } return pic(im, 170, 108); };
    const surface = (all, own, key, px) => Object.entries(all).map(([id, w]) => { const has = H[own].includes(id), on = H[key] === id; return card(swatch((x, y) => px(w, x, y)), w.n, on ? 'In your house now' : has ? 'You own this' : 'Yours to keep and swap back', has ? 0 : w.cost, on ? 'In use' : has ? 'Use' : 'Buy', () => { if (!has) { spend(w.cost); H[own].push(id); S.stats.furnished++; } H[key] = id; rebuildHouse(); Sound.play('goal'); }, on || (!has && S.gold < w.cost)); });
    if (cat === 'Wallpaper') cards = surface(WALLS, 'walls', 'wall', wallPixel); else if (cat === 'Floors') cards = surface(FLOORS, 'floors', 'floor', floorPixel);
    else if (cat === 'House') { const n = HOUSE_SIZES[H.size + 1]; cards = [n ? card(pic(ART.house.img, 170, 100), 'A bigger house', [`Five more tiles wide, two more deep. Needs `, needText([['wood', n.wood], ['stone', n.stone]]), '.'], n.cost, 'Build', () => { take('wood', n.wood); take('stone', n.stone); spend(n.cost); const edge = HOUSE_SIZES[H.size].w - 1, grow = n.w - HOUSE_SIZES[H.size].w; for (const f of H.items) if (f.x >= edge) f.x += grow; H.size++; rebuildHouse(); Sound.play('goal'); toast('Your house is bigger now.', 1); }, S.gold < n.cost || count('wood') < n.wood || count('stone') < n.stone) : el('p', {}, 'Your house is as big as the plot allows.')]; }
    else cards = Object.entries(FURNITURE).filter(([, f]) => f.cat === cat).map(([id, f]) => { const own = H.items.filter(i => i.id === id).length + (H.stored[id] || 0); return card(pic(furnitureImg(id), 160, 100), f.n, [`Comfort ${f.c}. `, f.d ? f.d + '. ' : '', f.need ? ['Needs ', needText(f.need), '. '] : '', own ? `You have ${own}.` : ''], f.cost, 'Buy', () => { buyFurniture(id); toast(`${f.n} is at your house, ready to place.`); Sound.play('coin'); }, S.gold < f.cost || (f.need || []).some(([i, n]) => count(i) < n)); });
    return [head('Maren: furniture'), el('p', {}, 'You have ', el('span', { class: 'price' }, money(S.gold)), `. Comfort at home is ${c}, which gives you ${comfortEnergy()} extra energy.`), el('div', { class: 'tabs' }, cats.map(n => btn(n, () => { cat = n; redraw(); }, n === cat ? '' : 'alt', false, { 'aria-pressed': String(n === cat) }))), el('div', { class: 'shopgrid' }, cards)];
  }
  // The bar shown while decorating
  function decor() {
    const box = $('decor'), on = DECOR.on; box.hidden = !on; $('hud').hidden = on || title; document.body.classList.toggle('decorating', on); if (!on) { cache = {}; hotDirty = true; paused = title || !shade.hidden; hud(); return; } paused = true;
    const f = DECOR.sel, st = Object.entries(S.home.stored);
    box.replaceChildren(el('div', { class: 'bar' }, el('b', {}, f ? FURNITURE[f.id].n : `Comfort ${comfort()}: +${comfortEnergy()} energy`), f && btn('Put away', decorStore, 'alt'), btn('Done', stopDecor)), el('p', { style: 'margin-top:8px' }, f ? 'Drag it where you want it.' : 'Drag anything to move it. Tap something below to bring it out.'), st.length ? el('div', { class: 'strip' }, st.map(([id, n]) => el('button', { type: 'button', class: 'piece', 'aria-label': `Place ${FURNITURE[id].n}`, onclick: () => decorPlace(id) }, pic(furnitureImg(id), 66), n > 1 && el('small', {}, `x${n}`)))) : el('p', {}, 'Nothing put away. Maren sells more, south of the village square.'));
  }
  function home(id, name, need, gold, text) {
    if (S.built[id]) { const l = S.animals.filter(a => ANIMALS[a.type].home === id); return [head(name), el('p', {}, l.length ? 'Living here:' : 'Swept, dry and empty. Bram sells animals in the south of the village.'), el('div', { class: 'list' }, l.map(a => el('div', { class: 'item', style: 'grid-template-columns:auto 1fr' }, ic(ANIMALS[a.type].gives), el('div', {}, el('b', {}, a.name), ' ', hearts(a.love * 5), el('p', {}, a.ready ? 'Has something for you.' : a.pet ? 'Content.' : 'Would like some attention.')))))]; }
    const ok = need.every(([i, n]) => count(i) >= n) && S.gold >= gold;
    return [head(name), el('p', {}, text), el('p', {}, 'Needs ', needText(need), gold ? el('span', { class: S.gold >= gold ? 'ok' : 'short' }, `, ${money(gold)}`) : ''), el('div', { class: 'choices' }, btn('Repair it', () => { need.forEach(([i, n]) => take(i, n)); if (gold) spend(gold); S.built[id] = true; Sound.play('goal'); const b = BUILDINGS.find(b => b.id === id); close(); puff((b.x + b.w / 2) * 16, b.y * 16, ['#f4f0f4', '#c4915c'], 40, 60); toast(`${name} is ready.`, 1); }, '', !ok), btn('Not yet', close, 'alt'))];
  }
  function open(name, a) { if (name === 'menu') tab = a = a || tab; current = name; arg = a; show(V[name](a)); }

  // ----- talking -----
  function talk(id) {
    const p = PEOPLE[id], q = S.people[id]; current = 'talk'; let line, first = !q.met;
    if (first) { q.met = true; line = { odette: `So you are ${S.name}! I am Odette. I keep the store, and I kept a key to your place, just in case.`, bram: `Afternoon. Bram. If it has hooves or feathers, I have probably sold it. ${S.farm}, is it? Good soil.`, sunniva: 'Sunniva. I fix tools, and I make swords for people who go into the cave. Mind the sparks.', maren: `Ah, ${S.farm}. I built the bed in there, you know. I am Maren. Come and see what a house can be.`, tove: 'New face on my beach! I am Tove. You have a rod, so we will get along.', pim: `Are you the new farmer? I am Pim. I know where everything is. Ask me anything. Not maths.` }[id]; }
    else if (S.weather === 'rain' && Math.random() < .4) line = p.rain; else line = q.pts >= 200 && Math.random() < .4 ? pickOf(p.warm) : pickOf(p.lines);
    if (!q.talked) { q.talked = true; q.pts = Math.min(500, q.pts + 20); }
    if (q.pts >= 300 && !q.thanked && room(p.gift[0])) { q.thanked = true; give(p.gift[0], p.gift[1]); line = `I have been meaning to give you something. Here, ${p.gift[1] > 1 ? p.gift[1] + ' ' : ''}${item(p.gift[0]).n.toLowerCase()}. You have earned it.`; Sound.play('love'); }
    scene(id, line);
  }
  function scene(id, line, brief) {
    const p = PEOPLE[id], q = S.people[id], h = held(), it = h && item(h), j = S.job, c = []; current = 'talk';
    if (j && !S.jobDone && j.who === id && count(j.id) >= j.n) c.push(btn(`Hand over ${j.n} ${item(j.id).n.toLowerCase()} for ${money(j.pay)}`, () => { take(j.id, j.n); S.jobDone = true; pay(j.pay); q.pts = Math.min(500, q.pts + 50); scene(id, 'Just what I needed. Fair is fair, here is your money.', 1); }));
    if (p.shop && S.time >= 480) c.push(btn('Shop', () => open('shop', p.shop)));
    if (it && it.k !== 'tool' && !q.gifted) c.push(btn(`Give ${it.n.toLowerCase()}`, () => { take(h); q.gifted = true; const like = p.likes.includes(h), hate = p.hates.includes(h); q.pts = clamp(q.pts + (like ? 80 : hate ? -20 : 30), 0, 500); if (like) q['l_' + h] = 1; Sound.play(hate ? 'no' : 'love'); const n = npcs.find(n => n.id === id); if (n && !hate) heart(n.x, n.y - 30); scene(id, like ? `${it.n}? This is my favourite. How did you know?` : hate ? `Oh. ${it.n}. You really should not have.` : `For me? That is kind, thank you.`, 1); }, 'alt'));
    c.push(btn('Goodbye', close, 'alt'));
    show([el('div', { class: 'talk' }, face(id), el('div', {}, el('h2', {}, p.n), hearts(q.pts), el('p', {}, line))), el('div', { class: 'choices' }, c)], true);
  }
  // ----- playing with friends -----
  const custom = (view, kids) => { current = view; show(kids); };
  const headBack = (t, fn) => el('div', { class: 'head' }, el('h2', {}, t), btn('Back', fn || close, 'alt'));
  function together() {
    const s = Save.readShared(), count = n => btn(`${n} players`, () => { const make = () => create(null, { title: 'New shared farm', submit: 'Open the lobby', farm: true, done: o => hostNew(o, n) }); s?.v ? ask(`A new shared farm replaces ${s.farm} once you play. Is that all right?`, [['Start a new one', make], ['Keep it']]) : make(); });
    custom('together', [headBack('Play with friends'), el('h3', {}, 'Host a new farm'), el('p', {}, 'How many will play? The house grows to fit everyone. Money is shared.'), el('div', { class: 'choices' }, count(2), count(3), count(4)),
      s?.v && [el('h3', {}, 'Carry on'), el('div', { class: 'choices' }, btn(`Host ${s.farm} (${s.players} players)`, () => { close(); hostSaved(); }, 'red'))],
      el('h3', {}, 'Join a friend'), el('div', { class: 'choices' }, btn('Join with a code', () => join(''), 'alt'))]);
  }
  function join(code) {
    code = code.toUpperCase().slice(0, 5);
    const box = el('input', { type: 'text', id: 'f-code', maxlength: 5, placeholder: 'ABCDE', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Lobby code' }); box.value = code;
    const go = e => { e.preventDefault(); const c = box.value.trim().toUpperCase(); if (c.length !== 5) { toast('The code is 5 letters and numbers.'); return; } create(null, { title: 'Your character', submit: 'Join the farm', done: o => Co.join(c, o) }); };
    custom('join', [headBack('Join a farm'), el('p', {}, 'Type the code your host sees in the lobby.'), el('form', { onsubmit: go }, box, el('div', { class: 'choices' }, el('button', { type: 'submit', class: 'btn' }, 'Next')))]);
  }
  function waiting() { custom('waiting', [el('h2', {}, 'Tucked in'), el('p', {}, `The day ends when everyone is asleep. ${Co.asleep()} of ${Co.count()} in bed.`), el('div', { class: 'choices' }, btn('Get up', close, 'alt'))]); }
  const LIVE = ['menu', 'shop', 'chest', 'ship', 'board', 'coop', 'barn', 'furnace'];
  const refresh = () => { if (!shade.hidden && LIVE.includes(current)) redraw(); };
  function ask(text, opts) { current = 'ask'; show([el('p', { style: 'font-size:25px' }, text), el('div', { class: 'choices' }, opts.map(([l, f], i) => btn(l, () => { close(); f && f(); }, i ? 'alt' : '')))], true); }
  function morning(sold, total, notes) {
    current = 'morning'; const g = goalNow();
    show([el('div', { class: 'head' }, el('h2', {}, `${SEASONS[season()]} ${dayOf()}, year ${year()}`)), sold.length ? [el('h3', {}, 'Sold overnight'), ...sold.map(([id, n, v]) => el('div', { class: 'sum' }, el('span', {}, `${item(id).n} x${n}`), el('span', { class: 'price' }, money(v)))), el('div', { class: 'sum total' }, el('span', {}, 'Total'), el('span', { class: 'price' }, money(total)))] : null, notes.map(n => el('p', {}, n)), g && el('p', {}, el('b', {}, 'Next: '), `${g.t}. ${g.hint}`), el('div', { class: 'choices' }, btn('Start the day', close))]);
  }

  // ----- toasts and fades -----
  function toast(t, good) { const box = $('toasts'); for (const c of [...box.children]) if (c.textContent === t) c.remove(); while (box.children.length > 2) box.firstChild.remove(); const e = el('div', { class: 'toast ' + (good ? 'good' : '') }, t); box.append(e); setTimeout(() => e.remove(), good ? 4200 : 2800); }
  function fade(fn, hold = 60) { paused = true; $('fade').classList.add('on'); setTimeout(() => { fn(); if (shade.hidden) paused = false; setTimeout(() => $('fade').classList.remove('on'), hold); }, 300); }

  // ----- making a character -----
  const SKIN = ['#fbdcc0', '#f0c4a0', '#d9a077', '#b57a50', '#8a5a3f', '#5f3d30'], HAIR = ['#2f2430', '#6b3f2c', '#a85a2c', '#e2b14a', '#d9d3cf', '#c8455a', '#4f7fb8', '#5a9f6a'], CLOTH = ['#d9604f', '#e8a83a', '#5a9f6a', '#4d7ea8', '#8a62ad', '#4a4560'];
  function create(old, how) {
    const L = old ? { ...old } : { skin: SKIN[1], hair: HAIR[1], style: 'short', shirt: CLOTH[3], pants: '#4a4560', hat: 'straw' }; let nm = '', fm = ''; current = how ? 'maker' : 'create';
    const draw = () => {
      const c = el('canvas', { width: 18, height: 28, 'aria-label': 'Your character' }); c.getContext('2d').drawImage(personSprites(L)[0][0], 0, 0);
      const row = (k, opts, t) => el('div', {}, el('b', {}, t), el('div', { class: 'sw' }, opts.map((o, i) => el('button', { type: 'button', class: L[k] === o ? 'on' : '', style: `background:${o}`, 'aria-label': `${t} ${i + 1}`, 'aria-pressed': String(L[k] === o), onclick: () => { L[k] = o; draw(); } }))));
      const words = (k, opts, t) => el('div', {}, el('b', {}, t), el('div', { class: 'sw' }, opts.map(([o, n]) => btn(n, () => { L[k] = o; draw(); }, 'alt ' + (L[k] === o ? 'on' : '')))));
      const n1 = el('input', { type: 'text', id: 'f-name', maxlength: 14, placeholder: 'Robin', autocomplete: 'off', oninput: e => nm = e.target.value }), n2 = el('input', { type: 'text', id: 'f-farm', maxlength: 20, placeholder: 'Mossy Acre', autocomplete: 'off', oninput: e => fm = e.target.value }); n1.value = nm; n2.value = fm;
      const f = el('form', { onsubmit: e => { e.preventDefault(); close(); if (old) { S.look = { ...L }; P.sprites = personSprites(S.look); Sound.play('pick'); return; } const o = { name: nm.trim() || 'Robin', farm: fm.trim() || 'Mossy Acre', look: { ...L } }; how ? how.done(o) : startNew(o); } },
        !old && el('div', { class: 'names' }, el('label', {}, 'Your name', n1), (!how || how.farm) && el('label', {}, 'Farm name', n2)), el('div', { class: 'maker' }, c, el('div', { style: 'display:grid;gap:10px' }, row('skin', SKIN, 'Skin'), row('hair', HAIR, 'Hair'), row('shirt', CLOTH, 'Shirt'))), words('style', [['short', 'Short'], ['long', 'Long'], ['bun', 'Bun'], ['messy', 'Messy']], 'Hairstyle'), words('hat', [['straw', 'Straw hat'], ['cap', 'Cap'], ['none', 'No hat']], 'Hat'), el('button', { type: 'submit', class: 'btn' }, old ? 'Wear this' : how ? how.submit : 'Start farming'));
      show([head(old ? 'Wardrobe' : how ? how.title : 'New farm', 'Back'), f]);
    }; draw();
  }
  function letter() { current = 'letter'; show([el('h2', {}, 'A letter on the table'), el('p', {}, `Dear ${S.name},`), el('p', {}, 'The old farm is yours now. The roof is sound, the coop is not, and the field has gone wild, but the soil remembers what to do.'), el('p', {}, 'I left you tools, 12 packets of radish seed and a loaf of bread. Till a little, water it every day, and sell what you grow in the box beside the house.'), el('p', {}, 'Go and meet the village when you can. They are better company than they first let on.'), el('p', {}, 'With love, your great-aunt Wren'), el('div', { class: 'choices' }, btn('Go outside', () => { close(); toast(document.body.classList.contains('touch') ? 'Drag to walk. Tap things, or press the big button, to use them.' : 'Walk with W A S D or by clicking. Space uses what you hold.'); }))]); }

  return { panel: custom, together, join, waiting, refresh, decor, dress: () => create(S.look), open, close, talk, ask, toast, fade, hud, select, morning, create, letter, dirty() { hotDirty = true; }, get isOpen() { return !shade.hidden; }, get view() { return current; }, resetHud() { cache = {}; hotDirty = true; } };
})();
