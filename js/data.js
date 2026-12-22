// Game data: items, crops, fish, recipes, people. Balance changes mostly happen here.
const TILE = 16;
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const DAYS_PER_SEASON = 30;
const DAY_START = 6 * 60, DAY_END = 26 * 60;   // 6 AM to 2 AM, in game minutes
const MIN_PER_SEC = 2;                         // game minutes per real second (one day is about 10 minutes)
const BAG_SIZE = 24, HOTBAR = 8;

// seasons: which seasons it grows in. again: days between harvests after the first.
const CROPS = {
  radish:     { n: 'Radish',     seasons: [0],    days: 3, seed: 15, p: 34,  look: 'root',  e: 10, pal: ['#a8274f', '#d8416a', '#f27d95', '#ffd0d6'] },
  potato:     { n: 'Potato',     seasons: [0],    days: 5, seed: 30, p: 74,  look: 'root',  e: 12, pal: ['#8a5a35', '#b98148', '#dba964', '#f2d18f'] },
  strawberry: { n: 'Strawberry', seasons: [0],    days: 7, again: 3, seed: 80, p: 56, look: 'bush', e: 18, pal: ['#a11f35', '#d9343f', '#f4625a', '#ffb0a0'] },
  tomato:     { n: 'Tomato',     seasons: [1],    days: 6, again: 3, seed: 45, p: 44, look: 'vine', e: 14, pal: ['#a5282b', '#dd4632', '#f77b4d', '#ffc79a'] },
  corn:       { n: 'Corn',       seasons: [1],    days: 7, seed: 50, p: 128, look: 'stalk', e: 16, pal: ['#c98a1f', '#efb72f', '#ffd95c', '#fff0a8'] },
  blueberry:  { n: 'Blueberry',  seasons: [1],    days: 8, again: 3, seed: 90, p: 38, yield: 2, look: 'bush', e: 12, pal: ['#2f3a86', '#4a5fc0', '#7690e6', '#b9ccff'] },
  sunflower:  { n: 'Sunflower',  seasons: [1, 2], days: 6, seed: 35, p: 88,  look: 'flower', e: 6, pal: ['#d98a1c', '#f5b52b', '#ffd850', '#fff1a0'] },
  beet:       { n: 'Beet',       seasons: [2],    days: 4, seed: 22, p: 52,  look: 'root',  e: 12, pal: ['#6a1f4d', '#96306a', '#c25590', '#eaa0c4'] },
  pumpkin:    { n: 'Pumpkin',    seasons: [2],    days: 9, seed: 90, p: 265, look: 'gourd', e: 25, pal: ['#a84a1c', '#dd7226', '#f79a3c', '#ffcf7a'] },
  grape:      { n: 'Grape',      seasons: [2],    days: 7, again: 3, seed: 70, p: 60, look: 'vine', e: 14, pal: ['#4a2570', '#7440a3', '#a06bd0', '#d9b6f2'] },
  glowcap:    { n: 'Glowcap', seasons: [0, 1, 2, 3], days: 4, seed: 60, p: 70, look: 'root', e: 8, pal: ['#1f6f78', '#35b0ac', '#7fe6d6', '#d9fff4'] },
  pepper:     { n: 'Fire pepper', seasons: [0, 1, 2, 3], days: 6, again: 3, seed: 90, p: 75, look: 'bush', e: 10, pal: ['#8f1f1f', '#e0401f', '#ff8a2a', '#ffd060'] },
  starfruit:  { n: 'Starfruit', seasons: [1, 2], days: 10, seed: 300, p: 640, look: 'gourd', e: 40, pal: ['#a8781a', '#e8b82a', '#ffe050', '#fff8b0'] },
  kale:       { n: 'Snow kale',  seasons: [3],    days: 5, seed: 35, p: 90,  look: 'leaf',  e: 18, pal: ['#1f5f5a', '#34897a', '#62b594', '#b2e3b8'] }
};

