import { buildCommerce } from '../builder-4/session15-trade.mjs';
import { validateBlueprint } from '../roadmap-2b/schema.mjs';

const oak = 'pack2:013';
const counter = 'pack5:086';
const shelf = 'pack5:084';
const bin = 'pack4:057';
const seat = 'pack4:058';
const table = 'pack4:059';

const bookshop = {
  category: 'bookshop', biome: 'enchanted-forest', size: 'medium', variation: 2,
  title: 'Fenwillow Cross-Lantern Bookshop',
  extents: { x: 44, y: 13, z: 37 },
  parts: [[29, 1, 41, 15], [12, 8, 31, 21], [2, 13, 15, 29], [16, 20, 29, 35], [13, 2, 22, 8]],
  entry: [[34, 1], [35, 1]],
  partitions: [
    ['x', 30, 8, 15, [11, 12]], ['z', 8, 13, 22, [17, 18]],
    ['x', 13, 13, 21, [17, 18]], ['z', 21, 16, 29, [22, 23]],
  ],
  posts: [[36, 7], [36, 12], [24, 11], [19, 14], [25, 18], [8, 16], [8, 22], [10, 25],
    [21, 25], [26, 28], [20, 31], [20, 5]],
  fixtures: [
    [37, 5, 'service counter', counter], [32, 7, 'new releases', shelf],
    [16, 13, 'reference shelf', shelf], [21, 16, 'shared reading table', table],
    [27, 17, 'reading seat', seat], [5, 16, 'folio shelf', shelf],
    [5, 20, 'folio shelf', shelf], [5, 24, 'folio shelf', shelf],
    [10, 21, 'catalogue table', table], [18, 25, 'binding table', table],
    [24, 31, 'paper store', bin], [15, 5, 'archive cabinet', shelf],
  ],
  decor: [[33, 4], [27, 10], [14, 19], [4, 27], [27, 33], [18, 6]],
  rooms: [
    ['Roadside book counter', ['sales-floor', 'service-counter'], [31, 2, 40, 14], [35, 9]],
    ['Cross-lit reading room', ['reading-area'], [14, 9, 29, 20], [23, 15]],
    ['West stack gallery', ['bookshelves'], [3, 14, 12, 28], [7, 21]],
    ['South conservation workroom', ['conservation'], [17, 22, 28, 34], [23, 28]],
    ['North folio alcove', ['rare-folios'], [14, 3, 21, 7], [17, 5]],
  ],
  links: [
    ['exterior', 'sales-floor', 'north double door'], ['sales-floor', 'reading-area', 'east double opening'],
    ['reading-area', 'bookshelves', 'west double opening'], ['reading-area', 'conservation', 'south double opening'],
    ['reading-area', 'rare-folios', 'north double opening'],
  ],
  signature: 'An elongated reading spine joins a separate arrival hall to west book stacks, a north folio alcove and a deep south conservation wing.',
  ridges: [
    { bounds: [13, 8, 29, 21], axis: 'z', interval: 2, maxRise: 3 },
    { bounds: [30, 1, 41, 15], axis: 'x', interval: 2, maxRise: 2 },
    { bounds: [16, 22, 29, 35], axis: 'x', interval: 3, maxRise: 2 },
  ],
};

const butcher = {
  category: 'butcher', biome: 'desert', size: 'small', variation: 1,
  title: 'Redwash Offset Provision House',
  extents: { x: 31, y: 11, z: 28 },
  parts: [[3, 2, 18, 11], [13, 9, 24, 19], [3, 13, 14, 25], [17, 18, 29, 26]],
  entry: [[9, 2], [10, 2]],
  partitions: [
    ['z', 11, 13, 18, [15, 16]], ['x', 14, 13, 19, [16, 17]], ['z', 19, 17, 24, [20, 21]],
  ],
  posts: [[7, 6], [14, 7], [18, 9], [20, 13], [18, 16], [8, 18], [10, 22], [25, 21], [23, 24]],
  fixtures: [
    [5, 4, 'service counter', counter], [11, 5, 'provision display', 'pack5:087'],
    [16, 5, 'order bench', seat], [21, 11, 'cutting table', table],
    [22, 16, 'packing table', table], [5, 16, 'cold stock crate', bin],
    [5, 21, 'cold stock crate', bin], [12, 23, 'sealed cold stock', bin],
    [27, 21, 'loading bench', seat], [27, 24, 'outgoing order crate', bin],
  ],
  decor: [[5, 8], [17, 14], [6, 24], [25, 25]],
  rooms: [
    ['North public counter', ['sales-floor', 'service-counter'], [4, 3, 17, 10], [10, 7]],
    ['Central cutting and packing bay', ['butcher-workspace'], [15, 12, 23, 18], [19, 15]],
    ['West cold stock room', ['cold-storage'], [4, 14, 13, 24], [9, 20]],
    ['Southeast dispatch room', ['dispatch'], [18, 20, 28, 25], [22, 22]],
  ],
  links: [
    ['exterior', 'sales-floor', 'north double door'], ['sales-floor', 'butcher-workspace', 'screened two-cell opening'],
    ['butcher-workspace', 'cold-storage', 'west double opening'], ['butcher-workspace', 'dispatch', 'south service opening'],
  ],
  signature: 'Offset receiving and shipping rooms keep the public counter separate from the cutting bay and deep west cold store.',
  ridges: [
    { bounds: [3, 2, 18, 11], axis: 'z', interval: 2, maxRise: 2 },
    { bounds: [17, 18, 29, 26], axis: 'z', interval: 3, maxRise: 1 },
  ],
};

