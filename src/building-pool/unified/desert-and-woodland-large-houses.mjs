import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildFurnishedDwelling } from './desert-and-woodland-dwellings.mjs';

const table = 'pack4:059';
const bench = 'pack4:058';
const chest = 'pack4:057';
const lantern = 'pack4:035';
const bed = 'pack5:082';

const dunewillow = {
  title: 'Dunewillow Processional Court House', size: 'large', biome: 'desert', index: 1, w: 53, d: 44,
  plan: 'A shaded east and west arrival gallery leads into an open family court with separate work, dining and three sleeping rooms.',
  detail: 'Tall south roof tiers and a narrow east recess enclose the daylit court while the front porch remains low.',
  roof: 'courtyard', courtRoofMassing: 'asymmetric-pavilions', courtyard: [19, 17, 27, 24],
  exteriorNotches: [[0, 0, 14, 8], [41, 15, 52, 27], [0, 30, 11, 43]],
  segments: [[2, 12, 50, 12], [31, 2, 31, 11], [16, 13, 16, 29], [30, 13, 30, 29], [31, 24, 40, 24],
    [2, 29, 50, 29], [22, 30, 22, 41], [35, 30, 35, 41], [23, 36, 34, 36]],
  entry: [22, 1, 'arrival'],
  doors: [[31, 6, 'arrival', 'study'], [23, 12, 'arrival', 'court'], [16, 18, 'court', 'living'],
    [30, 19, 'court', 'kitchen'], [35, 24, 'kitchen', 'pantry'], [13, 29, 'living', 'west-bedroom'],
    [20, 29, 'court', 'west-bedroom'], [26, 29, 'court', 'dining'], [38, 29, 'pantry', 'east-bedroom'],
    [22, 34, 'west-bedroom', 'dining'], [35, 33, 'dining', 'east-bedroom'], [27, 36, 'dining', 'south-bedroom']],
  rooms: [
    ['arrival', [16, 2, 30, 11], [[21, 6, bench]]], ['study', [32, 2, 50, 11], [[40, 6, table], [45, 8, bench]]],
    ['court', [17, 13, 29, 28], [[18, 22, lantern], [26, 26, bench]]], ['living', [2, 13, 15, 28], [[8, 19, table], [11, 24, bench]]],
    ['kitchen', [31, 13, 39, 23], [[35, 18, table]]], ['pantry', [31, 25, 39, 28], [[36, 26, chest]]],
    ['west-bedroom', [13, 30, 21, 40], [[17, 35, bed]]], ['dining', [23, 30, 34, 35], [[28, 33, table]]],
    ['east-bedroom', [36, 30, 50, 41], [[43, 35, bed], [47, 38, chest]]],
    ['south-bedroom', [23, 37, 34, 40], [[29, 39, bed]]],
  ],
  windows: [[17, 1, 'north'], [26, 1, 'north'], [36, 1, 'north'], [45, 1, 'north'], [1, 16, 'west'], [1, 24, 'west'],
    [40, 19, 'east'], [51, 7, 'east'], [51, 32, 'east'], [17, 42, 'south'], [28, 42, 'south'], [44, 42, 'south']],
  roofWings: [[[15, 0, 52, 12], 'step-front', 1], [[0, 12, 16, 29], 'long-gable', 1],
    [[12, 29, 34, 43], 'edge-rise', 2], [[35, 29, 52, 43], 'long-gable', 2]],
  posts: [17, 26, 37, 47], interiorPiers: [[18, 5], [24, 5], [27, 8], [19, 9], [34, 5], [39, 4], [45, 5], [48, 8],
    [35, 9], [41, 9], [5, 15], [11, 15], [8, 17], [5, 21], [11, 21], [5, 26], [12, 26], [18, 15], [23, 15], [28, 16], [28, 22],
    [19, 26], [23, 27], [32, 16], [37, 16], [33, 21], [38, 21], [33, 26], [38, 27], [15, 33], [19, 34], [15, 38],
    [20, 38], [25, 32], [31, 33], [25, 39], [32, 40], [39, 33], [45, 33], [48, 35], [42, 36], [39, 39], [44, 40], [49, 40]],
};

