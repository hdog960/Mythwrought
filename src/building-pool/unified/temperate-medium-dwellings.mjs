import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildFurnishedDwelling } from './desert-and-woodland-dwellings.mjs';

const table = 'pack4:059';
const bench = 'pack4:058';
const chest = 'pack4:057';
const lantern = 'pack4:035';
const bed = 'pack5:082';

const hazelbarrow = {
  title: 'Hazelbarrow Split Garden House', size: 'medium', biome: 'temperate', index: 12, w: 47, d: 33,
  plan: 'The east entry opens into a broad living wing with two separate rear family wings and a narrow north study.',
  detail: 'A long northwest setback and two unroofed south recesses leave three distinct gables over the family rooms.',
  roof: 'hip', exteriorNotches: [[0, 0, 11, 14], [32, 17, 46, 32], [12, 24, 20, 32]],
  segments: [[12, 11, 44, 11], [26, 2, 26, 10], [22, 12, 22, 22], [31, 12, 31, 16],
    [12, 15, 12, 22], [2, 23, 31, 23], [8, 24, 8, 31], [25, 24, 25, 31]],
  entry: [19, 1, 'arrival'],
  doors: [[26, 6, 'arrival', 'study'], [20, 11, 'arrival', 'living'], [22, 15, 'living', 'kitchen'],
    [31, 14, 'kitchen', 'east-store'], [12, 18, 'living', 'sitting'], [7, 23, 'sitting', 'west-bedroom'], [10, 23, 'sitting', 'linen-room'],
    [24, 23, 'kitchen', 'small-bedroom'], [27, 23, 'kitchen', 'east-bedroom'],
    [8, 28, 'west-bedroom', 'linen-room'], [25, 28, 'small-bedroom', 'east-bedroom']],
  rooms: [
    ['arrival', [13, 2, 25, 10], [[19, 5, bench]]], ['study', [27, 2, 44, 10], [[34, 6, table]]],
    ['living', [13, 12, 21, 22], [[17, 17, table], [18, 20, bench]]],
    ['sitting', [2, 16, 11, 22], [[8, 19, bench]]],
    ['kitchen', [23, 12, 30, 22], [[27, 16, table]]], ['east-store', [32, 12, 44, 15], [[38, 14, chest]]],
    ['west-bedroom', [2, 24, 7, 30], [[5, 27, bed]]], ['linen-room', [9, 24, 10, 30], [[10, 27, chest]]],
    ['small-bedroom', [22, 24, 24, 30], [[23, 27, bed]]], ['east-bedroom', [26, 24, 30, 30], [[28, 27, bed]]],
  ],
  windows: [[16, 1, 'north'], [23, 1, 'north'], [33, 1, 'north'], [45, 7, 'east'], [45, 13, 'east'],
    [1, 18, 'west'], [1, 26, 'west'], [5, 31, 'south'], [23, 31, 'south'], [28, 31, 'south']],
  roofWings: [[[12, 0, 46, 11], 'step-front', 1], [[0, 15, 22, 23], 'edge-rise', 2],
    [[0, 23, 11, 32], 'long-gable', 2], [[21, 23, 31, 32], 'double-hill', 2]],
  posts: [16, 33], interiorPiers: [[16, 5], [21, 5], [23, 8], [29, 5], [33, 4], [39, 6], [42, 8], [32, 8],
    [15, 14], [19, 14], [14, 19], [19, 21], [6, 17], [10, 18], [6, 21], [10, 21],
    [24, 14], [28, 19], [34, 13], [42, 13], [29, 24], [29, 29], [4, 25], [5, 30], [10, 29]],
};

