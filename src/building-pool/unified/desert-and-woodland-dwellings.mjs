import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildStandaloneHouse, houseDoor, houseFixture, houseRoom } from './house-from-plan.mjs';

const timber = 'live:wood';
const stone = 'live:stone';
const table = 'pack4:059';
const bench = 'pack4:058';
const chest = 'pack4:057';
const lantern = 'pack4:035';
const bed = 'pack5:082';

export function buildFurnishedDwelling(spec) {
  const { rooms, doors, roofWings, ...plan } = spec;
  return buildStandaloneHouse({
    ...plan, category: 'house', roofAsset: timber,
    skin: ['desert', 'mountain'].includes(plan.biome) ? stone : timber,
    rooms: rooms.map(([id, bounds]) => houseRoom(id, ...bounds)),
    doors: doors.map(door => houseDoor(...door)),
    roofWings: roofWings.map(([rect, style, raise]) => ({ rect, style, raise })),
    fixtures: rooms.flatMap(([id, , items]) => items.map(([x, z, asset]) =>
      houseFixture(x, z, id, asset, asset === bed ? 'wanderer-quilt' : undefined))),
  });
}

const datecourt = {
  title: 'Datecourt Shaded Recess House', size: 'medium', biome: 'desert', index: 14, w: 41, d: 36,
  plan: 'A central daylit living court joins two stone rooms to a rear dining and sleeping wing.',
  detail: 'A deep northwest setback and west garden alcove flank a low linen wing and tall rear dining gable.',
  roof: 'courtyard', courtRoofMassing: 'hip-ring', courtyard: [17, 14, 23, 20],
  exteriorNotches: [[0, 0, 15, 9], [29, 22, 40, 35], [0, 14, 9, 21]],
  segments: [[2, 10, 38, 10], [27, 2, 27, 9], [14, 11, 14, 24], [26, 11, 26, 24],
    [2, 24, 28, 24], [11, 25, 11, 33], [18, 25, 18, 33]],
  entry: [19, 1, 'arrival'],
  doors: [[27, 6, 'arrival', 'study'], [20, 10, 'arrival', 'court'], [14, 15, 'court', 'kitchen'],
    [26, 19, 'court', 'east-bedroom'], [13, 24, 'kitchen', 'west-bedroom'], [20, 24, 'court', 'dining'],
    [11, 28, 'west-bedroom', 'linen'], [18, 29, 'west-bedroom', 'dining']],
  rooms: [
    ['arrival', [17, 2, 26, 9], [[18, 5, bench]]], ['study', [28, 2, 38, 9], [[32, 5, table]]],
    ['court', [15, 11, 25, 23], [[16, 20, lantern]]], ['kitchen', [11, 11, 13, 23], [[11, 15, table], [11, 19, chest]]],
    ['east-bedroom', [27, 11, 38, 20], [[33, 16, bed]]], ['west-bedroom', [12, 25, 17, 33], [[13, 28, bed]]],
    ['linen', [2, 25, 10, 33], [[6, 30, chest]]],
    ['dining', [19, 25, 27, 33], [[23, 28, table]]],
  ],
  windows: [[17, 1, 'north'], [23, 1, 'north'], [32, 1, 'north'], [10, 16, 'west'], [10, 20, 'west'],
    [39, 15, 'east'], [6, 34, 'south'], [14, 34, 'south'], [25, 34, 'south']],
  roofWings: [[[16, 0, 40, 10], 'step-front', 1], [[0, 11, 14, 26], 'edge-rise', 0], [[11, 24, 28, 35], 'long-gable', 2], [[0, 24, 11, 35], 'edge-rise', 0]],
  posts: [17, 24, 34], interiorPiers: [[17, 6], [22, 6], [31, 7], [36, 5], [5, 12], [8, 12], [12, 17], [10, 22],
    [16, 13], [23, 12], [17, 22], [24, 22], [30, 14], [35, 15], [30, 20], [36, 18], [4, 27], [8, 28], [5, 31], [8, 32], [14, 30], [15, 31], [22, 31], [26, 30]],
};

