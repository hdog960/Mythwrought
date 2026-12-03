import { buildCommerce } from '../builder-4/session15-trade.mjs';
import { validateBlueprint } from '../roadmap-2b/schema.mjs';

const timber = 'pack2:013';
const counter = 'pack5:086';
const display = 'pack5:087';
const shelf = 'pack5:084';
const bench = 'pack4:058';
const table = 'pack4:059';
const crate = 'pack4:057';

const frostfolio = {
  category: 'bookshop', biome: 'snow', size: 'medium', variation: 3,
  title: 'Frostfolio Cross-Stack Bookshop',
  extents: { x: 41, y: 13, z: 36 },
  parts: [[21, 1, 37, 13], [10, 10, 31, 23], [2, 15, 16, 30], [18, 22, 28, 34]],
  entry: [[27, 1], [28, 1]],
  partitions: [
    ['x', 23, 10, 13, [11, 12]], ['x', 14, 15, 23, [18, 19]],
    ['z', 23, 18, 28, [22, 23]], ['z', 12, 24, 36, [30, 31]],
  ],
  posts: [[25, 5], [30, 5], [34, 7], [27, 9], [16, 13], [19, 15], [23, 17], [27, 18],
    [12, 14], [6, 18], [10, 21], [7, 25], [11, 27], [21, 26], [24, 28], [22, 32]],
  fixtures: [
    [25, 4, 'book orders counter', counter], [34, 8, 'book display shelf', shelf],
    [27, 10, 'book pick-up bench', bench], [16, 16, 'reading table', table],
    [23, 19, 'reader bench', bench], [5, 19, 'west book stack', shelf], [5, 26, 'deep book stack', shelf],
    [10, 24, 'cataloguing table', table], [23, 27, 'binding table', table], [26, 31, 'repair ledger bin', crate],
  ],
  decor: [[23, 7], [31, 9], [12, 13], [20, 20], [4, 23], [20, 28]],
  rooms: [
    ['Front order counter', ['sales-floor', 'service-counter'], [24, 2, 36, 11], [28, 8]],
    ['Wide reading gallery', ['reading-area'], [15, 11, 29, 21], [21, 16]],
    ['West cross stacks', ['bookshelves'], [3, 16, 13, 29], [9, 23]],
    ['South binding room', ['book-repair'], [19, 24, 27, 33], [23, 30]],
  ],
  links: [['exterior', 'sales-floor', 'north double doors'], ['sales-floor', 'reading-area', 'west gallery doors'],
    ['reading-area', 'bookshelves', 'paired stack entrance'], ['reading-area', 'book-repair', 'south binding doors']],
  signature: 'The raised north book counter leads to a wide reading gallery, opposite long cross-lit stacks and a separate bindings room.',
  ridges: [[21, 1, 37, 13, 'x', 2, 3], [2, 15, 16, 30, 'z', 2, 3], [18, 23, 28, 34, 'x', 2, 2]],
};