const FISH = {
  perch:    { n: 'Striped perch',  at: ['river'],         s: [0, 1, 2, 3], p: 38,  diff: 1.0, pal: ['#4a6b3a', '#7a9a4a', '#b7c96a', '#eef0b0'], stripe: '#3a5230' },
  sunfish:  { n: 'Pond sunfish',   at: ['pond'],          s: [0, 1, 2],    p: 34,  diff: .9,  pal: ['#b05a24', '#e28a35', '#f7bc55', '#ffeaa0'], stripe: '#7a9ad0', tall: 1 },
  carp:     { n: 'Mud carp',       at: ['pond'],          s: [0, 1, 2, 3], p: 28,  diff: .7,  pal: ['#5e4a35', '#8a6d48', '#b5966a', '#e0c99a'] },
  trout:    { n: 'Brook trout',    at: ['river'],         s: [0, 2],       p: 62,  diff: 1.35, pal: ['#3e5a6a', '#6d8f98', '#c78f80', '#f2d6c4'], spots: '#a03a3a' },
  pike:     { n: 'Reed pike',      at: ['river'],         s: [1, 3],       p: 85,  diff: 1.6, pal: ['#2f5a45', '#4f805a', '#8fb070', '#dce6b0'], long: 1, spots: '#dce6b0' },
  salmon:   { n: 'Red salmon',     at: ['river'],         s: [2],          p: 98,  diff: 1.6, pal: ['#8a2f35', '#c94f48', '#ee8a70', '#ffd0b0'], long: 1 },
  catfish:  { n: 'Storm catfish',  at: ['river', 'pond'], s: [0, 1, 2],    p: 140, diff: 1.9, rain: 1, pal: ['#3a3f55', '#5b6480', '#8b95ad', '#d5dbe6'], long: 1 },
  eel:      { n: 'Night eel',      at: ['river', 'sea'],  s: [0, 1, 2],    p: 120, diff: 1.8, night: 1, pal: ['#2f2a4a', '#514a78', '#8278ab', '#c8c0e0'], long: 1 },
  sardine:  { n: 'Sardine',        at: ['sea'],           s: [0, 2, 3],    p: 30,  diff: .8,  pal: ['#4d6f8f', '#84a8c2', '#bfd8e4', '#f4fbff'], long: 1 },
  mackerel: { n: 'Mackerel',       at: ['sea'],           s: [0, 1],       p: 48,  diff: 1.2, pal: ['#1f5a78', '#3f8aa0', '#98c8cc', '#eef8f0'], stripe: '#163f58', long: 1 },
  bream:    { n: 'Coral bream',    at: ['sea'],           s: [1, 2],       p: 88,  diff: 1.5, pal: ['#a53a55', '#dd6a78', '#f7a59c', '#ffe0d0'], tall: 1 },
  squid:    { n: 'Winter squid',   at: ['sea'],           s: [3],          p: 95,  diff: 1.4, pal: ['#7a4a80', '#b07ab0', '#dfb0d0', '#fde8f0'], squid: 1 },
  moonkoi:  { n: 'Moon koi',       at: ['pond'],          s: [0, 1, 2, 3], p: 520, diff: 2.5, night: 1, rare: 1, pal: ['#8f8ac8', '#c4c4ee', '#eeeeff', '#ffffff'], spots: '#ff7a5a' }
};

