import { buildTradePlan } from './workshops-and-markets.mjs';

const counter = 'pack5:086';
const display = 'pack5:087';
const shelf = 'pack5:084';
const table = 'pack4:059';
const bench = 'pack4:058';
const stock = 'pack4:057';

function buildShop(spec) {
  const { width, depth, entryX, rooms, links, ...plan } = spec;
  return buildTradePlan({
    ...plan, extents: { x: width, y: 13, z: depth },
    entry: [[entryX, 1], [entryX + 1, 1]],
    rooms: rooms.map(([name, uses, bounds, target]) => [name, [uses].flat(), bounds, target]),
    links: [['exterior', 'sales-floor', 'paired doors'], ...links],
  });
}

const duneleaf = {
  title: 'Duneleaf Open Folio Bookshop', category: 'bookshop', biome: 'desert', size: 'large', variation: 3,
  width: 45, depth: 37, entryX: 20,
  parts: [[11, 1, 35, 13], [8, 10, 32, 26], [1, 13, 14, 28], [29, 16, 43, 31], [11, 24, 28, 35]],
  partitions: [['z', 13, 11, 32, [20, 21]], ['x', 12, 13, 26, [18, 19]],
    ['x', 30, 16, 26, [20, 21]], ['z', 26, 11, 28, [18, 19, 23, 24]]],
  posts: [[15, 6], [20, 7], [24, 6], [29, 7], [32, 9], [16, 10], [21, 11], [26, 11],
    [17, 16], [23, 15], [27, 17], [16, 22], [21, 24], [26, 24],
    [5, 16], [8, 17], [8, 21], [5, 24], [8, 25], [34, 19], [38, 20], [40, 23], [34, 24], [37, 27], [40, 28],
    [15, 29], [21, 29], [25, 31], [17, 33], [22, 33]],
  fixtures: [[17, 6, 'catalog orders desk', counter], [25, 8, 'new folio shelf', shelf],
    [30, 10, 'desert maps display', display], [16, 17, 'reading table', table], [25, 22, 'shaded reading bench', bench],
    [4, 18, 'travel shelf', shelf], [7, 22, 'local history shelf', shelf], [10, 24, 'fiction shelf', shelf],
    [35, 20, 'bound volume stacks', shelf], [37, 24, 'archive table', table], [41, 27, 'restricted ledger shelf', shelf],
    [17, 29, 'folio binding table', table], [22, 31, 'paper stock box', stock], [24, 33, 'completed binding shelf', shelf]],
  decor: [[13, 4], [26, 6], [29, 10], [15, 18], [26, 21], [7, 20], [35, 23], [37, 29], [16, 32]],
  rooms: [['Front catalog gallery', ['sales-floor', 'service-counter'], [12, 2, 34, 12], [20, 9]],
    ['Open folio reading court', 'reading-area', [13, 14, 29, 25], [22, 22]],
    ['West circulating stacks', 'bookshelves', [2, 14, 11, 27], [8, 23]],
    ['East reference archive', 'archive', [31, 17, 42, 30], [36, 25]],
    ['South paper and binding shop', 'book-repair', [12, 27, 27, 34], [20, 31]]],
  links: [['sales-floor', 'reading-area', 'central double arch'], ['reading-area', 'bookshelves', 'west reader door'],
    ['reading-area', 'archive', 'east reference passage'], ['reading-area', 'book-repair', 'two binding-shop openings']],
  ridges: [[11, 1, 35, 13, 'z', 2, 3], [1, 13, 12, 28, 'x', 2, 2],
    [30, 16, 43, 31, 'z', 2, 3], [11, 26, 28, 35, 'x', 2, 2]],
  courtyard: [18, 17, 24, 21],
  signature: 'A broad catalog hall leads to an open reading court between west lending shelves, an east archive and south bookbinding tables.',
};

