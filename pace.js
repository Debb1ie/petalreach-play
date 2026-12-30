// Keeps the picture even: an unbroken frame rhythm, cheap shadows for things that move, and nothing drawn that is too small to see.
import * as THREE from 'three';
import { groundHeight } from '/shared/world.js';

/** Draws on every nth refresh of the screen, so each picture stays up equally long. A 144 Hz screen gets 72 even frames instead of a mix of 144 and 72. */
export class Pace {
  constructor() { this.pick = localStorage.getItem('pr.pace') ?? 'auto'; this.gaps = []; this.hz = 60; this.slow = 0; this.last = 0; this.prev = 0; }
  set choice(v) { this.pick = v; this.slow = 0; localStorage.setItem('pr.pace', v); }
  get every() { const most = { auto: 80, 30: 31, 60: 62, max: 999 }[this.pick] ?? 80; return Math.max(1, Math.ceil(this.hz / most - 0.05)) + this.slow; }
  get target() { return this.hz / this.every; }
  /** True when this refresh should be drawn. */
  due(ts) {
    const g = ts - this.prev; this.prev = ts; if (g > 1 && g < 60) { this.gaps.push(g); if (this.gaps.length > 90) { const L = this.gaps.sort((a, b) => a - b), hz = 1000 / L[Math.floor(L.length * 0.2)]; this.hz = [60, 75, 90, 120, 144, 165, 240].reduce((a, b) => Math.abs(b - hz) < Math.abs(a - hz) ? b : a); this.gaps = []; } }
    if (ts - this.last < (this.every - 0.5) * 1000 / this.hz) return false; this.last = ts; return true;
  }
}

/** Round shadows under everyone, used where real ones would cost too much. */
export class Blobs {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.55, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }), 96); this.m.frustumCulled = false; this.m.count = 0; this.m.renderOrder = 1; scene.add(this.m); this.a = new THREE.Matrix4(); this.n = 0;
  }
  begin() { this.n = 0; }
  put(x, y, z, r, floor) { if (this.n >= 96) return; if (floor !== undefined) { const s = r * 2; this.a.makeScale(s, 1, s).setPosition(x, floor + 0.03, z); this.m.setMatrixAt(this.n++, this.a); return; } const g = groundHeight(x, z), k = 1 - Math.min(1, Math.max(0, y - g) / 7); if (g < -90 || k <= 0) return; const s = r * 2 * (0.6 + k * 0.4), e = 0.6, sx = (groundHeight(x + e, z) - groundHeight(x - e, z)) / (2 * e), sz = (groundHeight(x, z + e) - groundHeight(x, z - e)) / (2 * e), f = Math.abs(sx) < 1.2 && Math.abs(sz) < 1.2; this.a.set(s, 0, 0, x, f ? sx * s : 0, 1, f ? sz * s : 0, g + 0.05, 0, 0, s, z, 0, 0, 0, 1); this.m.setMatrixAt(this.n++, this.a); }
  end() { this.m.count = this.n; this.m.visible = this.n > 0; if (this.n) this.m.instanceMatrix.needsUpdate = true; }
}

/** Skips small things in the distance. They move to a layer the camera does not look at, so nothing else has to know. */
export class Cull {
  constructor() { this.L = []; this.i = 0; this.v = new THREE.Vector3(); }
  collect(stage) {
    this.L = []; stage.updateMatrixWorld(true); stage.traverse(o => { if (!o.isMesh && !o.isSprite || o.isInstancedMesh || o.geometry?.isInstancedBufferGeometry || o.frustumCulled === false) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (r > 0 && r < 2.6) this.L.push({ o, r, c: g.boundingSphere.center }); });
  }
  /** Looks at a twelfth of the list each frame. */
  update(cam, reach) { const n = this.L.length, m = Math.ceil(n / 12); for (let k = 0; k < m && n; k++) { const q = this.L[this.i = (this.i + 1) % n], d = this.v.copy(q.c).applyMatrix4(q.o.matrixWorld).distanceTo(cam), far = d > Math.max(16, q.r * reach) * (q.far ? 0.95 : 1); if (far !== !!q.far) { q.far = far; q.o.layers.set(far ? 2 : 0); } } }
}
