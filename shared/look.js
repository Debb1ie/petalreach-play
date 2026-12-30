// Character appearance: every choice in the creator and the salon, and the check that keeps saves honest.
export const LOOK = {
  body: ['Male', 'Female', 'Other'],
  hair: ['Bald', 'Short crop', 'Tousled', 'Long', 'Ponytail', 'Bob', 'Swept back', 'Twin buns', 'Curls', 'Topknot', 'Braids', 'Spiky', 'Side part', 'Wolf cut', 'Soft layers', 'Ribbon waves', 'Tied locs', 'Buzz cut fade', 'Curtain fringe', 'Half-tied wolf', 'Topknot, one side loose', 'High ponytail', 'Ponytail, loose front', 'High bun', 'Long and straight', 'Long warrior hair', 'Side braid'],
  hairC: ['#2a1c17', '#5a3a24', '#e0b45c', '#a8431f', '#8a5a34', '#b9b4ae', '#f4efe6', '#e86f9a', '#5fae5a', '#8a63d8', '#3fa6b8', '#3a5fc8'],
  skin: ['#f6d5bb', '#e9b98a', '#dfa574', '#c98a5a', '#b07446', '#96603a', '#7d4c2e', '#633a24', '#4a2b1c', '#a9c98a', '#7fc0c4', '#b7a0dc'],
  eye: ['#4a2e1c', '#2f6fb0', '#3f8a4a', '#8a5fd0', '#c98a1f', '#5a6470', '#c8415a', '#2aa79a'],
  face: ['Gentle', 'Rosy', 'Freckles', 'Stern', 'Bearded', 'War paint', 'Scar'],
  beard: ['Clean shaven', 'Stubble', 'Moustache', 'Goatee', 'Short beard', 'Full beard', 'Long beard', 'Handlebar'],
  outfit: ['Tunic', 'Long robe', 'Travel coat', 'Skirt and vest', 'Scarf and shorts', 'Royal finery', 'Arena fighter', 'Dark leathers'],
  acc: ['None', 'Round glasses', 'Earrings', 'Backpack', 'Eye patch', 'Flower pin', 'Cloak'],
  ears: ['Pointed ears', 'Round ears'],
  style: ['Cute', 'Adult'],
  hat: ['Calling hat', 'None', 'Ribbon', 'Flower crown', 'Sun circlet', 'Coral headband', 'Halo', 'Antlers', 'Little horns', 'Crown', 'Golden blossoms'],
};
/** Hats you must earn: what unlocks them. */
export const HAT_UNLOCK = { 4: ['kill', 'kharzul', 'Defeat Kharzul'], 5: ['kill', 'tidebreaker', 'Defeat Tidebreaker'], 6: ['kill', 'zephyra', 'Defeat Zephyra'], 7: ['kill', 'cernwood', 'Defeat Cernwood'], 8: ['kill', 'cindermaw', 'Defeat Cindermaw'], 9: ['level', 30, 'Reach level 30'] };
export const DEFAULT_LOOK = { body: 0, hair: 2, hairC: 1, skin: 1, eye: 0, face: 0, beard: 0, outfit: 0, acc: 0, hat: 0, ears: 0, style: 0, height: 1, build: 1, hue: 0, hairA: null, hairB: null, split: 0.6 };
/** The traveller of the figurine sheet, as a girl and as a boy. */
const FIG = { ...DEFAULT_LOOK, hairC: 4, hairA: '#74492f', skin: 0, outfit: 0, acc: 3, hat: 10, hue: 0.97 };
export const FIGURINE = { Girl: { ...FIG, body: 1, hair: 5, face: 1 }, Boy: { ...FIG, body: 0, hair: 12 } };
const hex = (v, d) => v === null ? null : typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d;
const num = (v, a, b, d) => typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v)) * 100) / 100 : d;
export const hatOpen = (i, unlocks = []) => !HAT_UNLOCK[i] || unlocks.includes(i);
/** Returns a valid look whatever it is given. */
export function cleanLook(o, unlocks = [], base = DEFAULT_LOOK) {
  o = o && typeof o === 'object' ? o : {}; const r = {};
  for (const [k, L] of Object.entries(LOOK)) r[k] = Number.isInteger(o[k]) && o[k] >= 0 && o[k] < L.length ? o[k] : base[k];
  if (!hatOpen(r.hat, unlocks)) r.hat = hatOpen(base.hat, unlocks) ? base.hat : 0;
  r.height = num(o.height, 0.85, 1.15, base.height); r.build = num(o.build, 0.82, 1.25, base.build); r.hue = num(o.hue, 0, 1, base.hue);
  r.hairA = hex(o.hairA, base.hairA ?? null); r.hairB = hex(o.hairB, base.hairB ?? null); r.split = num(o.split, 0, 1, base.split ?? 0.6); return r;
}
export const NAMES = ['Fern', 'Clover', 'Maple', 'Willow', 'Sprout', 'Acorn', 'Petal', 'Thistle', 'Briar', 'Juniper', 'Rowan', 'Hazel', 'Linden', 'Sorrel', 'Aster', 'Basil'];