const sandvault = {
  title: 'Sandvault Long Passage House', size: 'large', biome: 'desert', index: 12, w: 38, d: 51,
  plan: 'A narrow central passage links a north sitting room, a west domestic wing and a deep south set of three bedrooms.',
  detail: 'A large east garden notch cuts a shallow terrace away from a long high ridge over the south wing.',
  roof: 'terrace', exteriorNotches: [[0, 0, 11, 11], [27, 17, 37, 30], [0, 40, 12, 50]],
  segments: [[2, 13, 35, 13], [23, 2, 23, 12], [13, 14, 13, 36], [14, 24, 26, 24], [2, 36, 35, 36],
    [19, 37, 19, 49], [20, 44, 35, 44], [7, 26, 12, 26]],
  entry: [18, 1, 'arrival'],
  doors: [[23, 7, 'arrival', 'study'], [17, 13, 'arrival', 'kitchen'], [13, 18, 'kitchen', 'long-hall'],
    [21, 24, 'kitchen', 'dining'], [13, 29, 'laundry', 'dining'], [10, 26, 'long-hall', 'laundry'],
    [16, 36, 'dining', 'west-bedroom'], [24, 36, 'dining', 'east-bedroom'], [19, 40, 'west-bedroom', 'east-bedroom'],
    [28, 44, 'east-bedroom', 'south-bedroom']],
  rooms: [
    ['arrival', [13, 2, 22, 12], [[17, 6, bench]]], ['study', [24, 2, 35, 12], [[29, 6, table]]],
    ['long-hall', [2, 14, 12, 25], [[7, 18, table], [5, 23, bench]]], ['laundry', [7, 27, 12, 35], [[9, 30, chest]]],
    ['kitchen', [14, 14, 25, 23], [[22, 18, table], [23, 21, chest]]], ['dining', [14, 25, 25, 35], [[20, 29, table]]],
    ['west-bedroom', [14, 37, 18, 48], [[16, 42, bed]]], ['east-bedroom', [20, 37, 35, 43], [[29, 40, bed], [33, 40, bench]]],
    ['south-bedroom', [20, 45, 35, 48], [[27, 46, bed]]],
  ],
  windows: [[15, 1, 'north'], [21, 1, 'north'], [31, 1, 'north'], [36, 8, 'east'], [1, 18, 'west'], [1, 30, 'west'],
    [26, 20, 'east'], [26, 28, 'east'], [36, 38, 'east'], [17, 49, 'south'], [29, 49, 'south']],
  roofWings: [[[12, 0, 37, 13], 'step-front', 1], [[0, 13, 12, 36], 'long-gable', 2],
    [[0, 35, 19, 50], 'edge-rise', 2], [[20, 36, 37, 50], 'double-hill', 2]],
  posts: [15, 22, 32], interiorPiers: [[15, 5], [20, 8], [16, 10], [26, 5], [31, 5], [33, 9], [27, 9],
    [4, 16], [9, 16], [10, 19], [4, 21], [9, 23], [4, 27], [7, 30], [4, 33], [10, 33],
    [16, 17], [20, 16], [17, 21], [24, 20], [17, 26], [23, 27], [17, 31], [22, 32], [24, 34],
    [5, 38], [10, 38], [16, 39], [17, 45], [16, 47], [23, 39], [28, 38], [33, 38], [24, 42], [32, 42],
    [23, 46], [31, 46], [34, 47]],
};

