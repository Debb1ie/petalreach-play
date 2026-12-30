// Game rules & content shared by server and client.
import { BEASTS, mobHp, mobAtk, mobXp, mobGold, mobPer } from './mobs.js';
import { SLOTS, SLOT_NAME, gearMul, ENCHANTS, ATTR, RECIPES, ITEMS, CARDS, statText } from './items.js';
import { REGIONS, FOLK } from './regions.js';
export * from './play.js'; export * from './items.js'; export * from './look.js'; export { mobHp, mobAtk, mobXp, mobGold, mobPer };
export const MAX_LEVEL = 50;
export const xpNeed = l => Math.round(55 * Math.pow(l, 1.55));
export const RUN_SPEED = 7.4, GLIDE_SPEED = 9.2, SPRINT = 1.35, ROLL_COST = 20;

// Skill kinds: cone | nova (around self) | blast (at aim point) | bolt (projectile) | buff | mend | zone
export const CLASSES = {
  thornguard: {
    name: 'Thornguard', tag: 'Melee · Tough', color: '#d9603f', blurb: 'Stands in front. Wide sweeps, bark armour and a root slam that stuns.',
    hp: 130, hpLv: 21, atk: 11, atkLv: 2.3,
    skills: [
      { id: 'sweep', name: 'Sweep', kind: 'cone', range: 3.6, arc: 2.2, mult: 1, cd: 0.5, cost: 0, lv: 1, desc: 'A wide swing with your thornblade.' },
      { id: 'spin', name: 'Bramble Spin', kind: 'nova', radius: 4.6, mult: 1.9, cd: 5, cost: 20, lv: 1, desc: 'Whirl round, striking everything near you.' },
      { id: 'bark', name: 'Barkskin', kind: 'buff', buff: 'guard', dur: 6, cd: 14, cost: 20, lv: 2, desc: 'Take 50% less damage for 6 seconds.' },
      { id: 'rootslam', name: 'Root Slam', kind: 'cone', range: 7.5, arc: 1.2, mult: 2.6, stun: 1.8, cd: 9, cost: 30, lv: 4, desc: 'Split the ground ahead, stunning lesser foes.' },
      { id: 'rally', name: 'Rally', kind: 'mend', radius: 10, heal: 0.28, cd: 20, cost: 35, lv: 6, desc: 'Restore 28% health to you and nearby allies.' },
    ],
  },
  sunweaver: {
    name: 'Sunweaver', tag: 'Ranged · Burst', color: '#e9a821', blurb: 'Hurls gathered daylight. Hits hardest from a safe distance.',
    hp: 90, hpLv: 14, atk: 13, atkLv: 2.8,
    skills: [
      { id: 'sunseed', name: 'Sunseed', kind: 'bolt', range: 24, speed: 26, mult: 0.95, cd: 0.55, cost: 0, lv: 1, desc: 'Fling a seed of light.' },
      { id: 'flare', name: 'Solar Flare', kind: 'blast', range: 20, radius: 4.2, delay: 0.35, mult: 2.1, cd: 5, cost: 22, lv: 1, desc: 'A burst of sunlight where you aim.' },
      { id: 'haste', name: 'Daybreak', kind: 'buff', buff: 'power', dur: 7, cd: 16, cost: 20, lv: 2, desc: 'Deal 35% more damage for 7 seconds.' },
      { id: 'lance', name: 'Dawn Lance', kind: 'cone', range: 19, arc: 0.22, mult: 3.1, cd: 9, cost: 32, lv: 4, desc: 'A piercing line of light.' },
      { id: 'starfall', name: 'Starfall', kind: 'zone', range: 20, radius: 6, dur: 4, tick: 0.5, mult: 0.85, cd: 20, cost: 45, lv: 6, desc: 'Stars rain on an area for 4 seconds.' },
    ],
  },
  mender: {
    name: 'Mender', tag: 'Ranged · Healer', color: '#4fae72', blurb: 'Keeps the party alive. Every bloom heals friends and hurts foes.',
    hp: 105, hpLv: 16, atk: 10, atkLv: 2.2,
    skills: [
      { id: 'leafdart', name: 'Leaf Dart', kind: 'bolt', range: 22, speed: 24, mult: 0.95, cd: 0.55, cost: 0, lv: 1, desc: 'A razor leaf that seeks its mark.' },
      { id: 'bloom', name: 'Bloom', kind: 'mend', radius: 9, heal: 0.24, cd: 6, cost: 25, lv: 1, desc: 'Restore 24% health to everyone near you.' },
      { id: 'snare', name: 'Vine Snare', kind: 'blast', range: 20, radius: 4.5, delay: 0.3, mult: 1.6, stun: 2.4, cd: 9, cost: 24, lv: 2, desc: 'Vines burst up and hold lesser foes.' },
      { id: 'petals', name: 'Petal Storm', kind: 'nova', radius: 6.5, mult: 2.4, cd: 8, cost: 30, lv: 4, desc: 'A whirl of cutting petals.' },
      { id: 'grove', name: 'Sanctuary', kind: 'zone', range: 14, radius: 6, dur: 8, tick: 1, mult: 0.4, heal: 0.07, cd: 24, cost: 45, lv: 6, desc: 'A grove that mends friends and pricks foes for 8 seconds.' },
    ],
  },
};

