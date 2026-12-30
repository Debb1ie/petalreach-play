// Bags, equipment, storage, crafting and everything townsfolk do with your belongings.
import { NPCS, region, islandAt, blocked } from '../shared/world.js';
import { ITEMS, STACK, BAG_SIZE, STORE_SIZE, SLOTS, ATTR, CARDS, CRATE_COST, RSHOP, RECIPES, ENCHANTS, MAX_UP, UP_CHANCE, upCost, rareCost, enchantCost, repairCost, raiseRarity, rollItem, fixGear, weightOf, catOf, sellValue, fullName, statsOf, JOBS, JOB_LEVEL, ATTR_MAX, attrPoints, skillPoints, canLearn, skillsOf, passivesOf, resetCost, SALON_COST, TRAVEL_COST, cleanLook, DEFAULT_LOOK, HAT_UNLOCK } from '../shared/data.js';

const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const byRole = { gear: 0, use: 1, food: 2, mat: 3, card: 4, cos: 5, fly: 6 };

/** Brings a character saved by any earlier version up to date. Safe to run more than once. */
export function migrate(c, id) {
  if (c.v === 2) return c;
  const inv = Array(BAG_SIZE).fill(null); let n = 0;
  for (const it of c.inv ?? []) if (it) inv[n++] = it.k ? it : fixGear(it);
  for (const [k, v] of [...Object.entries(c.mats ?? {}), ['potion', c.potions ?? 0]]) if (v > 0 && ITEMS[k]) inv[n++] = { id: id('i'), k, n: v };
  const equip = {}; for (const [k, it] of Object.entries(c.equip ?? {})) if (it) equip[k] = fixGear(it);
  const { mats, potions, quest, ...rest } = c;
  return { ...rest, v: 2, inv, equip, look: cleanLook({ ...DEFAULT_LOOK, hue: c.hue ?? 0, ...c.look }), quests: c.quests ?? (quest ? [quest] : []), track: quest?.id ?? null, done: c.done ?? [], attr: c.attr ?? {}, ranks: c.ranks ?? {}, job: c.job ?? null, seen: [...new Set([...(c.seen ?? ['dawn']), 'verdant', 'frost'])], unlocks: c.unlocks ?? [], home: c.home ?? 'dawn', store: c.store ?? [], bank: c.bank ?? 0, food: c.food ?? 100, horse: c.horse ?? 0, cart: !!c.cart };
}

