import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildFurnishedDwelling } from './desert-and-woodland-dwellings.mjs';

const table = 'pack4:059';
const bench = 'pack4:058';
const chest = 'pack4:057';
const lantern = 'pack4:035';
const bed = 'pack5:082';

const flagstone = {
  title: 'Flagstone Long Anchorage House', size: 'medium', biome: 'mountain', index: 16, w: 34, d: 43,
  plan: 'A north stone hall feeds a long sheltered gallery, a side kitchen and two rear rooms reached from a separate passage.',
  detail: 'A deep west cleft and a shortened southeast corner expose a long roof ridge with a separate covered rear eave.',
  roof: 'steep', exteriorNotches: [[24, 0, 33, 8], [0, 14, 10, 29], [26, 33, 33, 42]],
  segments: [[2, 11, 31, 11], [11, 2, 11, 10], [18, 12, 18, 29], [19, 22, 31, 22],
    [2, 30, 31, 30], [14, 31, 14, 41], [15, 36, 25, 36]],
  entry: [17, 1, 'arrival'],
  doors: [[11, 6, 'arrival', 'study'], [16, 11, 'arrival', 'gallery'], [18, 17, 'gallery', 'kitchen'],
    [24, 22, 'kitchen', 'dining'], [18, 25, 'gallery', 'dining'], [13, 30, 'gallery', 'west-bedroom'],
    [23, 30, 'dining', 'rear-passage'], [14, 34, 'west-bedroom', 'rear-passage'], [20, 36, 'rear-passage', 'east-bedroom']],
  rooms: [
    ['arrival', [12, 2, 22, 10], [[17, 6, bench]]], ['study', [2, 2, 10, 10], [[7, 5, table]]],
    ['gallery', [12, 12, 17, 29], [[15, 20, lantern]]], ['kitchen', [19, 12, 31, 21], [[24, 16, table]]],
    ['dining', [19, 23, 31, 29], [[25, 26, table]]], ['west-bedroom', [2, 31, 13, 40], [[9, 35, bed]]],
    ['rear-passage', [15, 31, 25, 35], [[19, 33, bench]]], ['east-bedroom', [15, 37, 24, 40], [[20, 38, bed]]],
  ],
  windows: [[6, 1, 'north'], [14, 1, 'north'], [20, 1, 'north'], [1, 7, 'west'], [11, 19, 'west'], [11, 26, 'west'],
    [32, 17, 'east'], [32, 26, 'east'], [8, 41, 'south'], [20, 41, 'south']],
  roofWings: [[[0, 0, 23, 11], 'long-gable', 2], [[11, 12, 18, 30], 'edge-rise', 1], [[0, 30, 25, 42], 'double-hill', 2]],
  posts: [6, 20], interiorPiers: [[5, 4], [8, 8], [14, 4], [18, 8], [22, 6], [14, 14], [15, 17], [14, 23], [15, 27],
    [21, 14], [27, 15], [29, 19], [22, 20], [22, 25], [28, 25], [27, 28], [5, 34], [9, 33], [5, 38], [11, 38],
    [17, 33], [22, 34], [17, 39], [23, 39]],
};