// ---- skill trees --------------------------------------------------------------------
// Passives: each point adds p. req: [skill or passive id, points needed].
const PV = (id, name, desc, p, lv = 1, req) => ({ id, name, desc, p, lv, req, passive: true, max: 5 });
const PASSIVES = {
  thornguard: [PV('hide', 'Thick Bark', '+3% health', { hpP: 3 }), PV('edge', 'Honed Thorns', '+2% power', { atkP: 2 }), PV('stead', 'Rooted Stance', '+3% defence', { defP: 3 }, 5, ['hide', 3]), PV('fury', 'Quick Hands', '+2% attack speed', { aspd: 2 }, 7, ['edge', 3]), PV('spite', 'Spiteful Sap', 'Returns 4% of damage taken', { thorns: 4 }, 10, ['stead', 2])],
  sunweaver: [PV('focus', 'Bright Focus', '+2% power', { atkP: 2 }), PV('well', 'Deep Well', '+5 maximum sap', { sapMax: 5 }), PV('spark', 'Kindled Spark', '+1.5% critical', { crit: 1.5 }, 5, ['focus', 3]), PV('swiftc', 'Swift Rays', '−2% cooldowns', { cdr: 2 }, 7, ['well', 3]), PV('sear', 'Searing Light', '+6% critical damage', { critD: 6 }, 10, ['spark', 2])],
  mender: [PV('kind', 'Green Fingers', '+4% healing', { healP: 4 }), PV('seed', 'Deep Roots', '+2.5% health', { hpP: 2.5 }), PV('thornm', 'Nettle Edge', '+2% power', { atkP: 2 }, 5), PV('flow', 'Flowing Sap', '+6% sap recovery', { sapReg: 6 }, 7, ['kind', 3]), PV('graft', 'Grafting', 'Heals 0.6% of damage dealt', { leech: 0.6 }, 10, ['thornm', 2])],
};
for (const [k, p] of Object.entries(PASSIVES)) CLASSES[k].passives = p;
export const JOB_LEVEL = 15;
/** Advanced callings, taken at level 15 from Master Aldous. */
export const JOBS = {
  ironbark: { base: 'thornguard', name: 'Ironbark Knight', tag: 'Tank', color: '#8aa0b8', blurb: 'An oak that walks. Holds a boss still while friends work.', p: { hpP: 15, defP: 15 },
    skills: [{ id: 'taunt', name: 'Oaken Challenge', kind: 'nova', radius: 9, mult: 1.4, taunt: 1, cd: 10, cost: 20, lv: 15, desc: 'Foes near you turn on you, and you guard for 3 seconds.' }, { id: 'quake', name: 'Worldroot Quake', kind: 'nova', radius: 8.5, mult: 4.2, stun: 2.2, cd: 16, cost: 45, lv: 20, desc: 'The ground heaves, stunning lesser foes all around you.' }],
    passives: [PV('wall', 'Living Wall', '+4% defence', { defP: 4 }, 15), PV('heart', 'Heartwood', '+4% health', { hpP: 4 }, 15), PV('grit', 'Slow Mending', '+10% health recovery', { hpReg: 10 }, 20, ['heart', 3])] },
  reaver: { base: 'thornguard', name: 'Briar Reaver', tag: 'Berserker', color: '#c8415a', blurb: 'All thorn, no shield. Hits fast and drinks what it spills.', p: { atkP: 14, aspd: 10 },
    skills: [{ id: 'cleave', name: 'Red Harvest', kind: 'cone', range: 5.5, arc: 2.6, mult: 3.6, cd: 7, cost: 24, lv: 15, leech: 12, desc: 'A huge cut that heals you for 12% of the damage.' }, { id: 'frenzy', name: 'Bramble Frenzy', kind: 'buff', buff: 'frenzy', dur: 9, cd: 24, cost: 35, lv: 20, desc: 'Attack 40% faster and deal 20% more damage for 9 seconds.' }],
    passives: [PV('blood', 'Blood Sap', 'Heals 0.8% of damage dealt', { leech: 0.8 }, 15), PV('savage', 'Savagery', '+8% critical damage', { critD: 8 }, 15), PV('rush', 'Headlong', '+1.5% critical, +1% speed', { crit: 1.5, speed: 1 }, 20, ['savage', 3])] },
  solsage: { base: 'sunweaver', name: 'Solar Sage', tag: 'Area magic', color: '#ffb52e', blurb: 'Calls the noon down on whole crowds.', p: { atkP: 12, sapMax: 20 },
    skills: [{ id: 'nova', name: 'Noonburst', kind: 'nova', radius: 8, mult: 4, cd: 9, cost: 32, lv: 15, desc: 'The sun, very briefly, here.' }, { id: 'comet', name: 'Daystar Fall', kind: 'blast', range: 22, radius: 7.5, delay: 0.9, mult: 7.5, cd: 20, cost: 55, lv: 20, desc: 'A falling star. Slow to land, hard to survive.' }],
    passives: [PV('corona', 'Corona', '+2.5% power', { atkP: 2.5 }, 15), PV('reser', 'Reservoir', '+8 maximum sap', { sapMax: 8 }, 15), PV('zenith', 'Zenith', '−2.5% cooldowns', { cdr: 2.5 }, 20, ['corona', 3])] },
  dawnshot: { base: 'sunweaver', name: 'Dawnshot', tag: 'Precision', color: '#ff8a4a', blurb: 'One bright line, exactly where it hurts.', p: { crit: 10, aspd: 12 },
    skills: [{ id: 'volley', name: 'Ray Volley', kind: 'cone', range: 18, arc: 0.7, mult: 3.4, cd: 7, cost: 26, lv: 15, desc: 'A fan of burning rays.' }, { id: 'pierce', name: 'First Light', kind: 'cone', range: 26, arc: 0.16, mult: 7.8, cd: 15, cost: 45, lv: 20, desc: 'A single perfect shot through everything in line.' }],
    passives: [PV('aim', 'Steady Aim', '+2% critical', { crit: 2 }, 15), PV('burn', 'White Heat', '+9% critical damage', { critD: 9 }, 15), PV('fleet', 'Light Step', '+2% speed, +2% attack speed', { speed: 2, aspd: 2 }, 20, ['aim', 3])] },
  lifewarden: { base: 'mender', name: 'Lifewarden', tag: 'Healer', color: '#7fe0a0', blurb: 'Nobody falls today.', p: { healP: 25, hpP: 8 },
    skills: [{ id: 'surge', name: 'Spring Surge', kind: 'mend', radius: 13, heal: 0.42, cd: 12, cost: 38, lv: 15, desc: 'Restore 42% health to everyone near you.' }, { id: 'canopy', name: 'Canopy of Ages', kind: 'zone', range: 14, radius: 8, dur: 10, tick: 1, mult: 0.6, heal: 0.09, cd: 28, cost: 55, lv: 20, desc: 'A great grove that heals strongly for 10 seconds.' }],
    passives: [PV('grace', 'Grace', '+5% healing', { healP: 5 }, 15), PV('spring', 'Endless Spring', '+8% sap recovery', { sapReg: 8 }, 15), PV('shade', 'Kind Shade', '+3% health, +2% defence', { hpP: 3, defP: 2 }, 20, ['grace', 3])] },
  thornwitch: { base: 'mender', name: 'Thornwitch', tag: 'Hexes', color: '#a85fd0', blurb: 'The garden has teeth, and so do you.', p: { atkP: 16, leech: 2 },
    skills: [{ id: 'hex', name: 'Nightshade Hex', kind: 'zone', range: 20, radius: 5.5, dur: 6, tick: 0.5, mult: 0.95, cd: 11, cost: 30, lv: 15, desc: 'Poison blooms gnaw at everything inside.' }, { id: 'wither', name: 'Withering Bloom', kind: 'blast', range: 20, radius: 6.5, delay: 0.5, mult: 5.6, stun: 1.5, cd: 16, cost: 45, lv: 20, desc: 'A black flower opens, and closes.' }],
    passives: [PV('venom', 'Venom', '+2.5% power', { atkP: 2.5 }, 15), PV('drink', 'Drinking Roots', 'Heals 0.8% of damage dealt', { leech: 0.8 }, 15), PV('omen', 'Ill Omen', '+1.5% critical, +5% critical damage', { crit: 1.5, critD: 5 }, 20, ['venom', 3])] },
};
export const skillsOf = p => p.job ? [...CLASSES[p.cls].skills, ...JOBS[p.job].skills] : CLASSES[p.cls].skills;
export const passivesOf = p => p.job ? [...CLASSES[p.cls].passives, ...JOBS[p.job].passives] : CLASSES[p.cls].passives;
export const SKILL = Object.fromEntries([...Object.values(CLASSES), ...Object.values(JOBS)].flatMap(c => c.skills).map(s => [s.id, s]));
export const className = p => p.job ? JOBS[p.job].name : CLASSES[p.cls].name;
export const SKILL_MAX = 5;
/** Points in a skill or passive. Active skills start at 1 as soon as their level is reached. */
export const rank = (p, s) => s.passive ? p.ranks?.[s.id] ?? 0 : p.level >= s.lv ? 1 + (p.ranks?.[s.id] ?? 0) : 0;
export const rankMul = r => 1 + 0.2 * Math.max(0, r - 1);
/** A skill at a given level: harder, wider and longer. At the last level, blows that cost sap land a second time. */
export function ranked(s, r) {
  if (r < 2) return s; const n = r - 1, o = { ...s }, up = (k, by) => { if (s[k]) o[k] = Math.round(s[k] * (1 + by * n) * 1000) / 1000; };
  up('mult', 0.2); up('heal', 0.2); up('stun', 0.1); up('radius', 0.05); if (s.kind === 'cone') up('range', 0.05); if (s.kind === 'buff') up('dur', 0.15);
  if (r >= SKILL_MAX && s.cost && s.mult && ['cone', 'nova', 'blast'].includes(s.kind)) o.echo = 0.4; return o;
}
export function canLearn(p, s) { if (!s || p.level < s.lv || rank(p, s) >= SKILL_MAX) return false; if (!s.req) return true; const q = [...skillsOf(p), ...passivesOf(p)].find(x => x.id === s.req[0]); return !!q && rank(p, q) >= s.req[1]; }
export const pointsSpent = o => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
export const skillPoints = p => p.level - 1 - pointsSpent(p.ranks);
export const ATTR_NAME = { str: 'Strength', agi: 'Agility', vit: 'Vitality', int: 'Intellect', dex: 'Dexterity', luk: 'Luck' };
export const ATTR_DESC = { str: 'Melee power, carrying weight', agi: 'Attack speed, dodge chance, stamina', vit: 'Health, defence, health recovery', int: 'Magic power, healing, sap', dex: 'A little power, critical damage, shorter cooldowns', luk: 'Critical chance, better loot' };
export const ATTR_MAX = 80;
export const attrPoints = p => (p.level - 1) * 3 - pointsSpent(p.attr);
export const resetCost = p => 50 + p.level * 20;

