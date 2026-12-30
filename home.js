// Houses and gardens that players build, and the see-through preview while placing one.
import * as THREE from 'three';
import { groundHeight } from '/shared/world.js';
import { HOUSE_LV, DECOR, siteProblem, decorProblem } from '/shared/home.js';
import { builtMaterial } from './materials.js';
import { box } from './terrain.js';
import { sph, cyl, cone, P, joint, glowMat } from './creatures.js';
import { TOWNHOUSE, PROP } from './town.js';
import * as TX from './textures.js';
import { lootModel } from './loot3d.js';

let mat; const mt = () => mat ??= builtMaterial({ side: THREE.DoubleSide }), hueOf = n => [...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) / 997;
function cottage(g, tint, snow) {
  const L = [P(box(3.6, 0.7, 3.4, 0, 0, 0), '#8f8d8a', 0.2), P(box(3.2, 2, 3, 0, 1.3, 0), '#e8d5b0', 0.1), ...[-1, 1].flatMap(k => [-1, 1].map(q => P(cyl(0.16, 0.18, 2.3, k * 1.6, 1.3, q * 1.5, 7), '#6b4a30'))), ...[-1, 1].map(k => P(box(3.4, 0.16, 0.14, 0, 2.3, k * 1.53), '#5e3d25')), P(box(0.95, 1.7, 0.14, 0, 1.15, 1.53), '#6e452a'), P(box(1.25, 0.18, 0.24, 0, 2.05, 1.55), '#5e3d25'), P(sph(0.06, 0.3, 1.1, 1.65), '#f0c95a'), P(box(1.4, 0.2, 0.7, 0, 0.26, 1.95), '#8f8d8a', 0.2)];
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) L.push(P(box(0.72, 0.16, 4 + (i % 2) * 0.06).rotateZ(-0.86 * 1).translate(0.28 + i * 0.49, 4.05 - i * 0.56, 0).rotateY(k < 0 ? Math.PI : 0), snow ? '#f4f9ff' : new THREE.Color(tint).multiplyScalar(0.9 + (i % 2) * 0.14), 0.15)); const s = new THREE.Shape(); s.moveTo(-1.6, 0); s.lineTo(1.6, 0); s.lineTo(0, 1.8); L.push(P(new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }).translate(0, 2.25, -1.5), '#e8d5b0', 0.1), P(box(0.6, 1.8, 0.6, -0.9, 3.9, -0.7), '#8a817a', 0.2));
  joint(g, 0, 0, 0, L, mt()); const w = glowMat('#ffd98a', 1.5); for (const x of [-1.05, 1.05]) { const o = new THREE.Mesh(new THREE.CircleGeometry(0.3, 14), w); o.position.set(x, 1.5, 1.52); g.add(o); joint(g, x, 1.5, 1.53, [P(new THREE.TorusGeometry(0.33, 0.06, 5, 14), '#5e3d25'), P(box(0.05, 0.6, 0.05), '#5e3d25'), P(box(0.6, 0.05, 0.05), '#5e3d25')], mt()); }
}
const SMALL = {
  fence: () => [...[-0.9, -0.45, 0, 0.45, 0.9].flatMap(x => [P(box(0.16, 0.95, 0.07, x, 0.45, 0), '#c9a06a', 0.15), P(new THREE.ConeGeometry(0.11, 0.16, 4).rotateY(0.785).translate(x, 1, 0), '#c9a06a')]), ...[0.3, 0.68].map(y => P(box(2.1, 0.09, 0.06, 0, y, -0.06), '#a87c4a', 0.15))],
  lantern: () => [P(cyl(0.3, 0.38, 0.24, 0, 0.1, 0, 8), '#96979c', 0.2), P(cyl(0.12, 0.16, 0.95, 0, 0.65, 0, 8), '#a6a5a2', 0.2), P(box(0.55, 0.1, 0.55, 0, 1.15, 0), '#96979c'), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => P(box(0.07, 0.42, 0.07, x * 0.19, 1.4, z * 0.19), '#96979c')), P(new THREE.ConeGeometry(0.5, 0.35, 4).rotateY(0.785).translate(0, 1.78, 0), '#7f8086', 0.15)],
  flowers: () => [P(box(1.8, 0.35, 0.7, 0, 0.12, 0), '#8a5a30', 0.18), P(box(1.65, 0.1, 0.56, 0, 0.28, 0), '#4a3020'), ...Array.from({ length: 15 }, (_, i) => { const x = -0.7 + (i % 5) * 0.35, z = -0.18 + Math.floor(i / 5) * 0.18, h = 0.5 + (i * 0.37 % 0.25); return [P(cyl(0.015, 0.02, h - 0.25, x, h / 2 + 0.12, z, 4), '#5a9a2a'), P(sph(0.11, x, h, z, 1, 0.7, 1, 7), ['#ff6f8f', '#ffd257', '#fff', '#c98bf0', '#ff9a4a'][i * 2 % 5])]; }).flat()],
  bench: () => [...[-0.18, 0.05, 0.28].map(z => P(box(1.9, 0.08, 0.2, 0, 0.5, z), '#a07040', 0.18)), ...[0.75, 1.0].map(y => P(box(1.9, 0.18, 0.07, 0, y, -0.32), '#a07040', 0.18)), ...[-0.8, 0.8].flatMap(x => [P(box(0.1, 0.5, 0.55, x, 0.25, 0.05), '#6b4a30'), P(box(0.1, 1.1, 0.1, x, 0.55, -0.34), '#6b4a30')])],
  table: () => [P(box(1.9, 0.1, 1, 0, 0.8, 0), '#a87c4a', 0.18), ...[-0.7, 0.7].map(x => P(box(0.12, 0.8, 0.8, x, 0.4, 0), '#6b4a30')), ...[-0.9, 0.9].flatMap(z => [P(box(1.9, 0.09, 0.32, 0, 0.45, z), '#a87c4a', 0.18), ...[-0.7, 0.7].map(x => P(box(0.1, 0.42, 0.24, x, 0.21, z), '#6b4a30'))]), P(sph(0.2, -0.4, 0.95, 0.1, 1.4, 0.8, 0.9, 9), '#d9a35a', 0.15), P(cyl(0.1, 0.14, 0.32, 0.3, 1, -0.1, 9), '#b8683a'), P(cyl(0.2, 0.2, 0.03, 0.6, 0.87, 0.2, 12), '#f0e6d2')],
  barrel: () => [[-0.42, 0, 0], [0.42, 0, 0], [0, 0.86, 0]].flatMap(([x, y, z]) => [P(sph(0.42, x, y + 0.45, z, 1, 1.15, 1, 12), '#96653a', 0.18), ...[0.2, 0.7].map(q => P(new THREE.TorusGeometry(0.385, 0.03, 5, 14).rotateX(Math.PI / 2).translate(x, y + q, z), '#5a5c62')), P(cyl(0.27, 0.27, 0.03, x, y + 0.9, z, 12), '#7a4e2c')]),
  crops: () => [P(box(2.6, 0.18, 1.8, 0, 0.04, 0), '#5a3a22', 0.3), ...Array.from({ length: 12 }, (_, i) => { const x = -0.95 + (i % 4) * 0.63, z = -0.55 + Math.floor(i / 4) * 0.55; return i % 5 === 2 ? [P(sph(0.23, x, 0.28, z, 1.1, 0.8, 1.1, 9), '#ff8a2a', 0.15), P(cyl(0.03, 0.04, 0.14, x, 0.5, z, 5), '#5a7a2a')] : [P(sph(0.2, x, 0.25, z, 1, 0.9, 1, 8), '#a8d060', 0.15), ...[0, 1, 2, 3].map(k => P(sph(0.16, x + Math.cos(k * 1.57) * 0.17, 0.2, z + Math.sin(k * 1.57) * 0.17, 1, 0.5, 1, 6), '#6da601', 0.15))]; }).flat()],
  statue: () => [P(box(1.1, 0.5, 1.1, 0, 0.22, 0), '#8f9095', 0.2), P(box(0.9, 0.3, 0.9, 0, 0.6, 0), '#a2a3a6', 0.2), P(sph(0.42, 0, 1.2, -0.05, 1, 1.2, 1.1, 12), '#9a9ba0', 0.15), P(sph(0.32, 0, 1.85, 0.12, 1, 0.95, 1, 12), '#a4a5a9', 0.15), P(cone(0.1, 0.3, -0.18, 2.18, 0.06), '#9a9ba0'), P(cone(0.1, 0.3, 0.18, 2.18, 0.06), '#9a9ba0'), P(sph(0.14, 0, 1.78, 0.4, 1.1, 0.8, 1, 8), '#a4a5a9'), ...[-0.2, 0.2].map(x => P(cyl(0.11, 0.13, 0.7, x, 1.05, 0.34, 8), '#a4a5a9'))],
  banner: c => [P(cyl(0.05, 0.07, 3.2, 0, 1.6, 0, 7), '#6b4a30'), P(cyl(0.04, 0.04, 1.1, 0, 0, 0, 6).rotateZ(Math.PI / 2).translate(0.45, 3, 0), '#6b4a30'), P(box(0.95, 1.6, 0.05, 0.5, 2.15, 0), c, 0.05), P(new THREE.ConeGeometry(0.48, 0.5, 3).rotateX(Math.PI).scale(1, 1, 0.08).translate(0.5, 1.15, 0), c, 0.05), P(box(0.95, 0.12, 0.07, 0.5, 2.85, 0), '#f2d06a'), P(new THREE.OctahedronGeometry(0.2).scale(1, 1.4, 0.3).translate(0.5, 2.15, 0.02), '#f2d06a'), P(sph(0.09, 0, 3.25, 0), '#f2d06a')],
};
function decor(k, g, hue, glows) { if (k === 'well') return PROP.well(g, {}, glows); joint(g, 0, 0, 0, SMALL[k](new THREE.Color().setHSL(hue, 0.6, 0.45)), mt()); if (k === 'lantern') { const o = new THREE.Mesh(sph(0.15, 0, 1.38, 0), glowMat('#ffd27a', 2.2)); g.add(o); } }
function house(lv, g, name, snow) { const h = hueOf(name); if (lv === 1) cottage(g, ['#d8743a', '#5f8f3a', '#4f7fae', '#a8504a'][Math.floor(h * 4)], snow); else { TOWNHOUSE[snow ? 'snow' : 'timber'](g, { hue: snow ? (lv === 3 ? 2.5 / 13 : 0.01) : lv === 3 ? 2.5 / 17 : (Math.floor(h * 5) * 3 + 0.4) / 17, x: 0 }); g.scale.setScalar(lv === 3 ? 1.24 : 0.98); if (lv === 3) for (const x of [-1, 1]) { const q = new THREE.Group(); decor('lantern', q, 0, []); q.position.set(x * 1.6, 0, 3.4); q.scale.setScalar(0.9); g.add(q); } } }
const clean = o => o.traverse(q => { if (q.isMesh) q.geometry.dispose(); });

