import { buildTradePlan } from './workshops-and-markets.mjs';

const counter = 'pack5:086';
const display = 'pack5:087';
const table = 'pack4:059';
const bench = 'pack4:058';
const crate = 'pack4:057';

function buildMarket(spec) {
  const { width, depth, entrance: [x, z], spaces, links, ...plan } = spec;
  return buildTradePlan({
    ...plan, category: 'market-square', extents: { x: width, y: 13, z: depth },
    entry: [[x, z], [x + 1, z]],
    rooms: spaces.map(([name, use, bounds, target]) => [name, [use], bounds, target]),
    links: [['exterior', 'public-circulation', 'north paired gates'],
      ...links.map(([from, to]) => [from, to, 'market passage'])],
  });
}

const sunbarter = {
  biome: 'desert', size: 'large', variation: 3, title: 'Sunbarter Caravan Bazaar',
  width: 45, depth: 39, entrance: [13, 1],
  parts: [[5, 1, 23, 14], [11, 11, 34, 27], [2, 15, 15, 30], [28, 12, 43, 26], [16, 25, 32, 37]],
  partitions: [['z', 14, 11, 23, [15, 16]], ['x', 14, 15, 27, [19, 20]],
    ['x', 30, 12, 26, [17, 18]], ['z', 27, 16, 32, [21, 22, 27, 28]]],
  posts: [[9, 5], [13, 7], [17, 6], [20, 9], [14, 12], [19, 11], [22, 12],
    [15, 17], [16, 22], [23, 24], [26, 23], [28, 16], [28, 21],
    [5, 18], [8, 21], [10, 17], [9, 27], [12, 25], [5, 26],
    [33, 15], [38, 15], [40, 19], [35, 19], [35, 23], [39, 23],
    [19, 30], [24, 30], [29, 31], [21, 34], [27, 35]],
  fixtures: [[8, 6, 'entry information counter', counter], [11, 8, 'entry bench', bench],
    [17, 8, 'shade display', display], [12, 18, 'western stall counter', counter], [6, 22, 'dried produce display', display],
    [8, 27, 'western packing bench', bench], [32, 16, 'eastern stall counter', counter], [37, 19, 'eastern vendor display', display],
    [39, 21, 'eastern vendor display', display], [24, 25, 'court meeting table', table],
    [23, 31, 'rear loading counter', counter], [28, 34, 'rear dispatch crate', crate]],
  decor: [[7, 4], [12, 11], [19, 8], [18, 16], [22, 20], [25, 21], [5, 24], [34, 21], [21, 32], [29, 33]],
  spaces: [['North caravan gates', 'public-circulation', [6, 2, 22, 13], [14, 9]],
    ['Open caravan square', 'square', [15, 15, 29, 26], [20, 21]],
    ['Western shaded stalls', 'vendor-stalls', [3, 16, 13, 29], [8, 24]],
    ['Eastern shaded stalls', 'east-stalls', [31, 13, 42, 25], [37, 22]],
    ['Southern loading pavilion', 'stock', [17, 28, 31, 36], [26, 32]]],
  links: [['public-circulation', 'square'], ['square', 'vendor-stalls'], ['square', 'east-stalls'], ['square', 'stock']],
  courtyard: [18, 16, 26, 21],
  signature: 'A wide sunlit square is sheltered by long arcade stalls, a short gate building and a raised roof above the rear loading pavilion.',
  ridges: [[5, 1, 23, 14, 'x', 2, 3], [2, 15, 15, 30, 'z', 2, 3], [30, 12, 43, 26, 'x', 2, 3],
    [16, 27, 32, 37, 'z', 2, 2]],
};

const cinnabar = {
  biome: 'desert', size: 'medium', variation: 4, title: 'Cinnabar Split Yard Exchange',
  width: 38, depth: 34, entrance: [27, 1],
  parts: [[21, 1, 36, 14], [7, 10, 28, 24], [1, 15, 12, 29], [17, 22, 34, 32]],
  partitions: [['x', 22, 10, 14, [11, 12]], ['x', 11, 15, 24, [18, 19]], ['z', 24, 17, 28, [20, 21]]],
  posts: [[24, 5], [28, 6], [32, 7], [30, 11], [15, 12], [20, 12], [25, 15], [25, 20],
    [15, 19], [18, 20], [21, 17], [5, 17], [6, 21], [9, 24], [6, 26],
    [20, 27], [24, 28], [28, 27], [31, 26], [30, 29]],
  fixtures: [[24, 6, 'entry counter', counter], [32, 8, 'welcome seating', bench],
    [19, 17, 'market notice table', table], [5, 19, 'spice counter', counter], [8, 24, 'spice and oil display', display],
    [22, 27, 'south service counter', counter], [31, 27, 'produce display', display], [27, 30, 'dispatch chest', crate]],
  decor: [[24, 3], [33, 11], [13, 13], [19, 14], [24, 19], [5, 24], [24, 27], [32, 29]],
  spaces: [['Off-center arrival arcade', 'public-circulation', [23, 2, 35, 13], [28, 8]],
    ['Low red court', 'square', [12, 11, 27, 23], [18, 18]],
    ['West spice stalls', 'vendor-stalls', [2, 16, 10, 28], [7, 23]],
    ['Rear produce hall', 'produce-hall', [18, 25, 33, 31], [27, 28]]],
  links: [['public-circulation', 'square'], ['square', 'vendor-stalls'], ['square', 'produce-hall']],
  courtyard: [14, 13, 22, 16],
  signature: 'A low broad court unites three covered wings at different offsets, including a long western spice stall and rear produce hall.',
  ridges: [[21, 1, 36, 14, 'x', 2, 3], [1, 15, 12, 29, 'z', 2, 3], [17, 24, 34, 32, 'x', 2, 3]],
};