const playhouse = {
  category: 'theater', biome: 'mountain', size: 'small', variation: 2,
  title: 'Cragwick Cross-Aisle Playhouse',
  extents: { x: 36, y: 14, z: 39 },
  parts: [[8, 1, 24, 10], [3, 8, 29, 24], [7, 22, 25, 35], [18, 31, 34, 37], [0, 17, 7, 26]],
  entry: [[15, 1], [16, 1]],
  partitions: [
    ['z', 10, 8, 24, [15, 16]], ['x', 6, 17, 24, [20, 21]],
    ['z', 24, 7, 25, [10, 11, 14, 15, 16, 17, 22, 23]], ['x', 25, 31, 35, [32, 33]],
  ],
  posts: [[11, 5], [21, 5], [8, 12], [13, 14], [20, 14], [25, 12],
    [9, 17], [13, 19], [20, 19], [25, 17], [9, 22], [20, 22], [26, 21],
    [4, 22], [9, 27], [13, 26], [23, 27], [10, 32], [17, 32], [21, 34], [28, 34], [31, 35]],
  fixtures: [
    [10, 4, 'ticket counter', counter], [22, 7, 'foyer seat', seat],
    ...[13, 17, 21].flatMap(z => [10, 11, 12, 21, 22, 23].map(x => [x, z, 'audience seat', seat])),
    [27, 33, 'backstage table', table], [31, 33, 'costume trunk', bin], [2, 24, 'rehearsal table', table],
  ],
  decor: [[9, 6], [23, 6], [7, 15], [26, 16], [7, 25], [24, 25], [32, 35], [2, 20]],
  rooms: [
    ['North ticket foyer', ['public-circulation'], [9, 2, 23, 9], [15, 5]],
    ['Cross-aisle auditorium', ['audience-area'], [7, 11, 28, 23], [16, 18]],
    ['Raised performance stage', ['stage'], [10, 27, 22, 30], [16, 29, 3]],
    ['East costume and backstage store', ['backstage'], [26, 32, 33, 36], [29, 35]],
    ['West rehearsal gallery', ['rehearsal'], [1, 18, 5, 25], [3, 23]],
  ],
  links: [
    ['exterior', 'public-circulation', 'north double door'], ['public-circulation', 'audience-area', 'central double opening'],
    ['audience-area', 'stage', 'cross-aisle and four stage stairs'], ['stage', 'backstage', 'east wing opening'],
    ['audience-area', 'rehearsal', 'west double opening'],
  ],
  signature: 'A transverse audience chamber with divided seating feeds a raised stage, with independent east backstage and west rehearsal wings.',
  ridges: [
    { bounds: [3, 10, 29, 24], axis: 'x', interval: 3, maxRise: 4 },
    { bounds: [7, 22, 25, 35], axis: 'z', interval: 2, maxRise: 2 },
    { bounds: [8, 1, 24, 9], axis: 'z', interval: 3, maxRise: 1 },
  ],
};

const position = ({ x, y, z }) => `${x},${y},${z}`;
function buildOriginal(plan) {
  const result = buildCommerce(structuredClone(plan));
  const cells = new Map();
  for (const cell of result.voxels) {
    if (cell.kind !== 'roof' || cell.y !== 7) {
      cells.set(position(cell), cell);
      continue;
    }
    const { x, z } = cell;
    let rise = 0;
    for (const { bounds: [x0, z0, x1, z1], axis, interval, maxRise } of plan.ridges) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const inset = axis === 'x' ? Math.min(x - x0, x1 - x) : Math.min(z - z0, z1 - z);
      rise = Math.max(rise, Math.min(maxRise, Math.floor(inset / interval)));
    }
    for (let step = 0; step < rise; step++) {
      const backing = { x, y: 7 + step, z, kind: 'roof', material: oak, role: 'stacked roof backing' };
      cells.set(position(backing), backing);
    }
    const covering = { ...cell, y: cell.y + rise };
    cells.set(position(covering), covering);
  }
  if (result.category === 'theater') {
    function placeStageCell(x, z, kind, material, role) {
      const cell = { x, y: 2, z, kind, material, role, orientation: 0 };
      const at = position(cell);
      if (cells.has(at) || cells.get(`${x},1,${z}`)?.kind !== 'floor') throw new Error(`Stage lacks clear footing at ${at}`);
      cells.set(at, cell);
    }
    for (let z = 27; z <= 30; z++) {
      for (let x = 10; x <= 22; x++) placeStageCell(x, z, 'floor', oak, 'raised stage deck');
    }
    for (let x = 14; x <= 17; x++) placeStageCell(x, 26, 'stair', 'pack2:017', 'stage stair');
    result.unresolvedDependencies.push({
      ref: 'pack2:017', issue: 'Confirm stair transitions and native host qualification',
    });
  }
  result.voxels = [...cells.values()].sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  result.routeTargets = plan.rooms.map(([name, , , [x, z, y = 2]]) => ({ name, x, y, z }));
  result.roof = { form: 'Stepped timber ridges over continuous bearing deck', physicalSpanQualified: false };
  validateBlueprint(result);
  return result;
}

export function buildFenwillowBookshop() {
  return buildOriginal(bookshop);
}

export function buildRedwashProvisionHouse() {
  return buildOriginal(butcher);
}

export function buildCragwickPlayhouse() {
  return buildOriginal(playhouse);
}
