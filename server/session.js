// One person's connection: signing in, choosing among characters, then handing every message to the game.
import { CLASSES, SLOT_COUNT, cleanLook, weaponKind } from '../shared/data.js';

/** link: { send(object), open(), close(), crowded() } where crowded says this address has tried to sign in too often. */
export function session(game, store, { send, open, close, crowded }) {
  let player = null, rec = null, busy = false, budget = 120, last = Date.now();
  const no = m => send({ t: 'no', m }), okName = n => /^[A-Za-z][A-Za-z0-9]{2,13}$/.test(n), BAD = 'Names are 3 to 14 letters or numbers, starting with a letter.';
  const list = () => send({ t: 'chars', name: rec.name, max: SLOT_COUNT, list: rec.chars.map(c => ({ name: c.name, cls: c.cls, job: c.job, level: c.level, look: c.look ?? cleanLook({ hue: c.hue }), rg: c.rg, vis: Object.assign(c.equip?.weapon ? { wk: weaponKind(c.equip.weapon) } : {}, Object.fromEntries(Object.entries(c.equip ?? {}).filter(e => e[1]).map(([k, i]) => [k, i.rar]))) })) });
  function enter(i) {
    const c = rec.chars[i]; if (!c || !open()) return;
    // One character online per account.
    for (const q of rec.chars) { const old = game.byName(q.name); if (old) { old.send({ t: 'kicked', m: 'You signed in somewhere else.' }); game.leave(old); old.close?.(); } }
    const { name, ...char } = rec.chars[i]; player = game.join(name, char, send, true); player.close = close;
  }
  function make(m) {
    const name = String(m.name ?? '').trim(); if (!okName(name)) return no(BAD); if (!Object.hasOwn(CLASSES, m.cls)) return no('Choose a calling first.');
    if (rec.chars.length >= SLOT_COUNT) return no('All your character slots are full.'); if (!store.addChar(rec, { name, ...game.newChar(m.cls, m.look && typeof m.look === 'object' ? m.look : Number(m.hue) || 0) })) return no('That name is taken. Try another.');
    enter(rec.chars.length - 1);
  }
  async function message(raw) {
    const now = Date.now(); budget = Math.min(120, budget + (now - last) * 0.06); last = now; if (--budget < 0) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') return send({ t: 'pong', c: m.c });
    if (player) return game.handle(player, m);
    if (busy) return;
    if (rec) { // signed in, choosing a character
      if (m.t === 'enter' && Number.isInteger(m.i)) enter(m.i); else if (m.t === 'make') make(m);
      else if (m.t === 'delete' && Number.isInteger(m.i) && rec.chars[m.i]?.name === m.name && !game.byName(m.name)) { game.dropHome(m.name); store.dropChar(rec, m.i); list(); } return;
    }
    if (m.t !== 'auth') return;
    busy = true;
    try {
      if (crowded()) return no('Too many attempts. Wait a minute and try again.');
      const name = String(m.name ?? '').trim(), pass = String(m.pass ?? '');
      if (!okName(name)) return no(BAD);
      if (pass.length < 4 || pass.length > 100) return no('Passwords need at least 4 characters.');
      let r = store.get(name);
      if (m.mode === 'create') { r = !r && await store.create(name, pass); if (!r) return no('That name is taken. Try another, or sign in.'); }
      else if (!r || !await store.check(r, pass)) return no('That name and password do not match.');
      rec = r; if (m.cls) make(m); else if (Number.isInteger(m.enter) && rec.chars[m.enter]) enter(m.enter); else list();
    } catch (e) { console.error('auth failed', e); no('Something went wrong on the server. Try again.'); } finally { busy = false; }
  }
  return { message, end() { if (player) game.leave(player); } };
}