const ITEMS = {
  hoe:   { n: 'Hoe', k: 'tool', d: 'Tills grass on your farm so you can plant.' },
  can:   { n: 'Watering can', k: 'tool', d: 'Waters tilled soil. Refill it at the well, the pond or the river.' },
  axe:   { n: 'Axe', k: 'tool', d: 'Chops trees and logs for wood.' },
  pick:  { n: 'Pickaxe', k: 'tool', d: 'Breaks rocks. Also clears tilled soil and placed objects.' },
  rod:   { n: 'Fishing rod', k: 'tool', d: 'Use it facing water. When the float dips, act quickly.' },
  wood:  { n: 'Wood', p: 3, d: 'Chopped from trees.' },
  stone: { n: 'Stone', p: 3, d: 'Broken out of rocks.' },
  copper:{ n: 'Copper ore', p: 18, d: 'Found in the cave and the hill quarry. Smelt it into bars.' },
  iron:  { n: 'Iron ore', p: 34, d: 'Only found in the cave. Smelt it into bars.' },
  coal:  { n: 'Coal', p: 12, d: 'Fuel for the furnace.' },
  cubar: { n: 'Copper bar', p: 75, d: 'Smelted copper, ready for the smith.' },
  febar: { n: 'Iron bar', p: 135, d: 'Smelted iron, ready for the smith.' },
  silk:  { n: 'Spider silk', p: 30, d: 'Light, strong and slightly sticky. Maren weaves with it.' },
  fang:  { n: 'Brood fang', p: 220, d: 'As long as your hand. Sunniva would know what to do with it.' },
  sword1:{ n: 'Training sword', p: 60, k: 'sword', dmg: 8, d: 'Blunt, but spiders do not know that.' },
  sword2:{ n: 'Copper sword', p: 260, k: 'sword', dmg: 14, d: 'Warm to the touch and properly sharp.' },
  sword3:{ n: 'Iron sword', p: 700, k: 'sword', dmg: 22, d: 'Heavy enough to send a spider flying.' },
  sword4:{ n: 'Fang blade', p: 1500, k: 'sword', dmg: 34, d: 'Iron, silk and one very large tooth.' },
  spear: { n: 'Silk-wrapped spear', p: 420, k: 'sword', dmg: 17, reach: 40, arc: .6, d: 'A narrow thrust with a long reach.' },
  hammer:{ n: 'Crystal hammer', p: 1200, k: 'sword', dmg: 48, reach: 30, arc: 2.3, wait: 1.25, d: 'Slow, wide and very heavy.' },
  emberblade:{ n: 'Ember blade', p: 2500, k: 'sword', dmg: 52, reach: 31, wait: .65, d: 'Still warm from the golem’s heart.' },
  vest:  { n: 'Padded vest', d: 'Armor.' }, silkw: { n: 'Silkweave', d: 'Armor.' }, plate: { n: 'Golem plate', d: 'Armor.' },
  crystal:{ n: 'Cave crystal', p: 60, d: 'Found in the deeper levels.' },
  slimegel:{ n: 'Slime gel', p: 22, d: 'Wobbles. Gorm uses it to temper steel.' },
  ember: { n: 'Ember shard', p: 45, d: 'Dropped by the things that live in the hot deep.' },
  slimecore:{ n: 'King’s jelly', p: 500, d: 'From the Slime King.' },
  golemcore:{ n: 'Golem core', p: 900, d: 'The golem’s heart. Gorm can forge with it.' },
  stew:  { n: 'Glowcap stew', p: 260, e: 80, d: 'It glows a little going down.' },
  curry: { n: 'Fire curry', p: 420, e: 100, d: 'Hot enough to wake a golem.' },
  gem:   { n: 'Tide opal', p: 160, d: 'A rare find in the cave and the hill quarry.' },
  acorn: { n: 'Acorn', p: 5, k: 'place', d: 'Plant it on your farm to grow a tree.' },
  hay:   { n: 'Hay', p: 4, d: 'Put it in the trough. Animals need it in rain and winter.' },
  egg:   { n: 'Egg', p: 48, e: 12, d: 'Fresh from the coop.' },
  milk:  { n: 'Milk', p: 120, e: 20, d: 'Creamy and cold.' },
  wool:  { n: 'Wool', p: 190, d: 'Soft and thick.' },
  bait:  { n: 'Bait', p: 2, d: 'Used up when you cast. Fish bite about twice as fast.' },
  boot:  { n: 'Soggy boot', p: 1, d: 'Somebody is walking home lopsided.' },
  bread: { n: 'Seed loaf', p: 20, e: 35, d: 'Dense, warm and filling.' },
  shell: { n: 'Spiral shell', p: 26, d: 'Washed up on the beach.' },
  primrose:{ n: 'Primrose', p: 22, e: 5, d: 'A spring wildflower.' },
  leek:    { n: 'Wild leek', p: 28, e: 14, d: 'Smells like spring soup.' },
  raspberry:{ n: 'Raspberry', p: 24, e: 12, d: 'Picked wild in summer.' },
  poppy:   { n: 'Red poppy', p: 30, e: 3, d: 'A summer wildflower.' },
  mushroom:{ n: 'Amber mushroom', p: 42, e: 14, d: 'Grows in the autumn forest.' },
  hazelnut:{ n: 'Hazelnut', p: 32, e: 10, d: 'Fallen in the autumn forest.' },
  snowdrop:{ n: 'Snowdrop', p: 40, e: 3, d: 'Blooms through the snow.' },
  sprinkler:{ n: 'Sprinkler', p: 60, k: 'place', d: 'Waters the 8 tiles around it every morning.' },
  lantern: { n: 'Lantern', p: 30, k: 'place', d: 'Lights up your farm at night.' },
  fence:   { n: 'Fence', p: 2, k: 'place', d: 'Marks out your fields.' },
  slab:    { n: 'Stone path', p: 1, k: 'place', d: 'You walk a little faster on it.' },
  furnace: { n: 'Furnace', p: 80, k: 'place', d: 'Smelts ore into bars. Also burns wood into coal.' },
  jar:     { n: 'Preserves jar', p: 90, k: 'place', d: 'Turns one crop into jam overnight, worth over twice as much.' },
  hardwood:{ n: 'Hardwood', p: 25, d: 'Dense timber from the old trees in the grove. Needs a copper axe.' },
  glass:   { n: 'Glass pane', p: 30, d: 'Made in the furnace from stone and coal.' },
  wildberry:{ n: 'Wild berries', p: 34, e: 16, d: 'Picked in the forest grove.' },
  truffle: { n: 'Black truffle', p: 210, e: 25, d: 'Rare. Hides among the roots in the grove.' },
  cornmeal:{ n: 'Cornmeal', p: 210, e: 30, d: 'Ground at the mill.' },
  oil:     { n: 'Sunflower oil', p: 150, d: 'Pressed at the mill.' },
  sugar:   { n: 'Beet sugar', p: 95, e: 10, d: 'Boiled down at the mill.' },
  starch:  { n: 'Potato flour', p: 125, d: 'Ground at the mill.' },
  honey:   { n: 'Honey', p: 90, e: 30, d: 'From your beehives.' },
  hive:    { n: 'Beehive', p: 80, k: 'place', d: 'Gives honey every 3 days, except in winter.' },
  salad:   { n: 'Garden salad', p: 95, e: 45 , d: 'Crisp and green.' },
  grilled: { n: 'Grilled fish', p: 90, e: 50, d: 'Charred on the outside, tender inside.' },
  omelette:{ n: 'Herb omelette', p: 230, e: 70, d: 'Fluffy, with a little milk.' },
  chowder: { n: 'Sea chowder', p: 260, e: 90, d: 'Tove’s recipe.' },
  pie:     { n: 'Pumpkin pie', p: 560, e: 120, d: 'The whole village can smell it.' },
  tart:    { n: 'Berry tart', p: 290, e: 80, d: 'Sticky, sweet and gone too soon.' }
};
for (const [id, c] of Object.entries(CROPS)) {
  ITEMS[id] = { n: c.n, p: c.p, e: c.e, k: 'crop', d: 'Grows in ' + c.seasons.map(s => SEASONS[s].toLowerCase()).join(' and ') + '.' };
  ITEMS['seed_' + id] = { n: c.n + ' seeds', p: Math.floor(c.seed / 3), k: 'seed', crop: id, buy: c.seed,
    d: `${c.seasons.map(s => SEASONS[s]).join(' and ')}. Ripe in ${c.days} days` + (c.again ? `, then every ${c.again} days.` : '.') };
}
for (const [id, f] of Object.entries(FISH)) ITEMS[id] = { n: f.n, p: f.p, e: 8, k: 'fish', d: `Lives in the ${f.at.join(' and ')}.` };