const cragbeam = {
  title: 'Cragbeam Cross Hearth House', size: 'medium', biome: 'mountain', index: 18, w: 46, d: 30,
  plan: 'A sheltered center porch joins a broad hearth with three rear family rooms arranged around an open ridge recess.',
  detail: 'The low transverse roof spans two deep wings and leaves a large rear cut open between them.',
  roof: 'hip', exteriorNotches: [[0, 0, 15, 8], [37, 0, 45, 6], [14, 20, 28, 29]],
  segments: [[2, 10, 43, 10], [28, 2, 28, 9], [15, 11, 15, 19], [32, 11, 32, 19],
    [2, 19, 43, 19], [36, 20, 36, 28]],
  entry: [23, 1, 'arrival'],
  doors: [[28, 6, 'arrival', 'reading'], [23, 10, 'arrival', 'hearth'], [15, 15, 'hearth', 'kitchen'],
    [32, 15, 'hearth', 'store'], [8, 19, 'kitchen', 'west-bedroom'], [30, 19, 'hearth', 'middle-bedroom'],
    [39, 19, 'store', 'east-bedroom'], [36, 24, 'middle-bedroom', 'east-bedroom']],
  rooms: [
    ['arrival', [17, 2, 27, 9], [[22, 5, bench]]], ['reading', [29, 2, 35, 9], [[32, 5, table]]],
    ['hearth', [16, 11, 31, 18], [[22, 14, table], [26, 16, bench]]], ['kitchen', [2, 11, 14, 18], [[8, 15, table]]],
    ['store', [33, 11, 43, 18], [[38, 14, chest]]], ['west-bedroom', [2, 20, 12, 27], [[7, 23, bed]]],
    ['middle-bedroom', [30, 20, 35, 27], [[33, 24, bed]]], ['east-bedroom', [37, 20, 43, 27], [[41, 24, bed]]],
  ],
  windows: [[19, 1, 'north'], [26, 1, 'north'], [32, 1, 'north'], [1, 12, 'west'], [1, 16, 'west'],
    [44, 14, 'east'], [7, 28, 'south'], [32, 28, 'south'], [40, 28, 'south']],
  roofWings: [[[16, 0, 36, 10], 'edge-rise', 1], [[0, 9, 15, 29], 'long-gable', 2], [[29, 18, 45, 29], 'double-hill', 2]],
  posts: [19, 32], interiorPiers: [[19, 6], [25, 7], [31, 7], [4, 12], [8, 13], [12, 13], [11, 17],
    [18, 13], [23, 12], [27, 13], [29, 16], [35, 13], [39, 16], [41, 13], [4, 22], [9, 22], [6, 26], [10, 25],
    [32, 22], [34, 26], [38, 22], [41, 26]],
};

const talusgarden = {
  title: 'Talusgarden Recessed Court House', size: 'medium', biome: 'mountain', index: 19, w: 39, d: 41,
  plan: 'A stone entry leads to an open living court, with a narrow west storage room and two sheltered family chambers.',
  detail: 'Three inset corners turn a broad low ridge into tall service eaves around the diagonal court.',
  roof: 'courtyard', courtRoofMassing: 'asymmetric-pavilions', courtyard: [15, 14, 21, 20],
  exteriorNotches: [[26, 0, 38, 10], [0, 14, 9, 21], [0, 27, 13, 40]],
  segments: [[2, 12, 36, 12], [17, 2, 17, 11], [12, 13, 12, 26], [24, 13, 24, 26],
    [2, 26, 36, 26], [25, 27, 25, 39], [26, 33, 36, 33]],
  entry: [12, 1, 'arrival'],
  doors: [[17, 6, 'arrival', 'study'], [15, 12, 'arrival', 'court'], [12, 17, 'court', 'storage'],
    [24, 19, 'court', 'kitchen'], [19, 26, 'court', 'west-bedroom'], [30, 26, 'kitchen', 'dining'],
    [25, 30, 'west-bedroom', 'dining'], [30, 33, 'dining', 'east-bedroom']],
  rooms: [
    ['arrival', [2, 2, 16, 11], [[10, 5, bench]]], ['study', [18, 2, 24, 11], [[21, 6, table]]],
    ['court', [13, 13, 23, 25], [[14, 21, lantern]]], ['storage', [11, 13, 11, 25], [[11, 23, chest]]],
    ['kitchen', [25, 13, 36, 25], [[30, 17, table], [33, 22, chest]]],
    ['west-bedroom', [15, 27, 24, 38], [[19, 31, bed]]], ['dining', [26, 27, 36, 32], [[30, 30, table]]],
    ['east-bedroom', [26, 34, 36, 38], [[31, 36, bed]]],
  ],
  windows: [[6, 1, 'north'], [15, 1, 'north'], [21, 1, 'north'], [1, 8, 'west'], [10, 16, 'west'],
    [37, 16, 'east'], [37, 23, 'east'], [19, 39, 'south'], [32, 39, 'south']],
  roofWings: [[[0, 0, 25, 12], 'step-front', 1], [[24, 11, 38, 26], 'long-gable', 2], [[14, 26, 38, 40], 'edge-rise', 2]],
  posts: [6, 21], interiorPiers: [[5, 5], [9, 8], [13, 7], [15, 9], [20, 4], [22, 8],
    [5, 10], [14, 15], [22, 16], [16, 22], [21, 23], [27, 14], [31, 14], [34, 16], [28, 21], [33, 24],
    [17, 29], [22, 30], [17, 34], [22, 35], [28, 29], [34, 29], [28, 36], [34, 36]],
};

