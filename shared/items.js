// Everything that can sit in a bag. Gear is rolled per item; the rest stacks.
import { DROPS, BOSS_CARDS, HUNTER, statText } from './loot.js';
import { FLY, COSTUME, RING_COST } from './play.js';
export { DROPS, BOSS_CARDS, HUNTER, statText };
export const STACK = 999, BAG_SIZE = 48, STORE_SIZE = 96;
export const ITEMS = {
  potion: { name: 'Dew Potion', cat: 'use', w: 1, price: 12, c: '#e8402e', desc: 'Restores 40% health. Drink with Q.', use: { hp: 0.4 }, cd: 8 },
  tonic: { name: 'Sap Tonic', cat: 'use', w: 1, price: 16, c: '#2f86e8', desc: 'Restores 60 sap.', use: { sap: 60 }, cd: 8 },
  tea: { name: 'Bristle Tea', cat: 'use', w: 0.5, price: 9, c: '#4fc23a', desc: 'Refills stamina at once.', use: { stam: 100 }, cd: 8 },
  elixir: { name: 'Ember Elixir', cat: 'use', w: 1, price: 60, c: '#f5b32a', desc: '20% more damage for one minute.', use: { buff: 'elixir', dur: 60 }, cd: 20 },
  ward: { name: 'Stone Draught', cat: 'use', w: 1, price: 60, c: '#a7b4c4', desc: '20% less damage taken for one minute.', use: { buff: 'ward', dur: 60 }, cd: 20 },
  scroll: { name: 'Homeward Wing', cat: 'use', w: 0.2, price: 25, c: '#5f9ad8', desc: 'Carries you to your home waystone. Not usable in a fight.', use: { home: true }, cd: 10 },
  spell: { name: 'Scroll of Shielding', cat: 'use', w: 0.2, price: 55, c: '#c08a5a', desc: 'Raises a barrier of light: half damage for 15 seconds.', use: { guard: 15 }, cd: 60 },
  evergold: { name: 'Evergold Leaf', cat: 'use', w: 0.1, price: 120, c: '#e8a51e', desc: 'Keep it in your bag. If you fall, it lets you stand up where you are.' },
  berry: { name: 'Berries', cat: 'food', w: 0.1, price: 1, c: '#e0304a', desc: 'A light snack. Horses love them.', food: 10, heal: 0.02 },
  bread: { name: 'Hearth Bread', cat: 'food', w: 0.4, price: 8, c: '#d9a35a', desc: 'Filling and plain.', food: 35, heal: 0.08 },
  stew: { name: 'Stew', cat: 'food', w: 0.8, price: 18, c: '#b8652f', desc: 'Very filling. Restores 30% health.', food: 60, heal: 0.3 },
  feast: { name: 'Royal Feast', cat: 'food', w: 1.2, price: 55, c: '#ffcf6a', desc: 'Fills you completely. Health recovers three times faster for five minutes.', food: 100, heal: 0.5, buff: 'fed', dur: 300 },
  morsel: { name: 'Morsels', cat: 'mat', w: 0.3, price: 3, c: '#c97a5a', desc: 'Raw meat and mushroom. Cook it.' },
  wood: { name: 'Wood', cat: 'mat', w: 0.3, price: 1, c: '#9a6a3c', desc: 'From felled trees.' },
  stone: { name: 'Stone', cat: 'mat', w: 0.5, price: 1, c: '#a79b90', desc: 'From mined boulders.' },
  ore: { name: 'Iron Ore', cat: 'mat', w: 0.6, price: 6, c: '#c08a6a', desc: 'Found inside boulders. Smiths use it for everything.' },
  crystal: { name: 'Crystal', cat: 'mat', w: 0.3, price: 20, c: '#a45cf0', desc: 'Raises the quality of gear. From chests, bosses and lucky mining.' },
  essence: { name: 'Wild Essence', cat: 'mat', w: 0.1, price: 14, c: '#c98bff', desc: 'What is left of a strong creature. Used for enchanting.' },
  herb: { name: 'Glowing Herbs', cat: 'mat', w: 0.1, price: 4, c: '#7fffb0', desc: 'Picked from glowing flowers. Brew them into potions.' },
};
for (const [k, F] of Object.entries(FLY)) if (F.price) ITEMS['y_' + k] = { name: F.name, cat: 'fly', w: 1, price: F.price, c: F.c, desc: `${F.desc} Speed ${F.speed}${F.lift ? ', climbs while you hold Space' : ', glides only'}.`, wear: 'fly' };
for (const [k, C] of Object.entries(COSTUME)) ITEMS['o_' + k] = { name: C.name, cat: 'cos', w: 0.5, price: C.price, c: C.c, desc: C.desc, wear: 'cos' };
ITEMS.vow = { name: 'Promise Ring', cat: 'cos', w: 0.1, price: RING_COST, c: '#ffe08a', desc: 'Ask the one you love. Used at the chapel in Petalhaven.' };
const TROPHY = { verdant: ['Amber Antler', '#e8b45a'], frost: ['Winter Pelt', '#dcecf8'], solara: ['Desert Chitin', '#d98f4a'], thal: ['Abyss Pearl', '#f0c8ff'], ember: ['Living Cinder', '#ff6a2a'], shadow: ['Cursed Bone', '#cfc8b8'], aether: ['Sky Plume', '#fff0b0'] };
for (const [k, [name, c]] of Object.entries(TROPHY)) ITEMS['t_' + k] = { name, cat: 'mat', w: 0.2, price: 12, c, desc: 'A regional trophy. Craft strong gear with it, or sell it.', trophy: k };
export const CARDS = {};
{ let i = 0; for (const [k, [name, c, pic, fit, p]] of Object.entries(DROPS)) { ITEMS['d_' + k] = { name, cat: 'mat', w: 0.1, price: 3 + Math.floor(i / 2), c, pic, drop: k }; CARDS[k] = { fit, p, c }; i++; } for (const [k, [fit, p]] of Object.entries(BOSS_CARDS)) CARDS[k] = { fit, p, c: '#ffb545', boss: true }; for (const [k, C] of Object.entries(CARDS)) ITEMS['c_' + k] = { name: 'Card', cat: 'card', w: 0.1, price: C.boss ? 1200 : 240, c: C.c, card: k }; }
export const CATS = { gear: 'Equipment', use: 'Consumable', food: 'Food', mat: 'Material', card: 'Card', cos: 'Costume', fly: 'Flying' };
export const catOf = it => it.k ? ITEMS[it.k].cat : 'gear';
export const weightOf = it => it.k ? ITEMS[it.k].w * it.n : { weapon: 6, shield: 7, armor: 9, helmet: 4, gloves: 2, boots: 3 }[it.slot] ?? 1;

