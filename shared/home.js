// Player houses: what they cost, what they give, and where one may stand. Used by both sides.
import { pathMask, pondDist, islandAt, groundHeight } from './world.js';
export const HOUSE_LV = [null,
  { name: 'Cottage', cost: { wood: 40, stone: 20 }, r: 2.5, decor: 8, perk: 'Rest beside it to heal three times faster. Your storage opens here.' },
  { name: 'Timber House', cost: { wood: 100, stone: 70, ore: 20 }, r: 3.1, decor: 16, perk: 'Adds a kitchen: cook here without a campfire. Resting heals five times faster.' },
  { name: 'Manor', cost: { wood: 200, stone: 150, ore: 50, crystal: 8 }, r: 3.9, decor: 28, perk: 'Resting heals eight times faster and keeps you fed.' },
];
export const DECOR = {
  fence: { name: 'Fence', cost: { wood: 4 }, r: 0.5, desc: 'A length of picket fence.' }, lantern: { name: 'Garden Lantern', cost: { wood: 3, stone: 3 }, r: 0.3, desc: 'Glows all night.' }, flowers: { name: 'Flower Bed', cost: { wood: 2, herb: 1 }, r: 0, desc: 'A box of bright flowers.' },
  bench: { name: 'Bench', cost: { wood: 6 }, r: 0.5, desc: 'A good place to stop.' }, table: { name: 'Picnic Table', cost: { wood: 10 }, r: 0.9, desc: 'With bread and a jug.' }, barrel: { name: 'Barrels', cost: { wood: 8, ore: 1 }, r: 0.6, desc: 'Three, stacked.' },
  crops: { name: 'Vegetable Patch', cost: { wood: 4, berry: 3 }, r: 0, desc: 'Cabbages and pumpkins.' }, well: { name: 'Well', cost: { stone: 24, wood: 8 }, r: 1.2, desc: 'Cold, clear water.' }, statue: { name: 'Stone Guardian', cost: { stone: 30, crystal: 1 }, r: 0.7, desc: 'Watches over the garden.' }, banner: { name: 'Banner', cost: { wood: 5, d_dollop: 2 }, r: 0.2, desc: 'Flies in your own colour.' },
};
export const PLOT = 15; // how far from the door decorations may stand
const far = (L, x, z, d) => !L.some(o => Math.hypot(o.x - x, o.z - z) < d(o));
/** Why a house cannot stand here, or null when it can. */
export function siteProblem(R, x, z, homes, mine) {
  if (R.type === 'cave') return 'Not underground.'; const S = R.id === 'dawn' ? { ...R.spawn, r: 26 } : R.town;
  if (S && Math.hypot(S.x - x, S.z - z) < S.r + 5) return 'Too close to town.'; if (R.outpost && Math.hypot(R.outpost.x - x, R.outpost.z - z) < 15) return 'Too close to the outpost.';
  if (!far(R.npcs, x, z, () => 10)) return 'Too close to someone.'; if (!far(R.gates, x, z, () => 11)) return 'Too close to a gate.'; if (!far(Object.values(R.lairs), x, z, o => (o.r ?? 14) + 6)) return 'Too close to a lair.'; if (!far(R.horses, x, z, () => 7)) return 'The horses graze here.';
  if (!far(homes.filter(h => h.n !== mine), x, z, () => 20)) return 'Too close to another house.'; if (!far(R.nodes, x, z, () => 4)) return 'Something grows here.'; if (!far(R.colliders, x, z, o => o.r + (o.r > 1.4 ? 6 : 3.8))) return 'Something is in the way.';
  const y = groundHeight(x, z); for (let i = 0; i < 12; i++) { const a = i * 0.5236, X = x + Math.cos(a) * 4, Z = z + Math.sin(a) * 4; if (!islandAt(X, Z) || pondDist(X, Z) < 1.1) return 'The ground must be dry.'; if (Math.abs(groundHeight(X, Z) - y) > 1.7) return 'The ground is too steep.'; if (pathMask(X, Z) > 0.55) return 'The road must stay clear.'; } return null;
}
export function decorProblem(h, k, x, z) {
  if (!DECOR[k]) return 'What is that?'; const d = Math.hypot(h.x - x, h.z - z); if (d > PLOT) return 'Too far from your house.'; if (d < HOUSE_LV[h.lv].r + DECOR[k].r + 0.2) return 'Too close to the wall.'; if (h.d.length >= HOUSE_LV[h.lv].decor) return 'Your garden is full.';
  if (!islandAt(x, z) || pondDist(x, z) < 1.05) return 'The ground must be dry.'; if (!far(h.d, x, z, o => Math.max(0.55, DECOR[o.k].r + DECOR[k].r - 0.25))) return 'Something is already there.'; return null;
}
