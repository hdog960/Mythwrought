import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildStandaloneHouse, houseRoom as room, houseDoor as door, houseFixture as fixture } from './house-from-plan.mjs';

const table = 'pack4:059';
const bench = 'pack4:058';
const crate = 'pack4:057';
const lamp = 'pack4:035';
const bed = 'pack5:082';
const quilt = 'wanderer-quilt';

const desert = {
  category: 'house', biome: 'desert', size: 'small', index: 11,
  title: 'Marrowdune Split-Court House', w: 34, d: 30,
  plan: 'A narrow north arrival opens into a shaded court gallery and two offset sleeping rooms.',
  detail: 'The stepped stone shell flanks an open sand court and a raised southern roof.',
  roof: 'courtyard', skin: 'live:stone', roofAsset: 'live:wood',
  exteriorNotches: [[0, 0, 8, 6], [0, 17, 5, 29], [27, 0, 33, 8]],
  courtyard: [15, 14, 19, 18],
  segments: [[19, 2, 19, 9], [2, 10, 32, 10], [11, 11, 11, 21], [25, 11, 25, 21],
    [6, 22, 32, 22], [19, 23, 19, 28]],
  entry: [14, 1, 'arrival'],
  doors: [
    door(19, 6, 'arrival', 'supper-room'), door(14, 10, 'arrival', 'court-gallery'),
    door(23, 10, 'supper-room', 'court-gallery'), door(11, 13, 'court-gallery', 'dry-store'),
    door(25, 16, 'court-gallery', 'kitchen'), door(15, 22, 'court-gallery', 'south-bedroom'),
    door(19, 25, 'south-bedroom', 'family-room'),
  ],
  rooms: [
    room('arrival', 10, 2, 18, 9), room('supper-room', 20, 2, 25, 9),
    room('court-gallery', 12, 11, 24, 21), room('dry-store', 2, 11, 10, 16),
    room('kitchen', 26, 11, 31, 21), room('south-bedroom', 7, 23, 18, 27),
    room('family-room', 20, 23, 31, 27),
  ],
  windows: [[11, 1, 'north'], [17, 1, 'north'], [23, 1, 'north'], [1, 13, 'west'],
    [32, 14, 'east'], [32, 20, 'east'], [10, 28, 'south'], [25, 28, 'south']],
  fixtures: [
    fixture(12, 5, 'arrival', bench), fixture(22, 7, 'supper-room', table),
    fixture(13, 17, 'court-gallery', lamp), fixture(6, 14, 'dry-store', crate),
    fixture(28, 15, 'kitchen', table), fixture(9, 25, 'south-bedroom', bed, quilt),
    fixture(27, 24, 'family-room', bed, quilt),
  ],
  roofWings: [
    { rect: [0, 0, 33, 10], style: 'step-front', raise: 0 },
    { rect: [6, 22, 33, 29], style: 'edge-rise', raise: 2 },
    { rect: [0, 11, 11, 21], style: 'long-gable', raise: 1 },
  ],
  posts: [10, 26],
  interiorPiers: [[4, 14], [8, 19], [13, 12], [21, 16], [17, 20],
    [29, 12], [29, 19], [12, 24], [16, 26], [23, 25], [29, 26]],
};