const clayrill = {
  title: 'Clayrill Stepped Hall House', size: 'medium', biome: 'desert', index: 15, w: 30, d: 43,
  plan: 'A short entry opens into a long offset living gallery, with a cooking room and a pair of quiet rear bedrooms.',
  detail: 'An elongated west terrace and an inset mid-east garden split the broad central roof from the narrow rear gable.',
  roof: 'terrace', exteriorNotches: [[0, 0, 10, 7], [22, 12, 29, 21], [0, 29, 9, 42]],
  segments: [[13, 2, 13, 8], [2, 10, 27, 10], [12, 11, 12, 26], [13, 20, 21, 20],
    [2, 27, 27, 27], [19, 28, 19, 41], [20, 34, 27, 34]],
  entry: [18, 1, 'arrival'],
  doors: [[18, 10, 'arrival', 'kitchen'], [12, 15, 'kitchen', 'gallery'], [17, 20, 'kitchen', 'dining'],
    [12, 24, 'gallery', 'dining'], [15, 27, 'dining', 'west-bedroom'], [23, 27, 'dining', 'rear-study'],
    [19, 32, 'west-bedroom', 'rear-study'], [23, 34, 'rear-study', 'east-bedroom']],
  rooms: [
    ['arrival', [14, 2, 27, 9], [[18, 5, bench]]], ['gallery', [2, 11, 11, 26], [[7, 17, table]]],
    ['kitchen', [13, 11, 20, 19], [[17, 15, table], [19, 18, chest]]], ['dining', [13, 21, 27, 26], [[21, 24, table]]],
    ['west-bedroom', [11, 28, 18, 40], [[14, 36, bed]]], ['rear-study', [20, 28, 27, 33], [[23, 30, table]]],
    ['east-bedroom', [20, 35, 27, 40], [[24, 38, bed]]],
  ],
  windows: [[16, 1, 'north'], [23, 1, 'north'], [28, 5, 'east'], [1, 15, 'west'],
    [1, 23, 'west'], [21, 16, 'east'], [28, 31, 'east'], [14, 41, 'south'], [25, 41, 'south']],
  roofWings: [[[11, 0, 29, 10], 'step-front', 1], [[0, 11, 12, 27], 'long-gable', 2], [[10, 28, 29, 42], 'edge-rise', 2]],
  posts: [16, 23], interiorPiers: [[15, 5], [21, 6], [25, 5], [4, 14], [8, 14], [5, 20], [9, 23],
    [15, 13], [18, 17], [16, 23], [25, 24], [12, 30], [16, 33], [12, 37], [16, 39], [25, 29], [25, 32], [21, 36], [26, 37]],
};