export function buildHomes(scene, R) {
  const all = new Map(), glows = [], snow = R.id === 'frost' || R.id === 'glacier'; let ghost = null, gk = null; const me = { all, cols: [],
    list() { return [...all.values()].map(q => q.h); },
    set(h) {
      me.remove(h.n); const g = new THREE.Group(), y = groundHeight(h.x, h.z), b = new THREE.Group(); house(h.lv, b, h.n, snow); b.position.set(h.x, y, h.z); b.rotation.y = h.r; g.add(b); for (const o of h.d) { const q = new THREE.Group(); decor(o.k, q, hueOf(h.n), glows); q.position.set(o.x, groundHeight(o.x, o.z), o.z); q.rotation.y = o.r; g.add(q); }
      g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(g); all.set(h.n, { h, g, y }); me.solid();
    },
    remove(n) { const q = all.get(n); if (!q) return; clean(q.g); q.g.removeFromParent(); all.delete(n); me.solid(); },
    solid() { me.cols = [...all.values()].flatMap(({ h }) => [{ x: h.x, z: h.z, r: HOUSE_LV[h.lv].r }, ...h.d.filter(o => DECOR[o.k].r > 0.25 && o.k !== 'fence').map(o => ({ x: o.x, z: o.z, r: DECOR[o.k].r })), ...h.d.filter(o => o.k === 'fence').flatMap(o => [-0.8, -0.27, 0.27, 0.8].map(k => ({ x: o.x + Math.cos(o.r) * k, z: o.z - Math.sin(o.r) * k, r: 0.22 })))]); },
    /** Shows where something would stand. Returns why it cannot, or null. */
    preview(b, x, z, r, mine) {
      if (!b) { if (ghost) { clean(ghost); ghost.removeFromParent(); ghost = null; gk = null; } return null; } const key = b.a + (b.k ?? ''); if (gk !== key) { me.preview(null); ghost = new THREE.Group(); gk = key; if (b.a === 'decor') decor(b.k, ghost, hueOf(mine), []); else house(b.lv ?? 1, ghost, mine, snow); const m = ghost.userData.m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false }); ghost.traverse(o => { if (o.isMesh) o.material = m; }); const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 40).rotateX(-Math.PI / 2), m); ring.scale.setScalar(b.a === 'decor' ? 1.1 : 4); ring.position.y = 0.2; ghost.add(ring); scene.add(ghost); }
      const h = all.get(mine)?.h, no = b.a === 'decor' ? h ? decorProblem(h, b.k, x, z) : 'Build a house first.' : siteProblem(R, x, z, me.list(), b.a === 'move' ? mine : undefined); ghost.position.set(x, groundHeight(x, z), z); ghost.rotation.y = r; ghost.userData.m.color.set(no ? '#ff5a4a' : '#8dff6a'); return no;
    },
    update(t) { for (const f of glows) f(t); } };
  return me;
}