const snowfallow = {
  title: 'Snowfallow Paired Hearth House', size: 'medium', biome: 'snow', index: 1, w: 32, d: 45,
  plan: 'A sheltered north entrance opens into one long warming room and a second hearth beside the rear bedrooms.',
  detail: 'Deep west and southeast recesses shelter a narrow middle gallery below a long, steep winter roof.',
  roof: 'steep', exteriorNotches: [[0, 0, 6, 8], [0, 17, 8, 33], [24, 31, 31, 44]],
  segments: [[2, 11, 29, 11], [19, 2, 19, 10], [15, 12, 15, 34], [16, 23, 29, 23],
    [2, 34, 23, 34], [12, 35, 12, 43], [13, 39, 23, 39]],
  entry: [14, 1, 'arrival'],
  doors: [[19, 6, 'arrival', 'mudroom'], [13, 11, 'arrival', 'long-hearth'], [24, 11, 'mudroom', 'kitchen'],
    [15, 16, 'long-hearth', 'kitchen'], [22, 23, 'kitchen', 'rear-hearth'], [15, 27, 'long-hearth', 'rear-hearth'],
    [13, 34, 'long-hearth', 'rear-study'], [19, 34, 'rear-hearth', 'rear-study'],
    [12, 37, 'rear-study', 'west-bedroom'], [17, 39, 'rear-study', 'east-bedroom']],
  rooms: [
    ['arrival', [8, 2, 18, 10], [[13, 6, bench]]], ['mudroom', [20, 2, 29, 10], [[23, 6, chest]]],
    ['long-hearth', [10, 12, 14, 33], [[12, 21, table], [12, 29, bench]]],
    ['kitchen', [16, 12, 29, 22], [[22, 16, table], [25, 19, chest]]],
    ['rear-hearth', [16, 24, 22, 33], [[19, 27, table]]], ['west-bedroom', [2, 35, 11, 42], [[7, 38, bed]]],
    ['rear-study', [13, 35, 22, 38], [[18, 36, table]]], ['east-bedroom', [13, 40, 22, 42], [[19, 40, bed]]],
  ],
  windows: [[10, 1, 'north'], [17, 1, 'north'], [24, 1, 'north'], [1, 15, 'west'], [9, 22, 'west'],
    [9, 29, 'west'], [30, 16, 'east'], [30, 27, 'east'], [6, 43, 'south'], [19, 43, 'south']],
  roofWings: [[[7, 0, 31, 11], 'long-gable', 2], [[9, 16, 15, 34], 'edge-rise', 1], [[0, 34, 23, 44], 'double-hill', 2]],
  posts: [10, 24], interiorPiers: [[10, 5], [15, 8], [21, 5], [26, 5], [25, 9], [12, 15], [12, 19], [12, 25], [12, 31],
    [19, 14], [24, 14], [27, 16], [19, 19], [26, 21], [18, 25], [22, 28], [19, 31], [26, 28], [4, 37], [9, 37],
    [5, 41], [9, 41], [15, 37], [21, 37], [15, 41], [21, 41]],
};

