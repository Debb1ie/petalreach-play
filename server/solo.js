// The whole server inside the browser, for places that can only hand out files. It runs beside the page in a worker, so it never costs a frame,
// and keeps its accounts in this browser's own database. One player, no network.
import { Game } from './game.js';
import { Accounts } from './accounts.js';
import { session } from './session.js';

const done = r => new Promise((ok, bad) => { r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); });
const tell = (id, k, v) => postMessage({ id, k, v });

class Kept extends Accounts {
  constructor(db, data) { super(data); this.db = db; }
  // Everyone here shares one browser, so there is no password to keep or check.
  async create(name) { return this.open(name, { chars: [] }); }
  async check() { return true; }
  flush() {
    if (!this.dirty) return; this.dirty = false;
    const t = this.db.transaction('save', 'readwrite'); t.objectStore('save').put(JSON.stringify(this.data), 'all');
    t.onabort = () => { this.dirty = true; tell(0, 'unsaved'); };
  }
}

async function start() {
  // Two tabs would write over each other's progress. A tab that was just reloaded needs a moment to let go.
  await new Promise((ok, bad) => navigator.locks.request('petalreach', { signal: AbortSignal.timeout(4000) }, () => { ok(); return new Promise(() => {}); }).catch(() => bad(new Error('Petalreach is already open in another tab. Close that one, then reload this page.'))));
  let db, text;
  try { const q = indexedDB.open('petalreach', 1); q.onupgradeneeded = () => q.result.createObjectStore('save'); db = await done(q); text = await done(db.transaction('save').objectStore('save').get('all')); }
  catch { throw new Error('This browser will not let the game save. Leave private browsing, or allow site data, then try again.'); }
  const store = new Kept(db, text ? JSON.parse(text) : {}), game = new Game(store);
  let prev = performance.now(), acc = 0;
  setInterval(() => { const t = performance.now(); acc = Math.min(0.5, acc + (t - prev) / 1000); prev = t; while (acc >= 0.05) { acc -= 0.05; try { game.tick(0.05); } catch (e) { console.error('tick', e); } } }, 16);
  setInterval(() => game.saveAll(), 3000);
  return { game, store };
}

const up = start(), links = new Map(); up.catch(() => {});
onmessage = async ({ data: { id, k, v } }) => {
  let w; try { w = await up; } catch (e) { return tell(id, 'shut', e.message); }
  if (k === 'open') {
    const shut = () => { if (!links.has(id)) return; links.get(id).end(); links.delete(id); w.game.saveAll(); tell(id, 'shut'); };
    links.set(id, session(w.game, w.store, { send: o => links.has(id) && tell(id, 'msg', JSON.stringify(o)), open: () => links.has(id), close: shut, crowded: () => false })); tell(id, 'open');
  } else if (k === 'close') { const s = links.get(id); links.delete(id); s?.end(); w.game.saveAll(); }
  else if (k === 'save') w.game.saveAll();
  else {
    // The page remembers a guest whose account may be gone, or the other way round: open whichever is missing.
    const m = JSON.parse(v); if (m.t === 'auth') v = JSON.stringify({ ...m, mode: w.store.get(m.name) ? 'login' : 'create' });
    links.get(id)?.message(v);
  }
};