const meadowford = {
  title: 'Meadowford Open Living Court House', size: 'medium', biome: 'temperate', index: 15, w: 38, d: 42,
  plan: 'A wide entry connects to an open living court, with a slim east kitchen and a secluded rear family wing.',
  detail: 'Two east recesses leave a long courtyard gable and a low covered bridge into separate rear bedrooms.',
  roof: 'courtyard', courtRoofMassing: 'asymmetric-pavilions', courtyard: [8, 16, 15, 22],
  exteriorNotches: [[26, 0, 37, 12], [28, 16, 37, 29], [0, 31, 12, 41]],
  segments: [[2, 12, 25, 12], [19, 2, 19, 11], [18, 13, 18, 29], [19, 23, 27, 23],
    [2, 30, 27, 30], [22, 31, 22, 40], [23, 35, 35, 35]],
  entry: [13, 1, 'arrival'],
  doors: [[19, 7, 'arrival', 'study'], [13, 12, 'arrival', 'court'], [18, 17, 'court', 'kitchen'],
    [23, 23, 'kitchen', 'dining'], [18, 26, 'court', 'dining'], [17, 30, 'court', 'west-bedroom'],
    [25, 30, 'dining', 'rear-store'], [22, 33, 'west-bedroom', 'rear-store'], [28, 35, 'rear-store', 'east-bedroom']],
  rooms: [
    ['arrival', [2, 2, 18, 11], [[11, 6, bench]]], ['study', [20, 2, 24, 11], [[22, 6, table]]],
    ['court', [2, 13, 17, 29], [[6, 21, bench], [15, 25, lantern]]], ['kitchen', [19, 13, 26, 22], [[23, 17, table]]],
    ['dining', [19, 24, 26, 29], [[23, 27, table]]], ['west-bedroom', [14, 31, 21, 39], [[17, 35, bed]]],
    ['rear-store', [23, 31, 35, 34], [[27, 32, chest]]], ['east-bedroom', [23, 36, 35, 39], [[29, 37, bed]]],
  ],
  windows: [[5, 1, 'north'], [10, 1, 'north'], [17, 1, 'north'], [22, 1, 'north'], [1, 14, 'west'],
    [1, 22, 'west'], [27, 19, 'east'], [27, 26, 'east'], [16, 40, 'south'], [30, 40, 'south']],
  roofWings: [[[0, 0, 25, 12], 'edge-rise', 1], [[18, 13, 27, 30], 'long-gable', 2], [[13, 30, 37, 41], 'double-hill', 2]],
  posts: [5, 22], interiorPiers: [[5, 5], [9, 4], [14, 5], [7, 9], [12, 9], [16, 9], [21, 4], [23, 9],
    [5, 15], [11, 14], [16, 15], [4, 19], [5, 24], [10, 24], [6, 27], [12, 28], [16, 27], [21, 15],
    [25, 19], [21, 21], [21, 25], [25, 28], [16, 33], [19, 34], [16, 38], [20, 38], [26, 33], [31, 33],
    [34, 33], [25, 38], [32, 37]],
};