const sandglass = {
  title: 'Sandglass Three Wing House', size: 'medium', biome: 'desert', index: 18, w: 46, d: 27,
  plan: 'A broad crosswise household hall opens directly to two rear bedrooms and a study opposite the kitchen.',
  detail: 'A low uneven ridge spans a narrow frontage with an open rear garden recess between two wings.',
  roof: 'hip', exteriorNotches: [[0, 0, 14, 7], [35, 0, 45, 8], [18, 19, 30, 26]],
  segments: [[2, 9, 43, 9], [26, 2, 26, 8], [14, 10, 14, 18], [32, 10, 32, 18],
    [2, 18, 43, 18], [9, 19, 9, 24]],
  entry: [21, 1, 'arrival'],
  doors: [[26, 5, 'arrival', 'study'], [23, 9, 'arrival', 'cross-hall'], [14, 14, 'cross-hall', 'kitchen'],
    [32, 14, 'cross-hall', 'workroom'], [7, 18, 'kitchen', 'west-bedroom'], [16, 18, 'cross-hall', 'small-bedroom'],
    [38, 18, 'workroom', 'east-bedroom'], [9, 22, 'west-bedroom', 'small-bedroom']],
  rooms: [
    ['arrival', [16, 2, 25, 8], [[20, 5, bench]]], ['study', [27, 2, 33, 8], [[30, 5, table]]],
    ['cross-hall', [15, 10, 31, 17], [[22, 14, table]]], ['kitchen', [2, 10, 13, 17], [[7, 12, table]]],
    ['workroom', [33, 10, 43, 17], [[37, 12, table], [40, 15, chest]]],
    ['west-bedroom', [2, 19, 8, 24], [[5, 21, bed]]], ['small-bedroom', [10, 19, 16, 24], [[13, 21, bed]]],
    ['east-bedroom', [32, 19, 43, 24], [[38, 21, bed]]],
  ],
  windows: [[18, 1, 'north'], [24, 1, 'north'], [29, 1, 'north'], [1, 12, 'west'], [1, 15, 'west'],
    [44, 13, 'east'], [5, 25, 'south'], [13, 25, 'south'], [39, 25, 'south']],
  roofWings: [[[15, 0, 34, 9], 'edge-rise', 1], [[0, 9, 17, 26], 'long-gable', 2], [[31, 9, 45, 26], 'double-hill', 2]],
  posts: [18, 29], interiorPiers: [[17, 6], [23, 4], [29, 7], [4, 11], [9, 15], [11, 12], [18, 12], [24, 12],
    [27, 15], [29, 12], [35, 13], [41, 12], [36, 16], [7, 23], [11, 23], [15, 23], [35, 21], [42, 22]],
};

const coppershade = {
  title: 'Coppershade Side Court House', size: 'medium', biome: 'desert', index: 19, w: 37, d: 40,
  plan: 'A narrow north porch turns into a west living court, opposite kitchen and storage rooms and a deep sleeping wing.',
  detail: 'The western recess opens a shaded approach to the court while the two rear chambers sit below raised eaves.',
  roof: 'courtyard', courtRoofMassing: 'ascending-terraces', courtyard: [7, 15, 13, 23],
  exteriorNotches: [[0, 0, 6, 9], [25, 0, 36, 7], [0, 29, 11, 39]],
  segments: [[2, 11, 34, 11], [21, 2, 21, 10], [17, 12, 17, 28], [18, 20, 34, 20],
    [2, 28, 34, 28], [23, 29, 23, 38]],
  entry: [14, 1, 'arrival'],
  doors: [[21, 6, 'arrival', 'reading'], [13, 11, 'arrival', 'court'], [17, 15, 'court', 'kitchen'],
    [27, 20, 'kitchen', 'storage'], [17, 24, 'court', 'storage'], [14, 28, 'court', 'west-bedroom'],
    [28, 28, 'storage', 'east-bedroom'], [23, 34, 'west-bedroom', 'east-bedroom']],
  rooms: [
    ['arrival', [8, 2, 20, 10], [[13, 6, bench]]], ['reading', [22, 2, 23, 10], [[23, 6, table]]],
    ['court', [2, 12, 16, 27], [[15, 20, lantern], [5, 25, bench]]], ['kitchen', [18, 12, 34, 19], [[26, 15, table]]],
    ['storage', [18, 21, 34, 27], [[24, 25, chest]]], ['west-bedroom', [12, 29, 22, 37], [[17, 33, bed]]],
    ['east-bedroom', [24, 29, 34, 37], [[29, 33, bed]]],
  ],
  windows: [[11, 1, 'north'], [17, 1, 'north'], [23, 1, 'north'], [1, 15, 'west'], [1, 21, 'west'],
    [35, 15, 'east'], [35, 24, 'east'], [17, 38, 'south'], [30, 38, 'south']],
  roofWings: [[[7, 0, 24, 11], 'step-front', 1], [[17, 12, 36, 28], 'long-gable', 0], [[11, 28, 36, 39], 'edge-rise', 2]],
  posts: [11, 24], interiorPiers: [[11, 4], [17, 4], [17, 8], [23, 8], [5, 13], [6, 22], [5, 26], [9, 26],
    [14, 13], [15, 24], [20, 14], [24, 16], [29, 15], [31, 18], [22, 23], [28, 24], [31, 25],
    [15, 31], [20, 32], [16, 36], [21, 36], [27, 30], [31, 31], [26, 35], [32, 36]],
};

