// Feet: one smooth boot drawn over a real last, with a heel, an arch and a toe, and the plates or bare toes that share its shape.
import * as THREE from 'three';
import { sph, P } from './creatures.js';

const at = (T, z) => { if (z <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (z <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * (z - a) / (b - a); } return T.at(-1)[1]; };
// along the foot from heel to toe, in metres from the ankle: half the width, and the height of the upper
const WIDE = [[-0.072, 0], [-0.069, 0.017], [-0.06, 0.031], [-0.045, 0.039], [-0.02, 0.042], [0.015, 0.0395], [0.045, 0.0415], [0.075, 0.048], [0.1, 0.0515], [0.122, 0.049], [0.142, 0.041], [0.157, 0.029], [0.167, 0.016], [0.172, 0]];
const HIGH = [[-0.072, 0.02], [-0.069, 0.045], [-0.06, 0.071], [-0.045, 0.086], [-0.02, 0.092], [0.02, 0.091], [0.04, 0.084], [0.06, 0.071], [0.08, 0.059], [0.1, 0.05], [0.122, 0.043], [0.142, 0.035], [0.157, 0.025], [0.167, 0.015], [0.172, 0.004]];
const Y0 = -0.47, S = x => x * x * (3 - 2 * x), mid = (k, z) => -k * 0.011 * S(Math.min(1, Math.max(0, (z - 0.03) / 0.13))), mesh = (pos, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
const zs = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return a + (b - a) * (0.55 * u + 0.45 * (0.5 - 0.5 * Math.cos(Math.PI * u))); });
/** The upper from z0 to z1, let out by grow. k is -1 for the left foot and 1 for the right. */
export function upper(k, { grow = 0, z0 = -0.072, z1 = 0.172, n = 20, m = 12, low = 1, flare = 0 } = {}) {
  const pos = [], idx = []; for (const z of zs(z0, z1, n)) { const f = grow + flare * (z - z0) / (z1 - z0), end = at(WIDE, z) > 0 || z0 > -0.07 ? 1 : 0, w = at(WIDE, z) + f * end, h = at(HIGH, z) * low + f; for (let j = 0; j <= m; j++) { const a = j / m * Math.PI, c = Math.cos(a), s = Math.sin(a); pos.push(mid(k, z) + w * Math.sign(c) * Math.abs(c) ** 0.8, Y0 + h * s ** 0.85, z + (z > 0.12 ? f * 0.8 : 0)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } return mesh(pos, idx);
}
/** The sole: heel block, arch and a toe that lifts a little. */
function sole(k) {
  const pos = [], idx = [], Z = [...zs(-0.076, -0.008, 6), -0.0079, ...zs(0.004, 0.177, 14)], under = z => z < -0.0079 ? -0.489 : z < 0.05 ? -0.477 - 0.012 * S(Math.max(0, (z - 0.005) / 0.045)) : z > 0.13 ? -0.489 + 0.006 * ((z - 0.13) / 0.047) : -0.489;
  const R = Z.map(z => [z, at(WIDE, z * 0.972) + (z < -0.075 || z > 0.176 ? 0 : 0.0055), under(z)]), strip = f => { const o = pos.length / 3; R.forEach(r => { for (const p of f(...r)) pos.push(...p); }); for (let i = 0; i < R.length - 1; i++) { const a = o + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }, T = -0.4645;
  strip((z, w, y) => [[mid(k, z) + w, y, z], [mid(k, z) + w, T, z]]); strip((z, w, y) => [[mid(k, z) - w, T, z], [mid(k, z) - w, y, z]]); strip((z, w) => [[mid(k, z) + w, T, z], [mid(k, z) - w, T, z]]); strip((z, w, y) => [[mid(k, z) - w, y, z], [mid(k, z) + w, y, z]]); return mesh(pos, idx);
}
/** A line of stitching or a strap across the foot at z. */
const seam = (k, z, r, lift = 0.001, a0 = 0.06, lean = 0) => { const w = at(WIDE, z) + lift, h = at(HIGH, z) + lift; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const a = (a0 + (1 - 2 * a0) * i / 12) * Math.PI, c = Math.cos(a), s = Math.sin(a), y = h * s ** 0.85; return new THREE.Vector3(mid(k, z) + w * Math.sign(c) * Math.abs(c) ** 0.8, Y0 + y, z + lean * s); })), 20, r, 5); };
const dim = (c, k) => new THREE.Color(c).multiplyScalar(k);
/** A leather boot below the ankle, with its sole on the ground. cap colours the toe. */
export function boot(k, c, under, cap, plated) {
  return [P(upper(k), c, 0.05, 0.3), P(upper(k, { grow: 0.0022, z0: 0.112, n: 8 }), cap ?? dim(c, 0.86), 0.04, 0.2), P(upper(k, { grow: 0.0022, z1: -0.03, n: 6 }), dim(c, 0.86), 0.04, 0.2), P(seam(k, 0.111, 0.0022, 0.002), dim(c, 0.55), 0, 0), ...(plated ? [] : [P(seam(k, 0.052, 0.0062, 0.002, 0.04, -0.014), dim(c, 0.66), 0.03, 0)]), P(sole(k), under, 0.05, 0)];
}
/** Three overlapping steel plates over the front of the boot. */
export function sabaton(k, steel, trim) {
  return [[0.03, 0.082, 0.0055], [0.07, 0.122, 0.0042], [0.108, 0.172, 0.003]].flatMap(([z0, z1, g], i) => [P(upper(k, { grow: g, z0, z1, n: i === 2 ? 9 : 5, flare: i === 2 ? 0 : 0.0015 }), dim(steel, 1 - i * 0.05), 0.03, 0.25), P(seam(k, z0 + 0.001, 0.003, g + 0.001, 0.02), trim, 0, 0)]);
}
/** A bare foot with five toes. */
export function bareFoot(k, c, claw) {
  return [P(upper(k, { z1: 0.14, low: 0.9 }), c, 0.05, 0.2), ...[0, 1, 2, 3, 4].flatMap(i => { const x = -k * (0.038 - i * 0.0185), r = [0.0165, 0.0125, 0.0118, 0.011, 0.0105][i], z = 0.142 - i * i * 0.0022 - (i ? 0 : 0.003); return [P(sph(r, x, Y0 + r * 0.72, z, 1, 0.95, 1.7, 9), c, 0.04, 0.2), P(sph(r * 0.6, x, Y0 + r * 1.2, z + r * 1.25, 1, 0.5, claw ? 1.8 : 0.8, 7), claw ?? dim(c, 1.25), 0, 0)]; }), P(upper(k, { low: 0.1, z1: 0.14, n: 10, m: 4 }).translate(0, -0.006, 0), dim(c, 0.8))];
}
