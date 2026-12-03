import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildStandaloneHouse, houseRoom as room, houseDoor as door, houseFixture as fixture } from './house-from-plan.mjs';

const stone = 'live:stone';
const timber = 'live:wood';
const table = 'pack4:059';
const bench = 'pack4:058';
const crate = 'pack4:057';
const lamp = 'pack4:035';
const bed = (x, z, roomId) => fixture(x, z, roomId, 'pack5:082', 'wanderer-quilt');

const emberwell = {
  category: 'house', biome: 'desert', size: 'small', index: 12,
  title: 'Emberwell Long Court House', w: 32, d: 27,
  plan: 'Two front rooms lead to a deep central shade gallery that wraps the house court.',
  detail: 'Low stone court walls face a pair of elevated rear roof terraces and a recessed north-east corner.',
  roof: 'courtyard', skin: stone, roofAsset: stone,
  exteriorNotches: [[0, 15, 8, 26], [24, 0, 31, 6], [0, 0, 4, 3]],
  courtyard: [16, 12, 21, 16],
  segments: [[15, 2, 15, 8], [2, 9, 30, 9], [11, 10, 11, 19],
    [24, 10, 24, 19], [9, 20, 30, 20], [20, 21, 20, 24]],
  entry: [9, 1, 'front-hall'],
  doors: [
    door(15, 5, 'front-hall', 'tea-room'), door(8, 9, 'front-hall', 'dry-store'),
    door(19, 9, 'tea-room', 'court-gallery'), door(11, 13, 'dry-store', 'court-gallery'),
    door(24, 14, 'court-gallery', 'kitchen'), door(15, 20, 'court-gallery', 'west-bedroom'),
    door(27, 20, 'kitchen', 'east-bedroom'), door(20, 23, 'west-bedroom', 'east-bedroom'),
  ],
  rooms: [
    room('front-hall', 6, 2, 14, 8), room('tea-room', 16, 2, 29, 8),
    room('dry-store', 2, 10, 11, 18), room('court-gallery', 12, 10, 23, 19),
    room('kitchen', 25, 10, 29, 19), room('west-bedroom', 10, 21, 19, 24),
    room('east-bedroom', 21, 21, 29, 24),
  ],
  windows: [[6, 1, 'north'], [12, 1, 'north'], [21, 1, 'north'], [23, 4, 'east'],
    [1, 11, 'west'], [9, 18, 'west'], [30, 13, 'east'], [30, 18, 'east'], [13, 25, 'south'], [25, 25, 'south']],
  fixtures: [fixture(8, 5, 'front-hall', bench), fixture(18, 4, 'tea-room', table),
    fixture(6, 12, 'dry-store', crate), fixture(14, 16, 'court-gallery', lamp),
    fixture(27, 12, 'kitchen', table), bed(12, 22, 'west-bedroom'), bed(25, 22, 'east-bedroom')],
  roofWings: [
    { rect: [0, 0, 15, 9], style: 'step-front', raise: 0 },
    { rect: [9, 20, 31, 26], style: 'edge-rise', raise: 2 },
    { rect: [22, 10, 31, 19], style: 'long-gable', raise: 1 },
  ],
  posts: [7, 18],
  interiorPiers: [[10, 6], [20, 6], [5, 13], [8, 12], [14, 11], [14, 18], [21, 18],
    [27, 15], [15, 23], [23, 23], [28, 23]],
};

