// Authoritative simulation: health, damage, cooldowns, AI, loot, quests, parties.
// Clients only report movement (speed-checked) and intentions.
import { WORLD, NODES, NPCS, SPAWN, region, regionAt, groundHeight, islandAt, blocked, pondAt } from '../shared/world.js';
import { MOBS, SKY_TOP, QUESTS, MAX_LEVEL, xpNeed, statsOf, rollItem, questById, offerOf, MAX_QUESTS, GLIDE_SPEED, RUN_SPEED, SPRINT, ROLL_COST, GATHER, ITEMS, HUNGER_SECONDS, GALLOP, HORSE_SPEED, CART_SPEED, TAME_COST, SEATS, skillsOf, rank, ranked, cooldownOf, softened, mobHp, mobAtk, mobXp, mobGold, mobPer, cleanLook, DEFAULT_LOOK, flyOf, ROOM_Y, weaponKind, MOUNT } from '../shared/data.js';
import { Bag, migrate, pub } from './bag.js';
import { Homes, STARTER } from './homes.js';
import { Thrills } from './thrills.js';
import { Life, SIT, LIE, SWIM } from './life.js';
import { Company } from './company.js';
import { personById } from '../shared/people.js';

const RES = { t: 'trees', r: 'rocks', b: 'bushes' };
const REACH = { t: o => 0.42 * o.s + 2.8, r: o => o.s * 0.85 + 2.8, b: () => 3.4 };
const VIEW = 110, TICK = 0.05;
const rand = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const r2 = v => Math.round(v * 100) / 100;
const num = v => typeof v === 'number' && Number.isFinite(v);
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export class Game {
  constructor(store, { calm = false } = {}) {
    this.calm = calm; this.rifts = new Map(); this.riftAt = new Map();
    this.store = store; this.players = new Map(); this.mobs = new Map(); this.projs = []; this.delayed = []; this.zones = [];
    this.res = Object.fromEntries(WORLD.map(R => [R.id, { t: new Map(), r: new Map(), b: new Map() }])); this.fires = []; this.drops = new Map();
    this.nodes = NODES.map(d => ({ ...d, until: 0 })); this.node = new Map(this.nodes.map(n => [n.id, n])); this.now = 0; this.nid = 1; this.loadHomes(); this.ticks = 0; this.awake = new Set();
    for (const R of WORLD) { for (const s of R.spawns) for (let i = 0; i < s.n; i++) this.spawnMob(s.kind, s, false, R.id); for (const s of R.guards) this.spawnMob(s.kind, s, false, R.id); for (const d of R.dummies ?? []) this.spawnMob('dummy', { x: d.x, z: d.z, r: 0, lv: [1, 1], f: d.f }, false, R.id); for (const [k, l] of Object.entries(R.lairs)) { const m = this.spawnMob(k, { x: l.x, z: l.z, r: 0, lv: [1, 1] }, false, R.id); if (k === 'boss') this.boss = m; if (k === 'treant') this.treant = m; } }
  }
  id(p) { return p + (this.nid++).toString(36); }
  infoOf(p) { return info(p); }
  /** People at a keyboard, as opposed to those who travel with them. */
  humans() { return [...this.players.values()].filter(p => !p.bot); }

  // ---- players ----------------------------------------------------------
  newChar(cls, look) { return migrate({ cls, look: typeof look === 'object' ? cleanLook(look) : cleanLook({ ...DEFAULT_LOOK, hue: look }), level: 1, xp: 0, gold: 15, potions: 3, x: SPAWN.x, z: SPAWN.z }, p => this.id(p)); }
  join(name, char, send, live) {
    const c = migrate(structuredClone(char), p => this.id(p)), ok = islandAt(c.x, c.z) && !blocked(c.x, c.z), at = ok ? c : SPAWN;
    const p = { ...c, mount: 0, ride: null, seat: 0, chopAt: -9, useAt: {}, id: this.id('p'), name, send, x: at.x, z: at.z, y: groundHeight(at.x, at.z), r: 0, a: 0, sap: 100, stam: 100, cds: {}, buffs: {}, invuln: 0, dodgeAt: -9, tokens: 12, lastMove: this.now, combat: -99, dead: false, party: null, invite: null, ev: [], live, loadUntil: live ? this.now + 25 : 0, in: null }; p.wear = { ...p.wear }; if (p.wear.tint && p.wear.fly && !p.wear.dye) p.wear.dye = { [p.wear.fly]: p.wear.tint }; p.love = { ...p.love }; p.steps = [...(p.steps ?? [])]; p.spouse ??= null; this.checkVows(p);
    p.rg = regionAt(p.x, p.z).id; for (const k of ['verdant', 'frost', 'isle', p.rg]) if (!p.seen.includes(k)) p.seen.push(k); if (p.house) p.house.f ??= STARTER(); if (p.house) this.homes.set(name, { n: name, ...p.house });
    this.recalc(p); p.hp = p.maxHp; p.sap = p.S.sapMax; p.stam = p.S.stamMax;
    this.players.set(p.id, p);
    send({ t: 'welcome', id: p.id, roster: [...this.players.values()].map(info) });
    if (p.horse && !region(p.rg).under) p.steed = this.beside(p); this.sendYou(p); this.sendRegion(p); if (p.steed) for (const q of this.players.values()) if (q !== p && q.rg === p.rg) q.send(this.steedOf(p));
    this.all({ t: 'join', p: info(p) }, p); this.all({ t: 'chat', ch: 'sys', m: `${name} has arrived on the Reach.` });
    p.crew = []; p.carry = null; for (const id of [...new Set(Array.isArray(p.band) ? p.band : [])].slice(0, 3)) { const q = personById(id); if (q && !q.kid && ![...this.players.values()].some(o => o.folk === id)) this.muster(p, q); }
    return p;
  }
  /** Tells a player which region to load and what has changed in it. */
  sendRegion(p) { p.send({ t: 'region', id: p.rg, x: r2(p.x), y: r2(p.y), z: r2(p.z), nodes: this.nodes.filter(n => n.rg === p.rg && n.until > this.now).map(n => n.id), res: Object.fromEntries(Object.entries(this.res[p.rg]).map(([k, m]) => [k, [...m].filter(([, v]) => v.until).map(([i]) => i)])), fires: this.fires.filter(f => f.rg === p.rg).map(f => ({ id: f.id, x: f.x, z: f.z })), drops: [...this.drops.values()].filter(d => d.rg === p.rg).map(pub), rift: this.riftOf(p.rg), graves: p.rg === 'haven' ? this.graveList() : undefined, homes: this.homesIn(p.rg), steeds: [...this.players.values()].filter(q => q.rg === p.rg && q.steed).map(q => this.steedOf(q)) }); }
  toRegion(rg, o) { for (const p of this.players.values()) if (p.rg === rg) p.send(o); }
  /** Shows a sign of magic at someone, once they can be seen again. */
  sign(p, k) { if (p.loadUntil > this.now) p.arrive = k; else this.ev(p, { e: 'sign', id: p.id, k }); }
  on_ready(p) { p.loadUntil = 0; if (p.arrive) { const k = p.arrive; p.arrive = null; this.sign(p, k); } p.invuln = Math.max(p.invuln, this.now + 2); p.tokens = 16; p.lastMove = this.now; }
  /** Puts a player somewhere else, loading the region if it is a different one. Carriage passengers come along. */
  moveTo(p, x, z) {
    if (p.in) { p.in = null; p.send({ t: 'inside', h: null }); } const R = regionAt(x, z), crew = p.mount === 2 ? [...this.players.values()].filter(q => q.ride === p.id) : [];
    p.x = x; p.z = z; p.y = groundHeight(x, z); p.tokens = 16; p.lastMove = this.now; if (R.id === p.rg) return this.pos(p);
    for (const m of this.mobs.values()) m.hate.delete(p.id); this.unpark(p); p.rg = R.id; if (R.under) { p.mount = 0; } if (p.horse && !p.mount && !p.ride && !R.under) p.steed = this.beside(p); if (p.live) p.loadUntil = this.now + 25; p.combat = -99;
    if (!p.seen.includes(R.id)) { p.seen.push(R.id); this.addXp(p, R.type === 'cave' ? 20 : 60 + p.level * 10); this.toast(p, `Discovered ${R.name}!`, 'quest'); } this.sendRegion(p); this.sendYou(p); if (p.steed) for (const q of this.players.values()) if (q !== p && q.rg === p.rg) q.send(this.steedOf(p));
    for (const q of crew) { q.ride = R.under ? null : p.id; this.moveTo(q, x, z); }
  }
  on_gate(p, m) {
    const R = region(p.rg), g = Number.isInteger(m.i) && R.gates[m.i]; if (!g || p.dead || p.ride || dist(g, p) > 6) return; if (this.now - p.combat < 2) return this.toast(p, 'Not in the middle of a fight!', 'bad');
    const T = region(g.to), b = T.gates.find(q => q.to === R.id), at = b ? b.out : T.spawn; this.moveTo(p, at.x, at.z);
  }
  leave(p) {
    if (!this.players.has(p.id)) return;
    this.leaveParty(p); this.save(p); if (p.carry) this.setDown(p); this.disband(p); this.players.delete(p.id);
    for (const m of this.mobs.values()) m.hate.delete(p.id);
    this.toRegion(p.rg, { t: 'steed', id: p.id }); this.all({ t: 'leave', id: p.id });
  }
  save(p) {
    if (p.bot) return; p.band = this.mates(p).map(b => b.folk); const o = {}; for (const k of ['v', 'cls', 'look', 'level', 'xp', 'gold', 'inv', 'equip', 'quests', 'track', 'done', 'horse', 'cart', 'attr', 'ranks', 'job', 'seen', 'unlocks', 'home', 'store', 'bank', 'house', 'wear', 'love', 'steps', 'spouse', 'stable', 'heel', 'band']) o[k] = p[k];
    this.store.put(p.name, { ...o, food: Math.round(p.food), x: r2(p.x), z: r2(p.z) });
  }
  saveAll() { for (const p of this.players.values()) this.save(p); this.store.flush(); }
  recalc(p) { const s = p.S = statsOf(p); p.maxHp = s.maxHp; p.atk = s.atk; p.crit = s.crit; p.hp = Math.min(p.hp ?? s.maxHp, s.maxHp); p.sap = Math.min(p.sap ?? 0, s.sapMax); p.stam = Math.min(p.stam ?? 0, s.stamMax); }
  sendYou(p) {
    if (p.bot) return;
    const o = {}; for (const k of ['cls', 'level', 'xp', 'gold', 'inv', 'equip', 'quests', 'track', 'done', 'maxHp', 'crit', 'horse', 'cart', 'attr', 'ranks', 'job', 'seen', 'unlocks', 'home', 'store', 'bank', 'look', 'rg', 'house', 'wear', 'love', 'steps', 'spouse', 'stable', 'heel']) o[k] = p[k];
    const mats = {}; for (const i of p.inv) if (i?.k) mats[i.k] = (mats[i.k] ?? 0) + i.n;
    p.send({ t: 'you', y: { ...o, need: xpNeed(p.level), atk: Math.round(p.atk), potions: mats.potion ?? 0, mats, weight: this.weight(p) } });
  }
  showLook(p) { this.all({ t: 'look', p: info(p) }); }
  pos(p) { p.send({ t: 'pos', x: p.x, y: p.y, z: p.z }); }
  toast(p, m, k = 'info') { p.send({ t: 'toast', m, k }); }
  all(o, except) { for (const p of this.players.values()) if (p !== except) p.send(o); }
  /** Queue an event for everyone close enough to see it; flushed with the next snapshot. */
  ev(at, e) { for (const p of this.players.values()) if (dist(p, at) < VIEW) p.ev.push(e); }

  handle(p, m) {
    const f = this['on_' + m.t];
    if (typeof m.t === 'string' && f) f.call(this, p, m);
  }
  on_m(p, m) {
    if (p.dead || p.ride || p.loadUntil > this.now || !num(m.x) || !num(m.y) || !num(m.z) || !num(m.r)) return;
    if (p.in) return this.roomMove(p, m);
    p.tokens = Math.min(16, p.tokens + (this.now - p.lastMove) * Math.max(m.a & 2 ? flyOf(p).speed : GLIDE_SPEED, RUN_SPEED * SPRINT, [0, HORSE_SPEED, CART_SPEED][p.mount] * GALLOP) * p.S.speed * 1.2); p.lastMove = this.now;
    const d = Math.hypot(m.x - p.x, m.z - p.z);
    if (d > p.tokens + 0.5 || m.y > SKY_TOP + 8 || regionAt(m.x, m.z)?.id !== p.rg || blocked(m.x, m.z)) { this.pos(p); return; }
    p.tokens -= d; p.x = m.x; p.y = m.y; p.z = m.z; p.r = m.r; p.a = m.a & 127; if (p.a & (SIT | LIE)) this.did(p, 'sit'); if (p.a & SWIM) this.did(p, 'swim'); if (p.a & 2 && p.y - groundHeight(p.x, p.z) > 2.5) this.did(p, 'fly'); if (p.rg === 'haven' && p.y > 58) { const s = region('haven').summit; if (dist(s, p) < 12 && !(p.a & 3)) this.did(p, 'climb'); }
    if (p.y < region(p.rg).voidY) this.fell(p);
  }
  fell(p) {
    // Return to the island we are nearest to, a little bruised.
    const q = region(p.rg).safe.filter(s => islandAt(s.x, s.z)).sort((a, b) => dist(a, p) - dist(b, p))[0];
    p.x = q.x; p.z = q.z; p.y = groundHeight(q.x, q.z) + 7; p.tokens = 16; this.pos(p);
    p.hp = Math.max(1, p.hp - Math.round(p.maxHp * 0.15)); this.toast(p, 'A kind wind carries you back.');
  }
  on_dodge(p) {
    if (p.dead || p.ride || p.mount || this.now - p.dodgeAt < 0.95 || p.stam < ROLL_COST) return; p.stam -= ROLL_COST;
    p.dodgeAt = this.now; p.invuln = this.now + 0.42; p.tokens = Math.min(16, p.tokens + 7); this.ev(p, { e: 'dodge', id: p.id });
  }
  on_respawn(p, m) {
    if (!p.dead) return;
    if (m?.leaf) { if (!this.count(p, 'evergold')) return; this.take(p, 'evergold', 1); p.dead = false; p.food = Math.max(p.food, 50); p.hp = Math.round(p.maxHp * 0.6); p.sap = p.S.sapMax; p.stam = p.S.stamMax; p.invuln = this.now + 4; this.sign(p, 'revive'); this.toast(p, 'The golden leaf crumbles, and you stand up again.', 'good'); return this.sendYou(p); }
    p.dead = false; p.food = Math.max(p.food, 50); p.hp = Math.round(p.maxHp * 0.7); p.sap = p.S.sapMax; p.stam = p.S.stamMax; p.invuln = this.now + 2; const R = region(p.rg), T = R.type === 'cave' ? region(R.parent) : R; this.moveTo(p, T.spawn.x, T.spawn.z); this.sign(p, 'revive');
  }
  on_chat(p, m) {
    let s = String(m.m ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 160); if (!s) return;
    if (this.now - (p.chatAt ?? -9) < 0.6) return; p.chatAt = this.now;
    const [c, ...rest] = s.split(' '), arg = rest.join(' ').trim();
    if (c === '/invite') return this.on_party(p, { a: 'invite', name: arg });
    if (c === '/leave') return this.on_party(p, { a: 'leave' });
    if (c === '/who') return p.send({ t: 'chat', ch: 'sys', m: `Online (${this.humans().length}): ` + this.humans().slice(0, 40).map(q => `${q.name} ${q.level}`).join(', ') });
    if (c === '/w') {
      const q = this.byName(rest[0]); if (!q) return this.toast(p, 'No one by that name is online.', 'bad');
      const o = { t: 'chat', ch: 'whisper', from: p.name, to: q.name, m: rest.slice(1).join(' ') }; q.send(o); if (q !== p) p.send(o); return;
    }
    if (c === '/p') { if (!p.party && !this.mates(p).length) return this.toast(p, 'You are not in a party.', 'bad'); for (const q of p.party?.m ?? [p]) q.send({ t: 'chat', ch: 'party', from: p.name, id: p.id, m: arg }); return this.answer(p, arg, this.mates(p)[0]?.folk); }
    if (c === '/sit' || c === '/lie') return; if (c[0] === '/') return p.send({ t: 'chat', ch: 'sys', m: 'Commands: /invite name, /leave, /p message, /w name message, /who' });
    this.all({ t: 'chat', ch: 'all', from: p.name, id: p.id, m: s }); this.answer(p, s, typeof m.near === 'string' ? m.near : null);
  }
  byName(n) { n = String(n ?? '').toLowerCase(); return this.humans().find(q => q.name.toLowerCase() === n); }

  // ---- parties ------------------------------------------------------------
  on_party(p, m) {
    if (m.a === 'invite') {
      const q = this.byName(m.name);
      if (!q || q === p) return this.toast(p, 'No one by that name is online.', 'bad');
      if (q.party) return this.toast(p, `${q.name} is already in a party.`, 'bad');
      if (p.party && p.party.m.length >= 5) return this.toast(p, 'Your party is full.', 'bad');
      q.invite = { from: p.id, until: this.now + 45 }; q.send({ t: 'invite', from: p.name }); this.toast(p, `Invited ${q.name}.`);
    } else if (m.a === 'accept') {
      const q = p.invite && p.invite.until > this.now && this.players.get(p.invite.from); p.invite = null;
      if (!q || p.party) return this.toast(p, 'That invitation has expired.', 'bad');
      if (!q.party) q.party = { m: [q] };
      if (q.party.m.length >= 5) return this.toast(p, 'That party is full.', 'bad');
      p.party = q.party; p.party.m.push(p); for (const x of p.party.m) this.toast(x, `${p.name} joined the party.`); this.partySync(p.party);
    } else if (m.a === 'decline') p.invite = null;
    else if (m.a === 'leave') this.leaveParty(p);
  }
  leaveParty(p) {
    const g = p.party; if (!g) return;
    p.party = null; g.m = g.m.filter(x => x !== p); this.bandSync(p);
    for (const x of g.m) this.toast(x, `${p.name} left the party.`);
    if (g.m.length < 2) { for (const x of g.m) { x.party = null; this.bandSync(x); } } else this.partySync(g);
  }
  partySync(g) { const m = this.partyRow(g.m); for (const q of g.m) q.send({ t: 'party', m }); }

  // ---- town ------------------------------------------------------------------
  at(p, id) { const n = NPCS.find(n => n.id === id); return n && dist(n, p) < 6 ? n : null; }
  on_quest(p, m) {
    const done = q => { const D = questById(q.id, p.level); return D && q.n >= D.n && this.at(p, D.by); };
    if (m.a === 'accept') {
      const n = NPCS.find(n => ['quest', 'elder', 'bounty'].includes(n.svc) && dist(n, p) < 6 && offerOf(p, n)?.id === m.id), q = n && offerOf(p, n); if (!q) return;
      if (q.min > p.level) return this.toast(p, `Come back at level ${q.min}.`, 'bad'); if (p.quests.length >= MAX_QUESTS) return this.toast(p, 'You have too many quests already.', 'bad');
      p.quests.push({ id: q.id, n: 0 }); p.track = q.id; this.sendYou(p);
    } else if (m.a === 'drop') { const i = typeof m.id === 'string' ? p.quests.findIndex(q => q.id === m.id) : 0; if (i < 0) return; p.quests.splice(i, 1); if (!p.quests.some(q => q.id === p.track)) p.track = p.quests[0]?.id ?? null; this.sendYou(p); }
    else if (m.a === 'track') { if (p.quests.some(q => q.id === m.id)) { p.track = m.id; this.sendYou(p); } }
    else if (m.a === 'turnin') {
      const s = p.quests.find(q => (m.id === undefined || q.id === m.id) && done(q)); if (!s) return; const q = questById(s.id, p.level);
      p.quests = p.quests.filter(x => x !== s); p.track = p.quests[0]?.id ?? null; if (!q.bounty) p.done.push(q.id); p.gold += q.gold;
      this.give(p, rollItem('', p.level, p.cls, { slot: q.item, min: q.rare ? 3 : 1 })); if (q.rare) this.add(p, 'crystal', 2);
      this.toast(p, `Quest complete: ${q.name}  +${q.gold} gold`, 'good'); p.ev.push({ e: 'quest' }); this.addXp(p, q.xp);
    }
  }
  progress(p, type, target) { if (type === 'kill') { p.slain = (p.slain ?? 0) + 1; if (p.slain >= 3) this.did(p, 'kill'); } for (const s of p.quests) { const q = questById(s.id, p.level); if (q && q.type === type && q.target === target && s.n < q.n) { s.n++; this.toast(p, `${q.name}: ${s.n}/${q.n}`, 'quest'); } } }
  /** Glowing flowers and treasure chests. */
  on_gather(p, m) {
    const n = typeof m.id === 'string' && this.node.get(m.id);
    if (!n || p.dead || n.until > this.now || n.rg !== p.rg || dist(n, p) > 4.5) return;
    n.until = this.now + (n.chest ? 300 : 25); this.toRegion(n.rg, { t: 'node', id: n.id, on: 0 });
    if (n.chest) { const lv = Math.min(p.level + 2, +region(n.rg).lv.split('–')[1]); this.give(p, rollItem('', lv, p.cls, { min: 1, luck: 0.12 + p.S.luck })); this.add(p, 'crystal', 1 + Math.floor(Math.random() * 2)); p.gold += lv * 6; this.toast(p, `Treasure! +${lv * 6} gold`, 'good'); this.addXp(p, lv * 6); return; }
    this.progress(p, 'gather', n.rg === 'dawn' ? 'dewbloom' : 'herb:' + n.rg); this.add(p, 'herb', 1); p.gold += 1; this.addXp(p, 5 + (n.rg === 'dawn' ? 0 : p.level));
  }
  addXp(p, n) {
    n *= ((p.buffs?.rested ?? 0) > this.now ? 1.1 : 1) * (this.bonded(p) ? 1.1 : 1);
    if (p.level < MAX_LEVEL) {
      p.xp += Math.round(n); p.ev.push({ e: 'xp', n: Math.round(n) }); let up = false;
      while (p.level < MAX_LEVEL && p.xp >= xpNeed(p.level)) { p.xp -= xpNeed(p.level); p.level++; up = true; }
      if (up) this.unlock(p, 'level', p.level);
      if (up) { this.recalc(p); p.hp = p.maxHp; p.sap = p.S.sapMax; this.ev(p, { e: 'level', id: p.id, l: p.level }); }
    }
    this.sendYou(p);
  }

  // ---- survival ----------------------------------------------------------------
  /** Chop a tree, mine a rock or pick a bush. */
  on_chop(p, m) {
    if (typeof m.k !== 'string' || !Object.hasOwn(RES, m.k) || !Number.isInteger(m.i)) return;
    const o = region(p.rg)[RES[m.k]][m.i], G = GATHER[m.k]; if (!o || p.dead || p.mount || p.ride || this.now - p.chopAt < 0.42 || dist(o, p) > REACH[m.k](o)) return;
    const map = this.res[p.rg][m.k], st = map.get(m.i) ?? { n: 0, until: 0 }; if (st.until) return;
    p.chopAt = this.now; if (m.k !== 'b') this.did(p, 'chop'); st.n++; st.last = this.now; map.set(m.i, st); if (G.each) this.add(p, G.mat, G.each); this.ev(o, { e: 'chop', id: p.id, k: m.k, i: m.i });
    if (st.n >= G.hits) {
      st.until = this.now + G.regrow; this.add(p, G.mat, G.bonus); this.toRegion(p.rg, { t: 'res', k: m.k, i: m.i, on: 0, d: r2(Math.atan2(o.x - p.x, o.z - p.z)) });
      if (m.k === 'r') { if (Math.random() < 0.55) { const n = 1 + Math.floor(Math.random() * 3); this.add(p, 'ore', n); this.toast(p, `Found ${n} iron ore.`); } if (Math.random() < 0.06 + p.S.luck) { this.add(p, 'crystal', 1); this.toast(p, 'A crystal, whole!', 'good'); } } this.addXp(p, G.xp);
    } else this.sendYou(p);
  }
  byFire(p) { return this.has(p, 'cook') || this.atHome(p) > 1 || this.fires.some(f => dist(f, p) < 6); }
  lightFire(p) {
    const x = p.x + Math.sin(p.r) * 1.8, z = p.z + Math.cos(p.r) * 1.8; if (!islandAt(x, z) || blocked(x, z) || p.mount || p.ride || region(p.rg).under) { this.toast(p, 'You cannot build a fire here.', 'bad'); return false; }
    for (const f of this.fires) if (f.by === p.id) f.until = 0; const f = { id: this.id('f'), rg: p.rg, x: r2(x), z: r2(z), until: this.now + 180, by: p.id }; this.fires.push(f); this.toRegion(p.rg, { t: 'fire', id: f.id, x: f.x, z: f.z, on: 1 }); return true;
  }
  on_eat(p) { const h = k => this.count(p, k) > 0, L = ['stew', 'bread', 'berry', 'feast'].filter(h); if (!L.length) return p.dead ? null : this.toast(p, 'Nothing to eat. Pick berries from a bush.', 'bad'); this.eat(p, p.food < 60 || p.hp < p.maxHp * 0.6 || !h('berry') ? L[0] : 'berry'); }
  eat(p, k) {
    if (p.dead || this.now - (p.ateAt ?? -9) < 1 || !this.count(p, k)) return; const D = ITEMS[k]; if (p.food > 95 && p.hp >= p.maxHp && !D.buff) return this.toast(p, 'You are full.');
    p.ateAt = this.now; this.take(p, k, 1); p.food = Math.min(100, p.food + D.food); if (D.buff) { p.buffs[D.buff] = this.now + D.dur; } this.heal(p, p.maxHp * D.heal, p); this.toast(p, `You eat: ${D.name}.`); this.sendYou(p);
  }
  on_tame(p, m) {
    const h = Number.isInteger(m.i) && region(p.rg).horses[m.i]; if (!h || p.dead || dist(h, p) > 5 || p.horse === m.i + 1) return;
    if (this.count(p, 'berry') < TAME_COST) return this.toast(p, `It looks hungry. Bring ${TAME_COST} berries.`, 'bad');
    this.take(p, 'berry', TAME_COST); this.dismount(p); p.horse = m.i + 1; this.own(p, p.horse); this.park(p); this.toast(p, 'The horse trusts you! Press R to ride.', 'good'); p.ev.push({ e: 'quest' }); this.sendYou(p);
  }
  own(p, n) { p.stable = [...new Set([...(p.stable ?? []), ...(p.horse ? [p.horse] : []), n])].sort(); }
  /** Buys a mount from a skipper, or changes to one you already own. */
  on_stable(p, m) {
    const D = Number.isInteger(m.n) && Object.hasOwn(MOUNT, m.n) && MOUNT[m.n], mine = D && (p.horse === m.n || p.stable?.includes(m.n)); if (!D || p.dead) return;
    if (!mine) { if (!D.price || !this.near(p, 'fly')) return; if (p.gold < D.price) return this.toast(p, 'You cannot afford that.', 'bad'); p.gold -= D.price; } else if (p.horse === m.n) return;
    if (this.now - p.combat < 3 && mine) return this.toast(p, 'Not in the middle of a fight!', 'bad'); this.dismount(p); this.own(p, m.n); p.horse = m.n; if (!p.in) this.park(p); this.toast(p, `${D.name} is ready. Press R to ride.`, 'good'); this.sendYou(p);
  }
  // A horse you step down from stays where you left it. Calling it from afar brings it at a gallop, and you ride as soon as it arrives.
  beside(p) { for (let i = 0; i < 16; i++) { const a = p.r + 1.57 + i * 0.785, d = i < 8 ? 3 : 4.5, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (islandAt(x, z) && !blocked(x, z) && Math.abs(groundHeight(x, z) - groundHeight(p.x, p.z)) < 1.5) return { x: r2(x), z: r2(z), r: r2(p.r) }; } return { x: r2(p.x), z: r2(p.z), r: r2(p.r) }; }
  steedOf(p) { const s = p.steed; return { t: 'steed', id: p.id, ...(s && { heel: p.heel === false ? 0 : 1, x: s.x, z: s.z, r: s.r, cart: s.cart ? 1 : 0, coat: p.horse, off: s.off ? 1 : 0 }) }; }
  park(p, s = this.beside(p)) { if (!p.horse || region(p.rg).under) return this.unpark(p); p.steed = s; this.toRegion(p.rg, this.steedOf(p)); }
  unpark(p) { if (!p.steed) return; p.steed = null; this.toRegion(p.rg, this.steedOf(p)); }
  dismount(p) { if (!p.mount) return; const cart = p.mount === 2; p.mount = 0; this.park(p, { x: r2(p.x), z: r2(p.z), r: r2(p.r), cart, off: true }); }
  /** v: 0 on foot, 1 horse, 2 horse and carriage */
  on_mount(p, m) {
    if (p.dead) return; if (p.ride) { this.hopOff(p); return; } if (region(p.rg).under && m.v) return this.toast(p, 'Your mount does not care for the sea floor.', 'bad'); if (m.v === 0 || m.v === p.mount) return this.dismount(p);
    if (m.v !== 1 && m.v !== 2) return; if (!p.horse) return this.toast(p, 'You have nothing to ride yet. Wild horses graze west of Dawnmeadow village, and the Wings and Wardrobes trader in every town sells other mounts.', 'bad');
    if (m.v === 2 && !p.cart) return this.toast(p, 'Build a carriage first (press B).', 'bad'); if (this.now - p.combat < 3) return this.toast(p, 'Not in the middle of a fight!', 'bad'); if (p.in) return this.toast(p, 'Your mount waits outside.', 'bad');
    const s = p.steed, d = s && p.heel === false ? dist(s, p) : 0; if (d > 7) { if (!s.at) this.park(p, { ...this.beside(p), cart: m.v === 2, at: this.now + Math.min(2.8, 0.5 + d / 18), v: m.v }); return; } p.mount = m.v; this.unpark(p);
  }
  on_ride(p, m) {
    const q = typeof m.id === 'string' && this.players.get(m.id); if (!q || q === p || p.dead || p.mount || p.ride || q.mount !== 2 || dist(p, q) > 8) return;
    const taken = [...this.players.values()].filter(x => x.ride === q.id).map(x => x.seat), seat = [...Array(SEATS).keys()].find(s => !taken.includes(s)); if (seat === undefined) return this.toast(p, 'That carriage is full.', 'bad'); p.ride = q.id; p.seat = seat;
  }
  /** Tells the mount to follow (v 1) or to stay where it stands (v 0). */
  on_heel(p, m) {
    if (!p.horse) return this.toast(p, 'You have no mount yet.', 'bad'); p.heel = !!m.v; const s = p.steed; if (s) { s.at = 0; s.off = false; if (!p.heel) { const x = +m.x, z = +m.z; Object.assign(s, Number.isFinite(x) && Number.isFinite(z) && dist(p, { x, z }) < 50 && islandAt(x, z) && !blocked(x, z) ? { x: r2(x), z: r2(z) } : this.beside(p)); } this.toRegion(p.rg, { ...this.steedOf(p), told: 1 }); }
    this.toast(p, p.heel ? 'Your mount follows you.' : 'Your mount stays here. Press R to call it.', 'good'); this.sendYou(p);
  }
  hopOff(p) { p.ride = null; const y = groundHeight(p.x, p.z); if (y > -50) p.y = y; p.tokens = 16; p.lastMove = this.now; this.pos(p); }
  survive(dt) {
    for (const [rg, K] of Object.entries(this.res)) for (const [k, map] of Object.entries(K)) for (const [i, s] of map) if (s.until ? s.until <= this.now : this.now - s.last > 30) { map.delete(i); if (s.until) this.toRegion(rg, { t: 'res', k, i, on: 1 }); }
    this.fires = this.fires.filter(f => { if (f.until > this.now) return true; this.toRegion(f.rg, { t: 'fire', id: f.id, on: 0 }); return false; });
    if (this.ticks % 5 === 0) this.sweep(); if (this.ticks % 20 === 0) for (const d of this.drops.values()) if (d.until <= this.now) { this.drops.delete(d.id); this.toRegion(d.rg, { t: 'undrop', id: d.id }); }
    for (const p of this.players.values()) {
      if (p.dead || p.loadUntil > this.now) continue; const q = p.ride && this.players.get(p.ride);
      if (p.ride) { if (!q || q.dead || q.mount !== 2) this.hopOff(p); else { p.x = q.x; p.y = q.y; p.z = q.z; } }
      if (p.steed?.at && p.steed.at <= this.now) { const s = p.steed; s.at = 0; if (!p.ride && !p.in && !p.mount && dist(s, p) < 14 && this.now - p.combat >= 3) { p.mount = s.v; this.unpark(p); } }
      p.food = Math.max(0, p.food - dt * 100 / HUNGER_SECONDS);
      if (this.ticks % 20 === 0) {
        if (this.byFire(p) && p.hp < p.maxHp) this.heal(p, p.maxHp * 0.03, p);
        const pool = pondAt(p.x, p.z); if (pool?.kind === 'lava' && p.y < pool.level + 0.6) this.hitPlayer(p, p.maxHp * 0.07);
        // hunger weakens, but never kills; food in the bag is eaten before it comes to that
        if (p.food <= 20) { const k = ['bread', 'berry', 'stew', 'feast'].find(k => this.count(p, k)); if (k) this.eat(p, k); }
        if (p.food <= 0 && p.hp > p.maxHp * 0.25 && Math.hypot(p.x - region(p.rg).spawn.x, p.z - region(p.rg).spawn.z) > 20) { if (this.ticks % 200 === 0) this.toast(p, 'You are starving! Press F to eat.', 'bad'); p.hp = Math.max(p.maxHp * 0.25, p.hp - Math.ceil(p.maxHp * 0.01)); }
      }
    }
  }

  // ---- combat ------------------------------------------------------------------
  on_s(p, m) {
    const i = m.i, base = Number.isInteger(i) && skillsOf(p)[i], rk = base ? rank(p, base) : 0, frenzy = (p.buffs.frenzy ?? 0) > this.now;
    if (!base || p.dead || p.in || p.ride || p.loadUntil > this.now || rk < 1 || !num(m.d) || (p.cds[i] ?? 0) > this.now + 0.06 || p.sap < base.cost) { if (base && base.cost) p.send({ t: 'cd', i, s: Math.max(0, (p.cds[i] ?? 0) - this.now) }); return; }
    const sk = ranked(base, rk), twice = (at, f) => { this.delay(at, () => f(o)); if (sk.echo) this.delay(at + 0.42, () => f({ p, sk: { ...sk, mult: sk.mult * sk.echo, stun: 0 } })); };
    this.dismount(p); p.cds[i] = this.now + cooldownOf(p.S, base, i, rk, frenzy); p.sap -= sk.cost; p.r = m.d; if (sk.taunt) p.buffs.guard = Math.max(p.buffs.guard ?? 0, this.now + 3);
    const tgt = typeof m.id === 'string' && this.mobs.get(m.id); let ax = p.x + Math.sin(m.d) * 7, az = p.z + Math.cos(m.d) * 7;
    if (num(m.x) && num(m.z)) { ax = m.x; az = m.z; } if (tgt && !tgt.dead) { ax = tgt.x; az = tgt.z; }
    const dd = Math.hypot(ax - p.x, az - p.z), R = sk.range ?? 0; if (R && dd > R) { ax = p.x + (ax - p.x) / dd * R; az = p.z + (az - p.z) / dd * R; }
    this.ev(p, { e: 'cast', id: p.id, s: sk.id, i, k: rk, d: r2(m.d), x: r2(ax), z: r2(az) });
    const o = { p, sk };
    if (sk.kind === 'cone') twice(0.14, q => this.hitArea(q, p, sk.range, x => angDiff(Math.atan2(x.x - p.x, x.z - p.z), m.d) < sk.arc / 2 + Math.atan2(MOBS[x.kind].rad, Math.max(0.6, dist(x, p)))));
    else if (sk.kind === 'nova') twice(0.18, q => this.hitArea(q, p, sk.radius));
    else if (sk.kind === 'blast') twice(sk.delay, q => this.hitArea(q, { x: ax, z: az }, sk.radius));
    else if (sk.kind === 'buff') p.buffs[sk.buff] = this.now + sk.dur;
    else if (sk.kind === 'mend') this.healArea(p, p, sk.radius, sk.heal);
    else if (sk.kind === 'zone') this.zones.push({ p, sk, x: ax, z: az, end: this.now + sk.dur + 0.01, next: this.now + 0.3 });
    else if (sk.kind === 'bolt') {
      const b = { id: this.id('b'), p, sk, x: p.x, z: p.z, d: m.d, tid: tgt && !tgt.dead && dist(tgt, p) < sk.range + 4 ? tgt.id : null, left: sk.range, speed: sk.speed };
      this.projs.push(b); this.ev(p, { e: 'proj', id: b.id, k: sk.id, x: r2(p.x), y: r2(p.y + 1.1), z: r2(p.z), d: r2(m.d), sp: sk.speed, tid: b.tid, r: sk.range });
    }
  }
  delay(s, f) { this.delayed.push({ at: this.now + s, f }); }
  hitArea(o, c, R, test) { for (const m of this.mobs.values()) if (!m.dead && dist(m, c) < R + MOBS[m.kind].rad && (!test || test(m))) this.hitMob(o, m); }
  /** Height above the ground at a point. Swimming up does not dodge anything. */
  lift(p, at) { return region(p.rg).under ? 0 : p.y - groundHeight(at.x, at.z); }
  healArea(src, c, R, k) { for (const q of this.players.values()) if (!q.dead && dist(q, c) < R) this.heal(q, q.maxHp * k * (1 + src.level * 0.01) * src.S.heal, src); }
  heal(q, n, src) {
    n = Math.min(Math.round(n), q.maxHp - q.hp); if (n <= 0) return; q.hp += n; this.ev(q, { e: 'heal', id: q.id, n });
    for (const m of this.mobs.values()) if (!m.dead && m.hate.has(q.id)) m.hate.set(src.id, (m.hate.get(src.id) ?? 0) + n * 0.3);
  }
  hitMob({ p, sk }, m) {
    if (m.state === 'home' || !this.players.has(p.id)) return;
    const crit = Math.random() * 100 < p.crit, on = b => (p.buffs[b] ?? 0) > this.now;
    const n = Math.max(1, Math.round(p.atk * sk.mult * rand(0.9, 1.1) * (crit ? p.S.critD / 100 : 1) * (on('power') ? 1.35 : 1) * (on('elixir') ? 1.2 : 1) * (on('frenzy') ? 1.2 : 1)));
    if (MOBS[m.kind].dummy) { this.ev(m, { e: 'dmg', id: m.id, n, c: crit ? 1 : 0, by: p.id }); return this.drill(p, n); }
    m.hp -= n; p.combat = this.now; if (p.bot) { const o = this.players.get(p.bot); if (o && dist(o, m) < 30) o.combat = Math.max(o.combat, this.now - 3); } m.hate.set(p.id, (m.hate.get(p.id) ?? 0) + n * (p.job === 'ironbark' ? 3 : p.cls === 'thornguard' ? 1.8 : 1)); if (sk.taunt) m.hate.set(p.id, Math.max(...m.hate.values()) * 1.3 + 50); m.hurt.add(p.bot ?? p.id);
    const leech = p.S.leech + (sk.leech ?? 0); if (leech && !p.dead && p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + Math.ceil(Math.min(n * leech / 100, p.maxHp * 0.06))); }
    if (Math.random() < 0.03) this.wear(p, ['weapon', 'gloves', 'ring'][Math.floor(Math.random() * 3)]);
    const per = mobPer(MOBS[m.kind], m.level), hp0 = mobHp(MOBS[m.kind], m.level); // the boss grows tougher with every challenger
    if (per && hp0 + per * (m.hurt.size - 1) > m.maxHp) { const max = hp0 + per * (m.hurt.size - 1); m.hp = Math.max(1, Math.round(m.hp * max / m.maxHp)); m.maxHp = max; }
    if (sk.stun && !MOBS[m.kind]?.boss) { m.stun = this.now + sk.stun; m.wind = null; }
    this.ev(m, { e: 'dmg', id: m.id, n, c: crit ? 1 : 0, by: p.id });
    if (m.hp <= 0) this.killMob(m);
    // Packs help each other a little.
    else if (!MOBS[m.kind]?.boss) for (const o of this.mobs.values()) if (o !== m && o.kind === m.kind && !o.dead && !o.hate.size && o.state !== 'home' && dist(o, m) < 5) o.hate.set(p.id, 1);
  }
  /** Gear slowly wears out; at zero it stops helping until a smith mends it. */
  wear(p, s) { const i = p.equip[s]; if (!i || i.dur <= 0) return; i.dur--; if (i.dur === 10) this.toast(p, `${i.name} is nearly worn out. See a blacksmith.`, 'bad'); if (i.dur === 0) { this.toast(p, `${i.name} is broken!`, 'bad'); this.recalc(p); this.sendYou(p); } }
  hitPlayer(p, n, by) {
    if (p.dead || p.in || p.loadUntil > this.now) return; if (p.invuln > this.now) { this.ev(p, { e: 'miss', id: p.id }); return; }
    const foe = by && this.mobs.get(by); if (foe && Math.random() * 100 < p.S.dodge) { this.ev(p, { e: 'miss', id: p.id }); return; }
    n = Math.max(1, Math.round(n * rand(0.9, 1.1) * softened(p.S.def, foe?.level ?? p.level) * ((p.buffs.ward ?? 0) > this.now ? 0.8 : 1) * ((p.buffs.guard ?? 0) > this.now ? 0.5 : 1)));
    p.hp -= n; p.combat = this.now; this.ev(p, { e: 'dmg', id: p.id, n, by }); if (Math.random() < 0.12) this.wear(p, ['armor', 'helmet', 'shield', 'boots', 'necklace', 'charm'][Math.floor(Math.random() * 6)]);
    if (foe && !foe.dead && p.S.thorns) this.hitMob({ p, sk: { mult: n * p.S.thorns / 100 / p.atk } }, foe);
    if (p.hp <= 0) { p.hp = 0; p.dead = true; this.dismount(p); p.ride = null; this.ev(p, { e: 'die', id: p.id }); if (!p.bot) this.bury(p, foe ? MOBS[foe.kind].name : 'the cruel world'); for (const m of this.mobs.values()) m.hate.delete(p.id); }
  }
  killMob(m) {
    if (m.rift) this.riftKill(m); m.hp = 0; m.dead = true; m.state = 'dead'; m.wind = null; const D = MOBS[m.kind]; m.respawn = this.now + (D.respawn ?? (m.s.elite ? 150 : rand(14, 22))); this.ev(m, { e: 'die', id: m.id });
    const who = new Set([...m.hurt].map(id => this.players.get(id)).filter(p => p && dist(p, m) < VIEW));
    for (const p of [...who]) for (const q of p.party?.m ?? []) if (!q.dead && dist(q, m) < 55) who.add(q);
    const share = MOBS[m.kind]?.boss ? 1 : [1, 1, 0.75, 0.62, 0.55, 0.5][Math.min(5, who.size)];
    for (const p of who) {
      const gap = p.level - m.level, k = gap > 4 ? 0.3 : 1;
      p.gold += Math.round(rand(...mobGold(D, m.level)) * (m.elite ? 4 : 1)); if (m.elite) { this.spill(p, m, rollItem('', m.level, p.cls, { min: 1, luck: 0.06 + p.S.luck })); this.spill(p, m, { k: 'essence', n: 2 }); } this.progress(p, 'kill', m.kind); const luck = p.S.luck;
      if (MOBS[m.kind]?.boss) { const lv = Math.max(p.level, m.level - 2); this.give(p, rollItem('', lv, p.cls, D.loot)); this.give(p, rollItem('', lv, p.cls, { min: 1, luck: 0.1 + luck })); this.add(p, 'crystal', m.level > 12 ? 3 : 1); this.add(p, 'essence', 2 + Math.floor(m.level / 8)); this.unlock(p, 'kill', m.kind); if (D.wood) this.add(p, 'wood', D.wood); }
      else {
        const got = (k, n = 1) => this.spill(p, m, { k, n }), hit = q => Math.random() < q;
        if (ITEMS['d_' + m.kind] && hit(0.55 + luck)) got('d_' + m.kind, hit(0.2) ? 2 : 1); if (hit(0.13 + luck)) this.spill(p, m, rollItem('', m.level, p.cls, { luck }));
        if ((D.arch === 'beast' || m.kind === 'puffcap' || m.kind === 'brambleback') && hit(0.6)) got('morsel'); if (hit(0.12)) got('potion'); if (hit(0.1 + luck)) got('essence');
        const R = region(m.rg), tr = 't_' + (R.parent ?? R.id); if (ITEMS[tr] && hit(0.4 + luck)) got(tr);
      }
      if (Math.random() < (D.boss ? 0.12 : m.elite ? 0.06 : 0.015) + luck * 0.2) this.spill(p, m, { k: 'c_' + m.kind, n: 1 });
      this.addXp(p, mobXp(D, m.level) * share * k * (m.elite ? 4 : 1));
    }
    if (MOBS[m.kind]?.boss) this.all({ t: 'chat', ch: 'sys', m: `${[...who].map(p => p.name).slice(0, 5).join(', ')}${who.size > 5 ? ' and others' : ''} laid ${D.name} to rest!` });
  }

  // ---- monsters ----------------------------------------------------------------
  spawnMob(kind, s, summoned, rg) {
    const m = { id: this.id('m'), kind, s, summoned, rg, hate: new Map(), hurt: new Set() }; this.mobs.set(m.id, m); this.resetMob(m); return m;
  }
  resetMob(m) {
    const D = MOBS[m.kind], s = m.s; let x = s.x, z = s.z;
    for (let i = 0; i < 20 && s.r; i++) { const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * s.r; x = s.x + Math.cos(a) * d; z = s.z + Math.sin(a) * d; if (this.walkable(x, z)) break; }
    m.level = D.level ?? Math.round(rand(...s.lv));
    Object.assign(m, { x, z, hx: x, hz: z, r: rand(0, 6.28), maxHp: mobHp(D, m.level), atk: mobAtk(D, m.level), dead: false, state: 'idle', stun: 0, wind: null, next: 0, goal: null, idleAt: this.now + rand(1, 6), phase: 1, combo: 0 });
    // now and then a champion rises: bigger, tougher and worth the trouble
    m.elite = !!s.elite || !D.boss && !m.summoned && !D.dummy && !this.calm && Math.random() < (m.rg === 'dawn' ? 0.03 : 0.06); if (m.elite) { m.maxHp = Math.round(m.maxHp * 3.2); m.atk *= m.level < 5 ? 1.12 : 1.3; }
    m.hp = m.maxHp; m.hate.clear(); m.hurt.clear(); if (D.dummy) m.r = s.f;
  }
  walkable(x, z) { const h = islandAt(x, z); return h && h.t < 0.92 && groundHeight(x, z) > -50; }
  step(m, tx, tz, sp, dt) {
    const a = Math.atan2(tx - m.x, tz - m.z), d = Math.min(sp * dt, Math.hypot(tx - m.x, tz - m.z)); m.r = a;
    const nx = m.x + Math.sin(a) * d, nz = m.z + Math.cos(a) * d; if (this.walkable(nx, nz)) { m.x = nx; m.z = nz; return true; } return false;
  }
  aiMob(m, dt) {
    const D = MOBS[m.kind]; if (D.dummy) return; if (m.dash) { const s = Math.min(m.dash.left, 34 * dt); m.dash.left -= s; if (!this.step(m, m.x + Math.sin(m.dash.d) * s, m.z + Math.cos(m.dash.d) * s, 34, dt) || m.dash.left <= 0.01) m.dash = null; m.state = 'run'; return; }
    if (m.dead) { if (this.now > m.respawn) { if (m.summoned) this.mobs.delete(m.id); else { this.resetMob(m); if (MOBS[m.kind]?.boss) this.toRegion(m.rg, { t: 'chat', ch: 'sys', m: `The ground hums. ${D.name} has returned.` }); } } return; }
    if (m.state === 'home') {
      m.hp = Math.min(m.maxHp, m.hp + m.maxHp * dt * 0.5);
      if (!this.step(m, m.hx, m.hz, D.speed * 2, dt) || Math.hypot(m.x - m.hx, m.z - m.hz) < 0.4) { m.x = m.hx; m.z = m.hz; if (D.boss) m.maxHp = mobHp(D, m.level); m.hp = m.maxHp; m.state = 'idle'; m.phase = 1; m.hurt.clear(); if (m.summoned) this.mobs.delete(m.id); }
      return;
    }
    if (m.stun > this.now) { m.state = 'stun'; return; }
    if (m.wind) { m.state = 'wind'; if (this.now >= m.wind.at) { const w = m.wind; m.wind = null; w.f(); m.next = this.now + D.cd * (m.phase === 2 ? 0.65 : 1); m.state = 'atk'; m.atkUntil = this.now + 0.35; } return; }
    if (m.atkUntil > this.now) return;
    if (!m.hate.size) for (const p of this.players.values()) if (!p.dead && !p.in && p.rg === m.rg && p.loadUntil <= this.now && dist(p, m) < D.aggro && Math.abs(p.y - groundHeight(m.x, m.z)) < 8) m.hate.set(p.id, 1);
    let tgt = null, best = -1; for (const [id, h] of m.hate) { const p = this.players.get(id); if (!p || p.dead) { m.hate.delete(id); continue; } const s = h / (4 + dist(p, m)); if (s > best) { best = s; tgt = p; } }
    const leash = MOBS[m.kind]?.boss ? 36 : 30;
    if (!tgt || Math.hypot(m.x - m.hx, m.z - m.hz) > leash || dist(tgt, m) > leash + 10) {
      if (tgt || m.hp < m.maxHp || Math.hypot(m.x - m.hx, m.z - m.hz) > 12) { m.hate.clear(); m.state = 'home'; return; }
      m.state = 'idle';
      if (!MOBS[m.kind]?.boss && this.now > m.idleAt) {
        if (!m.goal) { const a = rand(0, 6.28), d = rand(1, 5); m.goal = { x: m.hx + Math.cos(a) * d, z: m.hz + Math.sin(a) * d }; }
        m.state = 'walk'; if (!this.step(m, m.goal.x, m.goal.z, D.speed * 0.35, dt) || dist(m, m.goal) < 0.3) { m.goal = null; m.idleAt = this.now + rand(2, 7); }
      }
      return;
    }
    const d = dist(m, tgt), reach = D.range + (MOBS[m.kind]?.boss ? 1 : 0);
    if (MOBS[m.kind]?.boss && this.now > m.next) return this.bossAct(m, tgt, d);
    if (d > reach * (D.ranged ? 0.85 : 0.8)) {
      m.state = 'run'; let tx = tgt.x, tz = tgt.z;
      for (const o of this.mobs.values()) if (o !== m && !o.dead && dist(o, m) < D.rad * 2) { tx += (m.x - o.x) * 2; tz += (m.z - o.z) * 2; }
      this.step(m, tx, tz, D.speed * (m.phase === 2 ? 1.35 : 1), dt);
    } else {
      m.state = 'idle'; m.r = Math.atan2(tgt.x - m.x, tgt.z - m.z);
      if (this.now > m.next && !MOBS[m.kind]?.boss) {
        this.wind(m, D.wind, () => {
          if (D.ranged) { const b = { id: this.id('b'), mob: m, atk: m.atk, x: m.x, z: m.z, d: Math.atan2(tgt.x - m.x, tgt.z - m.z), left: 18, speed: 13 }; this.projs.push(b); this.ev(m, { e: 'proj', id: b.id, k: 'gloom', c: D.shot, x: r2(m.x), y: r2(groundHeight(m.x, m.z) + 1.4), z: r2(m.z), d: r2(b.d), sp: 13, r: 18 }); }
          else if (dist(m, tgt) < D.range + 0.9 && this.lift(tgt, m) < 3) this.hitPlayer(tgt, m.atk, m.id);
        });
      }
    }
  }
  wind(m, s, f) { m.wind = { at: this.now + s, f }; m.state = 'wind'; }
  tele(o) { this.ev(o, { e: 'tele', ...o, x: r2(o.x), z: r2(o.z) }); }
  bossAct(m, tgt, d) {
    const D = MOBS[m.kind], K = D.k;
    const foes = [...m.hate.keys()].map(i => this.players.get(i)).filter(p => p && !p.dead);
    if (m.phase === 1 && m.hp < m.maxHp / 2) {
      m.phase = 2; this.ev(m, { e: 'rage', id: m.id });
      for (let i = 0; i < 3; i++) { const a = i * 2.1; const s = this.spawnMob(D.adds, { x: m.x + Math.cos(a) * 9 * K, z: m.z + Math.sin(a) * 9 * K, r: 1, lv: D.addLv }, true, m.rg); for (const f of foes) s.hate.set(f.id, 2); }
      return this.wind(m, 1.6, () => {});
    }
    const MV = D.moves ?? ['swipe', 'throw', 'slam', 'ring']; let c = MV[m.combo++ % MV.length]; if (c === 'ring' && m.phase !== 2) c = 'slam'; if (d > 13 * K && !['bolts', 'nova', 'charge', 'breath'].includes(c)) c = 'throw'; const sp = m.phase === 2 ? 0.8 : 1, hitR = (x, z, r, k, inner = 0) => { for (const p of this.players.values()) { const q = Math.hypot(p.x - x, p.z - z); if (q < r && q >= inner && this.lift(p, p) < 2.2) this.hitPlayer(p, m.atk * k, m.id); } };
    m.r = Math.atan2(tgt.x - m.x, tgt.z - m.z);
    if (c === 'throw') { // boulders at everyone
      const s = 1.5 * sp; m.anim = 'throw';
      const spots = foes.slice(0, 8).flatMap(p => m.phase === 2 ? [p, { x: p.x + rand(-6, 6), z: p.z + rand(-6, 6) }] : [p]).map(p => ({ x: p.x, z: p.z }));
      for (const q of spots) this.tele({ x: q.x, z: q.z, k: D.fx ? 'burst' : D.adds === 'puffcap' ? 'root' : 'boulder', c: D.fx, r: 3.4 * K, s, fx: r2(m.x), fz: r2(m.z) });
      return this.wind(m, s, () => { for (const q of spots) hitR(q.x, q.z, 3.4 * K, 0.9); });
    }
    const bolt = (dir, o = m) => { const b = { id: this.id('b'), mob: m, atk: m.atk * 0.7, x: o.x, z: o.z, d: dir, left: 24, speed: 12 }; this.projs.push(b); this.ev(m, { e: 'proj', id: b.id, k: 'gloom', c: D.shot ?? D.fx, big: 1, x: r2(b.x), y: r2(groundHeight(m.x, m.z) + 1.3), z: r2(b.z), d: r2(dir), sp: 12, r: 24 }); };
    if (c === 'bolts') { m.anim = 'throw'; return this.wind(m, 0.9 * sp, () => { for (const p of foes.slice(0, 5)) { const a = Math.atan2(p.x - m.x, p.z - m.z); for (const o of m.phase === 2 ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.22, 0, 0.22]) bolt(a + o); } }); }
    if (c === 'nova') { m.anim = 'slam'; const n = m.phase === 2 ? 18 : 12, o = rand(0, 1); this.tele({ x: m.x, z: m.z, k: 'cast', r: 4 * K, s: 1.2 * sp }); return this.wind(m, 1.2 * sp, () => { for (let i = 0; i < n; i++) bolt(o + i / n * 6.2832); }); }
    if (c === 'charge' || c === 'breath') { // a line to sidestep, or a wide fan to get behind
      const ch = c === 'charge', dir = m.r, arc = ch ? 0.5 : 1.15, R = (ch ? 17 : 14) * K, s = (ch ? 1.05 : 1.35) * sp; m.anim = ch ? 'swipe' : 'throw'; this.tele({ x: m.x, z: m.z, k: c, r: R, d: r2(dir), arc, s, c: D.fx });
      return this.wind(m, s, () => { for (const p of this.players.values()) if (dist(p, m) < R && p.rg === m.rg && angDiff(Math.atan2(p.x - m.x, p.z - m.z), dir) < arc / 2 + 0.06) this.hitPlayer(p, m.atk * (ch ? 1.15 : 1), m.id); if (ch) m.dash = { d: dir, left: Math.min(13 * K, Math.max(2, dist(tgt, m) + 1)) }; });
    }
    if (c === 'ring') { // safe only when hugging him
      const s = 1.9; m.anim = 'slam'; this.tele({ x: m.x, z: m.z, k: 'ring', r: 15 * K, inner: 5.5 * K, s }); return this.wind(m, s, () => hitR(m.x, m.z, 15 * K, 1.2, 5.5 * K));
    }
    if (d > 7.5 * K) { this.step(m, tgt.x, tgt.z, D.speed * 1.2, TICK); m.combo--; m.state = 'run'; return; }
    if (c === 'swipe') { // frontal swipe
      const s = 1.05 * sp, dir = m.r; m.anim = 'swipe'; this.tele({ x: m.x, z: m.z, k: 'cone', r: 9 * K, d: r2(dir), arc: 1.9, s });
      return this.wind(m, s, () => { for (const p of this.players.values()) if (dist(p, m) < 9 * K && angDiff(Math.atan2(p.x - m.x, p.z - m.z), dir) < 0.95 + 0.1) this.hitPlayer(p, m.atk, m.id); });
    }
    const s = 1.4 * sp; m.anim = 'slam'; this.tele({ x: m.x, z: m.z, k: 'slam', r: 7.5 * K, s }); this.wind(m, s, () => hitR(m.x, m.z, 7.5 * K, 1.25));
  }

  // ---- main loop ---------------------------------------------------------------
  tick(dt = TICK) {
    this.now += dt; this.ticks++;
    this.awake.clear(); for (const p of this.players.values()) this.awake.add(p.rg); for (const m of [...this.mobs.values()]) if (this.awake.has(m.rg)) this.aiMob(m, dt);
    const due = this.delayed.filter(d => d.at <= this.now); this.delayed = this.delayed.filter(d => d.at > this.now); for (const d of due) d.f();
    this.projs = this.projs.filter(b => {
      const t = b.tid && this.mobs.get(b.tid); if (t && !t.dead) b.d = Math.atan2(t.x - b.x, t.z - b.z);
      for (let k = 0; k < 2; k++) {
        const s = b.speed * dt / 2; b.x += Math.sin(b.d) * s; b.z += Math.cos(b.d) * s; b.left -= s;
        let hit = null;
        if (b.mob) { for (const p of this.players.values()) if (!p.dead && dist(p, b) < 0.9 && this.lift(p, b) < 2.4) { hit = p; break; } if (hit) this.hitPlayer(hit, b.atk, b.mob.id); }
        else { for (const m of this.mobs.values()) if (!m.dead && dist(m, b) < MOBS[m.kind].rad + 0.45) { hit = m; break; } if (hit) this.hitMob(b, hit); }
        if (hit || b.left <= 0) { this.ev(b, { e: 'pend', id: b.id, h: hit ? 1 : 0 }); return false; }
      }
      return true;
    });
    this.zones = this.zones.filter(z => {
      if (this.now >= z.next) { z.next += z.sk.tick; this.hitArea(z, z, z.sk.radius); if (z.sk.heal) this.healArea(z.p, z, z.sk.radius, z.sk.heal); }
      return this.now < z.end;
    });
    for (const n of this.nodes) if (n.until && n.until <= this.now) { n.until = 0; this.toRegion(n.rg, { t: 'node', id: n.id, on: 1 }); }
    this.survive(dt); this.thrills(); this.tickCrew(dt);
    for (const p of this.players.values()) if (!p.dead) {
      p.sap = Math.min(p.S.sapMax, p.sap + dt * p.S.sapReg); const run = p.a & 4, home = [1, 3, 5, 8][this.atHome(p)], rest = home * (p.a & LIE ? 3 : p.a & SIT ? 2 : 1); p.stam = Math.max(0, Math.min(p.S.stamMax, p.stam + dt * (run ? p.mount ? -7 : -14 : p.a & 2 ? (flyOf(p).lift ? 5 : 0) : p.a & (SIT | LIE) ? 34 : 18)));
      if (this.now - p.combat > 6 && p.food > 0 && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.05 * p.S.hpReg * ((p.buffs.fed ?? 0) > this.now ? 3 : 1) * rest * dt); if (home === 8 && this.now - p.combat > 6) p.food = Math.min(100, p.food + dt);
    }
    if (this.ticks % 2 === 0) this.snapshot();
    if (this.ticks % 20 === 0) for (const g of new Set([...this.players.values()].map(p => p.party).filter(Boolean))) this.partySync(g);
  }
  snapshot() {
    const P = [...this.players.values()].filter(p => !p.held).map(p => [p, [p.id, r2(p.in?.x ?? p.x), p.in ? ROOM_Y : r2(p.y), r2(p.in?.z ?? p.z), r2(p.r), p.dead ? 9 : p.a, Math.ceil(p.hp), p.maxHp, p.level, ((p.buffs.guard ?? 0) > this.now ? 1 : 0) | ((p.buffs.power ?? 0) > this.now || (p.buffs.frenzy ?? 0) > this.now ? 2 : 0) | ((p.buffs.frenzy ?? 0) > this.now ? 4 : 0) | ((p.buffs.elixir ?? 0) > this.now ? 8 : 0) | ((p.buffs.ward ?? 0) > this.now ? 16 : 0), p.mount, p.ride, p.horse, p.seat]]);
    const M = [...this.mobs.values()].filter(m => this.awake.has(m.rg)).map(m => [m, [m.id, m.kind, r2(m.x), r2(m.z), r2(m.r), m.state === 'wind' && m.anim ? m.anim : m.state, Math.ceil(m.hp), m.maxHp, m.level, m.hate.size ? 1 : 0, m.elite ? 1 : 0]]);
    const on = this.humans().length; for (const p of this.players.values()) {
      if (p.bot || p.loadUntil > this.now) { p.ev = []; continue; } const near = ([e]) => dist(e, p) < VIEW; const ev = p.ev; p.ev = [];
      p.send({ t: 'snap', n: r2(this.now), sap: Math.round(p.sap), st: Math.round(p.stam), food: Math.round(p.food), p: P.filter(e => near(e) && e[0].in?.n === p.in?.n).map(e => e[1]), m: M.filter(near).map(e => e[1]), ev: ev.length ? ev : undefined, on });
    }
  }
}
/** What others see of your gear: quality of each visible piece. */
const visOf = p => ({ ...Object.fromEntries(['weapon', 'shield', 'helmet', 'armor', 'gloves', 'boots'].filter(s => p.equip[s]).map(s => [s, p.equip[s].rar])), ...(p.equip.weapon && { wk: weaponKind(p.equip.weapon) }) }), glowOf = p => p.equip.weapon?.up ?? 0;
const load = p => { if (!p.carry) return undefined; const { t, gave, ...c } = p.carry; return c; }, info = p => ({ id: p.id, name: p.name, cls: p.cls, job: p.job, look: p.look, vis: p.bot ? p.vis : visOf(p), glow: glowOf(p), wear: p.wear, folk: p.folk, of: p.bot, carry: load(p) });
Object.assign(Game.prototype, Bag, Homes, Thrills, Life, Company);
