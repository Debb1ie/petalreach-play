// Title screen: quick guest play, sign in, choosing among your characters and making a new one.
import { CLASSES, JOBS, LOOK, DEFAULT_LOOK, FIGURINE, NAMES, HAT_UNLOCK, className } from '/shared/data.js';
import { region } from '/shared/world.js';
import { el } from './dom.js';
import { icon } from './icons.js';
import { lookPicker } from './panels.js';
import { SOLO } from './solo.js';

const HUES = { thornguard: 0.965, sunweaver: 0.11, mender: 0.4 }, pick = L => L[Math.floor(Math.random() * L.length)], $ = id => document.getElementById(id);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { localStorage.setItem(k, JSON.stringify(v)); } };
// Guests never see a password: the browser makes up a name and a random key, and keeps both for next time.
const guest = () => store.get('pr.guest'), newGuest = () => ({ name: pick(NAMES) + Math.floor(1000 + Math.random() * 9000), pass: [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('') });
const badge = (k, s = 44) => icon(CLASSES[k].skills[1].id).replace('<svg', `<svg style="background:${CLASSES[k].color};border-radius:50%;padding:7px;box-sizing:border-box;width:${s}px;height:${s}px"`);

/** net: {connect(auth), send(msg)}; show(info|null) puts a hero in front of the camera. */
export class Title {
  constructor(net, show, sound) { this.net = net; this.show = show; this.sound = sound; this.mode = 'guest'; this.ready = false; this.screen = 'gate'; this.box = $('gate'); this.gate(); }
  set(...kids) { this.box.replaceChildren(...kids.flat().filter(Boolean)); }
  say(m) { const p = $('gatemsg'); if (p) p.textContent = m ?? ''; }
  progress(t) { this.wait = t; const b = $('enter'); if (b && !this.ready) b.textContent = t; }
  done() { this.ready = true; this.gate(); }
  fail(m) { this.set(el('h2', {}, 'Could not start'), el('p', { id: 'gatemsg' }, m)); }

  // ---- first page
  gate() {
    this.screen = 'gate'; this.show(null); document.body.classList.remove('making'); const g = guest(), login = this.mode === 'login';
    const f = el('form', { onsubmit: e => { e.preventDefault(); if (this.ready) this.go(); } },
      !SOLO && el('div', { cls: 'tabs', role: 'tablist' }, [['guest', 'Play now'], ['login', 'Sign in']].map(([k, t]) => el('button', { type: 'button', role: 'tab', 'data-mode': k, 'aria-selected': String(this.mode === k), onclick: () => { this.mode = k; this.gate(); } }, t))),
      login ? [el('label', {}, 'Name', el('input', { id: 'name', name: 'username', maxlength: 14, autocomplete: 'username', spellcheck: 'false', required: true, value: localStorage.getItem('pr.name') ?? '' })), el('label', {}, 'Password', el('input', { id: 'pass', name: 'password', type: 'password', maxlength: 100, autocomplete: 'current-password', required: true }))] : el('p', { id: 'back' }, g ? 'Welcome back. Your characters are saved in this browser.' : 'No account needed. Make a character and step into the meadow.'),
      el('p', { id: 'gatemsg', role: 'alert' }), el('button', { id: 'enter', type: 'submit', disabled: !this.ready }, this.ready ? login ? 'Sign in' : g ? 'Continue' : 'Create a character' : this.wait ?? 'Growing the world…'), !login && g && el('button', { id: 'pick', type: 'button', cls: 'go alt', disabled: !this.ready, onclick: () => this.go(true) }, 'My characters')); this.set(f);
  }
  async go(list) {
    const b = $('enter'); b.disabled = true; this.say(''); this.sound.start(); const last = store.get('pr.slot') ?? 0;
    try {
      if (this.mode === 'login') { const n = $('name').value.trim(); await this.net.connect({ t: 'auth', mode: 'login', name: n, pass: $('pass').value }); localStorage.setItem('pr.name', n); return; }
      const g = guest(); if (g) return await this.net.connect({ t: 'auth', mode: 'login', ...g, ...(list ? {} : { enter: last }) });
      for (let i = 0; ; i++) { const q = newGuest(); try { await this.net.connect({ t: 'auth', mode: 'create', ...q }); store.set('pr.guest', q); return; } catch (e) { if (i > 3 || !/taken/.test(e.message)) throw e; } }
    } catch (e) { b.disabled = false; this.say(e.message); }
  }

  // ---- choosing a character
  chars(m) { this.list = m.list; this.max = m.max; if (!m.list.length) return this.make(); this.at = Math.min(store.get('pr.slot') ?? 0, m.list.length - 1); this.choose(); }
  choose() {
    this.screen = 'choose'; globalThis.__petal.view = 'body'; document.body.classList.add('making'); const c = this.list[this.at]; this.show({ cls: c.cls, job: c.job, look: c.look, vis: c.vis }); this.sure = false;
    const kill = el('button', { type: 'button', cls: 'go alt s', onclick: () => { if (!this.sure) { this.sure = true; kill.textContent = `Delete ${c.name} forever?`; return; } this.net.send({ t: 'delete', i: this.at, name: c.name }); } }, 'Delete');
    this.set(el('h2', {}, 'Your characters'), el('div', { cls: 'slotlist' }, Array.from({ length: this.max }, (_, i) => { const q = this.list[i]; return q ? el('button', { type: 'button', cls: 'slot', 'aria-pressed': String(i === this.at), onclick: () => { this.at = i; this.choose(); }, ondblclick: () => this.play(i) }, el('div', { svg: badge(q.cls) }), el('b', {}, q.name), el('span', {}, `Level ${q.level} ${className(q)}  ·  ${region(q.rg ?? 'dawn').name}`)) : el('button', { type: 'button', cls: 'slot empty', onclick: () => this.make() }, el('div', { cls: 'plusc' }, '+'), el('b', {}, 'New character'), el('span', {}, 'Empty slot')); })), el('p', { id: 'gatemsg', role: 'alert' }), el('button', { id: 'enter', type: 'button', onclick: () => this.play(this.at) }, `Play as ${c.name}`), el('div', { cls: 'row' }, kill, el('button', { type: 'button', cls: 'go alt s', onclick: () => location.reload() }, 'Back')));
  }
  play(i) { store.set('pr.slot', i); $('enter').disabled = true; this.net.send({ t: 'enter', i }); }

  // ---- making one
  roll() { const L = { ...DEFAULT_LOOK, hue: Math.round(Math.random() * 100) / 100, height: 0.92 + Math.random() * 0.16, build: 0.9 + Math.random() * 0.2 }; for (const [k, v] of Object.entries(LOOK)) L[k] = Math.floor(Math.random() * v.length); if (HAT_UNLOCK[L.hat] || Math.random() < 0.5) L.hat = 1; if (Math.random() < 0.4) L.hairB = pick(LOOK.hairC); L.hairA = null; L.split = 0.45 + Math.random() * 0.4; if (Math.random() < 0.5) L.acc = 0; if (Math.random() < 0.7) L.skin %= 9; if (L.hair === 0 && Math.random() < 0.7) L.hair = 3; return L; }
  make() {
    this.screen = 'make'; document.body.classList.add('making'); let cls = 'thornguard'; const look = { ...FIGURINE.Girl }, see = () => this.show({ cls, look: globalThis.__petal.view === 'head' ? { ...look, hat: 1 } : look }); const name = el('input', { id: 'cname', maxlength: 14, spellcheck: 'false', autocomplete: 'off', required: true, value: pick(NAMES) + Math.floor(100 + Math.random() * 900) }); 
    const call = el('div', { id: 'callings', role: 'radiogroup', 'aria-label': 'Calling' }, Object.entries(CLASSES).map(([k, c]) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(k === cls), onclick: e => { cls = k; if (look.outfit !== 5) look.hue = HUES[k]; for (const b of call.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); see(); } }, el('div', { style: 'grid-row:1/3', svg: badge(k) }), el('b', {}, `${c.name}  · ${c.tag.split(' · ')[1]}`), el('span', {}, `${c.blurb} Later: ${Object.values(JOBS).filter(j => j.base === k).map(j => j.name).join(' or ')}.`))));
    const looks = lookPicker(look, [], see, { cls: () => cls, first: ['Calling', call], see: v => { globalThis.__petal.view = v; see(); } });
    this.set(el('form', { onsubmit: e => { e.preventDefault(); $('enter').disabled = true; this.say(''); store.set('pr.slot', this.list?.length ?? 0); this.net.send({ t: 'make', name: name.value.trim(), cls, look }); } }, el('div', { cls: 'row top' }, el('h2', {}, 'New character'), el('button', { type: 'button', id: 'dice', cls: 'go alt s', onclick: () => { Object.assign(look, this.roll()); looks.redraw(); see(); } }, 'Surprise me')), el('label', {}, 'Name', name), looks, el('p', { id: 'gatemsg', role: 'alert' }), el('div', { cls: 'row' }, el('button', { id: 'enter', type: 'submit' }, 'Enter the world'), el('button', { type: 'button', cls: 'go alt s', onclick: () => this.list?.length ? this.choose() : location.reload() }, 'Back')))); see();
  }
  no(m) { this.say(m); const b = $('enter'); if (b) b.disabled = false; }
}