// Jam ids look like "jam:grape", so the price and colour follow the crop it was made from.
function item(id) {
  if (id.startsWith('jam:')) {
    const c = id.slice(4);
    return ITEMS[id] ||= { n: ITEMS[c].n + ' jam', p: ITEMS[c].p * 2 + 45, e: 30, k: 'jam', d: 'Made in your preserves jar.' };
  }
  return ITEMS[id];
}

const FORAGE = [['primrose', 'leek'], ['raspberry', 'poppy'], ['mushroom', 'hazelnut'], ['snowdrop', 'snowdrop']];

const CRAFT = [
  { id: 'furnace', make: 1, need: [['stone', 20], ['copper', 4]] },
  { id: 'slab', make: 4, need: [['stone', 2]] },
  { id: 'fence', make: 4, need: [['wood', 3]] },
  { id: 'lantern', make: 1, need: [['wood', 5], ['coal', 1]] },
  { id: 'sprinkler', make: 1, need: [['cubar', 1], ['stone', 8]] },
  { id: 'jar', make: 1, need: [['wood', 20], ['stone', 12], ['cubar', 1]] },
  { id: 'bait', make: 5, need: [['shell', 1]] },
  { id: 'hive', make: 1, need: [['wood', 30], ['cubar', 1], ['wildberry', 4]] }
];
const COOK = [
  { id: 'grilled', make: 1, need: [['anyfish', 1]] },
  { id: 'salad', make: 1, need: [['anycrop', 1], ['anyforage', 1]] },
  { id: 'omelette', make: 1, need: [['egg', 2], ['milk', 1]] },
  { id: 'tart', make: 1, need: [['anyberry', 2], ['egg', 1]] },
  { id: 'chowder', make: 1, need: [['anyfish', 2], ['milk', 1]] },
  { id: 'pie', make: 1, need: [['pumpkin', 1], ['egg', 1], ['milk', 1]] },
  { id: 'stew', make: 1, need: [['glowcap', 2], ['milk', 1]] },
  { id: 'curry', make: 1, need: [['pepper', 2], ['egg', 1], ['milk', 1]] }
];
const GROUPS = {
  anyfish:   { n: 'any fish', ids: Object.keys(FISH).filter(f => f !== 'moonkoi') },
  anycrop:   { n: 'any root or leaf crop', ids: ['radish', 'potato', 'beet', 'kale', 'tomato', 'corn'] },
  anyforage: { n: 'any foraged plant', ids: ['leek', 'primrose', 'raspberry', 'mushroom', 'hazelnut', 'poppy', 'snowdrop', 'wildberry'] },
  anyberry:  { n: 'any berries', ids: ['strawberry', 'blueberry', 'raspberry', 'grape', 'wildberry'] }
};

// Smelting: minutes is game time for each one made.
const SMELT = [
  { id: 'cubar', need: [['copper', 3], ['coal', 1]], minutes: 40 },
  { id: 'febar', need: [['iron', 3], ['coal', 1]], minutes: 60 },
  { id: 'coal', need: [['wood', 6]], minutes: 20 },
  { id: 'glass', need: [['stone', 4], ['coal', 1]], minutes: 30 }
];
const CAN_HOLDS = [0, 16, 40, 90];           // tiles of water by watering can level