export const RARITY = [
  { name: 'Common', color: '#cfc6b0', mul: 1 }, { name: 'Fine', color: '#7fd06a', mul: 1.25 },
  { name: 'Rare', color: '#5db4f0', mul: 1.6 }, { name: 'Mythic', color: '#d68cf5', mul: 2.1 }, { name: 'Legendary', color: '#ffb545', mul: 2.8 },
];
export const SLOTS = ['weapon', 'shield', 'helmet', 'armor', 'gloves', 'boots', 'ring', 'necklace', 'charm'];
export const SLOT_NAME = { weapon: 'Weapon', shield: 'Shield', helmet: 'Helmet', armor: 'Armor', gloves: 'Gloves', boots: 'Boots', ring: 'Ring', necklace: 'Necklace', charm: 'Accessory' };
export const ATTR = ['str', 'agi', 'vit', 'int', 'dex', 'luk'];
const PRE = [['Worn', 'Plain', 'Mossy'], ['Sturdy', 'Dewlit', 'Keen'], ['Sunkissed', 'Thornwoven', 'Moonpetal'], ['Skysong', 'Heartwood', 'Everbloom'], ['Rootbound', 'Dawnforged', 'Reachborn']];
const NAMES = {
  weapon: { thornguard: ['Thornblade', 'Briar Cleaver', 'Barkblade', 'Twinthorns', 'Mountain Maul'], sunweaver: ['Sunstaff', 'Ember Rod', 'Daywand', 'Dawnstring Bow'], mender: ['Bloomstaff', 'Willow Crook', 'Seedcaller', 'Willowsong Bow'] },
  armor: ['Leafmail', 'Petalcoat', 'Bark Vest'], charm: ['Acorn Charm', 'River Stone', 'Feather Knot'], shield: ['Oak Buckler', 'Turtle Guard', 'Rootwall'], helmet: ['Warden Helm', 'Beetle Cap', 'Ridge Helm'],
  gloves: ['Grip Wraps', 'Vine Gauntlets', 'Moss Mitts'], boots: ['Trail Boots', 'Hopper Boots', 'Stone Treads'], ring: ['Vine Ring', 'Sunstone Band', 'Echo Ring'], necklace: ['Seed Necklace', 'Moon Pendant', 'River Choker'],
};
/** What shape a weapon has: its name says so. */
const SHAPE = [[/Cleaver|Sunsting|Cinderheart/, 'axe'], [/Barkblade|Winterbite|Graveshard/, 'katana'], [/Twinthorns|Briarfang/, 'daggers'], [/Maul|Tidesong/, 'hammer']];
export const weaponKind = it => it.cls === 'thornguard' ? SHAPE.find(([r]) => r.test(it.name ?? ''))?.[1] ?? 'sword' : /Bow|Skypiercer|Dewthorn/.test(it.name ?? '') ? 'bow' : 'staff';
export const ENCHANTS = {
  sharp: { name: 'Sharp', desc: '+6% power', p: { atkP: 6 } }, vital: { name: 'Vital', desc: '+6% health', p: { hpP: 6 } }, swift: { name: 'Swift', desc: '+5% attack speed', p: { aspd: 5 } }, lucky: { name: 'Lucky', desc: '+4% critical', p: { crit: 4 } },
  leech: { name: 'Leeching', desc: 'Heals 2% of damage dealt', p: { leech: 2 } }, thorny: { name: 'Thorny', desc: 'Returns 12% of damage taken', p: { thorns: 12 } }, warded: { name: 'Warded', desc: '+8% defence', p: { defP: 8 } }, focus: { name: 'Focused', desc: '+15 maximum sap', p: { sapMax: 15 } },
};
export const MAX_UP = 10, UP_CHANCE = [1, 1, 1, 1, 0.85, 0.7, 0.55, 0.42, 0.3, 0.2];
export const upCost = it => ({ gold: 15 + it.lvl * 6 * (1 + (it.up ?? 0)), ore: 1 + (it.up ?? 0) + Math.floor(it.lvl / 12) });
export const rareCost = it => ({ gold: 80 + it.lvl * 25 * (it.rar + 1), crystal: 2 + it.rar * 3 });
export const enchantCost = it => ({ gold: 40 + it.lvl * 12, essence: 3 + it.rar });
export const repairCost = it => Math.ceil((it.max - it.dur) / it.max * (6 + it.lvl * 3) * (1 + it.rar * 0.3));
const MAXDUR = r => 80 + r * 30;
/** Main numbers for a piece of gear; recomputed when its quality rises. */
function base(it, m) {
  const l = it.lvl, R = Math.round; it.atk = it.hp = it.crit = it.def = 0;
  if (it.slot === 'weapon') it.atk = R((3 + l * 1.5) * m);
  if (it.slot === 'armor') { it.hp = R((14 + l * 8) * m); it.def = R((2 + l * 0.9) * m); }
  if (it.slot === 'charm') { it.crit = R((3 + l * 0.12) * m); it.hp = R((4 + l * 2) * m); }
  if (it.slot === 'shield') { it.def = R((3 + l * 1.1) * m); it.hp = R((5 + l * 2) * m); }
  if (it.slot === 'helmet') { it.def = R((1 + l * 0.6) * m); it.hp = R((6 + l * 3) * m); }
  if (it.slot === 'gloves') { it.atk = R((1 + l * 0.3) * m); it.def = R((1 + l * 0.3) * m); }
  if (it.slot === 'boots') { it.def = R((1 + l * 0.5) * m); it.hp = R((3 + l * 1.5) * m); }
  if (it.slot === 'ring') { it.atk = R((1 + l * 0.25) * m); it.crit = R(2 * m); }
  if (it.slot === 'necklace') { it.hp = R((5 + l * 2.5) * m); it.def = R((1 + l * 0.2) * m); }
  it.value = R((4 + l * 3) * RARITY[it.rar].mul ** 2);
}
function bonus(it, R) { it.st ??= {}; const n = Math.max(0, it.rar - Object.keys(it.st).length); for (let i = 0; i < n; i++) { const k = ATTR[Math.floor(R() * 6)]; it.st[k] = (it.st[k] ?? 0) + 1 + Math.floor(it.lvl / 10) + (R() < 0.4 ? 1 : 0); } }
export function rollItem(id, lvl, cls, { slot, min = 0, luck = 0 } = {}, R = Math.random) {
  if (!SLOTS.includes(slot)) slot = SLOTS[Math.floor(R() * SLOTS.length)];
  const q = R() + luck; let rar = q > 0.985 ? 3 : q > 0.88 ? 2 : q > 0.55 ? 1 : 0;
  if (luck >= 0.3 && R() < 0.2) rar = 4;
  rar = Math.max(min, rar);
  const pick = a => a[Math.floor(R() * a.length)], q2 = 0.9 + R() * 0.2;
  const it = { id, slot, rar, lvl, name: pick(PRE[rar]) + ' ' + pick(slot === 'weapon' ? NAMES.weapon[cls] : NAMES[slot]), q: Math.round(q2 * 100) / 100, dur: MAXDUR(rar), max: MAXDUR(rar), up: 0 };
  if (slot === 'weapon') it.cls = cls; base(it, RARITY[rar].mul * q2); bonus(it, R); return it;
}
/** Better quality: new name, bigger numbers, one more bonus. */
export function raiseRarity(it, R = Math.random) { it.rar++; const tail = it.name.split(' ').slice(1).join(' '); it.name = PRE[it.rar][Math.floor(R() * 3)] + ' ' + tail; base(it, RARITY[it.rar].mul * (it.q ?? 1)); bonus(it, R); it.max = MAXDUR(it.rar); it.dur = it.max; }
/** Fills in fields that older saves do not have. */
export function fixGear(it) { it.dur ??= MAXDUR(it.rar); it.max ??= MAXDUR(it.rar); it.up ??= 0; it.st ??= {}; it.def ??= 0; return it; }
export const gearMul = it => it.dur <= 0 ? 0 : 1 + 0.06 * (it.up ?? 0);
export const fullName = it => it.k ? ITEMS[it.k].name : `${it.up ? '+' + it.up + ' ' : ''}${it.en ? ENCHANTS[it.en].name + ' ' : ''}${it.name}`;