const ochreprint = {
  title: 'Ochreprint Dogleg Bookshop', category: 'bookshop', biome: 'desert', size: 'medium', variation: 4,
  width: 34, depth: 39, entryX: 11,
  parts: [[4, 1, 20, 14], [7, 10, 18, 31], [16, 17, 32, 27], [9, 28, 26, 37]],
  partitions: [['z', 13, 7, 19, [11, 12]], ['x', 17, 17, 26, [21, 22]],
    ['z', 27, 7, 18, [12, 13]], ['x', 17, 28, 37, [32, 33]]],
  posts: [[7, 5], [12, 6], [16, 6], [16, 10], [10, 15], [13, 17], [10, 22], [13, 23],
    [20, 19], [24, 20], [28, 20], [27, 24], [23, 24], [13, 30], [13, 34], [21, 31], [23, 33], [21, 35]],
  fixtures: [[8, 6, 'orders counter', counter], [16, 5, 'shopfront new bindings', shelf],
    [11, 18, 'travel volumes shelf', shelf], [15, 22, 'secondhand book shelf', shelf], [11, 24, 'historic maps shelf', shelf],
    [21, 21, 'reader table', table], [26, 22, 'reference shelf', shelf], [28, 24, 'reader bench', bench],
    [13, 32, 'circulation sorting counter', counter], [20, 32, 'repair worktable', table], [23, 35, 'spare parchment crate', stock]],
  decor: [[6, 3], [15, 9], [9, 16], [15, 25], [21, 19], [29, 22], [14, 34], [24, 31]],
  rooms: [['Front orders room', ['sales-floor', 'service-counter'], [5, 2, 19, 12], [12, 8]],
    ['Long secondhand stacks', 'bookshelves', [8, 14, 16, 26], [12, 22]],
    ['East reference reading room', 'reading-area', [18, 18, 31, 26], [24, 22]],
    ['South return desk', 'returns', [10, 29, 16, 36], [12, 33]],
    ['Rear corner binding shop', 'book-repair', [18, 29, 25, 36], [21, 33]]],
  links: [['sales-floor', 'bookshelves', 'south passage'], ['bookshelves', 'reading-area', 'east reading room doors'],
    ['bookshelves', 'returns', 'south returns arch'], ['returns', 'book-repair', 'binding room passage']],
  ridges: [[4, 1, 20, 14, 'x', 2, 3], [7, 14, 17, 27, 'x', 2, 2],
    [17, 17, 32, 27, 'z', 2, 3], [9, 28, 26, 37, 'z', 2, 2]],
  signature: 'A narrow shelf hall bends east to a reading room while the primary route leads to the rear return desk and binding shop.',
};

const carmineford = {
  title: 'Carmineford Provision Courtyard', category: 'butcher', biome: 'desert', size: 'large', variation: 3,
  width: 45, depth: 39, entryX: 9,
  parts: [[3, 1, 22, 13], [8, 10, 35, 28], [2, 17, 13, 33], [32, 20, 43, 34], [17, 26, 31, 37]],
  partitions: [['z', 12, 8, 22, [10, 11]], ['x', 12, 17, 28, [19, 20, 24, 25]],
    ['x', 33, 20, 28, [22, 23]], ['z', 28, 17, 31, [21, 22, 27, 28]], ['x', 22, 13, 27, [18, 19]]],
  posts: [[7, 5], [12, 6], [17, 6], [19, 9], [9, 9], [15, 10], [16, 16], [19, 16],
    [16, 22], [18, 26], [24, 15], [28, 15], [31, 17], [25, 24], [30, 24], [31, 20],
    [5, 20], [8, 22], [7, 27], [9, 30], [36, 23], [39, 25], [37, 28], [39, 31],
    [20, 31], [24, 32], [28, 32], [25, 35]],
  fixtures: [[8, 6, 'front provisioning counter', counter], [15, 6, 'cut display', display], [19, 8, 'customer bench', bench],
    [17, 19, 'tally table', table], [24, 18, 'portioning table', table], [28, 21, 'cutting block', table],
    [29, 25, 'outbound cuts tray', display], [6, 23, 'salted provisions crate', stock], [8, 28, 'cold stock crate', stock],
    [36, 24, 'dispatch ledger', counter], [39, 29, 'shipping crate', stock], [23, 30, 'reserve stock chest', stock], [27, 34, 'reserve stock chest', stock]],
  decor: [[6, 3], [17, 11], [14, 17], [17, 24], [27, 14], [7, 26], [34, 25], [26, 33]],
  rooms: [['North retail hall', ['sales-floor', 'service-counter'], [4, 2, 21, 11], [11, 8]],
    ['Sheltered intake courtyard', 'intake', [13, 13, 21, 27], [18, 21]],
    ['East preparation hall', 'butcher-workspace', [23, 13, 32, 27], [26, 20]],
    ['West cool store', 'cold-storage', [3, 18, 11, 32], [8, 26]],
    ['East dispatch station', 'dispatch', [34, 21, 42, 33], [38, 27]],
    ['Rear provisions reserve', 'storage-reserve', [18, 29, 30, 36], [25, 33]]],
  links: [['sales-floor', 'intake', 'shaded intake arch'], ['intake', 'butcher-workspace', 'screened prep doors'],
    ['intake', 'cold-storage', 'two west store openings'], ['butcher-workspace', 'dispatch', 'east dispatch entrance'],
    ['butcher-workspace', 'storage-reserve', 'south reserve doors']],
  ridges: [[3, 1, 22, 13, 'x', 2, 3], [22, 10, 35, 28, 'x', 2, 3], [2, 17, 12, 33, 'z', 2, 2],
    [33, 20, 43, 34, 'x', 2, 2], [17, 28, 31, 37, 'z', 2, 2]],
  courtyard: [15, 13, 19, 17],
  signature: 'A shaded intake court sits between long cool stockrooms and a separated cutting hall leading to the south reserve and dispatch wing.',
};