const boughcross = {
  category: 'house', biome: 'enchanted-forest', size: 'small', index: 9,
  title: 'Boughcross Twin Glade House', w: 34, d: 30,
  plan: 'A pair of galleries cross in the middle of the house and split into separate sleeping wings around a rear glade.',
  detail: 'The west roof shelters a weaving room and the raised east roof covers a family table and a separate sleeping wing.',
  roof: 'butterfly', skin: timber, roofAsset: timber,
  exteriorNotches: [[11, 21, 20, 29], [26, 0, 33, 5], [0, 10, 6, 15]],
  segments: [[17, 2, 17, 9], [7, 10, 32, 10], [17, 11, 17, 19], [2, 20, 32, 20]],
  entry: [11, 1, 'woven-vestibule'],
  doors: [
    door(17, 6, 'woven-vestibule', 'family-study'), door(12, 10, 'woven-vestibule', 'west-gallery'),
    door(22, 10, 'family-study', 'east-gallery'), door(17, 15, 'west-gallery', 'east-gallery'),
    door(7, 20, 'west-gallery', 'west-bedroom'), door(25, 20, 'east-gallery', 'east-bedroom'),
  ],
  rooms: [
    room('woven-vestibule', 2, 2, 16, 9), room('family-study', 18, 2, 31, 9),
    room('west-gallery', 7, 11, 16, 19), room('east-gallery', 18, 11, 31, 19),
    room('west-bedroom', 2, 21, 9, 27), room('east-bedroom', 22, 21, 31, 27),
  ],
  windows: [[4, 1, 'north'], [15, 1, 'north'], [23, 1, 'north'], [1, 6, 'west'], [7, 13, 'west'],
    [1, 18, 'west'], [10, 25, 'east'], [21, 25, 'west'], [32, 14, 'east'], [5, 28, 'south'], [28, 28, 'south']],
  fixtures: [fixture(6, 6, 'woven-vestibule', bench), fixture(21, 4, 'family-study', table),
    fixture(12, 14, 'west-gallery', table), fixture(27, 15, 'east-gallery', lamp),
    bed(5, 23, 'west-bedroom'), bed(28, 24, 'east-bedroom')],
  roofWings: [
    { rect: [0, 16, 10, 29], style: 'step-front', raise: 2 },
    { rect: [21, 11, 33, 29], style: 'double-hill', raise: 1 },
    { rect: [0, 0, 25, 9], style: 'long-gable', raise: 1 },
  ],
  posts: [4, 16, 24],
  interiorPiers: [[5, 4], [10, 5], [14, 6], [20, 7], [24, 4], [29, 8], [11, 16], [15, 13],
    [21, 15], [26, 12], [28, 17], [5, 17], [8, 24], [25, 25], [29, 22]],
};

const granitefold = {
  category: 'house', biome: 'mountain', size: 'small', index: 13,
  title: 'Granitefold Long Hearth House', w: 27, d: 35,
  plan: 'A sheltered front hall opens on a stone hearth and crossed workshop routes under a long roof ridge.',
  detail: 'Three setbacks keep the long house clear of the ridge face. Lower roof aprons cover the north entry and rear bedchambers.',
  roof: 'terrace', skin: stone, roofAsset: timber,
  exteriorNotches: [[0, 0, 7, 8], [21, 12, 26, 22], [0, 26, 5, 34]],
  segments: [[8, 9, 25, 9], [15, 10, 15, 16], [2, 17, 20, 17], [11, 18, 11, 23],
    [2, 24, 25, 24], [16, 25, 16, 32]],
  entry: [13, 1, 'ridge-lobby'],
  doors: [
    door(13, 9, 'ridge-lobby', 'hearth'), door(21, 9, 'ridge-lobby', 'workshop'),
    door(15, 13, 'hearth', 'workshop'), door(7, 17, 'hearth', 'scullery'),
    door(18, 17, 'workshop', 'stores'), door(11, 21, 'scullery', 'stores'),
    door(9, 24, 'scullery', 'west-bedroom'), door(19, 24, 'stores', 'east-bedroom'),
    door(16, 29, 'west-bedroom', 'east-bedroom'),
  ],
  rooms: [
    room('ridge-lobby', 9, 2, 24, 8), room('hearth', 2, 10, 14, 16),
    room('workshop', 16, 10, 24, 16), room('scullery', 2, 18, 10, 23),
    room('stores', 12, 18, 24, 23), room('west-bedroom', 7, 25, 15, 32),
    room('east-bedroom', 17, 25, 24, 32),
  ],
  windows: [[10, 1, 'north'], [17, 1, 'north'], [23, 1, 'north'], [8, 6, 'west'],
    [1, 13, 'west'], [1, 21, 'west'], [20, 16, 'east'], [20, 21, 'east'], [6, 29, 'west'],
    [25, 28, 'east'], [10, 33, 'south'], [21, 33, 'south']],
  fixtures: [fixture(13, 4, 'ridge-lobby', bench), fixture(10, 13, 'hearth', lamp),
    fixture(18, 12, 'workshop', table), fixture(5, 21, 'scullery', table),
    fixture(16, 22, 'stores', crate), bed(10, 28, 'west-bedroom'), bed(22, 29, 'east-bedroom')],
  roofWings: [
    { rect: [0, 10, 20, 23], style: 'long-gable', raise: 2 },
    { rect: [0, 0, 26, 9], style: 'step-front', raise: 0 },
    { rect: [6, 25, 26, 34], style: 'edge-rise', raise: 1 },
  ],
  posts: [10, 18, 23],
  interiorPiers: [[11, 6], [17, 5], [22, 5], [6, 13], [12, 12], [18, 14],
    [7, 19], [14, 20], [18, 21], [9, 30], [13, 27], [20, 27], [21, 31]],
};