const basaltcut = {
  category: 'butcher', biome: 'mountain', size: 'medium', variation: 1,
  title: 'Basaltcut Provision Workshop',
  extents: { x: 39, y: 13, z: 34 },
  parts: [[5, 1, 22, 12], [17, 9, 34, 22], [3, 13, 19, 29], [23, 20, 36, 31]],
  entry: [[12, 1], [13, 1]],
  partitions: [
    ['z', 12, 17, 22, [19, 20]], ['x', 18, 14, 22, [17, 18]],
    ['z', 22, 23, 34, [28, 29]], ['z', 23, 3, 18, [10, 11]],
  ],
  posts: [[9, 5], [14, 6], [18, 8], [21, 5], [11, 10], [21, 14], [25, 12], [29, 14], [30, 18],
    [23, 18], [7, 16], [12, 16], [15, 19], [8, 21], [8, 26], [13, 25],
    [26, 25], [31, 26], [34, 27], [28, 29]],
  fixtures: [
    [10, 4, 'orders counter', counter], [15, 5, 'cuts display', display], [19, 7, 'order bench', bench],
    [25, 15, 'preparation table', table], [28, 19, 'portion table', table],
    [9, 17, 'cold stock crate', crate], [14, 20, 'cold stock crate', crate],
    [7, 25, 'reserve stock box', crate], [12, 27, 'reserve stock box', crate],
    [26, 27, 'dispatch ledger counter', counter], [33, 28, 'outgoing stock crate', crate],
  ],
  decor: [[7, 3], [20, 10], [24, 11], [33, 18], [5, 19], [15, 21], [11, 24], [31, 24]],
  rooms: [
    ['North provision counter', ['sales-floor', 'service-counter'], [6, 2, 21, 11], [13, 8]],
    ['East preparation room', ['butcher-workspace'], [19, 13, 33, 21], [26, 17]],
    ['West cold stock room', ['cold-storage'], [4, 14, 17, 22], [11, 19]],
    ['Reserve cold stock room', ['stock-reserve'], [4, 24, 18, 28], [10, 26]],
    ['Southeast dispatch room', ['dispatch'], [24, 23, 35, 30], [29, 27]],
  ],
  links: [['exterior', 'sales-floor', 'public double doors'], ['sales-floor', 'butcher-workspace', 'screened rear opening'],
    ['butcher-workspace', 'cold-storage', 'side doorway'], ['cold-storage', 'stock-reserve', 'stockroom opening'],
    ['butcher-workspace', 'dispatch', 'paired dispatch door']],
  signature: 'Separate public frontage, cutting wing, cold cells and rear dispatch form a steep roof profile above a stepped workshop plan.',
  ridges: [[5, 1, 22, 12, 'z', 2, 2], [19, 9, 34, 22, 'x', 3, 2], [3, 13, 18, 29, 'x', 2, 3],
    [23, 22, 36, 31, 'z', 2, 2]],
};

const goldleaf = {
  category: 'jeweler', biome: 'temperate', size: 'medium', variation: 1,
  title: 'Goldleaf Hall of Settings',
  extents: { x: 40, y: 13, z: 35 },
  parts: [[5, 1, 28, 11], [15, 9, 28, 24], [26, 14, 38, 28], [2, 18, 17, 31]],
  entry: [[13, 1], [14, 1]],
  partitions: [
    ['z', 11, 15, 28, [21, 22]], ['x', 26, 14, 24, [18, 19]],
    ['x', 16, 18, 24, [20, 21]], ['z', 23, 3, 15, [9, 10]],
  ],
  posts: [[9, 5], [14, 6], [20, 6], [25, 6], [19, 15], [23, 14], [21, 19], [24, 21],
    [31, 17], [35, 18], [32, 21], [35, 24], [7, 20], [11, 20], [7, 26], [12, 27], [14, 29]],
  fixtures: [
    [10, 4, 'order desk', counter], [16, 5, 'ring and brooch display', display], [24, 7, 'setting display', display],
    [19, 16, 'gem inspection table', table], [23, 18, 'consultation bench', bench],
    [30, 18, 'secure cutting surface', table], [34, 20, 'secure mounting surface', table],
    [36, 25, 'lapidary stock chest', crate], [9, 21, 'boxed setting stock', crate],
    [9, 26, 'finished piece safe', crate], [13, 28, 'pick-up ledger', counter],
  ],
  decor: [[7, 3], [21, 8], [17, 13], [25, 16], [29, 20], [36, 26], [5, 20], [7, 28]],
  rooms: [
    ['Broad public sales hall', ['sales-floor', 'service-counter', 'jewelry-display'], [6, 2, 27, 10], [17, 7]],
    ['Long consultation room', ['consultation'], [17, 12, 25, 23], [22, 16]],
    ['Offset secure workroom', ['secure-workroom'], [27, 15, 37, 27], [32, 23]],
    ['West inventory room', ['inventory'], [3, 19, 15, 22], [10, 21]],
    ['South finished goods room', ['dispatch'], [3, 24, 16, 30], [11, 28]],
  ],
  links: [['exterior', 'sales-floor', 'public double entrance'], ['sales-floor', 'consultation', 'paired display opening'],
    ['consultation', 'secure-workroom', 'secure east opening'], ['consultation', 'inventory', 'stockroom opening'],
    ['inventory', 'dispatch', 'rear secure opening']],
  signature: 'A broad glazed frontage leads through a narrow consultation spine to a lapidary workshop and a separate two-room inventory wing.',
  ridges: [[5, 1, 28, 11, 'x', 3, 3], [15, 12, 28, 24, 'x', 2, 3], [26, 14, 38, 28, 'z', 2, 2], [2, 19, 17, 31, 'z', 2, 2]],
};