export const RECIPES = [
  ...Object.entries(HUNTER).map(([k, [name, en, lv, cost]]) => ({ id: 'w_' + k, cat: 'Weapons', name, cost: { ...cost, ore: 4 + Math.floor(lv[0] / 4), wood: 6 }, gear: 'weapon', min: 2, hunter: name, en, lv, desc: `A Rare or better weapon for your calling, level ${lv[0]} to ${lv[1]}. Always ${ENCHANTS[en].name}: ${ENCHANTS[en].desc}.` })),
  { id: 'fire', cat: 'Camp', name: 'Campfire', cost: { wood: 6, stone: 3 }, desc: 'Burns for 3 minutes. Heals everyone beside it, and you can cook on it.' },
  { id: 'stew', cat: 'Camp', name: 'Stew', cost: { morsel: 1, berry: 2 }, fire: true, give: 'stew', desc: ITEMS.stew.desc },
  { id: 'feast', cat: 'Camp', name: 'Royal Feast', cost: { morsel: 4, berry: 6, herb: 2 }, fire: true, give: 'feast', desc: ITEMS.feast.desc },
  { id: 'cart', cat: 'Camp', name: 'Carriage', cost: { wood: 30, stone: 8 }, horse: true, once: true, desc: 'Your horse pulls it, and three friends can ride along.' },
  { id: 'potion', cat: 'Alchemy', name: 'Dew Potion', cost: { herb: 2, berry: 1 }, give: 'potion', desc: ITEMS.potion.desc },
  { id: 'tonic', cat: 'Alchemy', name: 'Sap Tonic', cost: { herb: 2, wood: 2 }, give: 'tonic', desc: ITEMS.tonic.desc },
  { id: 'elixir', cat: 'Alchemy', name: 'Ember Elixir', cost: { herb: 4, essence: 2 }, give: 'elixir', desc: ITEMS.elixir.desc },
  { id: 'ward', cat: 'Alchemy', name: 'Stone Draught', cost: { herb: 4, essence: 1, stone: 4 }, give: 'ward', desc: ITEMS.ward.desc },
  { id: 'scroll', cat: 'Alchemy', name: 'Homeward Wing', cost: { herb: 1, wood: 3 }, give: 'scroll', desc: ITEMS.scroll.desc },
  ...SLOTS.map(s => ({ id: 'g_' + s, cat: 'Gear', name: SLOT_NAME[s], cost: { weapon: { ore: 6, wood: 8 }, shield: { ore: 5, wood: 8 }, helmet: { ore: 4, stone: 4 }, armor: { ore: 7, wood: 4 }, gloves: { ore: 3, wood: 3 }, boots: { ore: 3, wood: 4 }, ring: { ore: 3, essence: 1 }, necklace: { ore: 3, essence: 1 }, charm: { wood: 6, essence: 1 } }[s], gear: s, min: 1, desc: 'Fine or better, made for your level.' })),
  ...Object.entries(TROPHY).map(([k, [name]]) => ({ id: 'm_' + k, cat: 'Masterwork', name: `${name} Masterwork`, cost: { ['t_' + k]: 12, crystal: 2, ore: 6 }, gear: 'any', min: 2, desc: 'A random piece, Rare or better, made for your level.' })),
];
export const RSHOP = ['potion', 'tonic', 'tea', 'bread', 'scroll', 'spell', 'evergold', 'ore'];
