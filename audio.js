// Plays the recorded effects in sfx/ and the weather. The score is in music.js.
import { Music } from './music.js';
// loudness of each effect; anything not named plays at 0.6
const GAIN = { swing: 0.34, blade: 0.42, hit: 0.72, thump: 0.62, crit: 0.95, hurt: 0.7, shoot: 0.42, fire: 0.5, burst: 0.7, slam: 0.95, chop: 0.75, mine: 0.6, leaf: 0.6, tree: 0.85, build: 0.7, loot: 0.42, ui: 0.42, equip: 0.45, jump: 0.45, roll: 0.45, step: 0.3, splash: 0.4, thunder: 0.85, break: 0.6, gust: 0.55, roar: 0.95, level: 0.8, quest: 0.6, rare: 0.55, heal: 0.4, buff: 0.45, event: 0.85, win: 0.85, dead: 0.7 };
const FIRST = ['ui', 'step', 'swing', 'blade', 'hit', 'thump', 'shoot', 'hurt', 'loot'], STINGS = ['level', 'quest', 'rare', 'heal', 'buff', 'event', 'win', 'dead'];
export class Sound {
  constructor() { this.lv = { all: 0.5, fx: 0.5, air: 0.4, music: 0.45, ...JSON.parse(localStorage.getItem('pr.levels') ?? '{}') }; this.mute = localStorage.getItem('pr.mute') === '1'; this.bank = new Map(); this.last = new Map(); this.live = 0; }
  start() {
    if (this.c) { this.c.resume(); return; }
    const c = this.c = new AudioContext(); this.m = c.createGain(); this.m.gain.value = this.mute ? 0 : this.lv.all; const bus = k => { const g = c.createGain(); g.gain.value = this.lv[k]; g.connect(this.m); return g; }; this.bus = { fx: bus('fx'), air: bus('air') }; const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 6; lim.attack.value = 0.002; lim.release.value = 0.16; this.m.connect(lim).connect(c.destination);
    const b = this.hiss = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    // a low, even breath of air with no pitch to it, and rain above
    const loop = (rate, lo, hi) => { const s = c.createBufferSource(), h = c.createBiquadFilter(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; h.type = 'highpass'; h.frequency.value = lo; h.Q.value = 0; l.type = 'lowpass'; l.frequency.value = hi; l.Q.value = 0; g.gain.value = 0; s.connect(h).connect(l).connect(g).connect(this.bus.air); s.start(); return g.gain; };
    this.gale = loop(0.6, 60, 260); this.drops = loop(0.83, 900, 6500);
    this.score = new Music(c, this.m); this.score.volume = this.lv.music; this.score.mood('dawn', 'travel'); this.load();
  }
  async load() {
    try {
      const list = await (await fetch('sfx/list.json')).json(), files = Object.entries(list).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => [k, `${k}-${i + 1}`])).concat(STINGS.map(k => [k, k])).sort((a, b) => FIRST.includes(b[0]) - FIRST.includes(a[0]));
      const one = async () => { for (let f; (f = files.shift());) try { const r = await fetch(`sfx/${f[1]}.ogg`); if (!r.ok) throw new Error(f[1]); const b = await this.c.decodeAudioData(await r.arrayBuffer()); if (!this.bank.has(f[0])) this.bank.set(f[0], []); this.bank.get(f[0]).push(b); } catch (e) { console.warn('sound', e); } };
      await Promise.all([one(), one(), one(), one()]);
    } catch (e) { console.warn('sound', e); }
  }
  /** k is all, fx, air or music. */
  level(k, v) { this.lv[k] = v; localStorage.setItem('pr.levels', JSON.stringify(this.lv)); if (!this.c) return; const t = this.c.currentTime; if (k === 'all') this.m.gain.setTargetAtTime(this.mute ? 0 : v, t, 0.03); else if (k === 'music') this.score.volume = v; else this.bus[k].gain.setTargetAtTime(v, t, 0.03); }
  set quiet(on) { this.mute = on; localStorage.setItem('pr.mute', on ? '1' : '0'); this.m?.gain.setTargetAtTime(on ? 0 : this.lv.all, this.c.currentTime, 0.03); }
  /** Water: a soft rush of noise that falls in pitch, and a few drops after it. */
  water(v = 1, big = false) {
    const c = this.c; if (!c || c.state !== 'running' || v < 0.05) return; const t = c.currentTime, puff = (at, dur, f0, f1, g0) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(f0, t + at); f.frequency.exponentialRampToValueAtTime(f1, t + at + dur); g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(g0 * v, t + at + 0.025); g.gain.exponentialRampToValueAtTime(0.0008, t + at + dur); s.connect(f).connect(g).connect(this.bus.fx); s.onended = () => g.disconnect(); s.start(t + at, Math.random() * 3); s.stop(t + at + dur); };
    const r = 0.85 + Math.random() * 0.3; puff(0, big ? 0.7 : 0.3, 1500 * r, big ? 260 : 480, big ? 0.55 : 0.2); if (big) { puff(0.1, 0.9, 3400 * r, 900, 0.16); for (let i = 0; i < 4; i++) puff(0.35 + i * 0.12 + Math.random() * 0.08, 0.1, 1900 * r, 1200, 0.07); }
  }
  /** Somebody plays the little piano: a slow phrase, never quite the same. */
  song() { const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime + 0.05, S = [0, 2, 4, 7, 9, 12, 14, 16], key = [261.6, 293.7, 246.9][Math.floor(Math.random() * 3)], hit = (at, n, v, d) => { for (const [k, a] of [[1, 1], [2, 0.32], [3, 0.1], [4.02, 0.05]]) { const o = c.createOscillator(), g = c.createGain(); o.type = k === 1 ? 'triangle' : 'sine'; o.frequency.value = key * 2 ** (n / 12) * k; g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(v * a, t + at + 0.008); g.gain.exponentialRampToValueAtTime(0.0004, t + at + d / Math.sqrt(k)); o.connect(g).connect(this.bus.fx); o.onended = () => g.disconnect(); o.start(t + at); o.stop(t + at + d); } }; let i = 3; for (let bar = 0; bar < 4; bar++) { const b = [0, -3, 5, 7][bar] - 12; [0, 7, 12, 16].forEach((n, k) => hit(bar * 2.4 + k * 0.3, b + n, 0.13, 2.2)); for (let k = 0; k < 4; k++) { i = Math.max(0, Math.min(7, i + Math.floor(Math.random() * 5) - 2)); if (k !== 3 || bar % 2 === 0) hit(bar * 2.4 + k * 0.6, S[bar === 3 && k === 2 ? 5 : i], 0.2, 1.8); } } this.score.duck(10); }
  /** A bronze bell, for the summit and the chapel. */
  bell(v = 1, k = 1) { const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime; for (const [f, a, d] of [[0.5, 0.3, 5], [1, 0.34, 3.6], [1.19, 0.16, 2.6], [1.5, 0.12, 2], [2, 0.16, 1.7], [2.74, 0.07, 1], [3.76, 0.04, 0.6]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 392 * k * f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v * 0.5, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, t + d); o.connect(g).connect(this.bus.fx); o.onended = () => g.disconnect(); o.start(t); o.stop(t + d); } }
  /** How hard it blows and rains. */
  air(wind, rain) { if (!this.c || this.air0 === wind && this.air1 === rain) return; this.air0 = wind; this.air1 = rain; const t = this.c.currentTime; this.gale.setTargetAtTime(Math.max(0, wind - 0.7) * 0.05, t, 1.2); this.drops.setTargetAtTime(0.075 * rain, t, 0.5); }
  /** Picks the piece for where you are and what is happening. */
  mood(id, mode) { if (this.score && this.c.state === 'running') this.score.mood(id, mode); }
  /** Plays one take of an effect, never the same take twice running, a shade higher or lower each time. */
  play(k, v = 1, rate = 1, late = 0) {
    const c = this.c, L = this.bank.get(k); if (!L?.length || c.state !== 'running' || v < 0.05 || this.live > 22) return; const t = c.currentTime + late, was = this.last.get(k); if (was && Math.abs(t - was.t) < 0.03) return;
    let i = Math.floor(Math.random() * L.length); if (was && L.length > 1 && i === was.i) i = (i + 1) % L.length; this.last.set(k, { i, t });
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = L[i]; s.playbackRate.value = STINGS.includes(k) ? 1 : rate * (0.94 + Math.random() * 0.12); g.gain.value = (GAIN[k] ?? 0.6) * Math.min(1.2, v); s.connect(g).connect(this.bus.fx); this.live++; s.onended = () => { this.live--; g.disconnect(); }; s.start(t);
    if (k === 'level' || k === 'win' || k === 'event' || k === 'dead') this.score.duck(k === 'event' ? 2 : 2.6);
  }
}