const alderfair = {
  category: 'market-square', biome: 'enchanted-forest', size: 'small', variation: 3,
  title: 'Alderfair Moss Court Market',
  extents: { x: 38, y: 13, z: 35 },
  parts: [[4, 1, 18, 12], [7, 10, 31, 24], [1, 16, 12, 28], [24, 13, 36, 28], [12, 23, 26, 33]],
  entry: [[10, 1], [11, 1]],
  partitions: [
    ['z', 12, 7, 18, [10, 11]], ['x', 11, 16, 24, [20, 21]],
    ['x', 26, 13, 24, [18, 19]], ['z', 24, 12, 26, [17, 18, 20, 21]],
  ],
  posts: [[7, 5], [12, 6], [15, 8], [8, 14], [10, 16], [14, 13], [22, 12],
    [14, 22], [23, 22], [4, 19], [7, 23], [4, 26], [29, 15], [32, 17], [29, 23], [33, 24],
    [15, 27], [22, 27], [17, 30], [23, 30]],
  fixtures: [
    [7, 7, 'market information counter', counter], [15, 5, 'arrival waiting bench', bench],
    [13, 14, 'market corner display', display], [23, 15, 'market corner display', display],
    [5, 20, 'west vendor counter', counter], [7, 25, 'west vendor display', display],
    [30, 17, 'east vendor counter', counter], [32, 21, 'east vendor display', display],
    [16, 28, 'stock sorting table', table], [24, 30, 'stock room bin', crate],
  ],
  decor: [[5, 3], [14, 9], [15, 13], [20, 14], [15, 20], [22, 20], [3, 23], [33, 19], [19, 30]],
  rooms: [
    ['North arrival arcade', ['public-circulation'], [5, 2, 17, 11], [12, 8]],
    ['Open moss court', ['square'], [12, 13, 25, 23], [18, 18]],
    ['West covered stands', ['vendor-stalls'], [2, 17, 10, 27], [6, 22]],
    ['East covered stands', ['east-stands'], [27, 14, 35, 27], [31, 20]],
    ['South stocking shed', ['market-stock'], [13, 25, 25, 32], [19, 28]],
  ],
  links: [['exterior', 'public-circulation', 'arrival door'], ['public-circulation', 'square', 'paired market passage'],
    ['square', 'vendor-stalls', 'west stall passage'], ['square', 'east-stands', 'east stall passage'],
    ['square', 'market-stock', 'stock shed opening']],
  signature: 'A diagonal arrival arcade introduces an open moss square with separate stalls on both flanks and a low stocking shed to the south.',
  ridges: [[4, 1, 18, 12, 'x', 2, 3], [1, 16, 12, 28, 'z', 2, 2], [25, 13, 36, 28, 'x', 2, 2],
    [12, 24, 26, 33, 'z', 3, 1]],
  courtyard: [15, 13, 23, 21],
};

