// What makes each land and its capital its own: the plan of the streets, what stands about in them, and the woods outside.
// Plain data and pure placement; shared/world.js hands in the tools so that server and browser agree on every trunk and wall.

/** Woods grown on top of the scattered trees. kinds: [style, share, colours]. n = how many are wanted, rim = how thick they stand along the edge, inner = trees inside the town. */
const PURPLE = ['#b48cf2', '#c4a0f7', '#a378ea', '#ac7fe6'], LEAF = ['#87ba07', '#97ca0b', '#6da601', '#a8d420'], PINE = ['#3f8a3c', '#4c9a40', '#357a3a', '#5aa648'];
export const WOODS = {
  dawn: { n: 300, inner: 8, rim: 0.5, kinds: [['broad', 4, [...PURPLE, ...LEAF, '#e58a58', '#d97546']], ['birch', 4, ['#b5d63a', '#e8c04a', '#97ca0b']], ['shroom', 2, ['#e2574c', '#e58a3a', '#b06fe0']], ['pine', 3, PINE]], bushes: 60 },
  haven: { n: 430, inner: 12, rim: 0.7, kinds: [['broad', 4, ['#f7a8cc', '#ffc0dc', '#f7b8d8', '#a8d420']], ['birch', 3, ['#ffd6e6', '#cfe08a', '#b5d63a']], ['willow', 2, ['#9ccc4a', '#f7b8d8', '#b8d86a']], ['cypress', 2, ['#4c9a40', '#5aa648']]], bushes: 60 },
  verdant: { n: 540, inner: 14, rim: 0.9, kinds: [['pine', 6, PINE], ['broad', 3, [...LEAF, '#b48cf2']], ['birch', 3, ['#a8d420', '#87ba07', '#d8c84a']], ['willow', 1, ['#7db83a', '#96c84a']]], bushes: 80 },
  frost: { n: 430, inner: 10, rim: 1, kinds: [['pine', 9, ['#e4f4fb', '#d2ecf6', '#4f8a7a', '#6aa39a']], ['birch', 2, ['#cfe6f4', '#e8c8d0']], ['dead', 1, ['#7a6a62']]], bushes: 30 },
  solara: { n: 260, inner: 12, rim: 0.4, kinds: [['cactus', 5, ['#5f9a4e', '#6faa55']], ['palm', 4, ['#7fae3e', '#94bc4a']], ['cypress', 2, ['#6f8f4a', '#7f9f52']]], oasis: 'palm', bushes: 40 },
  thal: { n: 400, inner: 14, rim: 0.6, kinds: [['coral', 4, ['#ff7f9f', '#ffb35c', '#c48cff', '#6fe0c8']], ['kelp', 4, ['#3f8f5a', '#5aa04a', '#7fae4a']], ['tubes', 4, ['#ff9fd0', '#ffd257', '#7fd8ff', '#b48cf2']]], bushes: 40 },
  ember: { n: 340, inner: 6, rim: 0.9, kinds: [['dead', 5, ['#3a2a26', '#4a332c', '#6a3a28']], ['pine', 3, ['#5a3a30', '#8a4a30', '#a8502c']], ['cypress', 1, ['#c2582c', '#a84a28']]], bushes: 30 },
  shadow: { n: 420, inner: 10, rim: 0.8, kinds: [['dead', 5, ['#4a4250', '#3d3844', '#54485a']], ['willow', 3, ['#4a6a5a', '#5a5478', '#3f5a52']], ['shroom', 2, ['#5fd0b0', '#8a6ae0', '#4aa0c8']], ['pine', 2, ['#3a4a48', '#46505a']]], bushes: 40 },
  isle: { n: 1250, inner: 12, rim: 0.35, kinds: [['palm', 4, ['#7fae3e', '#94bc4a']], ['broad', 3, ['#87ba07', '#a8d420']]], bushes: 170, areas: {
    amber: [['broad', 5, ['#e08a2a', '#d8641f', '#e8a83a', '#c8482a', '#f0b84a']], ['birch', 4, ['#f0b83a', '#e8902a', '#f4cc5a']], ['willow', 1, ['#d89a3a', '#c87a2a']], ['shroom', 1, ['#e2574c', '#d8843a']]],
    smile: [['broad', 4, ['#97ca0b', '#a8d420', '#f7b8d8', '#87ba07']], ['birch', 3, ['#b5d63a', '#cfe08a']], ['palm', 2, ['#7fae3e', '#94bc4a']], ['willow', 1, ['#9ccc4a', '#b8d86a']]],
    grave: [['dead', 6, ['#4a4250', '#3d3844', '#54485a']], ['willow', 2, ['#4a6a5a', '#3f5a52']], ['pine', 2, ['#3a4a48', '#46505a']]],
    maw: [['dead', 1, ['#3a2a26', '#4a332c', '#2f2220']]],
    titan: [['cypress', 4, ['#5f8a3a', '#6f9a46', '#557a38']], ['broad', 3, ['#7a9a3a', '#97a84a', '#6f8f34']], ['palm', 1, ['#7fae3e']]] }, share: { maw: 0.3, titan: 0.6, grave: 0.8 } },
  aether: { n: 230, inner: 8, rim: 0.5, kinds: [['broad', 3, ['#ffd98a', '#ffe9b0', '#f7b8d8', '#b9a0ff']], ['cypress', 3, ['#cfe08a', '#a8c870']], ['birch', 3, ['#ffe9b0', '#f7c8dc', '#e8d070']]], bushes: 40 },
};