export const MOBS = {
  ...BEASTS,
  dollop: { name: 'Dew Dollop', hp: 24, hpLv: 13, atk: 3, atkLv: 1.6, speed: 3, aggro: 3.5, range: 1.8, wind: 0.6, cd: 1.9, xp: 9, gold: [1, 3], rad: 0.55, h: 1.1 },
  puffcap: { name: 'Puffcap', hp: 38, hpLv: 15, atk: 5, atkLv: 2, speed: 3.4, aggro: 7, range: 1.9, wind: 0.65, cd: 1.7, xp: 14, gold: [1, 4], rad: 0.6, h: 1.4 },
  brambleback: { name: 'Brambleback', hp: 65, hpLv: 19, atk: 8, atkLv: 2.6, speed: 5, aggro: 9, range: 2.4, wind: 0.6, cd: 1.9, xp: 24, gold: [3, 8], rad: 0.9, h: 1.7 },
  gloomwisp: { name: 'Gloomwisp', hp: 60, hpLv: 17, atk: 9, atkLv: 2.7, speed: 4, aggro: 13, range: 11, wind: 0.75, cd: 2.2, xp: 34, gold: [5, 11], rad: 0.6, h: 2.3, ranged: true },
  stonelet: { name: 'Stonelet', hp: 120, hpLv: 25, atk: 13, atkLv: 3, speed: 3.5, aggro: 9, range: 2.7, wind: 0.85, cd: 2.1, xp: 50, gold: [8, 16], rad: 1, h: 2.2 },
  boss: { name: 'Gromm, the Rootbound', hp: 9000, hpLv: 0, hpPer: 7000, atk: 38, atkLv: 0, speed: 3.6, aggro: 17, range: 6, wind: 1.2, cd: 2.4, xp: 900, gold: [120, 200], rad: 2.3, h: 6.8, level: 10, respawn: 90, boss: true, k: 1, adds: 'stonelet', addLv: [7, 7], loot: { min: 2, luck: 0.3 }, rage: 'The roots tighten. Gromm is enraged!' },
  // k scales the size of a boss's attacks
  treant: { name: 'Old Grumblebark', hp: 1700, hpLv: 0, hpPer: 1200, atk: 15, atkLv: 0, speed: 3, aggro: 11, range: 4, wind: 1.2, cd: 2.7, xp: 170, gold: [30, 60], rad: 1.3, h: 6.2, level: 4, respawn: 90, boss: true, k: 0.72, adds: 'puffcap', addLv: [1, 2], loot: { min: 1, luck: 0.12 }, wood: 15, rage: 'Old Grumblebark is furious about his friends!' },
};

