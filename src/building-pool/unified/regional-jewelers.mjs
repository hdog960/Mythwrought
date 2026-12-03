import { buildTradePlan } from './workshops-and-markets.mjs';

const counter = 'pack5:086';
const casework = 'pack5:087';
const table = 'pack4:059';
const bench = 'pack4:058';
const chest = 'pack4:057';

function buildJeweler(spec) {
  const { width, depth, entrance: [x, z], rooms, links, ...plan } = spec;
  return buildTradePlan({
    ...plan, category: 'jeweler', extents: { x: width, y: 13, z: depth },
    entry: [[x, z], [x + 1, z]],
    rooms: rooms.map(([name, use, bounds, target]) => [name, [use].flat(), bounds, target]),
    links: [['exterior', 'sales-floor', 'paired public entrance'], ...links],
  });
}

const brassscarab = {
  title: 'Brassscarab Twin Court Jeweler', biome: 'desert', size: 'large', variation: 3,
  width: 42, depth: 37, entrance: [19, 1],
  parts: [[9, 1, 31, 13], [12, 11, 28, 29], [2, 15, 15, 33], [25, 17, 40, 31]],
  partitions: [['z', 13, 12, 28, [18, 19, 22, 23]], ['x', 14, 15, 29, [20, 21]],
    ['x', 26, 17, 29, [23, 24]], ['z', 26, 2, 13, [7, 8]]],
  posts: [[13, 5], [17, 7], [22, 6], [26, 5], [28, 9], [13, 10], [20, 11],
    [17, 16], [21, 17], [24, 16], [18, 25], [23, 27],
    [5, 17], [9, 17], [6, 22], [11, 23], [6, 29], [10, 30],
    [30, 20], [35, 20], [29, 25], [35, 25], [32, 28], [37, 27]],
  fixtures: [[14, 6, 'order ledger', counter], [20, 5, 'scarab display', casework],
    [24, 9, 'cabochon display', casework], [27, 7, 'clasp display', casework],
    [18, 18, 'inspection bench', bench], [11, 19, 'bright polishing table', table],
    [6, 24, 'engraving table', table], [9, 29, 'stone blanks chest', chest],
    [32, 22, 'secure setting bench', table], [37, 24, 'reserve jewels chest', chest], [32, 27, 'work ledger', counter]],
  decor: [[11, 4], [23, 10], [16, 15], [24, 26], [4, 19], [10, 28], [30, 23], [38, 28]],
  rooms: [['Wide public jewel gallery', ['sales-floor', 'service-counter', 'jewelry-display'], [10, 2, 30, 12], [21, 9]],
    ['Open daylight appraisal court', 'appraisal', [15, 14, 25, 28], [21, 22]],
    ['West polishing room', 'polishing', [3, 16, 13, 25], [9, 21]],
    ['West rough stock room', 'rough-stock', [3, 27, 13, 32], [7, 30]],
    ['East secure settings workshop', 'secure-workroom', [27, 18, 39, 30], [34, 23]]],
  links: [['sales-floor', 'appraisal', 'two wide passages'], ['appraisal', 'polishing', 'west double arch'],
    ['polishing', 'rough-stock', 'rear supply passage'], ['appraisal', 'secure-workroom', 'east double arch']],
  ridges: [[9, 1, 31, 13, 'z', 2, 3], [2, 15, 14, 33, 'x', 2, 3], [26, 17, 40, 31, 'z', 2, 3]],
  courtyard: [18, 19, 23, 24],
  signature: 'An open appraisal court separates the low polishing wing from the deeper east setting room behind the broad public gallery.',
};