/** The shape of each capital. plan = how houses stand; wall = what surrounds it; about = [thing, how many, where]. */
export const TOWNS = {
  dawn: { about: [['toadstool', 9, 'edge'], ['patch', 5, 'edge'], ['hay', 4, 'edge'], ['picket', 8, 'edge'], ['barrels', 3, 'in'], ['bench', 4, 'road'], ['stall', 2, 'in']] },
  haven: { plan: 'greens', about: [['fountain', 2, 'in'], ['flowerbed', 10, 'road'], ['rosearch', 4, 'gate'], ['hive', 4, 'edge'], ['picket', 14, 'edge'], ['bench', 5, 'in'], ['stall', 2, 'in']] },
  verdant: { plan: 'rings', wall: 'stone', about: [['stall', 5, 'in'], ['banner', 6, 'gate'], ['hay', 3, 'edge'], ['barrels', 5, 'any'], ['planter', 6, 'road']] },
  frost: { plan: 'rows', about: [['bonfire', 3, 'in'], ['snowman', 4, 'edge'], ['woodpile', 6, 'any'], ['icelamp', 10, 'road'], ['fishrack', 4, 'edge'], ['sled', 3, 'edge']] },
  solara: { plan: 'grid', wall: 'mud', about: [['pool', 1, 'any'], ['bazaar', 8, 'in'], ['pots', 9, 'any'], ['obelisk', 4, 'gate'], ['rug', 5, 'any']] },
  thal: { plan: 'spiral', about: [['clam', 5, 'in'], ['coralarch', 4, 'gate'], ['vent', 6, 'edge'], ['urchin', 9, 'road'], ['anchor', 2, 'edge']] },
  ember: { plan: 'tiers', about: [['canal', 7, 'edge'], ['gear', 5, 'any'], ['anvil', 5, 'in'], ['ore', 7, 'any'], ['stack', 4, 'edge']] },
  shadow: { plan: 'crooked', about: [['tomb', 16, 'edge'], ['ironfence', 12, 'edge'], ['lanternpost', 8, 'road'], ['coffin', 4, 'any'], ['angel', 3, 'gate']] },
  isle: { plan: 'rings', about: [['parol', 10, 'road'], ['stall', 3, 'in'], ['pots', 5, 'any'], ['fishrack', 4, 'edge'], ['flowerbed', 6, 'road'], ['banca', 3, 'edge'], ['barrels', 3, 'in'], ['bench', 4, 'in']] },
  aether: { plan: 'halo', about: [['colonnade', 7, 'edge'], ['hovering', 7, 'any'], ['starpool', 2, 'in'], ['planter', 6, 'road'], ['banner', 3, 'gate']] },
};
/** How much room each thing needs, and how much of it is solid (0 = walk through). */
export const THING = {
  toadstool: [1.5, 0.7], patch: [1.9, 0], hay: [1.2, 0.95], picket: [1.6, 0], barrels: [1, 0.8], bench: [0.9, 0.7], stall: [1.8, 1.5], fountain: [2.1, 1.8], flowerbed: [1, 0], rosearch: [1.5, 0], hive: [0.8, 0.5], banner: [0.5, 0.25], planter: [0.7, 0.6],
  gatehouse: [4.6, 1],
  parol: [0.5, 0.25], banca: [2.2, 1.1], lamppost: [0.6, 0.25], leafpile: [1.3, 0], campsite: [2.6, 1], bigflower: [1, 0.35], pillar: [1.3, 0.9], ruinarch: [2.8, 0], slab: [1.8, 1.3], giantstep: [4.2, 3.4], obsidian: [1.7, 1.2], lavarock: [1.5, 1.2], skullpike: [0.6, 0.3], bones: [2.6, 0],
  bonfire: [1.3, 0.9], snowman: [0.8, 0.6], woodpile: [1.1, 0.95], icelamp: [0.5, 0.35], fishrack: [1.3, 0.9], sled: [1.2, 0.8], bazaar: [2, 1.4], pots: [0.9, 0.7], obelisk: [0.9, 0.7], pool: [3, 2.7], rug: [1.2, 0], clam: [1.4, 1.1], coralarch: [2, 0], vent: [0.9, 0.7],
  urchin: [0.6, 0.45], anchor: [1.4, 0.8], canal: [2.2, 0], gear: [1.1, 0.8], anvil: [0.8, 0.6], ore: [1.1, 0.9], stack: [1.5, 1.3], tomb: [0.8, 0.5], ironfence: [1.5, 0], lanternpost: [0.5, 0.25], coffin: [1.1, 0.8], angel: [0.9, 0.7], colonnade: [2.6, 0], hovering: [0.9, 0.6], starpool: [2, 1.7],
};
const TAU = 6.28318;