const fernmarrow = {
  title: 'Fernmarrow Two Ridge Provision House', category: 'butcher', biome: 'enchanted-forest', size: 'large', variation: 3,
  width: 43, depth: 39, entryX: 27,
  parts: [[18, 1, 36, 14], [13, 11, 28, 33], [1, 14, 17, 27], [25, 17, 41, 30], [14, 29, 33, 37]],
  partitions: [['z', 13, 18, 36, [21, 22]], ['x', 15, 14, 27, [20, 21]],
    ['x', 26, 17, 30, [22, 23, 26, 27]], ['z', 29, 14, 33, [19, 20]], ['z', 21, 1, 14, [7, 8]]],
  posts: [[22, 5], [27, 6], [32, 6], [23, 10], [29, 10], [33, 10],
    [18, 16], [22, 16], [20, 21], [22, 24], [19, 27], [24, 28], [4, 17], [9, 17], [12, 18],
    [5, 24], [10, 24], [12, 25], [30, 19], [34, 20], [38, 22], [32, 24], [36, 26], [38, 27],
    [18, 32], [22, 33], [26, 32], [29, 34]],
  fixtures: [[24, 6, 'counter for cuts and orders', counter], [29, 7, 'retail cuts display', display],
    [33, 9, 'retail cut tray', display], [22, 19, 'preparation table', table], [18, 24, 'portioning table', table],
    [7, 18, 'cold stock chest', stock], [11, 20, 'cold stock chest', stock], [9, 25, 'salt packing table', table],
    [32, 20, 'drying intake table', table], [35, 24, 'dry store crate', stock], [38, 26, 'dry store crate', stock],
    [19, 33, 'dispatch counter', counter], [28, 33, 'delivery stock', stock]],
  decor: [[20, 4], [30, 8], [17, 17], [23, 25], [3, 18], [11, 23], [29, 23], [38, 24], [25, 35]],
  rooms: [['High north retail hall', ['sales-floor', 'service-counter'], [19, 2, 35, 12], [28, 9]],
    ['Central preparation spine', 'butcher-workspace', [16, 14, 25, 28], [20, 23]],
    ['West cold stock', 'cold-storage', [2, 15, 14, 20], [8, 19]],
    ['West salt room', 'salt-workroom', [2, 22, 14, 26], [8, 24]],
    ['East dry provisions hall', 'dry-storage', [27, 18, 40, 29], [34, 23]],
    ['South order collection', 'dispatch', [15, 30, 32, 36], [24, 33]]],
  links: [['sales-floor', 'butcher-workspace', 'offset prep room doors'], ['butcher-workspace', 'cold-storage', 'west stock doors'],
    ['cold-storage', 'salt-workroom', 'south stock opening'], ['butcher-workspace', 'dry-storage', 'two east doors'],
    ['butcher-workspace', 'dispatch', 'south collection arch']],
  ridges: [[18, 1, 36, 14, 'x', 2, 3], [13, 14, 26, 32, 'x', 2, 3], [1, 14, 15, 27, 'z', 2, 2],
    [26, 17, 41, 30, 'z', 2, 3], [14, 29, 33, 37, 'z', 2, 1]],
  signature: 'A steep retail gable crosses a lengthy work spine with a divided cold wing, a separate drying hall and a low rear collection wing.',
};