const ochreland = {
  title: 'Ochreland Broad Cross House', size: 'large', biome: 'desert', index: 13, w: 56, d: 37,
  plan: 'The shallow north gallery opens to a broad central household hall, then to a deep dining room and several private bedrooms.',
  detail: 'A long crosswise roof rises out of a west garden notch and splits into separate service and rear gables.',
  roof: 'hip', exteriorNotches: [[36, 0, 55, 9], [0, 13, 10, 19], [0, 25, 12, 36]],
  segments: [[2, 11, 53, 11], [24, 2, 24, 10], [17, 12, 17, 24], [35, 12, 35, 24], [36, 19, 53, 19],
    [2, 24, 53, 24], [23, 25, 23, 35], [37, 25, 37, 35], [24, 30, 36, 30]],
  entry: [19, 1, 'arrival'],
  doors: [[24, 6, 'arrival', 'study'], [20, 11, 'arrival', 'cross-hall'], [17, 16, 'cross-hall', 'living'],
    [35, 16, 'cross-hall', 'kitchen'], [46, 19, 'kitchen', 'store'], [15, 24, 'living', 'west-bedroom'],
    [28, 24, 'cross-hall', 'dining'], [43, 24, 'store', 'east-bedroom'], [23, 28, 'west-bedroom', 'dining'],
    [37, 28, 'dining', 'east-bedroom'], [30, 30, 'dining', 'south-bedroom']],
  rooms: [
    ['arrival', [2, 2, 23, 10], [[17, 6, bench], [8, 5, table]]], ['study', [25, 2, 34, 10], [[30, 6, table]]],
    ['cross-hall', [18, 12, 34, 23], [[25, 16, table], [30, 21, bench]]], ['living', [12, 12, 16, 23], [[14, 18, bench]]],
    ['kitchen', [36, 12, 53, 18], [[43, 15, table]]], ['store', [36, 20, 53, 23], [[45, 22, chest]]],
    ['west-bedroom', [14, 25, 22, 34], [[18, 30, bed]]], ['dining', [24, 25, 36, 29], [[30, 27, table]]],
    ['east-bedroom', [38, 25, 53, 34], [[46, 29, bed], [49, 31, chest]]],
    ['south-bedroom', [24, 31, 36, 34], [[29, 32, bed]]],
  ],
  windows: [[6, 1, 'north'], [14, 1, 'north'], [22, 1, 'north'], [30, 1, 'north'], [1, 6, 'west'],
    [11, 16, 'west'], [54, 15, 'east'], [54, 21, 'east'], [54, 30, 'east'], [18, 35, 'south'], [30, 35, 'south'], [46, 35, 'south']],
  roofWings: [[[0, 0, 35, 11], 'edge-rise', 2], [[17, 11, 35, 24], 'long-gable', 2], [[35, 10, 55, 24], 'step-front', 1],
    [[13, 24, 37, 36], 'double-hill', 2], [[38, 24, 55, 36], 'long-gable', 2]],
  posts: [6, 14, 30], interiorPiers: [[5, 4], [11, 5], [16, 4], [21, 5], [6, 8], [12, 8], [18, 8], [21, 9], [27, 5],
    [32, 5], [27, 9], [32, 9], [5, 21], [9, 22], [14, 14], [14, 21], [20, 14], [25, 13], [30, 14], [32, 17],
    [20, 19], [24, 21], [28, 20], [33, 22], [38, 14], [43, 13], [48, 13], [51, 15], [39, 17], [47, 17], [50, 21],
    [16, 28], [20, 29], [16, 33], [21, 33], [26, 27], [34, 27], [26, 33], [33, 33],
    [40, 28], [45, 27], [50, 28], [40, 32], [45, 33], [51, 33]],
};

