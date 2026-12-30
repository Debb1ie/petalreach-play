// The people who live in each town: who they are, what they do and what they like. The same on every screen and on the server.
import { WORLD, rng } from './world.js';
import { SWEET } from './play.js';

const MEN = ['Alden', 'Bram', 'Corin', 'Dario', 'Emil', 'Felix', 'Gavin', 'Hugo', 'Isko', 'Joren', 'Kiko', 'Lorenz', 'Mateo', 'Nilo', 'Oscar', 'Pavel', 'Quill', 'Ramon', 'Silas', 'Tomas', 'Ulric', 'Victor', 'Wendell', 'Yuri'], WOMEN = ['Amara', 'Bella', 'Celia', 'Dalia', 'Elena', 'Freya', 'Gemma', 'Hana', 'Iris', 'Jasmin', 'Kaya', 'Luna', 'Marisol', 'Nadia', 'Olive', 'Paloma', 'Quinn', 'Rosa', 'Selene', 'Talia', 'Una', 'Vera', 'Wilma', 'Ysa'];
const BOYS = ['Pip', 'Totoy', 'Finn', 'Buboy', 'Milo', 'Jun', 'Otis', 'Niko'], GIRLS = ['Nena', 'Poppet', 'Lily', 'Bea', 'Mina', 'Ningning', 'Dot', 'Tala'];
const TRADE = ['Weaver', 'Farmer', 'Potter', 'Fisher', 'Carpenter', 'Beekeeper', 'Cook', 'Cobbler', 'Candlemaker'], LIKES = ['berry', 'herb', 'bread', 'wood', 'morsel', 'tea'];
const KINDS = ['guard', 'adventurer', 'folk', 'kid'];

const cache = new Map();
/** Everyone who walks about in a region's town. job is one of guard, adventurer, folk and kid. */
export function townsfolk(R) {
  if (cache.has(R.id)) return cache.get(R.id); const c = R.type === 'cave' ? null : R.town ?? (R.id === 'dawn' ? { x: 0, z: 0, r: 26 } : null), L = []; cache.set(R.id, L); if (!c) return L;
  const S = rng(R.seed + 137), used = new Set(), one = A => { for (;;) { const n = A[Math.floor(S() * A.length)]; if (!used.has(n) || used.size > A.length * 1.5) { used.add(n); return n; } } };
  for (let i = 0; i < (R.id === 'dawn' ? 6 : 10); i++) {
    const job = i === 8 ? 'guard' : i === 9 ? 'adventurer' : KINDS[i % 4], kid = job === 'kid', body = (i + (R.seed & 1) + (i >> 2)) % 2, cls = job === 'guard' ? 'thornguard' : ['mender', 'sunweaver', 'thornguard'][Math.floor(S() * 3)];
    L.push({ id: `${R.id}:f${i}`, rg: R.id, job, kid, cls, name: one(kid ? body ? GIRLS : BOYS : body ? WOMEN : MEN), role: kid ? 'Child of the town' : job === 'guard' ? 'Town guard' : job === 'adventurer' ? 'Adventurer' : TRADE[Math.floor(S() * TRADE.length)], likes: LIKES[Math.floor(S() * LIKES.length)],
      look: { body, hair: 1 + Math.floor(S() * 15), hairC: Math.floor(S() * 11), skin: Math.floor(S() * 8), eye: Math.floor(S() * 6), face: body && S() < 0.6 ? 1 : 0, beard: !body && !kid && S() < 0.3 ? 1 + Math.floor(S() * 3) : 0, outfit: [0, 5, 1, 3][i % 4], hue: job === 'guard' ? 0.6 : S(), ears: S() < 0.4 ? 1 : 0, hat: 1, acc: 0, style: kid ? 0 : 1, height: kid ? 0.85 : 0.95 + S() * 0.14, build: kid ? 0.9 : 0.9 + S() * 0.2 },
      vis: job === 'guard' ? { weapon: 1, shield: 1, helmet: 1, armor: 1, boots: 1 } : job === 'adventurer' ? { weapon: 2, armor: 1, boots: 1 } : {} });
  }
  return L;
}
/** Where their town is. */
export const homeOf = R => R.town ?? { x: 0, z: 0, r: 26 };
const all = new Map(); for (const R of WORLD) { for (const f of townsfolk(R)) all.set(f.id, f); for (const n of R.npcs) all.set(n.id, { id: n.id, rg: R.id, name: n.name, role: n.role, npc: n, svc: n.svc, job: n.svc === 'love' ? 'sweet' : 'trader', cls: 'mender', likes: SWEET[n.id]?.likes }); }
/** Anyone in the world by their id, or undefined. */
export const personById = id => typeof id === 'string' ? all.get(id) : undefined;
/** Grown-ups you may court. Children never are. */
export const courtable = q => !!q && !q.kid && ['guard', 'adventurer', 'folk', 'sweet'].includes(q.job);
/** Grown-ups who will travel with you. */
export const canJoin = q => courtable(q);
export const CREW_MAX = 3, FRIEND = 2, CLOSE = 5;
export const hireCost = (q, level) => q.job === 'guard' || q.job === 'adventurer' ? 20 + level * 5 : 0;
