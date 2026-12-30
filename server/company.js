// People at your side: guards and adventurers who fight beside you, your partner, and anyone you carry for a while. Also who answers when you speak.
import { region, regionAt, groundHeight, blocked, pondAt, NPCS } from '../shared/world.js';
import { MOBS, RUN_SPEED, SPRINT, HORSE_SPEED, GALLOP, HEARTS, skillsOf, rank, ranked, SEATS } from '../shared/data.js';
import { personById, townsfolk, homeOf, courtable, canJoin, hireCost, CREW_MAX, FRIEND, CLOSE } from '../shared/people.js';
import { hear, chat, pick, PLACE } from './banter.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = v => Math.round(v * 100) / 100, SLOT = [[-1.7, -1.7], [1.7, -1.7], [0, -3]], SWIM = 64, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const COMPASS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'], TURO = ['timog', 'timog-silangan', 'silangan', 'hilagang-silangan', 'hilaga', 'hilagang-kanluran', 'kanluran', 'timog-kanluran'];

export const Company = {
  // ---- who is who
  mates(p) { return p.crew ?? []; },
  mateOf(p, id) { return this.mates(p).find(b => b.folk === id || b.id === id); },
  /** Someone this player is close enough to for a gift or a word. Townspeople wander on each screen, so for them the town is near enough. */
  dear(p, id) {
    const b = this.mateOf(p, id), q = personById(b?.folk ?? id); if (!q) return null; if (b) return dist(b, p) < 9 && !p.in ? { ...q, x: b.x, z: b.z } : null; if (q.rg !== p.rg || p.in) return null;
    if (q.npc) return dist(q.npc, p) < 7 ? { ...q, x: q.npc.x, z: q.npc.z } : null; const h = homeOf(region(q.rg)); return Math.hypot(p.x - h.x, p.z - h.z) < h.r + 24 ? { ...q, x: p.x + Math.sin(p.r) * 1.4, z: p.z + Math.cos(p.r) * 1.4 } : null;
  },
  says(p, q, m, b) { for (const o of this.players.values()) if (!o.bot && o.rg === p.rg && !o.in && dist(o, p) < 30) o.send({ t: 'chat', ch: 'npc', from: q.name, folk: q.id, id: b?.id, m }); },

  // ---- travelling together
  on_crew(p, m) {
    if (p.dead || typeof m.id !== 'string') return; const b = this.mateOf(p, m.id);
    if (m.a === 'join') { const q = this.dear(p, m.id); if (q) this.enlist(p, q); }
    else if (!b) return; else if (m.a === 'home') this.dismiss(p, b); else if (m.a === 'wait') this.stay(b, true); else if (m.a === 'follow') this.stay(b, false);
  },
  stay(b, on) { b.hold = on ? { x: b.x, z: b.z, rg: b.rg } : null; const p = this.players.get(b.bot); if (p) this.bandSync(p); },
  /** Asks someone along. Returns true when they come. */
  enlist(p, q) {
    if (this.mateOf(p, q.id)) return true; const no = s => { this.toast(p, s, 'bad'); return false; }, wed = p.spouse?.npc === q.id;
    if (!canJoin(q)) return no(q.kid ? `${q.name} is a child. The road is no place for them.` : `${q.name} has work to do here.`); if (region(p.rg).type === 'cave' && !wed) return no('Not down here.');
    if (this.mates(p).length >= CREW_MAX) return no(`You can travel with ${CREW_MAX} people at most.`); if ([...this.players.values()].some(o => o.folk === q.id)) return no(`${q.name} is already travelling with somebody.`);
    if (!['guard', 'adventurer'].includes(q.job) && !wed && this.hearts(p, q.id) < CLOSE) return no(`${q.name} would like to know you better first (${CLOSE} hearts).`);
    const cost = wed ? 0 : hireCost(q, p.level); if (p.gold < cost) return no(`${q.name} asks ${cost} gold, and you do not have it.`); p.gold -= cost; if (cost) this.sendYou(p); this.muster(p, q); this.toast(p, `${q.name} is with you${cost ? ` for ${cost} gold` : ''}.`, 'good'); return true;
  },
  /** Puts a companion into the world. They are people like any other, so monsters, healing and everyone's screens treat them so. */
  muster(p, q) {
    const c = this.newChar(q.cls ?? 'mender', { ...q.look }), at = this.byside(p, this.mates(p).length), b = { ...c, look: q.npc ? { ...q.npc.look, style: 1 } : { ...q.look }, bot: p.id, folk: q.id, vis: q.vis ?? {}, name: q.name, id: this.id('p'), send() {}, mount: 0, ride: null, seat: 0, horse: 0, useAt: {}, x: at.x, z: at.z, y: groundHeight(at.x, at.z), r: p.r, a: 0, sap: 100, stam: 100, cds: {}, buffs: {}, invuln: this.now + 2, dodgeAt: -9, tokens: 12, lastMove: this.now, combat: -99, dead: false, party: null, ev: [], loadUntil: 0, in: null, rg: p.rg, love: {}, wear: {}, steps: [], spouse: null, quests: [], seen: [], equip: {}, level: p.level, next: 0 };
    this.players.set(b.id, b); (p.crew ??= []).push(b); this.train(b, p); b.hp = b.maxHp; this.all({ t: 'join', p: this.infoOf(b) }); this.bandSync(p); return b;
  },
  /** They keep pace with you: as strong as someone of your level, a little less than you are. */
  train(b, p) { const hp = b.hp ?? 1e9; b.level = p.level; b.ranks = Object.fromEntries(skillsOf(b).map(s => [s.id, Math.min(3, Math.floor(p.level / 12))])); this.recalc(b); b.maxHp = b.S.maxHp = Math.round(Math.max(b.S.maxHp, p.maxHp * 0.85)); b.atk = Math.max(b.S.atk, p.atk * 0.5); b.S.def = Math.max(b.S.def, Math.round(p.S.def * 0.8)); b.hp = Math.min(hp, b.maxHp); },
  dismiss(p, b, quiet) { if (p.carry?.id === b.folk) this.setDown(p); p.crew = this.mates(p).filter(x => x !== b); this.players.delete(b.id); for (const m of this.mobs.values()) m.hate.delete(b.id); this.all({ t: 'leave', id: b.id }); if (!quiet) { this.toast(p, `${b.name} heads home.`); this.bandSync(p); } },
  disband(p) { for (const b of [...this.mates(p)]) this.dismiss(p, b, true); this.bandSync(p); },
  bandSync(p) { if (p.party) return this.partySync(p.party); p.send({ t: 'party', m: this.mates(p).length ? this.partyRow([p]) : [] }); },
  partyRow(L) { return L.flatMap(p => [p, ...this.mates(p)]).map(q => ({ id: q.id, name: q.name, cls: q.cls, level: q.level, hp: Math.ceil(q.hp), max: q.maxHp, x: r2(q.x), z: r2(q.z), rg: q.rg, folk: q.folk, hold: q.hold ? 1 : undefined })); },
  /** A free spot next to someone. */
  byside(p, i = 0) { const [a, c] = SLOT[i % 3], s = Math.sin(p.r), k = Math.cos(p.r); for (const f of [1, 0.6, -0.6, 0.2]) { const x = p.x + (k * a + s * c) * f, z = p.z + (-s * a + k * c) * f; if (this.stand(x, z, p.rg)) return { x, z }; } return { x: p.x, z: p.z }; },
  stand(x, z, rg) { return regionAt(x, z)?.id === rg && !blocked(x, z) && groundHeight(x, z) > region(rg).voidY && !region(rg).colliders?.some(q => Math.abs(q.x - x) < q.r + 0.3 && Math.abs(q.z - z) < q.r + 0.3 && Math.hypot(q.x - x, q.z - z) < q.r + 0.3); },
  tickCrew(dt) {
    for (const p of [...this.players.values()]) { if (p.bot) continue; if (p.carry) this.carried(p, dt); if (!p.crew?.length) continue; if (this.ticks % 20 === 0) { for (const b of p.crew) if (b.level !== p.level || this.ticks % 200 === 0) this.train(b, p); if (!p.party) this.bandSync(p); } p.crew.forEach((b, i) => this.mate(p, b, i, dt)); }
  },
  mate(p, b, i, dt) {
    b.food = 100; if (b.held) { b.x = p.x; b.z = p.z; b.y = p.y; b.rg = p.rg; b.a = 0; return; }
    if (b.dead) { b.riseAt ??= this.now + 10; if (this.now < b.riseAt || p.dead) return; b.riseAt = null; b.dead = false; b.hp = Math.round(b.maxHp * 0.6); b.combat = -99; b.invuln = this.now + 2; Object.assign(b, this.byside(p, i)); b.y = groundHeight(b.x, b.z); this.ev(b, { e: 'sign', id: b.id, k: 'revive' }); return; }
    const jump = () => { Object.assign(b, this.byside(p, i)); b.rg = p.rg; b.y = groundHeight(b.x, b.z); b.stuck = 0; b.foe = null; for (const m of this.mobs.values()) m.hate.delete(b.id); };
    if (b.rg !== p.rg) { b.hold = null; if (p.loadUntil <= this.now) jump(); return; } const away = dist(p, b); if (p.in || p.loadUntil > this.now) { b.a = 0; return; }
    if (!b.hold && away > 42 && !(p.y - groundHeight(p.x, p.z) > 12)) return jump();
    const foe = b.hold && away > 25 ? null : this.pickFoe(p, b), S = skillsOf(b), ready = k => S[k] && rank(b, S[k]) > 0 && (b.cds[k] ?? 0) <= this.now && b.sap >= S[k].cost, use = (k, t) => { const d = t ? Math.atan2(t.x - b.x, t.z - b.z) : b.r; b.next = this.now + (S[k].cost ? 0.9 : 0.35) + Math.random() * 0.25; this.on_s(b, { i: k, d, id: t?.id }); };
    // whoever can heal looks after the others first
    if (this.now > b.next) { const k = S.findIndex((s, k) => s.kind === 'mend' && ready(k)), low = k >= 0 && [p, ...p.crew].find(q => !q.dead && q.rg === b.rg && q.hp < q.maxHp * (b.tend > this.now ? 0.95 : 0.55) && dist(q, b) < S[k].radius); if (low) use(k); }
    let to = null, near = 0.6, fast = 1;
    if (foe) {
      const s0 = S[0], reach = (s0.range ?? 4) * (b.cls === 'thornguard' ? 0.72 : 0.6) + (MOBS[foe.kind].rad ?? 0.5) * 0.6, d = dist(foe, b); b.mount = b.horse = 0;
      if (d > reach) { to = foe; near = reach * 0.9; fast = SPRINT; } else b.r = turn(b.r, Math.atan2(foe.x - b.x, foe.z - b.z), Math.min(1, dt * 12));
      if (this.now > b.next) for (let k = S.length - 1; k >= 0; k--) { const s = S[k]; if (s.kind === 'mend' || !ready(k)) continue; const R = ranked(s, rank(b, s)), far = s.kind === 'nova' ? R.radius * 0.8 : s.kind === 'buff' ? reach + 4 : (R.range ?? 5) * 0.9; if (d > far + (MOBS[foe.kind].rad ?? 0.5) || k && s.kind !== 'buff' && Math.random() < 0.35) continue; use(k, foe); break; }
    } else {
      const slot = SLOT[i % 3], s = Math.sin(p.r), k = Math.cos(p.r), g = b.hold ?? { x: p.x + k * slot[0] + s * slot[1], z: p.z - s * slot[0] + k * slot[1] }, d = dist(g, b); if (d > 2.4) b.go = true; else if (d < 0.5) b.go = false; if (b.go) to = g; near = 0.45;
      const ride = p.mount && !b.hold ? 1 : 0; if (b.mount !== ride) b.mount = b.horse = ride; fast = ride ? Math.max(0.6, Math.min(1.25, d / 5)) * GALLOP : d > 7 ? SPRINT : d < 3.2 ? 0.6 : 1;
      if (!to && away < 7) { const q = Math.atan2(p.x - b.x, p.z - b.z); if (b.lookAt > this.now) b.r = turn(b.r, q, Math.min(1, dt * 6)); }
    }
    b.a = 0; if (to && dist(to, b) > near) {
      const sp = (b.mount ? HORSE_SPEED : RUN_SPEED) * fast * dt, a0 = Math.atan2(to.x - b.x, to.z - b.z), step = Math.min(sp, dist(to, b)); let ok = false;
      for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const a = a0 + (b.side ?? 1) * o, x = b.x + Math.sin(a) * step, z = b.z + Math.cos(a) * step; if (!this.stand(x, z, b.rg)) continue; b.x = x; b.z = z; b.r = turn(b.r, a, Math.min(1, dt * 11)); ok = true; if (Math.abs(o) > 1.2) b.stuck = (b.stuck ?? 0) + dt; break; }
      if (!ok) { b.stuck = (b.stuck ?? 0) + dt * 2; b.side = -(b.side ?? 1); } else if ((b.stuck ?? 0) > 0) b.stuck -= dt * 0.3; if (b.stuck > 2.5) { b.stuck = 0; if (!foe && away > 4) return jump(); if (foe) b.skip = { id: foe.id, until: this.now + 5 }; } if (fast >= SPRINT && !b.mount) b.a |= 4;
    }
    const w = pondAt(b.x, b.z), g = groundHeight(b.x, b.z); if (w && w.kind !== 'ice' && w.kind !== 'lava' && !region(b.rg).under && w.level - g > 1.05) { b.y = w.level - 1.15; b.a |= SWIM; b.mount = b.horse = 0; } else b.y = g;
  },
  /** What a companion fights: whatever is after any of you, or whatever you are hitting. Never the first to pick a quarrel. */
  pickFoe(p, b) {
    if (p.dead) return null; const ok = m => m && !m.dead && m.rg === b.rg && m.state !== 'home' && !MOBS[m.kind].dummy && !(b.skip?.id === m.id && b.skip.until > this.now) && dist(m, p) < 24; if (ok(b.foe) && b.foe.hate.size) return b.foe; let best = null, bd = 99; const ids = [p.id, ...p.crew.map(q => q.id)];
    for (const m of this.mobs.values()) { if (!ok(m) || !ids.some(i => m.hate.has(i))) continue; const d = dist(m, b) - (m.hurt.has(p.id) ? 5 : 0); if (d < bd) { bd = d; best = m; } } return b.foe = best;
  },

  // ---- carrying
  on_carry(p, m) {
    if (p.carry) { this.setDown(p); if (!m.id) return; } if (typeof m.id !== 'string') return; const q = this.dear(p, m.id); if (q) this.lift3(p, q);
  },
  /** Picks someone up, if they are willing. Children ride on the shoulders, grown-ups in the arms. */
  lift3(p, q) {
    const b = this.mateOf(p, q.id), no = s => { this.toast(p, s, 'bad'); return false; }; if (p.dead || p.in || p.mount || p.ride || p.a & (SWIM | 2)) return no('Both feet on the ground first.'); if (this.now - p.combat < 4 || b?.dead) return no('Not in the middle of a fight!');
    if (q.npc && q.job !== 'sweet') return no(`${q.name} would rather stand.`); if (!q.kid && !b && p.spouse?.npc !== q.id && this.hearts(p, q.id) < FRIEND) return no(`${q.name} hardly knows you. Give a present first (${FRIEND} hearts).`);
    if (b) b.held = true; const n = q.npc; p.carry = { id: q.id, name: q.name, kid: q.kid ? 1 : 0, cls: q.cls, look: n ? undefined : q.look, vis: q.kid ? {} : { ...q.vis, weapon: undefined, shield: undefined }, t: 0 }; this.tellCarry(p); return true;
  },
  tellCarry(p) { const { t, ...c } = p.carry ?? {}; this.all({ t: 'carry', id: p.id, c: p.carry ? c : null, x: r2(p.x + Math.sin(p.r) * 1.1), z: r2(p.z + Math.cos(p.r) * 1.1), r: r2(p.r) }); },
  setDown(p) { const c = p.carry; if (!c) return; p.carry = null; const b = this.mateOf(p, c.id); if (b) { b.held = false; b.x = p.x + Math.sin(p.r) * 1.1; b.z = p.z + Math.cos(p.r) * 1.1; if (!this.stand(b.x, b.z, p.rg)) { b.x = p.x; b.z = p.z; } b.rg = p.rg; b.y = groundHeight(b.x, b.z); b.go = false; b.lookAt = this.now + 4; } this.tellCarry(p); },
  /** Fights, saddles, deep water and closed doors put them back on their feet, and children never leave their town. */
  carried(p, dt) {
    const c = p.carry, q = personById(c.id), h = homeOf(region(q.rg)); if (p.dead || p.in || p.mount || p.ride || p.a & (SWIM | 32) || this.now - p.combat < 1 || c.kid && p.a & 2 && p.y - groundHeight(p.x, p.z) > 4) return this.setDown(p);
    if (!this.mateOf(p, c.id) && (p.rg !== q.rg || Math.hypot(p.x - h.x, p.z - h.z) > h.r + 26)) { this.says(p, q, c.kid ? 'I am not allowed any further! Bye!' : 'This is far enough for me. Thank you for the ride.'); return this.setDown(p); }
    c.t += dt; if (c.kid && c.t > 15 && !c.gave) { c.gave = true; const at = p.kidAt ??= {}; if (this.now - (at[c.id] ?? -999) > 300) { at[c.id] = this.now; this.says(p, q, pick(p, 'gift', ['You are so tall! I found this. It is for you!', 'Faster, faster! Here, you can have my treasure!'])); this.add(p, 'herb', 1); this.toast(p, `${q.name} gives you a flower.`, 'good'); this.sendYou(p); } }
  },

  // ---- talking
  /** Someone near enough to have heard answers. id is whoever the speaker is facing. */
  answer(p, s, id) {
    if (p.in || p.dead) return; const low = s.toLowerCase(), told = ['wait', 'join', 'home', 'attack', 'heal'].includes(hear(s).id), M = this.mates(p).filter(b => !b.dead && b.rg === p.rg && (told || dist(b, p) < 26)), named = M.find(b => low.includes(b.name.toLowerCase())); let q = named ? personById(named.folk) : p.carry && !id ? personById(p.carry.id) : this.dear(p, id); if (!q && M.length) q = personById(M[0].folk); if (!q) return;
    const h = hear(s); if (M.length && !named && ['wait', 'home', 'attack', 'heal'].includes(h.id) && !this.mateOf(p, q.id)) q = personById(M[0].folk); const b = this.mateOf(p, q.id); this.delay(0.7 + Math.random() * 0.7, () => { if (!this.players.has(p.id) || p.dead) return; const o = this.mateOf(p, q.id); if (o) o.lookAt = this.now + 6; const m = this.reply(p, q, o, h, s); if (m) this.says(p, q, m, o); });
    // orders given to nobody in particular reach everyone who travels with you
    if (b && !named && ['wait', 'join', 'attack', 'heal'].includes(h.id)) for (const o of M) if (o !== b) this.order(p, o, h.id);
  },
  order(p, b, k) { if (k === 'wait') this.stay(b, true); if (k === 'join') this.stay(b, false); if (k === 'heal') b.tend = this.now + 12; if (k === 'attack') { b.hold = null; const m = [...this.mobs.values()].filter(m => !m.dead && m.rg === p.rg && !MOBS[m.kind].dummy && m.state !== 'home' && dist(m, p) < 18).sort((x, y) => dist(x, p) - dist(y, p))[0]; if (m) { if (!m.hate.size) m.hate.set(b.id, 1); b.foe = m; } return !!m; } },
  reply(p, q, b, h, s) {
    const T = (en, tl) => h.tl ? tl : en, P = (k, en, tl) => pick(p, k + h.tl, T(en, tl)), k = h.id, w = p.spouse?.npc === q.id, love = this.hearts(p, q.id);
    if (k === 'down') { if (p.carry?.id !== q.id) return T('I am standing already.', 'Nakatayo na ako ah.'); this.setDown(p); return q.kid ? T('Aww. Again later?', 'Ay. Ulit po mamaya?') : T('Thank you. My own feet again.', 'Salamat. Sariling paa na ulit.'); }
    if (k === 'carry') { if (p.carry?.id === q.id) return T('You already are!', 'Buhat mo na nga ako!'); if (!q.kid && !b && !w && love < FRIEND) return T('Carry me? We have only just met.', 'Buhatin? Ngayon lang tayo nagkakilala.'); if (!this.lift3(p, q)) return T('Not now.', 'Hindi muna ngayon.'); return q.kid ? P('up', ['Wheee! I can see everything!', 'Higher! Higher!'], ['Wiii! Kita ko lahat!', 'Taas pa po! Taas pa!']) : P('upa', ['Oh! Careful. Do not drop me.', 'You are stronger than you look.'], ['Ay! Dahan-dahan ha.', 'Ang lakas mo pala.']); }
    if (k === 'join') { if (b) { this.stay(b, false); return P('fol', ['Right behind you.', 'Lead on, {p}.', 'Coming!'], ['Nasa likod mo lang ako.', 'Sige, {p}, sunod ako.', 'Tara!']).replace('{p}', p.name); } if (q.kid) return T('Mama says I may not leave the town. You can carry me on your shoulders, though!', 'Bawal po akong lumabas ng bayan. Pero pwede mo akong pasanin!'); if (!canJoin(q)) return T('I have a shop to look after. Try one of the guards or adventurers.', 'May tindahan pa akong babantayan. Subukan mo ang mga guard o adventurer.'); return this.enlist(p, q) ? P('join', ['Then let us not stand about. Where to?', 'I was hoping you would ask.', 'My blade is yours, {p}.'], ['Tara na, saan tayo?', 'Hinihintay ko talagang yayain mo ako.', 'Kasama mo ako, {p}.']).replace('{p}', p.name) : T('Not today, I am afraid.', 'Hindi muna ngayon, pasensya na.'); }
    if (['wait', 'home', 'attack', 'heal'].includes(k)) {
      if (!b) return k === 'heal' ? T('The shop has potions. I only have sympathy.', 'May gamot sa tindahan. Awa lang ang meron ako.') : k === 'attack' ? T('Me? I would ask a guard.', 'Ako? Sa guard ka na lang magpatulong.') : T('I live here. I was not going anywhere.', 'Dito naman ako nakatira.');
      if (k === 'home') { this.delay(1.6, () => { if (this.mateOf(p, q.id)) this.dismiss(p, b); }); return T('It was good to walk with you. Find me in town.', 'Masaya kang kasama. Hanapin mo lang ako sa bayan.'); } const on = this.order(p, b, k);
      return k === 'wait' ? P('w', ['I will be right here.', 'Holding.'], ['Dito lang ako.', 'Sige, maghihintay ako.']) : k === 'heal' ? T('Hold still, I will do what I can.', 'Sandali, gagawin ko ang makakaya ko.') : on ? P('a', ['With pleasure!', 'For the Reach!'], ['Sugod!', 'Ako ang bahala!']) : T('Attack what? I see nothing.', 'Sino ang susugurin? Wala naman.');
    }
    if (k === 'where') return this.point(p, q, s, h.tl) ?? T('Where is what? Ask me for the shop, the smith, the salon or the Teleporter.', 'Alin? Itanong mo ang tindahan, panday, salon o Teleporter.');
    if (k === 'love' || k === 'marry') {
      if (q.kid) return T('Eww! Grown-up stuff. Let us play instead!', 'Yuck! Pang-matanda iyan. Laro na lang tayo!'); if (w) return P('sp', ['I would say yes again, you know.', 'And I love you. Even in those boots.'], ['Oo pa rin ang sagot ko, kahit ulitin mo.', 'Mahal din kita. Kahit ganyan ang bota mo.']); if (!courtable(q)) return T('You flatter me, but I am spoken for.', 'Salamat, pero may kasintahan na ako.'); if (p.spouse) return T(`And what would ${p.spouse.n} say about that?`, `Ano kaya ang sasabihin ni ${p.spouse.n}?`);
      return love >= HEARTS ? T('Then ask me properly, with a Promise Ring from the chapel. You know what I will say.', 'Kung ganoon, tanungin mo ako nang maayos, may dalang Promise Ring mula sa simbahan.') : love >= CLOSE ? P('l2', ['You make it hard to think about work.', 'Walk with me a while longer. I like where this is going.'], ['Hindi ako makapagtrabaho nang maayos dahil sa iyo.', 'Samahan mo pa ako. Gusto ko ang takbo nito.']) : P('l1', ['Slow down! Bring me something nice first.', 'We have barely spoken. Ask me about my day, for a start.'], ['Dahan-dahan! Magdala ka muna ng pasalubong.', 'Bago pa lang tayong nagkakausap ah.']);
    }
    const R = region(q.rg), t = R.town?.name ?? R.name; return chat(p, q, h, { p: p.name, n: q.name, r: q.role, t });
  },
  /** Which way to somebody useful, from where the asker stands. */
  point(p, q, s, tl) {
    const k = PLACE.find(([, re]) => re.test(s))?.[0]; if (!k) return null; const L = NPCS.filter(n => n.rg === p.rg && (k === 'quest' ? ['quest', 'elder'] : [k]).includes(n.svc)).sort((a, b) => dist(a, p) - dist(b, p)), n = L[0]; if (!n) return k === 'wed' ? tl ? 'Nasa Petalhaven ang simbahan. Dadalhin ka roon ng Teleporter.' : 'The chapel is in Petalhaven. The Teleporter can take you.' : tl ? 'Wala rito. Itanong mo sa Teleporter.' : 'Not in this town. The Teleporter would know.';
    if (n.id === q.id) return tl ? 'Ako iyon! Nasa harap mo na.' : 'That would be me. You found me.'; const d = Math.round(dist(n, p)), i = Math.round(((Math.atan2(n.x - p.x, n.z - p.z) + 6.2832) % 6.2832) / 0.7854) % 8; return d < 6 ? tl ? `Si ${n.name}, nasa tabi mo lang!` : `${n.name}, right beside you!` : tl ? `Si ${n.name} (${n.role}), mga ${d} hakbang pa-${TURO[i]}.` : `${n.name}, ${n.role}. About ${d} steps to the ${COMPASS[i]}.`;
  },
};