const UPGRADES = {
  can:  [null, null, { cost: 500, bar: 'cubar', n: 3, d: 'Holds 40 instead of 16 and waters 3 tiles in a row' }, { cost: 1800, bar: 'febar', n: 4, d: 'Holds 90 and waters a 3 by 3 patch' }],
  hoe:  [null, null, { cost: 400, bar: 'cubar', n: 3, d: 'Tills 3 tiles in a row' }, { cost: 1600, bar: 'febar', n: 4, d: 'Tills a 3 by 3 patch' }],
  axe:  [null, null, { cost: 350, bar: 'cubar', n: 3, d: 'Chops twice as fast' }, { cost: 1300, bar: 'febar', n: 4, d: 'Chops three times as fast' }],
  pick: [null, null, { cost: 350, bar: 'cubar', n: 3, d: 'Breaks rock twice as fast' }, { cost: 1300, bar: 'febar', n: 4, d: 'Breaks rock three times as fast' }]
};
const RODS = [null, null, { cost: 550, d: 'Bigger catch zone' }, { cost: 1900, d: 'Much bigger catch zone, slower fish' }];

const ANIMALS = {
  chicken: { n: 'Hen', cost: 350, home: 'coop', gives: 'egg', every: 1, max: 6 },
  cow:     { n: 'Cow', cost: 1100, home: 'barn', gives: 'milk', every: 1, max: 4 },
  sheep:   { n: 'Sheep', cost: 1500, home: 'barn', gives: 'wool', every: 2, max: 4 }
};
const PET_NAMES = ['Biscuit', 'Clover', 'Pepper', 'Maple', 'Nettle', 'Dumpling', 'Juniper', 'Pebble', 'Tansy', 'Waffle', 'Barley', 'Plum', 'Sorrel', 'Button', 'Acorn', 'Mochi'];

const PEOPLE = {
  odette: {
    n: 'Odette', job: 'General store', home: [55, 14], shop: 'odette',
    look: { skin: '#e8b48c', hair: '#7c3f2c', style: 'bun', shirt: '#d9604f', pants: '#5b3a57', apron: '#fff1dc' },
    likes: ['strawberry', 'primrose', 'poppy', 'tart', 'grape'], hates: ['boot', 'stone'],
    gift: ['bread', 5],
    lines: ['Seeds go in the ground, coins go in the jar. That is the whole business.', 'Water before noon and you will never forget to do it after.', 'My grandmother farmed your land. She talked to the radishes.', 'Anything you leave in your shipping box, I collect overnight.', 'A crop that keeps giving costs more up front. Do the sums!'],
    rain: 'Lovely rain. That is a morning of watering you can spend fishing.',
    warm: ['You have made this valley feel busy again.', 'I put your vegetables right in the front window.']
  },
  bram: {
    n: 'Bram', job: 'Rancher', home: [66, 27], shop: 'bram',
    look: { skin: '#c98d62', hair: '#3a2a2a', style: 'short', shirt: '#4d7ea8', pants: '#6b4a35', hat: 'straw', beard: 1 },
    likes: ['corn', 'milk', 'pumpkin', 'pie', 'beet'], hates: ['boot', 'sardine'],
    gift: ['hay', 25],
    lines: ['Pet them every day. They remember.', 'Animals graze when it is dry. In rain or snow they need hay in the trough.', 'A happy cow gives twice, some mornings.', 'Your old coop is still sound. It just wants wood, stone and a bit of patience.', 'Hens first. Everybody should start with hens.'],
    rain: 'Trough full? They will not go out and graze in this.',
    warm: ['The herd perks up when you walk past. So do I.', 'You have a good hand with animals. That cannot be taught.']
  },
  sunniva: {
    n: 'Sunniva', job: 'Smith', home: [64, 14], shop: 'sunniva',
    look: { skin: '#8a5a3f', hair: '#e8e0d5', style: 'long', shirt: '#5a5f73', pants: '#2f3346', apron: '#a8643a' },
    likes: ['gem', 'copper', 'mushroom', 'omelette', 'sunflower'], hates: ['boot', 'egg'],
    gift: ['copper', 8],
    lines: ['I work in bars, not ore. Build a furnace, feed it coal, and bring me what comes out.', 'The quarry fills back in overnight. I have stopped asking how.', 'There is iron in the cave past your barn. There are also spiders. Gorm at the entrance sells swords.', 'Watch a spider before you swing. It crouches, then it jumps.', 'A sprinkler is just a watering can that wakes up before you do.', 'Heat, hammer, water, repeat.'],
    rain: 'Rain on a hot tin roof. Best sound there is.',
    warm: ['I made you a set of hinges. You do not need hinges. Take them anyway.', 'You swing a pick like you mean it now.']
  },
  tove: {
    n: 'Tove', job: 'Fisher', home: [31, 47], shop: 'tove',
    look: { skin: '#f0c4a0', hair: '#d99a3c', style: 'short', shirt: '#e8b23a', pants: '#35566b', hat: 'cap', hatc: '#35566b' },
    likes: ['chowder', 'shell', 'squid', 'potato', 'bream'], hates: ['boot', 'wool'],
    gift: ['bait', 25],
    lines: ['Hold to lift the bar, let go to drop it. Keep the fish inside and be gentle.', 'Different water, different fish. Try the pond, the river and the dock.', 'Some fish only come out in the rain.', 'They say something silver swims in your pond after dark.', 'Eels at night. Do not ask me why eels do anything.'],
    rain: 'Rain! Catfish weather. What are you doing talking to me?',
    warm: ['I saved you the good end of the dock.', 'You are the only person I would share a boat with. If I had a boat.']
  },
  maren: {
    n: 'Maren', job: 'Furniture maker', home: [65, 36], shop: 'maren',
    look: { skin: '#d9a077', hair: '#c8455a', style: 'bun', shirt: '#5a9f6a', pants: '#4a4560', apron: '#e9c46a' },
    likes: ['silk', 'wood', 'wool', 'poppy', 'pie'], hates: ['boot', 'coal'],
    gift: ['silk', 6],
    lines: ['A chair is a promise that you will sit down eventually.', 'Bring your house measurements. Or do not. I will know.', 'A comfortable home gives you more energy in the morning. That is just sleep.', 'Everything I sell can be moved, flipped or put away. Change your mind as often as you like.', 'I pay attention to corners. Most people waste a good corner.'],
    rain: 'Good weather for staying in. Do you have anywhere nice to stay in?',
    warm: ['Your place is starting to look like you. I mean that kindly.', 'I built a shelf and thought of you. It is a very steady shelf.']
  },
  pim: {
    n: 'Pim', job: 'Explorer, aged nine', home: [58, 20],
    look: { skin: '#f0c4a0', hair: '#4a2f4a', style: 'messy', shirt: '#6fb072', pants: '#8a5a3a', small: 1 },
    likes: ['raspberry', 'blueberry', 'hazelnut', 'snowdrop', 'boot', 'gem'], hates: ['kale', 'leek'],
    gift: ['gem', 1],
    lines: ['I found a beetle. It is mine. You can look at it, though.', 'The forest has different snacks every season. I have tried nearly all of them.', 'Did you know your cat visits everyone? Everyone!', 'If you walk on stones you go faster. That is science.', 'The notice board has jobs on it. I am not allowed to do them.'],
    rain: 'I am counting puddles. Do not splash number forty.',
    warm: ['You are officially in my club. It has two members.', 'I named my beetle after you!']
  }
};