const ochrefacet = {
  title: 'Ochrefacet Dogleg Jewel House', biome: 'desert', size: 'medium', variation: 4,
  width: 35, depth: 34, entrance: [23, 1],
  parts: [[16, 1, 33, 12], [20, 10, 31, 24], [6, 17, 23, 31], [1, 21, 11, 30]],
  partitions: [['z', 12, 20, 31, [25, 26]], ['x', 21, 17, 24, [20, 21]],
    ['x', 9, 21, 30, [25, 26]], ['z', 25, 10, 23, [15, 16]]],
  posts: [[19, 5], [24, 5], [29, 6], [22, 9], [28, 10], [24, 15],
    [28, 16], [27, 20], [15, 20], [18, 22], [13, 27], [18, 28], [5, 24], [5, 27]],
  fixtures: [[20, 5, 'front service ledger', counter], [26, 6, 'pendant display', casework],
    [31, 8, 'bead display', casework], [26, 16, 'fine chain display', casework],
    [29, 20, 'bangle display', casework], [14, 19, 'checking table', table],
    [13, 28, 'stone cutting table', table], [20, 27, 'settings tray', casework], [6, 24, 'finished work chest', chest]],
  decor: [[18, 3], [27, 8], [23, 14], [30, 21], [12, 21], [18, 24], [20, 30], [3, 25]],
  rooms: [['Ledger and counter room', ['sales-floor', 'service-counter'], [17, 2, 32, 11], [24, 8]],
    ['Narrow south display aisle', 'jewelry-display', [22, 13, 30, 23], [26, 19]],
    ['West inspection room', 'inspection', [10, 18, 20, 24], [16, 21]],
    ['South secure lapidary', 'secure-workroom', [10, 26, 22, 30], [16, 28]],
    ['West finished items room', 'inventory', [2, 22, 8, 29], [6, 26]]],
  links: [['sales-floor', 'jewelry-display', 'long south passage'], ['jewelry-display', 'inspection', 'west dogleg'],
    ['inspection', 'secure-workroom', 'south double opening'], ['secure-workroom', 'inventory', 'west inventory passage']],
  ridges: [[16, 1, 33, 12, 'x', 2, 3], [21, 12, 31, 24, 'x', 2, 2],
    [6, 17, 21, 31, 'z', 2, 3], [1, 21, 10, 30, 'x', 2, 1]],
  signature: 'The long sales dogleg ends at inspection and turns again into the rear lapidary beside a projecting stock bay.',
};

const mossamber = {
  title: 'Mossamber Forked Jewel Gallery', biome: 'enchanted-forest', size: 'medium', variation: 2,
  width: 36, depth: 33, entrance: [10, 1],
  parts: [[4, 1, 19, 13], [8, 10, 25, 24], [21, 8, 34, 20], [13, 22, 27, 31]],
  partitions: [['z', 13, 8, 19, [12, 13]], ['x', 23, 10, 20, [15, 16]], ['z', 24, 13, 25, [18, 19]]],
  posts: [[8, 5], [13, 6], [16, 8], [9, 10], [12, 16], [17, 16], [20, 18], [12, 20],
    [18, 22], [27, 11], [30, 14], [28, 17], [17, 27], [22, 27], [24, 29]],
  fixtures: [[8, 6, 'amber orders counter', counter], [13, 5, 'raw amber display', casework],
    [15, 17, 'small setting case', casework], [20, 16, 'leaf jewelry case', casework],
    [27, 13, 'custom fitting table', table], [31, 16, 'consultation bench', bench],
    [16, 27, 'resin polishing table', table], [23, 28, 'reserve stone chest', chest]],
  decor: [[7, 4], [16, 10], [10, 15], [20, 20], [25, 12], [33, 17], [15, 28], [24, 26]],
  rooms: [['North amber orders hall', ['sales-floor', 'service-counter'], [5, 2, 18, 12], [11, 8]],
    ['Central setting gallery', 'jewelry-display', [9, 14, 22, 23], [17, 19]],
    ['East custom fitting salon', 'consultation', [24, 9, 33, 19], [29, 15]],
    ['South resin and setting shop', 'secure-workroom', [14, 25, 26, 30], [20, 28]]],
  links: [['sales-floor', 'jewelry-display', 'south gallery entry'], ['jewelry-display', 'consultation', 'east fitting branch'],
    ['jewelry-display', 'secure-workroom', 'separate rear workshop branch']],
  ridges: [[4, 1, 19, 13, 'x', 2, 3], [9, 12, 23, 24, 'x', 3, 2],
    [23, 8, 34, 20, 'z', 2, 3], [13, 24, 27, 31, 'z', 2, 1]],
  signature: 'Three staggered gables shelter a setting gallery with a separate fitting salon and rear resin workshop on forked circulation.',
};