const rootporch = {
  title: 'Rootporch Bent Passage House', size: 'medium', biome: 'enchanted-forest', index: 1, w: 35, d: 38,
  plan: 'An east-side entrance opens into a sunlit sitting room connected to a slim kitchen and two separate rear bedrooms.',
  detail: 'A deep western tree recess and stepped timber eaves shape the middle passage and two sleeping wings.',
  roof: 'butterfly', exteriorNotches: [[0, 0, 12, 6], [0, 15, 8, 23], [24, 32, 34, 37]],
  segments: [[2, 10, 32, 10], [21, 2, 21, 9], [18, 11, 18, 25], [19, 20, 32, 20],
    [2, 26, 32, 26], [14, 27, 14, 36], [15, 31, 32, 31]],
  entry: [25, 1, 'arrival'],
  doors: [[21, 6, 'arrival', 'study'], [25, 10, 'arrival', 'sitting'], [18, 15, 'sitting', 'kitchen'],
    [24, 20, 'sitting', 'store'], [18, 23, 'store', 'kitchen'], [11, 26, 'kitchen', 'west-bedroom'],
    [22, 26, 'store', 'rear-room'], [14, 33, 'west-bedroom', 'east-bedroom'], [19, 31, 'rear-room', 'east-bedroom']],
  rooms: [
    ['arrival', [22, 2, 32, 9], [[26, 5, bench]]], ['study', [14, 2, 20, 9], [[17, 5, table]]],
    ['sitting', [19, 11, 32, 19], [[24, 15, table]]], ['kitchen', [10, 11, 17, 25], [[13, 17, table]]],
    ['store', [19, 21, 32, 25], [[25, 22, chest]]], ['west-bedroom', [2, 27, 13, 35], [[7, 31, bed]]],
    ['rear-room', [15, 27, 32, 30], [[28, 28, bench]]], ['east-bedroom', [15, 32, 22, 35], [[19, 33, bed]]],
  ],
  windows: [[17, 1, 'north'], [28, 1, 'north'], [33, 8, 'east'], [33, 15, 'east'], [9, 19, 'west'],
    [33, 23, 'east'], [1, 29, 'west'], [7, 36, 'south'], [20, 36, 'south']],
  roofWings: [[[13, 0, 34, 10], 'long-gable', 2], [[18, 10, 34, 25], 'edge-rise', 1], [[0, 26, 23, 37], 'double-hill', 2]],
  posts: [17, 28], interiorPiers: [[16, 4], [19, 7], [24, 7], [30, 5], [15, 12], [14, 20], [12, 23],
    [22, 13], [28, 13], [28, 17], [21, 22], [29, 23], [5, 29], [10, 30], [5, 34], [11, 34],
    [18, 28], [25, 28], [20, 35]],
};

