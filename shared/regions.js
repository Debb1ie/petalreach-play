// Every region and dungeon in the world, as plain data. shared/world.js turns these into ground, trees and towns.
// Positions inside a land region are [angle in degrees, distance from the centre]; 0 = east, 90 = south.
// Only one region is ever loaded in the browser, so adding more costs nothing while playing.

const G = [[.105, .265, .022], [.27, .41, .045], [.42, .44, .075]];
const DAY = { sky: [[.80, .86, .93], [.27, .56, .95], [.10, .32, .80]], glow: [1.1, .84, .60], fog: .0025, sun: [0xffdca8, 3.5], hemi: [0xd6dcf2, 0xa89a62, 1.75], cloud: 1, lawn: G, grass: 1, gh: 1, flowers: 1, path: [1, 1, 1], rock: 0xd9b6a2, moss: 1, stone: [.42, .36, .31], motes: { a: [.46, .27, .86], b: [.70, .54, .96], c: [.85, .36, .17], v: .45, s: 1 }, flies: true };

const land = (id, name, sub, lv, cell, continent, o) => ({ id, name, sub, lv, cell, continent, type: 'land', size: 490, ...o, env: { ...DAY, ...o.env } });
const cave = (id, name, sub, lv, cell, parent, o) => ({ id, name, sub, lv, cell, parent, type: 'cave', size: 230, ...o, env: { ...DAY, sky: [[.02, .02, .03], [.02, .02, .04], [.01, .01, .02]], glow: [0, 0, 0], cloud: 0, fog: .019, sun: [0xdcd4ff, 1.7], hemi: [0xb4b8e0, 0x6a5868, 2.9], grass: 0, flowers: 0, flies: false, moss: .2, ...o.env } });