const bramblebend = {
  title: 'Bramblebend Double Recess House', size: 'medium', biome: 'temperate', index: 16, w: 31, d: 45,
  plan: 'A short vestibule leads to a long sitting passage, with a kitchen and dining room on either side of the bend.',
  detail: 'Opposed garden recesses narrow the center of the house before the deep southern roof rejoins both wings.',
  roof: 'steep', exteriorNotches: [[19, 0, 30, 6], [0, 13, 9, 28], [25, 11, 30, 24]],
  segments: [[2, 10, 28, 10], [12, 2, 12, 9], [16, 11, 16, 28], [17, 20, 24, 20],
    [2, 29, 28, 29], [13, 30, 13, 43], [14, 36, 28, 36]],
  entry: [8, 1, 'arrival'],
  doors: [[12, 6, 'arrival', 'study'], [11, 10, 'arrival', 'gallery'], [16, 16, 'gallery', 'kitchen'],
    [20, 20, 'kitchen', 'dining'], [16, 25, 'gallery', 'dining'], [11, 29, 'gallery', 'west-bedroom'],
    [21, 29, 'dining', 'rear-hearth'], [13, 34, 'west-bedroom', 'rear-hearth'],
    [21, 36, 'rear-hearth', 'east-bedroom']],
  rooms: [
    ['arrival', [2, 2, 11, 9], [[7, 6, bench]]], ['study', [13, 2, 17, 9], [[15, 6, table]]],
    ['gallery', [11, 11, 15, 28], [[13, 20, bench]]], ['kitchen', [17, 11, 23, 19], [[20, 15, table]]],
    ['dining', [17, 21, 23, 28], [[20, 25, table], [21, 22, chest]]],
    ['west-bedroom', [2, 30, 12, 42], [[8, 34, bed]]], ['rear-hearth', [14, 30, 28, 35], [[22, 33, table]]],
    ['east-bedroom', [14, 37, 28, 42], [[23, 40, bed]]],
  ],
  windows: [[5, 1, 'north'], [10, 1, 'north'], [16, 1, 'north'], [1, 7, 'west'], [10, 18, 'west'], [10, 25, 'west'],
    [24, 15, 'east'], [29, 32, 'east'], [7, 43, 'south'], [22, 43, 'south']],
  roofWings: [[[0, 0, 18, 10], 'edge-rise', 1], [[10, 11, 24, 29], 'long-gable', 2],
    [[0, 29, 13, 44], 'double-hill', 2], [[13, 29, 30, 44], 'long-gable', 1]],
  posts: [5, 16], interiorPiers: [[5, 5], [9, 5], [4, 8], [9, 8], [14, 4], [16, 7], [13, 13], [14, 17],
    [12, 23], [14, 27], [20, 13], [22, 17], [20, 22], [22, 26], [25, 27], [27, 27],
    [4, 32], [8, 32], [4, 37], [9, 38], [5, 41], [10, 41], [16, 32], [20, 32], [25, 32],
    [17, 34], [26, 34], [17, 39], [21, 38], [26, 39], [19, 42], [25, 42]],
};

const orchardgate = {
  title: 'Orchardgate Broken Transept House', size: 'medium', biome: 'temperate', index: 18, w: 47, d: 37,
  plan: 'A narrow entrance broadens into an orchard court with two separately accessible bedroom projections.',
  detail: 'Deep south notches divide the rear roof while keeping a broad eastern family wing and west study gable.',
  roof: 'courtyard', courtRoofMassing: 'hip-ring', courtyard: [18, 15, 24, 21],
  exteriorNotches: [[0, 0, 10, 10], [0, 24, 13, 36], [24, 23, 31, 36]],
  segments: [[2, 12, 44, 12], [26, 2, 26, 11], [15, 13, 15, 22], [29, 13, 29, 22],
    [2, 22, 44, 22], [20, 23, 20, 35], [38, 23, 38, 35]],
  entry: [19, 1, 'arrival'],
  doors: [[26, 6, 'arrival', 'reading'], [21, 12, 'arrival', 'court'], [15, 17, 'court', 'living'],
    [29, 17, 'court', 'kitchen'], [17, 22, 'court', 'west-bedroom'], [22, 22, 'court', 'linen'],
    [34, 22, 'kitchen', 'middle-bedroom'], [43, 22, 'kitchen', 'east-bedroom'], [38, 28, 'middle-bedroom', 'east-bedroom']],
  rooms: [
    ['arrival', [12, 2, 25, 11], [[18, 6, bench]]], ['reading', [27, 2, 44, 11], [[34, 6, table]]],
    ['court', [16, 13, 28, 21], [[25, 20, lantern]]], ['living', [2, 13, 14, 21], [[7, 17, table], [11, 19, bench]]],
    ['kitchen', [30, 13, 44, 21], [[36, 16, table], [40, 18, chest]]],
    ['west-bedroom', [15, 23, 19, 34], [[17, 28, bed]]], ['linen', [21, 23, 22, 34], [[22, 28, chest]]],
    ['middle-bedroom', [33, 23, 37, 34], [[35, 28, bed]]], ['east-bedroom', [39, 23, 44, 34], [[42, 28, bed]]],
  ],
  windows: [[15, 1, 'north'], [23, 1, 'north'], [31, 1, 'north'], [40, 1, 'north'], [1, 15, 'west'], [1, 20, 'west'],
    [45, 16, 'east'], [45, 27, 'east'], [17, 35, 'south'], [22, 35, 'south'], [35, 35, 'south'], [42, 35, 'south']],
  roofWings: [[[11, 0, 46, 12], 'long-gable', 2], [[0, 11, 15, 23], 'edge-rise', 1],
    [[14, 22, 23, 36], 'long-gable', 2], [[32, 22, 46, 36], 'double-hill', 2]],
  posts: [15, 32, 41], interiorPiers: [[14, 5], [20, 5], [22, 8], [17, 9], [29, 5], [35, 5], [40, 5],
    [30, 9], [35, 9], [41, 9], [5, 14], [9, 15], [5, 19], [12, 17], [17, 15], [23, 14], [27, 16], [27, 19],
    [33, 14], [38, 14], [42, 15], [34, 19], [43, 19], [17, 25], [18, 32], [16, 31], [21, 30],
    [34, 25], [36, 31], [34, 33], [40, 25], [41, 31], [43, 33]],
};

