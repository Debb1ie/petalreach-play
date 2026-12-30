// Houses that players build in the open world. Everyone in the region sees them, whether the owner is here or not.
import { region, groundHeight } from '../shared/world.js';
import { HOUSE_LV, DECOR, siteProblem, decorProblem } from '../shared/home.js';
import { ITEMS } from '../shared/data.js';
const r2 = v => Math.round(v * 100) / 100, num = v => typeof v === 'number' && Number.isFinite(v), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** What every new house comes with. */
export const STARTER = () => [{ k: 'bed', x: -3.6, z: -2.4, r: 0 }, { k: 'bench', x: 1.6, z: -3.1, r: 0 }];
export const Homes = {
  loadHomes() { this.homes = new Map(); for (const r of Object.values(this.store?.data ?? {})) for (const c of r.chars ?? []) if (c.house) this.homes.set(c.name, { n: c.name, ...c.house }); },
  homesIn(rg) { return [...this.homes.values()].filter(h => h.rg === rg); },
  atHome(p) { return p.house && p.house.rg === p.rg && dist(p.house, p) < HOUSE_LV[p.house.lv].r + 6 ? p.house.lv : 0; },
  pay(p, cost) { const no = Object.entries(cost).find(([k, n]) => this.count(p, k) < n); if (no) { this.toast(p, `You need ${no[1]} ${ITEMS[no[0]].name}.`, 'bad'); return false; } for (const [k, n] of Object.entries(cost)) this.take(p, k, n); return true; },
  showHome(p) { const h = { n: p.name, ...p.house }; this.homes.set(p.name, h); this.toRegion(h.rg, { t: 'home', h }); this.sendYou(p); },
  dropHome(name) { const h = this.homes.get(name); if (!h) return; this.homes.delete(name); this.toRegion(h.rg, { t: 'unhome', n: name }); },
  on_house(p, m) {
    if (p.dead || p.ride) return; if (p.in) this.stepOut(p); const h = p.house; const R = region(p.rg), place = () => num(m.x) && num(m.z) && num(m.r) && dist(p, m) < 18;
    if (m.a === 'build') {
      if (h) return this.toast(p, 'You already have a house.', 'bad'); if (!place()) return; const no = siteProblem(R, m.x, m.z, this.homesIn(p.rg)); if (no) return this.toast(p, no, 'bad'); if (!this.pay(p, HOUSE_LV[1].cost)) return;
      p.house = { rg: p.rg, x: r2(m.x), z: r2(m.z), r: r2(m.r), lv: 1, d: [], f: STARTER() }; this.did(p, 'house'); this.toast(p, 'A home of your own!', 'quest'); this.save(p); return this.showHome(p);
    }
    if (!h) return; const by = h.rg === p.rg && dist(h, p) < 24;
    if (m.a === 'move') { if (!place()) return; const no = siteProblem(R, m.x, m.z, this.homesIn(p.rg), p.name); if (no) return this.toast(p, no, 'bad'); if (!this.pay(p, { wood: 20 })) return; const was = h.rg; Object.assign(h, { rg: p.rg, d: h.d.map(o => ({ ...o, x: r2(o.x - h.x + m.x), z: r2(o.z - h.z + m.z) })), x: r2(m.x), z: r2(m.z), r: r2(m.r) }); if (was !== p.rg) this.toRegion(was, { t: 'unhome', n: p.name }); return this.showHome(p); }
    if (m.a === 'home') { p.home = 'house'; this.toast(p, 'The Homeward Wing will bring you here.', 'good'); return this.sendYou(p); }
    if (!by) return this.toast(p, 'Stand by your house first.', 'bad');
    if (m.a === 'up') { const N = HOUSE_LV[h.lv + 1]; if (!N || !this.pay(p, N.cost)) return; h.lv++; this.toast(p, `Your home is now a ${N.name}!`, 'quest'); return this.showHome(p); }
    if (m.a === 'decor') { if (typeof m.k !== 'string' || !Object.hasOwn(DECOR, m.k) || !place()) return; const no = decorProblem(h, m.k, m.x, m.z); if (no) return this.toast(p, no, 'bad'); if (!this.pay(p, DECOR[m.k].cost)) return; h.d.push({ k: m.k, x: r2(m.x), z: r2(m.z), r: r2(m.r) }); return this.showHome(p); }
    if (m.a === 'take') { const o = Number.isInteger(m.i) && h.d[m.i]; if (!o) return; h.d.splice(m.i, 1); for (const [k, n] of Object.entries(DECOR[o.k].cost)) this.add(p, k, Math.ceil(n / 2)); return this.showHome(p); }
    if (m.a === 'raze') { for (let l = 1; l <= h.lv; l++) for (const [k, n] of Object.entries(HOUSE_LV[l].cost)) this.add(p, k, Math.floor(n / 2)); p.house = null; if (p.home === 'house') p.home = 'dawn'; this.dropHome(p.name); this.save(p); this.toast(p, 'You take the house apart and keep half of it.'); this.sendYou(p); }
  },
};