const whitehorn = {
  biome: 'snow', size: 'large', variation: 2, title: 'Whitehorn Twin Stall Exchange',
  width: 45, depth: 38, entrance: [17, 1],
  parts: [[8, 1, 28, 14], [12, 10, 34, 26], [2, 14, 15, 30], [31, 16, 43, 31], [16, 24, 30, 36]],
  partitions: [['z', 14, 12, 28, [17, 18]], ['x', 14, 14, 26, [19, 20]],
    ['x', 32, 16, 26, [20, 21]], ['z', 26, 16, 30, [21, 22, 26, 27]]],
  posts: [[11, 5], [15, 6], [19, 7], [24, 7], [24, 11], [13, 11], [18, 12],
    [17, 16], [18, 20], [21, 23], [25, 24], [28, 17], [29, 20],
    [6, 17], [10, 17], [8, 21], [11, 24], [6, 24], [9, 27],
    [36, 19], [39, 21], [36, 24], [40, 26], [37, 28], [20, 30], [24, 29], [27, 31], [21, 34], [27, 34]],
  fixtures: [[13, 5, 'winter service counter', counter], [23, 7, 'warming bench', bench],
    [16, 20, 'central craft display', display], [27, 20, 'court stall table', table],
    [5, 19, 'western stall counter', counter], [10, 21, 'winter vegetable display', display], [6, 27, 'warm bench', bench],
    [35, 20, 'eastern stall counter', counter], [40, 23, 'eastern stall display', display],
    [36, 28, 'covered waiting bench', bench], [22, 31, 'warehouse work table', table], [28, 33, 'stock crate', crate]],
  decor: [[10, 4], [21, 10], [17, 18], [20, 18], [26, 21], [29, 23], [5, 22], [35, 23], [38, 28], [23, 34]],
  spaces: [['North warming arcade', 'public-circulation', [9, 2, 27, 13], [17, 9]],
    ['Central winter square', 'square', [15, 15, 31, 25], [23, 20]],
    ['West winter stalls', 'vendor-stalls', [3, 15, 13, 29], [7, 23]],
    ['East winter stalls', 'east-stalls', [33, 17, 42, 30], [37, 23]],
    ['South covered stock room', 'stockroom', [17, 27, 29, 35], [25, 31]]],
  links: [['public-circulation', 'square'], ['square', 'vendor-stalls'], ['square', 'east-stalls'], ['square', 'stockroom']],
  courtyard: [19, 17, 25, 21],
  signature: 'Twin heated stall wings turn south around a small open winter square with a separately roofed storage bay.',
  ridges: [[8, 1, 28, 14, 'x', 2, 3], [2, 14, 15, 30, 'z', 2, 3], [32, 16, 43, 31, 'x', 2, 3],
    [16, 26, 30, 36, 'z', 2, 3]],
};