export const QUESTS = [
  { id: 'q1', name: 'Puffcap Trouble', zone: 'dawn', type: 'kill', target: 'puffcap', n: 5, hint: 'They bounce about the outer meadow.', xp: 60, gold: 20, item: 'weapon',
    text: 'You woke with the blossoms, little one. Good. The puffcaps have forgotten their manners and trample the seedlings. Remind five of them.' },
  { id: 'q2', name: 'Morning Dew', zone: 'dawn', type: 'gather', target: 'dewbloom', n: 5, hint: 'Look for blue glowing flowers and press E.', xp: 90, gold: 25, item: 'armor',
    text: 'Dewblooms open only where the Reach is healthy. Gather five and I will know how deep the trouble runs.' },
  { id: 'q2b', name: 'The Grumbling Oak', zone: 'dawn', type: 'kill', target: 'treant', n: 1, hint: 'Follow the south path to the end.', xp: 150, gold: 40, item: 'weapon',
    text: 'Every tree you fell, he hears. Old Grumblebark stands at the end of the south path, and he has started walking. Watch the ground for his blows, and roll.' },
  { id: 'q3', name: 'Thorns on the Terrace', zone: 'terrace', type: 'kill', target: 'brambleback', n: 6, hint: 'Cross the eastern bridge.', xp: 190, gold: 45, item: 'charm',
    text: 'The dew is bitter. Something wakes the wild things. Cross the east bridge and thin the bramblebacks before they reach the village.' },
  { id: 'q4', name: 'Lights over the Water', zone: 'mere', type: 'kill', target: 'gloomwisp', n: 6, hint: 'Cross the northern bridge.', xp: 340, gold: 70, item: 'weapon',
    text: 'Wisps gather at Mirrormere, whispering one name again and again. Scatter them, and listen.' },
  { id: 'q5', name: 'Pebbles Underfoot', zone: 'ring', type: 'kill', target: 'stonelet', n: 5, hint: 'Cross the western bridge.', xp: 480, gold: 95, item: 'armor',
    text: 'Gromm. So that is the name. His stonelets already walk the western isle. Break five and the path to the ring is clear.' },
  { id: 'q6', name: 'Wake the Rootbound', zone: 'ring', type: 'kill', target: 'boss', n: 1, hint: 'He sleeps inside the stone ring. Bring friends.', xp: 900, gold: 250, item: 'weapon', rare: true,
    text: 'He was our guardian once. The roots have him now. Go gently if you can, and in good company if you cannot.' },
];
for (const q of QUESTS) { q.region = 'dawn'; q.by = 'n1'; }
// ---- the wider world: [id, name, type, target, how many, text]
const TALE = {
  isle: [5, [["i1", "Teeth in the Flowerbed", 'kill', 'toothbloom', 7, "Welcome to Hiraya! Five roads, five countries, one shore. Start south: the flowers there have learned to smile. Seven of them, before they learn to chew.", 5], ["i2", "Lilies for the Lamp", 'gather', 'isle', 6, "The lighthouse burns lily oil. Six Tala lilies, the glowing ones, and ships will find us tonight.", 7], ["i3", "Pudding Season", 'kill', 'bumble', 7, "Aling Rosa makes leche flan. The puddingbees steal it before it cools. Seven, and there may be a slice for you.", 8], ["i4", "Ears in the Leaves", 'kill', 'goblin', 8, "If a pile of leaves in Amberwood has ears, it is not a pile of leaves. Eight goblins, please, and look for my good ladle.", 10], ["i5", "What the Ogre Ate", 'kill', 'ogre', 4, "He ate a signpost. Then a cart. The road to Amberwood is getting shorter every week. Four ogres. Mind the cleaver.", 13], ["i6", "Let Them Sleep", 'kill', 'zombie', 8, "Gravemoor is where our grandparents lie, and lately where they walk. Lay eight to rest. Say good evening first.", 16], ["i7", "The Grey Visitor", 'kill', 'reaper', 5, "He comes to the gate and counts us. He has the number wrong, and I would like it to stay wrong. Five of them.", 18], ["i8", "Doors Without Houses", 'kill', 'keepling', 6, "The Titans built in a hurry and left the small towers unfinished. They finished themselves. Six keeplings.", 20], ["i9", "The Walking Keep", 'kill', 'oldgate', 1, "Oldgate was a fortress. One morning it stood up and went looking for its army. Bring friends, and stay out from under it.", 24], ["i10", "Embers at the Door", 'kill', 'cultist', 8, "They feed the mountain and call it prayer. Eight cultists. If they offer you a candle, decline.", 25], ["i11", "Horns on the Ridge", 'kill', 'hellhorn', 5, "Nothing taller than a goat used to live in the Maw. Now the ridge has horns. Five of them.", 28], ["i12", "The First Flame", 'kill', 'ignivar', 1, "Every fire on this isle was lit from Ignivar's, and she wants them all back. Put her to sleep, hero. The lamp will stay lit for you.", 30]]],
  haven: [2, [['p1', 'Clover Thieves', 'kill', 'hopper', 6, 'Welcome to Petalhaven! We grow flowers, we nap, and we lose clover to hoppers. Six of them, gently.'], ['p2', 'A Bouquet for the Chapel', 'gather', 'haven', 5, 'There is always a wedding soon. Five heartblooms, the glowing kind.'], ['p3', 'Too Much Honey', 'kill', 'buzzle', 7, 'The buzzles have built a hive in the bandstand. Seven fewer and we may dance again.'], ['p4', 'Stones That Walk', 'kill', 'pebblet', 6, 'The path to the lake keeps moving. That is because it is pebblets. Six, please.'], ['p5', 'The Bear Below the Peak', 'kill', 'honeypaw', 1, 'Honeypaw has eaten the picnic. All of the picnics. Bring friends, and do not bring sandwiches.']]],
  verdant: [8, [['v1', 'Antlers in the Garden', 'kill', 'stag', 6, 'Welcome beneath the canopy. The mossback stags were gentle until the moon turned. Send six of them back to sleep.'], ['v2', 'Ferns for the Moonwell', 'gather', 'verdant', 6, 'Moonfern keeps the well clear. Six fronds, glowing ones only. If one sings, leave it be.'], ['v3', 'Teeth in the Briar', 'kill', 'wolf', 8, 'The wolves run ahead of something. Thin the pack and find out what they fear.'], ['v4', 'Silk and Silence', 'kill', 'arane', 1, 'My scouts went into the Hollow and sent back only thread. The Silkmother is awake. End her song.'], ['v5', 'The First Stag', 'kill', 'cernwood', 1, 'Cernwood carried me on his back when I was small. He does not know my name now. Please. Be kind, and be quick.']]],
  frost: [14, [['f1', 'Wolves at the Door', 'kill', 'frostwolf', 7, 'Stamp your boots, stranger. Wolves have had three goats and a door. Bring me seven pelts\' worth of quiet.'], ['f2', 'Bells Under Snow', 'gather', 'frost', 6, 'Frostbells ring before an avalanche. Gather six and we may yet hear the next one coming.'], ['f3', 'Walking Ice', 'kill', 'rimelet', 6, 'The glacier has started sending children down the hill. Break six before they learn the way.'], ['f4', 'Wings Beneath', 'kill', 'vaelora', 1, 'Old songs say a wyrm froze in the Deep mid-roar. Last night, the roar finished.'], ['f5', 'The Rime Giant', 'kill', 'hrimgar', 1, 'Hrimgar was a mountain once and wants to be again, on top of us. Bring friends. Bring soup.']]],
  solara: [20, [['s1', 'Stings in the Sand', 'kill', 'scorpion', 7, 'Shade is free here; everything else has a sting. Seven scorpions, if you please, before the caravans refuse to come.'], ['s2', 'Thistles of the Noon', 'gather', 'solara', 6, 'The Sun Clock drinks thistle oil. Six sunthistles, and time itself will thank you.'], ['s3', 'The Unquiet', 'kill', 'mummy', 7, 'The dead are walking out of the Tomb with purpose. Seven fewer would calm the market.'], ['s4', 'The Buried King', 'kill', 'ankhet', 1, 'Ankhet was buried with his crown and his temper. Go down and remind him which century it is.'], ['s5', 'Scourge of the Sand', 'kill', 'kharzul', 1, 'When the dunes move against the wind, it is Kharzul. Watch for the tail. Everyone forgets the tail.']]],
  thal: [26, [['t1', 'Pinching Season', 'kill', 'crab', 7, 'Breathe easily; Nerith shares its air. The reef crabs share nothing. Seven, please, by the tide-turn.'], ['t2', 'Pearls That Glow', 'gather', 'thal', 6, 'Tidepearls remember the surface. Six of them, and I can show you what the sea saw.'], ['t3', 'Raiders of the Shelf', 'kill', 'merrow', 7, 'The merrow were our cousins. Something in the Vault promised them more. Turn seven back.'], ['t4', 'The Deep One', 'kill', 'thalgorath', 1, 'It has no face, only patience. Thalgorath lies in the Sunken Vault. Do not listen to it.'], ['t5', 'The Old Shell', 'kill', 'tidebreaker', 1, 'Tidebreaker carries a shipwreck he is fond of. He will not move for the city. Make him.']]],
  ember: [32, [['e1', 'Hounds off the Slope', 'kill', 'hound', 7, 'Speak up, the forges are loud! Hounds are chewing the bellows. Seven tails, no questions.'], ['e2', 'Roots That Burn', 'gather', 'ember', 6, 'Cinderroot keeps a forge hot for a year. Six roots. Use the tongs. No? Your funeral.'], ['e3', 'Cooling the Stones', 'kill', 'magmite', 7, 'Good rock gone bad. Crack seven magmites and the tunnels may stop melting.'], ['e4', 'The Hammer Below', 'kill', 'vulkaan', 1, 'We built Vulkaan to work forever. Never thought to teach him to stop. That job is yours.'], ['e5', 'The Red Hunger', 'kill', 'cindermaw', 1, 'Cindermaw roosts under the peak and eats iron. We are made of iron, mostly. Kill it, friend.']]],
  shadow: [38, [['m1', 'Bones With Errands', 'kill', 'skeleton', 8, 'Keep to the lamplight. The gallows have let go of their guests. Lay eight to rest again.'], ['m2', 'Flowers for No One', 'gather', 'shadow', 6, 'Gravebloom opens only where someone is missed. Bring me six. I will say the names.'], ['m3', 'The Marsh Wants', 'kill', 'ghoul', 8, 'They were farmers. They are only hungry now. Eight, and gently, if there is a gentle way.'], ['m4', 'An Invitation to Dinner', 'kill', 'morvane', 1, 'The Count invites a new guest every night. Tonight the card has your name. Do go. Do not eat.'], ['m5', 'The Headless Reeve', 'kill', 'reeve', 1, 'He hanged the innocent, then lost his head over it. He still rides the north field, looking.']]],
  aether: [44, [['a1', 'Unruly Fledglings', 'kill', 'gryphling', 8, 'You climbed all this way. Good lungs. The gryphlings have forgotten who feeds them. Eight reminders.'], ['a2', 'Petals of the Morning Star', 'gather', 'aether', 6, 'Starpetals fall upward here. Catch six before they leave us.'], ['a3', 'Guards Without Orders', 'kill', 'sentinel', 7, 'The sentinels guard the Temple from everyone, even its priests. Retire seven.'], ['a4', 'The Storm Roc', 'kill', 'zephyra', 1, 'Zephyra beats her wings and a kingdom floods somewhere below. Clip the storm.'], ['a5', 'The First Light', 'kill', 'aurelion', 1, 'He lit the first lamp and has never forgiven the dark. End it where the sky was signed, and the Reach is free.']]],
};
const HERB = Object.fromEntries(REGIONS.filter(r => r.herb).map(r => [r.id, r.herb[0]]));
for (const [rg, [lv, L]] of Object.entries(TALE)) L.forEach(([id, name, type, target, n, text, own], i) => { const at = own ?? lv + i, D = MOBS[target]; QUESTS.push({ id, name, type, target: type === 'gather' ? 'herb:' + target : target, n, text, region: rg, by: rg + '0', min: own ? Math.max(1, own - 2) : Math.max(1, lv - 2 + (i > 2 ? i - 2 : 0)), hint: type === 'gather' ? `Look for glowing ${HERB[target]} and press E.` : D.dungeon ? 'Inside the dungeon. The map shows the way.' : D.boss ? 'Marked in red on the map (M).' : `${D.name}s roam outside the city.`, xp: Math.round(xpNeed(at) * (D?.boss ? 0.6 : 0.4)), gold: at * (D?.boss ? 22 : 9), item: D?.boss ? 'any' : ['armor', 'necklace', 'weapon'][i] ?? 'any', rare: !!D?.boss }); });
export const HERBS = HERB;
const BOUNTY = ['puffcap', 'brambleback', 'gloomwisp', 'stonelet'];
const bounty = (k, by, rg, n, xp, gold, giver) => ({ id: 'b_' + k, bounty: true, name: 'Bounty: ' + MOBS[k].name + 's', region: rg, by, type: 'kill', target: k, n, hint: `Return to ${giver}.`, xp, gold, item: 'any', text: 'Steady work, steady pay. ' + (n === 8 ? 'Eight' : 'Ten') + ' of them, and no heroics.' });
const WILD = {}; for (const r of REGIONS) if (r.spawns) { const ks = [...new Set(r.spawns.map(s => Array.isArray(s) ? s[0] : s.kind))], lv = r.spawns.map(s => Array.isArray(s) ? s[4] : s.lv[0]); WILD[r.id] = ks.map(k => [k, Math.min(...lv.filter((_, i) => (Array.isArray(r.spawns[i]) ? r.spawns[i][0] : r.spawns[i].kind) === k))]).sort((a, b) => a[1] - b[1]); }
const GIVER = { verdant: 'Ranger Thistle', frost: 'Scout Ylva', solara: 'Dune-reader Safi', thal: 'Diver Okoro', ember: 'Prospector Gritt', shadow: 'the Widow Ashe', aether: 'Lookout Pell', haven: 'Warden Pip', isle: 'Captain Lakan' };
/** The repeatable job a bounty board offers right now. */
export function bountyFor(lv, rg = 'dawn') {
  if (rg === 'dawn') { const k = BOUNTY[lv < 3 ? 0 : lv < 5 ? 1 : lv < 7 ? 2 : 3]; return bounty(k, 'n3', 'dawn', 8, MOBS[k].xp * 7, 30 + lv * 8, 'Captain Bristle'); }
  const [k, at] = [...WILD[rg]].reverse().find(([, l]) => lv >= l) ?? WILD[rg][0]; return bounty(k, rg + '5', rg, 10, Math.round(xpNeed(at) * 0.3), at * 14, GIVER[rg]);
}
export function questById(id, lv = 1) {
  const q = QUESTS.find(q => q.id === id); if (q || !id?.startsWith('b_')) return q ?? null; const k = id.slice(2);
  if (BOUNTY.includes(k)) return bountyFor({ puffcap: 1, brambleback: 3, gloomwisp: 5, stonelet: 7 }[k]); for (const [rg, L] of Object.entries(WILD)) { const f = L.find(x => x[0] === k); if (f) return bountyFor(f[1], rg); } return null;
}
/** What this person would offer now: the next chapter of their story, or a bounty. */
export function offerOf(p, n) {
  if (!n) return null; if (n.svc === 'bounty') { const b = bountyFor(p.level, n.rg); return p.quests.some(q => q.id === b.id) ? null : b; }
  const q = QUESTS.find(q => q.by === n.id && !p.done.includes(q.id)); return q && !p.quests.some(x => x.id === q.id) ? q : null;
}
export const MAX_QUESTS = 6;