const gleamleaf = {
  title: 'Gleamleaf Three Transept House', size: 'medium', biome: 'enchanted-forest', index: 15, w: 45, d: 32,
  plan: 'A low timber entry feeds a broad cross gallery connecting western family rooms with an east kitchen and study.',
  detail: 'Separate east, west and rear gables stand over deep perimeter setbacks and a sheltered central crossing.',
  roof: 'hip', exteriorNotches: [[0, 0, 16, 6], [36, 0, 44, 10], [14, 21, 25, 31]],
  segments: [[2, 11, 42, 11], [27, 2, 27, 10], [18, 12, 18, 20], [30, 12, 30, 20],
    [2, 20, 42, 20], [34, 21, 34, 30]],
  entry: [22, 1, 'arrival'],
  doors: [[27, 6, 'arrival', 'study'], [23, 11, 'arrival', 'gallery'], [18, 15, 'gallery', 'living'],
    [30, 16, 'gallery', 'kitchen'], [8, 20, 'living', 'west-bedroom'], [28, 20, 'gallery', 'near-bedroom'],
    [38, 20, 'kitchen', 'east-bedroom'], [34, 24, 'near-bedroom', 'east-bedroom']],
  rooms: [
    ['arrival', [18, 2, 26, 10], [[22, 5, bench]]], ['study', [28, 2, 34, 10], [[31, 6, table]]],
    ['gallery', [19, 12, 29, 19], [[23, 15, table]]], ['living', [2, 12, 17, 19], [[8, 16, table], [12, 17, bench]]],
    ['kitchen', [31, 12, 42, 19], [[36, 15, table], [39, 17, chest]]],
    ['west-bedroom', [2, 21, 12, 29], [[7, 24, bed]]], ['near-bedroom', [27, 21, 33, 29], [[30, 24, bed]]],
    ['east-bedroom', [35, 21, 42, 29], [[38, 25, bed]]],
  ],
  windows: [[20, 1, 'north'], [25, 1, 'north'], [31, 1, 'north'], [1, 14, 'west'], [43, 15, 'east'],
    [8, 30, 'south'], [30, 30, 'south'], [38, 30, 'south']],
  roofWings: [[[17, 0, 35, 11], 'long-gable', 2], [[0, 7, 17, 31], 'edge-rise', 1], [[26, 20, 44, 31], 'double-hill', 2]],
  posts: [19, 32], interiorPiers: [[20, 6], [24, 7], [29, 4], [32, 8], [4, 13], [8, 14], [12, 13], [15, 16], [15, 18],
    [21, 13], [26, 13], [24, 17], [28, 17], [33, 14], [38, 14], [40, 16], [4, 24], [7, 27], [11, 25],
    [28, 23], [31, 27], [36, 23], [41, 26]],
};

const fernbridge = {
  title: 'Fernbridge Long Garden House', size: 'medium', biome: 'enchanted-forest', index: 16, w: 27, d: 44,
  plan: 'The long front gallery bridges a side garden recess and passes through a kitchen before ending in two rear sleeping chambers.',
  detail: 'A narrow split roof fits a deep east notch, with a separate high narrow room along the far western edge.',
  roof: 'steep', exteriorNotches: [[16, 0, 26, 8], [18, 14, 26, 30], [0, 32, 7, 43]],
  segments: [[2, 10, 24, 10], [11, 2, 11, 9], [10, 11, 10, 30], [11, 20, 17, 20],
    [2, 31, 24, 31], [15, 32, 15, 42], [16, 36, 24, 36]],
  entry: [7, 1, 'arrival'],
  doors: [[11, 5, 'arrival', 'study'], [7, 10, 'arrival', 'gallery'], [10, 14, 'gallery', 'kitchen'],
    [14, 20, 'kitchen', 'dining'], [10, 25, 'gallery', 'dining'], [12, 31, 'dining', 'west-bedroom'],
    [16, 31, 'dining', 'sewing'], [15, 35, 'west-bedroom', 'sewing'], [19, 36, 'sewing', 'east-bedroom']],
  rooms: [
    ['arrival', [2, 2, 10, 9], [[5, 5, bench]]], ['study', [12, 2, 14, 9], [[13, 6, table]]],
    ['gallery', [2, 11, 9, 30], [[5, 19, table], [7, 23, lantern]]], ['kitchen', [11, 11, 16, 19], [[14, 15, table]]],
    ['dining', [11, 21, 16, 30], [[13, 24, table]]], ['west-bedroom', [9, 32, 14, 41], [[11, 38, bed]]],
    ['sewing', [16, 32, 24, 35], [[20, 33, table]]], ['east-bedroom', [16, 37, 24, 41], [[21, 39, bed]]],
  ],
  windows: [[5, 1, 'north'], [13, 1, 'north'], [1, 7, 'west'], [1, 14, 'west'],
    [1, 25, 'west'], [17, 18, 'east'], [17, 27, 'east'], [11, 42, 'south'], [21, 42, 'south']],
  roofWings: [[[0, 0, 15, 10], 'step-front', 1], [[0, 10, 17, 31], 'long-gable', 2], [[8, 31, 26, 43], 'double-hill', 2]],
  posts: [5, 13], interiorPiers: [[4, 6], [8, 7], [14, 4], [5, 13], [7, 16], [4, 21], [6, 25], [5, 28],
    [13, 12], [14, 18], [13, 22], [15, 27], [11, 34], [12, 36], [12, 40], [17, 34], [22, 34], [18, 39], [23, 38]],
};