const windheath = {
  title: 'Windheath East Gallery House', size: 'medium', biome: 'snow', index: 14, w: 46, d: 30,
  plan: 'A long northern gallery joins a divided household hall, with two separate rear bedrooms sheltered behind the main wing.',
  detail: 'A broad winter roof turns behind a deep northern recess and splits over the rear south gables.',
  roof: 'hip', exteriorNotches: [[32, 0, 45, 8], [0, 17, 11, 29], [23, 22, 32, 29]],
  segments: [[2, 10, 43, 10], [18, 2, 18, 9], [18, 11, 18, 16], [31, 11, 31, 20],
    [12, 16, 43, 16], [18, 17, 18, 21], [19, 21, 43, 21], [36, 22, 36, 28]],
  entry: [12, 1, 'arrival'],
  doors: [[18, 6, 'arrival', 'study'], [12, 10, 'arrival', 'living'], [23, 10, 'study', 'gallery'],
    [18, 13, 'living', 'gallery'], [31, 13, 'gallery', 'kitchen'], [15, 16, 'living', 'west-bedroom'],
    [24, 16, 'gallery', 'dining'], [36, 16, 'kitchen', 'store'], [21, 21, 'dining', 'rear-bedroom'],
    [39, 21, 'store', 'east-bedroom'], [36, 25, 'east-bedroom', 'linen-room']],
  rooms: [
    ['arrival', [2, 2, 17, 9], [[12, 5, bench]]], ['study', [19, 2, 30, 9], [[24, 5, table]]],
    ['living', [2, 11, 17, 15], [[7, 13, table]]], ['gallery', [19, 11, 30, 15], [[24, 13, bench]]],
    ['kitchen', [32, 11, 43, 15], [[37, 13, table]]], ['west-bedroom', [13, 17, 17, 27], [[15, 23, bed]]],
    ['dining', [19, 17, 30, 20], [[25, 18, table]]], ['store', [32, 17, 43, 20], [[38, 18, chest]]],
    ['rear-bedroom', [19, 22, 21, 27], [[20, 24, bed]]], ['east-bedroom', [37, 22, 43, 27], [[40, 24, bed]]],
    ['linen-room', [34, 22, 35, 27], [[34, 25, chest]]],
  ],
  windows: [[6, 1, 'north'], [16, 1, 'north'], [25, 1, 'north'], [1, 8, 'west'], [1, 13, 'west'],
    [44, 13, 'east'], [44, 19, 'east'], [15, 28, 'south'], [20, 28, 'south'], [40, 28, 'south']],
  roofWings: [[[0, 0, 31, 10], 'long-gable', 2], [[0, 10, 18, 16], 'edge-rise', 1], [[33, 21, 45, 29], 'double-hill', 2]],
  posts: [6, 26], interiorPiers: [[5, 4], [8, 7], [14, 7], [16, 5], [21, 6], [26, 7], [29, 5], [4, 13], [11, 13], [15, 13],
    [21, 14], [27, 13], [34, 13], [40, 13], [15, 19], [15, 26], [22, 18], [29, 18], [34, 18], [41, 18],
    [34, 24], [38, 26], [42, 25]],
};

const icebirch = {
  title: 'Icebirch Offset Store House', size: 'medium', biome: 'snow', index: 17, w: 41, d: 37,
  plan: 'An offset porch shares warmth with a west living hall, a long east kitchen and three separated family rooms.',
  detail: 'The deep east snowbreak and split south rooms break the long roof into four covered bays.',
  roof: 'sawtooth', exteriorNotches: [[0, 0, 13, 9], [29, 12, 40, 24], [0, 27, 6, 36]],
  segments: [[2, 11, 38, 11], [24, 2, 24, 10], [14, 12, 14, 26], [15, 20, 28, 20],
    [2, 25, 38, 25], [17, 26, 17, 35], [18, 30, 38, 30]],
  entry: [20, 1, 'arrival'],
  doors: [[24, 6, 'arrival', 'study'], [19, 11, 'arrival', 'kitchen'], [14, 16, 'kitchen', 'living'],
    [22, 20, 'kitchen', 'dining'], [14, 22, 'living', 'dining'], [10, 25, 'living', 'west-bedroom'],
    [22, 25, 'dining', 'middle-bedroom'], [17, 29, 'west-bedroom', 'middle-bedroom'],
    [25, 30, 'middle-bedroom', 'rear-family']],
  rooms: [
    ['arrival', [15, 2, 23, 10], [[19, 6, bench]]], ['study', [25, 2, 38, 10], [[29, 6, table]]],
    ['living', [2, 12, 13, 24], [[7, 16, table], [8, 21, bench]]], ['kitchen', [15, 12, 27, 19], [[22, 15, table]]],
    ['dining', [15, 21, 27, 24], [[20, 22, table]]], ['west-bedroom', [8, 26, 16, 34], [[12, 30, bed]]],
    ['middle-bedroom', [18, 26, 38, 29], [[26, 27, bed]]], ['rear-family', [18, 31, 38, 34], [[25, 32, bed], [34, 32, table]]],
  ],
  windows: [[17, 1, 'north'], [23, 1, 'north'], [29, 1, 'north'], [1, 14, 'west'], [1, 22, 'west'],
    [28, 16, 'east'], [28, 22, 'east'], [39, 28, 'east'], [12, 35, 'south'], [31, 35, 'south']],
  roofWings: [[[14, 0, 40, 11], 'long-gable', 2], [[0, 11, 14, 26], 'edge-rise', 1],
    [[7, 25, 17, 36], 'long-gable', 2], [[18, 25, 40, 36], 'double-hill', 2]],
  posts: [17, 30], interiorPiers: [[16, 5], [22, 5], [22, 8], [27, 5], [33, 5], [36, 8],
    [5, 14], [9, 14], [5, 20], [11, 19], [9, 23], [18, 14], [24, 13], [26, 17], [18, 22], [24, 22], [26, 23],
    [10, 28], [13, 27], [10, 33], [14, 32], [20, 28], [23, 27], [30, 28], [35, 27],
    [20, 32], [29, 33], [36, 33]],
};