const GOALS = [
  { id: 'plant', t: 'Till soil and plant 6 seeds', hint: 'Pick the hoe, use it on grass near your house, then hold the seeds.', at: s => s.stats.planted, of: 6, pay: 50 },
  { id: 'water', t: 'Water your crops 6 times', hint: 'Crops only grow after a watered day.', at: s => s.stats.watered, of: 6, pay: 50 },
  { id: 'meet', t: 'Say hello to all 6 villagers', hint: 'Follow the path east over the bridge. Maren’s workshop is south of the square, and Tove lives on the beach.', at: s => Object.values(s.people).filter(p => p.met).length, of: 6, pay: 150 },
  { id: 'fish', t: 'Catch a fish', hint: 'Hold the rod and face the pond, the river or the sea.', at: s => s.stats.fish, of: 1, pay: 100 },
  { id: 'ship', t: 'Sell 10 things in the shipping box', hint: 'The box stands beside your house. You are paid overnight.', at: s => s.stats.shipped, of: 10, pay: 150 },
  { id: 'coop', t: 'Repair the old coop', hint: 'Bring 30 wood and 15 stone to the coop door.', at: s => +!!s.built.coop, of: 1, pay: 250 },
  { id: 'hen', t: 'Bring home your first hen', hint: 'Bram sells animals in the south of the village.', at: s => s.animals.length, of: 1, pay: 100 },
  { id: 'home', t: 'Buy 3 things for your house', hint: 'Maren sells furniture, wallpaper and floors south of the village square. Use Decorate at home to move things.', at: s => s.stats.furnished, of: 3, pay: 200 },
  { id: 'smelt', t: 'Smelt 3 metal bars', hint: 'Make a furnace from the Craft page and place it on your farm. Ore and coal come from the cave past your barn, or from Sunniva.', at: s => s.stats.smelted, of: 3, pay: 200 },
  { id: 'tool', t: 'Upgrade a tool', hint: 'Take metal bars to Sunniva.', at: s => +Object.values(s.tools).some(l => l > 1), of: 1, pay: 200 },
  { id: 'sword', t: 'Get yourself a sword', hint: 'Gorm, just inside the cave, sells a training sword.', at: s => +s.bag.concat(s.chest).some(b => b && ITEMS[b[0]].k === 'sword'), of: 1, pay: 100 },
  { id: 'spiders', t: 'Defeat 8 cave spiders', hint: 'Web Hollow, the first door in the cave, is open. Step aside when a spider crouches, then swing.', at: s => s.stats.spiders, of: 8, pay: 300 },
  { id: 'cook', t: 'Cook a meal at home', hint: 'Use the stove in your house.', at: s => s.stats.cooked, of: 1, pay: 150 },
  { id: 'friend', t: 'Reach 3 hearts with someone', hint: 'Talk every day and bring gifts they like.', at: s => Math.max(...Object.values(s.people).map(p => Math.floor(p.pts / 100))), of: 3, pay: 400 },
  { id: 'barn', t: 'Rebuild the barn', hint: 'Bring 80 wood, 40 stone and 800 gold to the barn door.', at: s => +!!s.built.barn, of: 1, pay: 500 },
  { id: 'brood', t: 'Defeat the brood mother', hint: 'She nests at the far end of the cave and holds the key to the quarry gate. Bring food and a good sword.', at: s => s.stats.brood, of: 1, pay: 800 },
  { id: 'species', t: 'Catch 8 kinds of fish', hint: 'Season, weather, time and place all matter.', at: s => Object.keys(FISH).filter(f => s.found[f]).length, of: 8, pay: 700 },
  { id: 'rich', t: 'Earn 15,000 gold in total', hint: 'Jam, cooking and animals pay best.', at: s => s.stats.earned, of: 15000, pay: 1500 }
];