const saltlinden = {
  title: 'Saltlinden Deep Terraces House', size: 'large', biome: 'desert', index: 14, w: 49, d: 47,
  plan: 'A long narrow front landing leads to a shaded family room and a rear sleeping wing divided by a service passage.',
  detail: 'The rear garden recess is flanked by two tall roof courts, opposite a broad mid-east shaded opening.',
  roof: 'terrace', exteriorNotches: [[0, 0, 18, 12], [35, 17, 48, 30], [17, 35, 29, 46]],
  segments: [[2, 14, 46, 14], [32, 2, 32, 13], [15, 15, 15, 33], [29, 15, 29, 33], [30, 25, 34, 25],
    [2, 34, 46, 34], [9, 35, 9, 45], [38, 35, 38, 45]],
  entry: [25, 1, 'arrival'],
  doors: [[32, 7, 'arrival', 'reading'], [24, 14, 'arrival', 'family'], [15, 20, 'family', 'living'],
    [29, 21, 'family', 'kitchen'], [32, 25, 'kitchen', 'pantry'], [29, 29, 'family', 'pantry'],
    [7, 34, 'living', 'west-bedroom'], [13, 34, 'living', 'linen'], [32, 34, 'pantry', 'east-bedroom'],
    [42, 34, 'pantry', 'south-bedroom'], [9, 39, 'west-bedroom', 'linen'], [38, 40, 'east-bedroom', 'south-bedroom']],
  rooms: [
    ['arrival', [20, 2, 31, 13], [[24, 6, bench]]], ['reading', [33, 2, 46, 13], [[39, 7, table], [42, 10, bench]]],
    ['family', [16, 15, 28, 33], [[22, 20, table], [25, 26, bench]]], ['living', [2, 15, 14, 33], [[7, 20, table], [10, 27, bench]]],
    ['kitchen', [30, 15, 33, 24], [[32, 19, table]]], ['pantry', [30, 26, 46, 33], [[31, 29, chest], [40, 32, table]]],
    ['west-bedroom', [2, 35, 8, 44], [[5, 39, bed]]], ['linen', [10, 35, 15, 44], [[13, 40, chest]]],
    ['east-bedroom', [31, 35, 37, 44], [[34, 39, bed]]], ['south-bedroom', [39, 35, 46, 44], [[43, 39, bed]]],
  ],
  windows: [[22, 1, 'north'], [29, 1, 'north'], [38, 1, 'north'], [45, 1, 'north'], [47, 8, 'east'],
    [1, 17, 'west'], [1, 26, 'west'], [34, 20, 'east'], [6, 45, 'south'], [13, 45, 'south'], [34, 45, 'south'], [43, 45, 'south']],
  roofWings: [[[19, 0, 48, 14], 'step-front', 2], [[0, 14, 15, 34], 'long-gable', 1], [[16, 14, 34, 34], 'edge-rise', 1],
    [[0, 34, 16, 46], 'long-gable', 2], [[30, 34, 48, 46], 'double-hill', 2]],
  posts: [22, 29, 37, 45], interiorPiers: [[22, 5], [28, 5], [25, 8], [29, 11], [35, 5], [40, 5],
    [44, 7], [36, 10], [41, 12], [5, 17], [10, 17], [12, 20], [5, 23], [11, 23], [5, 28], [12, 29], [8, 31],
    [18, 17], [23, 17], [26, 19], [18, 23], [23, 23], [26, 24], [18, 29], [23, 29], [26, 31], [32, 17],
    [31, 22], [32, 27], [33, 32], [38, 32], [45, 32], [5, 36], [6, 42], [12, 37], [12, 42],
    [33, 37], [36, 42], [42, 37], [45, 41], [41, 43]],
};

const saffronwell = {
  title: 'Saffronwell Garden Hall House', size: 'large', biome: 'desert', index: 17, w: 43, d: 47,
  plan: 'A sheltered north room leads into a west-facing open court and a linked east service hall below shaded bedrooms.',
  detail: 'A deep west recess exposes a tall central court roof, and two east sleeping rooms are tucked below stepped terraces.',
  roof: 'courtyard', courtRoofMassing: 'ascending-terraces', courtyard: [16, 16, 23, 23],
  exteriorNotches: [[29, 0, 42, 10], [0, 19, 11, 29], [0, 34, 14, 46]],
  segments: [[2, 13, 40, 13], [18, 2, 18, 12], [13, 14, 13, 32], [26, 14, 26, 33], [27, 23, 40, 23],
    [2, 33, 40, 33], [23, 34, 23, 45], [24, 39, 40, 39]],
  entry: [13, 1, 'arrival'],
  doors: [[18, 7, 'arrival', 'study'], [15, 13, 'arrival', 'court'], [13, 17, 'court', 'west-living'],
    [26, 19, 'court', 'kitchen'], [33, 23, 'kitchen', 'service'], [26, 28, 'court', 'service'], [13, 32, 'court', 'west-passage'],
    [20, 33, 'court', 'west-bedroom'], [30, 33, 'service', 'east-bedroom'], [23, 37, 'west-bedroom', 'east-bedroom'],
    [32, 39, 'east-bedroom', 'south-bedroom']],
  rooms: [
    ['arrival', [2, 2, 17, 12], [[12, 6, bench]]], ['study', [19, 2, 27, 12], [[24, 7, table]]],
    ['court', [14, 14, 25, 32], [[15, 20, lantern], [21, 28, bench]]], ['west-living', [2, 14, 12, 18], [[7, 16, table]]],
    ['west-passage', [2, 31, 12, 32], [[7, 31, bench]]],
    ['kitchen', [27, 14, 40, 22], [[33, 18, table], [37, 19, chest]]], ['service', [27, 24, 40, 32], [[32, 28, table]]],
    ['west-bedroom', [16, 34, 22, 44], [[19, 39, bed]]], ['east-bedroom', [24, 34, 40, 38], [[29, 36, bed], [37, 36, chest]]],
    ['south-bedroom', [24, 40, 40, 44], [[33, 42, bed]]],
  ],
  windows: [[7, 1, 'north'], [16, 1, 'north'], [24, 1, 'north'], [1, 8, 'west'], [1, 16, 'west'],
    [41, 17, 'east'], [41, 28, 'east'], [41, 37, 'east'], [19, 45, 'south'], [28, 45, 'south'], [36, 45, 'south']],
  roofWings: [[[0, 0, 28, 13], 'step-front', 1], [[0, 13, 13, 18], 'edge-rise', 1], [[26, 12, 42, 33], 'long-gable', 2],
    [[15, 33, 42, 46], 'double-hill', 2]],
  posts: [7, 17, 24], interiorPiers: [[5, 5], [10, 4], [15, 5], [7, 10], [13, 10], [16, 10], [21, 4], [25, 5], [21, 10],
    [4, 15], [10, 15], [15, 15], [19, 15], [24, 15], [14, 23], [16, 25], [20, 26], [24, 25], [18, 30], [24, 30],
    [29, 16], [35, 16], [38, 17], [29, 21], [35, 21], [38, 21], [29, 25], [35, 25], [38, 27], [29, 30], [34, 30],
    [17, 36], [21, 37], [17, 42], [21, 43], [26, 36], [32, 37], [35, 35], [38, 37], [26, 42], [30, 42], [36, 42], [38, 43]],
};