/** Where houses may go in each plan: [x, z, turn] around the middle of town, best places first. f = direction of the main road. */
export const PLAN = {
  halo: (r, S) => Array.from({ length: 40 }, (_, i) => { const a = i * 2.39996; return [Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, null]; }),
  rings: (r, S) => [0.92, 0.66].flatMap((k, q) => Array.from({ length: q ? 14 : 24 }, (_, i) => { const a = (i + q * 0.5) / (q ? 14 : 24) * TAU; return [Math.cos(a) * r * k, Math.sin(a) * r * k, null]; })),
  /** Two long streets, one behind the other, with every door on the street. */
  rows: (r, S, f) => [1, -1].flatMap(k => [0.42, 0.78].flatMap(d => Array.from({ length: 9 }, (_, i) => { const u = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 8.4, v = k * r * d; return Math.hypot(u, v) > r * 0.97 ? null : [u * Math.cos(f) - v * Math.sin(f), u * Math.sin(f) + v * Math.cos(f), Math.atan2(k * Math.sin(f), -k * Math.cos(f))]; }))).filter(Boolean),
  /** Square blocks inside a square wall. */
  grid: (r, S) => { const L = []; for (const [i, j] of Array.from({ length: 36 }, (_, k) => [k % 6 - 2.5, Math.floor(k / 6) - 2.5]).sort((a, b) => Math.hypot(...b) - Math.hypot(...a))) if (Math.max(Math.abs(i), Math.abs(j)) > 1) { const x = i * 9.4, z = j * 9.4; L.push([x, z, Math.abs(x) > Math.abs(z) ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : (z > 0 ? Math.PI : 0)]); } return L; },
  /** One line of houses winding outwards like a shell. */
  spiral: (r, S, f) => { const L = []; let a = f + 0.6; for (let i = 0; i < 30; i++) { const d = r * (0.5 + i * 0.03); if (d > r * 0.98) break; L.push([Math.cos(a) * d, Math.sin(a) * d, null]); a += 8.6 / d; } return L; },
  /** Three terraces on one side of town, with the works open on the other. */
  tiers: (r, S, f) => [0.56, 0.78, 0.98].flatMap(k => Array.from({ length: 9 }, (_, i) => { const a = f + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 8.2 / (r * k); return Math.abs(i) * 4.1 / (r * k) > 2 ? null : [Math.cos(a) * r * k, Math.sin(a) * r * k, null]; })).filter(Boolean),
  /** Nobody planned this. */
  crooked: (r, S) => Array.from({ length: 90 }, () => { const a = S() * TAU, d = r * (0.5 + S() * 0.46); return [Math.cos(a) * d, Math.sin(a) * d, S() * TAU]; }),
  /** Small groups of cottages, each round a green of its own. */
  greens: (r, S, f) => [0, 1, 2, 3, 4, 5].flatMap(q => { const a = f + 0.5 + q / 6 * TAU, cx = Math.cos(a) * r * 0.75, cz = Math.sin(a) * r * 0.75; return [0, 1, 2].map(i => { const b = a + Math.PI / 2 + i * Math.PI / 2 - Math.PI / 2, x = cx + Math.cos(b) * 5.9, z = cz + Math.sin(b) * 5.9; return Math.hypot(x, z) > r * 0.97 ? null : [x, z, Math.atan2(cx - x, cz - z)]; }).filter(Boolean); }),
};
/** Pieces of a town wall round (0, 0): [x, z, turn]. Turn faces outwards. */
export const WALL = {
  stone: r => { const R = r + 3.4, n = Math.round(TAU * R / 4.2); return Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [Math.cos(a) * R, Math.sin(a) * R, Math.atan2(Math.cos(a), Math.sin(a))]; }); },
  mud: r => { const H = 29.4, L = []; for (const [nx, nz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let i = 0; i < 14; i++) { const u = -H + (i + 0.5) * H / 7; L.push([nx * H - nz * u, nz * H + nx * u, Math.atan2(nx, nz)]); } return L; },
};
