// What glassy things show: a small picture of the surroundings in every direction, taken a side at a time so that no frame has to wait for it.
import * as THREE from 'three';
import { U } from './materials.js';
import { groundHeight } from '/shared/world.js';

const SIZE = 128, FAR = 26, DIRTY = 0.07;
export class Mirror {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene; this.hidden = [];
    const make = () => { const t = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.6, 900, t); c.coordinateSystem = renderer.coordinateSystem; c.updateCoordinateSystem(); return { t, c, at: new THREE.Vector3() }; };
    this.a = make(); this.b = make(); this.side = -1; this.wait = 0; this.lit = -9; this.ready = false; U.env.value = this.a.t.texture; U.env2.value = this.b.t.texture;
  }
  /** Where the picture is best taken from: over the nearest water, or just above the head of whoever is looking. */
  spot(R, p) {
    let best = null, bd = 34; for (const q of R.ponds) { const d = Math.max(0, Math.hypot(q.x - p.x, q.z - p.z) - q.r); if (d < bd) { bd = d; best = q; } }
    if (!best) return [p.x, Math.max(groundHeight(p.x, p.z), p.y > 60 ? -99 : p.y) + 2.6, p.z];
    const d = Math.hypot(best.x - p.x, best.z - p.z), k = d > best.r * 0.72 ? best.r * 0.72 / d : 1; return [best.x + (p.x - best.x) * k, best.level + 1.5, best.z + (p.z - best.z) * k];
  }
  /** Draws one side. Things that move, and the water itself, are left out. */
  shoot(m, i, skip) {
    const r = this.r, was = r.getRenderTarget(), need = r.shadowMap.needsUpdate, cam = m.c.children[i], off = []; for (const o of skip()) if (o?.visible) { o.visible = false; off.push(o); }
    r.shadowMap.needsUpdate = false; m.c.position.copy(m.at); m.c.updateMatrixWorld(true); m.t.texture.generateMipmaps = i === 5; r.setRenderTarget(m.t, i); r.render(this.scene, cam); r.setRenderTarget(was); m.t.texture.generateMipmaps = true; r.shadowMap.needsUpdate = need; for (const o of off) o.visible = true;
  }
  /** Everything at once, behind the loading curtain. */
  all(R, p, skip) { U.env.value = U.env2.value = this.b.t.texture; for (const m of [this.a, this.b]) m.at.set(...this.spot(R, p)); for (let i = 0; i < 6; i++) this.shoot(this.a, i, skip); this.side = -1; this.ready = true; this.mark(); U.envAt.value.copy(this.a.at); U.envAt2.value.copy(this.a.at); U.env.value = U.env2.value = this.a.t.texture; U.envMix.value = 0; }
  mark() { this.lit = U.lit.value.g + U.sky1.value.y; }
  update(dt, R, p, skip) {
    if (!this.ready) return; if (U.envMix.value > 0 && this.side < 0) { U.envMix.value = Math.max(0, U.envMix.value - dt * 1.4); return; }
    if (this.side < 0) { if ((this.wait -= dt) > 0) return; this.wait = 0.5; const s = this.spot(R, p), far = Math.hypot(s[0] - this.a.at.x, s[2] - this.a.at.z) > FAR || Math.abs(s[1] - this.a.at.y) > 9; if (!far && Math.abs(U.lit.value.g + U.sky1.value.y - this.lit) < DIRTY) return; this.b.at.set(...s); U.env2.value = U.env.value; this.side = 0; this.gap = 0; return; }
    if (this.gap-- > 0) return; this.gap = 4; this.shoot(this.b, this.side++, skip); if (this.side < 6) return;
    // the new picture fades in over the old one
    this.side = -1; const o = this.a; this.a = this.b; this.b = o; U.env.value = this.a.t.texture; U.env2.value = this.b.t.texture; U.envAt.value.copy(this.a.at); U.envAt2.value.copy(this.b.at); U.envMix.value = 1; this.mark();
  }
}
