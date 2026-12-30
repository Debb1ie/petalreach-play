// Deterministic world description. Imported by BOTH the server and the browser,
// so everyone agrees on where the ground, trees, bridges and spawns are.

import { REGIONS, FOLK, TRADERS } from './regions.js';
import { SWEET } from './play.js';
import { WOODS, TOWNS, THING, PLAN, WALL } from './lands.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function hash(ix, iz) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash(ix, iz), hash(ix + 1, iz), fx), lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), fx), fz);
}
export const fbm = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1 + 9, z * 2.1 - 4) * 0.3 + noise(x * 4.3 - 7, z * 4.3 + 2) * 0.15;
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}


export const VOID_Y = -34, CELL = 1000;
export const SPAWN = { x: 0, z: 11 };
export const ARENA = { x: -164, z: -46, r: 24 };
const polar = (a, d) => [Math.cos(a * Math.PI / 180) * d, Math.sin(a * Math.PI / 180) * d];

// ---- where am I? ------------------------------------------------------------
const GRID = [];
const cellKey = (x, z) => (Math.round(z / CELL) + 8) * 32 + Math.round(x / CELL) + 8;
/** The region that contains a point, or undefined between regions. */
export const regionAt = (x, z) => GRID[cellKey(x, z)];
const BY = new Map();
export const region = id => BY.get(id);

export function edgeR(is, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return is.r * (0.86 + 0.26 * noise(c * 1.6 + is.x * 0.37 + 50, s * 1.6 + is.z * 0.37 + 50) + 0.06 * noise(c * 6 + 90, s * 6 + is.x));
}
/** Signed distance to a dungeon's walls: negative inside a room or corridor. */
function caveD(R, x, z) {
  let m = 99; for (const r of R.rooms) m = Math.min(m, Math.hypot(x - r.x, z - r.z) - r.r);
  for (const [a, b, w] of R.halls) { const A = R.rooms[a], B = R.rooms[b], dx = B.x - A.x, dz = B.z - A.z, u = clamp(((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(x - A.x - dx * u, z - A.z - dz * u) - w); }
  return m + (noise(x * 0.31, z * 0.31) - 0.5) * 2.4;
}
/** Playable ground under a point. t runs from 0 in the middle to 1 at the edge. */
export function islandAt(x, z) {
  const R = regionAt(x, z); if (!R) return null;
  if (R.type === 'cave') { const t = 1 + caveD(R, x, z) / 6; return t < 1 ? { is: R.islands[0], t, d: 0 } : null; }
  for (const is of R.islands) {
    const dx = x - is.x, dz = z - is.z, d = Math.hypot(dx, dz);
    if (d > is.r * 1.2) continue;
    const t = d / edgeR(is, Math.atan2(dz, dx));
    if (t < 1) return { is, t, d };
  }
  return null;
}
function ponds(R, x, z, h) {
  for (const p of R.ponds) {
    const pd = Math.hypot(x - p.x, z - p.z) / p.r;
    if (pd < 1.7) {
      h = lerp(p.level + 0.35, h, smooth(1.05, 1.7, pd));
      if (pd < 1.12) h -= (p.depth + 0.35) * (1 - smooth(0.35, 1.12, pd));
    }
  }
  return h;
}
export function terrainH(is, x, z, t) {
  const d = Math.hypot(x - is.x, z - is.z);
  let n = (fbm(x * 0.022 + 31, z * 0.022 + 17) - 0.42) * is.amp * 1.7;
  if (is.flat) n *= smooth(is.flat, is.flat * 2.1, d);
  return ponds(BY.get(is.rg), x, z, is.h + n) - smooth(0.88, 1.0, t) * 1.5;
}
/** Which countries of a many-countried land meet at a point: [nearest, its neighbour, how much of the neighbour 0..0.5, how much of the town's own meadow 0..1]. */
export function areaMix(R, x, z) {
  const dx = x - R.x, dz = z - R.z, d = Math.hypot(dx, dz), n = R.areas.length, u = ((Math.atan2(dz, dx) / 6.2832 * 360 - 18) / 360 + (noise(x * 0.017 + 80, z * 0.017 + 30) - 0.5) * 0.09 * smooth(50, 150, d) + 1) % 1 * n + 0.5, i = Math.floor(u) % n, f = u - Math.floor(u) - 0.5;
  return [i, (i + (f > 0 ? 1 : n - 1)) % n, 0.5 * (1 - smooth(0, 16, (0.5 - Math.abs(f)) * 6.2832 / n * d)), 1 - smooth(50, 84, d)];
}
/** The country a point lies in, or the town in the middle. Undefined where a land is all one country. */
export function areaAt(R, x, z) { if (!R?.areas) return; if (Math.hypot(x - R.x, z - R.z) < R.town.r + 8) return R.heart; return R.areas[areaMix(R, x, z)[0]]; }
const SEA_Y = -11;
/** Mainland height: rolling ground, level towns, and mountains round the rim. */
export function landH(R, x, z) {
  const L = R.land, is = R.islands[0], dx = x - is.x, dz = z - is.z, d = Math.hypot(dx, dz), t = d / edgeR(is, Math.atan2(dz, dx));
  let base = L.h, n; if (R.areas) { const [i, j, w, c] = areaMix(R, x, z), v = fbm(x * L.f + 31, z * L.f + 17), one = a => a.ridge ? (1 - Math.abs(2 * noise(x * 0.021 + 5, z * 0.021) - 1) - 0.45) * a.amp * 0.8 + (v - 0.42) * a.amp : (v - 0.42) * a.amp * 1.8, A = R.areas[i], B = R.areas[j]; n = lerp(lerp(one(A), one(B), w), (v - 0.42) * L.amp, c); base = lerp(lerp(A.h, B.h, w), L.h, c); }
  else n = L.dune ? (1 - Math.abs(2 * noise(x * 0.016 + 5, z * 0.034 + fbm(x * 0.01, z * 0.01) * 1.5) - 1)) * L.amp * 0.75 + (fbm(x * L.f, z * L.f) - 0.6) * L.amp : (fbm(x * L.f + 31, z * L.f + 17) - 0.42) * L.amp * 1.8;
  for (const f of R.flats) { const q = Math.hypot(x - f.x, z - f.z); if (q < f.r * 2) n *= smooth(f.r, f.r * 2, q); }
  let h = ponds(R, x, z, base + n);
  if (L.coast) h = lerp(h, -7.5 + n * 0.12, smooth(0.72, 0.9, t)) - smooth(0.9, 1, t) * 8 - smooth(1, 1.15, t) * 8;
  const rim = L.coast ? 0 : smooth(0.94, 1.3, t); if (rim > 0) h += rim * L.edge * (0.45 + fbm(x * 0.03 + 7, z * 0.03) * 1.1);
  for (const c of R.cones) { const q = Math.hypot(x - c.x, z - c.z) / c.r; if (q < 1 && c.peak) { const v = Math.min(c.peak, (1 - q) * c.peak * 1.16), i = Math.min(c.peak - 1, Math.floor(v)); h += c.h * (i + smooth(0.4, 1, v - i)) / c.peak; } else if (q < 1) h += c.h * Math.pow(1 - q, 1.35) - (q < 0.22 ? (0.22 - q) * c.h * 1.9 : 0); }
  return h;
}
export function caveH(R, x, z) { const s = caveD(R, x, z); return R.islands[0].h + noise(x * 0.12, z * 0.12) * 0.7 + smooth(-0.3, 2.4, s) * 8 + Math.max(0, s) * 0.35 * noise(x * 0.2, z * 0.2); }

// ---- bridges -------------------------------------------------------------
function mkBridge(I, a, b) {
  const A = I[a], B = I[b], ang = Math.atan2(B.z - A.z, B.x - A.x);
  const ra = edgeR(A, ang) * 0.93, rb = edgeR(B, ang + Math.PI) * 0.93;
  const x1 = A.x + Math.cos(ang) * ra, z1 = A.z + Math.sin(ang) * ra;
  const x2 = B.x - Math.cos(ang) * rb, z2 = B.z - Math.sin(ang) * rb;
  return { a, b, x1, z1, x2, z2, y1: terrainH(A, x1, z1, 0.93) + 0.12, y2: terrainH(B, x2, z2, 0.93) + 0.12, len: Math.hypot(x2 - x1, z2 - z1), w: 2.1, sag: 1.6 };
}
export const bridgeY = (b, u) => lerp(b.y1, b.y2, u) - b.sag * 4 * u * (1 - u);

/** Walkable surface height, or -Infinity over open sky. */
export function groundHeight(x, z) {
  const R = regionAt(x, z); if (!R) return -Infinity;
  if (R.type === 'cave') return caveH(R, x, z);
  let y = -Infinity;
  if (R.type === 'land') { if (Math.abs(x - R.x) > R.size / 2 || Math.abs(z - R.z) > R.size / 2) return y; y = landH(R, x, z); if (R.land.coast) y = Math.max(y, SEA_Y - 0.6); }
  else { const hit = islandAt(x, z); if (hit) y = terrainH(hit.is, x, z, hit.t); }
  if (y > -99) for (const p of R.ponds) if (Math.hypot(x - p.x, z - p.z) < p.r * 1.1) y = Math.max(y, p.kind === 'ice' ? p.level : p.level - 0.6);
  for (const b of R.bridges) {
    const dx = b.x2 - b.x1, dz = b.z2 - b.z1, u = ((x - b.x1) * dx + (z - b.z1) * dz) / (b.len * b.len);
    if (u < 0 || u > 1) continue;
    if (Math.abs((x - b.x1) * dz - (z - b.z1) * dx) / b.len < b.w) y = Math.max(y, bridgeY(b, u));
  }
  return y;
}
/** True where mountains or dungeon walls stop you. */
export function blocked(x, z) { const R = regionAt(x, z); if (!R) return true; if (R.type === 'isles') return false; if (R.land?.coast) return Math.hypot(x - R.x, z - R.z) > 462; const h = islandAt(x, z); return !h || h.t > (R.type === 'cave' ? 0.93 : 0.97); }

// ---- paths ----------------------------------------------------------------
function addPath(R, x1, z1, x2, z2, w, wob, seed) {
  const L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.5) return; const n = Math.max(3, Math.round(L / 6)), nx = -(z2 - z1) / L, nz = (x2 - x1) / L;
  let px = x1, pz = z1;
  for (let i = 1; i <= n; i++) {
    const u = i / n, o = Math.sin(u * Math.PI) * (Math.sin(u * 5 + seed) * wob);
    const x = lerp(x1, x2, u) + nx * o, z = lerp(z1, z2, u) + nz * o;
    R.segs.push([px, pz, x, z, w]); px = x; pz = z;
  }
}
/** 0 = lawn, 1 = middle of a path. */
export function pathMask(x, z) {
  const R = regionAt(x, z); if (!R) return 0;
  let best = 0;
  const wob = (noise(x * 0.35, z * 0.35) - 0.5) * 1.5;
  for (const s of R.segs) {
    const mx = Math.max(s[0], s[2]) + 5, nx = Math.min(s[0], s[2]) - 5;
    if (x > mx || x < nx || z > Math.max(s[1], s[3]) + 5 || z < Math.min(s[1], s[3]) - 5) continue;
    const dx = s[2] - s[0], dz = s[3] - s[1], u = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(x - s[0] - dx * u, z - s[1] - dz * u) + wob;
    best = Math.max(best, 1 - smooth(s[4] * 0.75, s[4] * 1.35, d));
  }
  for (const p of R.plazas) { const q = Math.hypot(x - p.x, z - p.z); if (q < p.r + 4) best = Math.max(best, 1 - smooth(p.r, p.r * 1.23, q + wob)); }
  for (const l of R.rings) { const ad = Math.hypot(x - l.x, z - l.z) + wob; if (ad < l.r) best = Math.max(best, (1 - smooth(4.5, 6.5, ad)), 0.9 * (1 - smooth(0.7, 1.7, Math.abs(ad - l.r * 0.708)))); }
  return best;
}
export function pondDist(x, z) { let m = 99; const R = regionAt(x, z); if (R) for (const p of R.ponds) m = Math.min(m, Math.hypot(x - p.x, z - p.z) / p.r); return m; }
export function pondAt(x, z) { const R = regionAt(x, z); return R?.ponds.find(p => Math.hypot(x - p.x, z - p.z) < p.r * 0.97); }

// ---- scattered nature ---------------------------------------------------------
function scatter(R0, seed, is, count, gap, opt) {
  const R = rng(seed), out = [], land = R0.type !== 'isles';
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const a = R() * 6.2832, d = Math.sqrt(R()) * is.r * 1.1, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d;
    const hit = islandAt(x, z), s = R(), v = R(), rot = R() * 6.28;
    if (!hit || hit.t > (opt.edge ?? 0.9)) continue;
    if (is.flat && d < is.flat * (opt.clear ?? 1.25)) continue;
    if (pathMask(x, z) > 0.01 || pathMask(x + 1.5, z) > 0.2 || pathMask(x - 1.5, z) > 0.2 || pondDist(x, z) < 1.25) continue;
    if (R0.clear.some(b => Math.hypot(b.x - x, b.z - z) < b.r)) continue;
    if (out.some(o => Math.hypot(o.x - x, o.z - z) < gap)) continue;
    out.push({ x, z, y: land ? groundHeight(x, z) : terrainH(is, x, z, hit.t), s, v, rot, is: is.id });
  }
  return out;
}
const pick = (a, v) => a[Math.min(a.length - 1, Math.floor(v * a.length))];

