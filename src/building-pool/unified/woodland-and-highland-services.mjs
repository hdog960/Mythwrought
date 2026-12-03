import { buildService } from './ridge-and-water-services.mjs';

const stone = 'live:stone';
const timber = 'live:wood';
const bench = 'pack4:058';
const table = 'pack4:059';
const crate = 'pack4:057';
const barrel = 'pack4:056';
const lantern = 'pack4:035';

const mossbasin = {
  kind: 'bathhouse', biome: 'enchanted-forest', size: 'large', index: 2,
  title: 'Mossbasin Cross-Gallery Baths', footprint: [45, 13, 36],
  program: 'Entry and changing rooms open onto a transverse timber gallery. Opposed plunge halls meet a separate warm chamber and a garden terrace.',
  walls: timber, cover: timber,
  wings: [
    { name: 'high entry wing', bounds: [25, 1, 41, 12], ridge: 'z', eave: 7 },
    { name: 'cross gallery', bounds: [15, 10, 34, 22], ridge: 'x', eave: 6 },
    { name: 'western plunge hall', bounds: [2, 14, 16, 28], ridge: 'z', eave: 6 },
    { name: 'eastern therapy wing', bounds: [33, 18, 42, 28], ridge: 'x', eave: 5 },
    { name: 'heated rear chamber', bounds: [17, 21, 32, 32], ridge: 'z', eave: 6 },
  ],
  uncovered: [{ name: 'arrival apron', bounds: [27, 0, 34, 0] },
    { name: 'east herb garden terrace', bounds: [34, 29, 42, 34] }],
  segments: [[34, 2, 34, 11], [25, 11, 33, 11], [15, 14, 15, 22],
    [33, 18, 33, 22], [17, 22, 32, 22]],
  doors: [
    ['outside', 'reception', 30, 1, 0], ['reception', 'changing', 34, 6, 1],
    ['reception', 'gallery', 30, 11, 0], ['gallery', 'west-bath', 15, 18, 1],
    ['gallery', 'east-bath', 33, 20, 1], ['gallery', 'warm-room', 25, 22, 0],
    ['east-bath', 'garden', 38, 28, 0],
  ],
  rooms: [
    ['reception', 26, 2, 33, 10], ['changing', 35, 2, 40, 11], ['gallery', 16, 11, 32, 21],
    ['west-bath', 3, 15, 14, 27], ['east-bath', 34, 19, 41, 27],
    ['warm-room', 18, 23, 31, 31], ['garden', 34, 29, 42, 34],
  ],
  windows: [[27, 1, 'north'], [38, 1, 'north'], [41, 6, 'east'], [19, 10, 'north'],
    [2, 18, 'west'], [2, 24, 'west'], [7, 28, 'south'], [42, 22, 'east'],
    [42, 25, 'east'], [20, 32, 'south'], [28, 32, 'south']],
  posts: [[28, 4], [31, 7], [37, 6], [39, 9], [18, 14], [22, 15], [27, 17], [30, 15],
    [20, 20], [30, 20], [5, 17], [10, 17], [5, 24], [6, 21], [12, 25],
    [36, 21], [39, 23], [35, 25], [20, 26], [25, 27], [29, 26], [24, 30]],
  fixtures: [[29, 6, bench, 'arrival seat'], [38, 4, crate, 'changing linen chest'],
    [24, 16, lantern, 'gallery lamp'], [7, 17, bench, 'west pool bench'],
    [36, 24, bench, 'therapy bench'], [27, 28, table, 'warm drink table'],
    [39, 31, bench, 'garden seat']],
  basins: [[7, 20, 11, 24, 9], [37, 24, 40, 26, 38]],
};

