// The quickbar: F1 to F9 and 1 to 0 in one strip, with pages for the F keys. A slot holds a skill ({ s }), something from the bag ({ k }), a piece of gear ({ g }), a mount ({ m }) or an action ({ a }).
import { ITEMS, MOUNT, SLOT_NAME, skillsOf, fullName, rank, catOf } from '/shared/data.js';
import { el } from './dom.js';
import { skillIcon, itemIcon } from './icons.js';
import { tile, framed } from './inventory.js';

export const SLOT_KEYS = [...Array.from({ length: 9 }, (_, i) => `F${i + 1}`), ...'1234567890'].map(k => ({ k, code: k.length > 1 ? k : `Digit${k}` }));
const START = { 15: 'potion', 16: 'tonic', 17: 'berry', 18: 'bread' }, usable = it => it && (!it.k || !!(ITEMS[it.k].use || ITEMS[it.k].food || ITEMS[it.k].wear)), now = () => performance.now() / 1000;

const art = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#fff6dc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/** Things to do that are not skills or items. */
const ACT = {
  ride: ['Ride', 'Get on or off the mount you use now (R)', art('<path d="M4 20c0-5 2-7 5-8l-1-5 4 2 5-5 3 7-2 3-3-1c0 3 1 5 1 7"/><circle cx="15.5" cy="8" r=".6"/>')],
  cart: ['Horse and carriage', 'Hitch up or step down (T)', art('<circle cx="8" cy="17" r="4"/><path d="M8 13v8M4 17h8M3 11h14l3-6M12 17h9"/><circle cx="19" cy="18" r="2.4"/>')],
  auto: ['Auto-hunt', 'Fight, loot and drink potions by yourself (G)', art('<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r="1.4"/>')],
  sit: ['Sit', 'Heal faster (Z)', art('<path d="M7 3v11h10M7 14v7M17 14v7M7 9h6"/>')],
  lie: ['Lie down', 'Heal faster still (X)', art('<path d="M3 6v13M3 15h18v4M21 15c0-4-3-5-10-5"/><circle cx="7" cy="11" r="1.8"/>')],
  eat: ['Eat', 'The best meal in your bag (F)', art('<path d="M7 3v6M4 3v4c0 4 6 4 6 0V3M7 10v11M17 3c-4 3-3 8 0 9v9"/>')],
};
export const PAGES = 4;

