// The buttons of the interface, modelled for real and photographed once: a carved token with a small object standing out of it for each
// window, and for each skill a dish of coloured enamel in a ring of twisted root, with the sign of the skill raised in metal.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { sph, cyl, cone, P, joint, lathe } from './creatures.js';
import { coil } from './critters.js';
import { box } from './terrain.js';
import { icon } from './icons.js';

const C = c => new THREE.Color(c), mul = (c, k) => C(c).multiplyScalar(k), TAU = Math.PI * 2, two = f => [-1, 1].flatMap(f);
const GOLD = '#e9b54a', PALE = '#fff0c0', DEEP = '#8a5a1c', IRON = '#98a2ae', WOOD = '#8a5a34', DARK = '#4a2c18', PAPER = '#f4e3b8';
let M; const mats = () => M ??= Object.fromEntries([['metal', 90, '#c8b48a'], ['matte', 14, '#3a3028'], ['enamel', 60, '#4a4438']].map(([k, s, c]) => [k, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: s, specular: c, side: THREE.DoubleSide, emissive: '#120e0a' })]));
const put = (g, L, m = 'metal') => joint(g, 0, 0, 0, L.map(q => q.index ? q : q), mats()[m]);
const plain = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
const slab = (pts, d, c, bev = 0.03, z = 0, holes = []) => { const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); s.holes.push(...holes); return P(plain(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 20 }).translate(0, 0, z)), c, 0.06, 0.12); };