const snowspoke = {
  category: 'market-square', biome: 'snow', size: 'small', variation: 4,
  title: 'Snowspoke Covered Market',
  extents: { x: 36, y: 13, z: 35 },
  parts: [[18, 1, 33, 14], [6, 11, 28, 25], [1, 17, 13, 31], [20, 23, 33, 33]],
  entry: [[24, 1], [25, 1]],
  partitions: [
    ['x', 20, 11, 14, [12, 13]], ['x', 12, 17, 25, [19, 20]],
    ['z', 24, 20, 28, [23, 24]], ['z', 26, 1, 13, [6, 7]],
  ],
  posts: [[22, 5], [27, 6], [30, 9], [24, 11], [11, 14], [15, 14], [22, 16],
    [16, 21], [17, 23], [24, 21], [8, 18], [5, 21], [8, 24], [5, 28], [10, 29],
    [23, 28], [28, 27], [30, 30]],
  fixtures: [
    [22, 4, 'covered arrival counter', counter], [28, 7, 'arrival warming bench', bench],
    [15, 16, 'inner court display', display], [23, 18, 'inward booth', display],
    [6, 19, 'west vendor counter', counter], [10, 23, 'higher west vendor display', display],
    [7, 29, 'reserve booth stock', crate], [24, 27, 'east vendor counter', counter],
    [28, 30, 'east vendor display', display],
  ],
  decor: [[20, 4], [31, 11], [9, 13], [18, 16], [18, 22], [10, 17],
    [4, 24], [9, 28], [27, 27], [31, 29]],
  rooms: [
    ['Winter entrance gallery', ['public-circulation'], [21, 2, 32, 13], [26, 9]],
    ['Central snow court', ['square'], [13, 12, 27, 23], [19, 19]],
    ['West sheltered stalls', ['vendor-stalls'], [2, 18, 11, 25], [8, 22]],
    ['Southeast sheltered stalls', ['east-stands'], [21, 25, 32, 32], [27, 29]],
    ['Southwest reserve store', ['market-stock'], [2, 27, 12, 30], [8, 28]],
  ],
  links: [['exterior', 'public-circulation', 'sheltered double doors'], ['public-circulation', 'square', 'twin gallery opening'],
    ['square', 'vendor-stalls', 'west passage'], ['square', 'east-stands', 'southeast passage'],
    ['vendor-stalls', 'market-stock', 'stock passage']],
  signature: 'An offset winter arcade crosses three sheltered stall wings around a compact open-air snow court.',
  ridges: [[18, 1, 33, 14, 'x', 2, 3], [1, 17, 13, 31, 'z', 2, 3], [20, 24, 33, 33, 'x', 2, 3]],
  courtyard: [16, 16, 21, 20],
};

const rimstitch = {
  category: 'tailor', biome: 'mountain', size: 'small', variation: 2,
  title: 'Rimstitch Cloth Workshop',
  extents: { x: 36, y: 13, z: 32 },
  parts: [[3, 1, 17, 13], [11, 10, 30, 23], [2, 17, 15, 30], [22, 20, 34, 29]],
  entry: [[8, 1], [9, 1]],
  partitions: [
    ['x', 14, 10, 13, [11, 12]], ['x', 13, 17, 23, [18, 19]],
    ['z', 23, 22, 30, [26, 27]], ['z', 24, 2, 14, [8, 9]],
  ],
  posts: [[6, 5], [11, 5], [10, 9], [17, 13], [23, 13], [25, 16],
    [18, 19], [27, 20], [6, 20], [10, 21], [6, 27], [11, 27], [24, 26], [30, 25]],
  fixtures: [
    [6, 4, 'tailor service counter', counter], [12, 6, 'outdoor clothing display', display],
    [20, 14, 'bolt table', table], [25, 19, 'public garment display', display],
    [8, 20, 'fitting bench', bench], [9, 22, 'fitting table', table],
    [7, 27, 'unfinished fittings box', crate], [24, 25, 'cutting table', table],
    [32, 26, 'clothing dispatch box', crate],
  ],
  decor: [[4, 5], [13, 8], [16, 14], [27, 16], [5, 18], [5, 26], [23, 26], [31, 27]],
  rooms: [
    ['Public orders hall', ['sales-floor', 'service-counter'], [4, 2, 16, 12], [9, 7]],
    ['Long garment gallery', ['garment-display'], [14, 11, 29, 22], [21, 17]],
    ['West fitting hall', ['fitting-area'], [3, 18, 12, 23], [8, 21]],
    ['Rear work-in-progress store', ['work-stock'], [3, 25, 14, 29], [9, 27]],
    ['East cutting room', ['workroom'], [23, 24, 33, 28], [28, 26]],
  ],
  links: [['exterior', 'sales-floor', 'front double doors'], ['sales-floor', 'garment-display', 'offset gallery doors'],
    ['garment-display', 'fitting-area', 'west fitting doors'], ['fitting-area', 'work-stock', 'stockroom doors'],
    ['garment-display', 'workroom', 'paired cutting-room access']],
  signature: 'An angled clutter-free orders hall feeds a long garment gallery with private fitting and cutting rooms under separate roof ridges.',
  ridges: [[3, 1, 17, 13, 'x', 2, 3], [11, 10, 30, 23, 'z', 2, 2], [2, 17, 15, 30, 'x', 2, 3], [22, 23, 34, 29, 'x', 3, 2]],
};