const palecreel = {
  kind: 'fishing-lodge', biome: 'enchanted-forest', size: 'large', index: 2,
  title: 'Palecreel Twin Landing Lodge', footprint: [44, 13, 35],
  program: 'The lodge sorts incoming catch through an offset office, north cold store and deep south workhouse before dispatch from two landing fingers.',
  walls: timber, cover: timber,
  wings: [
    { name: 'northwest office', bounds: [4, 1, 18, 13], ridge: 'x', eave: 5 },
    { name: 'central sorting shed', bounds: [12, 10, 31, 22], ridge: 'z', eave: 6 },
    { name: 'northeast cold store', bounds: [25, 5, 41, 16], ridge: 'x', eave: 5 },
    { name: 'southwest mending shed', bounds: [3, 17, 18, 30], ridge: 'z', eave: 7 },
    { name: 'south dispatch shed', bounds: [24, 21, 35, 29], ridge: 'z', eave: 6 },
  ],
  uncovered: [{ name: 'arrival apron', bounds: [9, 0, 14, 0] },
    { name: 'west boardwalk', bounds: [5, 31, 17, 33] }, { name: 'east boardwalk', bounds: [24, 30, 35, 33] }],
  segments: [[12, 10, 12, 13], [25, 10, 25, 16], [16, 17, 16, 22], [24, 22, 31, 22]],
  doors: [
    ['outside', 'office', 11, 1, 0], ['office', 'sorting', 12, 11, 1],
    ['sorting', 'cold-store', 25, 13, 1], ['sorting', 'mending', 16, 20, 1],
    ['sorting', 'dispatch', 27, 22, 0], ['mending', 'west-boardwalk', 10, 30, 0],
    ['dispatch', 'east-boardwalk', 29, 29, 0],
  ],
  rooms: [
    ['office', 5, 2, 17, 12], ['sorting', 13, 11, 30, 21], ['cold-store', 26, 6, 40, 15],
    ['mending', 4, 18, 15, 29], ['dispatch', 25, 23, 34, 28],
    ['west-boardwalk', 5, 31, 17, 33], ['east-boardwalk', 24, 30, 35, 33],
  ],
  windows: [[7, 1, 'north'], [15, 1, 'north'], [4, 6, 'west'], [18, 7, 'east'],
    [28, 5, 'north'], [36, 5, 'north'], [41, 10, 'east'], [3, 21, 'west'],
    [3, 26, 'west'], [15, 30, 'south'], [35, 25, 'east'], [32, 29, 'south']],
  posts: [[7, 5], [12, 6], [16, 7], [16, 14], [21, 14], [23, 18], [27, 19],
    [30, 8], [34, 11], [38, 10], [38, 13], [6, 21], [11, 21], [7, 26], [13, 26],
    [27, 25], [32, 25]],
  fixtures: [[9, 6, table, 'office ledger table'], [15, 5, bench, 'arrival bench'],
    [20, 16, table, 'sorting table'], [28, 17, barrel, 'sorting barrel'],
    [32, 8, crate, 'cool room box'], [36, 12, barrel, 'cool room barrel'],
    [9, 23, table, 'net stretching table'], [13, 24, bench, 'net mending bench'],
    [28, 26, crate, 'dispatch crate'], [33, 26, table, 'dispatch ledger'],
    [13, 32, barrel, 'west slip barrel'], [31, 32, barrel, 'east slip barrel']],
};

const cliffnet = {
  kind: 'fishing-lodge', biome: 'mountain', size: 'medium', index: 2,
  title: 'Cliffnet Icewater Lodge', footprint: [38, 13, 31],
  program: 'A sheltered packing office leads downhill from the road terrace to a net store, a cold holding wing and a braced loading platform.',
  walls: stone, cover: timber,
  wings: [
    { name: 'road office', bounds: [16, 1, 30, 13], ridge: 'z', eave: 5 },
    { name: 'packing hall', bounds: [7, 9, 24, 21], ridge: 'x', eave: 7 },
    { name: 'west net store', bounds: [1, 13, 11, 25], ridge: 'z', eave: 6 },
    { name: 'stepped east cold store', bounds: [22, 17, 36, 28], ridge: 'x', eave: 5 },
  ],
  uncovered: [{ name: 'road apron', bounds: [20, 0, 26, 0] },
    { name: 'south packing platform', bounds: [12, 22, 21, 28] }, { name: 'platform lip', bounds: [13, 29, 20, 29] }],
  segments: [[17, 9, 17, 13], [10, 13, 10, 21], [22, 17, 22, 21]],
  doors: [
    ['outside', 'office', 23, 1, 0], ['office', 'packing', 17, 11, 1],
    ['packing', 'net-room', 10, 16, 1], ['packing', 'cold-room', 22, 19, 1],
    ['packing', 'platform', 17, 21, 0],
  ],
  rooms: [
    ['office', 18, 2, 29, 12], ['packing', 11, 10, 21, 20], ['net-room', 2, 14, 9, 24],
    ['cold-room', 23, 18, 35, 27], ['platform', 12, 22, 21, 29],
  ],
  windows: [[18, 1, 'north'], [27, 1, 'north'], [30, 6, 'east'], [30, 10, 'east'],
    [10, 9, 'north'], [1, 17, 'west'], [1, 22, 'west'], [7, 25, 'south'],
    [31, 17, 'north'], [36, 22, 'east'], [26, 28, 'south'], [33, 28, 'south']],
  posts: [[20, 5], [26, 5], [26, 9], [11, 12], [15, 14], [19, 16], [14, 18],
    [5, 16], [6, 21], [25, 21], [29, 20], [33, 22], [28, 25], [33, 25]],
  fixtures: [[23, 5, table, 'weighing and packing ledger'], [28, 10, bench, 'driver waiting bench'],
    [16, 16, table, 'packing table'], [12, 19, crate, 'dry packaging'],
    [5, 18, table, 'net repairs'], [5, 23, barrel, 'net store barrel'],
    [27, 20, crate, 'chilled catch crate'], [31, 24, barrel, 'cold room barrel'],
    [16, 26, crate, 'staged load bin']],
};