const rimesill = {
  category: 'house', biome: 'snow', size: 'small', index: 13,
  title: 'Rimesill Double Windbreak House', w: 34, d: 26,
  plan: 'A long front room opens into a narrow timber cross hall, with stores on one side and bedrooms behind two wind breaks.',
  detail: 'A deep west wind break and shallower east drift bay interrupt the timber walls beneath steep raised roof wings.',
  roof: 'steep', skin: timber, roofAsset: timber,
  exteriorNotches: [[0, 10, 9, 17], [26, 16, 33, 25], [0, 0, 4, 4]],
  segments: [[21, 2, 21, 8], [2, 9, 32, 9], [15, 10, 15, 17], [24, 10, 24, 15],
    [10, 18, 25, 18], [16, 19, 16, 23]],
  entry: [12, 1, 'front-warming-room'],
  doors: [
    door(21, 5, 'front-warming-room', 'pantry'), door(13, 9, 'front-warming-room', 'west-parlor'),
    door(28, 9, 'pantry', 'east-stores'), door(15, 14, 'west-parlor', 'cross-hall'),
    door(24, 13, 'cross-hall', 'east-stores'), door(13, 18, 'west-parlor', 'west-bedroom'),
    door(20, 18, 'cross-hall', 'east-bedroom'), door(16, 21, 'west-bedroom', 'east-bedroom'),
  ],
  rooms: [
    room('front-warming-room', 6, 2, 20, 8), room('pantry', 22, 2, 31, 8),
    room('west-parlor', 11, 10, 14, 17), room('cross-hall', 16, 10, 23, 17),
    room('east-stores', 25, 10, 31, 15), room('west-bedroom', 2, 19, 15, 23),
    room('east-bedroom', 17, 19, 24, 23),
  ],
  windows: [[8, 1, 'north'], [16, 1, 'north'], [24, 1, 'north'], [30, 1, 'north'], [1, 7, 'west'],
    [10, 15, 'west'], [1, 21, 'west'], [32, 12, 'east'], [25, 21, 'east'], [7, 24, 'south'], [21, 24, 'south']],
  fixtures: [fixture(12, 4, 'front-warming-room', table), fixture(26, 5, 'pantry', crate),
    fixture(12, 11, 'west-parlor', bench), fixture(20, 13, 'cross-hall', lamp),
    fixture(28, 12, 'east-stores', crate), bed(9, 21, 'west-bedroom'), bed(22, 21, 'east-bedroom')],
  roofWings: [
    { rect: [0, 0, 21, 10], style: 'double-hill', raise: 1 },
    { rect: [22, 0, 33, 15], style: 'long-gable', raise: 1 },
    { rect: [0, 18, 25, 25], style: 'step-front', raise: 2 },
  ],
  posts: [8, 18, 29],
  interiorPiers: [[6, 6], [9, 5], [14, 6], [18, 4], [24, 6], [29, 5], [12, 16],
    [18, 15], [21, 15], [27, 14], [7, 20], [12, 22], [19, 21]],
};

