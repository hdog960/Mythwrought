import { buildCommerce } from '../builder-4/session15-trade.mjs';
import { validateBlueprint } from '../roadmap-2b/schema.mjs';

const bench = 'pack4:058';
const table = 'pack4:059';
const timber = 'pack2:013';
const crate = 'pack4:057';

const desert = {
  category: 'temple', biome: 'desert', size: 'small', variation: 3,
  title: 'Sunshale Court of the Five Lamps',
  extents: { x: 36, y: 13, z: 36 },
  parts: [[9, 1, 24, 10], [8, 9, 25, 24], [2, 13, 11, 25], [23, 17, 32, 29], [9, 22, 24, 33]],
  entry: [[16, 1], [17, 1]],
  partitions: [
    ['z', 10, 9, 24, [15, 16]], ['x', 11, 13, 24, [17, 18]],
    ['x', 23, 17, 24, [20, 21]], ['z', 23, 9, 24, [16, 17]],
  ],
  posts: [[12, 6], [21, 7], [9, 15], [12, 14], [21, 13], [22, 17], [14, 20], [19, 21],
    [6, 17], [6, 21], [9, 25], [27, 21], [27, 25], [12, 26], [21, 26], [12, 29], [20, 30]],
  fixtures: [
    [13, 5, 'welcome seat', bench], [20, 5, 'welcome seat', bench],
    [5, 15, 'votive store', crate], [8, 20, 'preparation table', table],
    [28, 22, 'attendant table', table], [29, 25, 'linen crate', crate],
    [12, 28, 'side altar seat', bench], [21, 29, 'side altar seat', bench],
    [16, 29, 'ceremonial stone altar', 'pack1:002'],
  ],
  decor: [[11, 4], [22, 5], [14, 13], [20, 13], [14, 19], [20, 19], [17, 16], [13, 30], [19, 30]],
  rooms: [
    ['Wind-shaded entrance', ['public-circulation'], [10, 2, 23, 9], [16, 7]],
    ['Open five-lamp court', ['ceremonial-space'], [12, 11, 22, 22], [16, 17]],
    ['West votive preparation room', ['votive-storage'], [3, 14, 10, 24], [7, 18]],
    ['East attendant chamber', ['attendant-space'], [24, 18, 31, 28], [28, 24]],
    ['South altar hall', ['altar'], [10, 24, 23, 32], [15, 27]],
  ],
  links: [
    ['exterior', 'public-circulation', 'north double door'],
    ['public-circulation', 'ceremonial-space', 'inner court doors'],
    ['ceremonial-space', 'votive-storage', 'west opening'],
    ['ceremonial-space', 'attendant-space', 'east opening'],
    ['ceremonial-space', 'altar', 'south procession opening'],
  ],
  signature: 'Walled open court between a recessed arrival porch, two offset service rooms, and a southern stone altar.',
  courtyard: [14, 13, 20, 19],
  ridge: [12, 24, 21, 31],
};

const snow = {
  category: 'temple', biome: 'snow', size: 'small', variation: 3,
  title: 'Frostbloom Three-Lantern Sanctuary',
  extents: { x: 34, y: 13, z: 36 },
  parts: [[7, 1, 24, 11], [3, 9, 16, 24], [15, 11, 30, 27], [10, 24, 25, 33]],
  entry: [[13, 1], [14, 1]],
  partitions: [
    ['z', 11, 7, 24, [11, 12]], ['x', 15, 13, 22, [15, 16]],
    ['z', 24, 10, 24, [19, 20]], ['x', 24, 13, 23, [18, 19]],
  ],
  posts: [[11, 5], [17, 7], [22, 7], [7, 13], [10, 17], [8, 20], [19, 13], [20, 18],
    [19, 21], [27, 15], [28, 20], [27, 24], [13, 27], [18, 28], [22, 27], [18, 31]],
  fixtures: [
    [10, 6, 'winter entry bench', bench], [21, 5, 'winter entry bench', bench],
    [6, 15, 'ceremony bench', bench], [9, 18, 'ceremony bench', bench],
    [12, 20, 'ceremony bench', bench], [17, 16, 'lamp preparation table', table],
    [27, 18, 'attendant desk', table], [28, 23, 'warm linen chest', crate],
    [12, 31, 'altar-side bench', bench], [22, 31, 'altar-side bench', bench],
    [16, 30, 'ceremonial stone altar', 'pack1:002'],
  ],
  decor: [[9, 7], [18, 5], [7, 20], [14, 18], [23, 17], [28, 25], [15, 31], [20, 30]],
  rooms: [
    ['Snow-shedding vestibule', ['public-circulation'], [8, 2, 23, 10], [14, 7]],
    ['West processional nave', ['ceremonial-space'], [4, 12, 14, 23], [11, 15]],
    ['Heated lamp gallery', ['lamp-gallery'], [16, 12, 23, 23], [21, 17]],
    ['Winter attendants wing', ['attendant-space'], [25, 12, 29, 26], [27, 22]],
    ['Rear altar chamber', ['altar'], [11, 25, 24, 32], [17, 28]],
  ],
  links: [
    ['exterior', 'public-circulation', 'north double door'],
    ['public-circulation', 'ceremonial-space', 'west nave doors'],
    ['ceremonial-space', 'lamp-gallery', 'central passage'],
    ['lamp-gallery', 'attendant-space', 'east passage'],
    ['lamp-gallery', 'altar', 'rear passage'],
  ],
  signature: 'A roofed winter gate branches through a west nave and lamp gallery, with a tall rear sanctuary and an independent attendants wing.',
  ridge: [12, 23, 24, 32],
};

function buildTemple(plan) {
  const blueprint = buildCommerce(structuredClone(plan));
  const contains = ([x0, z0, x1, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  const cover = [];
  for (const cell of blueprint.voxels) {
    const { x, y, z, kind } = cell;
    if (kind === 'roof' && plan.courtyard && contains(plan.courtyard, x, z)) continue;
    if (kind === 'roof' && y === 7) {
      const rise = contains(plan.ridge, x, z)
        ? Math.min(3, Math.floor(Math.min(x - plan.ridge[0], plan.ridge[2] - x) / 2)) : 0;
      for (let i = 0; i < rise; i++) {
        cover.push({ x, y: y + i, z, kind: 'roof', material: timber, role: 'full roof backing' });
      }
      cover.push({ x, y: y + rise, z, kind: 'roof', material: timber, role: 'deck-backed timber cover' });
    } else cover.push(cell);
  }
  blueprint.voxels = cover.sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  // The legacy schema names the full-cube stone family. Native stone avoids
  // allocating a Manual14 fixture for every buried foundation cell.
  blueprint.nativeMaterialOverrides = blueprint.voxels.filter(cell => cell.material === 'pack1:002')
    .map(({ x, y, z }) => ({ at: [x, y, z], asset: 'live:stone' }));
  blueprint.unresolvedDependencies = blueprint.unresolvedDependencies.filter(row => row.ref !== 'pack3:023');
  blueprint.routeTargets = blueprint.routeTargets.map(row => ({ ...row, y: 2 }));
  blueprint.roof = { form: plan.courtyard ? 'Open central court and raised altar cover' : 'Continuous winter enclosure and raised sanctuary ridge',
    physicalSpanQualified: false };
  if (plan.courtyard) blueprint.openCourtyard = [...plan.courtyard];
  validateBlueprint(blueprint);
  return blueprint;
}

export function buildSunshaleFiveLamps() {
  return buildTemple(desert);
}

export function buildFrostbloomSanctuary() {
  return buildTemple(snow);
}