// ---- things lying on the ground: solid models that tumble out, then turn slowly above their shadow
let halo, shade; const flat = new THREE.PlaneGeometry(0.85, 0.85).rotateX(-Math.PI / 2);
export function dropSprite(scene, d) {
  halo ??= TX.glow(); shade ??= new THREE.MeshBasicMaterial({ map: halo, color: '#000', transparent: true, opacity: 0.42, depthWrite: false }); const g = new THREE.Group(), y = groundHeight(d.x, d.z), it = d.i ?? { k: 'wood' }, s = lootModel(it), card = it.k?.startsWith('c_'), rare = card || it.rar > 1, lit = rare ? card ? '#ffd257' : d.c : s.userData.glow; g.add(s); s.scale.setScalar(card ? 1.25 : 1.15);
  if (lit) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: lit, blending: THREE.AdditiveBlending, depthWrite: false, opacity: rare ? 1 : 0.4 })); q.scale.set(rare ? 1.5 : 1.1, rare ? card ? 5 : 2.8 : 1.1, 1); q.position.y = rare ? card ? 1.6 : 0.9 : 0.5; g.add(q); } const f = new THREE.Mesh(flat, shade); f.position.y = 0.06; g.add(f); scene.add(g);
  let k = d.fx === undefined ? 1 : 0, to = null, w = 0; const x0 = d.fx ?? d.x, z0 = d.fz ?? d.z, r0 = d.x * 7 + d.z * 3; g.position.set(d.x, y, d.z);
  return { g, take(e) { to = e; f.visible = false; }, update(t, dt) { if (to) { w += dt * 4; const a = Math.min(1, w); g.position.x += (to.x - g.position.x) * a; g.position.z += (to.z - g.position.z) * a; g.position.y += (to.y + 1 - g.position.y) * a; g.scale.setScalar(1 - a * 0.8); s.rotation.y += dt * 14; if (a >= 1) { g.removeFromParent(); return true; } return false; } if (k < 1) k = Math.min(1, k + dt * 1.9); const u = Math.min(1, k / 0.72), b = k > 0.72 ? Math.sin((k - 0.72) / 0.28 * Math.PI) * 0.28 : 0; g.position.x = x0 + (d.x - x0) * u; g.position.z = z0 + (d.z - z0) * u; s.position.y = 0.42 + Math.sin(u * Math.PI) * 1.6 + b + (k >= 1 ? Math.sin(t * 2.2 + r0) * 0.05 : 0); s.rotation.set((1 - u) * 9, r0 + t * 1.1, (1 - u) * 5); return false; } };
}
