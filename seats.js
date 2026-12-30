// Everything out of doors you can sit on: where on it people sit, which way they face and how high.
import { groundHeight } from '/shared/world.js';
const row = (L, z = 0.05, h = 0.5) => L.map(x => ({ x, z, h })), round = (n, r, h, a0 = 0, inward) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return { x: Math.sin(a) * r, z: Math.cos(a) * r, r: inward ? a + Math.PI : a, h, floor: h < 0.2 }; });
/** By kind of thing. h is the height of the seat; floor means legs folded on the ground, as on a rug. */
const SPOTS = {
  seat: row([-0.45, 0.45]), pew: row([-1, 0, 1], 0.03), bench: row([-0.42, 0.42]), swing: [{ x: 0, z: 0, h: 0.585, swing: 1 }], table: [-0.9, 0.9].flatMap(z => [-0.45, 0.45].map(x => ({ x, z, h: 0.5, r: z > 0 ? Math.PI : 0 }))),
  savepoint: Array.from({ length: 4 }, (_, i) => i * Math.PI / 2 + 0.785).flatMap(a => [-0.36, 0.36].map(k => ({ x: Math.sin(a) * 2.8 + Math.cos(a) * k, z: Math.cos(a) * 2.8 - Math.sin(a) * k, r: a, h: 0.81 }))),
  fountain: round(6, 1.74, 0.68, 0.3), pool: [-0.9, 0.9].flatMap(z => [-2.3, 2.3].map(x => ({ x, z, h: 0.45, r: x > 0 ? -Math.PI / 2 : Math.PI / 2 }))),
  picnic: [[-0.95, -0.1], [0.95, 0], [0, 0.95]].map(([x, z]) => ({ x, z, h: 0.08, floor: 1, r: Math.atan2(-x, -z) })), rug: [[-0.7, 0.1], [0.7, -0.1]].map(([x, z]) => ({ x, z, h: 0.34, floor: 1, r: 0 })), bonfire: round(5, 1.9, 0, 0.2, 1),
};
const cache = new Map(), place = (o, k, rot) => { const s = o.s ?? 1, c = Math.cos(rot), n = Math.sin(rot), y = groundHeight(o.x, o.z); return SPOTS[k].map(q => { const x = o.x + (q.x * c + q.z * n) * s, z = o.z + (q.z * c - q.x * n) * s; return { x, z, r: rot + (q.r ?? 0), y: q.floor && !q.h ? groundHeight(x, z) : y + q.h * s, floor: !!q.floor, swing: q.swing && { x: o.x, z: o.z, y, k: o.x } }; }); };
/** Every seat in a region, its gardens included. homes: the houses standing there. */
export function seatsIn(R, homes = []) {
  let L = cache.get(R.id); if (!L) cache.set(R.id, L = [...R.buildings.map(b => [b, b.kind ?? b.type, b.rot]), ...R.decor.map(d => [d, d.k, d.rot])].filter(q => SPOTS[q[1]]).flatMap(q => place(q[0], q[1], q[2] ?? 0)));
  const own = homes.flatMap(h => h.d ?? []).filter(d => d.k === 'bench' || d.k === 'table').flatMap(d => place(d, d.k, d.r ?? 0)); return own.length ? L.concat(own) : L;
}
/** Where a swing's seat is at time t. */
export function swung(q, t, r) { const a = Math.sin(t * 1.5 + q.k) * 0.2, d = -2.5 * Math.sin(a); return { x: q.x + Math.sin(r) * d, z: q.z + Math.cos(r) * d, y: q.y + 3.1 - 2.5 * Math.cos(a) }; }