const redcistern = {
  title: 'Redcistern Split Service House', size: 'large', biome: 'desert', index: 18, w: 55, d: 41,
  plan: 'A raised front gallery widens into a long household hall, with a narrow west chamber and three separate rear bedrooms.',
  detail: 'The east rear corner is deeply recessed while two west setbacks divide the terrace and tall south gables.',
  roof: 'hip', exteriorNotches: [[0, 0, 18, 7], [0, 15, 11, 25], [41, 27, 54, 40]],
  segments: [[2, 12, 52, 12], [33, 2, 33, 11], [17, 13, 17, 29], [34, 13, 34, 29],
    [35, 21, 52, 21], [2, 29, 40, 29], [16, 30, 16, 39], [28, 30, 28, 39]],
  entry: [25, 1, 'arrival'],
  doors: [[33, 6, 'arrival', 'study'], [25, 12, 'arrival', 'hall'], [17, 18, 'hall', 'west-living'],
    [34, 18, 'hall', 'kitchen'], [44, 21, 'kitchen', 'store'], [34, 25, 'hall', 'store'],
    [14, 29, 'west-living', 'west-bedroom'], [22, 29, 'hall', 'middle-bedroom'],
    [33, 29, 'hall', 'east-bedroom'], [16, 34, 'west-bedroom', 'middle-bedroom'], [28, 34, 'middle-bedroom', 'east-bedroom']],
  rooms: [
    ['arrival', [20, 2, 32, 11], [[24, 6, bench]]], ['study', [34, 2, 52, 11], [[43, 6, table], [48, 8, bench]]],
    ['hall', [18, 13, 33, 28], [[24, 18, table], [29, 23, bench]]], ['west-living', [13, 13, 16, 28], [[14, 21, bench]]],
    ['kitchen', [35, 13, 52, 20], [[43, 17, table]]], ['store', [35, 22, 52, 25], [[45, 23, chest]]],
    ['west-bedroom', [2, 30, 15, 38], [[8, 34, bed]]], ['middle-bedroom', [17, 30, 27, 38], [[22, 34, bed]]],
    ['east-bedroom', [29, 30, 39, 38], [[34, 34, bed], [37, 36, chest]]],
  ],
  windows: [[22, 1, 'north'], [30, 1, 'north'], [38, 1, 'north'], [46, 1, 'north'], [53, 9, 'east'],
    [12, 19, 'west'], [12, 23, 'west'], [53, 17, 'east'], [6, 39, 'south'], [23, 39, 'south'], [35, 39, 'south']],
  roofWings: [[[19, 0, 54, 12], 'step-front', 1], [[12, 13, 34, 29], 'long-gable', 2],
    [[0, 28, 16, 40], 'edge-rise', 2], [[16, 29, 40, 40], 'double-hill', 2]],
  posts: [22, 30, 38, 46], interiorPiers: [[22, 5], [28, 5], [30, 9], [23, 9], [35, 5], [41, 5], [46, 5],
    [50, 8], [37, 9], [44, 9], [6, 10], [12, 10], [16, 10], [7, 11], [14, 14], [15, 22], [14, 26],
    [20, 15], [25, 15], [30, 15], [21, 20], [27, 20], [31, 20], [21, 25], [26, 26], [31, 26],
    [37, 15], [42, 14], [47, 14], [50, 16], [37, 19], [46, 19], [50, 23], [39, 23],
    [5, 28], [9, 27], [5, 32], [10, 32], [13, 35], [5, 37], [10, 37], [19, 32], [25, 32], [19, 36], [25, 36],
    [31, 32], [36, 32], [38, 35], [32, 38], [37, 38]],
};