export class Quickbar {
  constructor(hud) {
    this.hud = hud; this.g = hud.g; this.cd = {}; this.root = el('div', { id: 'quick', cls: 'ia' }); let drag = null, ghost = null;
    this.cells = SLOT_KEYS.map(({ k }, i) => { const pic = el('div', { cls: 'pic' }), n = el('b', {}), cd = el('div', { cls: 'qcd', style: '--p:1' }), e = el('button', { cls: 'q', 'data-q': i, 'aria-label': `Quick slot ${k}` }, pic, cd, n, el('kbd', {}, k)); return { e, pic, n, cd }; }); this.pageN = el('b', {}, '1'); const turn = (d, t, c) => el('button', { cls: 'turn', 'aria-label': t, title: `${t} (the \` key turns too)`, onclick: () => this.turn(d) }, c);
    this.root.append(el('div', { cls: 'strip' }, el('div', {}, this.cells.slice(0, 9).map(c => c.e), el('div', { cls: 'page' }, turn(1, 'Next page', '▲'), this.pageN, turn(-1, 'Page before', '▼'))), el('div', {}, this.cells.slice(9).map(c => c.e), el('button', { cls: 'q set', 'aria-label': 'Set up the quickbar', title: 'Set up the quickbar (V)', onclick: () => this.setup() }, el('i', {}, '+')))));
    this.root.addEventListener('wheel', e => { e.stopPropagation(); this.turn(e.deltaY > 0 ? 1 : -1); }, { passive: true }); this.page = 0; this.pages = []; this.sel = -1;
    this.root.addEventListener('contextmenu', e => { e.preventDefault(); const i = this.at(e.target); if (i >= 0) this.choose(i); });
    this.root.addEventListener('pointerdown', e => { const i = this.at(e.target); if (i < 0 || e.button) return; e.preventDefault(); drag = { i, x: e.clientX, y: e.clientY }; });
    addEventListener('pointermove', e => { if (!drag) return; if (!ghost && this.slots[drag.i] && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) ghost = document.body.appendChild(el('div', { id: 'ghost', svg: this.picture(this.slots[drag.i]) })); if (ghost) ghost.style.transform = `translate(${e.clientX - 26}px,${e.clientY - 26}px)`; });
    addEventListener('pointerup', e => { if (!drag) return; const { i } = drag, moved = !!ghost; drag = null; ghost?.remove(); ghost = null; if (!moved) return this.slots[i] && this.hud.kind !== 'quick' ? this.press(i) : this.choose(i); const to = this.at(document.elementFromPoint(e.clientX, e.clientY)); if (to < 0) return this.put(i, null); const a = this.slots[i]; this.slots[i] = this.slots[to]; this.slots[to] = a; this.save(); });
    addEventListener('pointercancel', () => { drag = null; ghost?.remove(); ghost = null; }); this.slots = SLOT_KEYS.map(() => null);
  }
  at(t) { const c = t?.closest?.('.q[data-q]'); return c ? +c.dataset.q : -1; }
  /** Reads what this character keeps on the bar; new skills find a free number by themselves. */
  load(name, y) {
    this.key = `pr.quick.${name}`; let o = null; try { o = JSON.parse(localStorage.getItem(this.key)); } catch {} const first = !Array.isArray(o?.s), ok = q => q && (q.s || q.g || q.k && ITEMS[q.k] || MOUNT[q.m] || ACT[q.a]) ? q : null; this.slots = SLOT_KEYS.map((_, i) => first ? null : ok(o.s[i])); this.page = Math.min(PAGES - 1, Math.max(0, o?.page | 0)); this.pages = Array.from({ length: PAGES }, (_, n) => Array.from({ length: 9 }, (_, i) => ok(o?.pages?.[n]?.[i]))); this.known = new Set(first ? [] : o.known); if (first) for (const [i, k] of Object.entries(START)) this.slots[i] = { k };
    skillsOf(y).forEach((s, i) => { if (!i || this.known.has(s.id)) return; this.known.add(s.id); if (this.slots.some(q => q?.s === s.id)) return; const at = !this.slots[8 + i] ? 8 + i : this.slots.findIndex(q => !q); if (at >= 0) this.slots[at] = { s: s.id }; }); this.save();
  }
  save() { this.pages[this.page] = this.slots.slice(0, 9); try { localStorage.setItem(this.key, JSON.stringify({ s: this.slots, pages: this.pages, page: this.page, known: [...this.known] })); } catch {} this.draw(); this.hud.skillKeys?.(); }
  put(i, q) { this.slots[i] = q; this.save(); }
  /** Turns the F keys to another page. */
  turn(d) { this.pages[this.page] = this.slots.slice(0, 9); this.page = (this.page + d + PAGES) % PAGES; this.slots.splice(0, 9, ...this.pages[this.page]); this.pageN.textContent = this.page + 1; this.save(); this.g.sound?.play('ui'); if (this.hud.kind === 'quick') this.choose(this.sel); }
  /** What to keep for something dragged here: a stack goes by its kind, gear by itself. */
  drop(i, it) { if (!usable(it)) { this.hud.toast('That has no use from the quickbar.', 'bad'); return; } this.put(i, it.k ? { k: it.k } : { g: it.id }); this.g.sound?.play('ui'); }
  gear(id) { const y = this.g.you; return Object.values(y.equip).find(e => e?.id === id) ?? y.inv.find(e => e?.id === id); }
  skill(id) { return skillsOf(this.g.you).findIndex(s => s.id === id); }
  picture(q) { if (q.s) { const s = skillsOf(this.g.you)[this.skill(q.s)]; return s ? skillIcon(s) : ''; } if (q.a) return ACT[q.a][2]; const it = q.m ? { k: 'm_' + q.m } : q.k ? { k: q.k } : this.gear(q.g); return it ? itemIcon(it) : ''; }
  worn(k) { const w = this.g.you.wear ?? {}, D = ITEMS[k]; return !!D?.wear && w[D.wear] === k.slice(2); }
  rides(m) { const y = this.g.you; return y.horse === m || !!y.stable?.includes(m); }
  count(k) { return this.g.you.inv.reduce((n, i) => n + (i?.k === k ? i.n ?? 1 : 0), 0); }
  draw() {
    const y = this.g.you; if (!y) return; this.pageN.textContent = this.page + 1; this.slots.forEach((q, i) => {
      const c = this.cells[i], it = q && (q.k || q.g) && (q.k ? { k: q.k } : this.gear(q.g)), worn = q?.g ? Object.values(y.equip).some(e => e?.id === q.g) : q?.m ? y.horse === q.m : q?.k && this.worn(q.k), n = q?.k ? this.count(q.k) : 0, s = q?.s && skillsOf(y)[this.skill(q.s)], sig = JSON.stringify([q, !!it, !!s]); if (c.sig !== sig) { c.sig = sig; c.pic.innerHTML = q ? this.picture(q) : ''; c.e.className = `q ${q ? 'on' : ''} ${q?.s || q?.a ? 'skill' : ''} ${it && framed(it) ? 'gem' : ''}`; c.e.style.setProperty('--r', it ? tile(it) : '#6b4a2c'); }
      c.n.textContent = q?.k && !ITEMS[q.k].wear ? n : ''; c.e.classList.toggle('sel', i === this.sel); c.e.classList.toggle('none', !!q && (q.k ? !n && !worn : q.g ? !it : q.m ? !this.rides(q.m) : q.a ? false : !s)); c.e.classList.toggle('worn', !!worn); c.e.title = !q ? 'Empty. Click to choose, or drag something here.' : (q.a ? `${ACT[q.a][0]}: ${ACT[q.a][1]}` : q.m ? `${MOUNT[q.m].name}: ride it, or get off` : s ? `${s.name}: ${s.desc}` : it ? it.k ? `${ITEMS[it.k].name}: ${ITEMS[it.k].desc}` : fullName(it) : 'No longer yours') + '  ·  right click to change it, drag it off to empty the slot';
    });
  }
  cool(k, s) { this.cd[k] = { end: now() + s, dur: s || 1 }; }
  press(i) {
    const q = this.slots[i], c = this.cells[i], y = this.g.you; if (!q || this.g.me.dead) return; c.e.classList.add('hit'); setTimeout(() => c.e.classList.remove('hit'), 100);
    if (q.s) { const n = this.skill(q.s); if (n >= 0) this.g.cast(n); return; } if (q.g) { const it = y.inv.find(e => e?.id === q.g); const on = Object.entries(y.equip).find(e => e[1]?.id === q.g); if (it) this.g.send({ t: 'equip', id: q.g }); else if (on) this.g.send({ t: 'unequip', s: on[0] }); else this.hud.toast('You no longer have that.', 'bad'); return; }
    if (q.a) return this.g.act(q.a); if (q.m) { if (!this.rides(q.m)) return this.hud.toast(`You do not own the ${MOUNT[q.m].name} yet.`, 'bad'); if (y.horse !== q.m) this.g.send({ t: 'stable', n: q.m }); this.g.act('ride'); return; }
    if (this.worn(q.k)) return this.g.send({ t: 'wear', off: ITEMS[q.k].wear }); const at = y.inv.findIndex(e => e?.k === q.k); if (at < 0) return this.hud.toast(`You are out of ${ITEMS[q.k].name}.`, 'bad'); this.g.send({ t: 'use', i: at });
  }
  /** Skills know when they are ready from the round buttons; items from the last use. */
  frame(sap) {
    const t = now(); this.slots.forEach((q, i) => { const c = this.cells[i]; if (!q || q.g || q.m || q.a) { if (c.p !== '1') { c.p = '1'; c.cd.style.setProperty('--p', '1'); } return; } const n = q.s ? this.skill(q.s) : -1, k = q.s ? this.hud.sk?.[n] : this.cd[q.k], l = k ? k.end - t : 0, p = l > 0 ? (1 - l / k.dur).toFixed(2) : '1', dry = q.s && n >= 0 && (sap < this.hud.L[n].cost || this.g.you.level < this.hud.L[n].lv); if (c.p !== p) { c.p = p; c.cd.style.setProperty('--p', p); } if (c.dry !== dry) { c.dry = dry; c.e.classList.toggle('dry', !!dry); } });
  }
  /** Opens the window on the first free slot. */
  setup() { if (this.hud.kind === 'quick') return this.hud.close(); const i = this.slots.indexOf(null); this.choose(i < 0 ? 0 : i); }
  /** A window to pick what goes in a slot. It stays open and moves on to the next free one, so the whole bar is quick to fill. */
  choose(i) {
    const y = this.g.you, h = this.hud, seen = new Set(), pick = q => { this.slots[i] = q; const n = this.slots.findIndex((s, j) => !s && j > i), at = q ? n < 0 ? this.slots.indexOf(null) : n : i; this.sel = at < 0 ? i : at; this.save(); this.g.sound?.play('ui'); this.choose(this.sel); };
    const card = (q, pic, name, sub, r) => { const on = this.slots.some(s => s && JSON.stringify(s) === JSON.stringify(q)); return el('button', { cls: 'it ware2', onclick: () => pick(q) }, el('div', { cls: `cell full ${q.k && framed(q) ? 'gem' : ''}`, style: `--r:${r}`, svg: pic }), el('div', {}, el('b', { style: 'color:#ffd77a' }, name), el('small', {}, on ? `On the bar  ·  ${sub}` : sub))); };
    const all = [...y.inv, ...['fly', 'cos'].filter(w => y.wear?.[w]).map(w => ({ k: (w === 'fly' ? 'y_' : 'o_') + y.wear[w] })), ...Object.values(y.equip)].filter(it => { if (!usable(it) || it.k && seen.has(it.k)) return false; if (it.k) seen.add(it.k); return true; }), of = f => all.filter(f).map(it => card(it.k ? { k: it.k } : { g: it.id }, itemIcon(it), it.k ? ITEMS[it.k].name : fullName(it), it.k ? this.worn(it.k) ? 'Wearing' : ITEMS[it.k].wear ? 'Owned' : `${this.count(it.k)} in your bag` : `${SLOT_NAME[it.slot]}${Object.values(y.equip).includes(it) ? ', wearing' : ''}`, tile(it)));
    const T = { skill: ['Skills', () => skillsOf(y).map(s => card({ s: s.id }, skillIcon(s), s.name, rank(y, s) ? s.desc : `Opens at level ${s.lv}`, '#7fae4a')), ''], food: ['Food and drinks', () => of(it => it.k && !ITEMS[it.k].wear), 'Nothing to eat or drink in your bag. Lina in Dawnmeadow sells potions.'], gear: ['Gear', () => of(it => !it.k), 'No gear yet.'], wear: ['Wings and costumes', () => of(it => it.k && ITEMS[it.k].wear), 'None yet. The Wings and Wardrobes trader in every town sells them.'], mount: ['Mounts', () => Object.entries(MOUNT).filter(([m]) => this.rides(+m)).map(([m, D]) => card({ m: +m }, itemIcon({ k: 'm_' + m }), D.name, y.horse === +m ? 'You use this one' : 'Owned', D.c ?? '#c98a4a')), 'None yet. Tame a wild horse west of the village, or see the Wings and Wardrobes trader in any town.'], act: ['Actions', () => Object.entries(ACT).map(([a, [n, d, p]]) => card({ a }, p, n, d, '#7fae4a')), ''] }, tab = this.tab ??= 'skill', L = T[tab][1]();
    if (h.kind && h.kind !== 'quick') { h.onclose?.(h.kind); h.onclose = null; } this.sel = i; h.redraw = () => this.choose(this.sel); h.open('quick', `Quickbar: ${SLOT_KEYS[i].k}${i < 9 ? `, page ${this.page + 1}` : ''}`, 'Pick what goes in the bright slot, or click another slot on the bar. You can also drag things there from your bag.', el('div', { cls: 'seg tabsrow' }, Object.entries(T).map(([k, [n]]) => el('button', { 'aria-pressed': String(k === tab), onclick: () => { this.tab = k; this.choose(this.sel); } }, n))), el('div', { cls: 'scroll' }, L.length ? el('div', { cls: 'grid' }, L) : el('p', { cls: 'hintline' }, T[tab][2]), this.slots[i] && el('div', { cls: 'row', style: 'margin-top:14px' }, el('button', { cls: 'go alt', onclick: () => pick(null) }, 'Empty this slot'))));
    h.onclose = () => { this.sel = -1; this.draw(); }; this.draw();
  }
}