const ashdell = {
  title: 'Ashdell Narrow Garden House', size: 'medium', biome: 'temperate', index: 19, w: 36, d: 44,
  plan: 'An east-facing study and long west living room share a recessed garden terrace between kitchen and bedrooms.',
  detail: 'An extended southeast cell and long side notch support three steep ridges over narrow living spaces.',
  roof: 'butterfly', exteriorNotches: [[0, 0, 12, 5], [23, 13, 35, 30], [26, 35, 35, 43]],
  segments: [[2, 11, 33, 11], [22, 2, 22, 10], [12, 12, 12, 30], [13, 20, 22, 20],
    [2, 31, 33, 31], [13, 32, 13, 42], [14, 36, 25, 36]],
  entry: [18, 1, 'arrival'],
  doors: [[22, 6, 'arrival', 'study'], [17, 11, 'arrival', 'kitchen'], [12, 16, 'kitchen', 'living'],
    [17, 20, 'kitchen', 'dining'], [12, 25, 'living', 'dining'], [8, 31, 'living', 'west-bedroom'],
    [19, 31, 'dining', 'rear-study'], [13, 35, 'west-bedroom', 'rear-study'],
    [19, 36, 'rear-study', 'east-bedroom']],
  rooms: [
    ['arrival', [14, 2, 21, 10], [[17, 5, bench]]], ['study', [23, 2, 33, 10], [[28, 6, table]]],
    ['living', [2, 12, 11, 30], [[7, 17, table], [8, 23, bench], [5, 27, lantern]]],
    ['kitchen', [13, 12, 21, 19], [[17, 16, table]]], ['dining', [13, 21, 21, 30], [[17, 25, table]]],
    ['west-bedroom', [2, 32, 12, 41], [[8, 36, bed]]], ['rear-study', [14, 32, 32, 35], [[25, 33, table]]],
    ['east-bedroom', [14, 37, 24, 41], [[19, 39, bed]]],
  ],
  windows: [[16, 1, 'north'], [20, 1, 'north'], [27, 1, 'north'], [34, 6, 'east'], [1, 16, 'west'], [1, 24, 'west'],
    [22, 16, 'east'], [22, 27, 'east'], [7, 42, 'south'], [19, 42, 'south']],
  roofWings: [[[13, 0, 35, 11], 'long-gable', 2], [[0, 11, 12, 31], 'edge-rise', 2],
    [[0, 31, 13, 43], 'long-gable', 2], [[14, 31, 25, 43], 'double-hill', 2]],
  posts: [16, 28], interiorPiers: [[16, 7], [20, 8], [24, 5], [29, 4], [31, 7], [26, 9], [30, 9],
    [5, 14], [8, 14], [5, 19], [9, 20], [5, 23], [9, 25], [8, 28], [16, 13], [19, 14], [16, 18],
    [16, 22], [19, 23], [19, 28], [16, 28], [5, 34], [9, 34], [5, 39], [10, 39], [16, 33], [21, 34], [28, 33],
    [15, 38], [22, 38], [16, 41], [22, 41]],
};