const forest = {
  category: 'house', biome: 'enchanted-forest', size: 'small', index: 10,
  title: 'Fernweft Lantern Notch House', w: 27, d: 34,
  plan: 'A long lantern hall links the west loom room, east family table and rear sleeping wing.',
  detail: 'The house leaves a north-east tree bay, a long west notch and a rear east recess. Three staggered timber roofs turn along the narrow plan.',
  roof: 'sawtooth', skin: 'live:wood', roofAsset: 'live:wood',
  exteriorNotches: [[20, 0, 26, 9], [0, 10, 5, 22], [20, 25, 26, 33]],
  segments: [[13, 2, 13, 8], [2, 9, 18, 9], [15, 10, 15, 18], [6, 19, 25, 19],
    [12, 20, 12, 26], [2, 27, 18, 27]],
  entry: [9, 1, 'lantern-entry'],
  doors: [
    door(13, 5, 'lantern-entry', 'quiet-study'), door(9, 9, 'lantern-entry', 'loom-room'),
    door(15, 14, 'loom-room', 'family-table'), door(9, 19, 'loom-room', 'rear-hall'),
    door(20, 19, 'family-table', 'wood-store'), door(12, 23, 'rear-hall', 'wood-store'),
    door(9, 27, 'rear-hall', 'sleeping-room'),
  ],
  rooms: [
    room('lantern-entry', 2, 2, 12, 8), room('quiet-study', 14, 2, 18, 8),
    room('loom-room', 7, 10, 14, 18), room('family-table', 16, 11, 24, 18),
    room('rear-hall', 7, 20, 11, 26), room('wood-store', 13, 20, 24, 24),
    room('sleeping-room', 2, 28, 18, 31),
  ],
  windows: [[4, 1, 'north'], [16, 1, 'north'], [19, 5, 'east'], [1, 6, 'west'], [6, 13, 'west'],
    [6, 21, 'west'], [25, 14, 'east'], [25, 22, 'east'], [19, 29, 'east'], [6, 32, 'south'], [15, 32, 'south']],
  fixtures: [
    fixture(5, 5, 'lantern-entry', lamp), fixture(16, 4, 'quiet-study', table),
    fixture(10, 12, 'loom-room', table), fixture(20, 15, 'family-table', table),
    fixture(9, 23, 'rear-hall', bench), fixture(17, 22, 'wood-store', crate),
    fixture(5, 29, 'sleeping-room', bed, quilt),
  ],
  roofWings: [
    { rect: [0, 0, 19, 9], style: 'long-gable', raise: 2 },
    { rect: [16, 10, 26, 24], style: 'step-front', raise: 1 },
    { rect: [0, 27, 19, 33], style: 'double-hill', raise: 1 },
  ],
  posts: [3, 18],
  interiorPiers: [[8, 6], [11, 4], [10, 16], [19, 12], [23, 16], [16, 24], [22, 21],
    [4, 26], [8, 25], [11, 30], [16, 29]],
};

const mountain = {
  category: 'house', biome: 'mountain', size: 'small', index: 12,
  title: 'Shalewind Cross-Pier House', w: 36, d: 26,
  plan: 'A low entrance hall turns across a broad mountain hearth to bedrooms and a sheltered east store.',
  detail: 'Two short stone roof shelves meet a raised central ridge. Three exterior cuts leave wind breaks along the outer wall.',
  roof: 'terrace', skin: 'live:stone', roofAsset: 'live:wood',
  exteriorNotches: [[0, 0, 6, 4], [29, 11, 35, 18], [0, 20, 9, 25]],
  segments: [[16, 2, 16, 7], [2, 8, 34, 8], [10, 9, 10, 17], [26, 9, 26, 17],
    [11, 18, 28, 18], [19, 19, 19, 23]],
  entry: [11, 1, 'wind-lobby'],
  doors: [
    door(16, 5, 'wind-lobby', 'front-workshop'), door(12, 8, 'wind-lobby', 'hearth'),
    door(23, 8, 'front-workshop', 'hearth'), door(10, 13, 'hearth', 'west-bedroom'),
    door(26, 14, 'hearth', 'east-store'), door(15, 18, 'hearth', 'rear-bedroom'),
    door(19, 21, 'rear-bedroom', 'south-room'),
  ],
  rooms: [
    room('wind-lobby', 8, 2, 15, 7), room('front-workshop', 17, 2, 33, 7),
    room('hearth', 11, 9, 25, 17), room('west-bedroom', 2, 9, 9, 17),
    room('east-store', 27, 9, 28, 16), room('rear-bedroom', 11, 19, 18, 23),
    room('south-room', 20, 19, 33, 23),
  ],
  windows: [[8, 1, 'north'], [20, 1, 'north'], [30, 1, 'north'], [1, 11, 'west'], [1, 16, 'west'],
    [28, 15, 'east'], [34, 6, 'east'], [34, 21, 'east'], [14, 24, 'south'], [25, 24, 'south']],
  fixtures: [
    fixture(10, 4, 'wind-lobby', bench), fixture(21, 5, 'front-workshop', table),
    fixture(18, 13, 'hearth', lamp), fixture(7, 11, 'west-bedroom', bed, quilt),
    fixture(27, 9, 'east-store', crate), fixture(13, 21, 'rear-bedroom', bed, quilt),
    fixture(25, 22, 'south-room', table),
  ],
  roofWings: [
    { rect: [7, 0, 27, 12], style: 'edge-rise', raise: 1 },
    { rect: [5, 13, 28, 25], style: 'long-gable', raise: 2 },
    { rect: [29, 0, 35, 10], style: 'step-front', raise: 0 },
  ],
  posts: [8, 28, 33],
  interiorPiers: [[12, 5], [18, 4], [25, 4], [31, 5], [5, 12], [7, 16],
    [13, 12], [16, 15], [21, 14], [24, 11], [16, 21], [22, 22], [29, 21]],
};