/** Turns one of the flat signs into raised metal, 24 drawing units to 2 of ours. */
function relief(id, h = 0.16) {
  const L = [], U = 1 / 12, at = (x, y) => [(x - 12) * U, (12 - y) * U], data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${icon(id).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`); let n = 0;
  for (const p of data.paths) {
    const S = p.userData.style, z = n++ * 0.045;
    if (S.fill && S.fill !== 'none') for (const s of p.toShapes()) { const q = s.getPoints(14).map(v => at(v.x, v.y)); if (q.length < 3) continue; const H = s.holes.map(o => new THREE.Path(o.getPoints(14).map(v => new THREE.Vector2(...at(v.x, v.y))))); L.push(slab(q, h * 0.6, S.fill, 0.035, z, H)); }
    if (S.stroke && S.stroke !== 'none') { const r = Math.max(0.045, +S.strokeWidth * U * 0.5), c = S.stroke; for (const q of p.subPaths) { const V = q.getPoints(9).map(v => new THREE.Vector3(...at(v.x, v.y), z + h * 0.62)); V.forEach((a, i) => { L.push(P(sph(r, a.x, a.y, a.z, 1, 1, 1, 9), c, 0, 0.1)); const b = V[i + 1]; if (!b || a.distanceTo(b) < 1e-3) return; const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 9, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); L.push(P(g, c, 0, 0.1)); }); } }
  }
  return L;
}
const leaf = (x, y, z, a, s, c) => { const g = sph(1, 0, 0, 0, 0.3 * s, 0.13 * s, 0.05 * s, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (0.3 * s); p.setY(i, p.getY(i) * (1 - 0.55 * Math.max(0, u))); p.setZ(i, p.getZ(i) + 0.05 * s * (1 - u * u)); } g.computeVertexNormals(); return P(g.translate(0.3 * s, 0, 0).rotateZ(a).translate(x, y, z), c, 0.12, 0.3); };
/** A skill: enamel dish, twisted root, gold studs, two leaves and its sign. */
function medal(id, c1, c2) {
  const g = new THREE.Group(), dish = lathe([[0, 0], [0.4, 0.015], [0.72, 0.07], [0.9, 0.18], [0.96, 0.26]], 48).rotateX(Math.PI / 2).translate(0, 0, -0.12), col = P(dish, c1), p = col.attributes.position, a = col.attributes.color, rich = (c, k, l) => { const h = {}; C(c).getHSL(h); return new THREE.Color().setHSL(h.h, Math.min(1, h.s * 1.5), h.l * l).multiplyScalar(k); }, A = rich(c1, 0.55, 0.85), B = rich(c2, 0.4, 0.8), q = C(0);
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), t = Math.atan2(p.getY(i), p.getX(i)); q.copy(A).lerp(B, Math.min(1, r * 0.95)).multiplyScalar(1 + 0.13 * Math.cos(t * 12) * Math.min(1, r * 1.6)); a.setXYZ(i, q.r, q.g, q.b); } put(g, [col], 'enamel');
  const ring = (R, r, c, turns, ph, w) => coil(Array.from({ length: 73 }, (_, i) => { const t = i / 72 * TAU; return [Math.cos(t) * (R + Math.cos(t * turns + ph) * w), Math.sin(t) * (R + Math.cos(t * turns + ph) * w), 0.12 + Math.sin(t * turns + ph) * w]; }), r, c, r, 144, 8);
  put(g, [ring(1.02, 0.085, '#7a4c2a', 9, 0, 0.065), ring(1.02, 0.075, '#4f2f1a', 9, Math.PI, 0.065)], 'matte'); put(g, [P(new THREE.TorusGeometry(0.925, 0.035, 10, 60).translate(0, 0, 0.15), GOLD, 0.05, 0.1), ...[0, 1, 2, 3].map(i => { const t = i * TAU / 4 + TAU / 8; return P(sph(0.085, Math.cos(t) * 1.03, Math.sin(t) * 1.03, 0.23, 1, 1, 0.7, 12), GOLD, 0, 0.2); })]);
  put(g, [leaf(-0.52, -0.94, 0.24, 2.75, 1.05, '#6fae3c'), leaf(-0.42, -0.98, 0.27, 3.5, 0.85, '#98cf55'), leaf(0.52, -0.94, 0.24, 0.39, 1.05, '#6fae3c'), leaf(0.42, -0.98, 0.27, -0.36, 0.85, '#98cf55')], 'matte');
  const r = put(g, relief(id)); r.scale.setScalar(0.66); r.position.z = 0.02; return g;
}
/** The token behind every object: carved wood with a gold lip, a sunken middle and a rivet in each corner. */
function token(c) {
  const g = new THREE.Group(), R = (w, h, r, k = 0) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.quadraticCurveTo(0, -h - k, w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.quadraticCurveTo(w + k, 0, w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.quadraticCurveTo(0, h + k, -w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.quadraticCurveTo(-w - k, 0, -w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
  put(g, [slab(R(0.9, 0.9, 0.34, 0.1), 0.2, '#6b4326', 0.07, -0.42)], 'matte'); const hole = new THREE.Path(R(0.72, 0.72, 0.26, 0.08).getPoints(20).reverse()); put(g, [slab(R(0.84, 0.84, 0.32, 0.1), 0.07, GOLD, 0.03, -0.18, [hole])]);
  const pit = new THREE.CircleGeometry(0.98, 40).translate(0, 0, -0.142), p = pit.attributes.position; for (let i = 0; i < p.count; i++) p.setXY(i, Math.max(-0.76, Math.min(0.76, p.getX(i))), Math.max(-0.76, Math.min(0.76, p.getY(i)))); const q = P(plain(pit), c), a = q.attributes.color, B = mul(c, 0.34); for (let i = 1; i < a.count; i++) a.setXYZ(i, B.r, B.g, B.b); put(g, [q], 'enamel');
  put(g, two(x => two(y => [P(sph(0.075, x * 0.83, y * 0.83, -0.1, 1, 1, 0.6, 12), PALE, 0, 0.2)]))); return g;
}
const gear = (r, n, c, d, turn = 0) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++) for (const [u, R] of [[0, 0.78], [0.2, 0.8], [0.3, 1], [0.62, 1], [0.72, 0.8]]) { const t = (i + u) / n * TAU + turn; s[i || u ? 'lineTo' : 'moveTo'](Math.cos(t) * r * R, Math.sin(t) * r * R); } const h = new THREE.Path(); h.absarc(0, 0, r * 0.3, 0, TAU, true); return slab(s, d, c, 0.03, 0, [h]); };
const MENU = {
  bag: ['#5a7a3a', g => { // a satchel with its bedroll
    put(g, [P(sph(0.62, 0, -0.14, 0, 1, 0.84, 0.56, 26), '#a8652f', 0.1, 0.3), P(sph(0.64, 0, 0.12, 0.03, 1.0, 0.6, 0.58, 26), '#c07a3c', 0.1, 0.25), P(cyl(0.17, 0.17, 1.16, 0, 0, 0, 18).rotateZ(Math.PI / 2).translate(0, 0.58, 0.02), '#7f9a4e', 0.1, 0.2), ...two(k => [P(cyl(0.186, 0.186, 0.09, 0, 0, 0, 18).rotateZ(Math.PI / 2).translate(k * 0.34, 0.58, 0.02), DARK), P(sph(0.17, k * 0.5, -0.26, 0.24, 0.8, 1, 0.7, 14), '#96572a', 0.1, 0.2), P(sph(0.1, k * 0.58, 0.58, 0.02, 0.2, 1.3, 1.3, 14), '#c9d69a')])], 'matte');
    put(g, [P(box(0.13, 0.52, 0.05, 0, 0.0, 0.39), DARK), P(new THREE.TorusGeometry(0.115, 0.034, 8, 20).translate(0, -0.13, 0.43), GOLD, 0, 0.2), P(sph(0.04, 0, -0.13, 0.45), PALE)]); }],
  status: ['#8a3a3a', g => { // a plumed helm
    put(g, [P(sph(0.52, 0, 0.02, 0, 0.94, 1.12, 0.94, 28), IRON, 0.06, 0.25), P(cyl(0.5, 0.56, 0.3, 0, -0.42, 0, 28), mul(IRON, 0.8), 0.06), P(box(0.12, 0.86, 0.1, 0, -0.12, 0.48), GOLD), ...two(k => [P(box(0.33, 0.1, 0.12, k * 0.22, 0.02, 0.445, k * 0.36), '#120d10'), P(new THREE.TorusGeometry(0.075, 0.03, 8, 16).rotateY(k * 1.3).translate(k * 0.5, -0.1, 0.12), GOLD)]), P(new THREE.TorusGeometry(0.52, 0.045, 8, 40).rotateX(Math.PI / 2).scale(1, 1, 1).translate(0, -0.56, 0), GOLD), P(new THREE.TorusGeometry(0.495, 0.035, 8, 40).rotateX(Math.PI / 2).translate(0, 0.17, 0), GOLD), ...[-0.24, -0.14, 0.14, 0.24].flatMap(x => [-0.3, -0.4].map(y => P(sph(0.024, x, y, 0.5 - x * x * 0.8), '#120d10')))]);
    put(g, Array.from({ length: 9 }, (_, i) => { const u = i / 8, t = 2.1 - u * 2.7; return P(sph(0.2, 0.05 - Math.cos(t) * 0.02 + u * 0.42 - 0.12, 0.56 + Math.sin(t) * 0.24, -0.02 - u * 0.1, 0.95 - u * 0.2, 0.95 - u * 0.25, 0.5, 14), i % 2 ? '#e2483a' : '#b82c2c', 0.14, 0.3); }), 'matte'); }],
  skills: ['#3a4a8a', g => { // a little tree that bears gems
    put(g, [coil([[0, -0.72, 0], [0.05, -0.4, 0.06], [-0.03, -0.1, 0.04], [0, 0.18, 0]], 0.12, WOOD, 0.06, 20, 10), coil([[0, -0.2, 0.04], [-0.2, -0.02, 0.08], [-0.45, 0.06, 0.05]], 0.06, WOOD, 0.035, 14, 8), coil([[0, -0.1, 0.04], [0.22, 0.06, 0.08], [0.46, 0.12, 0.05]], 0.06, WOOD, 0.035, 14, 8), ...[-1, 0, 1].map(k => coil([[0, -0.62, 0], [k * 0.2, -0.7, 0.12], [k * 0.4, -0.74, 0.16]], 0.07, WOOD, 0.02, 10, 8))], 'matte');
    put(g, [[-0.5, 0.2, '#58b8ff'], [0.5, 0.26, '#ff6a9a'], [0, 0.48, '#ffd34a']].flatMap(([x, y, c]) => [P(plain(new THREE.OctahedronGeometry(0.22, 0).scale(0.85, 1.15, 0.85).translate(x, y, 0.08)), c, 0.3, 0.2)]), 'enamel').children[0].material = mats().facet ??= new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 120, specular: '#ffffff', emissive: '#1c1c28' });
    put(g, [leaf(-0.36, 0.0, 0.14, -2.4, 0.7, '#8fcf4e'), leaf(0.3, 0.02, 0.14, -0.7, 0.7, '#8fcf4e'), leaf(0.04, 0.2, 0.12, 0.5, 0.6, '#6fae3c'), leaf(-0.04, 0.2, 0.12, 2.6, 0.6, '#6fae3c')], 'matte'); }],
  quests: ['#7a5a2a', g => { // a sealed scroll and a quill
    const n = 14, page = new THREE.PlaneGeometry(0.86, 1.02, 1, n), p = page.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 + 0.09 * Math.cos(p.getY(i) * 3)); page.computeVertexNormals();
    put(g, [P(page, PAPER, 0.08), ...[0.24, 0.08, -0.08, -0.22].map((y, i) => P(box(i === 3 ? 0.34 : 0.56, 0.035, 0.02, i === 3 ? -0.11 : 0, y, 0.145), '#8a6238')), ...[1, -1].flatMap(k => [P(cyl(0.115, 0.115, 1.0, 0, 0, 0, 18).rotateZ(Math.PI / 2).translate(0, k * 0.55, 0.06), mul(PAPER, 0.88), 0.08), ...two(q => [P(sph(0.09, q * 0.55, k * 0.55, 0.06, 0.9, 1, 1, 12), '#a8402c', 0.05, 0.2)])])], 'matte');
    put(g, [P(cyl(0.17, 0.18, 0.07, 0, 0, 0, 20).rotateX(Math.PI / 2).translate(0.24, -0.34, 0.2), '#c23028', 0.1, 0.2), P(plain(new THREE.OctahedronGeometry(0.08).scale(1, 1, 0.4).translate(0.24, -0.34, 0.25)), '#ff9a80')]);
    const q = put(g, [leaf(0, 0, 0, 1.0, 1.7, '#eef4ff'), coil([[-0.14, -0.22, 0.02], [0.1, 0.16, 0.06], [0.5, 0.78, 0.04]], 0.028, '#c8a050', 0.014, 14, 7)], 'matte'); q.position.set(-0.42, -0.24, 0.3); q.scale.setScalar(0.95); }],
  craft: ['#4a5562', g => { // hammer and anvil
    put(g, [slab([[-0.36, -0.72], [0.36, -0.72], [0.3, -0.58], [0.14, -0.46], [0.14, -0.3], [0.44, -0.18], [0.44, 0.02], [-0.42, 0.02], [-0.8, -0.08], [-0.42, -0.24], [-0.16, -0.3], [-0.16, -0.46], [-0.3, -0.58]], 0.36, '#5a6470', 0.05, -0.18)]);
    const h = put(g, [P(cyl(0.055, 0.07, 0.98, 0, -0.1, 0, 12), WOOD, 0.1), P(cyl(0.085, 0.085, 0.2, 0, -0.52, 0, 12), '#a8402c')], 'matte'); joint(h, 0, 0.42, 0, [P(box(0.62, 0.27, 0.27), IRON, 0.05, 0.1), P(box(0.12, 0.31, 0.31), GOLD), P(cyl(0.17, 0.17, 0.08, 0, 0, 0, 18).rotateZ(Math.PI / 2).translate(-0.34, 0, 0), '#d8dee6')], mats().metal); h.position.set(0.14, 0.38, 0.3); h.rotation.z = 0.72;
    put(g, [[-0.4, 0.2], [-0.54, 0.34], [-0.28, 0.32], [-0.62, 0.14]].map(([x, y], i) => P(plain(new THREE.OctahedronGeometry(0.06 - i * 0.006).translate(x, y, 0.3)), '#ffc040', 0, 0)), 'enamel'); }],
  home: ['#3f7a8a', g => { // a cottage
    put(g, [P(box(0.92, 0.62, 0.6, 0, -0.34, 0), '#f0ddb4', 0.06, 0.15), slab([[-0.46, -0.04], [0.46, -0.04], [0, 0.44]], 0.56, '#e6cf9e', 0.005, -0.28), P(box(0.26, 0.42, 0.06, -0.16, -0.44, 0.31), '#7a4426'), P(box(0.24, 0.22, 0.05, 0.24, -0.28, 0.31), '#ffd560', 0, 0), ...[[0.24, -0.28, 0.27, 0.035], [0.24, -0.28, 0.035, 0.25]].map(([x, y, w, h]) => P(box(w, h, 0.07, x, y, 0.315), DARK)), ...two(k => [P(box(0.07, 0.64, 0.07, k * 0.45, -0.34, 0.29), WOOD)]), P(box(0.98, 0.07, 0.07, 0, -0.03, 0.29), WOOD), P(box(1.12, 0.1, 0.8, 0, -0.68, 0.04), '#7f8a72', 0.1), P(box(0.18, 0.4, 0.18, 0.3, 0.46, -0.1), '#8c8c92', 0.12)], 'matte');
    put(g, two(k => Array.from({ length: 5 }, (_, i) => P(box(0.18, 0.07, 0.86, 0, 0, 0.03).rotateZ(-k * 0.81).translate(k * (0.1 + i * 0.118), 0.46 - i * 0.123, 0), i % 2 ? '#c4452e' : '#a83624', 0.12, 0.1)))); put(g, [P(sph(0.028, -0.07, -0.44, 0.36), GOLD), P(cyl(0.05, 0.05, 0.9, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(0, 0.53, 0.03), '#8a2c1c')]); put(g, [leaf(-0.6, -0.62, 0.34, 1.2, 0.7, '#7fbf45'), leaf(0.5, -0.64, 0.36, 1.9, 0.7, '#7fbf45'), leaf(0.56, -0.64, 0.36, 1.0, 0.6, '#5f9a35')], 'matte'); }],
  map: ['#3a6a5a', g => { // a folded chart and a needle
    const f = (i, c) => { const q = box(0.46, 1.06, 0.03).rotateY((i % 2 ? -1 : 1) * 0.42).translate((i - 1) * 0.42, 0, 0.02); return P(q, c, 0.05, 0.1); }; put(g, [f(0, PAPER), f(1, mul(PAPER, 0.86)), f(2, PAPER)], 'matte');
    put(g, [P(sph(0.17, -0.42, 0.24, 0.07, 1.1, 0.8, 0.25, 12), '#7fb05a', 0.1), P(sph(0.2, 0.36, -0.3, 0.07, 0.9, 0.9, 0.25, 12), '#7fb05a', 0.1), P(sph(0.14, 0.02, 0.36, 0.05, 0.9, 0.7, 0.3, 12), '#6aa8c8', 0.1), ...[[-0.44, -0.3], [-0.3, -0.2], [-0.14, -0.2], [0.02, -0.08], [0.16, 0.04]].map(([x, y]) => P(sph(0.034, x, y, 0.14), '#8a3a24'))], 'matte');
    put(g, [P(cone(0.12, 0.42, 0.34, 0.12, 0.32, Math.PI, 0, 16), '#e2483a', 0, 0.1), P(sph(0.19, 0.34, 0.38, 0.32, 1, 1, 1, 18), '#e2483a', 0.05, 0.2), P(sph(0.075, 0.34, 0.4, 0.5, 1, 1, 0.5, 12), PALE)], 'enamel'); }],
  steps: ['#6a4a8a', g => { // a signpost
    const arrow = (k, w, c) => slab([[-w, -0.15], [w - 0.16, -0.15], [w + 0.08, 0], [w - 0.16, 0.15], [-w, 0.15], [-w + 0.09, 0]].map(([x, y]) => [x * k, y]), 0.1, c, 0.025, 0.08);
    put(g, [P(cyl(0.085, 0.11, 1.5, 0, -0.05, 0, 12), WOOD, 0.14, 0.2), arrow(1, 0.56, '#c98f52').translate(0.08, 0.36, 0), arrow(-1, 0.5, '#b57c42').translate(-0.06, -0.04, 0), P(sph(0.42, 0, -0.78, 0, 1, 0.28, 0.7, 16), '#6fae3c', 0.12)], 'matte');
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const t = Math.PI / 2 + i * TAU / 10, r = i % 2 ? 0.1 : 0.24; s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } put(g, [slab(s, 0.06, GOLD, 0.03, 0.02).translate(0, 0.76, 0), ...[[0.4, 0.36], [-0.32, 0.36], [0.3, -0.04], [-0.36, -0.04]].map(([x, y]) => P(sph(0.035, x, y, 0.21), PALE))]); }],
  help: ['#2f5a9a', g => { // a book that answers
    put(g, [P(box(0.98, 1.2, 0.07, 0, 0, 0.18), '#2c5cae', 0.06, 0.15), P(box(0.98, 1.2, 0.07, 0, 0, -0.18), '#234a90', 0.06), P(box(0.9, 1.1, 0.3, 0.02, 0, 0), PAPER, 0.1), P(cyl(0.21, 0.21, 1.2, 0, 0, 0, 18).scale(0.6, 1, 1).translate(-0.49, 0, 0), '#234a90', 0.06), P(box(0.12, 0.5, 0.02, 0.2, -0.72, 0.0), '#c23028')], 'matte');
    put(g, [...two(x => two(y => [P(box(0.2, 0.2, 0.09, x * 0.41, y * 0.52, 0.18), GOLD, 0, 0.1)])), ...[0.42, -0.42].map(y => P(cyl(0.215, 0.215, 0.07, 0, 0, 0, 18).scale(0.62, 1, 1.03).translate(-0.49, y, 0), GOLD)), coil([[-0.17, 0.2, 0.26], [-0.1, 0.36, 0.26], [0.08, 0.4, 0.26], [0.22, 0.28, 0.26], [0.18, 0.1, 0.26], [0.04, 0.0, 0.26], [0.02, -0.14, 0.26]], 0.066, GOLD, 0.06, 30, 10), P(sph(0.085, 0.02, -0.33, 0.27), GOLD, 0, 0.1)]); }],
  settings: ['#7a5a3a', g => { // gears in mesh
    put(g, [gear(0.58, 9, GOLD, 0.16).translate(-0.18, 0.16, -0.02), P(new THREE.TorusGeometry(0.29, 0.03, 8, 30).translate(-0.18, 0.16, 0.18), DEEP), gear(0.4, 7, IRON, 0.16, 0.3).translate(0.44, -0.42, 0.06), P(new THREE.TorusGeometry(0.19, 0.026, 8, 26).translate(0.44, -0.42, 0.26), '#5a636e'), ...[0, 1, 2].map(i => P(sph(0.045, -0.18 + Math.cos(i * 2.09 + 0.5) * 0.36, 0.16 + Math.sin(i * 2.09 + 0.5) * 0.36, 0.18), PALE))]); }],
};
/** What stands on a button: [name, group, how wide the picture is]. */
export function emblem(k, c1, c2) {
  const g = new THREE.Group(); if (c1) { g.add(medal(k, c1, c2)); g.rotation.set(-0.12, 0.1, 0); return [g, 2.52]; }
  if (k.startsWith('r_')) { put(g, relief(k.slice(2), 0.24)); g.rotation.set(-0.3, 0.32, 0); return [g, 2.15]; }
  const [c, f] = MENU[k], o = new THREE.Group(), t = token(c); f(o); o.scale.setScalar(0.9); o.rotation.set(0.2, -0.34, 0); o.position.set(0, 0.06, 0.34); g.add(t, o); return [g, 2.26];
}