const highfetter = {
  kind: 'stable', biome: 'mountain', size: 'large', index: 1,
  title: 'Highfetter Two-Aisle Stable', footprint: [43, 13, 35],
  program: 'A high entry windbreak leads to two linked stall aisles, a separate wash wing, and a rear open exercise deck beside the tack bay.',
  walls: stone, cover: timber,
  wings: [
    { name: 'windbreak entry', bounds: [14, 1, 31, 12], ridge: 'z', eave: 7 },
    { name: 'west stall shed', bounds: [2, 8, 18, 23], ridge: 'x', eave: 5 },
    { name: 'east stall shed', bounds: [29, 8, 41, 23], ridge: 'z', eave: 5 },
    { name: 'central aisle', bounds: [16, 10, 32, 19], ridge: 'x', eave: 6 },
    { name: 'rear tack house', bounds: [13, 18, 25, 32], ridge: 'z', eave: 6 },
    { name: 'east wash room', bounds: [29, 22, 40, 31], ridge: 'x', eave: 5 },
  ],
  uncovered: [{ name: 'arrival apron', bounds: [20, 0, 27, 0] },
    { name: 'exercise deck', bounds: [26, 24, 28, 32] }, { name: 'rear yard', bounds: [26, 33, 39, 33] }],
  segments: [[14, 8, 14, 12], [29, 9, 29, 19], [2, 14, 17, 14], [9, 15, 9, 23],
    [30, 15, 40, 15], [35, 16, 35, 22], [16, 19, 25, 19], [29, 23, 40, 23]],
  doors: [
    ['outside', 'arrival', 23, 1, 0], ['arrival', 'west-aisle', 14, 10, 1],
    ['arrival', 'east-aisle', 29, 12, 1], ['west-aisle', 'west-short-stall', 6, 14, 0],
    ['west-aisle', 'west-long-stall', 12, 14, 0], ['east-aisle', 'east-inboard-stall', 32, 15, 0],
    ['east-aisle', 'east-outboard-stall', 38, 15, 0], ['east-outboard-stall', 'wash', 38, 23, 0],
    ['arrival', 'tack', 21, 19, 0], ['tack', 'exercise', 25, 26, 1],
    ['exercise', 'wash', 29, 28, 1],
  ],
  rooms: [
    ['arrival', 15, 2, 28, 18], ['west-aisle', 3, 9, 13, 13], ['east-aisle', 30, 9, 40, 14],
    ['west-short-stall', 3, 15, 8, 22], ['west-long-stall', 10, 15, 17, 22],
    ['east-inboard-stall', 30, 16, 34, 22], ['east-outboard-stall', 36, 16, 40, 22],
    ['tack', 14, 20, 24, 31], ['wash', 30, 24, 39, 30], ['exercise', 26, 24, 39, 33],
  ],
  windows: [[17, 1, 'north'], [27, 1, 'north'], [2, 11, 'west'], [2, 18, 'west'],
    [6, 23, 'south'], [37, 8, 'north'], [41, 12, 'east'], [41, 19, 'east'],
    [40, 27, 'east'], [35, 31, 'south'], [18, 32, 'south'], [22, 32, 'south']],
  posts: [[17, 5], [22, 5], [27, 6], [21, 8], [18, 13], [22, 15], [25, 17], [6, 11], [10, 11], [5, 18],
    [12, 18], [15, 20], [34, 11], [38, 11], [33, 18], [37, 18], [38, 21],
    [17, 24], [21, 24], [18, 28], [22, 29], [32, 26], [35, 27], [37, 29]],
  fixtures: [[23, 5, bench, 'groom waiting bench'], [5, 20, stone, 'west short stall trough'],
    [13, 17, stone, 'west long stall trough'], [32, 18, stone, 'east inboard trough'],
    [39, 19, stone, 'east outboard trough'], [33, 24, table, 'wash preparation table'],
    [36, 28, barrel, 'wash barrel'], [20, 26, crate, 'tack crate'],
    [16, 27, bench, 'saddle bench']],
};