const mossdrift = {
  title: 'Mossdrift Forked Hearth House', size: 'large', biome: 'enchanted-forest', index: 11, w: 49, d: 46,
  plan: 'A tall forest entry reaches a central hearth with a left study and right kitchen, then separates into two rear family corridors.',
  detail: 'Two deep east setbacks turn the timber wall toward a west tree bay and leave a high sleeping-room spine.',
  roof: 'butterfly', exteriorNotches: [[35, 0, 48, 8], [0, 18, 14, 26], [32, 30, 48, 45]],
  segments: [[2, 12, 46, 12], [23, 2, 23, 11], [18, 13, 18, 29], [31, 13, 31, 29], [32, 22, 46, 22],
    [2, 29, 46, 29], [14, 30, 14, 44], [22, 35, 31, 35], [21, 30, 21, 44]],
  entry: [15, 1, 'arrival'],
  doors: [[23, 6, 'arrival', 'reading'], [17, 12, 'arrival', 'living'], [27, 12, 'reading', 'hearth'],
    [18, 16, 'living', 'hearth'], [31, 17, 'hearth', 'kitchen'], [39, 22, 'kitchen', 'service'],
    [31, 26, 'hearth', 'service'], [18, 28, 'hearth', 'west-passage'], [10, 29, 'west-passage', 'west-bedroom'], [19, 29, 'hearth', 'middle-bedroom'],
    [25, 29, 'hearth', 'rear-hall'], [14, 35, 'west-bedroom', 'middle-bedroom'],
    [21, 38, 'middle-bedroom', 'east-bedroom'], [25, 35, 'rear-hall', 'east-bedroom']],
  rooms: [
    ['arrival', [2, 2, 22, 11], [[14, 6, bench], [8, 8, table]]], ['reading', [24, 2, 33, 11], [[29, 6, table]]],
    ['living', [2, 13, 17, 17], [[9, 15, table]]],
    ['west-passage', [2, 27, 17, 28], [[16, 27, bench]]], ['hearth', [19, 13, 30, 28], [[24, 19, table], [26, 25, bench]]],
    ['kitchen', [32, 13, 46, 21], [[38, 17, table]]], ['service', [32, 23, 46, 28], [[39, 25, chest]]],
    ['west-bedroom', [2, 30, 13, 43], [[8, 35, bed]]], ['middle-bedroom', [15, 30, 20, 43], [[17, 38, bed]]],
    ['rear-hall', [22, 30, 30, 34], [[26, 32, bench]]], ['east-bedroom', [22, 36, 30, 43], [[26, 39, bed]]],
  ],
  windows: [[6, 1, 'north'], [12, 1, 'north'], [20, 1, 'north'], [30, 1, 'north'], [1, 15, 'west'],
    [47, 16, 'east'], [47, 25, 'east'], [31, 34, 'east'], [7, 44, 'south'], [17, 44, 'south'], [26, 44, 'south']],
  roofWings: [[[0, 0, 34, 12], 'long-gable', 2], [[15, 13, 31, 29], 'edge-rise', 2], [[31, 10, 48, 29], 'long-gable', 2],
    [[0, 29, 14, 45], 'double-hill', 2], [[14, 29, 31, 45], 'long-gable', 1]],
  posts: [6, 12, 20, 30], interiorPiers: [[5, 5], [10, 5], [16, 5], [20, 6], [6, 9], [13, 9], [19, 9],
    [26, 5], [31, 5], [27, 9], [32, 9], [5, 15], [11, 14], [15, 15], [16, 20], [16, 25], [13, 28],
    [21, 15], [25, 15], [28, 17], [21, 20], [27, 21], [23, 24], [28, 26], [21, 27], [34, 15], [39, 15], [44, 16],
    [34, 19], [41, 19], [44, 24], [34, 25], [40, 27], [6, 33], [11, 33], [5, 38], [10, 39], [7, 42], [11, 42],
    [17, 33], [18, 40], [17, 43], [24, 32], [28, 32], [24, 37], [28, 38], [24, 42], [28, 42]],
};