const inside = ([x0, z0, x1, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
const key = (x, y, z) => [x, y, z].join(',');
const liveMatching = new Map([[timber, 'live:wood'], ['pack1:002', 'live:stone']]);

export function buildTradePlan(plan) {
  const blueprint = buildCommerce(structuredClone(plan));
  const geometry = new Map();
  for (const cell of blueprint.voxels) {
    const { x, y, z, kind } = cell;
    if (kind === 'roof' && plan.courtyard && inside(plan.courtyard, x, z)) continue;
    if (kind !== 'roof' || y === 6) {
      geometry.set(key(x, y, z), cell);
      continue;
    }
    let rise = 0;
    for (const [x0, z0, x1, z1, axis, interval, limit] of plan.ridges) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const inset = axis === 'x' ? Math.min(x - x0, x1 - x) : Math.min(z - z0, z1 - z);
      rise = Math.max(rise, Math.min(limit, Math.floor(inset / interval)));
    }
    for (let dy = 0; dy <= rise; dy++) {
      geometry.set(key(x, y + dy, z), {
        x, y: y + dy, z, kind, material: timber, role: dy === rise ? 'deck-backed timber cover' : 'full roof backing',
      });
    }
  }
  blueprint.openings = blueprint.openings.filter(({ x, y, z, type }) => {
    if (type !== 'window') return true;
    const at = key(x, y, z);
    const [dx, dz] = geometry.get(at).orientation % 2 === 0 ? [1, 0] : [0, 1];
    if (geometry.get(key(x + dx, y, z + dz))?.kind === 'wall' && geometry.get(key(x - dx, y, z - dz))?.kind === 'wall') return true;
    geometry.set(at, { x, y, z, material: timber, kind: 'wall', role: 'exterior' });
    return false;
  });
  blueprint.voxels = [...geometry.values()].sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  blueprint.nativeMaterialOverrides = blueprint.voxels.flatMap(({ x, y, z, material }) =>
    liveMatching.has(material) ? [{ at: [x, y, z], asset: liveMatching.get(material) }] : []);
  blueprint.unresolvedDependencies = blueprint.unresolvedDependencies.filter(row => row.ref !== 'pack3:023');
  blueprint.routeTargets = blueprint.routeTargets.map(row => ({ ...row, y: 2 }));
  blueprint.roof = {
    form: plan.courtyard ? 'An open square surrounded by independent covered vendor wings' : 'Interlocking stepped gables on a continuous timber deck',
    physicalSpanQualified: false,
  };
  if (plan.courtyard) blueprint.openCourtyard = [...plan.courtyard];
  validateBlueprint(blueprint);
  return blueprint;
}

export function buildFrostfolioBookshop() { return buildTradePlan(frostfolio); }
export function buildBasaltcutButcher() { return buildTradePlan(basaltcut); }
export function buildGoldleafJeweler() { return buildTradePlan(goldleaf); }
export function buildAlderfairMarket() { return buildTradePlan(alderfair); }
export function buildSnowspokeMarket() { return buildTradePlan(snowspoke); }
export function buildRimstitchTailor() { return buildTradePlan(rimstitch); }

export function buildWorkshopMarketCohort() {
  return [frostfolio, basaltcut, goldleaf, alderfair, snowspoke, rimstitch].map(buildTradePlan);
}
