// Plays the score: a travelling, a restful, a battle and a boss piece for each land, recorded by tools/record.js.
const LANDS = ['dawn', 'verdant', 'frost', 'solara', 'thal', 'ember', 'shadow', 'aether', 'haven', 'home'], CAVE = { cellar: 'dawn', hollow: 'verdant', glacier: 'frost', pyramid: 'solara', vault: 'thal', molten: 'ember', morvane: 'shadow', windtemple: 'aether', isle: 'haven', smile: 'haven', amber: 'verdant', grave: 'shadow', titan: 'aether', maw: 'ember' };
/** Chooses, fades and loops the pieces. */
export class Music {
  constructor(ctx, out) { this.c = ctx; this.g = ctx.createGain(); this.hush = ctx.createGain(); this.g.connect(this.hush).connect(out); this.bufs = new Map(); this.on = null; this.land = 'dawn'; this.want = 'travel'; this.job = null; this.turn = 0; this.since = 0; }
  set volume(v) { this.g.gain.setTargetAtTime(v, this.c.currentTime, 0.1); }
  /** Steps back for a moment so that a fanfare can be heard. */
  duck(secs) { const g = this.hush.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.25, t, 0.05); g.setTargetAtTime(1, t + secs, 0.5); }
  /** Call as often as you like: mode is 'travel', 'rest', 'war' or 'boss'. Out walking, the travelling and the restful piece take turns, with a pause for breath between them. */
  mood(id, mode) {
    const T = this.c.currentTime; if (mode === 'travel') { if (this.on && this.on.mode !== 'war' && this.on.mode !== 'boss' && T - this.since > (this.on.len ?? 90) * 1.02) { this.turn ^= 1; this.since = T; } if (this.turn) mode = 'rest'; } if (id === 'home') mode = 'rest';
    const land = CAVE[id] ?? (LANDS.includes(id) ? id : 'dawn'); if (land !== this.land) { this.land = land; for (const k of this.bufs.keys()) if (!k.startsWith(land)) this.bufs.delete(k); } this.want = mode; const order = land === 'home' ? ['rest'] : [mode, 'rest', 'travel', 'war', 'boss'];
    if (!this.job) { const m = order.find(m => !this.bufs.has(land + m)); if (m) { const k = land + m; this.job = fetch(`music/${land}-${m}.ogg`).then(r => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }).then(a => this.c.decodeAudioData(a)).then(b => { if (this.land === land) this.bufs.set(k, b); }, e => { console.warn('music', e); this.bufs.set(k, null); }).finally(() => { this.job = null; }); } }
    const k = land + mode, b = this.bufs.get(k); if (!b || this.on?.k === k) return; const t = this.c.currentTime, fade = mode === 'travel' || mode === 'rest' ? 3.2 : 0.7; if (this.on) { const o = this.on; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, fade / 3); o.s.stop(t + fade * 2); }
    const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime({ travel: 0.5, rest: 0.56, war: 0.6, boss: 0.68 }[mode], t + fade * 0.6); s.connect(g).connect(this.g); s.start(t); this.on = { k, s, g, mode, len: b.duration }; if (mode === 'travel' || mode === 'rest') this.since = t;
  }
}