const shadebough = {
  title: 'Shadebough Twin Hearth House', size: 'medium', biome: 'enchanted-forest', index: 17, w: 41, d: 35,
  plan: 'A front porch leads across a low common room to paired hearth wings and several rear family rooms.',
  detail: 'Two corner setbacks create an L-shaped southern service wing and a wide western timber hearth hall.',
  roof: 'butterfly', exteriorNotches: [[0, 0, 6, 6], [29, 0, 40, 9], [25, 23, 40, 34]],
  segments: [[2, 11, 38, 11], [19, 2, 19, 10], [14, 12, 14, 22], [27, 12, 27, 22],
    [2, 22, 38, 22], [14, 23, 14, 33]],
  entry: [12, 1, 'arrival'],
  doors: [[19, 5, 'arrival', 'reading'], [12, 11, 'arrival', 'west-hearth'], [23, 11, 'reading', 'dining'],
    [14, 17, 'west-hearth', 'dining'], [27, 17, 'dining', 'east-kitchen'],
    [9, 22, 'west-hearth', 'west-bedroom'], [18, 22, 'dining', 'south-bedroom'], [14, 28, 'west-bedroom', 'south-bedroom']],
  rooms: [
    ['arrival', [8, 2, 18, 10], [[12, 5, bench]]], ['reading', [20, 2, 27, 10], [[23, 5, table]]],
    ['west-hearth', [2, 12, 13, 21], [[7, 15, table], [11, 17, bench]]], ['dining', [15, 12, 26, 21], [[21, 16, table]]],
    ['east-kitchen', [28, 12, 38, 21], [[32, 15, table], [36, 18, chest]]],
    ['west-bedroom', [2, 23, 13, 32], [[7, 27, bed]]], ['south-bedroom', [15, 23, 23, 32], [[19, 27, bed]]],
  ],
  windows: [[9, 1, 'north'], [16, 1, 'north'], [24, 1, 'north'], [1, 15, 'west'], [1, 19, 'west'],
    [39, 15, 'east'], [1, 29, 'west'], [7, 33, 'south'], [20, 33, 'south']],
  roofWings: [[[7, 0, 28, 11], 'long-gable', 1], [[0, 11, 14, 34], 'edge-rise', 2],
    [[27, 10, 40, 22], 'double-hill', 2], [[15, 22, 24, 34], 'long-gable', 1]],
  posts: [9, 23], interiorPiers: [[10, 7], [15, 4], [16, 8], [21, 7], [26, 7], [4, 13], [9, 13], [5, 18], [9, 20],
    [17, 14], [22, 13], [24, 18], [18, 19], [30, 13], [35, 14], [33, 19], [37, 20],
    [5, 25], [10, 26], [5, 30], [10, 31], [17, 25], [20, 30], [22, 25]],
};