export const REGIONS = [
  { id: 'dawn', name: 'Dawnmeadow', sub: 'Where every road begins', lv: '1–10', cell: [0, 0], continent: 'Auroria', type: 'isles', size: 490, sea: 'ocean', style: 'mush',
    env: { ...DAY }, herb: ['Dewbloom', '#7fd8ff', '#39b6ff'],
    gates: [{ to: 'verdant', x: 29, z: 45 }, { to: 'cellar', x: 37, z: -41 }], peaks: { h: 210, rock: [.36, .44, .58], snow: .3 } },

  land('verdant', 'Verdant Kingdom', 'The trees were here first', '8–14', [1, 0], 'Auroria', {
    style: 'timber', town: { name: 'Sylvarin', n: 20, r: 42, landmark: 'keep' }, outpost: { name: 'Fernwatch', at: [200, 112], style: 'elf', landmark: 'greattree' },
    land: { h: 2, amp: 9, f: .02, edge: 74 }, ponds: [{ at: [118, 86], r: 31, level: 1.2, depth: 2.6 }], peaks: { h: 250, rock: [.30, .36, .46], snow: .34 },
    dock: { pond: 0, len: 17 }, props: [{ kind: 'boat', at: [112, 73], rot: 1.2, r: 1.9, float: 1.2, s: 1.1 }, { kind: 'boat', at: [128, 88], rot: 2.6, r: 1.9, float: 1.2, s: .95 }, { kind: 'boat', at: [111, 98], rot: .3, r: 1.9, float: 1.2, s: .85 }, { kind: 'windmill', at: [335, 56], r: 2.7, s: 1.1 }, { kind: 'cart', at: [95, 30], rot: .6, r: 1.2 }, { kind: 'well', at: [215, 24], r: 1.2 }],
    env: { sky: [[.74, .88, .97], [.20, .60, .95], [.07, .34, .80]], fog: .0030, sun: [0xffe8b8, 3.6], hemi: [0xd8e8fa, 0xa8a060, 1.7], lawn: [[.085, .25, .022], [.20, .39, .035], [.36, .45, .06]], gh: .72, moss: 1.0, stone: [.36, .37, .38], motes: { a: [.55, .75, .2], b: [.8, .9, .4], c: [.95, .8, .3], v: .3, s: .8 } },
    trees: [['giant', 7, ['#87ba07', '#6da601', '#97ca0b']], ['pine', 74, ['#3f8a3c', '#4c9a40', '#357a3a', '#5aa648']], ['broad', 34, ['#87ba07', '#97ca0b', '#b48cf2', '#d97546', '#a8d420']]], rocks: 40, bushes: 46, bush: ['#6fae3a', '#8cc64a', '#b48cf2'],
    herb: ['Moonfern', '#c8ff9a', '#7dff5a'],
    gates: [{ to: 'dawn', at: [180, 158] }, { to: 'frost', at: [275, 152] }, { to: 'solara', at: [15, 155] }, { to: 'hollow', at: [325, 128] }],
    lair: { kind: 'cernwood', at: [55, 128], r: 15 }, den: { kind: 'asterion', at: [250, 145], r: 14 },
    spawns: [['dollop', 20, 74, 10, 8, 9], ['stag', 158, 92, 6, 8, 9], ['stag', 235, 75, 5, 8, 10], ['wolf', 30, 92, 6, 10, 11], ['wolf', 345, 82, 5, 10, 12], ['spore', 95, 120, 6, 12, 13], ['spore', 300, 105, 5, 12, 14], ['tikbalang', 140, 140, 5, 12, 13], ['centaur', 200, 145, 5, 13, 14]] }),

  land('frost', 'Frostvale', 'Breath hangs in the air', '14–20', [1, -1], 'Auroria', {
    style: 'snow', town: { name: 'Hearthholm', n: 15, r: 39, landmark: 'hall' }, outpost: { name: 'Last Lantern', at: [20, 112], landmark: 'icespire' },
    land: { h: 4, amp: 13, f: .017, edge: 66 }, peaks: { h: 230, rock: [.26, .42, .56], snow: .12 }, rails: [[85, 13, 85, 60], [205, 15, 214, 58]],
    props: [{ kind: 'crane', at: [150, 24], rot: .7, r: 2.2 }, { kind: 'palisade', at: [73, 45], rot: 1.4, r: 1.3 }, { kind: 'palisade', at: [98, 45], rot: 1.75, r: 1.3 }, { kind: 'minecart', at: [208, 34], rot: .5, r: 1.1 }, { kind: 'minecart', at: [82, 36], rot: 0, r: 1.1 }, { kind: 'crates', at: [28, 27], r: 1.3 }, { kind: 'crates', at: [300, 26], r: 1.3 }], ponds: [{ at: [140, 98], r: 27, level: 3.6, depth: 1.5, kind: 'ice' }, { at: [330, 88], r: 13, level: 3.4, depth: 1.5, kind: 'ice' }],
    env: { sky: [[.66, .90, .96], [.36, .74, .92], [.14, .46, .78]], glow: [.95, .9, .85], fog: .0056, sun: [0xffeedd, 2.6], hemi: [0xc4eeff, 0x86c2dc, 1.9], lawn: [[.46, .70, .84], [.68, .88, .96], [.80, .94, .99]], grass: 0, flowers: 0, path: [.8, .85, 1], rock: 0xb8c4d8, moss: 1.3, stone: [.34, .38, .46], motes: { a: [.95, .97, 1], b: [.85, .92, 1], c: [1, 1, 1], v: 1.5, s: .75 }, flies: false },
    trees: [['pine', 96, ['#e4f4fb', '#d2ecf6', '#4f8a7a']], ['broad', 16, ['#8f2f3c', '#a53d46', '#7a2a3a']]], rocks: 44, bushes: 24, bush: ['#cfe0f0', '#9cc0d8'],
    herb: ['Frostbell', '#d8f2ff', '#7ec8ff'],
    gates: [{ to: 'verdant', at: [85, 156] }, { to: 'shadow', at: [355, 154] }, { to: 'glacier', at: [230, 128] }],
    lair: { kind: 'hrimgar', at: [290, 126], r: 16 }, den: { kind: 'brontes', at: [150, 142], r: 14 },
    spawns: [['frostwolf', 60, 82, 6, 14, 15], ['frostwolf', 110, 130, 5, 14, 16], ['rimelet', 180, 88, 6, 16, 17], ['rimelet', 205, 130, 5, 16, 18], ['chillwisp', 40, 140, 5, 17, 19], ['chillwisp', 265, 85, 5, 18, 19], ['harpy', 320, 130, 6, 17, 19]] }),

  land('solara', 'Solara Desert', 'The sun keeps no secrets', '20–26', [2, 0], 'Meridia', {
    style: 'sand', town: { name: 'Qasr Amun', n: 16, landmark: 'pyramid' }, outpost: { name: 'Palm Rest', at: [160, 106] },
    land: { h: 3, amp: 10, f: .013, edge: 36, dune: 1 }, ponds: [{ at: [160, 82], r: 12, level: 2.4, depth: 1.6 }],
    env: { sky: [[.95, .86, .70], [.40, .66, .92], [.16, .40, .80]], glow: [1.2, .9, .5], fog: .0048, sun: [0xffe0a0, 3.9], hemi: [0xf0e2c8, 0xd8a868, 1.7], cloud: .35, lawn: [[.62, .42, .19], [.76, .55, .27], [.82, .64, .36]], grass: 0, flowers: 0, path: [1.05, .95, .8], rock: 0xe0a878, moss: 0, stone: [.55, .36, .22], motes: { a: [.9, .75, .5], b: [.95, .85, .6], c: [.8, .6, .35], v: .1, s: .55 }, flies: false },
    trees: [['palm', 30, ['#7fae3e', '#94bc4a']], ['cactus', 46, ['#5f9a4e', '#6faa55']]], rocks: 46, bushes: 20, bush: ['#b8a04e', '#9a9a48'],
    herb: ['Sunthistle', '#ffe08a', '#ffb020'],
    gates: [{ to: 'verdant', at: [190, 158] }, { to: 'thal', at: [100, 154] }, { to: 'ember', at: [350, 155] }, { to: 'pyramid', at: [270, 122] }],
    lair: { kind: 'kharzul', at: [45, 128], r: 16 }, den: { kind: 'medusa', at: [160, 144], r: 14 },
    spawns: [['scorpion', 130, 126, 6, 20, 21], ['scorpion', 215, 92, 5, 20, 22], ['stalker', 70, 86, 6, 22, 23], ['stalker', 10, 100, 5, 22, 24], ['mummy', 300, 96, 6, 24, 25], ['mummy', 240, 138, 5, 24, 26], ['sphinx', 330, 128, 5, 23, 24], ['jackal', 262, 88, 5, 25, 26]] }),

  land('thal', 'Thalassia', 'Breathe. The sea allows it.', '26–32', [2, 1], 'Meridia', {
    style: 'coral', town: { name: 'Nerith', n: 13, landmark: 'palace' }, outpost: { name: 'Pearl Camp', at: [215, 108] }, under: true,
    land: { h: 0, amp: 12, f: .018, edge: 46 }, ponds: [],
    env: { sky: [[.05, .30, .42], [.06, .36, .52], [.20, .62, .74]], glow: [.3, .7, .75], cloud: 0, fog: .0125, sun: [0xb8f4ff, 2.4], hemi: [0x8fe0f0, 0x2f6a78, 1.9], lawn: [[.30, .36, .28], [.46, .48, .34], [.20, .42, .36]], grass: .55, gh: 1.7, flowers: .5, path: [.8, 1, .95], rock: 0x86a8b0, moss: .5, stone: [.18, .30, .34], motes: { a: [.75, .95, 1], b: [.6, .9, .95], c: [.9, 1, 1], v: -.7, s: .7 }, flies: false },
    trees: [['coral', 76, ['#ff7f9f', '#ffb35c', '#c48cff', '#ff6f6f', '#6fe0c8']], ['kelp', 44, ['#3f8f5a', '#5aa04a']]], rocks: 40, bushes: 34, bush: ['#ff9fb0', '#ffcf7a', '#9f8cff'],
    herb: ['Tidepearl', '#fff0ff', '#ff9fe0'],
    gates: [{ to: 'solara', at: [280, 156] }, { to: 'vault', at: [50, 126] }],
    lair: { kind: 'tidebreaker', at: [130, 126], r: 16 }, den: { kind: 'bakunawa', at: [235, 146], r: 15 },
    spawns: [['crab', 250, 88, 6, 26, 27], ['crab', 170, 90, 5, 26, 28], ['jelly', 325, 92, 6, 28, 29], ['jelly', 90, 92, 5, 28, 30], ['merrow', 10, 122, 6, 30, 31], ['merrow', 75, 142, 5, 30, 32], ['siren', 195, 146, 6, 29, 31]] }),

  land('ember', 'Emberfall', 'The mountain is awake', '32–38', [3, 0], 'Meridia', {
    style: 'forge', town: { name: 'Karak Dur', n: 14, landmark: 'forge' }, outpost: { name: 'Cinder Post', at: [150, 110] },
    land: { h: 5, amp: 12, f: .02, edge: 60 }, ponds: [{ at: [105, 88], r: 13, level: 3.8, depth: 1.2, kind: 'lava' }, { at: [235, 118], r: 15, level: 3.8, depth: 1.2, kind: 'lava' }, { at: [20, 98], r: 10, level: 3.8, depth: 1.2, kind: 'lava' }],
    cones: [{ at: [285, 215], r: 90, h: 78 }],
    env: { sky: [[.62, .32, .20], [.30, .16, .16], [.12, .07, .10]], glow: [1.5, .6, .2], fog: .0068, sun: [0xffb080, 2.7], hemi: [0xe0c0b4, 0x7a6058, 1.75], lawn: [[.10, .088, .09], [.17, .145, .14], [.27, .16, .11]], grass: 0, flowers: 0, path: [.75, .62, .58], rock: 0x7a5f5a, moss: 0, stone: [.16, .12, .12], motes: { a: [1.6, .5, .08], b: [1.8, .8, .2], c: [.25, .2, .2], v: -.5, s: .55 }, flies: false },
    trees: [['dead', 52, ['#3a2a26', '#4a332c']], ['pine', 24, ['#5a3a30', '#7a4a32']]], rocks: 60, bushes: 18, bush: ['#c25a30', '#8a4a3a'],
    herb: ['Cinderroot', '#ffc08a', '#ff6a1a'],
    gates: [{ to: 'solara', at: [175, 156] }, { to: 'shadow', at: [268, 140] }, { to: 'molten', at: [325, 124] }],
    lair: { kind: 'cindermaw', at: [55, 130], r: 17 }, den: { kind: 'cerberus', at: [215, 140], r: 14 },
    spawns: [['hound', 195, 84, 6, 32, 33], ['hound', 130, 140, 5, 32, 34], ['magmite', 75, 92, 6, 34, 35], ['magmite', 0, 126, 5, 34, 36], ['fireimp', 340, 84, 6, 36, 37], ['fireimp', 300, 100, 5, 36, 38], ['manticore', 105, 142, 5, 35, 37]] }),

  land('shadow', 'Shadowmere', 'Someone still lights the lamps', '38–44', [3, -1], 'Noctis', {
    style: 'ruin', town: { name: 'Gallowmere', n: 14, landmark: 'castle' }, outpost: { name: 'Widow\'s Rest', at: [165, 108] },
    land: { h: 1, amp: 8, f: .021, edge: 38 }, ponds: [{ at: [60, 94], r: 20, level: .4, depth: 1.8, kind: 'bog' }, { at: [215, 98], r: 14, level: .4, depth: 1.6, kind: 'bog' }],
    env: { sky: [[.20, .20, .30], [.12, .11, .22], [.05, .05, .12]], glow: [.5, .45, .8], fog: .0092, sun: [0xaab4ff, 1.9], hemi: [0xaeb0c8, 0x5c5860, 1.8], cloud: .7, lawn: [[.07, .12, .075], [.13, .17, .10], [.20, .17, .16]], grass: .5, gh: .95, flowers: .15, path: [.62, .6, .74], rock: 0x8a86a0, moss: .8, stone: [.16, .16, .20], motes: { a: [.4, .9, .7], b: [.5, .5, .9], c: [.3, .7, .5], v: -.15, s: .7 }, flies: false },
    trees: [['dead', 84, ['#4a4250', '#3d3844', '#54485a']], ['broad', 22, ['#5a4a78', '#6a3a4a', '#46604a']]], rocks: 40, bushes: 26, bush: ['#5a5a78', '#6a4a6a'],
    herb: ['Gravebloom', '#d8b8ff', '#9a5aff'],
    gates: [{ to: 'frost', at: [180, 156] }, { to: 'ember', at: [95, 154] }, { to: 'aether', at: [0, 154] }, { to: 'morvane', at: [280, 120] }],
    lair: { kind: 'reeve', at: [325, 128], r: 16 }, den: { kind: 'hydra', at: [225, 138], r: 15 },
    spawns: [['skeleton', 130, 82, 7, 38, 39], ['skeleton', 200, 138, 5, 38, 40], ['ghoul', 30, 90, 6, 40, 41], ['ghoul', 120, 140, 5, 40, 42], ['wraith', 245, 88, 6, 42, 43], ['wraith', 345, 90, 5, 42, 44], ['manananggal', 75, 138, 5, 41, 43], ['kapre', 155, 142, 4, 42, 44]] }),

  { id: 'aether', name: 'Aetheria', sub: 'Mind the edge', lv: '44–50', cell: [3, -2], continent: 'The High Sky', type: 'isles', size: 490, sea: 'cloud', style: 'sky',
    env: { ...DAY, sky: [[.98, .86, .84], [.52, .62, .96], [.24, .30, .80]], glow: [1.3, .95, .7], fog: .0022, sun: [0xffe2b8, 3.6], hemi: [0xf0e4ff, 0xc8a890, 1.8], lawn: [[.13, .29, .12], [.30, .44, .16], [.62, .56, .26]], rock: 0xe8d8d8, path: [1.25, 1.2, 1.15], motes: { a: [1, .92, .7], b: [1, 1, .95], c: [.85, .8, 1], v: .12, s: .8 } },
    town: { name: 'Caelum', n: 9, landmark: 'temple', x: 0, z: 0, r: 30 },
    islands: [{ x: 0, z: 0, r: 72, h: 6, amp: 4, flat: 34 }, { x: 158, z: 22, r: 56, h: 14, amp: 6, flat: 0 }, { x: 30, z: -168, r: 58, h: 20, amp: 6, flat: 0 }, { x: -160, z: -30, r: 58, h: 12, amp: 5, flat: 24 }, { x: 10, z: 150, r: 46, h: 2, amp: 5, flat: 0 }],
    bridges: [[0, 1], [0, 2], [0, 3], [0, 4]], ponds: [{ x: 30, z: -174, r: 13, level: 19.6, depth: 1.6 }],
    trees: [['broad', 96, ['#ffd98a', '#ffe9b0', '#f7b8d8', '#cfe08a', '#b9a0ff']]], rocks: 40, bushes: 50, bush: ['#ffe09a', '#f7b8d8', '#b8d880'],
    herb: ['Starpetal', '#fff6c0', '#ffd84a'],
    gates: [{ to: 'shadow', x: 8, z: 168 }, { to: 'windtemple', x: 172, z: 42 }],
    lair: { kind: 'zephyra', x: -160, z: -30, r: 20 }, den: { kind: 'chimera', x: 34, z: -140, r: 13 }, outpost: { name: 'Cloudmoor', x: 14, z: 140, n: 2 },
    spawns: [{ kind: 'gryphling', x: 142, z: 0, r: 12, n: 6, lv: [44, 45] }, { kind: 'gryphling', x: 176, z: 6, r: 10, n: 4, lv: [44, 46] }, { kind: 'skyray', x: 52, z: -148, r: 11, n: 5, lv: [46, 47] }, { kind: 'skyray', x: 14, z: -200, r: 10, n: 4, lv: [46, 48] }, { kind: 'sentinel', x: -132, z: -4, r: 9, n: 4, lv: [48, 49] }, { kind: 'sentinel', x: -172, z: -68, r: 9, n: 4, lv: [48, 50] }, { kind: 'pegasus', x: 178, z: 48, r: 9, n: 4, lv: [45, 47] }, { kind: 'nemean', x: 48, z: -190, r: 8, n: 4, lv: [47, 49] }] },

  // ---- dungeons
  cave('cellar', 'The Rootcellar', 'It goes deeper than it should', '5–8', [0, 1], 'dawn', { mobs: ['rootling', 'rootling'], boss: 'burrowking', env: { lawn: [[.20, .13, .07], [.28, .19, .10], [.24, .26, .08]], stone: [.26, .17, .10], crystal: '#8dff9a', torch: '#ffb45a' } }),
  cave('hollow', 'Hollow of Silk', 'Do not touch the threads', '13–16', [1, 1], 'verdant', { mobs: ['webber', 'webber'], boss: 'arane', env: { lawn: [[.13, .15, .10], [.20, .22, .14], [.12, .26, .10]], stone: [.18, .19, .15], crystal: '#d8b8ff', torch: '#b6ff8a' } }),
  cave('glacier', 'Glacier Deep', 'The ice remembers wings', '18–21', [1, -2], 'frost', { mobs: ['icebat', 'rimelet'], boss: 'vaelora', env: { lawn: [[.40, .54, .72], [.55, .68, .86], [.70, .82, .95]], stone: [.26, .42, .62], crystal: '#7fe0ff', torch: '#9fdcff', hemi: [0xb0d0f8, 0x52688a, 1.6] } }),
  cave('pyramid', 'Tomb of Ankhet', 'Every wall is a warning', '25–28', [2, -1], 'solara', { mobs: ['mummy', 'scarab'], boss: 'ankhet', env: { lawn: [[.44, .31, .16], [.55, .40, .22], [.62, .48, .24]], stone: [.46, .32, .18], crystal: '#ffd257', torch: '#ffb03a', hemi: [0xe8c898, 0x5a4030, 1.45] } }),
  cave('vault', 'The Sunken Vault', 'Older than the tide', '31–34', [3, 1], 'thal', { mobs: ['merrow', 'jelly'], boss: 'thalgorath', under: true, env: { lawn: [[.12, .26, .28], [.20, .36, .34], [.14, .40, .34]], stone: [.10, .26, .32], crystal: '#5affe0', torch: '#8affff', hemi: [0x80d8e8, 0x204a58, 1.6], motes: { a: [.75, .95, 1], b: [.6, .9, .95], c: [.9, 1, 1], v: -.7, s: .7 } } }),
  cave('molten', 'The Molten Forge', 'The hammer never stopped', '37–40', [4, 0], 'ember', { mobs: ['magmite', 'fireimp'], boss: 'vulkaan', env: { lawn: [[.11, .075, .07], [.17, .11, .09], [.32, .13, .05]], stone: [.15, .10, .09], crystal: '#ff7a2a', torch: '#ff8a2a', hemi: [0xf0a070, 0x5a2a20, 1.5], motes: { a: [1.6, .5, .08], b: [1.8, .8, .2], c: [.25, .2, .2], v: -.5, s: .55 } } }),
  cave('morvane', 'Castle Morvane', 'Dinner is always served', '43–46', [4, -1], 'shadow', { mobs: ['skeleton', 'wraith'], boss: 'morvane', env: { lawn: [[.13, .12, .17], [.19, .17, .24], [.24, .14, .20]], stone: [.17, .16, .23], crystal: '#b45aff', torch: '#7affc8' } }),
  cave('windtemple', 'Temple of First Wind', 'Where the sky was signed', '49–50', [4, -2], 'aether', { mobs: ['sentinel', 'skyray'], boss: 'aurelion', env: { sky: [[.30, .28, .46], [.16, .16, .36], [.06, .06, .18]], lawn: [[.52, .50, .56], [.68, .65, .70], [.80, .72, .50]], stone: [.52, .48, .54], crystal: '#ffe98a', torch: '#ffe9a0', hemi: [0xf0e8ff, 0x7a7090, 1.6] } }),
 // last, so that the lands before it keep the shape they have always had
  land('haven', 'Petalhaven', 'Stay as long as you like', '1–13', [0, -1], 'Auroria', {
    style: 'cottage', town: { name: 'Petalhaven', n: 13, r: 36, landmark: 'greattree', tint: '#ffb4d4' }, outpost: { name: 'Honeyfield', at: [12, 106], n: 3 },
    land: { h: 3, amp: 7, f: .018, edge: 58 }, ponds: [{ at: [150, 92], r: 27, level: 2.2, depth: 2.7 }], cones: [{ at: [300, 116], r: 58, h: 62, peak: 4 }], peaks: { h: 220, rock: [.40, .42, .52], snow: .3 },
    env: { sky: [[.99, .87, .88], [.46, .66, .98], [.18, .38, .86]], glow: [1.25, .85, .7], fog: .0024, sun: [0xffe0bc, 3.5], lawn: [[.12, .29, .035], [.30, .45, .07], [.52, .50, .16]], gh: .85, motes: { a: [1, .6, .75], b: [1, .8, .88], c: [1, .92, .7], v: .35, s: 1 } },
    trees: [['broad', 120, ['#f7a8cc', '#ffc0dc', '#a8d420', '#87ba07', '#f7b8d8', '#cfe08a']], ['pine', 50, ['#4c9a40', '#5aa648', '#3f8a3c']], ['giant', 4, ['#f7a8cc', '#ffc0dc']]], rocks: 38, bushes: 64, bush: ['#f7b8d8', '#8cc64a', '#ffe09a'],
    herb: ['Heartbloom', '#ffd0e4', '#ff6fae'], gates: [{ to: 'dawn', at: [95, 154] }], lair: { kind: 'honeypaw', at: [250, 142], r: 15 },
    places: { chapel: [48, 92], graves: [72, 118], yard: [205, 90] },
    spawns: [['hopper', 345, 78, 8, 1, 2], ['hopper', 178, 62, 5, 1, 2], ['buzzle', 352, 138, 7, 3, 4], ['snapper', 24, 142, 6, 5, 6], ['pebblet', 122, 142, 6, 7, 8], ['mossling', 172, 146, 6, 9, 10], ['ridgewolf', 222, 148, 6, 11, 12], ['duwende', 325, 146, 6, 8, 9]] }),
  // The great isle: one land of five countries, each with its own ground, woods, light and creatures. Order: every 72 degrees from 18.
  land('isle', 'Isle of Tala', 'Five countries, one shore', '5–30', [-1, 0], 'Auroria', {
    size: 980, sea: 'ocean', style: 'nipa', town: { name: 'Hiraya', n: 18, r: 42, landmark: 'lighthouse' }, outpost: { name: 'Tidewatch', at: [126, 170], n: 4 },
    land: { h: 4, amp: 6, f: .014, edge: 0, r: 400, coast: 1 },
    ponds: [{ at: [84, 205], r: 34, level: 3, depth: 2.8 }, { at: [16, 262], r: 17, level: 4.4, depth: 1.9 }, { at: [170, 190], r: 20, level: 1.6, depth: 1.6, kind: 'bog' }, { at: [150, 262], r: 16, level: 1.6, depth: 1.5, kind: 'bog' }, { at: [244, 165], r: 13, level: 5.4, depth: 1.2, kind: 'lava' }, { at: [216, 255], r: 15, level: 5.4, depth: 1.2, kind: 'lava' }, { at: [252, 235], r: 11, level: 5.4, depth: 1.2, kind: 'lava' }],
    cones: [{ at: [234, 335], r: 96, h: 88 }], peaks: { h: 170, rock: [.34, .44, .56], snow: .3 },
    roads: [[18, 205], [84, 164], [162, 225], [306, 175]],
    props: [{ kind: 'windmill', at: [30, 176], r: 2.7, s: 1.25 }, { kind: 'windmill', at: [70, 252], r: 2.7, s: 1.1 }, { kind: 'cart', at: [24, 150], rot: .6, r: 1.2 }, { kind: 'boat', at: [80, 186], rot: 1.2, r: 1.9, float: 3, s: 1.1 }, { kind: 'boat', at: [90, 190], rot: 2.4, r: 1.9, float: 3, s: .95 }, { kind: 'crypt', at: [166, 238], r: 2.9 }, { kind: 'crater', at: [234, 335], r: 0 }, { kind: 'shrineruin', at: [306, 205], r: 5.4 }, { kind: 'dragonskull', at: [232, 172], rot: 0.9, r: 3 }],
    env: { fog: .0024, stone: [.40, .37, .34] },
    areas: [
      { id: 'amber', name: 'Amberwood', sub: 'It is always the last week of autumn', lv: '9–14', color: [.40, .27, .055], gh: .8, grass: .8, h: 6, amp: 9, env: { sky: [[.98, .84, .66], [.48, .62, .86], [.20, .36, .74]], glow: [1.35, .82, .42], fog: .0028, sun: [0xffcf90, 3.5], hemi: [0xf4dcc4, 0xb88a50, 1.75], cloud: .8, motes: { a: [.95, .42, .10], b: [1, .66, .16], c: [.80, .22, .10], v: .7, s: 1.25 } } },
      { id: 'smile', name: 'Smiling Meadow', sub: 'The flowers smile back. Mind the teeth', lv: '5–9', color: [.29, .44, .06], gh: 1.05, grass: 1, h: 4, amp: 5, env: {} },
      { id: 'grave', name: 'Gravemoor', sub: 'Nobody rests here for long', lv: '14–19', color: [.115, .155, .10], gh: .85, grass: .5, h: 2.6, amp: 5, env: { sky: [[.36, .38, .44], [.22, .24, .34], [.12, .12, .22]], glow: [.55, .55, .70], fog: .0075, sun: [0xc4ccee, 2.0], hemi: [0xb4b8ca, 0x62605c, 1.8], cloud: .9, motes: { a: [.4, .9, .7], b: [.5, .6, .8], c: [.3, .7, .5], v: -.15, s: .7 } } },
      { id: 'maw', name: "Dragon's Maw", sub: 'The ground is breathing', lv: '24–30', color: [.13, .085, .075], gh: .5, grass: 0, h: 7, amp: 11, ridge: 1, env: { sky: [[.66, .34, .22], [.34, .18, .18], [.14, .08, .11]], glow: [1.5, .6, .2], fog: .0055, sun: [0xffb080, 2.8], hemi: [0xe4c0b0, 0x7a5850, 1.8], cloud: 1, motes: { a: [1.6, .5, .08], b: [1.8, .8, .2], c: [.25, .2, .2], v: -.5, s: .6 } } },
      { id: 'titan', name: 'Titan Ruins', sub: 'Who builds a door that size?', lv: '19–24', color: [.36, .37, .20], gh: .7, grass: .55, h: 8, amp: 10, env: { sky: [[.88, .86, .80], [.36, .60, .84], [.14, .34, .70]], glow: [1.15, .95, .65], fog: .0030, sun: [0xffe6b8, 3.6], hemi: [0xe4e2dc, 0xb0a070, 1.75], cloud: .6, motes: { a: [.9, .85, .6], b: [.8, .85, .7], c: [1, .9, .6], v: .1, s: .55 } } },
    ],
    trees: [], rocks: 190, bushes: 110, bush: ['#8cc64a', '#6fae3a', '#b8d86a'],
    herb: ['Tala Lily', '#fff0b8', '#ffc83a'], gates: [{ to: 'dawn', at: [54, 178] }],
    lair: { kind: 'oldgate', at: [300, 262], r: 19 }, den: { kind: 'ignivar', at: [224, 205], r: 19 },
    spawns: [['toothbloom', 62, 105, 6, 5, 6], ['toothbloom', 104, 120, 6, 5, 6], ['toothbloom', 66, 215, 5, 6, 7], ['bumble', 88, 268, 6, 6, 8], ['bumble', 108, 205, 5, 6, 8], ['redpanda', 72, 300, 6, 7, 9], ['redpanda', 112, 262, 5, 7, 9],
      ['goblin', 36, 118, 6, 9, 10], ['goblin', 10, 125, 6, 9, 11], ['goblin', 40, 218, 5, 9, 11], ['mosscowl', 2, 190, 5, 11, 12], ['mosscowl', 32, 268, 5, 11, 13], ['ogre', 4, 300, 4, 12, 14], ['ogre', 22, 320, 4, 13, 14],
      ['ratling', 150, 120, 6, 14, 15], ['ratling', 178, 130, 6, 14, 16], ['zombie', 148, 212, 6, 15, 17], ['zombie', 184, 235, 5, 15, 17], ['gloombat', 170, 300, 6, 16, 17], ['gloombat', 138, 300, 5, 16, 18], ['bogghost', 190, 185, 5, 17, 18], ['bogghost', 156, 326, 5, 17, 19], ['reaper', 184, 300, 4, 18, 19],
      ['keepling', 292, 120, 5, 19, 20], ['keepling', 324, 135, 5, 19, 21], ['brute', 330, 200, 5, 20, 22], ['brute', 284, 205, 5, 20, 22], ['azure', 322, 290, 5, 22, 24], ['azure', 288, 315, 4, 22, 24],
      ['cultist', 252, 120, 5, 24, 25], ['cultist', 222, 125, 5, 24, 26], ['whelp', 206, 200, 5, 26, 27], ['whelp', 256, 280, 5, 26, 28], ['hellhorn', 208, 300, 4, 27, 29], ['hellhorn', 246, 205, 4, 27, 29]],
    scene: [['bench', 'amber', 9, 'road'], ['lamppost', 'amber', 14, 'road'], ['toadstool', 'amber', 16], ['leafpile', 'amber', 22], ['hay', 'amber', 5], ['woodpile', 'amber', 5], ['campsite', 'amber', 4],
      ['flowerbed', 'smile', 8, 'road'], ['bench', 'smile', 5, 'road'], ['hive', 'smile', 6], ['bigflower', 'smile', 16], ['picket', 'smile', 8],
      ['tomb', 'grave', 44], ['ironfence', 'grave', 20], ['coffin', 'grave', 9], ['angel', 'grave', 6], ['lanternpost', 'grave', 10, 'road'],
      ['pillar', 'titan', 26], ['ruinarch', 'titan', 7], ['slab', 'titan', 18], ['giantstep', 'titan', 5], ['pillar', 'titan', 10, 'road'],
      ['obsidian', 'maw', 24], ['lavarock', 'maw', 20], ['skullpike', 'maw', 9, 'road'], ['bones', 'maw', 8]] }),
];