const mosscleaver = {
  title: 'Mosscleaver Offset Stock House', category: 'butcher', biome: 'enchanted-forest', size: 'medium', variation: 2,
  width: 37, depth: 34, entryX: 10,
  parts: [[3, 1, 21, 14], [15, 10, 31, 24], [6, 17, 19, 32], [24, 22, 35, 31]],
  partitions: [['x', 17, 10, 14, [11, 12]], ['x', 17, 17, 23, [19, 20]],
    ['z', 24, 24, 31, [27, 28]], ['z', 25, 6, 19, [12, 13]]],
  posts: [[7, 5], [11, 6], [16, 6], [19, 8], [10, 11], [14, 11], [21, 13], [26, 13],
    [24, 18], [28, 20], [21, 22], [9, 20], [12, 22], [15, 23], [9, 28], [15, 29], [28, 27], [32, 27]],
  fixtures: [[8, 6, 'meat order counter', counter], [14, 7, 'provisions display', display],
    [22, 14, 'preparation table', table], [25, 18, 'portioning table', table],
    [10, 21, 'stock crate', stock], [14, 21, 'winter stock crate', stock],
    [11, 28, 'stock tally table', table], [16, 28, 'reserve crate', stock],
    [28, 26, 'outgoing counter', counter], [32, 28, 'loaded provision crate', stock]],
  decor: [[6, 3], [14, 10], [20, 16], [27, 15], [8, 23], [14, 30], [26, 26], [32, 29]],
  rooms: [['North short retail room', ['sales-floor', 'service-counter'], [4, 2, 16, 13], [11, 9]],
    ['East portioning room', 'butcher-workspace', [18, 11, 30, 23], [24, 20]],
    ['West cold stock room', 'cold-storage', [7, 18, 16, 24], [12, 20]],
    ['Southwest reserve stock', 'reserve', [7, 26, 18, 31], [14, 27]],
    ['Southeast collection room', 'dispatch', [25, 25, 34, 30], [30, 27]]],
  links: [['sales-floor', 'butcher-workspace', 'offset east entrance'], ['butcher-workspace', 'cold-storage', 'west paired opening'],
    ['cold-storage', 'reserve', 'south reserve doors'], ['butcher-workspace', 'dispatch', 'south collection doors']],
  ridges: [[3, 1, 21, 14, 'x', 2, 3], [17, 12, 31, 24, 'z', 2, 2], [6, 17, 19, 32, 'x', 2, 3], [24, 24, 35, 31, 'x', 2, 1]],
  signature: 'A compact four-wing workshop steps down from an offset front counter into two physically separated stock rooms and a collection bay.',
};

const cragbrine = {
  title: 'Cragbrine Crossbeam Provision Hall', category: 'butcher', biome: 'mountain', size: 'large', variation: 4,
  width: 45, depth: 35, entryX: 20,
  parts: [[10, 1, 32, 14], [4, 10, 40, 24], [1, 16, 14, 30], [14, 22, 31, 33], [31, 19, 43, 30]],
  partitions: [['z', 12, 10, 32, [19, 20]], ['x', 13, 13, 24, [16, 17]],
    ['x', 30, 13, 24, [16, 17, 20, 21]], ['z', 24, 14, 31, [20, 21]], ['z', 24, 1, 13, [6, 7]]],
  posts: [[14, 5], [19, 6], [24, 6], [28, 7], [15, 9], [22, 10], [29, 10],
    [17, 16], [21, 15], [26, 16], [17, 21], [23, 21], [26, 22],
    [7, 13], [9, 15], [6, 19], [10, 20], [6, 27], [10, 28], [34, 14], [37, 15], [33, 19], [37, 22], [40, 24], [36, 27],
    [18, 28], [24, 27], [27, 29], [22, 30]],
  fixtures: [[15, 6, 'north provision counter', counter], [22, 6, 'cut display', display], [25, 9, 'customer bench', bench],
    [19, 16, 'first cutting station', table], [24, 19, 'second portioning station', table], [27, 20, 'cut transport tray', display],
    [6, 16, 'cool crate', stock], [8, 21, 'cool crate', stock], [8, 27, 'reserve cold crate', stock],
    [33, 16, 'second preparation bench', table], [36, 20, 'tally counter', counter], [41, 26, 'tall return crate', stock],
    [19, 29, 'dispatch orders counter', counter], [24, 30, 'shipping crate', stock]],
  decor: [[12, 4], [27, 8], [17, 17], [24, 20], [6, 22], [9, 26], [32, 18], [39, 26], [25, 31]],
  rooms: [['North cut sales gallery', ['sales-floor', 'service-counter'], [11, 2, 31, 11], [21, 8]],
    ['Central crossbeam prep hall', 'butcher-workspace', [14, 13, 29, 23], [22, 18]],
    ['West cooler', 'cold-storage', [5, 13, 12, 23], [8, 18]],
    ['West reserve cooler', 'reserve', [2, 25, 13, 29], [9, 27]],
    ['East secondary prep hall', 'secondary-prep', [31, 13, 39, 23], [35, 19]],
    ['Rear central dispatch', 'dispatch', [15, 25, 30, 32], [22, 28]]],
  links: [['sales-floor', 'butcher-workspace', 'front work doors'], ['butcher-workspace', 'cold-storage', 'west paired passage'],
    ['cold-storage', 'reserve', 'south cold stock doors'], ['butcher-workspace', 'secondary-prep', 'two passages into east working hall'],
    ['butcher-workspace', 'dispatch', 'south cart approach']],
  ridges: [[10, 1, 32, 14, 'x', 2, 3], [4, 12, 40, 24, 'z', 2, 3],
    [1, 18, 14, 30, 'x', 2, 2], [14, 24, 31, 33, 'z', 2, 2], [31, 23, 43, 30, 'z', 2, 1]],
  signature: 'The crossbeam work hall divides cold stock and reserve rooms from a broad eastern preparation wing and a short rear checkout wing.',
};