const elderweft = {
  title: 'Elderweft North Gallery House', size: 'large', biome: 'enchanted-forest', index: 12, w: 54, d: 40,
  plan: 'An offset entry opens into a wide household gallery that turns past a garden recess toward three private family rooms.',
  detail: 'A low wide gallery roof and deep rear garden notch frame repeated high timber eaves in the side wings.',
  roof: 'hip', exteriorNotches: [[0, 0, 12, 8], [39, 15, 53, 28], [15, 27, 29, 39]],
  segments: [[2, 11, 51, 11], [28, 2, 28, 10], [14, 12, 14, 26], [31, 12, 31, 26], [32, 22, 38, 22],
    [2, 26, 38, 26], [8, 27, 8, 38], [36, 27, 36, 38]],
  entry: [21, 1, 'arrival'],
  doors: [[28, 6, 'arrival', 'study'], [20, 11, 'arrival', 'gallery'], [14, 16, 'gallery', 'living'],
    [31, 16, 'gallery', 'kitchen'], [35, 22, 'kitchen', 'pantry'], [31, 24, 'gallery', 'pantry'],
    [6, 26, 'living', 'west-bedroom'], [11, 26, 'living', 'linen'], [32, 26, 'pantry', 'middle-bedroom'],
    [37, 26, 'pantry', 'east-bedroom'], [8, 31, 'west-bedroom', 'linen'], [36, 32, 'middle-bedroom', 'east-bedroom']],
  rooms: [
    ['arrival', [14, 2, 27, 10], [[20, 6, bench]]], ['study', [29, 2, 51, 10], [[39, 6, table], [45, 8, bench]]],
    ['gallery', [15, 12, 30, 25], [[23, 16, table], [24, 21, bench]]], ['living', [2, 12, 13, 25], [[8, 16, table], [9, 22, bench]]],
    ['kitchen', [32, 12, 37, 21], [[35, 16, table]]], ['pantry', [32, 23, 37, 25], [[33, 24, chest]]],
    ['west-bedroom', [2, 27, 7, 37], [[5, 32, bed]]], ['linen', [9, 27, 13, 37], [[11, 32, chest]]],
    ['middle-bedroom', [31, 27, 35, 37], [[33, 32, bed]]], ['east-bedroom', [37, 27, 51, 37], [[43, 33, bed], [46, 34, bench]]],
  ],
  windows: [[16, 1, 'north'], [25, 1, 'north'], [34, 1, 'north'], [43, 1, 'north'], [51, 1, 'north'],
    [1, 15, 'west'], [1, 21, 'west'], [38, 18, 'east'], [52, 7, 'east'], [5, 38, 'south'], [11, 38, 'south'],
    [33, 38, 'south'], [44, 38, 'south']],
  roofWings: [[[13, 0, 53, 11], 'long-gable', 2], [[0, 12, 14, 27], 'edge-rise', 1],
    [[0, 26, 14, 39], 'double-hill', 2], [[30, 26, 53, 39], 'long-gable', 2]],
  posts: [16, 25, 35, 45], interiorPiers: [[16, 5], [22, 5], [25, 8], [18, 8], [31, 5], [36, 5], [42, 5], [47, 5], [49, 8],
    [32, 8], [38, 8], [4, 14], [9, 14], [11, 17], [5, 19], [11, 21], [5, 23], [11, 24], [18, 14], [23, 13], [28, 14],
    [18, 18], [26, 18], [20, 22], [27, 22], [17, 24], [24, 24], [34, 14], [36, 18], [33, 20], [42, 12], [47, 12],
    [49, 10], [4, 30], [6, 35], [11, 29], [11, 35], [33, 29], [33, 35], [39, 31], [44, 31], [49, 31], [39, 35], [44, 35], [49, 35]],
};