// ---- towns ---------------------------------------------------------------------
function town(R, t, d) {
  const inner = t.r * 0.42;
  R.plazas.push({ x: t.x, z: t.z, r: inner * 0.8 }); R.flats.push({ x: t.x, z: t.z, r: t.r + 6 }); R.clear.push({ x: t.x, z: t.z, r: t.r * 1.05 });
  if (t.landmark) R.buildings.push({ type: 'landmark', kind: t.landmark, tint: t.tint, x: t.x, z: t.z, rot: 0, s: 1, r: { greattree: 3.4, icespire: 3.2, pyramid: 4.4, palace: 3.6, lighthouse: 4.2, forge: 3.4, castle: 3.8, temple: 3.4, keep: 11.6, hall: 8.6 }[t.landmark] });
}
/** Houses, once the streets are drawn: every capital has a plan of its own (shared/lands.js). */
function houses(R, t, d) {
  const S = rng(R.seed + 7), W = TOWNS[R.id], g = R.gates[0], main = Math.atan2(g.z - t.z, g.x - t.x); let placed = 0;
  for (const [x0, z0, turn] of PLAN[W.plan](t.r, S, main)) {
    if (placed >= t.n) break; const s = 0.92 + S() * 0.22, hue = S(); let x, z, ok = false; for (let k = 0; k < 14 && !ok; k++) { x = t.x + x0 + Math.cos(k * 2.4) * k * 0.27; z = t.z + z0 + Math.sin(k * 2.4) * k * 0.27; ok = clearing(R, x, z, 3.1 * s, 0.7); } if (!ok) continue;
    R.buildings.push({ type: 'house', style: R.style + (placed % 4 === 1 ? '2' : ''), x, z, rot: turn ?? Math.atan2(t.x - x, t.z - z), s, hue, r: 3.2 }); placed++;
  }
}
/** Room for something of radius r: off the road, clear of walls, people and water. */
function clearing(R, x, z, r, gap = 0.5) {
  for (let i = 0; i < 9; i++) { const a = i * 0.7854, k = i < 8 ? r : 0, X = x + Math.cos(a) * k, Z = z + Math.sin(a) * k, h = islandAt(X, Z); if (!h || h.t > 0.93 || pathMask(X, Z) > 0.12) return false; }
  const near = (L, q, own = 0) => L.some(o => Math.hypot(o.x - x, o.z - z) < r + q + (own ? o.r ?? 0 : 0));
  return !(pondDist(x, z) < 1.25 || near(R.buildings, gap, 1) || near(R.decor, gap, 1) || near(R.npcs, 2) || near(R.gates, 5) || near([R.spawn ?? { x: 1e9, z: 0 }], 3) || near(R.horses, 5) || near(R.wonders ?? [], 1, 1) || near(R.flights ?? [], 5) || near(R.nodes, 2) || R.lamps.some(l => Math.hypot(l[0] - x, l[1] - z) < r + 0.6));
}
/** Walls round the town and everything that stands about in its streets. */
function streets(R) {
  const W = TOWNS[R.id]; if (!W) return; const dawn = R.id === 'dawn', t = dawn ? { x: 0, z: 0, r: 27 } : R.town, S = rng(R.seed + 1300), put = (k, x, z, rot, o = {}) => R.decor.push({ k, x, z, rot, r: THING[k]?.[0] ?? 1, s: 1, v: S(), ...o });
  const dirs = R.gates.map(g => Math.atan2(g.z - t.z, g.x - t.x));
  if (W.wall) { const L = WALL[W.wall](t.r).map(([x, z, r]) => ({ x: t.x + x, z: t.z + z, r })), open = L.map(p => [-2.6, -1.3, 0, 1.3, 2.6].some(u => pathMask(p.x + Math.cos(p.r) * u, p.z - Math.sin(p.r) * u) > 0.02) || pondDist(p.x, p.z) < 1.1); L.forEach((p, i) => { if (open[i]) return; const end = open[(i + 1) % L.length] || open[(i + L.length - 1) % L.length] || (W.wall === 'mud' && (i % 14 === 0 || i % 14 === 13)); put(W.wall === 'mud' ? 'mudwall' : 'stonewall', p.x, p.z, p.r, { r: 2.3 }); if (end) put(W.wall === 'mud' ? 'mudtower' : 'stonetower', p.x, p.z, p.r, { r: 1.9 }); }); const box = R.decor.map(o => ({ ...o, r: o.r + 0.7 })), off = A => A.filter(o => !box.some(b => Math.hypot(b.x - o.x, b.z - o.z) < b.r)); R.trees = off(R.trees); R.rocks = off(R.rocks); R.bushes = off(R.bushes); }
  for (const [k, n, where] of W.about) { const r = THING[k][0]; let made = 0;
    for (let i = 0; i < n * 60 && made < n; i++) {
      let x, z, a = S() * 6.2832, d = t.r * { in: 0.36 + S() * 0.24, edge: 0.74 + S() * 0.3, any: 0.4 + S() * 0.56, road: 0.36 + S() * 0.6, gate: 0.86 + S() * 0.12 }[where], rot = null; if (dawn) d = Math.max(d, 13);
      if (where === 'gate' || where === 'road') { const q = dirs[(made + (i >> 4)) % dirs.length], side = i % 2 ? 1 : -1, off = r + (where === 'gate' ? 2.9 : 2.4) + S() * 2.6; if (k === 'rosearch' || k === 'coralarch') { const w = q + (S() - 0.5) * 0.7; x = t.x + Math.cos(w) * d; z = t.z + Math.sin(w) * d; if (pathMask(x, z) < 0.93 || R.decor.some(o => Math.hypot(o.x - x, o.z - z) < 9) || R.buildings.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 2.4)) continue; put(k, x, z, Math.atan2(Math.cos(q), Math.sin(q))); made++; continue; } x = t.x + Math.cos(q) * d - Math.sin(q) * off * side; z = t.z + Math.sin(q) * d + Math.cos(q) * off * side; }
      else { x = t.x + Math.cos(a) * d; z = t.z + Math.sin(a) * d; }
      if (!clearing(R, x, z, r, 0.35)) continue; if (dawn && [...R.trees, ...R.rocks, ...R.bushes].some(o => Math.hypot(o.x - x, o.z - z) < r + 1.3)) continue;
      put(k, x, z, rot ?? Math.atan2(t.x - x, t.z - z) + (where === 'in' ? 0 : (S() - 0.5) * 0.5)); made++;
    } }
}
/** Woods: groves with clearings between them, thicker along the rim, thin where monsters graze. Added last, so older trees keep their places. */
function woods(R) {
  const W = WOODS[R.id]; if (!W) return; const S = rng(R.seed + 1500), t = R.id === 'dawn' ? { x: 0, z: 0, r: 27 } : R.town, land = R.type === 'land', gap = (L, x, z, d) => L.some(o => Math.abs(o.x - x) < 24 && Math.hypot(o.x - x, o.z - z) < (o.r ?? 0) + d), grid = new Map(), key = (x, z) => Math.floor(x / 6) + ',' + Math.floor(z / 6), note = o => { const k = key(o.x, o.z); (grid.get(k) ?? grid.set(k, []).get(k)).push(o); };
  const near = (x, z, d) => { const a = Math.floor(x / 6), b = Math.floor(z / 6); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of grid.get((a + i) + ',' + (b + j)) ?? []) if (Math.hypot(o.x - x, o.z - z) < d + (o.w ?? 0)) return true; return false; };
  for (const o of R.trees) note({ x: o.x, z: o.z, w: o.style === 'giant' ? 3 : 0 }); for (const o of R.rocks) note({ x: o.x, z: o.z, w: o.s * 0.8 - 1.6 }); for (const o of R.bushes) note({ x: o.x, z: o.z, w: -1.9 }); for (const o of R.nodes) note({ x: o.x, z: o.z, w: 0.6 });
  const total = W.kinds.reduce((s, k) => s + k[1], 0), area = R.islands.reduce((s, i) => s + i.r * i.r, 0), lairs = Object.values(R.lairs), beams = R.under ? R.flights.flatMap(f => f.rings) : [], wall = t.r + 5;
  const free = (x, z, d) => !(pathMask(x, z) > 0.01 || pathMask(x + 1.6, z) > 0.1 || pathMask(x - 1.6, z) > 0.1 || pathMask(x, z + 1.6) > 0.1 || pathMask(x, z - 1.6) > 0.1 || pondDist(x, z) < 1.14 || Math.hypot(x - t.x, z - t.z) < wall || (R.outpost && Math.hypot(x - R.outpost.x, z - R.outpost.z) < R.outpost.r + 1) || gap(lairs, x, z, 2.5) || gap(R.gates, x, z, 9) || gap(R.npcs, x, z, 5) || gap(R.safe, x, z, 8) || gap(R.wonders, x, z, 1.5) || gap(R.flights, x, z, 6) || gap(R.clear, x, z, 0.5) || gap(R.buildings, x, z, 3) || gap(R.decor, x, z, 2.2) || gap(R.stones, x, z, 4) || gap(R.horses, x, z, 9) || gap(beams, x, z, 2.6) || gap(R.bridges.flatMap(b => [{ x: b.x1, z: b.z1 }, { x: b.x2, z: b.z2 }]), x, z, 6) || near(x, z, d));
  const place = (is, x, z, h, kind, n) => { const [style, , pal] = kind, v = S(), s = S(); R.trees.push({ x, z, y: land ? groundHeight(x, z) : terrainH(is, x, z, h.t), s: 0.82 + s * 0.62, v, rot: S() * 6.28, is: is.id, style, color: pick(pal, S()), variant: Math.floor(v * 97) % 3 }); note({ x, z }); };
  const kindAt = (x, z) => { const K = W.areas?.[areaAt(R, x, z).id] ?? W.kinds, all = K === W.kinds ? total : K.reduce((s, k) => s + k[1], 0); let u = clamp((noise(x * 0.021 + 60, z * 0.021 - 20) - 0.2) / 0.6 * 0.75 + S() * 0.25, 0, 0.999) * all; for (const k of K) if ((u -= k[1]) < 0) return k; return K[0]; };
  for (const is of R.islands) { const n = Math.round(W.n * is.r * is.r / area); let made = 0;
    for (let i = 0; i < n * 60 && made < n; i++) { const a = S() * 6.2832, d = Math.sqrt(S()) * is.r * 1.1, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d, h = islandAt(x, z); if (!h || h.is !== is || h.t > 0.92) continue;
      const grove = smooth(0.46, 0.6, noise(x * 0.034 + 13, z * 0.034 + 47)), rim = smooth(0.74, 0.9, h.t) * W.rim, graze = R.spawns.some(s => Math.hypot(s.x - x, s.z - z) < s.r * 0.8) ? 0.12 : 1; if (S() > Math.max(grove, rim, 0.2) * graze || W.share && S() > (W.share[areaAt(R, x, z).id] ?? 1) || !free(x, z, 3.5)) continue; place(is, x, z, h, kindAt(x, z)); made++; } }
  for (let i = 0, made = 0; i < W.inner * 50 && made < W.inner; i++) { const a = S() * 6.2832, d = t.r * (0.42 + S() * 0.6), x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, h = islandAt(x, z), k = W.kinds[Math.floor(S() * W.kinds.length)]; if (!h || k[0] === 'dead' || !clearing(R, x, z, 1.7, 0.6) || near(x, z, 5) || gap(R.stones, x, z, 4) || gap(R.safe, x, z, 6)) continue; place(h.is, x, z, h, k); made++; }
  if (W.oasis) for (const p of R.ponds) for (let i = 0; i < 40; i++) { const a = S() * 6.2832, d = p.r * (1.2 + S() * 0.7), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, h = islandAt(x, z); if (h && free(x, z, 2.8)) place(h.is, x, z, h, W.kinds.find(k => k[0] === W.oasis)); }
  // undergrowth at the feet of the new trees
  for (let i = 0, made = 0; i < W.bushes * 30 && made < W.bushes; i++) { const o = R.trees[Math.floor(S() * R.trees.length)], a = S() * 6.2832, d = 1.9 + S() * 1.8, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, h = islandAt(x, z); if (!h || h.t > 0.93 || !free(x, z, 1.7)) continue; const b = { x, z, y: land ? groundHeight(x, z) : terrainH(h.is, x, z, h.t), s: 0.55 + S() * 0.6, v: S(), rot: S() * 6.28, is: h.is.id }; R.bushes.push(R.bush ? { ...b, color: pick(R.bush, S()) } : { ...b, pink: b.v < 0.35 }); note({ x, z, w: -0.4 }); made++; }
}
/** What stands about in the open country of each part of a many-countried land. */
function scenes(R) {
  const S = rng(R.seed + 2700); for (const [k, area, n, where] of R.scene ?? []) { const r = THING[k][0]; let made = 0;
    for (let i = 0; i < n * 500 && made < n; i++) { const a = S() * 6.2832, d = 62 + Math.sqrt(S()) * 285, x = R.x + Math.cos(a) * d, z = R.z + Math.sin(a) * d, h = islandAt(x, z); if (!h || h.t > 0.82 || areaAt(R, x, z).id !== area) continue; let rot = S() * 6.2832;
      if (where === 'road') { let to = null; for (let q = 0; q < 12; q++) { const b = q * 0.5236; if (pathMask(x + Math.sin(b) * (r + 2.2), z + Math.cos(b) * (r + 2.2)) > 0.7) { to = b; break; } } if (to === null) continue; rot = to; }
      if (Object.values(R.lairs).some(l => Math.hypot(l.x - x, l.z - z) < l.r + r + 2) || R.cones.some(c => Math.hypot(c.x - x, c.z - z) < c.r * 0.8) || R.decor.some(o => o.k === k && Math.hypot(o.x - x, o.z - z) < (where === 'road' ? 17 : k === 'tomb' || k === 'ironfence' ? 3 : 9)) || !clearing(R, x, z, r, 0.4) || [0, 1.571, 3.142, 4.712].some(q => Math.abs(groundHeight(x + Math.cos(q) * r, z + Math.sin(q) * r) - groundHeight(x, z)) > 0.35 + r * 0.3)) continue;
      R.decor.push({ k, x, z, rot, r: THING[k][0], s: 1, v: S() }); R.clear.push({ x, z, r }); for (const q of ['rocks', 'bushes']) R[q] = R[q].filter(o => Math.hypot(o.x - x, o.z - z) > r + 0.8); made++; } }
}
/** The gate to the great isle came to Dawnmeadow last of all; whatever grew there made room. */
function pier(R) {
  const g = PIER, far = (L, r) => L.filter(o => Math.hypot(o.x - g.x, o.z - g.z) > r); R.gates.push({ to: 'isle', ...g, out: { x: g.x * 0.88, z: g.z * 0.88 } }); R.trees = far(R.trees, 5.5); R.rocks = far(R.rocks, 5); R.bushes = far(R.bushes, 4.5); R.decor = far(R.decor, 4.5); R.clear.push({ ...g, r: 6 });
}
const PIER = { x: 16, z: -57 };
const SVC = { elder: 0, shop: 1, smith: 2, way: 3, salon: 4 };
function folk(R, t) {
  (FOLK[R.id] ?? []).forEach(([name, role, svc, look], i) => { const a = 0.35 + i / 5 * 6.283, d = t.r * 0.42; let x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; R.npcs.push({ id: R.id + SVC[svc], name, role, svc, look, x, z, r: Math.atan2(x - t.x, z - t.z), rg: R.id }); });
  for (let i = 0; i < 6; i++) { const a = 0.9 + i / 6 * 6.283, d = t.r * 0.5; R.lamps.push([t.x + Math.cos(a) * d, t.z + Math.sin(a) * d]); }
}