const greenhalter = {
  kind: 'stable', biome: 'temperate', size: 'large', index: 1,
  title: 'Greenhalter Three-Court Stable', footprint: [45, 13, 35],
  program: 'An east check-in hall leads to two separate stall wings, a sheltered feed room and an uncovered rear yard with three distinct work areas.',
  walls: timber, cover: timber,
  wings: [
    { name: 'east check-in', bounds: [24, 1, 41, 14], ridge: 'z', eave: 6 },
    { name: 'diagonal cross hall', bounds: [13, 10, 30, 20], ridge: 'x', eave: 6 },
    { name: 'west stall wing', bounds: [2, 13, 17, 24], ridge: 'z', eave: 5 },
    { name: 'south stall wing', bounds: [12, 19, 23, 31], ridge: 'z', eave: 6 },
    { name: 'east feed room', bounds: [29, 14, 41, 23], ridge: 'x', eave: 5 },
  ],
  uncovered: [{ name: 'entry apron', bounds: [29, 0, 36, 0] },
    { name: 'central outdoor yard', bounds: [24, 21, 28, 31] },
    { name: 'east grooming court', bounds: [29, 24, 39, 30] },
    { name: 'south exercising strip', bounds: [16, 32, 38, 33] }],
  segments: [[26, 10, 26, 14], [14, 13, 14, 20], [13, 20, 23, 20],
    [29, 14, 29, 20], [7, 15, 7, 23], [18, 22, 18, 30]],
  doors: [
    ['outside', 'check-in', 33, 1, 0], ['check-in', 'cross-hall', 26, 12, 1],
    ['cross-hall', 'west-long-stall', 14, 17, 1], ['west-long-stall', 'west-short-stall', 7, 20, 1],
    ['cross-hall', 'south-inboard-stall', 16, 20, 0], ['south-inboard-stall', 'south-outboard-stall', 18, 25, 1],
    ['cross-hall', 'feed', 29, 17, 1], ['feed', 'groom-yard', 35, 23, 0],
    ['south-outboard-stall', 'groom-yard', 23, 26, 1],
  ],
  rooms: [
    ['check-in', 27, 2, 40, 13], ['cross-hall', 15, 11, 28, 19],
    ['west-long-stall', 8, 14, 13, 23], ['west-short-stall', 3, 14, 6, 23],
    ['south-inboard-stall', 13, 21, 17, 30], ['south-outboard-stall', 19, 21, 22, 30],
    ['feed', 30, 15, 40, 22], ['groom-yard', 16, 21, 39, 33],
  ],
  windows: [[27, 1, 'north'], [38, 1, 'north'], [41, 6, 'east'], [41, 16, 'east'],
    [16, 10, 'north'], [2, 17, 'west'], [2, 21, 'west'], [7, 24, 'south'],
    [12, 27, 'west'], [15, 31, 'south'], [21, 31, 'south'], [39, 23, 'south']],
  posts: [[27, 6], [32, 6], [36, 7], [38, 11], [16, 14], [21, 15], [24, 17],
    [5, 17], [10, 16], [5, 22], [11, 21], [15, 23], [15, 28], [20, 23],
    [20, 28], [33, 17], [37, 18], [39, 20]],
  fixtures: [[32, 4, bench, 'check-in seat'], [34, 8, table, 'stable ledger'],
    [20, 17, lantern, 'cross hall lantern'], [10, 19, stone, 'west long stall trough'],
    [5, 19, stone, 'west short stall trough'], [16, 27, stone, 'south inboard trough'],
    [21, 26, stone, 'south outboard trough'], [35, 20, crate, 'grain bin'],
    [39, 17, barrel, 'feed barrel'], [33, 27, table, 'grooming station']],
};

export function buildMossbasinBaths() { return buildService(mossbasin).original; }
export function buildPalecreelLodge() { return buildService(palecreel).original; }
export function buildCliffnetLodge() { return buildService(cliffnet).original; }
export function buildHighfetterStable() { return buildService(highfetter).original; }
export function buildGreenhalterStable() { return buildService(greenhalter).original; }

export function buildWoodlandAndHighlandOverlays() {
  return [mossbasin, palecreel, cliffnet, highfetter, greenhalter].map(buildService);
}