const wildplum = {
  title: 'Wildplum Stepped Woodland House', size: 'large', biome: 'enchanted-forest', index: 15, w: 45, d: 48,
  plan: 'A wide timber entrance leads into a long gallery, with separate living and cooking wings and deep sheltered rear rooms.',
  detail: 'The north and south setbacks split the stepped gables and leave an east glade beside the central passage.',
  roof: 'sawtooth', exteriorNotches: [[0, 0, 13, 12], [31, 16, 44, 27], [0, 34, 19, 47]],
  segments: [[2, 14, 29, 14], [27, 2, 27, 13], [16, 15, 16, 33], [29, 15, 29, 33],
    [17, 24, 28, 24], [2, 33, 42, 33], [29, 34, 29, 46], [30, 39, 42, 39]],
  entry: [20, 1, 'arrival'],
  doors: [[27, 7, 'arrival', 'reading'], [21, 14, 'arrival', 'gallery'], [16, 19, 'gallery', 'living'],
    [29, 30, 'dining', 'kitchen'], [23, 24, 'gallery', 'dining'], [16, 28, 'living', 'dining'],
    [24, 33, 'dining', 'west-bedroom'], [33, 33, 'kitchen', 'east-bedroom'],
    [29, 37, 'west-bedroom', 'east-bedroom'], [35, 39, 'east-bedroom', 'south-bedroom']],
  rooms: [
    ['arrival', [15, 2, 26, 13], [[20, 6, bench]]], ['reading', [28, 2, 42, 13], [[34, 6, table], [39, 10, bench]]],
    ['gallery', [17, 15, 28, 23], [[22, 19, table], [26, 21, bench]]], ['living', [2, 15, 15, 32], [[8, 20, table], [10, 26, bench]]],
    ['kitchen', [30, 28, 42, 32], [[33, 30, table], [38, 29, chest]]], ['dining', [17, 25, 28, 32], [[23, 29, table]]],
    ['west-bedroom', [21, 34, 28, 45], [[25, 39, bed]]], ['east-bedroom', [30, 34, 42, 38], [[35, 36, bed]]],
    ['south-bedroom', [30, 40, 42, 45], [[36, 43, bed], [39, 43, chest]]],
  ],
  windows: [[17, 1, 'north'], [24, 1, 'north'], [32, 1, 'north'], [40, 1, 'north'], [43, 7, 'east'], [1, 18, 'west'],
    [1, 25, 'west'], [30, 20, 'east'], [30, 25, 'east'], [43, 31, 'east'], [24, 46, 'south'], [36, 46, 'south']],
  roofWings: [[[14, 0, 44, 14], 'long-gable', 2], [[0, 14, 16, 33], 'edge-rise', 1],
    [[17, 14, 30, 33], 'long-gable', 2], [[20, 33, 29, 47], 'long-gable', 1], [[29, 33, 44, 47], 'double-hill', 2]],
  posts: [17, 25, 32, 40], interiorPiers: [[17, 5], [22, 5], [24, 9], [19, 11], [30, 5], [35, 5], [39, 5], [31, 10],
    [36, 10], [41, 11], [5, 17], [10, 17], [13, 18], [5, 23], [12, 23], [9, 25], [5, 28], [12, 29], [7, 31], [19, 17],
    [24, 17], [27, 18], [19, 22], [24, 22], [20, 26], [25, 26], [19, 30], [26, 31], [33, 29], [39, 31],
    [23, 36], [26, 36], [23, 41], [26, 43], [32, 36], [39, 36], [40, 37], [32, 42], [35, 41], [41, 42], [33, 45], [39, 45]],
};

export function buildDunewillowHouse() { return buildFurnishedDwelling(dunewillow); }
export function buildSandvaultHouse() { return buildFurnishedDwelling(sandvault); }
export function buildOchrelandHouse() { return buildFurnishedDwelling(ochreland); }
export function buildSaltlindenHouse() { return buildFurnishedDwelling(saltlinden); }
export function buildSaffronwellHouse() { return buildFurnishedDwelling(saffronwell); }
export function buildRedcisternHouse() { return buildFurnishedDwelling(redcistern); }
export function buildMossdriftHouse() { return buildFurnishedDwelling(mossdrift); }
export function buildElderweftHouse() { return buildFurnishedDwelling(elderweft); }
export function buildWildplumHouse() { return buildFurnishedDwelling(wildplum); }

export function buildLargeDesertWoodlandHouseOverlays() {
  return [dunewillow, sandvault, ochreland, saltlinden, saffronwell, redcistern, mossdrift, elderweft, wildplum]
    .map(buildFurnishedDwelling).map(buildHearthsDoorSuccessor);
}