// ---- assemble a region ----------------------------------------------------------
function build(def, index) {
  const ox = def.cell[0] * CELL, oz = def.cell[1] * CELL, at = o => o.at ? (([x, z]) => ({ x: ox + x, z: oz + z }))(polar(...o.at)) : { x: ox + o.x, z: oz + o.z };
  const R = { ...def, x: ox, z: oz, seed: 1000 + index * 97, minX: ox - (def.id === 'dawn' ? 240 : def.size / 2), minZ: oz - (def.id === 'dawn' ? 250 : def.size / 2), ponds: [], cones: [], bridges: [], segs: [], plazas: [], rings: [], flats: [], clear: [], npcs: [], buildings: [], lamps: [], stones: [], spawns: [], lairs: {}, horses: [], nodes: [], gates: [], rooms: [], halls: [], chests: [], decor: [] };
  BY.set(def.id, R); GRID[cellKey(ox, oz)] = R; R.voidY = def.sea === 'ocean' ? -15 : VOID_Y;
  if (def.id === 'dawn') dawn(R); else if (def.type === 'cave') dungeon(R, index); else wild(R, def, ox, oz, at);
  return R;
}
function dawn(R) {
  R.islands = [
    { id: 'dawn', name: 'Dawnmeadow', sub: 'Where every road begins', x: 0, z: 0, r: 74, h: 0, amp: 6, flat: 17, lv: '1–3' },
    { id: 'terrace', name: 'Blossom Terrace', sub: 'Beware the bramblebacks', x: 166, z: -34, r: 60, h: 8, amp: 8, flat: 0, lv: '3–5' },
    { id: 'mere', name: 'Mirrormere', sub: 'The water remembers', x: 14, z: -172, r: 60, h: 5, amp: 7, flat: 0, lv: '5–7' },
    { id: 'ring', name: 'The Sleeping Ring', sub: 'Tread softly', x: -164, z: -46, r: 58, h: 12, amp: 5, flat: 27, lv: '7–10' },
  ].map(i => ({ ...i, rg: 'dawn' }));
  R.ponds = [{ x: 14, z: -178, r: 17, level: 4.6, depth: 2.2 }, { x: 34, z: 30, r: 8, level: 1.2, depth: 1.3 }];
  R.spawn = SPAWN; R.safe = [SPAWN, { x: 122, z: -26 }, { x: 10, z: -128 }, { x: -124, z: -35 }];
  R.bridges = [mkBridge(R.islands, 0, 1), mkBridge(R.islands, 0, 2), mkBridge(R.islands, 0, 3)];
  R.bridges.forEach((b, i) => {
    addPath(R, 0, 0, b.x1, b.z1, 2.3, 7, i * 2.1 + 1);
    const B = R.islands[b.b];
    if (B.id === 'mere') addPath(R, b.x2, b.z2, B.x + 24, B.z + 6, 2, 5, 3);
    else addPath(R, b.x2, b.z2, B.x, B.z, 2.1, 6, i + 0.5);
  });
  addPath(R, 166, -34, 188, -66, 1.7, 5, 1); addPath(R, 166, -34, 180, 4, 1.7, 5, 4);
  addPath(R, 38, -166, 20, -202, 1.8, -7, 2); addPath(R, 0, 0, 32, 20, 1.8, 4, 2); addPath(R, 0, 0, -22, 44, 1.8, 6, 5);
  addPath(R, 8, 6, 29, 45, 1.8, -4, 2); addPath(R, 6, -6, 37, -41, 1.7, 4, 3);
  R.plazas = [{ x: 0, z: 0, r: 7 }]; R.rings = [ARENA];
  const N = (id, name, role, svc, x, z, r, look) => ({ id, name, role, svc, kind: { quest: 'elder', shop: 'trader', bounty: 'captain' }[svc], x, z, r, look, rg: 'dawn' });
  R.npcs = [
    N('n1', 'Elder Wrenna', 'Keeper of the Reach', 'quest', 5.2, -4.6, -0.8), N('n2', 'Tock', 'Wandering Trader', 'shop', -8.6, 5.4, 2.1), N('n3', 'Captain Bristle', 'Bounties', 'bounty', 9.6, 6.6, -2.2),
    N('n4', 'Smith Harrow', 'Blacksmith', 'smith', -9.6, -6.2, 0.9, { body: 0, hair: 12, hairC: 3, skin: 4, face: 4, build: 1.2, hue: 0.09 }), N('n5', 'Poppy', 'Teleporter', 'way', -4.6, -10.4, 0.4, { body: 1, hair: 4, hairC: 8, skin: 2 }),
    N('n6', 'Fennimore', 'Salon', 'salon', 12.6, 1.4, -1.6, { body: 2, hair: 5, hairC: 9, skin: 5 }), N('n7', 'Master Aldous', 'Callings', 'job', 1.2, -11.4, 0, { body: 0, hair: 6, hairC: 6, skin: 3, face: 4, height: 1.1 }),
  ];
  const H = { house: 3.3, stall: 1.5, board: 1.2, shrine: 2.5 };
  R.buildings = [
    { type: 'house', style: 'mush', x: 13, z: -13, rot: -0.75, s: 1.15, hue: 0.98 }, { type: 'house', style: 'mush', x: -15, z: -11, rot: 0.9, s: 1, hue: 0.07 },
    { type: 'house', style: 'mush', x: -17, z: 13, rot: 2.2, s: 0.95, hue: 0.8 }, { type: 'stall', x: -10.6, z: 6.8, rot: 2.1, s: 1 },
    { type: 'board', x: 11.4, z: 8.2, rot: -2.2, s: 1 }, { type: 'shrine', x: 0, z: 0, rot: 0, s: 1 },
  ].map(b => ({ ...b, r: H[b.type] }));
  R.lamps = [[5.5, 8.2], [-5.6, 8.4], [8.8, -1.4], [-9, -1.6], [-2.6, -9.4], [22, -5.5], [-24, -2.5], [4.5, -27], [21, 11]];
  R.stones = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * Math.PI * 2 + 0.28; return { x: ARENA.x + Math.cos(a) * ARENA.r, z: ARENA.z + Math.sin(a) * ARENA.r, a, h: 5 + hash(i, 77) * 3.4, fallen: i === 4 || i === 8 }; });
  R.lairs = { boss: ARENA, treant: { x: -17, z: 47, r: 11 } };
  R.gates = REGIONS[0].gates.map(g => ({ ...g, out: { x: g.x * 0.88, z: g.z * 0.88 } }));
  R.clear = [...R.buildings.map(b => ({ x: b.x, z: b.z, r: 7 })), ...R.gates.map(g => ({ x: g.x, z: g.z, r: 6 }))];
  const I = R.islands, pinkness = { dawn: 0.6, terrace: 0.92, mere: 0.3, ring: 0.35 };
  R.trees = I.flatMap((is, i) => scatter(R, 100 + i, is, [42, 58, 44, 20][i], 6.2, {})).map(t => ({ ...t, s: 0.8 + t.s * 0.65, pink: t.v < pinkness[t.is], variant: Math.floor(t.v * 97) % 3, style: 'broad' }));
  const nearTree = (o, g) => R.trees.some(t => Math.hypot(t.x - o.x, t.z - o.z) < g);
  R.rocks = I.flatMap((is, i) => scatter(R, 200 + i, is, [16, 16, 18, 34][i], 5, { edge: 0.96 })).filter(o => !nearTree(o, 2.6)).map(r => ({ ...r, s: 0.5 + r.s * r.s * 1.9, variant: Math.floor(r.v * 89) % 4 }));
  R.bushes = I.flatMap((is, i) => scatter(R, 300 + i, is, [34, 34, 34, 18][i], 3, { edge: 0.95, clear: 1.05 })).filter(o => !nearTree(o, 1.8)).map(b => ({ ...b, s: 0.55 + b.s * 0.6, pink: b.v < 0.35 }));
  R.nodes = scatter(R, 400, I[0], 14, 9, { edge: 0.8, clear: 1.3 }).map((d, i) => ({ id: 'g' + i, x: d.x, z: d.z, y: d.y, rg: 'dawn' }));
  R.spawns = [
    { kind: 'dollop', x: 50, z: 12, r: 11, n: 12, lv: [1, 2] }, { kind: 'dollop', x: -46, z: -10, r: 12, n: 12, lv: [1, 3] },
    { kind: 'puffcap', x: 42, z: -12, r: 13, n: 6, lv: [1, 2] }, { kind: 'puffcap', x: -34, z: 30, r: 13, n: 6, lv: [1, 3] },
    { kind: 'puffcap', x: -30, z: -40, r: 11, n: 4, lv: [2, 3] },
    { kind: 'brambleback', x: 150, z: -58, r: 13, n: 5, lv: [3, 4] }, { kind: 'brambleback', x: 186, z: -22, r: 14, n: 6, lv: [4, 5] },
    { kind: 'gloomwisp', x: -10, z: -160, r: 12, n: 5, lv: [5, 6] }, { kind: 'gloomwisp', x: 26, z: -206, r: 11, n: 5, lv: [6, 7] },
    { kind: 'stonelet', x: -150, z: -12, r: 9, n: 4, lv: [7, 8] }, { kind: 'stonelet', x: -176, z: -82, r: 9, n: 4, lv: [8, 9] }, { kind: 'satyr', x: 22, z: -178, r: 9, n: 4, lv: [6, 7] },
  ];
  /** Wild horses grazing near the village. Feed one to make it yours. */
  R.horses = [{ x: -27, z: 6, r: 0.6 }, { x: -31, z: 10, r: 2.4 }, { x: -30.5, z: 2, r: -1 }];
  finish(R);
}
/** Mainland and sky regions, laid out from their description. */
function wild(R, def, ox, oz, at) {
  const sky = def.type === 'isles', t = { r: 34, ...def.town, x: ox + (def.town.x ?? 0), z: oz + (def.town.z ?? 0) }, o = { r: 13, n: 3, ...def.outpost, ...at(def.outpost) }; R.town = t; R.outpost = o;
  R.islands = sky ? def.islands.map((i, k) => ({ id: def.id + k, rg: def.id, name: ['Caelum', 'Gryphon Steps', 'Rayfall', 'The Storm Seat', 'Cloudmoor'][k], sub: def.sub, lv: def.lv, ...i, x: ox + i.x, z: oz + i.z })) : [{ id: def.id, rg: def.id, name: def.name, sub: def.sub, lv: def.lv, x: ox, z: oz, r: def.land.r ?? 198, h: def.land.h, amp: def.land.amp, flat: 0 }];
  if (def.areas) { R.heart = { id: 'town', name: t.name, sub: 'Where five roads meet', lv: def.lv, env: {} }; R.areas = def.areas.map(a => ({ ...a, env: { ...R.env, ...a.env } })); R.heart.env = R.env; R.heartColor = R.areas.find(a => a.id === 'smile'); }
  R.ponds = def.ponds.map(p => ({ ...p, ...at(p) })); R.cones = (def.cones ?? []).map(c => ({ ...c, ...at(c) }));
  const toward = (p, q, d) => { const l = Math.hypot(q.x - p.x, q.z - p.z) || 1; return { x: p.x + (q.x - p.x) / l * d, z: p.z + (q.z - p.z) / l * d }; };
  const home = p => sky ? R.islands.reduce((a, b) => Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b) : t;
  R.gates = def.gates.map(g => { const p = at(g); return { to: g.to, ...p, out: toward(p, home(p), 5.5) }; });
  R.lairs = { [def.lair.kind]: { r: def.lair.r, ...at(def.lair) } }; const lair = R.lairs[def.lair.kind], den = def.den && (R.lairs[def.den.kind] = { r: def.den.r, ...at(def.den) });
  if (sky) { R.bridges = def.bridges.map(b => mkBridge(R.islands, ...b)); R.bridges.forEach((b, i) => { addPath(R, t.x, t.z, b.x1, b.z1, 2.2, 5, i * 2 + 1); const B = R.islands[b.b]; addPath(R, b.x2, b.z2, B.x + (i === 1 ? 20 : 0), B.z, 2, 5, i); }); }
  R.rails = [];
  for (const q of def.props ?? []) { const p = at(q); R.buildings.push({ s: 1, rot: Math.atan2(t.x - p.x, t.z - p.z), ...q, type: 'prop', x: p.x, z: p.z }); }
  if (def.dock) { const p = R.ponds[def.dock.pond], l = Math.hypot(p.x - t.x, p.z - t.z), ux = (p.x - t.x) / l, uz = (p.z - t.z) / l, s = l - p.r * 1.12, e = s + def.dock.len, y = p.level + 0.55; R.bridges.push({ a: 0, b: 1, dock: true, x1: t.x + ux * s, z1: t.z + uz * s, x2: t.x + ux * e, z2: t.z + uz * e, y1: y + 0.25, y2: y, len: e - s, w: 1.7, sag: 0 }); addPath(R, t.x, t.z, t.x + ux * s, t.z + uz * s, 1.9, 2, 1); }
  for (const [a, d, b, e] of def.rails ?? []) { const p = polar(a, d), q = polar(b, e); R.rails.push([t.x + p[0], t.z + p[1], t.x + q[0], t.z + q[1]]); }
  town(R, t, def); folk(R, t);
  // hamlet
  R.plazas.push({ x: o.x, z: o.z, r: 5 }); R.flats.push({ x: o.x, z: o.z, r: o.r + 3 }); R.clear.push({ x: o.x, z: o.z, r: o.r + 1 }); const back = Math.atan2(t.z - o.z, t.x - o.x);
  if (o.landmark) R.buildings.push({ type: 'landmark', kind: o.landmark, x: o.x, z: o.z, rot: 0, s: 1, r: 3.3 });
  for (let i = 0; i < o.n; i++) { const a = back + Math.PI + (i - (o.n - 1) / 2) * 1.15, x = o.x + Math.cos(a) * 9.5, z = o.z + Math.sin(a) * 9.5; R.buildings.push({ type: 'house', style: o.style ?? R.style, x, z, rot: Math.atan2(o.x - x, o.z - z), s: 0.85, hue: hash(i, R.seed), r: 3 }); }
  R.npcs.push({ id: R.id + 5, name: { verdant: 'Ranger Thistle', frost: 'Scout Ylva', solara: 'Dune-reader Safi', thal: 'Diver Okoro', ember: 'Prospector Gritt', shadow: 'The Widow Ashe', aether: 'Lookout Pell', haven: 'Warden Pip', isle: 'Captain Lakan' }[R.id], role: 'Bounties', svc: 'bounty', look: { body: index(R) % 2, hair: index(R) % 9, hairC: index(R) % 11, skin: R.id === 'thal' ? 10 : index(R) % 8 }, x: o.x + Math.cos(back) * (o.landmark ? 5.4 : 3), z: o.z + Math.sin(back) * (o.landmark ? 5.4 : 3), r: Math.atan2(Math.cos(back), Math.sin(back)), rg: R.id });
  for (const a of [0.8, -0.8]) R.lamps.push([o.x + Math.cos(back + a) * 7, o.z + Math.sin(back + a) * 7]);
  if (def.places) havenPlaces(R, def, at);
  const spots = [...R.gates, lair, o, ...(def.roads ?? []).map(a => at({ at: a })), ...(def.areas ? [den] : [])]; if (!sky) spots.forEach((p, i) => { const w = p === o || p === lair ? 1.8 : 2.2; addPath(R, t.x, t.z, p.x, p.z, w, 8, i * 1.7 + 1); });
  else for (const p of spots) { const h = home(p); addPath(R, h.x, h.z, p.x, p.z, 1.8, 3, 1); }
  for (const g of R.gates) { R.flats.push({ x: g.x, z: g.z, r: 8 }); R.clear.push({ x: g.x, z: g.z, r: 8 }); } R.flats.push({ x: lair.x, z: lair.z, r: lair.r + 4 }); R.clear.push({ x: lair.x, z: lair.z, r: lair.r }); if (den) { R.flats.push({ x: den.x, z: den.z, r: den.r + 3 }); R.clear.push({ x: den.x, z: den.z, r: den.r }); }
  R.spawn = toward(R.town, R.gates[0], t.r * 0.42 + 5); R.safe = sky ? R.islands.map(i => ({ x: i.x + 6, z: i.z + 3 })) : [R.spawn]; if (sky) R.safe[0] = R.spawn;
  houses(R, t, def);
  const total = sky ? R.islands.reduce((s, i) => s + i.r * i.r, 0) : 1, many = (seed, n, gap, opt) => R.islands.flatMap((is, i) => scatter(R, R.seed + seed + i, is, Math.round(n * (sky ? is.r * is.r / total : 1)), gap, opt));
  let k = 0; R.trees = def.trees.flatMap(([style, n, pal], q) => many(100 + q * 20, n, style === 'giant' ? 15 : 6.5, {}).map(v => ({ ...v, style, color: pick(pal, (v.v * 7.3) % 1), s: (style === 'giant' ? 1.9 : 0.85) + v.s * 0.6, variant: Math.floor(v.v * 97) % 3, q, k: k++ })));
  R.trees = R.trees.filter((a, i) => !R.trees.some((b, j) => j < i && Math.hypot(a.x - b.x, a.z - b.z) < 5));
  const nearTree = (p, g) => R.trees.some(v => Math.hypot(v.x - p.x, v.z - p.z) < g);
  R.rocks = many(200, def.rocks, 5, { edge: 0.95 }).filter(p => !nearTree(p, 3)).map(r => ({ ...r, s: 0.6 + r.s * r.s * 2.2, variant: Math.floor(r.v * 89) % 4 }));
  R.bushes = many(300, def.bushes, 3, { edge: 0.95 }).filter(p => !nearTree(p, 1.8)).map(b => ({ ...b, s: 0.55 + b.s * 0.6, color: pick(def.bush, (b.v * 5.1) % 1) }));
  R.nodes = many(400, 16, 11, { edge: 0.82 }).map((d, i) => ({ id: R.id + 'h' + i, x: d.x, z: d.z, y: d.y, rg: R.id }));
  R.spawns = def.spawns.map(s => { if (!Array.isArray(s)) return { ...s, x: ox + s.x, z: oz + s.z }; const [kind, a, d, n, l0, l1] = s, [x, z] = polar(a, d); return { kind, x: ox + x, z: oz + z, r: 14, n, lv: [l0, l1] }; });
  finish(R);
}
const index = R => (R.seed - 1000) / 97;
/** Petalhaven's own places: a lakeside park, a chapel, a cemetery, a training yard and a mountain to climb. */
function havenPlaces(R, def, at) {
  const t = R.town, Q = {}, prop = (kind, x, z, rot, r, o = {}) => R.buildings.push({ type: 'prop', kind, x, z, rot, r, s: 1, ...o }), who = (id, name, role, svc, x, z, r, look) => R.npcs.push({ id, name, role, svc, x, z, r, look, rg: R.id });
  for (const [k, a] of Object.entries(def.places)) { const p = at({ at: a }), r = { chapel: 17, graves: 16, yard: 18 }[k]; Q[k] = { ...p, r, f: Math.atan2(t.x - p.x, t.z - p.z) }; R.flats.push({ x: p.x, z: p.z, r }); R.clear.push({ x: p.x, z: p.z, r }); addPath(R, t.x, t.z, p.x, p.z, 1.9, 6, r); }
  const off = (q, x, z) => { const c = Math.cos(q.f), s = Math.sin(q.f); return [q.x + x * c + z * s, q.z - x * s + z * c]; };
  // chapel: the door looks towards town
  { const q = Q.chapel; prop('chapel', ...off(q, 0, -7), q.f, 5.2); for (const x of [-1, 1]) for (const z of [3, 6, 9]) prop('pew', ...off(q, x * 3.2, z), q.f + Math.PI, 0.8); prop('arch', ...off(q, 0, 0.2), q.f, 0); who('haven6', 'Mother Alba', 'Keeper of the Chapel', 'wed', ...off(q, 1.6, 0.6), q.f, { body: 1, hair: 3, hairC: 5, skin: 2, outfit: 1, hue: 0.12 }); R.lamps.push(off(q, -5.5, 2), off(q, 5.5, 2)); }
  // cemetery: three rows, one stone for each of the last to fall
  { const q = Q.graves; R.graves = []; for (let i = 0; i < 12; i++) { const [x, z] = off(q, (i % 4 - 1.5) * 4.4, Math.floor(i / 4) * -4.2 + 3); R.graves.push({ x, z, r: q.f }); prop('grave', x, z, q.f, 0.6, { v: i }); } prop('crypt', ...off(q, 0, -11), q.f, 2.9); for (const x of [-1, 1]) for (let i = 0; i < 4; i++) prop('railing', ...off(q, x * 10.5, i * 5 - 9.5), q.f + Math.PI / 2, 0); for (const x of [-1, 1]) prop('railing', ...off(q, x * 7.6, 8.2), q.f, 0); who('haven7', 'Old Morrow', 'Caretaker', 'grave', ...off(q, 3.6, 7), q.f, { body: 0, hair: 1, hairC: 0, skin: 1, outfit: 2, hue: 0.6, face: 4 }); R.lamps.push(off(q, -4, 8.6), off(q, 5.6, 8.6)); }
  // training yard: six dummies in two rows
  { const q = Q.yard; R.dummies = []; for (let i = 0; i < 6; i++) { const [x, z] = off(q, (i % 3 - 1) * 5, i < 3 ? -7 : -1); R.dummies.push({ x, z, f: q.f }); } for (const x of [-1, 1]) { prop('rack', ...off(q, x * 11, -4), q.f - x * Math.PI / 2, 1); prop('target', ...off(q, x * 11, 3), q.f - x * Math.PI / 2, 0.7); for (const z of [-10, -5]) prop('fence', ...off(q, x * 13.4, z), q.f + Math.PI / 2, 0); } for (const x of [-9, -4.5, 0, 4.5, 9]) prop('fence', ...off(q, x, -13), q.f, 0); who('haven8', 'Drillmaster Hale', 'Training yard', 'train', ...off(q, 3.4, 6.5), q.f, { body: 0, hair: 1, hairC: 1, skin: 5, outfit: 4, build: 1.2, face: 6, hue: 0.03 }); }
  // park round the lake
  const l = R.ponds[0], toTown = Math.atan2(t.z - l.z, t.x - l.x), ring = (a, d) => [l.x + Math.cos(toTown + a) * d, l.z + Math.sin(toTown + a) * d], face = ([x, z]) => Math.atan2(l.x - x, l.z - z); R.park = { x: l.x, z: l.z, r: l.r + 16 };
  for (const a of [-1.5, -0.95, -0.42, 0.42, 0.95, 1.5]) { const p = ring(a, 33); prop('seat', ...p, face(p), 0.7); } const g = ring(0, 38.5); prop('gazebo', ...g, face(g), 0); for (const [a, k, r] of [[0.7, 'picnic', 1.2], [-0.68, 'picnic', 1.2], [1.22, 'swing', 0.5], [-1.22, 'swing', 0.5]]) { const p = ring(a, 38); prop(k, ...p, face(p), r); } for (const a of [-1.75, -1.1, -0.25, 0.25, 1.1, 1.75]) R.lamps.push(ring(a, 36)); for (let i = 0; i < 9; i++) { const p = ring(-1.9 + i * 0.475, 30.8); prop('blooms', ...p, face(p), 0, { v: i }); R.clear.push({ x: p[0], z: p[1], r: 3 }); }
  for (let i = -6; i <= 6; i++) { const p = ring(i * 0.3, 38); R.clear.push({ x: p[0], z: p[1], r: 6 }); const q = ring((i + 1) * 0.3, 35.6), o = ring(i * 0.3, 35.6); if (i < 6) R.segs.push([o[0], o[1], q[0], q[1], 1.4]); } addPath(R, t.x, t.z, ...ring(0, 36), 2, 4, 3);
  const S = Object.entries(SWEET), LOOKS = { lila: { body: 1, hair: 15, hairC: 7, skin: 1, eye: 2, outfit: 3, hue: 0.92, face: 1, hat: 3 }, rowan: { body: 0, hair: 13, hairC: 3, skin: 3, eye: 2, outfit: 2, hue: 0.32 }, sol: { body: 0, hair: 12, hairC: 2, skin: 5, eye: 4, outfit: 5, hue: 0.12 }, mira: { body: 1, hair: 10, hairC: 1, skin: 6, eye: 0, outfit: 0, hue: 0.06, face: 1 } }, spot = [ring(0.55, 36.6), ring(-1.5, 36.8), g, ring(-0.5, 36.6)]; S.forEach(([id, s], i) => { const p = i === 2 ? [g[0] + 0.01, g[1]] : spot[i]; who(id, s.name, s.role, 'love', ...p, face(p), LOOKS[id]); });
  who('haven9', 'Skipper Vane', 'Wings and Wardrobes', 'fly', t.x + Math.cos(2.6) * t.r * 0.5, t.z + Math.sin(2.6) * t.r * 0.5, 0, { body: 2, hair: 11, hairC: 9, skin: 4, outfit: 2, hue: 0.55 });
  const m = R.cones[0]; R.summit = { x: m.x, z: m.z }; R.clear.push({ x: m.x, z: m.z, r: 16 });
}
/** Things added to older lands after everything else has been placed, so nothing there has to move. */
function extras(R) {
  if (R.id === 'dawn') {
    const g = { to: 'haven', x: -51, z: -31 }; R.gates.push({ ...g, out: { x: g.x * 0.88, z: g.z * 0.88 } }); const far = (L, r) => L.filter(o => Math.hypot(o.x - g.x, o.z - g.z) > r); R.trees = far(R.trees, 5.5); R.rocks = far(R.rocks, 5); R.bushes = far(R.bushes, 4.5); R.clear.push({ x: g.x, z: g.z, r: 6 });
    for (const [x, z, s, hue, st] of [[27, -17, 1.05, 0.62, 'mush2'], [-29, -21, 1, 0.12, 'mush'], [-30, 24, 1.1, 0.9, 'mush2'], [17, 30, 0.95, 0.55, 'mush'], [-6, -24, 0.9, 0.33, 'mush'], [30, 12, 1, 0.03, 'mush'], [-4, 28, 0.95, 0.74, 'mush2'], [-38, 2, 1.05, 0.45, 'mush'], [20, -30, 0.9, 0.86, 'mush'], [-17, 32, 0.9, 0.2, 'mush']]) for (let k = 0; k < 24; k++) { const a = k * 2.4, d = k * 0.45, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, r = 3.3 * s; if (!clearing(R, X, Z, r, 1) || R.spawns.some(q => Math.hypot(q.x - X, q.z - Z) < 7)) continue; R.buildings.push({ type: 'house', style: st, x: X, z: Z, rot: Math.atan2(-X, -Z), s, hue, r: 3.3 }); R.clear.push({ x: X, z: Z, r: 6 }); for (const [n, q] of [['trees', 5.6], ['rocks', 5], ['bushes', 4.6]]) R[n] = R[n].filter(o => Math.hypot(o.x - X, o.z - Z) > q); break; }
    R.npcs.push({ id: 'n8', name: 'Skipper Vale', role: 'Wings and Wardrobes', svc: 'fly', x: 17.6, z: -4.4, r: -1.35, rg: 'dawn', look: { body: 2, hair: 11, hairC: 9, skin: 4, outfit: 2, hue: 0.55 } });
  }
  if (R.summit) { const s = R.summit, a = Math.atan2(R.town.z - s.z, R.town.x - s.x), x = s.x - Math.cos(a) * 2.6, z = s.z - Math.sin(a) * 2.6; for (const [k, dx, dz, r] of [['bell', 0, 0, 0.9], ['seat', 2.6, 2.6, 0.7]]) R.buildings.push({ type: 'prop', kind: k, x: s.x + dx, z: s.z + dz, rot: Math.atan2(Math.cos(a), Math.sin(a)), r, s: 1 }); const chest = (id, x, z) => { const n = { id: R.id + id, x, z, y: groundHeight(x, z), rg: R.id, chest: true }; R.nodes.push(n); R.chests.push(n); }; chest('top', x, z); const c = R.cones[0]; [2.2, 4.1, 5.6].forEach((b, i) => { const q = 1 - (i + 1.12) / 4 / 1.16; chest('led' + i, c.x + Math.cos(b) * c.r * q, c.z + Math.sin(b) * c.r * q); }); const l = R.ponds[0]; chest('isle', l.x - Math.cos(a) * (l.r + 9), l.z - Math.sin(a) * (l.r + 9)); }
}
/** Workshops, inns, watchtowers, notice boards and gatehouses. Each looks for the free ground nearest to where it belongs. */
const WORKS = { dawn: ['smithy', 'potions', 'guild', 'watch', 'site'], haven: ['savepoint', 'smithy', 'potions', 'board', 'guild', 'watch', 'site'], verdant: ['savepoint', 'smithy', 'potions', 'board', 'guild', 'watch', 'site'], frost: ['savepoint', 'smithy', 'potions', 'board', 'guild', 'watch', 'site'], solara: ['savepoint', 'smithy', 'potions', 'board', 'guild', 'watch'], ember: ['savepoint', 'smithy', 'board', 'guild', 'watch', 'site'], shadow: ['savepoint', 'smithy', 'potions', 'board', 'guild', 'watch'], thal: ['savepoint', 'board'], aether: ['savepoint', 'board'] };
export const WORK = { savepoint: [3.3, 2.5, 'way'], smithy: [3.9, 3.1, 'smith'], potions: [3.4, 3, 'shop'], board: [1.6, 1.2, 'elder'], guild: [4.6, 4.1, 'bounty'], watch: [2, 1.8, 'gate'], site: [5, 3.7, 'edge'] };
function works(R) {
  const list = WORKS[R.id]; if (!list) return; const t = R.town ?? { x: 0, z: 0, r: 27 }, who = Object.fromEntries(R.npcs.filter(n => Math.hypot(n.x - t.x, n.z - t.z) < t.r).map(n => [n.svc, n])), gate = R.gates[0], out = (p, d) => { const a = Math.atan2(p.z - t.z, p.x - t.x), l = Math.hypot(p.x - t.x, p.z - t.z) + d; return { x: t.x + Math.cos(a) * l, z: t.z + Math.sin(a) * l }; };
  // a gatehouse wherever a road goes through a stone wall
  if (TOWNS[R.id]?.wall === 'stone') { const q = t.r + 3.4, on = Array.from({ length: 720 }, (_, i) => { const a = i / 720 * 6.28318; return pathMask(t.x + Math.cos(a) * q, t.z + Math.sin(a) * q) > 0.4; }), start = on.indexOf(false); for (let k = 0, from = -1; k <= 720; k++) { const i = (start + k) % 720; if (on[i] && from < 0) from = k; if (!on[i] && from >= 0) { const a = (start + (from + k - 1) / 2) / 720 * 6.28318, x = t.x + Math.cos(a) * q, z = t.z + Math.sin(a) * q; from = -1; if (pondDist(x, z) < 1.2) continue; R.decor = R.decor.filter(o => !(o.k === 'stonetower' && Math.hypot(o.x - x, o.z - z) < 7.4) && !(o.k !== 'stonewall' && Math.hypot(o.x - x, o.z - z) < 4.6)); R.decor.push({ k: 'gatehouse', x, z, rot: Math.PI / 2 - a, r: 4.6, s: 1, v: 0 }); for (const n of ['trees', 'rocks', 'bushes']) R[n] = R[n].filter(o => Math.hypot(o.x - x, o.z - z) > 6.5); } } }
  for (const kind of list) {
    const [room, solid, by] = WORK[kind], n = (R.id === 'dawn' && kind === 'guild' ? who.job : who[by]) ?? who.bounty ?? who.shop ?? gate, p = by === 'gate' ? { x: t.x + (gate.x - t.x) * 0.62, z: t.z + (gate.z - t.z) * 0.62 } : by === 'edge' ? out({ x: t.x * 2 - gate.x, z: t.z * 2 - gate.z }, 0) : out(n, room + 1.2), c = by === 'edge' ? { x: t.x + (p.x - t.x) / Math.hypot(p.x - t.x, p.z - t.z) * t.r * 0.95, z: t.z + (p.z - t.z) / Math.hypot(p.x - t.x, p.z - t.z) * t.r * 0.95 } : p;
    // inside the town wall if there is room, otherwise clear of it on the outside
    const wall = TOWNS[R.id]?.wall ? t.r + 3.4 : 0, turns = wall && by !== 'edge' ? 1800 : 900;
    for (let i = 0; i < turns; i++) { const k = i % 900, a = k * 2.39996, d = Math.sqrt(k) * 1.15, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, h = groundHeight(x, z);
      const off = Math.hypot(x - t.x, z - t.z) - wall; if (wall && (turns > 900 && i < 900 ? off > -room - 0.4 : Math.abs(off) < room + 0.8)) continue;
      if (!clearing(R, x, z, room, 0.5) || (R.spawns ?? []).some(q => Math.hypot(q.x - x, q.z - z) < q.r * 0.6 + room) || Object.values(R.lairs ?? {}).some(q => Math.hypot(q.x - x, q.z - z) < q.r + room + 2) || [0, 1.571, 3.142, 4.712].some(q => Math.abs(groundHeight(x + Math.cos(q) * room * 0.8, z + Math.sin(q) * room * 0.8) - h) > 0.55 + room * 0.1)) continue;
      const f = by === 'gate' || by === 'edge' ? t : n; R.buildings.push({ type: 'prop', kind, x, z, rot: Math.atan2(f.x - x, f.z - z), s: 1, r: solid }); R.clear.push({ x, z, r: room + 1 }); for (const q of ['trees', 'rocks', 'bushes']) R[q] = R[q].filter(o => Math.hypot(o.x - x, o.z - z) > room + (q === 'trees' ? 1.8 : 0.8)); break; }
  }
}
/** The traders a town was missing, each on open ground near the square, away from the others. */
function traders(R) {
  const t = R.town; (TRADERS[R.id] ?? []).forEach(([name, role, svc, look], i) => { for (let k = 0; k < 700; k++) { const a = (i ? 3.75 : 5.4) + k * 2.39996, d = Math.sqrt(k) * 0.7, b = i ? 3.75 : 5.4, x = t.x + Math.cos(b) * t.r * 0.44 + Math.cos(a) * d, z = t.z + Math.sin(b) * t.r * 0.44 + Math.sin(a) * d, h = groundHeight(x, z);
    if (Math.hypot(x - t.x, z - t.z) > t.r * 0.86 || !clearing(R, x, z, 1.5, 0.6) || R.npcs.some(n => Math.hypot(n.x - x, n.z - z) < 5) || R.gates.some(g => Math.hypot(g.x - x, g.z - z) < 9) || [0, 1.571, 3.142, 4.712].some(q => Math.abs(groundHeight(x + Math.cos(q), z + Math.sin(q)) - h) > 0.4)) continue;
    R.npcs.push({ id: R.id + svc, name, role, svc, look, x, z, r: Math.atan2(t.x - x, t.z - z), rg: R.id }); R.clear.push({ x, z, r: 2.4 }); for (const q of ['trees', 'rocks', 'bushes']) R[q] = R[q].filter(o => Math.hypot(o.x - x, o.z - z) > 2.6); break; } });
}
/** Ground where someone built a house before the woods grew denser: [x, z, radius]. */
const LIVED = { dawn: [[34, 5, 6.5]] };
/** Creatures that moved in later: [kind, how many, radius, levels]. They settle in open country, away from every other den. */
const LATE = { haven: [['woolly', 7, 10, [1, 3]], ['redpanda', 6, 10, [4, 6]], ['twinkle', 6, 10, [6, 8]]], verdant: [['redpanda', 6, 10, [10, 12]]], dawn: [['woolly', 5, 8, [2, 3]]] };
function newcomers(R) {
  const S = rng(R.seed + 2100), t = R.town ?? { x: 0, z: 0, r: 27 }, far = (L, x, z, d) => (L ?? []).every(o => Math.hypot(o.x - x, o.z - z) > d + (o.r ?? 0));
  for (const [kind, n, r, lv] of LATE[R.id] ?? []) for (let i = 0; i < 4000; i++) { const is = R.islands[Math.floor(S() * R.islands.length)], a = S() * 6.2832, d = Math.sqrt(S()) * is.r * 0.82, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d; if (Math.hypot(x - t.x, z - t.z) < t.r + r + 6 || !far(R.spawns, x, z, r + 1) || !far(Object.values(R.lairs), x, z, r + 8) || !far(R.gates, x, z, r + 6) || !far(R.npcs, x, z, r + 7) || !far(R.buildings, x, z, r) || !far(R.ponds, x, z, r + 2) || !far(R.wonders, x, z, r) || [0, 1.05, 2.09, 3.14, 4.19, 5.24].some(q => !islandAt(x + Math.cos(q) * r, z + Math.sin(q) * r))) continue; R.spawns.push({ kind, x, z, r, n, lv }); break; }
}
function dungeon(R, i) {
  const m = i % 2 ? -1 : 1, P = (x, z, r) => ({ x: R.x + x * m, z: R.z + z, r });
  R.rooms = [P(0, 84, 9), P(-27, 52, 13), P(26, 30, 13), P(-20, 2, 14), P(38, -14, 12), P(-46, -26, 9), P(2, -62, 21)]; R.halls = [[0, 1, 3.2], [1, 2, 3], [2, 3, 3], [2, 4, 2.8], [3, 5, 2.6], [4, 6, 3.4], [3, 6, 3.2]];
  R.islands = [{ id: R.id, rg: R.id, name: R.name, sub: R.sub, lv: R.lv, x: R.x, z: R.z, r: 100, h: 0, amp: 0, flat: 0 }];
  const A = R.rooms[0], B = R.rooms[6]; R.gates = [{ to: R.parent, x: A.x, z: A.z + 6, out: { x: A.x, z: A.z } }]; R.spawn = { x: A.x, z: A.z }; R.safe = [R.spawn]; R.lairs = { [R.boss]: { x: B.x, z: B.z - 4, r: 17 } };
  const [l0, l1] = R.lv.split('–').map(Number); R.spawns = [1, 2, 3, 4].map(k => ({ kind: R.mobs[k % 2], x: R.rooms[k].x, z: R.rooms[k].z, r: R.rooms[k].r - 4, n: 4, lv: [Math.min(l1, l0 + (k > 2 ? 1 : 0)), Math.min(l1, l0 + 1 + (k > 2 ? 1 : 0))] }));
  R.chests = [{ ...R.rooms[5] }, { x: B.x + 13, z: B.z + 9 }].map((c, k) => ({ id: R.id + 'c' + k, x: c.x, z: c.z, y: groundHeight(c.x, c.z), rg: R.id, chest: true })); R.nodes = R.chests;
  R.clear = [...R.gates.map(g => ({ ...g, r: 6 })), ...R.chests.map(c => ({ ...c, r: 4 }))]; R.trees = []; R.bushes = [];
  R.rocks = R.rooms.flatMap((q, k) => { const S = rng(R.seed + k), n = k === 6 ? 7 : 4; return Array.from({ length: n }, () => { const a = S() * 6.283, d = q.r * 0.82, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; return { x, z, s: 0.7 + S() * 0.9, v: S(), rot: S() * 6.28, variant: Math.floor(S() * 4), is: R.id }; }); }).filter(o => !R.clear.some(c => Math.hypot(c.x - o.x, c.z - o.z) < c.r) && !blocked(o.x, o.z) && R.halls.every(([a, b, w]) => { const p = R.rooms[a], q = R.rooms[b], dx = q.x - p.x, dz = q.z - p.z, u = clamp(((o.x - p.x) * dx + (o.z - p.z) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(o.x - p.x - dx * u, o.z - p.z - dz * u) > w + 0.5; })).map(o => ({ ...o, y: groundHeight(o.x, o.z) }));
  R.lamps = R.rooms.flatMap(q => [0.7, 2.4, 4, 5.5].slice(0, q.r > 12 ? 4 : 2).map(a => [q.x + Math.cos(a) * (q.r - 1.6), q.z + Math.sin(a) * (q.r - 1.6)])).filter(l => !blocked(...l));
  finish(R);
}
// ---- places of peril and flights --------------------------------------------------
/** What stands in each land's dangerous places. Every one has a treasure chest, a guardian and something nasty in the ground. */
const PERIL = {
  dawn: [['sword', 'The First Hero\'s Sword'], ['hand', 'The Reaching Hand']], verdant: [['hand', 'The Moss Colossus'], ['ribs', 'The Stagfather\'s Bones'], ['crystals', 'Fairy Fang']],
  frost: [['ribs', 'Wyrm\'s Rest'], ['crystals', 'The Frozen Crown'], ['sword', 'The Giant\'s Needle']], solara: [['ribs', 'Bones of the Leviathan'], ['hand', 'The Drowned Colossus'], ['floaters', 'The Stopped Hour']],
  thal: [['wreck', 'Wreck of the Marigold'], ['ribs', 'Whalefall'], ['crystals', 'Glasstide Spires']], ember: [['sword', 'The Titan\'s Broken Sword'], ['crystals', 'The Obsidian Crown'], ['ribs', 'The Red Brood']],
  isle: [['floaters', 'The Laughing Circle', 'smile'], ['sword', 'The Harvest Blade', 'amber'], ['wreck', 'The Black Galleon', 'grave'], ['hand', 'The Reaching Titan', 'titan'], ['ribs', 'Bones of the First Dragon', 'maw']],
  shadow: [['wreck', 'The Ship That Walked'], ['floaters', 'The Unquiet Graves'], ['hand', 'The Hanged Giant']], aether: [['floaters', 'The Broken Moon'], ['crystals', 'Stormglass']],
};
/** Solid parts of each wonder in its own space: x, z, radius. */
export const SOLID = { sword: [[0, 0, 1.5]], hand: [[0, 0, 2.5]], ribs: [[0, 9.4, 1.9], ...[-6, -3.6, -1.2, 1.2, 3.6, 6].flatMap(z => [[-3.7, z, 0.45], [3.7, z, 0.45]])], crystals: [[0, 0, 1.9], [3.6, 1.6, 0.9], [-3.3, 2.2, 0.9], [1.2, -3.8, 0.9], [-2.8, -2.6, 0.8]], floaters: [[0, 0, 1.5]], wreck: [[0, -5.4, 2], [0, -2, 2.6], [0, 1.6, 2.6], [0, 5, 1.8]] };
const CHEST = { ribs: [0, 0], wreck: [6, 1], default: [0, 5.6] };
/** Picks the spots after everything else is placed, so nothing that was already there moves. */
function perils(R) {
  const S = rng(R.seed + 900), sky = R.type === 'isles', gap = (L, x, z) => L.reduce((m, o) => Math.min(m, Math.hypot(o.x - x, o.z - z) - (o.r ?? 0)), 999), lairs = Object.values(R.lairs), folk = [...(R.town ? [R.town] : [{ x: 0, z: 0, r: 30 }]), ...(R.outpost ? [R.outpost] : [])];
  const room = (x, z, r) => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, h = islandAt(x + Math.cos(a) * r, z + Math.sin(a) * r); if (!h || h.t > 0.9) return false; } return true; };
  R.wonders = []; R.guards = []; R.flights = []; const list = PERIL[R.id] ?? [];
  for (let k = 0; k < list.length; k++) { let best = null;
    for (let i = 0; i < (list[k][2] ? 3500 : 700); i++) { const from = R.id === 'dawn' ? 1 : 0, is = R.islands[from + Math.floor(S() * (R.islands.length - from))], a = S() * 6.2832, d = Math.sqrt(S()) * is.r * 0.85, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d; if (!room(x, z, sky ? 12 : 17) || gap(folk, x, z) < (sky ? 12 : 24) || gap(R.gates, x, z) < 22 || gap(lairs, x, z) < 14 || gap(R.ponds, x, z) < 13 || gap(R.wonders, x, z) < (sky ? 40 : 75) || pathMask(x, z) > 0.01 || gap(R.npcs, x, z) < 20 || gap(R.safe, x, z) < 18 || list[k][2] && (areaAt(R, x, z).id !== list[k][2] || gap(R.spawns, x, z) < 4 || gap(R.cones, x, z) < 6)) continue;
      const h = [0, 1, 2, 3].map(q => groundHeight(x + Math.cos(q * 1.571) * 7, z + Math.sin(q * 1.571) * 7)), slope = Math.max(...h) - Math.min(...h), sc = slope * 3 + R.trees.filter(t => Math.hypot(t.x - x, t.z - z) < 11).length * 1.2 + S(); if (!best || sc < best.sc) best = { x, z, sc }; }
    if (!best) continue; const [kind, name] = list[k], rot = S() * 6.2832, c = Math.cos(rot), s = Math.sin(rot), at = (x, z) => ({ x: best.x + x * c + z * s, z: best.z - x * s + z * c }), W = { kind, name, x: best.x, z: best.z, r: sky ? 13 : 16, rot, i: k, ...(list[k][2] && { area: list[k][2] }) }; R.wonders.push(W); W.solid = SOLID[kind].map(([x, z, r]) => ({ ...at(x, z), r }));
    const ch = at(...(CHEST[kind] ?? CHEST.default)); W.chest = ch; const n = { id: R.id + 'w' + k, x: ch.x, z: ch.z, y: groundHeight(ch.x, ch.z), rg: R.id, chest: true }; R.nodes.push(n); R.chests.push(n);
    const near = [...R.spawns].sort((a, b) => Math.hypot(a.x - W.x, a.z - W.z) - Math.hypot(b.x - W.x, b.z - W.z))[0]; W.lv = near.lv.join('–'); const g = kind === 'ribs' ? at(7.5, 0) : at(4, 7.5); R.guards.push({ kind: near.kind, x: g.x, z: g.z, r: 0, n: 1, lv: [near.lv[1], near.lv[1]], elite: true });
  }
  const far = (L, r) => L.filter(o => gap(R.wonders, o.x, o.z) > r); R.trees = far(R.trees, sky ? -2 : -4.5); R.rocks = far(R.rocks, -5); R.bushes = far(R.bushes, -7);
  // flights: a wind that throws you up, with open air to glide through (the course is only used to find it)
  const tall = R.buildings.filter(b => b.type === 'landmark'), under = R.under;
  for (let i = 0; i < 1500 && R.flights.length < 3; i++) { const is = R.islands[Math.floor(S() * R.islands.length)], a = S() * 6.2832, d = Math.sqrt(S()) * is.r * 0.85, x = is.x + Math.cos(a) * d, z = is.z + Math.sin(a) * d; if (!room(x, z, 5) || gap(folk, x, z) < 6 || gap(R.gates, x, z) < 9 || gap(R.ponds, x, z) < 3 || gap(R.wonders, x, z) < 8 || gap(R.trees, x, z) < 5 || gap(R.rocks, x, z) < 4 || gap(R.npcs, x, z) < 9 || gap(lairs, x, z) < 4 || gap(R.flights, x, z) < 60 || gap(R.buildings, x, z) < 6) continue;
    const y0 = groundHeight(x, z), turn = (S() - 0.5) * 0.5; let dir = S() * 6.2832, px = x, pz = z, y = y0 + (under ? 3.6 : 23.4), ok = true; const rings = [];
    for (let k = 0; k < 8 && ok; k++) { const st = k ? 13 : 13.5; dir += k ? turn : 0; px += Math.cos(dir) * st; pz += Math.sin(dir) * st; if (k) y -= 0.75; if (blocked(px, pz) || regionAt(px, pz) !== R || Math.abs(px - R.x) > R.size / 2 - 14 || Math.abs(pz - R.z) > R.size / 2 - 14) { ok = false; break; } const g = groundHeight(px, pz); if (under) y = g + 3 + (k % 2) * 1.6; else if (g > y - 8.5) ok = false; if (under ? gap(R.trees, px, pz) < 1.5 || gap(R.wonders, px, pz) < -6 || gap(R.buildings, px, pz) < 3 : gap(tall, px, pz) < 6) ok = false; rings.push({ x: px, y, z: pz, d: dir }); }
    if (!ok || !islandAt(px, pz) || !islandAt(px + Math.cos(dir) * 12, pz + Math.sin(dir) * 12)) continue; R.flights.push({ x, z, y: y0, r: 2.1, rings }); }
  R.clear.push(...R.wonders.map(w => ({ x: w.x, z: w.z, r: w.r - 2 })), ...R.flights.map(f => ({ x: f.x, z: f.z, r: 5 })));
}
/** Things you cannot walk through: circles {x,z,r}. The first ones are the trees, in the same order. */
function finish(R) {
  R.wonders = []; R.flights = []; R.guards = []; if (R.type !== 'cave') perils(R); extras(R); if (R.type !== 'cave') { streets(R); scenes(R); woods(R); for (const [x, z, r] of LIVED[R.id] ?? []) R.trees = R.trees.filter(o => Math.hypot(o.x - x, o.z - z) > r); works(R); traders(R); newcomers(R); if (R.id === 'dawn') pier(R); for (const f of R.flights) delete f.rings; }
  const trunk = { giant: 0.5, palm: 0.3, cactus: 0.42, kelp: 0.15, coral: 0.55, birch: 0.24, cypress: 0.34, shroom: 0.5, tubes: 0.6, willow: 0.45 };
  R.colliders = [
    ...R.trees.map(t => ({ x: t.x, z: t.z, r: (trunk[t.style] ?? 0.42) * t.s })),
    ...R.rocks.map(r => ({ x: r.x, z: r.z, r: r.s * 0.85 })),
    ...R.stones.filter(s => !s.fallen).map(s => ({ x: s.x, z: s.z, r: 1.3 })),
    ...R.buildings.map(b => ({ x: b.x, z: b.z, r: b.type === 'house' ? b.r * b.s : b.r })),
    ...R.lamps.map(l => ({ x: l[0], z: l[1], r: 0.25 })), ...R.npcs.map(n => ({ x: n.x, z: n.z, r: 0.5 })), ...R.chests.map(c => ({ x: c.x, z: c.z, r: 0.7 })), ...R.wonders.flatMap(w => w.solid),
    ...R.decor.flatMap(o => o.k.endsWith('wall') ? [-1.45, 0, 1.45].map(u => ({ x: o.x + Math.cos(o.rot) * u, z: o.z - Math.sin(o.rot) * u, r: 0.85 })) : o.k === 'gatehouse' ? [-1, 1].flatMap(k => [2.95, 3.85].map(u => ({ x: o.x + Math.cos(o.rot) * u * k, z: o.z - Math.sin(o.rot) * u * k, r: 0.95 }))) : o.k.endsWith('tower') ? [{ x: o.x, z: o.z, r: 1.8 }] : THING[o.k][1] ? [{ x: o.x, z: o.z, r: THING[o.k][1] * o.s }] : []),
  ];
}
export const WORLD = REGIONS.map(build);
export const NPCS = WORLD.flatMap(r => r.npcs), NODES = WORLD.flatMap(r => r.nodes);
/** Route to a region through the gates, as a list of region ids. */
export function route(from, to) { const Q = [[from]], seen = new Set([from]); while (Q.length) { const p = Q.shift(), at = p.at(-1); if (at === to) return p; for (const g of region(at).gates) if (!seen.has(g.to)) { seen.add(g.to); Q.push([...p, g.to]); } } return null; }
// The starting region, under the names it has always had.
const D = region('dawn');
export const ISLANDS = D.islands, PONDS = D.ponds, BRIDGES = D.bridges, TREES = D.trees, ROCKS = D.rocks, BUSHES = D.bushes, DEWBLOOMS = D.nodes, HORSES = D.horses, STONES = D.stones, COLLIDERS = D.colliders, SPAWNS = D.spawns;
