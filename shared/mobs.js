// The bestiary. Stats come from level curves; each creature only says how it differs.
const M = (name, arch, art, o = {}) => ({ name, arch, art, hp: 0, hpLv: 0, curve: true, hm: 1, am: 1, speed: 4, aggro: 10, range: 2.4, wind: 0.65, cd: 1.9, xm: 1, rad: 0.8, h: 1.8, ...o });
const B = (name, arch, art, level, o = {}) => ({ ...M(name, arch, art, { rad: 2, h: 5, speed: 3.6, aggro: 15, range: 5, wind: 1.2, cd: 2.4 }), level, boss: true, k: 0.9, respawn: 120, moves: ['swipe', 'throw', 'slam', 'ring'], loot: { min: 2, luck: 0.2 }, hm: 44, per: 14, am: 1.3, xm: 11, rage: `${name.split(',')[0]} is enraged!`, addLv: [Math.max(1, level - 3), Math.max(1, level - 2)], ...o });
export const BEASTS = {
  // Dawnmeadow, below
  rootling: M('Rootling', 'crawler', { c: '#8a5f3a', c2: '#c98a5a', legs: 6, s: 0.62, eye: '#ffe08a' }, { speed: 4.6, h: 1.2, rad: 0.6, am: 0.8, hm: 0.8 }),
  burrowking: B('The Burrow King', 'beast', { c: '#5f4632', c2: '#c9a06a', s: 2.1, tusks: 1, mane: '#6f9a3a', crown: 1 }, 7, { adds: 'rootling', moves: ['swipe', 'charge', 'slam', 'throw'], dungeon: 1, hm: 14, per: 8, fx: '#c9ff8a' }),
  // Verdant Kingdom
  stag: M('Mossback Stag', 'beast', { c: '#8a6a42', c2: '#e8d8b0', s: 1.05, antlers: '#c9b080', mane: '#7fae3e', tall: 1 }, { speed: 5.4, aggro: 7, h: 2.3 }),
  wolf: M('Briar Wolf', 'beast', { c: '#4f5f4a', c2: '#9fb088', s: 0.9, mane: '#6f9a3a', ears: 1, tail: 1 }, { speed: 6, cd: 1.5, hm: 0.85, am: 0.9 }),
  spore: M('Sporecaller', 'plant', { c: '#6a9a3a', c2: '#e87fc0', s: 1 }, { ranged: true, range: 12, aggro: 13, speed: 2.4, wind: 0.8, cd: 2.2, shot: '#ff9fd8', hm: 0.9 }),
  cernwood: B('Cernwood, the First Stag', 'beast', { c: '#6a5236', c2: '#f0e4c0', s: 2.5, antlers: '#dcff9a', mane: '#8fd04a', tall: 1, glow: '#c8ff7a' }, 14, { adds: 'wolf', moves: ['charge', 'slam', 'throw', 'ring'], fx: '#b8ff6a', shot: '#c8ff7a' }),
  webber: M('Silk Webber', 'crawler', { c: '#4a4258', c2: '#b8a0e0', legs: 8, s: 0.85, eye: '#ff6a8a' }, { speed: 5, cd: 1.6, h: 1.4 }),
  arane: B('Arane, the Silkmother', 'crawler', { c: '#3a3048', c2: '#d8b8ff', legs: 8, s: 2.7, eye: '#ff4a7a', glow: '#d8a0ff' }, 16, { adds: 'webber', moves: ['swipe', 'bolts', 'slam', 'throw'], dungeon: 1, fx: '#d8a0ff', shot: '#e0c0ff', h: 4 }),
  // Petalhaven
  hopper: M('Clover Hopper', 'beast', { c: '#e8d8b8', c2: '#ffffff', s: 0.55, ears: 1, mane: '#a8d86a', tail: 1 }, { speed: 4.6, aggro: 3, h: 1.1, rad: 0.5, hm: 0.55, am: 0.5, cd: 2.2 }),
  buzzle: M('Honey Buzzle', 'flyer', { c: '#ffc23d', c2: '#5a3a1a', s: 0.6, bat: 1 }, { speed: 5, aggro: 6, h: 2.1, rad: 0.5, hm: 0.7, am: 0.65 }),
  snapper: M('Petal Snapper', 'plant', { c: '#4f9a3f', c2: '#ff7fa8', s: 0.9 }, { ranged: true, range: 10, aggro: 10, speed: 2.2, wind: 0.9, cd: 2.4, shot: '#ff9fc4', hm: 0.8, am: 0.75 }),
  pebblet: M('Pebblet', 'golem', { tint: 0xc8bca8, eye: '#ffe08a', moss: 0.8 }, { speed: 3, aggro: 7, hm: 1.2, am: 0.85, h: 2.1, rad: 0.95, wind: 0.9 }),
  mossling: M('Mossling', 'humanoid', { c: '#7fae5a', c2: '#c8a87a', eye: '#fff0a0', hunch: 1 }, { speed: 4.4, aggro: 9, h: 1.9, hm: 0.95, am: 0.9 }),
  ridgewolf: M('Ridge Wolf', 'beast', { c: '#8f8a90', c2: '#e8e0dc', s: 0.95, mane: '#b8b0b8', ears: 1, tail: 1 }, { speed: 5.8, cd: 1.5, hm: 0.9, am: 0.9 }),
  honeypaw: B('Honeypaw, the Mountain Bear', 'beast', { c: '#7a4f2e', c2: '#e8c890', s: 2.3, mane: '#a8743f', ears: 1, tusks: 1 }, 13, { adds: 'buzzle', moves: ['swipe', 'slam', 'charge', 'throw'], fx: '#ffd257', hm: 26, per: 10, h: 4.6 }),
  woolly: M('Cloudwool Ram', 'beast', { own: 1 }, { speed: 4.4, aggro: 4, h: 1.5, rad: 0.7, hm: 1.15, am: 0.75, cd: 2.1 }),
  redpanda: M('Emberpaw', 'beast', { own: 1 }, { speed: 5.4, aggro: 6, h: 1.4, rad: 0.6, hm: 0.85, am: 0.85, cd: 1.7 }),
  twinkle: M('Twinkle Bat', 'flyer', { own: 1 }, { speed: 5.4, aggro: 8, h: 1.9, rad: 0.5, hm: 0.75, am: 0.8, cd: 1.5 }),
  /** Never falls, never strikes back. */
  dummy: { name: 'Training Dummy', arch: 'dummy', art: {}, hp: 100000, hpLv: 0, atk: 0, atkLv: 0, speed: 0, aggro: 0, range: 0, wind: 9, cd: 9, xp: 0, gold: [0, 0], rad: 0.5, h: 2, dummy: true },
  // Frostvale
  frostwolf: M('Frost Wolf', 'beast', { c: '#cfdcec', c2: '#ffffff', s: 1, mane: '#eef6ff', ears: 1, tail: 1, eyeC: '#4fb8ff' }, { speed: 6.2, cd: 1.5 }),
  rimelet: M('Rimelet', 'golem', { tint: 0xbfe2ff, eye: '#7fe8ff', moss: 0.1 }, { speed: 3.3, hm: 1.45, am: 1.1, h: 2.3, rad: 1, wind: 0.85, xm: 1.3 }),
  chillwisp: M('Chill Wisp', 'wisp', { c: '#8fc8f0', c2: '#dff4ff', core: '#e8fbff' }, { ranged: true, range: 12, aggro: 13, shot: '#9fe4ff', hm: 0.8, h: 2.4 }),
  hrimgar: B('Hrimgar, the Rime Giant', 'giant', { tint: 0xa8d4ff, rune: '#7fe8ff', moss: 0.05 }, 20, { adds: 'rimelet', k: 1, fx: '#9fe4ff', h: 7.6, rad: 2.3 }),
  icebat: M('Glacier Bat', 'flyer', { c: '#6f8fc0', c2: '#cfe8ff', s: 0.8, bat: 1 }, { speed: 6, cd: 1.4, hm: 0.75, h: 2.6 }),
  vaelora: B('Vaelora, the Frost Wyrm', 'dragon', { c: '#8fc0e8', c2: '#eef8ff', horn: '#dff2ff', glow: '#7fe8ff' }, 22, { adds: 'icebat', moves: ['breath', 'bolts', 'slam', 'throw'], dungeon: 1, fx: '#9fe4ff', shot: '#bff0ff', h: 5.5 }),
  // Solara
  scorpion: M('Dune Scorpion', 'crawler', { c: '#c9803a', c2: '#7a4420', legs: 8, s: 0.95, sting: 1, claws: 1, eye: '#2a1408' }, { speed: 4.4 }),
  stalker: M('Sand Stalker', 'beast', { c: '#d8a45a', c2: '#f4dcb0', s: 1, spikes: '#a8642f', low: 1, tail: 2 }, { speed: 6.4, cd: 1.4, hm: 0.9 }),
  mummy: M('Restless Mummy', 'humanoid', { c: '#dccba0', c2: '#b8a478', eye: '#8affc8', wrap: 1 }, { speed: 2.9, hm: 1.35, am: 1.15, h: 2.1, xm: 1.2 }),
  scarab: M('Tomb Scarab', 'crawler', { c: '#2f8a7a', c2: '#ffd257', legs: 6, s: 0.7, shell: 1, eye: '#ffd257' }, { speed: 5.2, cd: 1.5, hm: 0.8, h: 1.2 }),
  kharzul: B('Kharzul, Scourge of the Sand', 'crawler', { c: '#a85a24', c2: '#ffcf7a', legs: 8, s: 3, sting: 1, claws: 1, eye: '#ff5a2a', glow: '#ffb03a' }, 26, { adds: 'scorpion', moves: ['swipe', 'charge', 'throw', 'ring'], fx: '#ffc04a', h: 4.6 }),
  ankhet: B('Ankhet, the Buried King', 'humanoid', { c: '#e0c070', c2: '#2f6a9a', eye: '#7affff', wrap: 1, king: 1, s: 2.3, staff: '#ffd257' }, 28, { adds: 'mummy', moves: ['bolts', 'throw', 'slam', 'nova'], dungeon: 1, fx: '#ffd257', shot: '#ffe08a', h: 5 }),
  // Thalassia
  crab: M('Reef Crab', 'crawler', { c: '#e0603f', c2: '#ffb08a', legs: 6, s: 0.95, claws: 2, shell: 1, eye: '#1b1210' }, { speed: 3.8, hm: 1.3, h: 1.4 }),
  jelly: M('Moon Jelly', 'jelly', { c: '#c8a0ff', c2: '#ffd0f0', core: '#fff0ff', s: 1 }, { ranged: true, range: 12, aggro: 13, shot: '#e8b0ff', speed: 3, hm: 0.85, h: 2.7 }),
  merrow: M('Merrow Raider', 'humanoid', { c: '#3f8f8a', c2: '#8fe0c8', eye: '#ffe08a', fins: 1, spear: 1 }, { speed: 5, h: 2.1, range: 2.9 }),
  tidebreaker: B('Tidebreaker, the Old Shell', 'crawler', { c: '#3f7f9a', c2: '#ffcf9a', legs: 6, s: 3, claws: 2, shell: 1, barnacle: 1, eye: '#ffef8a' }, 32, { adds: 'crab', moves: ['swipe', 'slam', 'throw', 'ring'], fx: '#7fe8ff', h: 4.6 }),
  thalgorath: B('Thalgorath, the Deep One', 'jelly', { c: '#3a4a8a', c2: '#6affd8', core: '#8affe0', s: 2.9, deep: 1 }, 34, { adds: 'jelly', moves: ['nova', 'throw', 'slam', 'bolts'], dungeon: 1, fx: '#6affd8', shot: '#8affe0', h: 6.4 }),
  // Emberfall
  hound: M('Ember Hound', 'beast', { c: '#3a2a28', c2: '#ff7a2a', s: 1.05, mane: '#ff8a2a', ears: 1, tail: 1, eyeC: '#ffb02a', hot: 1 }, { speed: 6.4, cd: 1.4 }),
  magmite: M('Magmite', 'golem', { tint: 0x6a4a44, eye: '#ff7a1a', moss: 0, lava: 1 }, { speed: 3.3, hm: 1.5, am: 1.15, h: 2.3, rad: 1, wind: 0.85, xm: 1.3 }),
  fireimp: M('Cinder Imp', 'flyer', { c: '#a83a24', c2: '#ffb04a', s: 0.8, bat: 1, horns: 1 }, { ranged: true, range: 12, aggro: 13, shot: '#ff9a3a', speed: 4.6, hm: 0.8, h: 2.6 }),
  cindermaw: B('Cindermaw, the Red Hunger', 'dragon', { c: '#a8321f', c2: '#ffb05a', horn: '#3a2420', glow: '#ff7a1a' }, 38, { adds: 'hound', moves: ['breath', 'charge', 'slam', 'throw'], fx: '#ff8a2a', shot: '#ffae4a', h: 5.5 }),
  vulkaan: B('Vulkaan, the Forge Titan', 'giant', { tint: 0x6a5450, rune: '#ff7a1a', moss: 0 }, 40, { adds: 'magmite', k: 1, moves: ['slam', 'nova', 'swipe', 'ring'], dungeon: 1, fx: '#ff8a2a', shot: '#ff9a3a', h: 7.6, rad: 2.3 }),
  // Shadowmere
  skeleton: M('Gallows Skeleton', 'humanoid', { c: '#e4dcc6', c2: '#8a8478', eye: '#7affc8', bones: 1, sword: 1 }, { speed: 4.4, h: 2.1 }),
  ghoul: M('Marsh Ghoul', 'humanoid', { c: '#7a9a7a', c2: '#4a5a50', eye: '#ffef6a', hunch: 1 }, { speed: 6, cd: 1.4, h: 1.9 }),
  wraith: M('Lantern Wraith', 'wisp', { c: '#3f4a6a', c2: '#7a90b8', core: '#8affc0' }, { ranged: true, range: 12, aggro: 14, shot: '#8affc0', hm: 0.9, h: 2.4 }),
  reeve: B('The Headless Reeve', 'humanoid', { c: '#3a3a4a', c2: '#8a7a4a', eye: '#8affc0', armor: 1, headless: 1, sword: 1, s: 2.4 }, 44, { adds: 'skeleton', moves: ['swipe', 'charge', 'slam', 'nova'], fx: '#8affc0', shot: '#8affc0', h: 5 }),
  morvane: B('Count Morvane, the Unburied', 'humanoid', { c: '#d8d0e0', c2: '#5a1f3a', eye: '#ff4a6a', robe: 1, king: 1, s: 2.3, staff: '#c85aff' }, 46, { adds: 'wraith', moves: ['bolts', 'nova', 'throw', 'ring'], dungeon: 1, fx: '#c85aff', shot: '#d88aff', h: 5 }),
  // Aetheria
  gryphling: M('Gryphling', 'flyer', { c: '#d8a860', c2: '#fff4dc', s: 1, bird: 1 }, { speed: 6.2, cd: 1.4, h: 2.7 }),
  skyray: M('Sky Ray', 'flyer', { c: '#7f90e0', c2: '#f0e0ff', s: 1.05, ray: 1 }, { ranged: true, range: 13, aggro: 14, shot: '#ffe98a', speed: 5, hm: 0.9, h: 2.6 }),
  sentinel: M('Wind Sentinel', 'humanoid', { c: '#f0ece4', c2: '#e0b84a', eye: '#7ad8ff', armor: 1, sword: 1 }, { speed: 4.2, hm: 1.4, am: 1.1, h: 2.2, xm: 1.25 }),
  zephyra: B('Zephyra, the Storm Roc', 'dragon', { c: '#e8d8b0', c2: '#6f8fe0', horn: '#ffd257', glow: '#8ad8ff', feather: 1 }, 50, { adds: 'gryphling', moves: ['charge', 'bolts', 'slam', 'breath'], fx: '#8ad8ff', shot: '#bfe8ff', h: 5.5 }),
  aurelion: B('Aurelion, the First Light', 'humanoid', { c: '#fff4d8', c2: '#ffcf4a', eye: '#ffffff', armor: 1, wings: '#fff0c0', king: 1, s: 2.5, staff: '#fff0a0' }, 50, { adds: 'sentinel', moves: ['nova', 'bolts', 'ring', 'throw'], dungeon: 1, hm: 60, per: 18, fx: '#ffe98a', shot: '#fff0a0', h: 5.4 }),
  // Out of old stories: Greek, Egyptian and Filipino
  satyr: M('Satyr Piper', 'humanoid', { myth: 'biped', head: 'man', skin: '#d9a070', fur: '#7a5334', hair: '#5a3620', eye: '#3f8a4a', horns: 'goat', beard: 0.1, locks: 0.12, laurel: 1, tail: 'goat', weapon: 'pipes', s: 0.95, cloth: '#7a9a3a' }, { ranged: true, range: 11, aggro: 9, speed: 3.6, wind: 0.8, cd: 2.2, shot: '#c8ff8a', hm: 0.85, am: 0.85, h: 2 }),
  duwende: M('Duwende', 'humanoid', { myth: 'duwende', skin: '#c98a5a', shirt: '#c8963a', hair: '#f0ece4', eye: '#2a1c14', hat: '#b8402f', cloth: '#4f7a34', boot: '#5a3a24', s: 0.78 }, { speed: 4.8, aggro: 8, h: 1.5, rad: 0.55, hm: 0.8, am: 0.8, cd: 1.6 }),
  tikbalang: M('Tikbalang', 'beast', { myth: 'biped', head: 'horse', skin: '#6a4a36', fur: '#4a3226', hair: '#1f1714', eye: '#ffb02a', tail: 'horse', wild: 0.08, hunch: 0.16, s: 1.12, w: 1.05, arm: 1.15, claw: '#d8c8a8', cloth: '#7a3a2a', big: 1.05 }, { voice: 'beast', speed: 6, cd: 1.6, h: 2.6, am: 1.05, hm: 1.1, xm: 1.1 }),
  centaur: M('Centaur Lancer', 'humanoid', { myth: 'quad', kind: 'horse', fur: '#8a5a38', sock: '#e8dcc8', hair: '#2f1f18', s: 1, rider: { skin: '#d8a070', head: 'man', hair: '#2f1f18', eye: '#4a2e1c', beard: 0.07, band: '#e3b34a', strap: '#7a3a2a', cuff: 1, weapon: 'spear' } }, { speed: 5.8, range: 3.1, h: 2.5, rad: 1, hm: 1.2, am: 1.05, xm: 1.15 }),
  harpy: M('Cliff Harpy', 'flyer', { myth: 'harpy', low: 'bird', head: 'man', skin: '#e8c0a0', hair: '#5a4a68', eye: '#c98a1f', kind: 1, cloth: '#8fa8c8', wings: '#6f86a8', wings2: '#e4ecf6', s: 0.95 }, { speed: 6, cd: 1.5, h: 2.7, hm: 0.9 }),
  sphinx: M('Dune Sphinx', 'beast', { myth: 'quad', fur: '#d8a860', skin: '#d8a070', head: 'man', hair: '#2f6f9a', eye: '#2f8f7a', band: '#ffd257', kind: 'sphinx', wings: '#c98a3a', wings2: '#ffe9b8', s: 1.1, big: 1.25 }, { ranged: true, range: 12, aggro: 13, shot: '#ffe08a', speed: 4.2, h: 2.1, rad: 1, hm: 1.15 }),
  jackal: M('Jackal Guard', 'humanoid', { myth: 'biped', head: 'jackal', legs: 'man', skin: '#3a3038', fur: '#2a2228', cloth: '#f0e6d0', collar: '#2f6f9a', cuff: 1, wrist: '#e3b34a', weapon: 'khopesh', s: 1.08 }, { speed: 4.8, h: 2.4, hm: 1.25, am: 1.1, xm: 1.2 }),
  siren: M('Coral Siren', 'flyer', { myth: 'harpy', low: 'fish', head: 'man', skin: '#a8d8d0', hair: '#ff7f9f', locks: 0.5, eye: '#8a5fd0', kind: 1, cloth: '#ffcf7a', scale: '#2f9a9a', fin: '#ff9fc4', wings: '#3fa6b8', wings2: '#c8f4ff', s: 0.95 }, { voice: 'jelly', ranged: true, range: 13, aggro: 13, shot: '#ffb0e0', speed: 4.4, hm: 0.9, h: 2.6 }),
  manticore: M('Manticore', 'beast', { myth: 'quad', fur: '#b8442f', head: 'lion', mane: '#4a1f1a', eye: '#ffd23d', spikes: '#3a1a18', tail: 'sting', bat: 1, wings: '#5a2420', wings2: '#d8603a', s: 1.15 }, { speed: 5.6, h: 2.2, rad: 1, hm: 1.25, am: 1.1, xm: 1.2 }),
  manananggal: M('Manananggal', 'flyer', { myth: 'harpy', low: 'none', head: 'hag', skin: '#c8b8b0', hair: '#17131c', cloth: '#6a2434', claw: '#2a1a1c', wings: '#3a2430', wings2: '#7a3a4a', glow: '#ff4a3a', s: 1 }, { speed: 6.2, cd: 1.4, h: 2.8, am: 1.1 }),
  kapre: M('Kapre', 'giant', { myth: 'kapre', head: 'man', skin: '#4a3a30', fur: '#2f2620', hair: '#1f1814', beard: 0.18, eye: '#ffb02a', legs: 'man', cloth: '#5a6a34', belt: '#6a4a30', s: 1.55, w: 1.22, arm: 1.35, hunch: 0.14, big: 1.1 }, { voice: 'giant', speed: 3.4, h: 3.3, rad: 1.2, hm: 1.7, am: 1.25, wind: 0.95, range: 3.2, xm: 1.5 }),
  pegasus: M('Storm Pegasus', 'beast', { myth: 'quad', kind: 'horse', fur: '#e8e4f0', head: 'horse', hair: '#6f8fe0', eye: '#3a5fc8', wings: '#c8d4f4', wings2: '#ffffff', s: 1.05, big: 1.05 }, { speed: 6.4, cd: 1.5, h: 2.4, rad: 1 }),
  nemean: M('Nemean Lion', 'beast', { myth: 'quad', fur: '#e0aa48', head: 'lion', mane: '#a8641f', s: 1.2 }, { speed: 6, h: 2, rad: 1, hm: 1.45, am: 1.15, xm: 1.3 }),
  asterion: B('Asterion, the Minotaur', 'humanoid', { myth: 'biped', head: 'bull', skin: '#8a5438', fur: '#4a2a1e', w: 1.3, arm: 1.5, big: 1.25, tail: 'bull', cloth: '#9a2f24', strap: '#3a2218', cuff: 1, weapon: 'axe', s: 2.3, hunch: 0.1, tallHead: 0.15 }, 16, { adds: 'centaur', moves: ['charge', 'swipe', 'slam', 'ring'], fx: '#ffb06a', h: 4.8 }),
  brontes: B('Brontes, the Cyclops', 'giant', { myth: 'biped', head: 'cyclops', legs: 'man', skin: '#c8936a', hair: '#6a3a22', w: 1.32, arm: 1.5, big: 1.2, cloth: '#6a5a4a', belt: '#5a3a24', boot: '#4a3428', strap: '#5a3a24', weapon: 'club', s: 2.75 }, 21, { adds: 'harpy', moves: ['slam', 'throw', 'swipe', 'ring'], fx: '#cfe8ff', h: 5.4, rad: 2.1 }),
  medusa: B('Medusa, the Stone Gaze', 'humanoid', { myth: 'gorgon', fem: 1, skin: '#9ab87a', scale: '#4f7a3a', belly: '#d8cf8a', cloth: '#e3b34a', eye: '#d8a01f', glow: '#d8ff5a', cuff: 1, claw: '#3a4a24', hair: '#3f5f2f', s: 2.1 }, 28, { adds: 'jackal', moves: ['bolts', 'breath', 'nova', 'throw'], fx: '#c8ff6a', shot: '#d8ff7a', h: 4.8 }),
  bakunawa: B('Bakunawa, the Moon Eater', 'dragon', { myth: 'serpent', c: '#1f5f8a', c2: '#a8f0e0', fin: '#ff9a5a', horn: '#f0e4c0', glow: '#ffe98a', s: 1.7 }, 33, { adds: 'siren', moves: ['breath', 'charge', 'nova', 'bolts'], fx: '#9ff0ff', shot: '#fff2c0', h: 6 }),
  cerberus: B('Cerberus, the Gatekeeper', 'beast', { myth: 'quad', fur: '#4a3a3c', head: 'dog', heads: 3, spikes: '#ff6a2a', tail: 'snake', glow: '#ff5a1a', s: 2.7, big: 1.02 }, 39, { adds: 'hound', moves: ['breath', 'charge', 'swipe', 'slam'], fx: '#ff7a2a', shot: '#ff9a3a', h: 4.6 }),
  hydra: B('The Lernaean Hydra', 'dragon', { myth: 'hydra', c: '#3f6a5a', c2: '#c8c88a', fin: '#a84a7a', horn: '#e8dcc0', glow: '#c8ff3a', s: 1.85 }, 45, { adds: 'ghoul', moves: ['breath', 'bolts', 'slam', 'throw'], fx: '#a8ff5a', shot: '#c8ff5a', h: 5 }),
  chimera: B('The Chimera', 'beast', { myth: 'quad', fur: '#d8963a', head: 'lion', mane: '#8a3a1f', goat: 1, tail: 'snake', bat: 1, wings: '#6a3a5a', wings2: '#c87a5a', eye: '#ff7a2a', s: 2.6 }, 50, { adds: 'nemean', moves: ['breath', 'charge', 'nova', 'swipe'], fx: '#ffb04a', shot: '#ffca6a', h: 5 }),
  // The great isle. Bodies are in client/islefolk.js.
  toothbloom: M('Toothbloom', 'plant', { own: 1 }, { speed: 2.6, aggro: 6, h: 1.9, rad: 0.6, hm: 0.85, am: 0.8, cd: 1.7 }),
  bumble: M('Puddingbee', 'flyer', { own: 1 }, { speed: 5, aggro: 7, h: 1.9, rad: 0.55, hm: 0.75, am: 0.75, cd: 1.6 }),
  goblin: M('Bigear Goblin', 'humanoid', { own: 1 }, { speed: 5.2, aggro: 10, h: 1.6, rad: 0.6, hm: 0.9, am: 0.9, cd: 1.5 }),
  mosscowl: M('Mosscowl Mage', 'humanoid', { own: 1 }, { ranged: true, range: 12, aggro: 12, speed: 3.2, wind: 0.85, cd: 2.2, shot: '#a8ff6a', hm: 0.85, h: 2.2 }),
  ogre: M('Potbelly Ogre', 'giant', { own: 1 }, { voice: 'giant', speed: 3.2, h: 3.1, rad: 1.2, hm: 1.7, am: 1.2, wind: 0.95, range: 3.2, xm: 1.5 }),
  ratling: M('Barrow Rat', 'beast', { own: 1 }, { speed: 6, aggro: 9, h: 1.2, rad: 0.6, hm: 0.75, am: 0.85, cd: 1.3 }),
  zombie: M('Shambling Boy', 'humanoid', { own: 1 }, { speed: 2.8, h: 1.9, hm: 1.3, am: 1.05, xm: 1.1 }),
  gloombat: M('Tomb Bat', 'flyer', { own: 1 }, { speed: 6.2, cd: 1.3, hm: 0.75, am: 0.9, h: 2.2, rad: 0.5 }),
  bogghost: M('Bog Haunt', 'jelly', { own: 1 }, { ranged: true, range: 11, aggro: 11, speed: 3, shot: '#8affa0', hm: 1.05, h: 1.9 }),
  reaper: M('Grey Reaper', 'humanoid', { own: 1 }, { speed: 4.6, range: 3.2, h: 2.6, hm: 1.35, am: 1.2, wind: 0.8, xm: 1.35 }),
  keepling: M('Keepling', 'golem', { own: 1 }, { speed: 3, h: 2.6, rad: 1.05, hm: 1.5, am: 1.1, wind: 0.9, xm: 1.3 }),
  brute: M('Bronze Brute', 'humanoid', { own: 1 }, { speed: 4.4, h: 2.8, rad: 1, range: 2.9, hm: 1.4, am: 1.15, xm: 1.25 }),
  azure: M('Azure Knight', 'humanoid', { own: 1 }, { speed: 4.8, h: 2.6, range: 3.1, hm: 1.45, am: 1.15, xm: 1.3 }),
  cultist: M('Ember Cultist', 'humanoid', { own: 1 }, { ranged: true, range: 12, aggro: 13, speed: 3.6, shot: '#ff9a3a', hm: 0.95, h: 2.5 }),
  whelp: M('Maw Whelp', 'dragon', { own: 1 }, { speed: 5.4, h: 1.9, rad: 0.9, hm: 1.2, am: 1.05, cd: 1.6, xm: 1.15 }),
  hellhorn: M('Hellhorn', 'humanoid', { own: 1 }, { speed: 4.8, h: 3, rad: 1.05, range: 3.1, hm: 1.5, am: 1.2, xm: 1.35 }),
  oldgate: B('Oldgate, the Walking Keep', 'golem', { own: 1 }, 24, { adds: 'keepling', k: 1.05, moves: ['slam', 'swipe', 'throw', 'ring'], fx: '#ffd27a', shot: '#ffe0a0', h: 8.6, rad: 2.6, speed: 3.2 }),
  ignivar: B('Ignivar, the First Flame', 'dragon', { c: '#a81f1a', c2: '#ff9a3a', horn: '#f0dcb0', glow: '#ffb02a' }, 30, { adds: 'whelp', moves: ['breath', 'charge', 'nova', 'slam'], fx: '#ff8a2a', shot: '#ffb04a', h: 5.8, rad: 2.3 }),
};
export const mobHp = (D, l) => D.curve ? Math.round((40 + 22 * l + 0.9 * l * l) * D.hm) : D.hp + D.hpLv * (l - 1);
export const mobAtk = (D, l) => D.curve ? (6 + 3 * l + 0.05 * l * l) * D.am : D.atk + D.atkLv * (l - 1);
export const mobXp = (D, l) => D.curve ? (12 + 8 * l + 0.15 * l * l) * D.xm : D.xp + (l - 1) * 4;
export const mobGold = (D, l) => D.curve ? [Math.round((2 + l) * (D.boss ? 9 : 0.8)), Math.round((4 + l * 1.6) * (D.boss ? 12 : 1))] : D.gold;
/** Extra health for each additional challenger of a boss. */
export const mobPer = (D, l) => D.hpPer ?? (D.per ? Math.round((40 + 22 * l + 0.9 * l * l) * D.per) : 0);