const rimebarrow = {
  title: 'Rimebarrow Winter Cut House', category: 'butcher', biome: 'snow', size: 'medium', variation: 3,
  width: 35, depth: 37, entryX: 23,
  parts: [[16, 1, 33, 14], [13, 11, 29, 26], [1, 14, 17, 28], [10, 23, 26, 35]],
  partitions: [['z', 13, 16, 29, [22, 23]], ['x', 15, 14, 26, [18, 19]],
    ['z', 26, 10, 26, [19, 20]], ['z', 22, 1, 14, [7, 8]]],
  posts: [[19, 4], [23, 6], [27, 6], [30, 8], [20, 10], [26, 10], [20, 15], [25, 16], [23, 20],
    [18, 22], [25, 23], [5, 17], [9, 17], [11, 20], [6, 24], [10, 25],
    [13, 29], [18, 29], [22, 29], [15, 32], [21, 32]],
  fixtures: [[20, 5, 'winter orders counter', counter], [26, 7, 'cut case', display], [29, 10, 'covered waiting bench', bench],
    [21, 16, 'portioning table', table], [25, 20, 'cuts preparation table', table], [21, 23, 'cut tray', display],
    [6, 18, 'cold provision chest', stock], [10, 20, 'cold provision chest', stock], [9, 25, 'reserve tally bench', table],
    [14, 30, 'collection counter', counter], [21, 30, 'loaded dispatch crate', stock]],
  decor: [[18, 3], [29, 7], [19, 16], [22, 22], [4, 19], [7, 25], [12, 28], [23, 31]],
  rooms: [['Winter order room', ['sales-floor', 'service-counter'], [17, 2, 32, 12], [24, 8]],
    ['Central sheltered cutting room', 'butcher-workspace', [16, 14, 28, 25], [22, 19]],
    ['West cold store', 'cold-storage', [2, 15, 14, 21], [8, 18]],
    ['West reserve chamber', 'reserve', [2, 23, 14, 27], [8, 25]],
    ['Rear covered collection room', 'dispatch', [11, 27, 25, 34], [19, 31]]],
  links: [['sales-floor', 'butcher-workspace', 'winter double doors'], ['butcher-workspace', 'cold-storage', 'side cold store passage'],
    ['cold-storage', 'reserve', 'reserve door'], ['butcher-workspace', 'dispatch', 'rear pickup doors']],
  ridges: [[16, 1, 33, 14, 'x', 2, 3], [14, 13, 29, 26, 'x', 3, 2],
    [1, 14, 15, 28, 'z', 2, 3], [10, 26, 26, 35, 'z', 2, 2]],
  signature: 'A compact winter shop turns left toward a cold stock wing and continues through a long covered cutting room to rear collection.',
};

export function buildDuneleafBookshop() { return buildShop(duneleaf); }
export function buildOchreprintBookshop() { return buildShop(ochreprint); }
export function buildCarminefordButcher() { return buildShop(carmineford); }
export function buildFernmarrowButcher() { return buildShop(fernmarrow); }
export function buildMosscleaverButcher() { return buildShop(mosscleaver); }
export function buildCragbrineButcher() { return buildShop(cragbrine); }
export function buildRimebarrowButcher() { return buildShop(rimebarrow); }

export function buildBookshopButcherCohort() {
  return [duneleaf, ochreprint, carmineford, fernmarrow, mosscleaver, cragbrine, rimebarrow].map(buildShop);
}