/** Every number a character fights with. Used by the server for the rules and by the browser for the status window. */
export function statsOf(p) {
  const c = CLASSES[p.cls], P = { hpP: 0, atkP: 0, defP: 0, crit: 0, critD: 0, aspd: 0, cdr: 0, sapMax: 0, sapReg: 0, healP: 0, leech: 0, thorns: 0, speed: 0, hpReg: 0 }, A = {}; for (const k of ATTR) A[k] = p.attr?.[k] ?? 0;
  const plus = (o, n = 1) => { for (const [k, v] of Object.entries(o)) P[k] += v * n; };
  let hp = c.hp + c.hpLv * (p.level - 1), atk = c.atk + c.atkLv * (p.level - 1), crit = 6, def = 0;
  for (const s of SLOTS) { const i = p.equip[s]; if (!i) continue; const m = gearMul(i); hp += i.hp * m; atk += i.atk * m; crit += i.crit * m; def += (i.def ?? 0) * m; if (m) { for (const [k, v] of Object.entries(i.st ?? {})) A[k] += v; if (i.en) plus(ENCHANTS[i.en].p); if (i.card && CARDS[i.card]) plus(CARDS[i.card].p); } }
  if (p.job) plus(JOBS[p.job].p); for (const s of passivesOf(p)) plus(s.p, p.ranks?.[s.id] ?? 0);
  const melee = p.cls === 'thornguard';
  atk *= 1 + (A[melee ? 'str' : 'int'] * 1 + A[melee ? 'int' : 'str'] * 0.15 + A.dex * 0.35 + P.atkP) / 100; hp *= 1 + (A.vit * 1.1 + P.hpP) / 100; def = (def + A.vit * 0.8) * (1 + P.defP / 100);
  crit += A.luk * 0.35 + P.crit;
  return { attr: A, maxHp: Math.round(hp), atk, def: Math.round(def), crit: Math.min(60, Math.round(crit * 10) / 10), critD: 180 + A.dex * 0.6 + P.critD, aspd: 1 + (A.agi * 0.5 + P.aspd) / 100, cdr: Math.min(40, A.dex * 0.25 + P.cdr), dodge: Math.min(25, A.agi * 0.25), sapMax: Math.round(100 + A.int * 0.8 + P.sapMax), sapReg: 9 * (1 + (A.int * 0.7 + P.sapReg) / 100), stamMax: Math.round(100 + A.agi * 0.8), heal: 1 + (A.int * 0.5 + P.healP) / 100, hpReg: 1 + (A.vit * 1 + P.hpReg) / 100, leech: P.leech, thorns: P.thorns, speed: 1 + Math.min(20, P.speed + A.agi * 0.08) / 100, luck: A.luk * 0.002, cap: 220 + p.level * 6 + A.str * 5 };
}
/** Share of damage that gets through armour. */
export const softened = (def, lv) => 1 - def / (def + 60 + lv * 9);
export const CRATE_COST = l => 30 + l * 14, SALON_COST = 50, TRAVEL_COST = 40, SLOT_COUNT = 4;
export const sellValue = it => it.k ? Math.max(1, Math.floor(ITEMS[it.k].price * 0.5)) * it.n : it.value;

