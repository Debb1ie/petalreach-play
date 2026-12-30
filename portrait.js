// Small pictures of characters, drawn once off screen and copied onto ordinary canvases.
import * as THREE from 'three';
import { hero, makeMob } from './creatures.js';
import { U } from './materials.js';
import { lootModel } from './loot3d.js'; import { weaponKind } from '/shared/data.js'; import { furniture } from './room.js'; import { mountModel } from './mounts.js'; import { emblem } from './emblems.js';
let scene, cam, rt = new Map();
function stage() { if (scene) return; scene = new THREE.Scene(); const a = new THREE.DirectionalLight(0xfff2dc, 2.7), b = new THREE.HemisphereLight(0xe4ecff, 0xb8a890, 2.1); a.position.set(-2, 3, 4); scene.add(a, b); cam = new THREE.PerspectiveCamera(24, 1, 0.1, 40); }
/** Renders g with the camera as set and copies the result to a canvas. */
function shoot(renderer, g, cv) {
  const W = cv.width, H = cv.height, key = W + 'x' + H; if (!rt.has(key)) { const t = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); t.texture.colorSpace = THREE.NoColorSpace; rt.set(key, t); } const T = rt.get(key); scene.add(g); cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const was = U.cam.value.clone(), old = renderer.getRenderTarget(), c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(), nu = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; U.cam.value.copy(cam.position); renderer.setRenderTarget(T); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam);
  const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(T, 0, 0, W, H, px); renderer.setRenderTarget(old); renderer.setClearColor(c, a); renderer.shadowMap.needsUpdate = nu; U.cam.value.copy(was); scene.remove(g);
  const x = cv.getContext('2d'), im = x.createImageData(W, H), lut = portrait.lut ??= Uint8Array.from({ length: 256 }, (_, i) => Math.round(255 * Math.min(1, 1.055 * Math.pow(i / 255, 1 / 2.4) - 0.055 * (i < 1 ? 0 : 1)))); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const s = ((H - 1 - j) * W + i) * 4, d = (j * W + i) * 4, A = px[s + 3] || 1; for (let k = 0; k < 3; k++) im.data[d + k] = lut[Math.min(255, Math.round(px[s + k] * 255 / A))]; im.data[d + 3] = px[s + 3]; } x.putImageData(im, 0, 0);
}
/** Draws info (a roster entry) into a canvas. view: 'body' or 'head'; turn is in radians. */
export function portrait(renderer, info, cv, { view = 'body', turn = 0.25, bare = false, pose = { speed: 0, seed: 1 }, zoom = 1, high = 0 } = {}) {
  stage(); const m = hero(bare ? { ...info, vis: {}, wear: {}, look: { ...info.look, hat: 1, acc: 0 } } : info, true), g = new THREE.Group(); g.add(m.root); g.rotation.y = turn; const S = info.steed && mountModel(info.steed); if (S) g.add(S.root); for (let i = 0; i < (view === 'pose' ? 60 : 1); i++) { if (S) { pose = { ...pose, lift: S.seat + S.upd(pose.speed, 0.6 + i * 0.016, 0.016, 0, 0) }; m.root.position.y = pose.lift; } m.upd(pose, 0.6 + i * 0.016, view === 'pose' ? 0.033 : 0.016); }
  if (view === 'head') { const y = 1.65 * (info.look?.height ?? 1); cam.position.set(0, y + 0.05, info.look?.style ? 1.6 : 2.0); cam.lookAt(0, y, 0); } else if (view === 'bust') { const H = info.look?.height ?? 1, y = 1.36 * H + 0.12; cam.position.set(0, y + 0.1, 3.5 / zoom); cam.lookAt(0, y, 0); } else if (S) { g.updateMatrixWorld(true); frameIn(g, cv.width / cv.height, turn > 1 ? 0 : 0.1); } else if (view === 'pose') { cam.position.set(0, 1.5 + high, Math.sqrt(81 - high * high) / zoom); cam.lookAt(0, high ? 1.2 : 0.9, 0); } else { const h = m.h + (info.look?.hat === 1 ? 0.12 : 0.32), d = Math.max(h, 1.9) / 2 / Math.tan(12 * Math.PI / 180) * 1.06; cam.position.set(0, h * 0.5 + 0.25, d); cam.lookAt(0, h * 0.5, 0); }
  const far = cam.far; if (S) cam.far = 90; shoot(renderer, g, cv); cam.far = far; g.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
}
/** Moves the camera so that all of g is in the picture. Folded wings count as folded. */
function frameIn(g, aspect, up) { box.setFromObject(g, true); box.getCenter(mid); box.getSize(size); const d = Math.max(size.y, size.x / aspect) / 2 / Math.tan(12 * Math.PI / 180) * 1.05 + size.z / 2; cam.position.set(mid.x, mid.y + d * up, mid.z + d); cam.lookAt(mid); }
const shots = new Map(), box = new THREE.Box3(), mid = new THREE.Vector3(), size = new THREE.Vector3();
export const hasShot = it => shots.has(it.k ?? it.slot + (it.slot === 'weapon' ? weaponKind(it) : '') + it.rar);
/** The address of a small picture of an item, taken once and kept. */
export function itemShot(renderer, it) {
  const key = it.k ?? it.slot + (it.slot === 'weapon' ? weaponKind(it) : '') + it.rar; if (shots.has(key)) return shots.get(key); stage(); const cv = document.createElement('canvas'); cv.width = cv.height = 128; const m = lootModel(it), g = new THREE.Group(); g.add(m); m.rotation.set(0.32, it.k?.startsWith('c_') ? -0.3 : -0.45, 0); g.updateMatrixWorld(true); box.setFromObject(g, true); box.getCenter(mid); box.getSize(size); m.position.sub(mid); cam.position.set(0, 0, Math.max(size.x, size.y) / 2 / Math.tan(12 * Math.PI / 180) * 1.1 + size.z / 2); cam.lookAt(0, 0, 0); shoot(renderer, g, cv); const u = cv.toDataURL(); shots.set(key, u); return u;
}
/** The same for a piece of furniture. */
export function furnShot(renderer, k) {
  const key = 'f_' + k; if (shots.has(key)) return shots.get(key); stage(); const cv = document.createElement('canvas'); cv.width = cv.height = 168; const g = new THREE.Group(), q = furniture(k); q.rotation.set(0.38, -0.55, 0, 'XYZ'); g.add(q); g.updateMatrixWorld(true); box.setFromObject(g); box.getCenter(mid); box.getSize(size); q.position.sub(mid); cam.position.set(0, 0, Math.max(size.x, size.y) / 2 / Math.tan(12 * Math.PI / 180) * 1.08 + size.z / 2); cam.lookAt(0, 0, 0); shoot(renderer, g, cv); const u = cv.toDataURL(); shots.set(key, u); g.traverse(o => { if (o.isMesh && !o.userData.keep) o.geometry.dispose(); }); return u;
}
/** The same for a creature. */
export function mobShot(renderer, k) {
  const key = 'm_' + k; if (shots.has(key)) return shots.get(key); stage(); const cv = document.createElement('canvas'); cv.width = cv.height = 168; const m = makeMob(k), g = new THREE.Group(); g.add(m.root); g.rotation.y = 0.55; for (let i = 0; i < 3; i++) m.upd({ speed: 0, seed: 1, hp: 1, max: 1, atk: 0, flash: 0 }, 0.6 + i * 0.03, 0.03); g.updateMatrixWorld(true); box.setFromObject(g); box.getCenter(mid); box.getSize(size); g.position.sub(mid); const d = Math.max(size.x, size.y) / 2 / Math.tan(12 * Math.PI / 180) * 1.05 + size.z / 2; cam.position.set(0, d * 0.13, d); cam.lookAt(0, 0, 0); const far = cam.far; cam.far = d * 3; shoot(renderer, g, cv); cam.far = far; const u = cv.toDataURL(); shots.set(key, u); g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); return u;
}

/** The face of a button: a window's name, or a skill with its two colours. Lit from the upper left like the rest, a little harder. */
export function emblemShot(renderer, k, c1, c2) {
  const key = `e_${k}${c1 ?? ''}`; if (shots.has(key)) return shots.get(key); stage(); const cv = document.createElement('canvas'); cv.width = cv.height = 144; const [g, w] = emblem(k, c1, c2); cam.position.set(0, 0, w / 2 / Math.tan(12 * Math.PI / 180) + 0.3); cam.lookAt(0, 0, 0); shoot(renderer, g, cv); const u = cv.toDataURL(); shots.set(key, u); g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); return u;
}
export const hasEmblem = (k, c1) => shots.has(`e_${k}${c1 ?? ''}`);