export const Bag = {
  weight(p) { let w = 0; for (const i of p.inv) if (i) w += weightOf(i); return Math.round(w * 10) / 10; },
  count(p, k) { let n = 0; for (const i of p.inv) if (i?.k === k) n += i.n; return n; },
  /** Adds a stackable item; what does not fit lands on the ground. Returns how many went in the bag. */
  add(p, k, n) {
    const D = ITEMS[k], room = Math.max(0, Math.floor((p.S.cap - this.weight(p)) / D.w + 1e-6)); let left = Math.min(n, room); const over = n - left; let got = left;
    for (const i of p.inv) if (left && i?.k === k && i.n < STACK) { const q = Math.min(left, STACK - i.n); i.n += q; left -= q; }
    while (left > 0) { const s = p.inv.indexOf(null); if (s < 0) break; const q = Math.min(left, STACK); p.inv[s] = { id: this.id('i'), k, n: q }; left -= q; }
    got -= left; if (over + left > 0) { this.drop(p, { id: this.id('i'), k, n: over + left }); this.full(p); } return got;
  },
  take(p, k, n) { if (this.count(p, k) < n) return false; for (let s = p.inv.length; s-- && n > 0;) { const i = p.inv[s]; if (i?.k !== k) continue; const q = Math.min(n, i.n); i.n -= q; n -= q; if (!i.n) p.inv[s] = null; } return true; },
  full(p) { if (this.now - (p.fullAt ?? -9) > 3) { p.fullAt = this.now; this.toast(p, 'You cannot carry any more. It fell to the ground.', 'bad'); } },
  give(p, it) {
    it.id = this.id('i') + Date.now().toString(36); const s = p.inv.indexOf(null);
    if (s < 0 || this.weight(p) + weightOf(it) > p.S.cap) { this.drop(p, it); this.full(p); return; } p.inv[s] = it; p.send({ t: 'loot', it });
  },
  /** Leaves an item on the ground for three minutes. */
  drop(p, it) {
    const a = Math.random() * 6.28, d = 1.1; let x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!islandAt(x, z) || blocked(x, z)) { x = p.x; z = p.z; }
    const o = { id: this.id('d'), rg: p.rg, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, it, until: this.now + 180 }; this.drops.set(o.id, o); this.toRegion(p.rg, { t: 'drop', d: pub(o) });
  },
  /** Loot falls where the creature stood. It is yours alone for half a minute, and jumps into your bag when you walk over it. */
  spill(p, m, it) {
    const a = Math.random() * 6.28, d = 0.6 + Math.random() * 1.5; let x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d; if (!islandAt(x, z) || blocked(x, z)) { x = m.x; z = m.z; } it.id = this.id('i') + Date.now().toString(36);
    const o = { id: this.id('d'), rg: m.rg, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, it, by: p.id, at: this.now + 1.5, free: this.now + 30, until: this.now + 120 }; this.drops.set(o.id, o); this.toRegion(m.rg, { t: 'drop', d: { ...pub(o), fx: Math.round(m.x * 100) / 100, fz: Math.round(m.z * 100) / 100 } });
  },
  sweep() { for (const o of this.drops.values()) { if (!o.by || o.at > this.now) continue; const p = this.players.get(o.by); if (p && !p.dead && p.rg === o.rg && dist(o, p) < 2.6 && this.fits(p, o.it)) this.pick(p, o); } },
  fits(p, it) { return it.k ? p.S.cap - this.weight(p) >= ITEMS[it.k].w && (p.inv.indexOf(null) >= 0 || p.inv.some(i => i?.k === it.k && i.n + it.n <= STACK)) : p.inv.indexOf(null) >= 0 && this.weight(p) + weightOf(it) <= p.S.cap; },
  pick(p, o) { this.drops.delete(o.id); this.toRegion(p.rg, { t: 'undrop', id: o.id, to: p.id }); if (o.it.k) { this.add(p, o.it.k, o.it.n); this.toast(p, `${ITEMS[o.it.k].card ? 'A rare card! ' : 'Picked up '}${o.it.n > 1 ? o.it.n + ' ' : ''}${ITEMS[o.it.k].name}`, ITEMS[o.it.k].card ? 'quest' : 'item'); } else this.give(p, o.it); this.sendYou(p); },
  /** Presses a card into a piece of gear. A card already there is lost. */
  on_card(p, m) {
    const c = int(m.i, 0, BAG_SIZE - 1) && p.inv[m.i], k = c?.k && ITEMS[c.k].card, it = typeof m.id === 'string' && [...Object.values(p.equip), ...p.inv].find(i => i && !i.k && i.id === m.id); if (!k || !it || p.dead) return;
    if (CARDS[k].fit !== it.slot) return this.toast(p, 'That card does not fit there.', 'bad'); c.n--; if (!c.n) p.inv[m.i] = null; it.card = k; this.toast(p, `${ITEMS['c_' + k].name} set into ${fullName(it)}.`, 'good'); p.ev.push({ e: 'forge', ok: 1 }); this.recalc(p); this.sendYou(p);
  },
  on_pick(p, m) {
    const o = typeof m.id === 'string' && this.drops.get(m.id); if (!o || p.dead || o.rg !== p.rg || dist(o, p) > 4.5) return;
    if (o.by && o.by !== p.id && o.free > this.now) return this.toast(p, 'That belongs to someone else for now.', 'bad'); if (!this.fits(p, o.it)) return this.toast(p, 'You cannot carry any more.', 'bad'); this.pick(p, o);
  },
  // ---- moving things about
  on_inv(p, m) {
    const I = p.inv, i = m.i, ok = int(i, 0, BAG_SIZE - 1); if (p.dead) return;
    if (m.a === 'sort') { const L = I.filter(Boolean), O = []; for (const it of L) { const q = it.k && O.find(o => o.k === it.k && o.n < STACK); if (q) { const n = Math.min(it.n, STACK - q.n); q.n += n; it.n -= n; if (!it.n) continue; } O.push(it); } O.sort((a, b) => byRole[catOf(a)] - byRole[catOf(b)] || (a.k ? a.k.localeCompare(b.k) : SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || b.rar - a.rar || b.lvl - a.lvl)); p.inv = [...O, ...Array(BAG_SIZE - O.length).fill(null)]; return this.sendYou(p); }
    if (!ok || !I[i]) return; const it = I[i];
    if (m.a === 'move' && int(m.to, 0, BAG_SIZE - 1) && m.to !== i) { const o = I[m.to]; if (o?.k && o.k === it.k) { const n = Math.min(it.n, STACK - o.n); o.n += n; it.n -= n; if (!it.n) I[i] = null; } else { I[m.to] = it; I[i] = o; } }
    else if (m.a === 'split' && it.k && int(m.n, 1, it.n - 1)) { const s = I.indexOf(null); if (s < 0) return this.toast(p, 'No empty space to split into.', 'bad'); it.n -= m.n; I[s] = { id: this.id('i'), k: it.k, n: m.n }; }
    else if (m.a === 'drop' || m.a === 'trash') { const n = it.k && int(m.n, 1, it.n) ? m.n : it.k ? it.n : 1; let out = it; if (it.k && n < it.n) { it.n -= n; out = { id: this.id('i'), k: it.k, n }; } else I[i] = null; if (m.a === 'drop') this.drop(p, out); }
    else return; this.sendYou(p);
  },
  on_equip(p, m) {
    const i = p.inv.findIndex(x => x && !x.k && x.id === m.id); if (i < 0 || p.dead) return; const it = p.inv[i];
    if (it.cls && it.cls !== p.cls) return this.toast(p, 'Your calling cannot use that weapon.', 'bad'); if (it.lvl > p.level + 5) return this.toast(p, `You must be level ${it.lvl - 5} to wear that.`, 'bad');
    p.inv[i] = p.equip[it.slot] ?? null; p.equip[it.slot] = it; this.did(p, 'wear'); this.recalc(p); this.sendYou(p); this.showLook(p);
  },
  on_unequip(p, m) { const it = SLOTS.includes(m.s) && p.equip[m.s]; if (!it || p.dead) return; const s = p.inv.indexOf(null); if (s < 0) return this.toast(p, 'Your bag is full.', 'bad'); p.inv[s] = it; delete p.equip[m.s]; this.recalc(p); this.sendYou(p); this.showLook(p); },
  /** Without i this is the potion key. */
  on_use(p, m = {}) {
    if (p.dead) return; const i = int(m.i, 0, BAG_SIZE - 1) ? m.i : p.inv.findIndex(x => x?.k === 'potion'), it = p.inv[i]; if (!it?.k) return; const D = ITEMS[it.k]; if (D.wear) return this.on_wear(p, { k: it.k });
    if (D.food) return this.eat(p, it.k); if (!D.use) return; const U = D.use;
    if ((p.useAt[it.k] ?? -99) > this.now) return this.toast(p, 'Not ready yet.', 'bad');
    if (U.hp && p.hp >= p.maxHp) return; if (U.sap && p.sap >= p.S.sapMax) return this.toast(p, 'Your sap is already full.');
    if (U.home && this.now - p.combat < 5) return this.toast(p, 'Not in the middle of a fight!', 'bad');
    this.take(p, it.k, 1); p.useAt[it.k] = this.now + D.cd; p.send({ t: 'cd', k: it.k, s: D.cd }); if (it.k === 'potion') p.send({ t: 'cd', i: 'pot', s: D.cd });
    if (U.hp) this.heal(p, p.maxHp * U.hp, p); if (U.sap) p.sap = Math.min(p.S.sapMax, p.sap + U.sap); if (U.stam) p.stam = p.S.stamMax; if (U.guard) p.buffs.guard = Math.max(p.buffs.guard ?? 0, this.now + U.guard); if (!U.home) this.sign(p, U.hp ? 'heal' : U.sap ? 'mana' : U.guard ? 'shield' : 'bless'); if (U.buff) { p.buffs[U.buff] = this.now + U.dur; this.toast(p, D.desc, 'good'); }
    if (U.home) { const H = p.home === 'house' && p.house, h = !H && region(p.home === 'house' ? 'dawn' : p.home), a = H && Math.PI / 2 - H.r; if (H) this.moveTo(p, H.x + Math.cos(a) * 5.4, H.z + Math.sin(a) * 5.4); else this.moveTo(p, h.spawn.x, h.spawn.z); this.sign(p, 'port'); } this.sendYou(p);
  },
  // ---- shops
  /** The nearest townsperson who does this job. */
  near(p, svc) { return NPCS.find(n => n.svc === svc && n.rg === p.rg && dist(n, p) < 6); },
  on_buy(p, m) {
    if (!this.near(p, 'shop')) return; const n = int(m.n, 1, 99) ? m.n : 1;
    if (RSHOP.includes(m.k)) { const cost = ITEMS[m.k].price * n; if (p.gold < cost) return this.toast(p, 'You cannot afford that.', 'bad'); if (this.weight(p) + ITEMS[m.k].w * n > p.S.cap || (p.inv.indexOf(null) < 0 && !p.inv.some(i => i?.k === m.k && i.n + n <= STACK))) return this.toast(p, 'Your bag is full.', 'bad'); p.gold -= cost; this.add(p, m.k, n); }
    else if (SLOTS.includes(m.k)) { const c = CRATE_COST(p.level); if (p.gold < c) return this.toast(p, 'You cannot afford that.', 'bad'); if (p.inv.indexOf(null) < 0) return this.toast(p, 'Your bag is full.', 'bad'); p.gold -= c; this.give(p, rollItem('', p.level, p.cls, { slot: m.k })); } else return; this.sendYou(p);
  },
  on_sell(p, m) {
    if (!this.near(p, 'shop')) return; const i = int(m.i, 0, BAG_SIZE - 1) ? m.i : p.inv.findIndex(x => x && x.id === m.id), it = p.inv[i]; if (!it) return;
    if (it.k && int(m.n, 1, it.n - 1)) { p.gold += sellValue({ ...it, n: m.n }); it.n -= m.n; } else { p.gold += sellValue(it); p.inv[i] = null; } this.sendYou(p);
  },
  on_store(p, m) {
    if (!this.near(p, 'way') && !this.atHome(p)) return; const S = p.store;
    if (m.a === 'in' && int(m.i, 0, BAG_SIZE - 1) && p.inv[m.i]) { const it = p.inv[m.i], q = it.k && S.find(x => x.k === it.k && x.n + it.n <= STACK); if (q) q.n += it.n; else { if (S.length >= STORE_SIZE) return this.toast(p, 'Your storage is full.', 'bad'); S.push(it); } p.inv[m.i] = null; }
    else if (m.a === 'out' && int(m.i, 0, S.length - 1)) { const it = S[m.i], s = p.inv.indexOf(null); if (it.k) { const n = Math.min(it.n, Math.floor((p.S.cap - this.weight(p)) / ITEMS[it.k].w + 1e-6)); if (n < 1 || (s < 0 && !p.inv.some(x => x?.k === it.k && x.n + n <= STACK))) return this.toast(p, 'You cannot carry any more.', 'bad'); it.n -= n; if (!it.n) S.splice(m.i, 1); this.add(p, it.k, n); } else { if (s < 0 || this.weight(p) + weightOf(it) > p.S.cap) return this.toast(p, 'You cannot carry any more.', 'bad'); p.inv[s] = it; S.splice(m.i, 1); } }
    else if (m.a === 'gin' && int(m.n, 1, p.gold)) { p.gold -= m.n; p.bank += m.n; } else if (m.a === 'gout' && int(m.n, 1, p.bank)) { p.bank -= m.n; p.gold += m.n; } else return; this.sendYou(p);
  },
  // ---- smith
  on_smith(p, m) {
    if (!this.near(p, 'smith')) return;
    if (m.a === 'repairall') { const L = [...Object.values(p.equip), ...p.inv.filter(i => i && !i.k)].filter(i => i.dur < i.max), c = L.reduce((s, i) => s + repairCost(i), 0); if (!L.length) return; if (p.gold < c) return this.toast(p, 'You cannot afford that.', 'bad'); p.gold -= c; for (const i of L) i.dur = i.max; this.toast(p, 'Everything is mended.', 'good'); this.recalc(p); return this.sendYou(p); }
    const it = typeof m.id === 'string' && [...Object.values(p.equip), ...p.inv].find(i => i && !i.k && i.id === m.id); if (!it) return;
    const pay = (c, k) => { if (p.gold < c.gold || this.count(p, k) < c[k]) { this.toast(p, 'You need more gold or materials.', 'bad'); return false; } p.gold -= c.gold; this.take(p, k, c[k]); return true; };
    if (m.a === 'up') { if (it.up >= MAX_UP || !pay(upCost(it), 'ore')) return; if (Math.random() < UP_CHANCE[it.up]) { it.up++; this.toast(p, `${fullName(it)}!`, 'good'); p.ev.push({ e: 'forge', ok: 1 }); } else { if (it.up > 5) it.up--; this.toast(p, 'The metal cracks. The upgrade failed.', 'bad'); p.ev.push({ e: 'forge', ok: 0 }); } }
    else if (m.a === 'rar') { if (it.rar >= 4 || !pay(rareCost(it), 'crystal')) return; raiseRarity(it); this.toast(p, `It is now ${fullName(it)}.`, 'good'); p.ev.push({ e: 'forge', ok: 1 }); }
    else if (m.a === 'en') { if (!pay(enchantCost(it), 'essence')) return; const K = Object.keys(ENCHANTS).filter(k => k !== it.en); it.en = K[Math.floor(Math.random() * K.length)]; this.toast(p, `Enchanted: ${ENCHANTS[it.en].desc}`, 'good'); p.ev.push({ e: 'forge', ok: 1 }); }
    else return; this.recalc(p); this.sendYou(p); this.showLook(p);
  },
  // ---- looks, callings and growth
  on_salon(p, m) { if (!this.near(p, 'salon')) return; const l = cleanLook(m.look, p.unlocks, p.look); if (JSON.stringify(l) === JSON.stringify(p.look)) return; if (p.gold < SALON_COST) return this.toast(p, 'You cannot afford that.', 'bad'); p.gold -= SALON_COST; p.look = l; this.toast(p, 'Lovely. A whole new you.', 'good'); this.sendYou(p); this.showLook(p); },
  unlock(p, type, v) { for (const [h, [t, x]] of Object.entries(HAT_UNLOCK)) if (t === type && !p.unlocks.includes(+h) && (t === 'level' ? v >= x : v === x)) { p.unlocks.push(+h); this.toast(p, 'New hat unlocked! Visit a salon to wear it.', 'quest'); } },
  on_attr(p, m) { const n = int(m.n, 1, 50) ? m.n : 1; if (!ATTR.includes(m.k) || attrPoints(p) < n || (p.attr[m.k] ?? 0) + n > ATTR_MAX) return; p.attr[m.k] = (p.attr[m.k] ?? 0) + n; this.recalc(p); this.sendYou(p); },
  on_learn(p, m) { const s = typeof m.id === 'string' && [...skillsOf(p), ...passivesOf(p)].find(s => s.id === m.id); if (!s || skillPoints(p) < 1 || !canLearn(p, s)) return; p.ranks[s.id] = (p.ranks[s.id] ?? 0) + 1; this.recalc(p); this.sendYou(p); },
  on_job(p, m) {
    if (!this.near(p, 'job')) return;
    if (m.a === 'reset') { const c = resetCost(p); if (p.gold < c) return this.toast(p, 'You cannot afford that.', 'bad'); p.gold -= c; p.attr = {}; p.ranks = {}; this.toast(p, 'Your points are free to spend again.', 'good'); this.recalc(p); return this.sendYou(p); }
    const J = Object.hasOwn(JOBS, m.job ?? '') && JOBS[m.job]; if (!J || J.base !== p.cls || p.job || p.level < JOB_LEVEL) return; p.job = m.job; this.recalc(p); p.hp = p.maxHp; this.toast(p, `You are now a ${J.name}!`, 'good'); this.ev(p, { e: 'level', id: p.id, l: p.level }); this.sendYou(p); this.showLook(p);
  },
  on_way(p, m) {
    if (!this.near(p, 'way')) return; if (m.a === 'home') { p.home = p.rg; this.toast(p, `${region(p.rg).name} is now your home.`, 'good'); return this.sendYou(p); }
    const R = typeof m.to === 'string' && region(m.to); if (!R || R.type === 'cave' || !p.seen.includes(m.to) || m.to === p.rg) return; if (p.gold < TRAVEL_COST) return this.toast(p, 'You cannot afford that.', 'bad'); p.gold -= TRAVEL_COST; this.moveTo(p, R.spawn.x, R.spawn.z); this.sendYou(p);
  },
  // ---- crafting
  forged(p, r) { const it = rollItem('', Math.max(r.lv[0], Math.min(r.lv[1], p.level)), p.cls, { slot: 'weapon', min: 2, luck: 0.05 }); it.name = r.hunter; it.en = r.en; return it; },
  on_craft(p, m) {
    const r = RECIPES.find(r => r.id === m.id); if (!r || p.dead) return;
    if (Object.entries(r.cost).some(([k, n]) => this.count(p, k) < n)) return this.toast(p, 'You need more materials.', 'bad');
    if (r.fire && !this.byFire(p)) return this.toast(p, 'You need to be beside a campfire.', 'bad');
    if (r.horse && !p.horse) return this.toast(p, 'Tame a horse first.', 'bad'); if (r.once && p[r.id]) return;
    if (r.gear && p.inv.indexOf(null) < 0) return this.toast(p, 'Your bag is full.', 'bad');
    if (r.id === 'fire' && !this.lightFire(p)) return;
    for (const [k, n] of Object.entries(r.cost)) this.take(p, k, n);
    if (r.id === 'cart') p.cart = true; else if (r.give) this.add(p, r.give, 1); else if (r.gear) this.give(p, r.hunter ? this.forged(p, r) : rollItem('', p.level, p.cls, { slot: r.gear, min: r.min, luck: (r.min > 1 ? 0.05 : 0) + (this.has(p, 'craft') ? 0.14 : 0) }));
    this.toast(p, r.name + ' ready!', 'good'); this.sendYou(p);
  },
};
export const pub = o => ({ id: o.id, x: o.x, z: o.z, o: o.by, i: o.it.k ? { k: o.it.k } : { slot: o.it.slot, cls: o.it.cls, rar: o.it.rar }, n: o.it.k ? `${ITEMS[o.it.k].name}${o.it.n > 1 ? ' ×' + o.it.n : ''}` : o.it.name, c: o.it.k ? ITEMS[o.it.k].c : ['#cfc6b0', '#7fd06a', '#5db4f0', '#d68cf5', '#ffb545'][o.it.rar] });
