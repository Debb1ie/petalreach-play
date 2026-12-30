// Stands in for the network when the page comes with its own server: the same four members of a WebSocket that main.js uses, over a worker.
let worker, count = 0; const all = new Map();
export const SOLO = !!document.querySelector('meta[name="petalreach-solo"]');

function boot() {
  worker = new Worker(new URL('server/solo.js', document.baseURI), { type: 'module' });
  worker.onmessage = ({ data: { id, k, v } }) => { if (k === 'unsaved') return console.error('The browser refused to save. Is its storage full?'); const s = all.get(id); if (!s) return; if (k === 'msg') s.onmessage?.({ data: v }); else if (k === 'open') { s.readyState = 1; s.onopen?.(); } else s.end(v); };
  worker.onerror = e => { console.error('server', e.message); for (const s of all.values()) if (!s.readyState) s.end('The game could not start in this browser. Try updating it.'); };
  // Leaving the page is the last chance to write anything down.
  document.addEventListener('visibilitychange', () => { if (document.hidden) worker.postMessage({ k: 'save' }); }); navigator.storage?.persist?.().catch(() => {});
}

export class Link {
  constructor() { if (!worker) boot(); this.id = ++count; this.readyState = 0; all.set(this.id, this); worker.postMessage({ id: this.id, k: 'open' }); }
  send(v) { worker.postMessage({ id: this.id, k: 'msg', v }); }
  close() { worker.postMessage({ id: this.id, k: 'close' }); this.end(); }
  end(reason) { if (!all.delete(this.id)) return; this.readyState = 3; this.onclose?.({ reason: reason ?? '' }); }
}