const screecrest = {
  title: 'Screecrest Sheltered Ridge House', size: 'medium', biome: 'mountain', index: 15, w: 39, d: 39,
  plan: 'A wide recessed front hall leads to a stone living wing and separate rear rooms sheltered by the ridge.',
  detail: 'A tall main ridge angles away from a large rear notch, with a smaller west eave over the sheltered bedroom.',
  roof: 'sawtooth', exteriorNotches: [[0, 0, 9, 7], [30, 0, 38, 12], [0, 24, 12, 38]],
  segments: [[2, 13, 36, 13], [19, 2, 19, 12], [12, 14, 12, 23], [25, 14, 25, 26],
    [13, 27, 36, 27], [21, 28, 21, 37], [22, 32, 36, 32]],
  entry: [14, 1, 'arrival'],
  doors: [[19, 7, 'arrival', 'study'], [17, 13, 'arrival', 'hearth'], [12, 19, 'hearth', 'side-bedroom'],
    [25, 19, 'hearth', 'kitchen'], [18, 27, 'hearth', 'rear-bedroom'], [30, 27, 'kitchen', 'store'],
    [21, 30, 'rear-bedroom', 'store'], [29, 32, 'store', 'east-bedroom']],
  rooms: [
    ['arrival', [11, 2, 18, 12], [[14, 6, bench]]], ['study', [20, 2, 28, 12], [[24, 6, table]]],
    ['hearth', [13, 14, 24, 26], [[19, 19, table], [21, 22, bench]]], ['side-bedroom', [2, 14, 11, 22], [[7, 18, bed]]],
    ['kitchen', [26, 14, 36, 26], [[30, 19, table], [32, 23, chest]]], ['rear-bedroom', [14, 28, 20, 36], [[17, 32, bed]]],
    ['store', [22, 28, 36, 31], [[25, 29, chest]]], ['east-bedroom', [22, 33, 36, 36], [[29, 34, bed]]],
  ],
  windows: [[12, 1, 'north'], [17, 1, 'north'], [24, 1, 'north'], [1, 16, 'west'], [1, 21, 'west'],
    [37, 16, 'east'], [37, 23, 'east'], [17, 37, 'south'], [30, 37, 'south']],
  roofWings: [[[10, 0, 29, 13], 'long-gable', 2], [[0, 13, 12, 23], 'edge-rise', 1], [[13, 27, 38, 38], 'double-hill', 2]],
  posts: [12, 25], interiorPiers: [[12, 4], [15, 9], [17, 5], [22, 4], [26, 7], [23, 10],
    [5, 15], [9, 16], [5, 20], [9, 21], [15, 15], [19, 16], [22, 18], [17, 22], [19, 24], [23, 24],
    [28, 16], [33, 16], [33, 20], [30, 24], [35, 24], [16, 30], [18, 34], [16, 35], [27, 30], [32, 29], [25, 34], [33, 35]],
};

export function buildDatecourtHouse() { return buildFurnishedDwelling(datecourt); }
export function buildClayrillHouse() { return buildFurnishedDwelling(clayrill); }
export function buildSandglassHouse() { return buildFurnishedDwelling(sandglass); }
export function buildCoppershadeHouse() { return buildFurnishedDwelling(coppershade); }
export function buildRootporchHouse() { return buildFurnishedDwelling(rootporch); }
export function buildGleamleafHouse() { return buildFurnishedDwelling(gleamleaf); }
export function buildFernbridgeHouse() { return buildFurnishedDwelling(fernbridge); }
export function buildShadeboughHouse() { return buildFurnishedDwelling(shadebough); }
export function buildScreecrestHouse() { return buildFurnishedDwelling(screecrest); }

export function buildDesertWoodlandDwellingOverlays() {
  return [datecourt, clayrill, sandglass, coppershade, rootporch, gleamleaf, fernbridge, shadebough, screecrest]
    .map(buildFurnishedDwelling).map(buildHearthsDoorSuccessor);
}