const driftgrove = {
  biome: 'snow', size: 'medium', variation: 3, title: 'Driftgrove Covered Market Hall',
  width: 37, depth: 35, entrance: [13, 1],
  parts: [[6, 1, 20, 13], [9, 10, 28, 24], [2, 17, 14, 30], [25, 15, 35, 27], [16, 22, 26, 33]],
  partitions: [['z', 13, 9, 20, [13, 14]], ['x', 13, 17, 24, [19, 20]],
    ['x', 27, 15, 24, [18, 19]], ['z', 24, 16, 26, [20, 21]]],
  posts: [[9, 5], [14, 6], [17, 8], [15, 11], [12, 15], [17, 16], [21, 15], [24, 17],
    [17, 21], [21, 22], [5, 20], [9, 22], [6, 26], [11, 26], [30, 18], [32, 20], [31, 24],
    [20, 27], [23, 28], [21, 31]],
  fixtures: [[10, 6, 'entry tally counter', counter], [16, 7, 'vestibule bench', bench],
    [15, 17, 'covered market table', table], [20, 19, 'covered market display', display],
    [6, 22, 'cloth stall counter', counter], [8, 25, 'cloth stall display', display],
    [31, 18, 'produce stall counter', counter], [33, 24, 'produce stall display', display],
    [20, 28, 'reserve crate', crate]],
  decor: [[8, 3], [15, 9], [12, 14], [18, 18], [23, 20], [6, 25], [28, 20], [24, 30]],
  spaces: [['North snow gallery', 'public-circulation', [7, 2, 19, 12], [13, 8]],
    ['Fully roofed market square', 'square', [14, 14, 26, 23], [18, 20]],
    ['West cloth stalls', 'vendor-stalls', [3, 18, 12, 29], [8, 23]],
    ['East produce stalls', 'produce', [28, 16, 34, 26], [30, 22]],
    ['South reserve shed', 'reserve', [17, 25, 25, 32], [21, 29]]],
  links: [['public-circulation', 'square'], ['square', 'vendor-stalls'], ['square', 'produce'], ['square', 'reserve']],
  signature: 'A compact winter market fits a covered square and two side stalls under four converging roof ridges.',
  ridges: [[6, 1, 20, 13, 'x', 2, 3], [2, 17, 14, 30, 'z', 2, 3], [25, 15, 35, 27, 'x', 2, 2],
    [16, 24, 26, 33, 'x', 2, 2]],
};

const alderfen = {
  biome: 'temperate', size: 'large', variation: 4, title: 'Alderfen Three Arcade Market',
  width: 44, depth: 36, entrance: [24, 1],
  parts: [[15, 1, 33, 13], [9, 10, 34, 25], [1, 15, 13, 30], [30, 18, 42, 31], [11, 23, 29, 34]],
  partitions: [['z', 13, 15, 33, [23, 24]], ['x', 12, 15, 25, [19, 20]],
    ['x', 31, 18, 25, [21, 22]], ['z', 25, 11, 29, [16, 17, 22, 23]]],
  posts: [[18, 5], [22, 7], [26, 6], [29, 8], [17, 10], [23, 11], [29, 11], [16, 16],
    [19, 15], [24, 15], [28, 18], [17, 22], [22, 23], [27, 22], [7, 17], [9, 21], [5, 24], [9, 27],
    [34, 20], [39, 21], [35, 24], [39, 27], [34, 28], [15, 29], [21, 28], [25, 28], [18, 32], [24, 32]],
  fixtures: [[18, 6, 'public counter', counter], [28, 7, 'entry bench', bench],
    [16, 18, 'court produce table', table], [27, 20, 'court display', display],
    [6, 19, 'west millers counter', counter], [8, 25, 'west produce display', display],
    [35, 20, 'east merchant counter', counter], [38, 23, 'east merchant display', display],
    [18, 28, 'south stock table', table], [26, 30, 'stock chest', crate]],
  decor: [[19, 3], [24, 7], [16, 14], [22, 18], [24, 20], [6, 21], [35, 22], [40, 25], [18, 31]],
  spaces: [['North public arcade', 'public-circulation', [16, 2, 32, 12], [25, 9]],
    ['Central open market court', 'square', [13, 14, 30, 24], [22, 20]],
    ['West millers wing', 'vendor-stalls', [2, 16, 11, 29], [8, 24]],
    ['East merchant arcade', 'east-stalls', [32, 19, 41, 30], [36, 25]],
    ['South covered stock arcade', 'stock', [12, 26, 28, 33], [20, 30]]],
  links: [['public-circulation', 'square'], ['square', 'vendor-stalls'], ['square', 'east-stalls'], ['square', 'stock']],
  courtyard: [19, 17, 25, 21],
  signature: 'A long three-sided market takes shape in a wide sunlit court with side arcades beneath roofs of different heights.',
  ridges: [[15, 1, 33, 13, 'x', 2, 3], [1, 15, 13, 30, 'z', 2, 2], [32, 18, 42, 31, 'x', 2, 3],
    [11, 25, 29, 34, 'z', 2, 2]],
};

export function buildSunbarterMarket() { return buildMarket(sunbarter); }
export function buildCinnabarMarket() { return buildMarket(cinnabar); }
export function buildWhitehornMarket() { return buildMarket(whitehorn); }
export function buildDriftgroveMarket() { return buildMarket(driftgrove); }
export function buildAlderfenMarket() { return buildMarket(alderfen); }

export function buildRegionalMarketCohort() {
  return [sunbarter, cinnabar, whitehorn, driftgrove, alderfen].map(buildMarket);
}
