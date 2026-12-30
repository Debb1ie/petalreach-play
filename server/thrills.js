// What keeps the lands from being quiet: rifts that open near travellers and ground that fights back.
import { region, regionAt, groundHeight, islandAt, blocked, pondDist, areaAt, WORLD } from '../shared/world.js';
import { MOBS, rollItem, mobXp } from '../shared/data.js';
const rand = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = v => Math.round(v * 100) / 100;
/** How the ground attacks in each land's places of peril. */
const HAZARD = { smile: ['root', '#ff9fc4'], amber: ['root', '#ffb04a'], grave: ['burst', '#8affc0'], titan: ['boulder', '#e8d8a8'], maw: ['boulder', '#ff8a2a'], dawn: ['root', '#a8d86a'], verdant: ['root', '#c8ff7a'], frost: ['burst', '#9fe4ff'], solara: ['burst', '#ffc04a'], thal: ['burst', '#7fe8ff'], ember: ['boulder', '#ff8a2a'], shadow: ['burst', '#8affc0'], aether: ['bolt', '#bfe8ff'] };
const RIFT_SECONDS = 200, WAVES = 3;
export const Thrills = {
  thrills() {
    if (this.ticks % 4) return; const by = new Map(); for (const p of this.players.values()) if (p.loadUntil <= this.now) by.set(p.rg, [...(by.get(p.rg) ?? []), p]);
    for (const [rg, L] of by) { this.peril(region(rg), L); if (!this.calm) this.riftClock(region(rg), L); }
    for (const f of [...this.rifts.values()]) this.riftTick(f, by.get(f.rg) ?? []);
  },
  /** The ground in a place of peril strikes at whoever stands on it. The mark always shows first. */
  peril(R, L) {
    for (const w of R.wonders) {
      const at = L.filter(p => !p.dead && dist(p, w) < w.r); if (!at.length) continue; const key = R.id + w.i, next = (this.perilAt ??= new Map()).get(key) ?? 0; if (next === 0 || this.now - next > 6) { this.perilAt.set(key, this.now + 1.6); continue; } if (this.now < next) continue; this.perilAt.set(key, this.now + rand(2.4, 4));
      const [k, c] = HAZARD[w.area ?? R.id], spots = at.slice(0, 4).map(p => ({ x: p.x, z: p.z })); for (let i = 0; i < 2; i++) { const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * w.r * 0.85; spots.push({ x: w.x + Math.cos(a) * d, z: w.z + Math.sin(a) * d }); }
      const s = 1.35, r = 2.7; for (const q of spots) this.tele({ x: q.x, z: q.z, k, c, r, s, fx: r2(q.x + 7), fz: r2(q.z + 5) }); this.delay(s, () => { for (const p of this.players.values()) if (!p.dead && p.rg === R.id && spots.some(q => dist(p, q) < r) && this.lift(p, p) < 2.2) this.hitPlayer(p, p.maxHp * 0.13); });
    }
  },

  // ---- rifts
  riftOf(rg) { const f = this.rifts.get(rg); return f ? { x: r2(f.x), z: r2(f.z), w: f.wave, of: WAVES, n: Math.max(0, f.need - f.kills), s: Math.round(f.end - this.now) } : null; },
  riftSend(f, k) { this.toRegion(f.rg, { t: 'rift', k, r: this.riftOf(f.rg) }); },
  riftClock(R, L) {
    if (R.type === 'cave' || this.rifts.has(R.id)) return; const at = this.riftAt.get(R.id); if (at === undefined || this.now - at > 600) { this.riftAt.set(R.id, this.now + rand(75, 140)); return; } if (this.now < at) return;
    const p = L[Math.floor(Math.random() * L.length)]; if (p.dead || !this.openRift(p)) this.riftAt.set(R.id, this.now + 12);
  },
  /** Opens a rift a short run away from a player, clear of towns, gates and lairs. */
  openRift(p) {
    const R = region(p.rg), quiet = [...(R.town ? [R.town, R.outpost] : [{ x: 0, z: 0, r: 20 }])];
    for (let i = 0; i < 80; i++) {
      const a = rand(0, 6.28), d = rand(24, 52), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, h = regionAt(x, z) === R && islandAt(x, z); if (!h || h.t > 0.82 || blocked(x, z) || pondDist(x, z) < 1.5 || quiet.some(t => dist(t, { x, z }) < t.r + 10) || R.gates.some(g => dist(g, { x, z }) < 18) || Object.values(R.lairs).some(l => dist(l, { x, z }) < l.r + 16) || R.wonders.some(w => dist(w, { x, z }) < w.r + 8) || [...this.homes.values()].some(o => o.rg === R.id && dist(o, { x, z }) < 16) || R.areas && areaAt(R, x, z) === R.heart) continue;
      const S = R.spawns.filter(s => !R.areas || areaAt(R, s.x, s.z) === areaAt(R, x, z)).sort((a, b) => Math.abs(a.lv[0] - p.level) - Math.abs(b.lv[0] - p.level)).slice(0, 2), T = R.areas ? S : R.spawns, lv = Math.max(T.reduce((m, s) => Math.min(m, s.lv[0]), 99), Math.min(p.level, T.reduce((m, s) => Math.max(m, s.lv[1]), 1)));
      const f = { rg: R.id, x, z, lv, kinds: S.map(s => s.kind), wave: 0, kills: 0, need: 0, who: new Set(), end: this.now + RIFT_SECONDS, next: this.now + 5 }; this.rifts.set(R.id, f); this.riftSend(f, 'open'); this.toRegion(R.id, { t: 'chat', ch: 'sys', m: 'A rift has torn open nearby! Close it before it fades.' }); return f;
    }
    return null;
  },
  riftMobs(f, n, champ) {
    for (let i = 0; i < n; i++) { const a = rand(0, 6.28), d = rand(3, 7), kind = f.kinds[(i + f.wave) % f.kinds.length], m = this.spawnMob(kind, { x: f.x + Math.cos(a) * d, z: f.z + Math.sin(a) * d, r: 1.5, lv: [f.lv, f.lv], elite: champ && i === 0 }, true, f.rg); m.rift = f; this.ev(m, { e: 'rise', x: r2(m.x), z: r2(m.z), c: champ && i === 0 ? 1 : 0 }); for (const p of this.players.values()) if (p.rg === f.rg && !p.dead && dist(p, m) < 26) m.hate.set(p.id, 1); }
  },
  riftKill(m) { const f = m.rift; if (this.rifts.get(f.rg) !== f) return; f.kills++; if (m.elite) f.champ = true; for (const id of m.hurt) f.who.add(id); this.riftSend(f, 'count'); },
  riftTick(f, L) {
    if (this.now > f.end || !L.length) return this.closeRift(f, false); if (this.now < f.next) return; f.next = this.now + 1;
    const near = L.filter(p => dist(p, f) < 60).length; if (!f.wave && !L.some(p => dist(p, f) < 34)) return; // it waits for someone to come
    if (f.kills >= f.need) {
      if (f.wave === WAVES) return this.closeRift(f, true); f.wave++; f.kills = 0; f.champ = false; f.need = f.wave === WAVES ? 3 : 3 + f.wave + Math.min(6, Math.max(0, near - 1) * 2); this.riftMobs(f, f.need, f.wave === WAVES); this.riftSend(f, 'wave'); f.next = this.now + 2; return;
    }
    // any that wandered off come back through the rift
    const left = [...this.mobs.values()].filter(m => m.rift === f && !m.dead).length, lost = f.need - f.kills - left; if (lost > 0) this.riftMobs(f, lost, f.wave === WAVES && !f.champ && ![...this.mobs.values()].some(m => m.rift === f && m.elite && !m.dead));
  },
  closeRift(f, won) {
    this.rifts.delete(f.rg); this.riftAt.set(f.rg, this.now + rand(170, 300)); for (const m of [...this.mobs.values()]) if (m.rift === f && !m.dead) this.mobs.delete(m.id);
    this.toRegion(f.rg, { t: 'rift', k: won ? 'won' : 'lost', x: r2(f.x), z: r2(f.z), r: null }); if (!won) return;
    for (const id of f.who) { const p = this.players.get(id); if (!p || p.rg !== f.rg) continue; const g = 20 + f.lv * 14; p.gold += g; this.toast(p, `The rift is closed! +${g} gold`, 'good'); this.add(p, 'crystal', 1); this.spill(p, p.dead || dist(p, f) > 25 ? p : f, rollItem('', Math.max(1, Math.min(p.level + 1, f.lv + 2)), p.cls, { min: 1, luck: 0.18 + p.S.luck })); this.addXp(p, mobXp(MOBS[f.kinds[0]], f.lv) * 6); }
  },
};