// ---- survival, crafting and mounts --------------------------------------------
export const GALLOP = 1.55, HORSE_SPEED = 14, CART_SPEED = 12.5, TAME_COST = 5, SEATS = 3;
/** hits to exhaust, seconds to come back, what each hit gives and the bonus for finishing */
export const GATHER = {
  t: { hits: 5, regrow: 100, mat: 'wood', each: 1, bonus: 4, xp: 4 },
  r: { hits: 4, regrow: 80, mat: 'stone', each: 1, bonus: 2, xp: 4 },
  b: { hits: 1, regrow: 50, mat: 'berry', each: 0, bonus: 3, xp: 1 },
};
export const HUNGER_SECONDS = 600; // a full stomach lasts ten minutes
/** Seconds before a skill can be used again. i 0 is the basic attack, which attack speed shortens. */
export const cooldownOf = (S, sk, i, r, frenzy) => i === 0 ? sk.cd / S.aspd / (frenzy ? 1.4 : 1) : sk.cd * (1 - S.cdr / 100) * (1 - 0.03 * Math.max(0, r - 1));

for (const [k, C] of Object.entries(CARDS)) { const n = MOBS[k].name.split(',')[0], D = ITEMS['c_' + k]; D.name = n + ' Card'; D.desc = `Fits: ${SLOT_NAME[C.fit].toLowerCase()}. ${statText(C.p)}. Rarely left behind by ${n}.`; if (ITEMS['d_' + k]) ITEMS['d_' + k].desc = `Dropped by ${n}. Craft with it, or sell it.`; }
