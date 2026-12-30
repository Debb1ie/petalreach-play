// Things you wear for fun, fly on, put in your house, and the first steps every newcomer takes. Plain data for both sides.

/** Ways to fly. speed forwards, sink while you do nothing, lift while you hold Space (uses stamina). Without one you still have your leaf. */
export const FLY = {
  leaf: { name: 'Great Leaf', speed: 9.2, sink: 1.9, lift: 0, c: '#8fc83f', desc: 'The one everybody starts with.' },
  parasol: { name: 'Petal Parasol', speed: 9.2, sink: 0.85, lift: 0, price: 180, c: '#ff9fc4', desc: 'Falls half as fast as a leaf. Very stylish.' },
  board: { name: 'Rune Skyboard', speed: 12, sink: 1, lift: 3.6, price: 450, c: '#5ad0ff', desc: 'Stand on it, lean, go. Leaves a trail of light.' },
  broom: { name: 'Witch\'s Broom', speed: 13, sink: 0.6, lift: 4, price: 700, c: '#d8a24a', desc: 'Sweeps nothing. Goes everywhere.' },
  wings: { name: 'Butterfly Wings', speed: 10.5, sink: 0.7, lift: 5, price: 900, c: '#c88aff', desc: 'Bold colours, black veins and a great eye on each wing.' },
  angel: { name: 'Feathered Wings', speed: 13, sink: 0.55, lift: 5.6, price: 900, c: '#fff4d8', desc: 'Every feather laid by hand. They beat hard when you climb.' },
  fairy: { name: 'Fairy Wings', speed: 11.5, sink: 0.6, lift: 5.4, price: 900, c: '#ffb0d8', desc: 'Clear film in a glitter frame. It turns every colour in the light.' },
  ember: { name: 'Emberfly Wings', speed: 12, sink: 0.65, lift: 5.4, price: 900, c: '#ff8a4a', desc: 'Five thin petals of amber glass on each side.' },
  dusk: { name: 'Duskmoth Wings', speed: 11, sink: 0.55, lift: 5.2, price: 900, c: '#f08a3a', desc: 'Soft as dust, with down at the shoulders and curling tails.' },
  luna: { name: 'Moonfly Wings', speed: 12, sink: 0.55, lift: 5.4, price: 900, c: '#6fc8ff', desc: 'They drink moonlight all day and give it back at night.' },
  frost: { name: 'Frost Wyvern Wings', speed: 13, sink: 0.7, lift: 5.6, price: 900, c: '#7fc0d8', desc: 'Old, torn and cold to the touch. The horns still grow.' },
  dragon: { name: 'Dragon Wings', speed: 13, sink: 0.7, lift: 5.8, price: 900, c: '#e87a3a', desc: 'Thick hide, long fingers and claws at the bend.' },
  soul: { name: 'Soulfire Wings', speed: 12.5, sink: 0.6, lift: 5.6, price: 900, c: '#5ad0ff', desc: 'Cold blue flame that pours from two golden shells.' },
  cinder: { name: 'Cinder Wings', speed: 12.5, sink: 0.6, lift: 5.6, price: 900, c: '#ff7a2a', desc: 'A hundred small flames, all of them awake.' },
  phoenix: { name: 'Phoenix Wings', speed: 13, sink: 0.55, lift: 5.8, price: 900, c: '#ffa03a', desc: 'Burning feathers under plates of old gold.' },
  royal: { name: 'Royal Mantle Wings', speed: 12, sink: 0.5, lift: 5.5, price: 900, c: '#f0d070', desc: 'Two golden hoods, one red plume and one blue. Both sides agreed on it.' },
  cloud: { name: 'Saddled Cloud', speed: 10, sink: 0.12, lift: 5, price: 1200, c: '#f4f8ff', desc: 'A saddle, three lanterns and a cloud. It hardly sinks at all.' },
  manta: { name: 'Sky Manta', speed: 14, sink: 0.4, lift: 4.6, price: 1600, c: '#6f8fe8', desc: 'It swims through air as if it were water.' },
  gryphon: { name: 'Gryphon', speed: 16, sink: 0.6, lift: 6.5, price: 2600, c: '#e0b060', desc: 'The fastest wings in the Reach, with a mind of its own.' },
  seraph: { name: 'Pegasus', speed: 15, sink: 0.5, lift: 6, price: 2200, c: '#ffe9a8', desc: 'A white horse with the wings of a swan. It lands only when you do.' },
  drake: { name: 'Sky Drakeling', speed: 16.5, sink: 0.55, lift: 6.5, price: 3200, c: '#4fbfb0', desc: 'Still small, already brave. It wears the goggles, not you.' },
};
/** What you ride. 1 to 3 are the wild horses you tame; the rest are sold by the skippers. They all run equally fast. */
export const MOUNT = {
  1: { name: 'Bay Horse', c: '#9a6238', desc: 'Tamed with berries, west of Dawnmeadow village.' }, 2: { name: 'Cream Horse', c: '#efe4d2', desc: 'Tamed with berries, west of Dawnmeadow village.' }, 3: { name: 'Dark Horse', c: '#51403a', desc: 'Tamed with berries, west of Dawnmeadow village.' },
  4: { art: 'strider', name: 'Sunny Strider', price: 600, c: '#ffc83a', desc: 'A great yellow bird with strong legs and strong opinions.' },
  5: { art: 'gryphcub', name: 'Highland Gryphon', price: 1200, c: '#9fe0c8', desc: 'Half eagle, half lion, all pride. Folds its wings when it stands.' },
  6: { art: 'redwolf', name: 'Russet Dire Wolf', price: 1500, c: '#a8462c', desc: 'Taller than its rider, thick in the fur, and loyal to one person.' },
  7: { art: 'broomcloud', name: 'Cloud Broom', price: 900, c: '#d8a24a', desc: 'A broom that floats just above the ground on a cloud of its own.' },
  8: { art: 'drakeling', name: 'Teal Dragon', price: 2000, c: '#4fbfb0', desc: 'Fully grown, scaled from nose to tail, and gentle with whoever feeds it.' },
};
/** Wings whose two colours you may choose. */
export const WORN = ['wings', 'angel', 'fairy', 'ember', 'dusk', 'luna', 'frost', 'dragon', 'soul', 'cinder', 'phoenix', 'royal'], TINTED = [...WORN, 'seraph'];
export const flyOf = p => FLY[p?.wear?.fly] ?? FLY.leaf;
/** Whole outfits worn over your armour. They change how you look and nothing else. fit is the cut, base is hue, saturation and lightness. */
export const COSTUME = {
  keeper: { name: 'Waykeeper Uniform', price: 260, fit: 3, base: [0.62, 0.42, 0.24], hat: 'band', c: '#4a5f9a', desc: 'Navy dress and white apron, or waistcoat. At your service.' },
  kimono: { name: 'Festival Robe', price: 320, fit: 1, base: [0.96, 0.62, 0.5], hat: 'pin', sash: '#ffd257', c: '#e0527a', desc: 'Wide sash, bright print, made for lanterns and music.' },
  corsair: { name: 'Corsair Coat', price: 380, fit: 2, base: [0.0, 0.6, 0.3], hat: 'tricorn', c: '#a83030', desc: 'Smells faintly of salt and other people\'s gold.' },
  seaside: { name: 'Seaside Shirt', price: 160, fit: 4, base: [0.5, 0.6, 0.5], hat: 'straw', c: '#3fb8b0', desc: 'For days when nothing needs slaying.' },
  shade: { name: 'Night Runner', price: 420, fit: 4, base: [0.72, 0.2, 0.13], hat: 'mask', c: '#4a4258', desc: 'Dark cloth, soft soles, no questions.' },
  star: { name: 'Starweaver Robe', price: 480, fit: 1, base: [0.7, 0.55, 0.3], hat: 'wizard', c: '#6a4ad0', desc: 'The hat is taller than it needs to be.' },
  rabbit: { name: 'Moon Rabbit', price: 340, fit: 3, base: [0.93, 0.6, 0.72], hat: 'ears', c: '#ffb8d0', desc: 'Long ears, a round tail and nothing to prove.' },
  winter: { name: 'Winterfair Coat', price: 400, fit: 2, base: [0.98, 0.66, 0.38], hat: 'fur', c: '#d84a4a', desc: 'Warm red wool with a white trim.' },
  rose: { name: 'Rose Knight', price: 650, fit: 5, base: [0.95, 0.6, 0.32], hat: 'crown', c: '#b8284a', desc: 'Crimson and cream, for grand entrances.' },
  wedding: { name: 'Wedding Clothes', price: 500, fit: 5, base: [0.1, 0.25, 0.86], hat: 'veil', c: '#fff4e0', desc: 'White and gold. Given to every couple at the chapel.' },
};
/** Seats, tables and the rest for inside your house. w and d are half its width and depth. Buy with gold or make from materials. */
export const FURN = {
  bed: { name: 'Bed', price: 90, cost: { wood: 14, d_dollop: 2 }, w: 0.65, d: 1.1, use: 'sleep', desc: 'Sleep until you are whole. You wake Well Rested.' },
  double: { name: 'Double Bed', price: 260, cost: { wood: 30, herb: 6, crystal: 1 }, w: 1.05, d: 1.1, use: 'sleep', desc: 'Room for two, with far too many pillows.' },
  bench: { name: 'Crafting Table', price: 120, cost: { wood: 16, ore: 4 }, w: 0.85, d: 0.45, use: 'craft', desc: 'Everything you make here is made twice as carefully: gear comes out one step luckier.' },
  stove: { name: 'Stove', price: 140, cost: { stone: 20, ore: 5 }, w: 0.6, d: 0.45, use: 'cook', desc: 'Cook without a campfire.' },
  chest: { name: 'Storage Chest', price: 80, cost: { wood: 12, ore: 2 }, w: 0.6, d: 0.4, use: 'store', desc: 'The same storage as in every town.' },
  wardrobe: { name: 'Wardrobe', price: 150, cost: { wood: 24 }, w: 0.7, d: 0.35, use: 'dress', desc: 'Change your costume.' },
  table: { name: 'Table', price: 60, cost: { wood: 10 }, w: 0.8, d: 0.55, desc: 'Set for supper.' },
  chair: { name: 'Chair', price: 25, cost: { wood: 4 }, w: 0.32, d: 0.32, use: 'sit', desc: 'For sitting. It is a chair.' },
  sofa: { name: 'Sofa', price: 160, cost: { wood: 14, d_puffcap: 3 }, w: 1.0, d: 0.45, use: 'sit', desc: 'Soft enough to lose an afternoon in.' },
  hearth: { name: 'Fireplace', price: 200, cost: { stone: 40 }, w: 0.9, d: 0.4, desc: 'Crackles all night.' },
  shelf: { name: 'Bookshelf', price: 110, cost: { wood: 18 }, w: 0.75, d: 0.25, desc: 'Mostly read.' },
  rug: { name: 'Round Rug', price: 70, cost: { d_dollop: 2, herb: 2 }, w: 1.2, d: 1.2, flat: true, desc: 'Ties the room together.' },
  lamp: { name: 'Standing Lamp', price: 45, cost: { wood: 3, ore: 1 }, w: 0.25, d: 0.25, desc: 'A warm corner.' },
  plant: { name: 'Potted Tree', price: 40, cost: { wood: 2, herb: 2 }, w: 0.3, d: 0.3, desc: 'Ask it how its day was.' },
  bath: { name: 'Bathtub', price: 240, cost: { ore: 10, stone: 10 }, w: 1.0, d: 0.55, use: 'bath', desc: 'Warm water and quiet. Clears hunger and aches.' },
  piano: { name: 'Little Piano', price: 420, cost: { wood: 40, ore: 6, crystal: 1 }, w: 0.8, d: 0.45, use: 'play', desc: 'Plays a gentle tune.' },
  mirror: { name: 'Tall Mirror', price: 95, cost: { wood: 5, crystal: 1 }, w: 0.4, d: 0.2, use: 'dress', desc: 'You look well.' },
};
/** Width and depth of the room, and how much furniture fits, by house level. */
export const ROOM = [null, { w: 9, d: 7.5, max: 12 }, { w: 11.5, d: 9, max: 20 }, { w: 14, d: 11, max: 32 }];
export const ROOM_Y = 400;
/** How high anyone can fly. The insides of houses are far above this. */
export const SKY_TOP = 280;
const half = (k, r) => { const F = FURN[k], s = Math.abs(Math.sin(r)) > 0.7; return s ? [F.d, F.w] : [F.w, F.d]; };
/** Why furniture cannot stand here, or null. x and z are measured from the middle of the room; the door is in the middle of the wall at +z. */
export function furnProblem(h, k, x, z, r, skip = -1) {
  const F = FURN[k], S = ROOM[h.lv], L = h.f ?? []; if (!F) return 'What is that?'; const [w, d] = half(k, r); if (L.length - (skip >= 0 ? 1 : 0) >= S.max) return 'Your house is full.';
  if (Math.abs(x) + w > S.w / 2 - 0.05 || Math.abs(z) + d > S.d / 2 - 0.05) return 'Too close to the wall.'; if (!F.flat && z + d > S.d / 2 - 1.3 && Math.abs(x) < w + 0.75) return 'Keep the doorway clear.';
  if (!F.flat && L.some((o, i) => { if (i === skip || FURN[o.k].flat) return false; const [a, b] = half(o.k, o.r); return Math.abs(o.x - x) < a + w - 0.02 && Math.abs(o.z - z) < b + d - 0.02; })) return 'Something is already there.'; return null;
}
/** People you can come to love, and what they like to be given. */
export const SWEET = {
  lila: { name: 'Lila', role: 'Florist', likes: 'herb', lines: ['Oh! A customer. Or are you lost? Both are welcome.', 'The tulips lean towards you, you know. I checked twice.', 'I saved you the first rose of the week. Do not tell the others.', 'I count the hours by when you usually walk past.', 'Whatever grows between us, I would like to keep watering it.'] },
  rowan: { name: 'Rowan', role: 'Ranger', likes: 'wood', lines: ['Mind the roots. They were here before either of us.', 'You walk quietly. That is high praise from me.', 'There is a ledge on the mountain with the best sunset. I have never shown anyone.', 'I carved this. It was going to be a spoon. It turned out to be your face.', 'I have guarded this valley for years. I would rather guard it with you.'] },
  sol: { name: 'Sol', role: 'Musician', likes: 'berry', lines: ['Sit, sit! Every song needs somebody to be about.', 'You hum when you are thinking. In tune, too.', 'I wrote a verse today. It has your boots in it.', 'I keep losing the ending. I think I do not want it to end.', 'Be my chorus. The part everyone waits for.'] },
  mira: { name: 'Mira', role: 'Baker', likes: 'morsel', lines: ['Careful, that tray is hot. So was the last one.', 'You always pick the corner piece. I started cutting more corners.', 'I burned the bread. I was looking at the door.', 'My grandmother said to marry someone who finishes the crusts.', 'There is a place at my table. There always will be, for you.'] },
};
export const HEARTS = 10, RING_COST = 400, GIFT_WAIT = 300;
/** The first steps: id, what to do, how to do it. */
export const STEPS = [
  ['talk', 'Talk to someone', 'Walk up to anyone in town and press E. Pick a line, then press OK.'], ['kill', 'Defeat three monsters', 'Hold the left mouse button, or press G and your character hunts by itself.'], ['wear', 'Wear something you found', 'Press I, then double-click a piece of gear.'],
  ['sit', 'Sit down and rest', 'Press Z to sit, X to lie down. Health comes back faster.'], ['swim', 'Go for a swim', 'Walk into the pond south-east of Dawnmeadow, or the lake in Petalhaven.'], ['fly', 'Fly', 'Jump with Space, then hold Space again in the air.'],
  ['chop', 'Gather wood or stone', 'Hold E beside a tree or a boulder.'], ['train', 'Hit a training dummy', 'Drillmaster Hale\'s yard is in Petalhaven, through the gate west of Dawnmeadow.'], ['climb', 'Climb Cloudrest Peak', 'Walk up the steep mountain in Petalhaven. Rest on the ledges.'], ['house', 'Build a house', 'Press N. You need 40 wood and 20 stone.'],
];
export const STEP_GOLD = 40, STEP_PRIZE = 'board';