const snowprism = {
  title: 'Snowprism Courtyard Jewel House', biome: 'snow', size: 'large', variation: 2,
  width: 42, depth: 39, entrance: [29, 1],
  parts: [[22, 1, 39, 15], [12, 10, 35, 27], [2, 8, 16, 28], [9, 24, 30, 37], [27, 23, 38, 31]],
  partitions: [['x', 24, 10, 15, [12, 13]], ['x', 14, 10, 27, [17, 18, 23, 24]],
    ['z', 26, 15, 27, [19, 20]], ['z', 31, 9, 30, [14, 15, 22, 23]],
    ['x', 29, 23, 30, [25, 26]]],
  posts: [[26, 5], [31, 6], [35, 6], [28, 10], [33, 11], [36, 12],
    [18, 13], [21, 14], [17, 19], [22, 24], [27, 22], [26, 17], [31, 18], [32, 22],
    [6, 11], [10, 12], [10, 16], [5, 18], [10, 22], [6, 25],
    [17, 28], [23, 28], [13, 34], [19, 34], [25, 34], [33, 26], [36, 26]],
  fixtures: [[27, 5, 'winter order counter', counter], [33, 7, 'clear quartz case', casework],
    [35, 11, 'winter waiting bench', bench], [18, 15, 'cut crystal case', casework],
    [25, 19, 'prism case', casework], [7, 14, 'large gem inspection table', table],
    [7, 24, 'stone grading bench', bench], [18, 29, 'finished settings counter', counter],
    [27, 34, 'secured outgoing chest', chest], [17, 34, 'lapidary table', table], [35, 27, 'reserve gem crate', chest]],
  decor: [[25, 4], [37, 8], [16, 12], [24, 27], [12, 13], [7, 26], [11, 35], [26, 35], [36, 28]],
  rooms: [['Sheltered east sales hall', ['sales-floor', 'service-counter'], [25, 2, 38, 14], [31, 9]],
    ['Daylit winter jewelry circuit', 'jewelry-display', [15, 11, 28, 25], [25, 23]],
    ['West stone grading hall', 'appraisal', [3, 9, 13, 27], [8, 20]],
    ['South dispatch gallery', 'dispatch', [15, 27, 28, 30], [21, 29]],
    ['Secure rear lapidary', 'secure-workroom', [10, 32, 29, 36], [23, 34]],
    ['East reserve stock room', 'inventory', [30, 24, 37, 30], [34, 28]]],
  links: [['sales-floor', 'jewelry-display', 'east winter entrance'], ['jewelry-display', 'appraisal', 'west grading doors'],
    ['jewelry-display', 'dispatch', 'south collection passage'], ['dispatch', 'secure-workroom', 'two rear workshop openings'],
    ['dispatch', 'inventory', 'east stock passage']],
  ridges: [[22, 1, 39, 15, 'x', 2, 3], [2, 8, 14, 28, 'x', 2, 3],
    [9, 26, 30, 37, 'z', 2, 3], [29, 23, 38, 31, 'x', 2, 2]],
  courtyard: [19, 18, 24, 22],
  signature: 'A winter gallery wraps the small open prism court between the long west grading wing and a deep, separately roofed lapidary.',
};

const rimeclasp = {
  title: 'Rimeclasp Long Roof Jewel Shop', biome: 'snow', size: 'medium', variation: 3,
  width: 32, depth: 36, entrance: [9, 1],
  parts: [[3, 1, 17, 29], [15, 12, 28, 23], [12, 25, 30, 34]],
  partitions: [['z', 10, 3, 17, [8, 9]], ['x', 16, 12, 23, [16, 17]],
    ['z', 24, 3, 17, [10, 11]], ['x', 14, 26, 28, [26, 27]]],
  posts: [[6, 5], [10, 5], [14, 6], [7, 9], [7, 13], [11, 14], [13, 18], [7, 20], [12, 22],
    [20, 15], [24, 16], [21, 20], [25, 20], [7, 27], [18, 27], [23, 28], [27, 28], [18, 31], [24, 31]],
  fixtures: [[6, 6, 'orders counter', counter], [13, 7, 'winter display table', casework],
    [6, 15, 'clasp display', casework], [12, 17, 'brooch display', casework], [8, 21, 'ring display', casework],
    [19, 16, 'repair intake counter', counter], [23, 17, 'bracelet repair bench', table],
    [7, 26, 'staff bench', bench], [20, 28, 'secure finework table', table], [27, 30, 'clasp stock chest', chest]],
  decor: [[5, 4], [15, 8], [14, 12], [6, 23], [19, 14], [26, 22], [9, 27], [25, 32]],
  rooms: [['North warming sales room', ['sales-floor', 'service-counter'], [4, 2, 16, 9], [10, 8]],
    ['Long central jewelry gallery', 'jewelry-display', [4, 11, 15, 23], [10, 17]],
    ['East repair intake room', 'repair-intake', [17, 13, 27, 22], [22, 18]],
    ['South staff passage', 'staff', [4, 25, 13, 28], [10, 26]],
    ['Rear clasp finework shop', 'secure-workroom', [15, 26, 29, 33], [22, 29]]],
  links: [['sales-floor', 'jewelry-display', 'windbreak doors'], ['jewelry-display', 'repair-intake', 'east service doors'],
    ['jewelry-display', 'staff', 'screened south passage'], ['staff', 'secure-workroom', 'rear finework opening']],
  ridges: [[3, 1, 17, 29, 'x', 2, 3], [16, 12, 28, 23, 'z', 2, 2], [13, 25, 30, 34, 'z', 2, 2]],
  signature: 'A long steep roof shelters the winter gallery and warm entry, with a repair wing and a separate rear clasp shop.',
};