const frostwoven = {
  title: 'Frostwoven Cold Porch House', size: 'medium', biome: 'snow', index: 18, w: 35, d: 43,
  plan: 'An east porch leads to a lengthwise family room alongside separate warming and pantry rooms.',
  detail: 'The long east windbreak creates a narrow run below a steep ridge, which expands into a wider rear hearth wing.',
  roof: 'steep', exteriorNotches: [[0, 0, 10, 12], [25, 15, 34, 30], [23, 36, 34, 42]],
  segments: [[2, 14, 32, 14], [22, 2, 22, 13], [13, 15, 13, 29], [14, 22, 24, 22],
    [2, 30, 24, 30], [14, 31, 14, 41], [15, 35, 32, 35]],
  entry: [18, 1, 'arrival'],
  doors: [[22, 7, 'arrival', 'warming'], [17, 14, 'arrival', 'east-hearth'], [13, 18, 'east-hearth', 'living'],
    [18, 22, 'east-hearth', 'pantry'], [13, 26, 'living', 'pantry'], [9, 30, 'living', 'west-bedroom'],
    [18, 30, 'pantry', 'rear-study'], [14, 34, 'west-bedroom', 'rear-study'], [18, 35, 'rear-study', 'east-bedroom']],
  rooms: [
    ['arrival', [12, 2, 21, 13], [[17, 6, bench]]], ['warming', [23, 2, 32, 13], [[27, 7, table]]],
    ['living', [2, 15, 12, 29], [[8, 19, table], [8, 25, bench]]], ['east-hearth', [14, 15, 23, 21], [[19, 18, table]]],
    ['pantry', [14, 23, 23, 29], [[19, 25, chest]]], ['west-bedroom', [2, 31, 13, 40], [[8, 36, bed]]],
    ['rear-study', [15, 31, 32, 34], [[22, 33, table]]], ['east-bedroom', [15, 36, 21, 40], [[18, 38, bed]]],
  ],
  windows: [[14, 1, 'north'], [21, 1, 'north'], [28, 1, 'north'], [1, 18, 'west'], [1, 25, 'west'],
    [24, 18, 'east'], [24, 25, 'east'], [7, 41, 'south'], [18, 41, 'south']],
  roofWings: [[[11, 0, 34, 14], 'long-gable', 2], [[0, 14, 13, 30], 'edge-rise', 1], [[0, 30, 22, 42], 'double-hill', 2]],
  posts: [14, 28], interiorPiers: [[14, 5], [18, 9], [19, 11], [25, 5], [29, 5], [25, 10], [29, 11], [5, 16], [9, 16],
    [5, 21], [10, 22], [5, 25], [10, 27], [16, 16], [21, 16], [21, 20], [16, 24], [21, 24], [22, 27],
    [5, 34], [10, 33], [5, 38], [10, 38], [17, 32], [25, 33], [28, 32], [16, 38], [20, 39]],
};

