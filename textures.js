// Every texture in the game is painted here at load time.
import * as THREE from 'three';
import { rng } from '/shared/world.js';

const mod = (a, n) => ((a % n) + n) % n;
const sm = t => t * t * (3 - 2 * t);
const step = (a, b, v) => sm(Math.max(0, Math.min(1, (v - a) / (b - a))));
function lattice(seed, n) { const R = rng(seed), a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = R(); return (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy), g = (i, j) => a[mod(j, n) * n + mod(i, n)]; return (g(ix, iy) * (1 - fx) + g(ix + 1, iy) * fx) * (1 - fy) + (g(ix, iy + 1) * (1 - fx) + g(ix + 1, iy + 1) * fx) * fy; }; }
function octaves(seed, base, n) { const L = []; for (let i = 0; i < n; i++) L.push(lattice(seed + i, base << i)); return (u, v) => { let s = 0, a = 0.5, t = 0; L.forEach((l, i) => { s += l(u * (base << i), v * (base << i)) * a; t += a; a *= 0.55; }); return s / t; }; }

function tile(size, strength, f) {
  const col = new Uint8Array(size * size * 4), H = new Float32Array(size * size), nor = new Uint8Array(size * size * 4), o = [0, 0, 0, 0];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { f(x / size, y / size, o); const i = y * size + x; H[i] = o[3]; for (let k = 0; k < 3; k++) col[i * 4 + k] = Math.max(0, Math.min(255, o[k] * 255)); col[i * 4 + 3] = Math.max(0, Math.min(255, o[3] * 255)); }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, dx = (H[y * size + mod(x + 1, size)] - H[y * size + mod(x - 1, size)]) * strength, dy = (H[mod(y + 1, size) * size + x] - H[mod(y - 1, size) * size + x]) * strength, l = 1 / Math.hypot(dx, dy, 1);
    nor[i * 4] = (-dx * l * 0.5 + 0.5) * 255; nor[i * 4 + 1] = (-dy * l * 0.5 + 0.5) * 255; nor[i * 4 + 2] = (l * 0.5 + 0.5) * 255; nor[i * 4 + 3] = 255;
  }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: mk(col, true), normal: mk(nor, false) };
}

export function cobble() {
  const n = 7, R = rng(5), P = Array.from({ length: n * n }, () => [R(), R(), R(), R()]), N = octaves(20, 8, 5), W = octaves(40, 6, 3);
  return tile(512, 7, (u, v, o) => {
    const x = (u + (W(u, v) - 0.5) * 0.05) * n, y = (v + (W(v, u) - 0.5) * 0.05) * n, ix = Math.floor(x), iy = Math.floor(y); let d1 = 9, d2 = 9, c = null;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = P[mod(iy + j, n) * n + mod(ix + i, n)], d = Math.hypot(ix + i + 0.1 + p[0] * 0.8 - x, iy + j + 0.1 + p[1] * 0.8 - y); if (d < d1) { d2 = d1; d1 = d; c = p; } else if (d < d2) d2 = d; }
    const g = N(u, v), has = c[2] > 0.27 ? 1 : 0, st = has * step(0.07, 0.2, d2 - d1 + (g - 0.5) * 0.12), s = 0.78 + c[3] * 0.3 + (g - 0.5) * 0.5, dirt = 0.72 + (g - 0.5) * 0.9;
    const warm = c[2];
    o[0] = (0.5 * dirt) * (1 - st) + s * (0.71 - warm * 0.05) * st; o[1] = (0.37 * dirt) * (1 - st) + s * (0.63 - warm * 0.03) * st; o[2] = (0.27 * dirt) * (1 - st) + s * (0.58 + warm * 0.03) * st;
    o[3] = 0.3 + st * 0.45 + (g - 0.5) * 0.3;
  });
}
export function rock() {
  const N = octaves(60, 4, 6), M = octaves(80, 3, 3);
  return tile(512, 9, (u, v, o) => {
    const g = N(u, v), c = 1 - Math.abs(M(u + g * 0.05, v) * 2 - 1), crack = step(0.955, 0.995, c), s = 0.8 + (g - 0.5) * 0.62 - crack * 0.3;
    o[0] = s * 1.02; o[1] = s * 0.95; o[2] = s * 0.9; o[3] = g * 0.75 + 0.15 - crack * 0.3;
  });
}