const cloverridge = {
  title: 'Cloverridge Deep Hearth House', size: 'medium', biome: 'temperate', index: 20, w: 44, d: 39,
  plan: 'An offset front entry shares a long cross hall with a rear family wing and two sheltered service rooms.',
  detail: 'A broad eastern gable projects behind a narrow west recess and a stepped northern porch.',
  roof: 'sawtooth', exteriorNotches: [[28, 0, 43, 11], [0, 11, 11, 22], [0, 23, 8, 38]],
  segments: [[12, 12, 41, 12], [15, 2, 15, 11], [21, 13, 21, 26], [32, 13, 32, 23],
    [22, 23, 41, 23], [9, 27, 41, 27], [28, 28, 28, 37]],
  entry: [22, 1, 'arrival'],
  doors: [[15, 6, 'arrival', 'reading'], [20, 12, 'arrival', 'hearth'], [21, 17, 'hearth', 'kitchen'],
    [32, 18, 'kitchen', 'east-store'], [27, 23, 'kitchen', 'dining'], [21, 25, 'hearth', 'dining'],
    [17, 27, 'hearth', 'west-bedroom'], [33, 27, 'dining', 'east-bedroom'], [28, 33, 'west-bedroom', 'east-bedroom']],
  rooms: [
    ['arrival', [16, 2, 26, 11], [[21, 6, bench]]], ['reading', [2, 2, 14, 10], [[8, 6, table]]],
    ['hearth', [13, 13, 20, 26], [[16, 19, table], [17, 22, bench]]], ['kitchen', [22, 13, 31, 22], [[26, 17, table]]],
    ['east-store', [33, 13, 41, 22], [[37, 18, chest]]], ['dining', [22, 24, 41, 26], [[31, 25, table]]],
    ['west-bedroom', [10, 28, 27, 36], [[19, 32, bed], [13, 34, chest]]], ['east-bedroom', [29, 28, 41, 36], [[35, 33, bed]]],
  ],
  windows: [[6, 1, 'north'], [12, 1, 'north'], [18, 1, 'north'], [25, 1, 'north'], [1, 7, 'west'],
    [12, 16, 'west'], [12, 20, 'west'], [42, 18, 'east'], [42, 25, 'east'],
    [16, 37, 'south'], [24, 37, 'south'], [36, 37, 'south']],
  roofWings: [[[0, 0, 27, 11], 'step-front', 1], [[12, 12, 21, 27], 'edge-rise', 2],
    [[21, 12, 43, 27], 'long-gable', 2], [[9, 27, 43, 38], 'double-hill', 2]],
  posts: [6, 18, 25], interiorPiers: [[5, 5], [10, 5], [7, 9], [12, 8], [18, 4], [23, 5], [18, 9], [25, 9],
    [15, 15], [18, 16], [17, 20], [15, 24], [19, 24], [24, 14], [29, 15], [24, 20], [29, 21],
    [35, 15], [38, 15], [35, 20], [40, 20], [24, 25], [28, 25], [35, 25], [39, 25],
    [13, 30], [18, 29], [23, 30], [25, 34], [15, 35], [20, 35], [31, 30], [36, 30], [39, 32], [31, 35], [38, 35]],
};

export function buildHazelbarrowHouse() { return buildFurnishedDwelling(hazelbarrow); }
export function buildMeadowfordHouse() { return buildFurnishedDwelling(meadowford); }
export function buildBramblebendHouse() { return buildFurnishedDwelling(bramblebend); }
export function buildOrchardgateHouse() { return buildFurnishedDwelling(orchardgate); }
export function buildAshdellHouse() { return buildFurnishedDwelling(ashdell); }
export function buildCloverridgeHouse() { return buildFurnishedDwelling(cloverridge); }

export function buildTemperateMediumDwellingOverlays() {
  return [hazelbarrow, meadowford, bramblebend, orchardgate, ashdell, cloverridge]
    .map(buildFurnishedDwelling).map(buildHearthsDoorSuccessor);
}
