// The great things you can see from far off, the winds that throw you into the sky, and the rifts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundHeight, rng } from '/shared/world.js';
import { builtMaterial, toonMaterial, U } from './materials.js';
import { chisel, box } from './terrain.js';
import { sph, cyl, cone, P, lathe, makeMob } from './creatures.js';
import * as TX from './textures.js';

const V = (...a) => new THREE.Vector3(...a), tube = (pts, r, c, n = 14, d = 8) => P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, d), c, 0.16, 0.25);
/** A tube that narrows to a point. */
const horn = (pts, r, c, n = 12, d = 8, end = 0.12) => { const k = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(k, n, r, d), a = g.attributes.position, q = V(); for (let i = 0; i <= n; i++) { k.getPointAt(i / n, q); const s = 1 - (1 - end) * i / n; for (let j = 0; j <= d; j++) { const v = i * (d + 1) + j; a.setXYZ(v, q.x + (a.getX(v) - q.x) * s, q.y + (a.getY(v) - q.y) * s, q.z + (a.getZ(v) - q.z) * s); } } g.computeVertexNormals(); return P(g, c, 0.16, 0.25); };
const rocks = (S, n, r, c, k = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + S() * 0.6, s = (0.5 + S() * 0.8) * k, d = r + S() * 1.2; return P(chisel(300 + i, { detail: 4 }).toNonIndexed().scale(s, s * 0.8, s).translate(Math.cos(a) * d, s * 0.2, Math.sin(a) * d), c, 0.2); });
// colours of stone, bone and glow for each land
const LOOK = { dawn: ['#9a948c', '#efe4cc', '#ffd98a'], verdant: ['#7f8a72', '#e8dfc4', '#c8ff7a'], frost: ['#9fb4cc', '#eef4fa', '#7fe0ff'], solara: ['#d0a070', '#f4e6c8', '#ffc04a'], thal: ['#6f98a0', '#e4efe8', '#7ffff0'], ember: ['#5a4a48', '#c8b4a4', '#ff7a2a'], shadow: ['#6c6880', '#d8d4cc', '#8affc0'], aether: ['#e0dce8', '#fff8ec', '#a8d8ff'], smile: ['#a8a48c', '#f4e8cc', '#ffe06a'], amber: ['#8a7a64', '#ecd8b0', '#ffa03a'], grave: ['#6a7068', '#d4d2c0', '#8affa8'], titan: ['#b3ab98', '#f0e8d4', '#5fe0e8'], maw: ['#4a3a3c', '#d8c0a8', '#ff6a2a'] };
/** Each returns { solid, glow, loose }: painted parts, shining parts, and pieces that move. Size is in metres, facing +z. */
const BUILD = {
  sword(S, [stone, , glow]) {
    const steel = '#b9c0cc', dark = '#5a4a3a', G = [], put = g => g.rotateZ(0.13).rotateX(-0.1), s = new THREE.Shape(); s.moveTo(-1.15, -2); s.lineTo(-1.15, 10.5); s.lineTo(1.15, 10.5); s.lineTo(1.15, -2);
    const L = [P(new THREE.CylinderGeometry(1.25, 1.35, 13.5, 4, 1).scale(1, 1, 0.24).translate(0, 4.6, 0), steel, 0.1, 0.15), P(box(0.42, 13, 0.72, 0, 4.8, 0), '#8f97a6', 0.1), P(box(5.6, 0.7, 0.95, 0, 11.6, 0), dark, 0.15), ...[-1, 1].flatMap(k => [P(sph(0.62, k * 2.9, 11.6, 0, 1, 1, 1, 10), '#c9a04a', 0.1), horn([[k * 2.6, 11.7, 0], [k * 3.4, 12.3, 0], [k * 3.5, 13.2, 0]], 0.3, '#c9a04a', 6)]), P(cyl(0.36, 0.42, 3.5, 0, 13.6, 0, 10), '#6a3a2a', 0.2), ...[0, 1, 2, 3, 4].map(i => P(new THREE.TorusGeometry(0.42, 0.08, 5, 12).rotateX(1.57).translate(0, 12.4 + i * 0.6, 0), '#8a5a3a')), P(sph(0.85, 0, 15.8, 0, 1, 1, 1, 14), '#c9a04a', 0.1)].map(put);
    for (let i = 0; i < 6; i++) G.push(put(P(box(0.5, 0.16, 0.1, 0, 2.2 + i * 1.3, 0.38, 0, i % 2 ? 0.7 : -0.7), glow, 0, 0)), put(P(box(0.12, 0.8, 0.1, 0, 2.2 + i * 1.3, 0.38), glow, 0, 0)), put(P(box(0.5, 0.16, 0.1, 0, 2.2 + i * 1.3, -0.38, 0, i % 2 ? 0.7 : -0.7), glow, 0, 0))); G.push(put(P(sph(0.4, 0, 15.8, 0.6, 1, 1, 0.6, 10), glow, 0, 0)));
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, l = 3 + S() * 3; G.push(P(box(0.16, 0.12, l, Math.cos(a) * (1.4 + l / 2), 0.1, Math.sin(a) * (1.4 + l / 2), Math.PI / 2 - a), glow, 0, 0)); } L.push(...rocks(S, 11, 2.1, stone, 1.3)); return { solid: L, glow: G, drape: true };
  },
  hand(S, [stone, , glow]) {
    const L = [P(lathe([[2.5, -1], [2.2, 0.4], [1.75, 1.8], [1.9, 3]], 14).scale(1.05, 1, 0.8), stone, 0.2, 0.3), P(sph(2.3, 0, 4.3, 0, 1.06, 1.05, 0.62, 16), stone, 0.2, 0.2)], G = [];
    for (const [x, y, h, lean, curl] of [[-1.8, 5.6, 3.6, -0.24, 0.9], [-0.65, 6.1, 4.5, -0.07, 0.7], [0.6, 6.1, 4.2, 0.07, 1.0], [1.75, 5.5, 3.2, 0.24, 1.3]]) { let px = x, py = y, pz = 0, a = 0.12; for (let j = 0; j < 3; j++) { const l = h * [0.42, 0.33, 0.25][j], r = 0.66 - j * 0.1, q = V(Math.sin(lean) * l, Math.cos(a) * l, Math.sin(a) * l), g = new THREE.CapsuleGeometry(r, l * 0.75, 4, 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().normalize())).translate(px + q.x / 2, py + q.y / 2, pz + q.z / 2); L.push(P(g, stone, 0.2, 0.2)); px += q.x; py += q.y; pz += q.z; a += curl * 0.5; } }
    { let p = V(2.0, 3.5, 0.5); for (const [dx, dy, dz, r] of [[1.3, 0.9, 0.5, 0.74], [0.55, 1.3, 0.9, 0.62]]) { const q = V(dx, dy, dz), l = q.length(); L.push(P(new THREE.CapsuleGeometry(r, l * 0.8, 4, 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().normalize())).translate(p.x + dx / 2, p.y + dy / 2, p.z + dz / 2), stone, 0.2, 0.2)); p.add(q); } }
    G.push(P(new THREE.TorusGeometry(0.95, 0.1, 6, 26).translate(0, 4.4, 1.42), glow, 0, 0), P(sph(0.42, 0, 4.4, 1.4, 1, 1, 0.5, 12), glow, 0, 0), ...[0, 1, 2].map(i => P(box(0.1, 1.5, 0.1, 0, 0, 0, 0, i * 1.047).translate(0, 4.4, 1.43), glow, 0, 0))); for (const y of [0.7, 1.4]) L.push(P(new THREE.TorusGeometry(2.05 - y * 0.12, 0.2, 6, 24).rotateX(1.57).scale(1.05, 1, 0.82).translate(0, y, 0), '#8a7a4a', 0.2)); L.push(...rocks(S, 12, 3.3, stone, 1.4)); return { solid: L, glow: G };
  },
  ribs(S, [stone, bone, glow]) {
    const L = [horn([[0, 5.9, 6.8], [0, 6.6, 3], [0, 6.3, -2], [0, 4.4, -7], [0, 1.6, -11], [0.8, 0.1, -15]], 0.52, bone, 26, 8, 0.25)], G = [];
    for (let i = 0; i < 9; i++) { const z = 6.4 - i * 1.7, y = 6.4 - Math.max(0, i - 3) ** 1.5 * 0.2; L.push(P(cone(0.3, 1.6, 0, y + 0.9, z, -0.35, 0, 5), bone, 0.12)); }
    [-6, -3.6, -1.2, 1.2, 3.6, 6].forEach((z, i) => { const k0 = 1 - Math.abs(i - 3) * 0.06, broke = i === 1 ? 1 : -9; for (const k of [-1, 1]) L.push(broke === k ? horn([[0, 5.9 * k0, z], [k * 2.6, 6.3 * k0, z], [k * 4.2, 4.6, z]], 0.4, bone, 9, 7, 0.5) : horn([[0, 6 * k0, z], [k * 2.7, 6.5 * k0, z], [k * 4.9, 4.2, z], [k * 4.6, 1.6, z + 0.1], [k * 3.3, -0.5, z + 0.3]], 0.42, bone, 16, 7, 0.45)); });
    const H = [P(sph(1.65, 0, 2.5, 9.2, 1, 0.86, 1.15, 16), bone, 0.1), P(sph(1.05, 0, 1.75, 11, 0.95, 0.72, 1.6, 14), bone, 0.1), P(sph(0.9, 0, 0.7, 10.6, 1, 0.4, 1.9, 12), bone, 0.12), ...[-1, 1].flatMap(k => [P(sph(0.52, k * 0.82, 2.65, 10.35, 1, 1, 0.7, 10), '#241a18', 0, 0), P(sph(0.2, k * 0.36, 2.1, 12.55, 1, 1, 0.6, 8), '#241a18', 0, 0), horn([[k * 1.0, 3.4, 8.7], [k * 2.3, 4.6, 7.6], [k * 3.0, 6.0, 7.9], [k * 2.8, 7.2, 9]], 0.42, '#8a7a64', 12), ...[0, 1, 2, 3].map(i => P(cone(0.13, 0.75, k * (0.68 - i * 0.06), 1.12, 10.6 + i * 0.55, Math.PI, 0, 6), '#fffaf0', 0.05))])]; L.push(...H); for (const k of [-1, 1]) G.push(P(sph(0.13, k * 0.9, 2.66, 10.66, 1, 1, 0.6, 10), glow, 0, 0)); L.push(...rocks(S, 8, 7, stone, 0.9)); return { solid: L, glow: G };
  },
  crystals(S, [stone, , glow]) {
    const G = [], L = rocks(S, 14, 3.4, stone, 1.5); for (const [x, z, h, r, lx, lz] of [[0, 0, 13.5, 1.5, 0.05, 0.02], [3.6, 1.6, 7.5, 0.85, 0.32, 0.12], [-3.3, 2.2, 8.6, 0.9, -0.3, 0.16], [1.2, -3.8, 6.8, 0.8, 0.1, -0.34], [-2.8, -2.6, 6, 0.75, -0.3, -0.26], [1.9, 3.6, 3.8, 0.5, 0.25, 0.4], [-1.2, 4.2, 3.2, 0.45, -0.15, 0.45], [4.2, -2.1, 3.9, 0.5, 0.5, -0.2], [-4.8, -0.2, 3.6, 0.5, -0.5, 0]]) G.push(P(mergeGeometries([new THREE.CylinderGeometry(r * 0.82, r, h * 0.76, 6).translate(0, h * 0.38 - 0.6, 0).toNonIndexed(), new THREE.ConeGeometry(r * 0.82, h * 0.24, 6).translate(0, h * 0.88 - 0.6, 0).toNonIndexed()]).rotateZ(-lx).rotateX(lz).translate(x, 0, z), glow, 0.12, 0.6)); return { solid: L, glow: G, gem: true };
  },
  floaters(S, [stone, , glow]) {
    const L = [P(cyl(1.5, 2, 0.8, 0, 0.2, 0, 8), stone, 0.2), P(cyl(1.1, 1.3, 0.6, 0, 0.8, 0, 8), stone, 0.2), ...rocks(S, 9, 4.6, stone, 0.9)], G = [P(new THREE.OctahedronGeometry(1.15).scale(0.8, 1.6, 0.8).translate(0, 4.4, 0), glow, 0.05, 0.3)], loose = []; for (let i = 0; i < 13; i++) { const s = 0.8 + S() * 1.7; loose.push({ g: P(chisel(330 + i, { detail: 4 }).toNonIndexed().scale(s, s * 0.85, s), stone, 0.22, 0.4), a: i * 2.4, r: 3.4 + (i % 4) * 1.5, y: 3.4 + i * 0.85, v: 0.1 + S() * 0.12, ph: S() * 6 }); } return { solid: L, glow: G, loose };
  },
  wreck(S, [stone, , glow]) {
    const wood = '#6a4a34', L = [], G = [], hull = (z, u) => { const w = 2.9 * Math.pow(Math.sin(Math.PI * Math.min(0.94, 0.14 + u * 0.8)), 0.55), h = 3.1 + Math.pow(Math.abs(u - 0.45) * 2, 2) * 1.5; return [w, h]; };
    for (let i = 0; i <= 11; i++) { const u = i / 11, z = -7 + u * 14, [w, h] = hull(z, u); L.push(tube([[-w, h, z], [-w * 0.95, h * 0.45, z], [0, -0.3, z], [w * 0.95, h * 0.45, z], [w, h, z]], 0.17, '#54392a', 12, 5)); }
    for (const k of [-1, 1]) for (let j = 0; j < 6; j++) { if (k === 1 && (j === 2 || j === 3)) { for (const [a, b] of [[0, 0.3], [0.62, 1]]) L.push(plank(k, j, a, b)); continue; } L.push(plank(k, j, 0, 1)); }
    function plank(k, j, a, b) { const q = [0.12, 0.3, 0.47, 0.64, 0.81, 0.97][j], pts = []; for (let i = 0; i <= 6; i++) { const u = a + (b - a) * i / 6, [w, h] = hull(0, u); pts.push(V(k * w * Math.min(1, Math.pow(q, 0.42)), h * q, -7 + u * 14)); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.3, 4); return P(g, j % 2 ? wood : '#7a583e', 0.24, 0.2); }
    L.push(P(box(4.6, 0.2, 9.5, 0, 2.3, 0), '#7a5a40', 0.25), horn([[0, -0.5, 0.6], [0.2, 6, 0.4], [0.7, 12.5, -0.2]], 0.36, wood, 10, 8, 0.5), P(cyl(0.15, 0.15, 7.5, 0, 0, 0, 7).rotateZ(1.45).translate(0.5, 8.8, 0), wood, 0.2), horn([[0, 4.2, 6.6], [0, 5.6, 9.2], [0, 6.4, 11.4]], 0.26, wood, 6, 7, 0.4), P(cyl(0.26, 0.32, 3.2, 0, 3.6, -4.4, 8), wood, 0.2)); { const g = new THREE.PlaneGeometry(6.4, 4.8, 12, 9), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setZ(i, Math.sin(x * 0.9 + 1) * 0.35 + (2.4 - y) * 0.16); if (y < -2) a.setY(i, y + Math.abs(Math.sin(x * 4.1)) * 1.7); } g.computeVertexNormals(); L.push(P(g.translate(0.5, 6.5, 0.3), '#c8bca4', 0.25, 0.35)); }
    G.push(P(sph(0.3, 0, 4.6, 7.4, 1, 1.2, 1, 10), glow, 0, 0), P(sph(0.24, 1.6, 3.6, -4.2, 1, 1.2, 1, 10), glow, 0, 0)); L.push(...rocks(S, 7, 6.4, stone, 0.9)); for (const g of [...L.slice(0, -7), ...G]) g.rotateZ(0.2); return { solid: L, glow: G };
  },
};
/** Cuts light and dark into each face of a crystal, paler towards the tip. */
const facet = g => { const c = g.attributes.color, p = g.attributes.position; g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < c.count; i += 3) { const a = Math.atan2(n.getX(i), n.getZ(i)), k = 0.5 + 0.75 * Math.abs(Math.sin(a * 1.5 + 0.4)); for (let j = i; j < i + 3; j++) { const w = Math.min(0.55, Math.max(0, p.getY(j) / 14) * 0.7); c.setXYZ(j, ...[c.getX(j), c.getY(j), c.getZ(j)].map(v => v * k * (1 - w) + w * k)); } } return g; };
const same = L => { const any = L.some(g => !g.index); return any ? L.map(g => g.index ? g.toNonIndexed() : g) : L; }, merge = L => mergeGeometries(same(L).map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }));
let glowTex;
const ringMat = (color, o = 0.9, blending = THREE.AdditiveBlending) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, blending, side: THREE.DoubleSide, fog: false });
/** Bands of wind or light that climb a tube and fade at its ends. */
const flow = (color, { swirl = 3, rise = 1.4, power = 0.55 } = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, t: U.time, a: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform vec3 c; uniform float t,a; void main(){ float s=sin((u.x*${swirl.toFixed(1)}+u.y*2.2-t*${rise.toFixed(2)})*6.2832), k=smoothstep(.1,1.,s)*.8+.2; gl_FragColor=vec4(c*1.3,k*smoothstep(0.,.06,u.y)*pow(1.-u.y,1.3)*${power.toFixed(2)}*a); }` });

export function buildWonders(stage, R) {
  const spin = [], S = rng(R.seed + 77), root = new THREE.Group(); stage.add(root); glowTex ??= TX.glow();
  for (const w of R.wonders) {
    const look = LOOK[w.area] ?? LOOK[R.id];
    const B = BUILD[w.kind](S, look), g = new THREE.Group(), y = Math.min(groundHeight(w.x, w.z), ...w.solid.map(s => groundHeight(s.x, s.z))) - 0.15; g.position.set(w.x, y, w.z); g.rotation.y = w.rot; root.add(g); const s = new THREE.Mesh(merge(B.solid), (w.kind === 'sword' || w.kind === 'ribs' ? toonMaterial : builtMaterial)({ side: THREE.DoubleSide })); s.castShadow = s.receiveShadow = true; g.add(s);
    const c = new THREE.Color(look[2]), m = B.gem ? new THREE.MeshLambertMaterial({ vertexColors: true, emissive: c, emissiveIntensity: 0.16, flatShading: true }) : new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(1.25) }), q = new THREE.Mesh(B.gem ? facet(merge(B.glow)) : merge(B.glow), m); q.castShadow = !!B.gem; g.add(q);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: look[2], blending: THREE.AdditiveBlending, transparent: true, opacity: 0.3, depthWrite: false })); halo.scale.setScalar(13); halo.position.y = 5; g.add(halo); spin.push(t => { halo.material.opacity = 0.2 + Math.sin(t * 1.3 + w.x) * 0.07 + U.night.value * 0.2; });
    // a ring of scorched marks shows where the ground is not to be trusted
    const G = [], n = 26; for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = w.x + Math.cos(a) * w.r, z = w.z + Math.sin(a) * w.r; G.push(P(cone(0.16, 0.9 + S() * 0.7, 0, 0.3, 0, (S() - 0.5) * 0.6, (S() - 0.5) * 0.6, 5).translate(x, groundHeight(x, z), z), look[2], 0.1, 0.5)); } root.add(new THREE.Mesh(merge(G), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: c, emissiveIntensity: 0.35 })));
    if (B.loose) { const mat = builtMaterial(), L = B.loose.map(l => { const o = new THREE.Mesh(l.g, mat); o.castShadow = true; g.add(o); return { ...l, o }; }); spin.push(t => { for (const l of L) { const a = l.a + t * l.v; l.o.position.set(Math.cos(a) * l.r, l.y + Math.sin(t * 0.7 + l.ph) * 0.5, Math.sin(a) * l.r); l.o.rotation.set(t * 0.13 + l.ph, t * 0.17, 0); } }); }
  }
  // winds that lift you
  for (const f of R.flights) { const o = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.5, R.under ? 7 : 15, 26, 1, true).translate(0, R.under ? 3.5 : 7.5, 0), flow('#c8f4ff')); o.position.set(f.x, f.y, f.z); o.renderOrder = 4; root.add(o); }
  // something enormous circles over the wild lands
  const FLY = { frost: 'vaelora', ember: 'cindermaw', aether: 'zephyra', solara: 'cindermaw', verdant: 'zephyra', isle: 'ignivar' }[R.id]; let beast = null; if (FLY) { beast = makeMob(FLY); beast.root.scale.setScalar(2); beast.root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); root.add(beast.root); beast.o = { speed: 13, st: 'fly', atk: 0, seed: 3, air: true, h: 6 }; }
  // the rift
  const rift = new THREE.Group(); rift.visible = false; root.add(rift); const core = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40).scale(0.72, 1.25, 1), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { t: U.time }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t; void main(){ float r=length(u), a=atan(u.y,u.x), s=sin(a*3.+r*9.-t*4.)*.5+.5, e=smoothstep(.62,.98,r); vec3 c=mix(vec3(.03,.0,.09),vec3(.42,.12,.9),s*r*.8)+vec3(.85,.6,1.)*e*(.7+.5*s); gl_FragColor=vec4(c,smoothstep(1.,.95,r)); }' })), beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.6, 90, 20, 1, true).translate(0, 45, 0), flow('#a868ff', { swirl: 2, rise: 0.8, power: 0.75 })); core.position.y = 3.4; const rim = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.14, 8, 44).scale(0.72, 1.25, 1), ringMat('#d8a8ff')); rim.position.y = 3.4; rift.add(core, rim, beam); beam.renderOrder = 4; beam.frustumCulled = false;
  // a gold ring under each champion
  const auraG = new THREE.RingGeometry(1.0, 1.35, 30).rotateX(-Math.PI / 2), auras = Array.from({ length: 6 }, () => { const o = new THREE.Mesh(auraG, ringMat('#ffc23d', 0.75)); o.visible = false; root.add(o); return o; }); let spark = 0;
  return {
    at: null, root,
    rift(r) { this.at = r; rift.visible = !!r; if (r) rift.position.set(r.x, groundHeight(r.x, r.z), r.z); },
    near(p) { return !!this.at?.w && Math.hypot(p.x - this.at.x, p.z - this.at.z) < 32; },
    update(t, dt, p, ents, fx) {
      for (const f of spin) f(t); const D = q => Math.hypot(q.x - p.x, q.z - p.z);
      if (beast) { const a = t * 0.045, q = R.areas ? R.cones[0] : R, r = R.areas ? 74 : 118, y = (R.areas ? 96 : 62) + Math.sin(t * 0.21) * 9; beast.root.position.set(q.x + Math.cos(a) * r, y, q.z + Math.sin(a * 1.0) * r); beast.root.rotation.y = -a; beast.root.rotation.z = -0.24; beast.upd(beast.o, t, dt); }
      if (rift.visible) { core.rotation.y = rim.rotation.y = Math.atan2(p.x - rift.position.x, p.z - rift.position.z); rim.scale.setScalar(1 + Math.sin(t * 7) * 0.04); if ((spark -= dt) < 0 && D(rift.position) < 70) { spark = 0.12; const a = Math.random() * 6.28; fx?.burst(rift.position.x + Math.cos(a) * 2, rift.position.y + 3.4 + Math.sin(a) * 3, rift.position.z, '#c890ff', 2, { speed: 2, grav: -1, life: 1 }); } }
      let k = 0; for (const e of ents.values()) if (e.elite && !e.dead && k < auras.length && D(e) < 60) { const o = auras[k++]; o.visible = true; o.position.set(e.x, e.y + 0.12, e.z); o.scale.setScalar((MOBS_R(e) + 0.4) * (1 + Math.sin(t * 4) * 0.07)); } while (k < auras.length) auras[k++].visible = false;
    },
  };
}
const MOBS_R = e => Math.max(0.8, (e.h ?? 2) * 0.55);
