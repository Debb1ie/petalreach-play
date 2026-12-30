// Painted faces: big eyes, brows, mouth and markings, drawn once per combination and shared.
import * as THREE from 'three';
import { LOOK } from '/shared/data.js';

/** The beard a look wears. The old 'Bearded' face still means a full one. */
export const BEARDED = l => l.beard || (l.face === 4 ? 5 : 0);
const S = 512, cache = new Map(), rgb = c => new THREE.Color(c), css = (c, m = 1, w = 0) => { const q = rgb(c).multiplyScalar(m).lerp(new THREE.Color('#ffffff'), w); return `#${q.getHexString()}`; }, blend = (a, b, t) => `#${rgb(a).lerp(rgb(b), t).getHexString()}`;
/** Paints one face in a 512 square; fine draws the same thing with more dots. */
function draw(o, shut, fine) {
  const Q = fine ? 1.75 : 1, c = document.createElement('canvas'); c.width = c.height = S * Q; const g = c.getContext('2d'); g.scale(Q, Q); g.lineCap = g.lineJoin = 'round'; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const eye = LOOK.eye[o.eye], skin = LOOK.skin[o.skin], fem = o.body === 1, masc = o.body === 0, stern = o.face === 3 || o.face === 5, deep = blend(css(skin, 0.42), '#5a1c12', 0.25), lite = css(skin, 1.06, 0.3), warm = blend(skin, '#c8402c', 0.55), line = '#1c100d';
  const blot = (x, y, rx, ry, col, a, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1), h = v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0'); r.addColorStop(0, col + h(a)); r.addColorStop(0.5, col + h(a * 0.5)); r.addColorStop(1, col + '00'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); };
  g.fillStyle = skin; g.fillRect(0, 0, S, S);
  // the planes of the face: temples, sockets, under the cheekbones, under the lip and jaw
  blot(256, 40, 330, 120, deep, 0.3); for (const k of [-1, 1]) { blot(256 + k * 268, 330, 95, 260, deep, 0.4); blot(256 + k * 176, 410, 74, 44, deep, masc ? 0.36 : 0.24, -k * 0.6); blot(256 + k * 150, 338, 62, 30, lite, 0.45, -k * 0.35); blot(256 + k * 136, 356, 62, 40, warm, o.face === 1 ? 0.5 : fem ? 0.26 : 0.16); blot(256 + k * 66, 286, 26, 34, deep, 0.34); blot(256 + k * 104, 262, 66, 24, deep, 0.3); blot(256 + k * 104, 322, 56, 14, deep, 0.2, k * 0.12); }
  blot(256, 200, 120, 62, lite, 0.3); blot(256, 512, 150, 34, deep, 0.45); blot(256, 482, 44, 18, lite, 0.25);
  for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? '#ffffff' : deep; g.globalAlpha = 0.028; const r = 1 + rnd() * 2.6; g.fillRect(rnd() * S, rnd() * S, r, r); } g.globalAlpha = 1;
  // nose: a lit ridge between two soft shadows, the wings and the nostrils
  for (const k of [-1, 1]) { blot(256 + k * 21, 330, 13, 62, deep, 0.27); blot(256 + k * 31, 381, 13, 15, deep, 0.34); g.fillStyle = css(skin, 0.2); g.globalAlpha = 0.72; g.beginPath(); g.ellipse(256 + k * 12.5, 392, 7.5, 3.6, k * 0.35, 0, 7); g.fill(); g.globalAlpha = 1; } blot(256, 322, 10, 66, lite, 0.6); blot(256, 372, 14, 13, '#ffffff', 0.26); blot(256, 398, 30, 9, deep, 0.34);
  // eyes
  const ey = 291; for (const k of [-1, 1]) {
    g.save(); g.translate(256 + k * 100, ey); g.scale(k, 1); const w = fem ? 54 : 50, up = (fem ? 28 : 23) * (stern ? 0.8 : 1), dn = fem ? 15 : 13, tilt = fem ? -7 : -4;
    if (fem) { blot(8, -up * 0.72, w * 1.15, 22, '#a8323a', 0.42); blot(w * 0.8, -4, 30, 22, '#a8323a', 0.4); } blot(0, -up * 0.9, w * 1.1, 18, deep, 0.42); blot(-w * 0.95, 4, 16, 15, warm, 0.45);
    const top = (e = 0, m = 1) => { g.bezierCurveTo(-w * 0.55, -up * 1.15 * m - e, w * 0.35, -up * 1.42 * m - e, w, tilt - e * 0.4); }, lid = () => { g.beginPath(); g.moveTo(-w, 6); top(); g.bezierCurveTo(w * 0.62, dn * 1.05, -w * 0.3, dn * 1.45, -w, 6); g.closePath(); };
    if (shut) { blot(0, 0, w, 20, css(skin, 0.72), 0.7); g.strokeStyle = line; g.lineWidth = 4.5; g.beginPath(); g.moveTo(-w, 6); g.bezierCurveTo(-w * 0.4, dn * 1.35, w * 0.4, dn * 1.3, w, tilt + 3); g.stroke(); } else {
      g.save(); lid(); g.fillStyle = '#ece5de'; g.fill(); g.clip(); blot(-w * 0.95, 5, 13, 11, '#d8705e', 0.75);
      const ir = fem ? 22.5 : 20, ix = -1, iy = -3, q = g.createRadialGradient(ix, iy, 2, ix, iy, ir); q.addColorStop(0, css(eye, 0.5)); q.addColorStop(0.45, css(eye, 1.25, 0.1)); q.addColorStop(0.78, css(eye, 0.95)); q.addColorStop(1, css(eye, 0.2)); g.fillStyle = q; g.beginPath(); g.arc(ix, iy, ir, 0, 7); g.fill();
      for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + rnd() * 0.1; g.strokeStyle = i % 2 ? css(eye, 1.9, 0.35) : css(eye, 0.35); g.globalAlpha = 0.34; g.lineWidth = 1.1; g.beginPath(); g.moveTo(ix + Math.cos(a) * ir * 0.42, iy + Math.sin(a) * ir * 0.42); g.lineTo(ix + Math.cos(a) * ir * (0.72 + rnd() * 0.2), iy + Math.sin(a) * ir * (0.72 + rnd() * 0.2)); g.stroke(); } g.globalAlpha = 1;
      g.fillStyle = '#0b0707'; g.beginPath(); g.arc(ix, iy, ir * 0.4, 0, 7); g.fill(); const sh = g.createLinearGradient(0, -up * 1.2, 0, 2); sh.addColorStop(0, 'rgba(30,16,18,.72)'); sh.addColorStop(1, 'rgba(30,16,18,0)'); g.fillStyle = sh; g.fillRect(-w, -up * 1.4, w * 2, up * 1.5);
      g.restore(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ix + k * 6, iy - 6, 4.6, 5.4, 0, 0, 7); g.fill(); g.globalAlpha = 0.45; g.beginPath(); g.ellipse(ix - k * 7, iy + 8, 3.6, 2.4, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      // the lash line, thickest at the outer third, the fold of the lid and a fine lower edge
      g.fillStyle = line; g.beginPath(); g.moveTo(-w - 2, 7); top(); g.lineTo(w * (fem ? 1.2 : 1.05), tilt - (fem ? 9 : 2)); g.bezierCurveTo(w * 0.4, -up * 1.42 - (fem ? 8 : 5), -w * 0.5, -up * 1.15 - (fem ? 5 : 3.5), -w - 2, 7); g.fill();
      if (fem) for (let i = 0; i < 9; i++) { const u = 0.35 + i * 0.08, x = -w + u * 2 * w, y = -up * (1.5 - Math.abs(u - 0.6) * 1.9) * 0.78; g.strokeStyle = line; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3 + i * 0.7, y - 6, x + 6 + i * 1.3, y - 10); g.stroke(); }
      g.strokeStyle = deep; g.lineWidth = 2.4; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(-w * 0.82, -up * 0.72); g.bezierCurveTo(-w * 0.35, -up * 1.62, w * 0.4, -up * 1.85, w * 1.04, tilt - up * 0.5); g.stroke(); g.globalAlpha = 0.5; g.lineWidth = 2; g.beginPath(); g.moveTo(-w * 0.8, 9); g.bezierCurveTo(-w * 0.3, dn * 1.5, w * 0.6, dn * 1.1, w, tilt + 1); g.stroke(); g.globalAlpha = 1;
    }
    // brows, hair by hair
    const t = stern ? 9 : o.face === 0 ? -2 : 2, by = -up - (fem ? 28 : 24) + (stern ? 5 : 0), th = masc ? 13 : fem ? 8 : 10; g.strokeStyle = o.brow; blot(4, by - 2, w * 1.15, th * 0.95, o.brow, 0.6); for (let i = 0; i < 110; i++) { const u = rnd(), v = rnd() - 0.5, x = -w * 1.12 + u * w * 2.32, arch = Math.sin(Math.min(1, u * 1.25) * 2.2), y = by + t * (1 - u) + 9 - arch * 12 + u * 5 + v * th * (1 - 0.72 * u ** 2), l = 8 + rnd() * 6; g.globalAlpha = 0.62; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * (0.45 + u * 0.55), y - l * (0.75 - u * 0.85) * (0.6 - v)); g.stroke(); } g.globalAlpha = 1;
    g.restore();
  }
  // lips: a darker upper one with its bow, a fuller lit lower one
  { const my = 440, mw = fem ? 38 : 42, tone = fem ? blend(skin, '#b02a3a', 0.6) : blend(css(skin, 0.82), '#a03c34', 0.5), cu = stern ? 3 : -3.5, hu = fem ? 11 : 7.5, hd = fem ? 14 : 10; blot(256, my + hd + 10, 34, 10, deep, 0.36);
    g.fillStyle = css(tone, 0.84); g.beginPath(); g.moveTo(256 - mw, my + cu); g.quadraticCurveTo(256 - mw * 0.45, my - hu * 0.8, 256 - 9, my - hu); g.quadraticCurveTo(256, my - hu * 0.62, 256 + 9, my - hu); g.quadraticCurveTo(256 + mw * 0.45, my - hu * 0.8, 256 + mw, my + cu); g.quadraticCurveTo(256, my + 6, 256 - mw, my + cu); g.fill();
    g.fillStyle = tone; g.beginPath(); g.moveTo(256 - mw * 0.94, my + cu); g.quadraticCurveTo(256, my + 5, 256 + mw * 0.94, my + cu); g.quadraticCurveTo(256 + mw * 0.45, my + hd, 256, my + hd); g.quadraticCurveTo(256 - mw * 0.45, my + hd, 256 - mw * 0.94, my + cu); g.fill(); blot(256, my + hd * 0.58, mw * 0.5, hd * 0.34, '#ffffff', fem ? 0.42 : 0.2);
    g.strokeStyle = css(tone, 0.3); g.lineWidth = 2.6; g.beginPath(); g.moveTo(256 - mw, my + cu); g.quadraticCurveTo(256 - mw * 0.4, my + 3, 256, my + 1); g.quadraticCurveTo(256 + mw * 0.4, my + 3, 256 + mw, my + cu); g.stroke(); for (const k of [-1, 1]) blot(256 + k * (mw + 5), my + cu, 9, 8, deep, 0.4); blot(256, my - hu - 9, 7, 9, deep, 0.2); }
  // the shadow of hair under a beard, or a day's stubble on its own
  if (o.beard) { const a = o.beard === 1 ? 0.3 : 0.42, H = o.brow; blot(256, 418, 52, 10, H, a * (o.beard === 3 ? 0 : 0.8)); if (o.beard !== 2) { blot(256, 494, 58, 40, H, a); if (o.beard !== 3) for (const k of [-1, 1]) { blot(256 + k * 110, 472, 80, 52, H, a); blot(256 + k * 200, 442, 60, 80, H, a * 0.7); blot(256 + k * 62, 500, 70, 36, H, a); } } }
  if (o.face === 2) for (const k of [-1, 1]) for (let i = 0; i < 16; i++) { g.fillStyle = blend(css(skin, 0.6), '#8a3a1c', 0.4); g.globalAlpha = 0.45 + rnd() * 0.3; g.beginPath(); g.arc(256 + k * (34 + rnd() * 130), 334 + rnd() * 48, 1.3 + rnd() * 2, 0, 7); g.fill(); } g.globalAlpha = 1;
  if (o.face === 5) for (const k of [-1, 1]) for (const y of [350, 374]) { g.strokeStyle = '#a82a22'; g.globalAlpha = 0.88; g.lineWidth = 10; g.beginPath(); g.moveTo(256 + k * 84, y); g.lineTo(256 + k * 186, y - 14); g.stroke(); g.globalAlpha = 1; }
  if (o.face === 6) { g.strokeStyle = blend(skin, '#8a2c22', 0.5); g.lineWidth = 6; g.beginPath(); g.moveTo(338, 206); g.lineTo(356, 262); g.moveTo(364, 318); g.lineTo(380, 392); g.stroke(); g.strokeStyle = lite; g.lineWidth = 2.4; g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** The cute face: big bright eyes, a dot of a nose and a small mouth. */
function drawCute(o, shut) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; const eye = LOOK.eye[o.eye], skin = LOOK.skin[o.skin], fem = o.body === 1, masc = o.body === 0, stern = o.face === 3 || o.face === 5, line = '#20120e';
  const blot = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, col + Math.round(a * 255).toString(16).padStart(2, '0')); r.addColorStop(1, col + '00'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); };
  g.fillStyle = skin; g.fillRect(0, 0, S, S); const deep = css(skin, 0.52), lite = css(skin, 1.08, 0.3);
  blot(256, 60, 330, 120, deep, 0.4); for (const k of [-1, 1]) { blot(256 + k * 262, 400, 92, 210, deep, 0.42); blot(256 + k * 104, 236, 78, 40, deep, 0.2); blot(256 + k * 128, 384, 66, 46, lite, 0.55); } blot(256, 500, 130, 40, deep, 0.42); blot(256, 470, 46, 20, lite, 0.4); blot(256, 170, 120, 60, lite, 0.35);
  g.save(); g.translate(0, 32); for (const k of [-1, 1]) blot(256 + k * 142, 348, 58, 32, '#f0604a', o.face === 1 ? 0.6 : 0.3);
  for (const k of [-1, 1]) {
    g.save(); g.translate(256 + k * 98, 268); g.scale(k * 0.76, 0.7); const w = fem ? 65 : 61, h = (fem ? 82 : masc ? 74 : 78) * (stern ? 0.84 : 1);
    // white, then iris clipped to it
    const lid = () => { g.beginPath(); g.moveTo(-w, 6); g.bezierCurveTo(-w * 0.75, -h * (stern ? 0.75 : 1.05), w * 0.45, -h * 1.22, w * 1.02, -h * 0.1); g.bezierCurveTo(w * 0.9, h * 0.75, -w * 0.5, h * 1.05, -w, 6); g.closePath(); };
    if (shut) { g.strokeStyle = line; g.lineWidth = 10; g.beginPath(); g.moveTo(-w, 8); g.quadraticCurveTo(0, h * 0.62, w, 2); g.stroke(); } else {
      g.save(); lid(); g.fillStyle = '#fffdf8'; g.fill(); g.clip(); const sh = g.createLinearGradient(0, -h, 0, h * 0.1); sh.addColorStop(0, 'rgba(90,80,120,.6)'); sh.addColorStop(1, 'rgba(90,80,120,0)'); g.fillStyle = sh; g.fillRect(-w, -h * 1.3, w * 2, h * 1.6);
      const ix = -3, iy = -2, rx = fem ? 47 : 43, ry = h * 0.9, q = g.createLinearGradient(0, iy - ry, 0, iy + ry); q.addColorStop(0, css(eye, 0.28)); q.addColorStop(0.45, css(eye, 1.05)); q.addColorStop(1, css(eye, 1.7, 0.4)); g.fillStyle = q; g.beginPath(); g.ellipse(ix, iy, rx, ry, 0, 0, 7); g.fill(); g.strokeStyle = css(eye, 0.2); g.lineWidth = 5; g.stroke();
      g.fillStyle = css(eye, 0.1); g.beginPath(); g.ellipse(ix, iy - 2, rx * 0.42, ry * 0.45, 0, 0, 7); g.fill(); blot(ix, iy + ry * 0.55, rx * 0.8, ry * 0.36, '#ffffff', 0.4);
      g.restore(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ix + k * 13, iy - ry * 0.42, 13, 16, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(ix - k * 14, iy + ry * 0.4, 7, 8, 0, 0, 7); g.fill();
      // upper lash, thick and tapered; a flick at the outer corner
      g.fillStyle = line; g.beginPath(); g.moveTo(-w - 3, 9); g.bezierCurveTo(-w * 0.75, -h * (stern ? 0.78 : 1.1), w * 0.45, -h * 1.28, w * 1.05, -h * 0.1); g.lineTo(w * (fem ? 1.34 : 1.14), -h * (fem ? 0.42 : 0.16)); g.bezierCurveTo(w * 0.6, -h * 1.55, -w * 0.7, -h * (stern ? 1.0 : 1.36), -w - 3, 9); g.fill();
      if (fem) for (const [x, y, a, b] of [[w * 0.98, -h * 0.35, 20, -20], [w * 0.8, -h * 0.72, 16, -24]]) { g.lineWidth = 6; g.strokeStyle = line; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + a * 0.6, y + b * 0.2, x + a, y + b); g.stroke(); }
      g.strokeStyle = css(skin, 0.45); g.lineWidth = 4; g.beginPath(); g.moveTo(-w * 0.35, h * 0.83); g.quadraticCurveTo(w * 0.35, h * 0.92, w * 0.84, h * 0.4); g.stroke(); g.lineWidth = 3; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(-w * 0.55, -h * 1.2); g.quadraticCurveTo(w * 0.1, -h * 1.62, w * 0.8, -h * 1.05); g.stroke(); g.globalAlpha = 1;
    }
    // brow
    const t = stern ? 20 : o.face === 0 ? -5 : 4, by = -h - (fem ? 38 : 31), th = masc ? 12 : fem ? 7 : 9; g.fillStyle = o.brow; g.beginPath(); g.moveTo(-w * 0.86, by + t + th * 0.4); g.quadraticCurveTo(w * 0.1, by - 15 - t * 0.35, w * 1.12, by + 7 - t * 0.5); g.quadraticCurveTo(w * 0.1, by - 13 - t * 0.35 + th * 1.3, -w * 0.8, by + t + th * 1.25); g.closePath(); g.fill(); g.restore();
  }
  g.strokeStyle = css(skin, 0.5); g.lineWidth = 5; g.beginPath(); g.globalAlpha = 0.55; g.moveTo(247, 354); g.quadraticCurveTo(256, 361, 265, 354); g.stroke(); g.globalAlpha = 1; blot(256, 332, 11, 22, '#ffffff', 0.4); blot(256, 366, 26, 10, deep, 0.3);
  { const my = 408, mw = fem ? 27 : 33; blot(256, my + 8, mw * 1.05, fem ? 13 : 10, fem ? '#d8455f' : '#b8584a', fem ? 0.55 : 0.32); g.strokeStyle = css('#7c2c22'); g.lineWidth = 6.5; g.beginPath(); if (stern) { g.moveTo(256 - mw, my + 5); g.quadraticCurveTo(256, my - 5, 256 + mw, my + 4); } else { g.moveTo(256 - mw - 2, my - 5); g.quadraticCurveTo(256, my + 15, 256 + mw + 2, my - 5); } g.stroke(); if (!stern) for (const k of [-1, 1]) { g.lineWidth = 4; g.beginPath(); g.moveTo(256 + k * (mw + 5), my - 10); g.quadraticCurveTo(256 + k * (mw + 7), my - 4, 256 + k * mw, my - 3); g.stroke(); } blot(256, my + 24, 24, 9, deep, 0.28); }
  // the shadow of hair under a beard, or a day's stubble on its own
  if (o.beard) { const a = o.beard === 1 ? 0.26 : 0.42, H = o.brow; blot(256, 396, 52, 12, H, a * (o.beard === 3 ? 0 : 0.8)); if (o.beard !== 2) { blot(256, 462, 58, 40, H, a); if (o.beard !== 3) for (const k of [-1, 1]) { blot(256 + k * 110, 440, 80, 52, H, a); blot(256 + k * 200, 410, 60, 80, H, a * 0.7); blot(256 + k * 62, 468, 70, 36, H, a); } } }
  if (o.face === 2) for (const k of [-1, 1]) for (const [x, y] of [[112, 334], [138, 350], [160, 330], [128, 366], [152, 372]]) { g.fillStyle = css(skin, 0.5); g.beginPath(); g.arc(256 + k * x, y, 4.5, 0, 7); g.fill(); }
  if (o.face === 5) for (const k of [-1, 1]) for (const y of [334, 362]) { g.strokeStyle = '#c4332a'; g.lineWidth = 13; g.beginPath(); g.moveTo(256 + k * 92, y); g.lineTo(256 + k * 186, y - 12); g.stroke(); }
  if (o.face === 6) { g.strokeStyle = css(skin, 0.7, 0.3); g.lineWidth = 9; g.beginPath(); g.moveTo(330, 150); g.lineTo(374, 372); g.stroke(); g.strokeStyle = '#ffffff66'; g.lineWidth = 3; g.stroke(); }
  g.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// The head from crown to chin: [height, half width, depth in front, depth behind]. One jaw for each build.