const reedfold = {
  category: 'house', biome: 'temperate', size: 'small', index: 16,
  title: 'Reedfold Splayed Gable House', w: 32, d: 34,
  plan: 'An off-center entry opens to a book room, cross passage, and two rear bedrooms facing separate garden edges.',
  detail: 'Three nested north-west setbacks form a stepped gable line. A lower eastern roof covers the dining room.',
  roof: 'sawtooth', skin: timber, roofAsset: timber,
  exteriorNotches: [[0, 0, 13, 4], [0, 0, 8, 8], [27, 24, 31, 33]],
  segments: [[22, 2, 22, 10], [2, 11, 30, 11], [12, 12, 12, 22], [21, 12, 21, 22],
    [2, 23, 30, 23], [15, 24, 15, 31]],
  entry: [18, 1, 'entry-gallery'],
  doors: [
    door(22, 6, 'entry-gallery', 'book-room'), door(18, 11, 'entry-gallery', 'passage'),
    door(25, 11, 'book-room', 'dining-room'), door(12, 17, 'passage', 'workroom'),
    door(21, 19, 'passage', 'dining-room'), door(9, 23, 'workroom', 'west-bedroom'),
    door(23, 23, 'dining-room', 'east-bedroom'), door(15, 27, 'west-bedroom', 'east-bedroom'),
  ],
  rooms: [
    room('entry-gallery', 10, 2, 21, 10), room('book-room', 23, 2, 29, 10),
    room('passage', 13, 12, 20, 22), room('workroom', 2, 12, 11, 22),
    room('dining-room', 22, 12, 29, 22), room('west-bedroom', 2, 24, 14, 31),
    room('east-bedroom', 16, 24, 25, 31),
  ],
  windows: [[16, 1, 'north'], [24, 1, 'north'], [28, 1, 'north'], [9, 7, 'west'],
    [1, 15, 'west'], [1, 21, 'west'], [30, 9, 'east'], [30, 17, 'east'],
    [26, 29, 'east'], [7, 32, 'south'], [20, 32, 'south']],
  fixtures: [fixture(18, 5, 'entry-gallery', bench), fixture(26, 6, 'book-room', crate),
    fixture(17, 17, 'passage', lamp), fixture(7, 16, 'workroom', table),
    fixture(25, 16, 'dining-room', table), bed(7, 27, 'west-bedroom'), bed(20, 26, 'east-bedroom')],
  roofWings: [
    { rect: [14, 0, 31, 11], style: 'long-gable', raise: 1 },
    { rect: [0, 9, 12, 23], style: 'edge-rise', raise: 2 },
    { rect: [0, 24, 26, 33], style: 'long-gable', raise: 1 },
  ],
  posts: [15, 22, 28],
  interiorPiers: [[16, 7], [20, 7], [25, 4], [27, 8], [5, 14], [9, 19], [5, 20],
    [15, 15], [18, 20], [24, 14], [26, 20], [5, 26], [10, 29], [12, 26], [18, 28], [23, 29]],
};

export function buildEmberwellHouse() { return buildStandaloneHouse(emberwell); }
export function buildBoughcrossHouse() { return buildStandaloneHouse(boughcross); }
export function buildGranitefoldHouse() { return buildStandaloneHouse(granitefold); }
export function buildRimesillHouse() { return buildStandaloneHouse(rimesill); }
export function buildReedfoldHouse() { return buildStandaloneHouse(reedfold); }

export function buildCourtsAndHallsOverlays() {
  return [buildEmberwellHouse(), buildBoughcrossHouse(), buildGranitefoldHouse(), buildRimesillHouse(), buildReedfoldHouse()]
    .map(buildHearthsDoorSuccessor);
}