function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
/** One slender leaf: pointed tip, round base, a pale midrib and side veins. Drawn along +x from the origin. */
function blade(g, l, w, v) {
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.16, -w * 1.25, l * 0.52, -w * 1.1, l, 0); g.bezierCurveTo(l * 0.52, w * 1.1, l * 0.16, w * 1.25, 0, 0); g.closePath();
  const q = g.createLinearGradient(0, -w, 0, w), c = k => { const n = Math.round(Math.min(255, v * k)); return `rgb(${n},${n},${n})`; }; q.addColorStop(0, c(1.12)); q.addColorStop(0.49, c(1)); q.addColorStop(0.51, c(0.74)); q.addColorStop(1, c(0.88)); g.fillStyle = q; g.fill();
  g.save(); g.clip(); g.lineWidth = Math.max(0.8, w * 0.07); g.strokeStyle = c(0.66); for (let i = 1; i < 8; i++) { const x = l * i / 9; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + l * 0.06, -w * 0.5, x + l * 0.16, -w); g.moveTo(x, 0); g.quadraticCurveTo(x + l * 0.06, w * 0.5, x + l * 0.16, w); g.stroke(); } g.restore();
  g.strokeStyle = c(1.35); g.lineWidth = Math.max(1, w * 0.13); g.beginPath(); g.moveTo(-l * 0.1, 0); g.lineTo(l * 0.95, 0); g.stroke();
}
/** A spray of thin leaves in greyscale, tinted per tree. Smaller copies are thickened so far trees keep their leaves. */
export const leafCard = seed => {
  const S = 512, R = rng(seed), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = 'rgba(150,150,150,0)'; g.fillRect(0, 0, S, S);
  for (let b = 0; b < 15; b++) { const a = b / 15 * 6.283 + R() * 0.4, far = 95 + R() * 105, n = 6; g.save(); g.translate(S / 2 + Math.cos(a) * 24, S / 2 + Math.sin(a) * 24); g.rotate(a); g.strokeStyle = '#6a6a6a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(far * 0.5, (R() - 0.5) * 26, far, 0); g.stroke();
    for (let i = 0; i < n; i++) { const u = (i + 0.6) / n, k = i % 2 ? 1 : -1, l = 50 + R() * 24; g.save(); g.translate(far * u, 0); g.rotate(k * (0.55 + R() * 0.5) * (i === n - 1 ? 0.15 : 1)); blade(g, l, l * (0.125 + R() * 0.03), 158 + R() * 70); g.restore(); } g.restore(); }
  const mips = [c]; for (let s = S / 2; s >= 1; s /= 2) { const m = document.createElement('canvas'); m.width = m.height = s; const q = m.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.drawImage(mips.at(-1), 0, 0, s, s); const d = q.getImageData(0, 0, s, s), k = s > 128 ? 1.12 : s > 16 ? 1.24 : 1.1; for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.min(255, d.data[i] * k); q.putImageData(d, 0, 0); mips.push(m); }
  const t = new THREE.CanvasTexture(c); t.mipmaps = mips; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
/** Four flowers in a 2x2 atlas. */
export const flowerAtlas = () => canvas(256, 256, g => {
  const cols = [['#ffffff', '#ffd84d', 5], ['#ffb7d5', '#fff2a8', 5], ['#fff3b0', '#ff9e3d', 7], ['#b9b4ff', '#fff6c9', 5]];
  cols.forEach(([p, c, n], k) => {
    const ox = (k % 2) * 128 + 64, oy = (k >> 1) * 128 + 64;
    for (let i = 0; i < n; i++) { g.save(); g.translate(ox, oy); g.rotate(i / n * 6.283); g.fillStyle = p; g.beginPath(); g.ellipse(0, -29, 98 / n, 27, 0, 0, 7); g.fill(); g.globalAlpha = 0.18; g.fillStyle = '#a04a80'; g.beginPath(); g.ellipse(0, -18, 7, 16, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = c; g.beginPath(); g.arc(ox, oy, 12, 0, 7); g.fill();
  });
});
export const glow = () => canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
export const puff = () => canvas(256, 256, g => {
  const R = rng(9);
  for (let i = 0; i < 60; i++) { const a = R() * 6.28, d = R() * 66, r = 24 + R() * 36, x = 128 + Math.cos(a) * d, y = 132 + Math.sin(a) * d * 0.6, q = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r), l = 225 + R() * 30; q.addColorStop(0, `rgba(${l},${l},${l},.3)`); q.addColorStop(1, `rgba(${l},${l},${l},0)`); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }
});