const smooth = K => y => { let i = 0; while (i < K.length - 2 && K[i + 1][0] > y) i++; const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], h = c[0] - b[0], t = Math.max(0, Math.min(1, (y - b[0]) / h)); return [1, 2, 3].map(k => { const m0 = (c[k] - a[k]) / ((c[0] - a[0]) || 1) * h, m1 = (d[k] - b[k]) / ((d[0] - b[0]) || 1) * h; return Math.max(0, (2 * t ** 3 - 3 * t * t + 1) * b[k] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * c[k] + (t ** 3 - t * t) * m1); }); };
const TOP = [[0.325, 0, 0, 0], [0.305, 0.11, 0.105, 0.125], [0.25, 0.188, 0.186, 0.21], [0.16, 0.24, 0.24, 0.272], [0.06, 0.25, 0.256, 0.284]];
const HEAD = [ // cheekbones level with the eyes, a corner to the jaw beside the mouth, then straight in to a small chin
  smooth([...TOP, [-0.02, 0.243, 0.254, 0.262], [-0.08, 0.23, 0.25, 0.224], [-0.13, 0.211, 0.243, 0.182], [-0.168, 0.188, 0.234, 0.136], [-0.21, 0.145, 0.22, 0.085], [-0.243, 0.096, 0.2, 0.05], [-0.262, 0.055, 0.15, 0.03], [-0.27, 0, 0, 0]]),
  smooth([...TOP, [-0.02, 0.242, 0.253, 0.26], [-0.08, 0.227, 0.247, 0.22], [-0.13, 0.203, 0.238, 0.176], [-0.17, 0.17, 0.226, 0.128], [-0.208, 0.126, 0.21, 0.08], [-0.237, 0.082, 0.19, 0.045], [-0.254, 0.047, 0.14, 0.028], [-0.262, 0, 0, 0]]),
], CHIN = [-0.27, -0.262];
const bell = (d, r) => Math.exp(-(d * d) / (r * r)), step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How far the features stand out from the plain head. q: distance from the middle of the face. */
function relief(q, y, fem) {
  const n = step(0.022, -0.074, y), ridge = (0.01 + 0.047 * n) * step(0.05, 0.0, y) * step(-0.099, -0.08, y) * bell(q, 0.015 + 0.0085 * n);
  return ridge + 0.02 * bell(q - 0.023, 0.0125) * bell(y + 0.084, 0.013) - 0.021 * bell(q - 0.07, 0.042) * bell(y - 0.002, 0.03) + 0.008 * bell(q - 0.099, 0.034) * bell(y, 0.02) + (fem ? 0.005 : 0.011) * bell(q - 0.075, 0.06) * bell(y - 0.047, 0.02)
    + 0.012 * bell(q - 0.14, 0.05) * bell(y + 0.052, 0.04) - (fem ? 0.004 : 0.01) * bell(q - 0.145, 0.045) * bell(y + 0.13, 0.045) + (fem ? 0.013 : 0.01) * bell(q, 0.034) * (bell(y + 0.137, 0.0085) + 1.15 * bell(y + 0.158, 0.011)) - 0.005 * bell(q, 0.045) * bell(y + 0.1465, 0.0045) - 0.008 * bell(q, 0.04) * bell(y + 0.186, 0.014) + 0.016 * bell(q, fem ? 0.036 : 0.05) * bell(y + 0.232, 0.028);
}
const bump = (x, y, a, b, r) => Math.exp(-(((x - a) ** 2 + (y - b) ** 2) / (r * r)));
/** The same for the cute face: soft cheeks and a button nose. */
const soft = (x, y) => { const q = Math.abs(x); return (0.03 * bump(x, y * 0.85, 0, -0.078, 0.024) + 0.012 * bump(x, y * 0.6, 0, -0.02, 0.026) - 0.014 * bump(q, y, 0.1, 0.0, 0.055) + 0.012 * bump(q, y, 0.135, -0.105, 0.07) + 0.007 * bump(x, y * 1.4, 0, -0.215, 0.035) + 0.014 * bump(x, y, 0, -0.232, 0.045) - 0.006 * bump(x, y, 0, -0.186, 0.028)); };
/** Half width, depth in front and depth behind of the bare head at a height. */
export const skull = y => HEAD[0](y);
/** A point on the skin. a: 0 looks forward, in radians; off lifts it away from the face. */
export function skin(fem, a, y, off = 0, cute = false) {
  const [w, f, b] = HEAD[fem ? 1 : 0](y), c = Math.cos(a), s = Math.sin(a); let x = s * w, z = c * (c > 0 ? f : b); if (c > 0) z += c * (cute ? soft(x, y) : relief(Math.abs(x), y, fem));
  // the jaw: from the chin the edge climbs back to the ear, and the skull tucks in over the neck
  if (y < -0.06) { const t = Math.max(0, Math.min(1, (0.13 - z) / 0.2)), k = t * t * (3 - 2 * t); y += (-0.06 - y) * 0.54 * k; x *= 1 - 0.1 * k * Math.min(1, (-0.06 - y) / 0.06); }
  return off ? [x + s * off, y - Math.max(0, -y - 0.185) * off * 6, z + c * off] : [x, y, z];
}
/** The head as a mesh, with its points gathered where the features are. */
function headGeo(fem, nu, nv, cute) {
  const top = 0.325, H = top - CHIN[fem], ys = [], D = 400; let sum = 0; const cum = [0]; for (let i = 0; i < D; i++) { const y = CHIN[fem] + H * (i + 0.5) / D, e = Math.min(top - y, y - CHIN[fem]); sum += 1 + 2.4 * bell(y + 0.1, 0.1) + 5 * bell(e, 0.02); cum.push(sum); } for (let j = 0, i = 0; j <= nv; j++) { const want = sum * j / nv; while (i < D - 1 && cum[i + 1] < want) i++; ys.push(CHIN[fem] + H * Math.min(1, (i + (want - cum[i]) / (cum[i + 1] - cum[i])) / D)); }
  const pos = [], uv = [], idx = [], m = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = (i / nu * 2 - 1) * Math.PI, v = skin(fem, t - 0.62 * Math.sin(t), ys[j], 0, cute); pos.push(...v); uv.push(v[2] > 0.05 ? Math.max(0.004, Math.min(0.996, (v[0] + 0.25) / 0.5)) : i < nu / 2 ? 0.004 : 0.996, Math.max(0.004, Math.min(0.996, (v[1] + 0.215) / 0.5))); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * m + i; idx.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal; for (let r = 0; r <= nv; r++) { const a = r * m, b = a + nu, q = [N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)], l = Math.hypot(...q) || 1; for (const i of [a, b]) N.setXYZ(i, q[0] / l, q[1] / l, q[2] / l); } return g;
}
const faceG = [];
/** The whole head: skin and painted features in one mesh. Blinks when update is called; lod picks a lighter head for people further off. */
export function face(look, brow, fine = false) {
  const o = { eye: look.eye, face: look.face, body: look.body, skin: look.skin, brow, beard: BEARDED(look), cute: !look.style }, k = Object.values(o).join() + fine; let t = cache.get(k); if (!t) { if (cache.size > 60) { const [a, b] = cache.entries().next().value; b.forEach(q => q.dispose()); cache.delete(a); } cache.set(k, t = o.cute ? [drawCute(o), drawCute(o, true)] : [draw(o, false, fine), draw(o, true, fine)]); }
  const fem = look.body === 1 ? 1 : 0, G = faceG[fem + (o.cute ? 2 : 0)] ??= [headGeo(fem, o.cute ? 48 : 64, o.cute ? 40 : 56, o.cute), headGeo(fem, 32, 26, o.cute)];
  const L = [G[0].clone()], m = new THREE.Mesh(L[0], new THREE.MeshPhongMaterial({ map: t[0], emissive: '#ffffff', emissiveMap: t[0], emissiveIntensity: o.cute ? 0.24 : 0.14, specular: o.cute ? '#000000' : '#2c211c', shininess: 26 })); m.castShadow = true; m.receiveShadow = false; let at = 1 + Math.random() * 4; L[0].addEventListener('dispose', () => L[1]?.dispose());
  return { m, lod(d) { const far = d > (m.geometry === L[1] ? 8 : 9); m.geometry = far ? L[1] ??= G[1].clone() : L[0]; }, blink(s) { const shut = s % 60 > at && s % 60 < at + 0.13; if (s % 60 > at + 0.13 || at - s % 60 > 6) at = (s + 1.5 + Math.random() * 4) % 60; const q = shut ? t[1] : t[0]; if (m.material.map !== q) m.material.map = m.material.emissiveMap = q; } };
}