const willowsetting = {
  title: 'Willowsetting Cross Hall Jeweler', biome: 'temperate', size: 'large', variation: 4,
  width: 42, depth: 38, entrance: [19, 1],
  parts: [[13, 1, 28, 15], [3, 11, 38, 24], [15, 22, 31, 36], [33, 19, 40, 33]],
  partitions: [['z', 13, 13, 28, [19, 20]], ['x', 12, 11, 24, [17, 18]],
    ['x', 29, 11, 24, [16, 17, 21, 22]], ['z', 24, 15, 31, [21, 22]],
    ['z', 26, 33, 40, [36, 37]]],
  posts: [[16, 5], [21, 6], [25, 6], [17, 9], [23, 10], [15, 16], [20, 16], [24, 17], [20, 21],
    [25, 22], [7, 14], [8, 18], [7, 21], [10, 20], [33, 14], [34, 18], [35, 22], [38, 22],
    [19, 28], [23, 27], [27, 28], [20, 32], [26, 32], [36, 30]],
  fixtures: [[16, 6, 'setting order counter', counter], [22, 7, 'silver pin display', casework],
    [25, 10, 'wedding chain display', casework], [18, 16, 'benchmade goods case', casework],
    [26, 19, 'seasonal setting display', casework], [7, 16, 'measurements table', table],
    [9, 22, 'fitting bench', bench], [33, 16, 'collection counter', counter],
    [36, 23, 'ready orders case', casework], [19, 30, 'secure setting table', table],
    [27, 31, 'finework table', table], [37, 30, 'order stock chest', chest]],
  decor: [[15, 3], [25, 8], [16, 20], [24, 21], [5, 16], [33, 20], [38, 28], [19, 33], [27, 34]],
  rooms: [['North orders gallery', ['sales-floor', 'service-counter'], [14, 2, 27, 12], [20, 9]],
    ['Central exhibition crossing', 'jewelry-display', [13, 14, 28, 23], [23, 19]],
    ['West fitting gallery', 'consultation', [4, 12, 11, 23], [9, 17]],
    ['East collection gallery', 'dispatch', [30, 12, 37, 23], [33, 19]],
    ['South secured work hall', 'secure-workroom', [16, 25, 30, 35], [23, 31]],
    ['Southeast boxed orders room', 'inventory', [34, 27, 39, 32], [37, 29]]],
  links: [['sales-floor', 'jewelry-display', 'cross hall entry'], ['jewelry-display', 'consultation', 'west fitting arch'],
    ['jewelry-display', 'dispatch', 'east collection arches'], ['jewelry-display', 'secure-workroom', 'south setting hall'],
    ['dispatch', 'inventory', 'rear collection store']],
  ridges: [[13, 1, 28, 15, 'x', 2, 3], [3, 11, 38, 24, 'z', 2, 3],
    [15, 24, 31, 36, 'x', 2, 3], [33, 24, 40, 33, 'x', 2, 1]],
  signature: 'A wide cross hall divides west fitting and east collection galleries from the rear settings hall and its separate stock room.',
};

export function buildBrassscarabJeweler() { return buildJeweler(brassscarab); }
export function buildOchrefacetJeweler() { return buildJeweler(ochrefacet); }
export function buildMossamberJeweler() { return buildJeweler(mossamber); }
export function buildSnowprismJeweler() { return buildJeweler(snowprism); }
export function buildRimeclaspJeweler() { return buildJeweler(rimeclasp); }
export function buildWillowsettingJeweler() { return buildJeweler(willowsetting); }

export function buildRegionalJewelerCohort() {
  return [brassscarab, ochrefacet, mossamber, snowprism, rimeclasp, willowsetting].map(buildJeweler);
}