const softsnow = {
  title: 'Softsnow Lower Hearth House', size: 'medium', biome: 'snow', index: 20, w: 38, d: 42,
  plan: 'A tall entry opens into a west living hall and a lower southeast hearth room, with two rear sleeping rooms beyond.',
  detail: 'A north gable and lengthy east ridge shelter an offset plan with a large southwest drift recess.',
  roof: 'butterfly', exteriorNotches: [[0, 0, 12, 6], [29, 0, 37, 12], [0, 23, 10, 41]],
  segments: [[2, 13, 35, 13], [20, 2, 20, 12], [16, 14, 16, 27], [25, 14, 25, 22],
    [11, 22, 35, 22], [11, 28, 35, 28], [23, 29, 23, 40]],
  entry: [16, 1, 'arrival'],
  doors: [[20, 7, 'arrival', 'study'], [15, 13, 'arrival', 'living'], [23, 13, 'study', 'kitchen'],
    [16, 18, 'living', 'kitchen'], [25, 18, 'kitchen', 'store'], [22, 22, 'kitchen', 'hearth'],
    [13, 22, 'living', 'hearth-passage'], [16, 25, 'hearth-passage', 'hearth'], [18, 28, 'hearth', 'west-bedroom'], [28, 28, 'hearth', 'east-bedroom'],
    [23, 34, 'west-bedroom', 'east-bedroom']],
  rooms: [
    ['arrival', [14, 2, 19, 12], [[16, 6, bench]]], ['study', [21, 2, 27, 12], [[24, 6, table]]],
    ['living', [2, 14, 15, 21], [[8, 17, table], [11, 20, bench]]], ['hearth-passage', [12, 23, 15, 27], [[13, 26, lantern]]],
    ['kitchen', [17, 14, 24, 21], [[21, 17, table]]],
    ['store', [26, 14, 35, 21], [[31, 18, chest]]], ['hearth', [17, 23, 35, 27], [[24, 25, table]]],
    ['west-bedroom', [12, 29, 22, 39], [[18, 33, bed]]], ['east-bedroom', [24, 29, 35, 39], [[29, 34, bed]]],
  ],
  windows: [[14, 1, 'north'], [18, 1, 'north'], [24, 1, 'north'], [1, 16, 'west'], [1, 20, 'west'],
    [36, 17, 'east'], [36, 25, 'east'], [17, 40, 'south'], [30, 40, 'south']],
  roofWings: [[[13, 0, 28, 13], 'long-gable', 2], [[0, 13, 16, 22], 'edge-rise', 1],
    [[24, 13, 37, 28], 'long-gable', 1], [[11, 28, 37, 41], 'double-hill', 2]],
  posts: [14, 24], interiorPiers: [[15, 4], [17, 9], [22, 5], [26, 7], [23, 10], [5, 15], [10, 15], [13, 16],
    [5, 19], [13, 20], [19, 15], [22, 19], [28, 16], [33, 16], [29, 20], [33, 20], [20, 25], [27, 25], [31, 25],
    [15, 31], [20, 31], [15, 36], [20, 37], [26, 31], [31, 31], [26, 36], [33, 36]],
};

export function buildFlagstoneHouse() { return buildFurnishedDwelling(flagstone); }
export function buildCragbeamHouse() { return buildFurnishedDwelling(cragbeam); }
export function buildTalusgardenHouse() { return buildFurnishedDwelling(talusgarden); }
export function buildSnowfallowHouse() { return buildFurnishedDwelling(snowfallow); }
export function buildWindheathHouse() { return buildFurnishedDwelling(windheath); }
export function buildIcebirchHouse() { return buildFurnishedDwelling(icebirch); }
export function buildFrostwovenHouse() { return buildFurnishedDwelling(frostwoven); }
export function buildSoftsnowHouse() { return buildFurnishedDwelling(softsnow); }

export function buildMountainSnowDwellingOverlays() {
  return [flagstone, cragbeam, talusgarden, snowfallow, windheath, icebirch, frostwoven, softsnow]
    .map(buildFurnishedDwelling).map(buildHearthsDoorSuccessor);
}
