// Horses, carriages, campfires and the axe-work that goes with them.
import * as THREE from 'three';
import { groundHeight, blocked } from '/shared/world.js';
import { toonMaterial, U } from './materials.js';
import { joint, P, sph, cyl, cone, eyes, glowMat } from './creatures.js';
import { box } from './terrain.js';
import { broomcloud } from './steeds.js';
import { direwolf, warhorse, gryphon, strider, drake } from './beasts.js';
import { MOUNT } from '/shared/data.js';
import { dropSprite } from './home.js';

export const horse = (coat = 1) => warhorse(coat);
/** The broom keeps its shape and is simply bigger, cloud and all. */
const bigBroom = () => { const m = broomcloud(), root = new THREE.Group(), K = 2; m.root.scale.setScalar(K); root.add(m.root); return { root, seat: m.seat * K + 0.85, r: 1.2, upd: (...a) => m.upd(...a) * K }; };
const STEED = { strider, drakeling: drake, broomcloud: bigBroom, gryphcub: gryphon, redwolf: direwolf };
/** The model for a mount number (shared/play.js). */
export const mountModel = n => MOUNT[n]?.art ? STEED[MOUNT[n].art]() : horse(n);
/** The carriage is as big as the beasts that pull it. */
const CART = 1.6;
export const SEAT = [[-0.38, 0.72, -0.05], [0.38, 0.72, -0.05], [0, 0.72, -0.8]];
function carriage() {
  const mat = toonMaterial(), root = new THREE.Group(), wood = '#8a5a34', trim = '#e8bf62', red = '#6a4aa8';
  joint(root, 0, 0, 0, [P(box(1.5, 0.12, 2.1, 0, 0.72, -0.25), wood, 0.15), P(box(0.09, 0.5, 2.1, -0.75, 0.98, -0.25), red, 0.08), P(box(0.09, 0.5, 2.1, 0.75, 0.98, -0.25), red, 0.08), P(box(1.55, 0.75, 0.1, 0, 1.1, -1.3), red, 0.08), P(box(1.55, 0.3, 0.1, 0, 0.9, 0.8), red, 0.08), ...[-0.75, 0.75].flatMap(x => [P(box(0.13, 0.08, 2.2, x, 1.25, -0.25), trim, 0.05), ...[-1.22, 0.72].map(z => P(cyl(0.045, 0.055, 1.75, x, 1.9, z, 7), wood)), P(box(0.07, 0.07, 2.6, x * 0.62, 0.62, 1.9), wood)]), P(box(1.3, 0.14, 0.45, 0, 1.02, -0.05), '#c9a06a', 0.1), P(box(1.3, 0.14, 0.45, 0, 1.02, -0.85), '#c9a06a', 0.1), P(new THREE.CylinderGeometry(1.0, 1.0, 2.5, 18, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(0.95, 0.5, 1).translate(0, 2.72, -0.25), '#fbf0d8', 0.05, 0.25), P(cyl(0.05, 0.05, 1.7, 0, 0, 0, 7).rotateZ(Math.PI / 2).translate(0, 0.5, -0.95), wood), P(cyl(0.05, 0.05, 1.7, 0, 0, 0, 7).rotateZ(Math.PI / 2).translate(0, 0.5, 0.5), wood)], mat);
  const wheel = (x, z, r) => { const s = []; for (let i = 0; i < 4; i++) s.push(P(box(0.06, r * 1.9, 0.07, 0, 0, 0, 0, 0, i * Math.PI / 4), trim, 0.05)); return joint(root, x, r, z, [P(new THREE.TorusGeometry(r - 0.05, 0.06, 6, 22).rotateY(Math.PI / 2), '#5a3920', 0.15), P(cyl(0.1, 0.1, 0.18, 0, 0, 0, 9).rotateZ(Math.PI / 2), trim), ...s], mat); }, wheels = [[-0.9, -0.95, 0.55], [0.9, -0.95, 0.55], [-0.88, 0.5, 0.44], [0.88, 0.5, 0.44]].map(a => ({ g: wheel(...a), r: a[2] }));
  root.scale.setScalar(CART); return { root, x: NaN, z: 0, r: 0, wheels };
}
/** Gives an entity a horse and/or carriage to match its mount state, and animates them. */
export function updateMount(e, scene, t, dt) {
  const m = e.dead ? 0 : e.mount ?? 0;
  if (m && (!e.horse || e.horseCoat !== e.coat)) { e.horse?.root.removeFromParent(); e.horse = mountModel(e.coat || 1); e.horseCoat = e.coat; e.root.add(e.horse.root); }
  if (e.horse) e.horse.root.visible = m > 0; e.lift = m ? e.horse.seat + e.horse.upd(e.speed, t, dt, e.graze ?? 0, e.a & 1) : 0;
  if (m && e.horse.fur) { const far = Math.hypot(e.x - U.cam.value.x, e.z - U.cam.value.z) > 26; if (e.horse.far !== far) { e.horse.far = far; for (const f of e.horse.fur) f.visible = !far; } }
  if (m === 2) {
    const c = e.cart ??= carriage(); if (!c.root.parent) { scene.add(c.root); c.x = NaN; } const L = 3.3 * CART; if (!(Math.hypot(c.x - e.x, c.z - e.z) < 13)) { c.x = e.x - Math.sin(e.r) * L; c.z = e.z - Math.cos(e.r) * L; }
    const ox = c.x, oz = c.z; c.r = Math.atan2(e.x - c.x, e.z - c.z); c.x = e.x - Math.sin(c.r) * L; c.z = e.z - Math.cos(c.r) * L; let y = groundHeight(c.x, c.z); if (!(Math.abs(y - e.y) < 3)) y = e.y; c.y = c.y === undefined || Math.abs(c.y - y) > 3 ? y : c.y + (y - c.y) * Math.min(1, dt * 12); const roll = Math.hypot(c.x - ox, c.z - oz); for (const w of c.wheels) w.g.rotation.x += roll / w.r / CART;
    c.root.position.set(c.x, c.y, c.z); c.root.rotation.set(-Math.atan2(e.y - c.y, L), c.r, Math.sin(t * 9) * 0.012 * Math.min(1, e.speed / 5), 'YXZ'); c.root.updateMatrixWorld();
  } else if (e.cart?.root.parent) e.cart.root.removeFromParent();
}
/** Horses left standing by their riders: they wait and graze, and gallop over when called. */
export function buildSteeds(scene) {
  const all = new Map(); return { all,
    set(m) {
      let s = all.get(m.id); if (m.x === undefined) { if (s) { s.root.removeFromParent(); s.cart?.root.removeFromParent(); all.delete(m.id); } return; }
      if (!s) { s = { id: m.id, root: new THREE.Group(), x: m.x, z: m.z, r: m.r, y: groundHeight(m.x, m.z), speed: 0, graze: 0, seed: all.size * 2.3 }; scene.add(s.root); all.set(m.id, s); }
      else if (Math.hypot(s.x - m.x, s.z - m.z) > 42) { const a = Math.atan2(s.x - m.x, s.z - m.z); s.x = m.x + Math.sin(a) * 42; s.z = m.z + Math.cos(a) * 42; }
      Object.assign(s, { tx: m.x, tz: m.z, tr: m.r, mount: m.cart ? 2 : 1, coat: m.coat, heel: !!m.heel, off: m.off });
    },
    clear() { for (const id of [...all.keys()]) this.set({ id }); },
    /** Following: the mount trots along beside its rider, so it never stands between you and the camera, and waits at an edge it cannot cross. */
    follow(s, o, dt) {
      const gap = 0.5, side = (s.side ??= 1) * (s.mount === 2 ? 5 : 3.4); if (!s.go) { const k = (s.x - o.x) * Math.cos(o.r) - (s.z - o.z) * Math.sin(o.r); if (Math.abs(k) > 1.5) s.side = Math.sign(k); } const tx = o.x + Math.cos(o.r) * side - Math.sin(o.r) * 0.6, tz = o.z - Math.sin(o.r) * side - Math.cos(o.r) * 0.6, d = Math.hypot(tx - s.x, tz - s.z), od = Math.hypot(o.x - s.x, o.z - s.z); if (od > 48) { const x = tx, z = tz; if (groundHeight(x, z) > -50 && Math.abs(groundHeight(x, z) - groundHeight(o.x, o.z)) < 4) { s.x = s.tx = x; s.z = s.tz = z; s.y = groundHeight(x, z); } return; }
      s.go = s.go ? d > gap + 0.3 : od > 5.2 || od < 1.9 && o.speed < 0.5; if (!s.go) { s.tx = s.x; s.tz = s.z; s.tr = s.r; return; }
      const v = Math.min(26, 3.5 + (d - gap) * 2.2), k = Math.min(d - gap, v * dt), a0 = Math.atan2(tx - s.x, tz - s.z); let q = null; for (const w of [0, 0.6, -0.6, 1.2, -1.2]) { const a = a0 + w, x = s.x + Math.sin(a) * 1.2, z = s.z + Math.cos(a) * 1.2, h = groundHeight(x, z); if (h > -50 && !blocked(x, z)) { q = a; break; } }
      if (q === null) { s.tx = s.x; s.tz = s.z; s.tr = a0; s.v = 0; return; } s.x += Math.sin(q) * k; s.z += Math.cos(q) * k; s.tx = s.x; s.tz = s.z; s.tr = q; s.v = v;
    },
    update(t, dt, find) { for (const s of all.values()) { s.v = 0; const o = s.heel && find?.(s.id); if (o) this.follow(s, o, dt);
      const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz), v = d > 0.15 ? Math.min(20, 5 + d * 1.6) : 0, k = v ? Math.min(1, v * dt / d) : 1, go = v || s.v; s.x += dx * k; s.z += dz * k; s.speed += (go - s.speed) * Math.min(1, dt * 8); const a = v ? Math.atan2(dx, dz) : s.tr, q = Math.atan2(Math.sin(a - s.r), Math.cos(a - s.r)); s.r += q * Math.min(1, dt * 7); const y = groundHeight(s.x, s.z); s.y += ((y < -50 ? s.y : y) - s.y) * Math.min(1, dt * 14);
      s.graze = !go && Math.sin(t * 0.25 + s.seed) > 0.1 ? 1 : 0; updateMount(s, scene, t, dt); s.root.visible = Math.hypot(s.x - U.cam.value.x, s.z - U.cam.value.z) > 2.9 || Math.abs(s.y + 1.8 - U.cam.value.y) > 3; s.root.position.set(s.x, s.y, s.z); s.root.rotation.y = s.r; if (!s.lit) { s.lit = true; s.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
    } } };
}
const v = new THREE.Vector3(); export const seatPos = (c, i) => v.set(...(SEAT[i] ?? SEAT[0])).applyMatrix4(c.root.matrixWorld);

export function buildCamp(scene, fx, R) {
  const herd = R.horses.map((h, i) => { const m = horse(i + 1); m.root.position.set(h.x, groundHeight(h.x, h.z), h.z); m.root.rotation.y = h.r; m.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(m.root); return m; }), fires = new Map(), drops = new Map(), flying = [], mat = toonMaterial(), hot = glowMat('#ff8a2a', 2.6), core = glowMat('#ffd75a', 3), flameG = new THREE.ConeGeometry(0.24, 0.85, 7).translate(0, 0.42, 0);
  return { fires, herd, drops,
    drop(d) { drops.get(d.id)?.s.g.removeFromParent(); drops.set(d.id, { ...d, s: dropSprite(scene, d) }); }, undrop(id, to) { const d = drops.get(id); if (!d) return; drops.delete(id); if (to) { d.s.take(to); flying.push(d); } else d.s.g.removeFromParent(); },
    add(f) { const g = new THREE.Group(), y = groundHeight(f.x, f.z); joint(g, 0, 0, 0, [...Array.from({ length: 9 }, (_, i) => P(sph(0.17, Math.cos(i * 0.698) * 0.62, 0.05, Math.sin(i * 0.698) * 0.62, 1.1, 0.8, 1, 7), i % 2 ? '#a79b90' : '#8b8078', 0.15)), ...[0, 1, 2, 3].map(i => P(cyl(0.075, 0.09, 1.0, 0, 0, 0, 7).rotateZ(1.15).translate(0.1, 0.24, 0).rotateY(i * 1.57), '#6b4426', 0.25))], mat); const fl = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(flameG, i ? hot : core); m.position.set(i ? Math.cos(i * 2.1) * 0.14 : 0, 0.1, i ? Math.sin(i * 2.1) * 0.14 : 0); g.add(m); return m; }); g.position.set(f.x, y, f.z); scene.add(g); fires.set(f.id, { ...f, y, g, fl, s: 0 }); },
    remove(id) { const f = fires.get(id); if (f) { scene.remove(f.g); fires.delete(id); } },
    update(t, dt) { herd.forEach((h, i) => h.upd(0, t + i * 2, dt, Math.sin(t * 0.25 + i * 2.2) > -0.2 ? 1 : 0)); for (const d of drops.values()) d.s.update(t, dt); for (let i = flying.length; i--;) if (flying[i].s.update(t, dt)) flying.splice(i, 1); for (const f of fires.values()) { f.fl.forEach((m, i) => { m.scale.set(1 + Math.sin(t * 11 + i) * 0.12, (i ? 0.75 : 1.05) + Math.sin(t * 13 + i * 2) * 0.22, 1); m.rotation.y = t * 2; }); if ((f.s -= dt) < 0) { f.s = 0.14; fx.burst(f.x, f.y + 0.7, f.z, '#ff9a3a', 1, { speed: 0.8, grav: -2.5, life: 1.1, size: 0.16, spread: 0.4 }); } } },
  };
}