const temperate = {
  category: 'house', biome: 'temperate', size: 'small', index: 9,
  title: 'Brookmere Forked Eave House', w: 31, d: 28,
  plan: 'A forked entry leads to a western pantry and a long eastern workroom, with a pair of rear bedrooms.',
  detail: 'The two pitched timber wings share a lower hall. Deep west and south-east exterior recesses leave room for later landscape use.',
  roof: 'butterfly', skin: 'live:wood', roofAsset: 'live:wood',
  exteriorNotches: [[0, 0, 7, 5], [0, 14, 4, 24], [22, 21, 30, 27]],
  segments: [[18, 2, 18, 11], [2, 12, 28, 12], [12, 13, 12, 20], [22, 13, 22, 20],
    [5, 21, 21, 21], [13, 22, 13, 25]],
  entry: [12, 1, 'common-room'],
  doors: [
    door(18, 6, 'common-room', 'east-workroom'), door(14, 12, 'common-room', 'rear-gallery'),
    door(25, 12, 'east-workroom', 'small-dining'), door(12, 17, 'rear-gallery', 'west-pantry'),
    door(22, 16, 'rear-gallery', 'small-dining'), door(10, 21, 'west-pantry', 'west-bedroom'),
    door(17, 21, 'rear-gallery', 'east-bedroom'), door(13, 24, 'west-bedroom', 'east-bedroom'),
  ],
  rooms: [
    room('common-room', 9, 2, 17, 11), room('east-workroom', 19, 2, 28, 11),
    room('rear-gallery', 13, 13, 21, 20), room('west-pantry', 6, 14, 11, 20),
    room('small-dining', 23, 13, 28, 19), room('west-bedroom', 5, 22, 12, 25),
    room('east-bedroom', 14, 22, 20, 25),
  ],
  windows: [[9, 1, 'north'], [15, 1, 'north'], [22, 1, 'north'], [28, 1, 'north'], [1, 9, 'west'],
    [29, 7, 'east'], [29, 15, 'east'], [5, 17, 'west'], [27, 20, 'south'], [9, 26, 'south'], [17, 26, 'south']],
  fixtures: [
    fixture(12, 5, 'common-room', table), fixture(22, 5, 'east-workroom', table),
    fixture(18, 17, 'rear-gallery', lamp), fixture(8, 16, 'west-pantry', crate),
    fixture(25, 15, 'small-dining', table), fixture(7, 23, 'west-bedroom', bed, quilt),
    fixture(16, 23, 'east-bedroom', bed, quilt),
  ],
  roofWings: [
    { rect: [8, 0, 18, 14], style: 'step-front', raise: 1 },
    { rect: [19, 0, 30, 20], style: 'long-gable', raise: 2 },
    { rect: [5, 22, 21, 27], style: 'edge-rise', raise: 1 },
  ],
  posts: [9, 21, 27],
  interiorPiers: [[12, 8], [15, 5], [21, 8], [25, 5], [26, 9], [5, 9], [8, 18],
    [16, 15], [20, 19], [26, 18], [9, 24], [19, 24]],
};

export function buildMarrowduneHouse() { return buildStandaloneHouse(desert); }
export function buildFernweftHouse() { return buildStandaloneHouse(forest); }
export function buildShalewindHouse() { return buildStandaloneHouse(mountain); }
export function buildBrookmereHouse() { return buildStandaloneHouse(temperate); }
export function buildRegionalSmallHouseOverlays() {
  return [buildMarrowduneHouse(), buildFernweftHouse(), buildShalewindHouse(), buildBrookmereHouse()].map(buildHearthsDoorSuccessor);
}
