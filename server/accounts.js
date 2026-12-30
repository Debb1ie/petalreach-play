/** Accounts, each holding up to four characters. Where they are kept is up to the class that extends this one, through flush(). */
export class Accounts {
  constructor(data) {
    this.data = Object.assign(Object.create(null), data); this.dirty = false;
    this.names = new Map(); // character name -> [account, position]
    for (const [k, r] of Object.entries(this.data)) { if (r.char) { r.chars = [{ name: r.name, ...r.char }]; delete r.char; this.dirty = true; } r.chars ??= []; this.index(k); }
  }
  index(key) { for (const [n, [k]] of this.names) if (k === key) this.names.delete(n); this.data[key].chars.forEach((c, i) => this.names.set(c.name.toLowerCase(), [key, i])); }
  taken(name) { return this.names.has(name.toLowerCase()); }
  addChar(rec, char) { if (this.taken(char.name)) return false; rec.chars.push(char); this.index(rec.name.toLowerCase()); this.dirty = true; this.flush(); return true; }
  dropChar(rec, i) { rec.chars.splice(i, 1); this.index(rec.name.toLowerCase()); this.dirty = true; this.flush(); }
  get(name) { return this.data[name.toLowerCase()]; }
  put(name, char) { const at = this.names.get(name.toLowerCase()); if (at) { this.data[at[0]].chars[at[1]] = { name, ...char }; this.dirty = true; } }
  open(name, more) { const key = name.toLowerCase(); if (this.data[key]) return null; this.data[key] = { name, ...more }; this.index(key); this.dirty = true; this.flush(); return this.data[key]; }
  flush() {}
}
