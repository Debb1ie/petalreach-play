// Life beyond fighting: costumes and wings, resting, the inside of your house, love and marriage, the cemetery, the training yard and first steps.
import { region, groundHeight } from '../shared/world.js';
import { courtable } from '../shared/people.js';
import { ITEMS, FLY, TINTED, COSTUME, FURN, ROOM, ROOM_Y, furnProblem, HEARTS, GIFT_WAIT, STEPS, STEP_GOLD, STEP_PRIZE } from '../shared/data.js';
const r2 = v => Math.round(v * 100) / 100, num = v => typeof v === 'number' && Number.isFinite(v), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const SIT = 16, LIE = 32, SWIM = 64;
const OLD = [['Hob the Unlucky', 'a brambleback'], ['Wilhelmina Thorne', 'her own cooking'], ['Sir Aldo', 'Gromm, the Rootbound'], ['Tansy', 'a very long nap'], ['Brother Oates', 'a stonelet'], ['Pepper', 'a dare'], ['Captain Moss', 'the edge of the world'], ['Little Finn', 'a gloomwisp'], ['Odalys', 'the last page'], ['Gregor', 'one more dungeon'], ['The Twins', 'each other'], ['Unknown', 'time']];

export const Life = {
  // ---- first steps
  did(p, id) { if (!STEPS.some(s => s[0] === id) || p.steps.includes(id)) return; p.steps.push(id); p.gold += STEP_GOLD; this.toast(p, `First steps ${p.steps.length}/${STEPS.length}: ${STEPS.find(s => s[0] === id)[1]}. +${STEP_GOLD} gold`, 'good'); p.ev.push({ e: 'quest' }); if (p.steps.length === STEPS.length) { this.add(p, 'y_' + STEP_PRIZE, 1); this.toast(p, `All first steps done! A ${FLY[STEP_PRIZE].name} is in your bag.`, 'quest'); } this.sendYou(p); },
  on_step(p, m) { if (m.id === 'talk') this.did(p, 'talk'); },

  // ---- wings and wardrobes
  on_wear(p, m) {
    if (p.dead) return; if (m.off === 'fly' || m.off === 'cos') { const k = p.wear[m.off]; if (!k) return; if (!this.room1(p)) return; delete p.wear[m.off]; this.dyed(p); this.add(p, (m.off === 'fly' ? 'y_' : 'o_') + k, 1); }
    else { const it = has(ITEMS, m.k) && ITEMS[m.k], s = it?.wear; if (!s || !this.count(p, m.k)) return; const was = p.wear[s]; this.take(p, m.k, 1); p.wear[s] = m.k.slice(2); if (s === 'fly') this.dyed(p); if (was) this.add(p, (s === 'fly' ? 'y_' : 'o_') + was, 1); this.toast(p, s === 'fly' ? `${it.name} ready. Jump, then hold Space.` : `You put on: ${it.name}.`, 'good'); }
    this.sendYou(p); this.showLook(p);
  },
  /** Two colours for a pair of wings you own, or none to go back to how they were sold. Every pair remembers its own. */
  on_tint(p, m) {
    if (p.dead) return; const k = m.k ?? p.wear.fly, ok = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c); if (!TINTED.includes(k) || p.wear.fly !== k && !this.count(p, 'y_' + k)) return; const D = { ...p.wear.dye };
    if (m.off) delete D[k]; else if (ok(m.a) && ok(m.b)) D[k] = [m.a.toLowerCase(), m.b.toLowerCase()]; else return; p.wear.dye = D; this.dyed(p); this.sendYou(p); this.showLook(p);
  },
  dyed(p) { const c = p.wear.dye?.[p.wear.fly]; if (c) p.wear.tint = c; else delete p.wear.tint; },
  room1(p) { if (p.inv.indexOf(null) >= 0) return true; this.toast(p, 'Your bag is full.', 'bad'); return false; },
  on_outfit(p, m) {
    if (!this.near(p, 'fly') || !has(ITEMS, m.k) || !ITEMS[m.k].wear || !ITEMS[m.k].price) return; const D = ITEMS[m.k], id = m.k.slice(2); if (p.wear[D.wear] === id || this.count(p, m.k)) return this.toast(p, 'You already have one.');
    if (p.gold < D.price) return this.toast(p, 'You cannot afford that.', 'bad'); if (!this.room1(p)) return; p.gold -= D.price; this.add(p, m.k, 1); this.toast(p, `Bought: ${D.name}.`, 'good'); this.on_wear(p, { k: m.k });
  },

  // ---- inside your house
  myHouse(p) { return p.in && this.homes.get(p.in.n); },
  tellRoom(n) { const h = this.homes.get(n), S = h && this.byName(n)?.spouse; for (const q of this.players.values()) if (q.in?.n === n) q.send({ t: 'inside', h: h && { n, lv: h.lv, x: h.x, z: h.z, r: h.r, f: h.f ?? [], love: S?.npc ?? null } }); },
  stepOut(p, quiet) { if (!p.in) return; const h = this.homes.get(p.in.n); p.in = null; if (h) { p.x = h.x + Math.sin(h.r) * 5.2; p.z = h.z + Math.cos(h.r) * 5.2; } p.y = groundHeight(p.x, p.z); p.a = 0; p.tokens = 16; p.lastMove = this.now; if (!quiet) { p.send({ t: 'inside', h: null }); this.pos(p); } },
  on_enter(p, m) {
    if (p.in) return this.stepOut(p); const h = this.homes.get(typeof m.n === 'string' ? m.n : p.name); if (!h || p.dead || p.ride || p.mount === 2 || h.rg !== p.rg || dist(h, p) > 10) return; if (this.now - p.combat < 3) return this.toast(p, 'Not in the middle of a fight!', 'bad');
    const o = this.byName(h.n); if (h.n !== p.name && p.spouse?.n !== h.n && !(p.party && o && p.party === o.party)) return this.toast(p, `Only ${h.n}, their partner and their party may go in.`, 'bad');
    this.dismount(p); const S = ROOM[h.lv]; p.in = { n: h.n, x: h.x, z: h.z + S.d / 2 - 1 }; for (const q of this.mobs.values()) q.hate.delete(p.id); this.tellRoom(h.n);
  },
  /** Movement indoors: only the walls matter. */
  roomMove(p, m) { const h = this.myHouse(p); if (!h) return this.stepOut(p); const S = ROOM[h.lv], c = (v, o, w) => Math.max(o - w / 2, Math.min(o + w / 2, v)); p.in.x = c(m.x, h.x, S.w); p.in.z = c(m.z, h.z, S.d); p.r = m.r; p.a = m.a & (4 | SIT | LIE); p.lastMove = this.now; },
  has(p, use) { const h = this.myHouse(p); return !!h && (h.f ?? []).some(o => FURN[o.k].use === use); },
  on_furn(p, m) {
    const h = p.house; if (!h || p.in?.n !== p.name) return this.toast(p, 'Go into your house first.', 'bad'); const L = h.f ??= [], done = () => { this.homes.set(p.name, { n: p.name, ...h }); this.sendYou(p); this.tellRoom(p.name); };
    if (m.a === 'put') { if (!has(FURN, m.k) || !num(m.x) || !num(m.z) || !num(m.r)) return; const F = FURN[m.k], no = furnProblem(h, m.k, m.x, m.z, m.r); if (no) return this.toast(p, no, 'bad'); if (m.buy) { if (p.gold < F.price) return this.toast(p, 'You cannot afford that.', 'bad'); p.gold -= F.price; } else if (!this.pay(p, F.cost)) return; L.push({ k: m.k, x: r2(m.x), z: r2(m.z), r: r2(m.r) }); return done(); }
    const o = Number.isInteger(m.i) && L[m.i]; if (!o) return; if (m.a === 'shift') { if (!num(m.x) || !num(m.z) || !num(m.r)) return; const no = furnProblem(h, o.k, m.x, m.z, m.r, m.i); if (no) return this.toast(p, no, 'bad'); Object.assign(o, { x: r2(m.x), z: r2(m.z), r: r2(m.r) }); return done(); }
    if (m.a === 'sell') { L.splice(m.i, 1); const g = Math.floor(FURN[o.k].price / 2); p.gold += g; this.toast(p, `Sold for ${g} gold.`); return done(); }
  },
  on_use2(p, m) {
    if (p.dead || !p.in || this.now - (p.use2 ?? -9) < 2) return; p.use2 = this.now; const u = m.u; if (!this.has(p, u)) return;
    if (u === 'sleep') { p.hp = p.maxHp; p.sap = p.S.sapMax; p.stam = p.S.stamMax; p.buffs.rested = this.now + 900; this.toast(p, 'You wake well rested: 10% more experience for 15 minutes.', 'good'); p.ev.push({ e: 'sleep' }); this.did(p, 'sit'); }
    if (u === 'bath') { p.food = Math.max(p.food, 80); this.heal(p, p.maxHp * 0.5, p); this.toast(p, 'Clean, warm and much better.', 'good'); }
  },

  // ---- love
  hearts(p, id) { return p.love[id] ?? 0; },
  on_love(p, m) {
    if (p.dead) return; const npc = typeof m.id === 'string' && !this.players.has(m.id) ? (q => courtable(q) ? q : null)(this.dear(p, m.id)) : null, id = npc?.id;
    if (m.a === 'gift' && npc) {
      const at = p.giftAt ??= {}, w = (at[id] ?? -999) + GIFT_WAIT - this.now; if (w > 0) return this.toast(p, `${npc.name} is still enjoying your last gift. Come back in ${Math.ceil(w / 60)} min.`); if (!has(ITEMS, m.k) || !this.count(p, m.k) || !['food', 'mat'].includes(ITEMS[m.k].cat)) return;
      const fav = m.k === npc.likes; this.take(p, m.k, 1); at[id] = this.now; p.love[id] = Math.min(HEARTS, this.hearts(p, id) + (fav ? 2 : 1)); this.toast(p, fav ? `${npc.name} loves it! ${p.love[id]}/${HEARTS} hearts` : `${npc.name} smiles. ${p.love[id]}/${HEARTS} hearts`, 'good'); this.ev(npc, { e: 'heart', x: npc.x, z: npc.z, n: fav ? 14 : 7 }); return this.sendYou(p);
    }
    if (m.a === 'marry' && npc) { if (p.spouse) return this.toast(p, 'You are already married.', 'bad'); if (this.hearts(p, id) < HEARTS) return this.toast(p, 'Not yet. Get to know each other first.', 'bad'); if (!this.take(p, 'vow', 1)) return this.toast(p, 'You need a Promise Ring. Mother Alba at the chapel has them.', 'bad'); p.spouse = { npc: id, n: npc.name }; return this.wedding(p, null, npc.name); }
    if (m.a === 'ring') { if (!this.near(p, 'wed')) return; const c = ITEMS.vow.price; if (p.gold < c) return this.toast(p, 'You cannot afford that.', 'bad'); if (!this.room1(p)) return; p.gold -= c; this.add(p, 'vow', 1); this.toast(p, 'A Promise Ring. Good luck!', 'good'); return this.sendYou(p); }
    const q = typeof m.id === 'string' && this.players.get(m.id);
    if (m.a === 'flower' && q && q !== p && q.rg === p.rg && dist(p, q) < 8) { if (this.now - (p.flowerAt ?? -99) < 30) return this.toast(p, 'Give them a moment to enjoy the last one.'); if (!this.take(p, 'herb', 1)) return this.toast(p, 'You need Glowing Herbs to make a bouquet.', 'bad'); p.flowerAt = this.now; p.love[q.name] = this.hearts(p, q.name) + 1; q.love[p.name] = this.hearts(q, p.name) + 1; this.ev(q, { e: 'heart', x: q.x, z: q.z, n: 10 }); this.toast(q, `${p.name} gives you flowers.`, 'good'); this.toast(p, `Flowers for ${q.name}.`, 'good'); this.sendYou(p); return this.sendYou(q); }
    if (m.a === 'propose' && q && q !== p) { if (p.spouse || q.spouse) return this.toast(p, p.spouse ? 'You are already married.' : `${q.name} is already married.`, 'bad'); if (!this.near(p, 'wed') || !this.near(q, 'wed')) return this.toast(p, 'Stand together beside Mother Alba at the chapel in Petalhaven.', 'bad'); if (this.hearts(p, q.name) < 3) return this.toast(p, 'Give each other flowers at least three times first.', 'bad'); if (!this.count(p, 'vow')) return this.toast(p, 'You need a Promise Ring. Mother Alba has them.', 'bad'); q.asked = { by: p.id, until: this.now + 60 }; q.send({ t: 'ask', from: p.name }); return this.toast(p, `You kneel before ${q.name}…`, 'quest'); }
    if (m.a === 'yes' || m.a === 'no') { const a = p.asked, o = a && a.until > this.now && this.players.get(a.by); p.asked = null; if (!o) return this.toast(p, 'The moment has passed.', 'bad'); if (m.a === 'no') return this.toast(o, `${p.name} is not ready.`, 'bad'); if (o.spouse || p.spouse || !this.near(o, 'wed') || !this.near(p, 'wed') || !this.take(o, 'vow', 1)) return; o.spouse = { n: p.name }; p.spouse = { n: o.name }; return this.wedding(o, p, p.name); }
    if (m.a === 'part') { if (!p.spouse || !this.near(p, 'wed')) return; if (p.gold < 200) return this.toast(p, 'That takes 200 gold and a long walk.', 'bad'); p.gold -= 200; const o = !p.spouse.npc && this.byName(p.spouse.n); if (p.spouse.npc) p.love[p.spouse.npc] = 4; p.spouse = null; if (o?.spouse?.n === p.name) { o.spouse = null; this.toast(o, `${p.name} has ended your marriage.`, 'bad'); this.sendYou(o); this.save(o); } this.toast(p, 'You go your separate ways.'); this.save(p); return this.sendYou(p); }
    if (m.a === 'call') { const o = p.spouse && !p.spouse.npc && this.byName(p.spouse.n); if (!o) return this.toast(p, 'Your partner is not here.', 'bad'); if (o.dead || o.in || p.in || p.ride || this.now - p.combat < 5) return this.toast(p, 'Not right now.', 'bad'); const w = (p.callAt ?? -999) + 180 - this.now; if (w > 0) return this.toast(p, `Again in ${Math.ceil(w)} seconds.`); if (!p.seen.includes(o.rg)) return this.toast(p, 'They are somewhere you have never been.', 'bad'); p.callAt = this.now; this.moveTo(p, o.x, o.z); this.ev(o, { e: 'heart', x: o.x, z: o.z, n: 12 }); }
  },
  wedding(p, q, name) {
    const w = region('haven').npcs.find(n => n.svc === 'wed'); for (const o of [p, q]) if (o) { this.add(o, 'o_wedding', 1); if (!(o.wear.cos === 'wedding')) this.on_wear(o, { k: 'o_wedding' }); this.sendYou(o); this.save(o); }
    if (!q) this.moveTo(p, w.x + Math.sin(w.r) * 2.4, w.z + Math.cos(w.r) * 2.4); this.delay(q ? 0.3 : 4, () => this.ev(w, { e: 'wed', x: w.x, z: w.z, a: p.name, b: name })); this.all({ t: 'chat', ch: 'sys', m: `${p.name} and ${name} are married! ♥` });
  },
  /** Married players are stronger when they are together. */
  bonded(p) { const o = p.spouse && !p.spouse.npc && this.byName(p.spouse.n); return !!o && o.rg === p.rg && dist(o, p) < 40; },
  /** A marriage only stands while both people say so. */
  checkVows(p) { if (!p.spouse || p.spouse.npc) return; const on = this.byName(p.spouse.n); let c = on; if (!c) for (const r of Object.values(this.store?.data ?? {})) { c = (r.chars ?? []).find(x => x.name === p.spouse.n) ?? c; } if (!c || c.spouse?.n !== p.name) p.spouse = null; },

  // ---- the cemetery and the training yard
  graveList() { return this.fallen ??= OLD.map(([n, by]) => ({ n, by, f: 0 })); },
  bury(p, by) { const L = this.graveList(), i = L.findIndex(g => g.n === p.name); if (i >= 0) L.splice(i, 1); L.unshift({ n: p.name, by, f: 0 }); L.length = 12; this.toRegion('haven', { t: 'graves', g: L }); },
  on_grave(p, m) {
    const R = region(p.rg), g = Number.isInteger(m.i) && R.graves?.[m.i], G = this.graveList()[m.i]; if (!g || !G || p.dead || dist(g, p) > 5) return; if (!this.take(p, 'herb', 1)) return this.toast(p, 'Bring a Glowing Herb to lay here.', 'bad'); G.f++; this.toRegion('haven', { t: 'graves', g: this.graveList() });
    this.ev(g, { e: 'heart', x: g.x, z: g.z, n: 6 }); if ((p.buffs.blessed ?? 0) < this.now + 60) { p.buffs.blessed = this.now + 300; p.buffs.ward = Math.max(p.buffs.ward ?? 0, this.now + 300); this.toast(p, `${G.n} rests easier. You take 20% less damage for five minutes.`, 'good'); } this.sendYou(p);
  },
  drill(p, n) { const d = p.drill && this.now - p.drill.last < 4 ? p.drill : p.drill = { t: this.now, n: 0, hits: 0, said: 0 }; d.n += n; d.hits++; d.last = this.now; this.did(p, 'train'); if (this.now - d.said > 1 && this.now - d.t > 1.5) { d.said = this.now; p.ev.push({ e: 'drill', n: Math.round(d.n / (this.now - d.t)) }); } if (p.level < 8 && d.hits % 10 === 0) this.addXp(p, 4 + p.level * 2); },
};