/** People in each capital: who they are, what they do and how they look. The first is always the storyteller. */
const L = (body, hair, hairC, skin, o = {}) => ({ body, hair, hairC, skin, ...o });
export const FOLK = {
  isle: [['Datu Amparo', 'Keeper of the Light', 'elder', L(1, 5, 6, 5, { height: 1.06, hat: 4, outfit: 5, hue: .08 })], ['Aling Rosa', 'Sari-sari Store', 'shop', L(1, 4, 0, 4, { build: 1.12, outfit: 5 })], ['Mang Isidro', 'Bladesmith', 'smith', L(0, 1, 0, 6, { build: 1.15, beard: 2 })], ['Tala', 'Teleporter', 'way', L(1, 14, 9, 3, { cos: 'keeper', acc: 0 })], ['Ligaya', 'Combs and Flowers', 'salon', L(1, 15, 0, 5)]],
  haven: [['Mayor Juniper', 'Keeper of Quiet Days', 'elder', L(1, 14, 7, 2, { height: 1.04, hat: 3, outfit: 5 })], ['Barley', 'Picnic Supplies', 'shop', L(0, 12, 4, 3, { outfit: 2 })], ['Thessaly', 'Garden Smith', 'smith', L(1, 4, 3, 4, { build: 1.1 })], ['Celeste', 'Teleporter', 'way', L(1, 15, 9, 0, { cos: 'keeper', acc: 0 })], ['Marcel', 'Hair and Happiness', 'salon', L(0, 11, 2, 5, { outfit: 5 })]],
  verdant: [['Queen Ilyndra', 'Voice of the Canopy', 'elder', L(1, 3, 8, 1, { height: 1.12, hat: 3 })], ['Faelar', 'Provisioner', 'shop', L(0, 6, 4, 2, { height: 1.08 })], ['Orrin Oakhand', 'Armourer', 'smith', L(0, 1, 3, 4, { face: 4 })], ['Lumi', 'Teleporter', 'way', L(1, 4, 9, 0)], ['Sable', 'Barber of Leaves', 'salon', L(2, 5, 7, 5)]],
  frost: [['Jarl Sigrun', 'Shield of Hearthholm', 'elder', L(1, 5, 2, 0, { height: 1.1, build: 1.15 })], ['Olaf Two-Coats', 'Furs and Broth', 'shop', L(0, 1, 5, 1, { face: 4, build: 1.2 })], ['Brynja', 'Runesmith', 'smith', L(1, 4, 6, 1, { build: 1.12 })], ['Eirik', 'Teleporter', 'way', L(0, 2, 2, 0, { face: 4 })], ['Snorri', 'Beard Artist', 'salon', L(0, 0, 0, 2, { face: 4 })]],
  solara: [['Vizier Nahla', 'Keeper of the Sun Clock', 'elder', L(1, 3, 0, 7, { hat: 4 })], ['Zahir', 'Spice and Sundry', 'shop', L(0, 8, 0, 6, { face: 4 })], ['Tariq', 'Bronze-hand', 'smith', L(0, 0, 0, 8, { build: 1.15 })], ['Mirage', 'Teleporter', 'way', L(2, 5, 9, 6)], ['Amani', 'Oils and Braids', 'salon', L(1, 4, 0, 8)]],
  thal: [['Oracle Maelis', 'Heart of Nerith', 'elder', L(1, 3, 10, 10, { hat: 5, height: 1.08 })], ['Brack', 'Salvage and Snails', 'shop', L(0, 0, 0, 10, { build: 1.2 })], ['Coralline', 'Shellwright', 'smith', L(1, 6, 7, 10)], ['Dru', 'Teleporter', 'way', L(2, 2, 10, 10)], ['Pim', 'Pearls and Curls', 'salon', L(2, 7, 9, 10)]],
  ember: [['Thane Durga', 'Lord of the Anvil', 'elder', L(1, 4, 3, 4, { height: .86, build: 1.25 })], ['Bram Coalbeard', 'Ales and Ores', 'shop', L(0, 1, 3, 3, { height: .85, build: 1.25, face: 4 })], ['Old Hammerfell', 'Master Smith', 'smith', L(0, 0, 5, 3, { height: .84, build: 1.28, face: 4 })], ['Sparks', 'Teleporter', 'way', L(1, 7, 3, 4, { height: .86, build: 1.15 })], ['Dagna', 'Braids for Battle', 'salon', L(1, 5, 1, 3, { height: .86, build: 1.2 })]],
  shadow: [['Sister Evelune', 'Last Lamplighter', 'elder', L(1, 3, 5, 0, { hat: 1 })], ['Mortimer', 'Remains and Remedies', 'shop', L(0, 6, 5, 0)], ['Grim Tolliver', 'Coffin Smith', 'smith', L(0, 0, 0, 1, { face: 4 })], ['The Ferryman', 'Teleporter', 'way', L(2, 9, 5, 0, { hat: 1 })], ['Madame Crow', 'Wigs, Mostly', 'salon', L(1, 5, 0, 0)]],
  aether: [['Archon Seraph', 'First Among the Winds', 'elder', L(2, 3, 6, 3, { height: 1.12, hat: 6 })], ['Cirrus', 'Cloudgoods', 'shop', L(0, 2, 6, 2)], ['Halcyon', 'Starsmith', 'smith', L(1, 4, 9, 6)], ['Nimbus', 'Teleporter', 'way', L(2, 7, 10, 1)], ['Aria', 'Silken Winds', 'salon', L(1, 5, 9, 4)]],
};
/** The two traders every town has besides its own five: [name, role, service, look]. Dawnmeadow's stand where they always did. */
const FLY = 'Wings and Wardrobes', JOB = 'Callings';
export const TRADERS = {
  isle: [['Kidlat', FLY, 'fly', L(0, 11, 0, 4, { outfit: 2, hue: 0.55 })], ['Lola Basyang', JOB, 'job', L(1, 14, 6, 5, { height: 0.94 })]],
  haven: [['Sage Linnet', JOB, 'job', L(1, 14, 6, 2, { height: 1.02 })]],
  verdant: [['Wren Skylark', FLY, 'fly', L(1, 4, 3, 2, { outfit: 2, hue: 0.34 })], ['Loremaster Eldan', JOB, 'job', L(0, 6, 6, 1, { height: 1.1, beard: 6 })]],
  frost: [['Astrid Gale', FLY, 'fly', L(1, 5, 2, 0, { outfit: 2, hue: 0.58 })], ['Skald Torvald', JOB, 'job', L(0, 2, 2, 1, { beard: 5, build: 1.15 })]],
  solara: [['Yasmin of the Winds', FLY, 'fly', L(1, 3, 0, 7, { outfit: 2, hue: 0.08 })], ['Sage Idris', JOB, 'job', L(0, 0, 0, 8, { beard: 4 })]],
  thal: [['Finn Driftwing', FLY, 'fly', L(0, 2, 10, 10, { outfit: 2, hue: 0.5 })], ['Tidespeaker Onda', JOB, 'job', L(1, 3, 9, 10)]],
  ember: [['Bellows Marta', FLY, 'fly', L(1, 4, 3, 4, { outfit: 2, height: 0.86, build: 1.2, hue: 0.03 })], ['Runelord Brokk', JOB, 'job', L(0, 1, 5, 3, { height: 0.86, build: 1.25, beard: 6 })]],
  shadow: [['Mister Nightjar', FLY, 'fly', L(0, 6, 0, 0, { outfit: 2, hue: 0.78 })], ['Mother Hollis', JOB, 'job', L(1, 3, 6, 0)]],
  aether: [['Zephyrine', FLY, 'fly', L(1, 5, 9, 4, { outfit: 2, hue: 0.55 })], ['Stargazer Orren', JOB, 'job', L(0, 6, 6, 3, { beard: 6 })]],
};