// ---------- the house ----------
// w and h: floor tiles it covers. kind: floor (you walk around it), rug (you walk on it) or wall (hangs up).
// c: comfort. use: what happens when you use it. glow: light at night.
const FURNITURE = {
  gym:       { n: 'Training bench', w: 2, h: 1, cost: 1200, c: 3, use: 'gym', cat: 'Bedroom', d: 'One workout a day' },
  bed:       { n: 'Oak bed', w: 2, h: 2, cost: 400, c: 6, use: 'sleep', cat: 'Bedroom' },
  bed_rose:  { n: 'Rose bed', w: 2, h: 2, cost: 750, c: 10, use: 'sleep', cat: 'Bedroom' },
  bed_master:{ n: 'Master bed', w: 3, h: 2, cost: 1200, c: 12, use: 'sleep', cat: 'Bedroom' },
  bed_canopy:{ n: 'Silk canopy bed', w: 2, h: 2, cost: 1600, c: 18, use: 'sleep', cat: 'Bedroom', need: [['silk', 6]] },
  wardrobe:  { n: 'Wardrobe', w: 2, h: 1, cost: 520, c: 5, use: 'dress', cat: 'Bedroom', d: 'Change your look' },
  dresser:   { n: 'Dresser', w: 2, h: 1, cost: 340, c: 5, cat: 'Bedroom' },
  nightstand:{ n: 'Nightstand', w: 1, h: 1, cost: 160, c: 3, glow: 1, cat: 'Bedroom' },
  chest:     { n: 'Storage chest', w: 1, h: 1, cost: 300, c: 2, use: 'chest', cat: 'Bedroom', d: 'Holds 24 stacks' },
  stove:     { n: 'Iron stove', w: 2, h: 1, cost: 450, c: 4, use: 'cook', glow: 1, cat: 'Kitchen' },
  counter:   { n: 'Kitchen counter', w: 2, h: 1, cost: 280, c: 3, cat: 'Kitchen' },
  sink:      { n: 'Kitchen sink', w: 2, h: 1, cost: 320, c: 4, use: 'fill', cat: 'Kitchen', d: 'Refills your watering can' },
  table:     { n: 'Dining table', w: 2, h: 1, cost: 240, c: 4, cat: 'Kitchen' },
  roundtable:{ n: 'Tea table', w: 1, h: 1, cost: 180, c: 4, cat: 'Kitchen' },
  chair:     { n: 'Oak chair', w: 1, h: 1, cost: 90, c: 2, cat: 'Living room' },
  armchair:  { n: 'Armchair', w: 1, h: 1, cost: 260, c: 5, cat: 'Living room' },
  sofa:      { n: 'Long sofa', w: 2, h: 1, cost: 520, c: 8, cat: 'Living room' },
  bookcase:  { n: 'Bookcase', w: 2, h: 1, cost: 380, c: 6, use: 'read', cat: 'Living room', d: 'Farming tips inside' },
  fireplace: { n: 'Stone fireplace', w: 2, h: 1, cost: 900, c: 12, glow: 1, cat: 'Living room' },
  clock:     { n: 'Grandfather clock', w: 1, h: 1, cost: 420, c: 6, cat: 'Living room' },
  gramophone:{ n: 'Gramophone', w: 1, h: 1, cost: 480, c: 6, use: 'music', cat: 'Living room', d: 'Turns the music on and off' },
  aquarium:  { n: 'Aquarium', w: 2, h: 1, cost: 850, c: 10, glow: 1, cat: 'Living room' },
  floorlamp: { n: 'Floor lamp', w: 1, h: 1, cost: 220, c: 4, glow: 1, cat: 'Living room' },
  catbed:    { n: 'Cat basket', w: 1, h: 1, cost: 150, c: 4, cat: 'Living room' },
  fern:      { n: 'Potted fern', w: 1, h: 1, cost: 90, c: 3, cat: 'Plants' },
  bigleaf:   { n: 'Broadleaf plant', w: 1, h: 1, cost: 180, c: 5, cat: 'Plants' },
  flowers:   { n: 'Flower stand', w: 1, h: 1, cost: 140, c: 4, cat: 'Plants' },
  rug_teal:  { n: 'Teal rug', w: 3, h: 2, cost: 200, c: 4, kind: 'rug', cat: 'Rugs' },
  rug_red:   { n: 'Festival rug', w: 4, h: 3, cost: 420, c: 7, kind: 'rug', cat: 'Rugs' },
  rug_round: { n: 'Round wool rug', w: 3, h: 3, cost: 340, c: 6, kind: 'rug', cat: 'Rugs' },
  window:    { n: 'Curtained window', w: 2, h: 1, cost: 260, c: 4, kind: 'wall', cat: 'On the wall' },
  art_hill:  { n: 'Hill painting', w: 2, h: 1, cost: 180, c: 3, kind: 'wall', cat: 'On the wall' },
  art_sea:   { n: 'Sea painting', w: 1, h: 1, cost: 120, c: 3, kind: 'wall', cat: 'On the wall' },
  shelf:     { n: 'Wall shelf', w: 2, h: 1, cost: 160, c: 3, kind: 'wall', cat: 'On the wall' },
  mirror:    { n: 'Brass mirror', w: 1, h: 1, cost: 200, c: 4, kind: 'wall', cat: 'On the wall' },
  trophy:    { n: 'Mounted perch', w: 1, h: 1, cost: 240, c: 4, kind: 'wall', cat: 'On the wall' }
};
const WALLS = {
  cream:  { n: 'Cream stripe', cost: 0, a: '#ecd3a8', b: '#f5e2bf', trim: '#8a5a3c', pat: 'stripe' },
  sage:   { n: 'Sage leaf', cost: 250, a: '#9dbb93', b: '#7fa27a', trim: '#6d4a34', pat: 'leaf' },
  sky:    { n: 'Sky dot', cost: 250, a: '#a9cbdc', b: '#dcecf2', trim: '#5d6f8c', pat: 'dot' },
  rose:   { n: 'Rose garden', cost: 350, a: '#eebfb8', b: '#d8857f', trim: '#7d3f45', pat: 'leaf' },
  timber: { n: 'Log cabin', cost: 400, a: '#a8734a', b: '#8a5a3a', trim: '#5a3829', pat: 'log' },
  night:  { n: 'Starry night', cost: 500, a: '#3d3f73', b: '#f6d98a', trim: '#2a2a50', pat: 'star' }
};
const FLOORS = {
  oak:     { n: 'Oak boards', cost: 0, c: ['#8f5f3e', '#b17b4e', '#bd8857', '#c9955f'], pat: 'board' },
  dark:    { n: 'Walnut boards', cost: 250, c: ['#4d3230', '#684540', '#74504a', '#825c53'], pat: 'board' },
  herring: { n: 'Herringbone', cost: 400, c: ['#96683f', '#b8854f', '#cb9a60', '#dcb079'], pat: 'herring' },
  tile:    { n: 'Checker tile', cost: 350, c: ['#a8a2ae', '#c7705c', '#f1e6d6', '#ffffff'], pat: 'check' },
  slate:   { n: 'Blue slate', cost: 350, c: ['#4d566e', '#69748d', '#7a86a0', '#8d99b2'], pat: 'stone' }
};
const HOUSE_SIZES = [{ w: 13, h: 10 }, { w: 18, h: 12, cost: 3500, wood: 80, stone: 40 }];
const TIPS = ['Strawberries, tomatoes, blueberries and grapes keep giving after the first harvest.', 'Plant pumpkins on the first days of autumn. They take 9 watered days.', 'A jam jar more than doubles what a crop is worth.', 'Iron only comes from the cave. Copper and coal come from both the cave and the quarry.', 'Spiders crouch before they jump. Step to the side, then hit them while they rest.', 'Six wood in the furnace makes one coal.', 'Meals give back health as well as energy.', 'The moon koi only rises in the pond after 7 PM.', 'Each dungeon boss returns a week after it is beaten.', 'The boss gate only opens once every enemy on the floor is beaten.', 'Cracked walls, crevices and flames in the dungeons hide chests. Come back with new abilities.', 'A cooked meal gives a 20% boost until you sleep. Only the last one counts.', 'A training bench from Maren gives you one workout a day.'];
