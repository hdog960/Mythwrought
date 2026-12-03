import { buildCommerce } from '../builder-4/session15-trade.mjs';
import { validateBlueprint } from '../roadmap-2b/schema.mjs';

const timber = 'pack2:013';
const seat = 'pack4:058';
const table = 'pack4:059';
const crate = 'pack4:057';
const barrel = 'pack4:056';
const counter = 'pack5:086';
const display = 'pack5:087';

const mossknife = {
  category: 'butcher', biome: 'enchanted-forest', size: 'small', variation: 3,
  title: 'Mossknife Cold Ledger Butcher',
  extents: { x: 34, y: 13, z: 33 },
  parts: [[2, 1, 15, 12], [3, 10, 29, 23], [19, 4, 31, 13], [17, 22, 32, 31]],
  entry: [[8, 1], [9, 1]],
  partitions: [
    ['z', 12, 3, 15, [8, 9]], ['z', 12, 19, 29, [24, 25]],
    ['x', 17, 10, 22, [16, 17]], ['z', 23, 17, 29, [22, 23]],
  ],
  posts: [[5, 5], [12, 7], [7, 9], [21, 8], [26, 7], [28, 10], [7, 16], [11, 16], [14, 19],
    [21, 15], [25, 16], [27, 20], [21, 26], [26, 27], [29, 26]],
  fixtures: [
    [6, 5, 'sales counter', counter], [10, 4, 'provision display', display],
    [13, 9, 'customer waiting seat', seat], [7, 15, 'cutting block', table],
    [12, 18, 'packing bench', table], [22, 18, 'sealed stock crate', crate],
    [28, 17, 'stock barrels', barrel], [22, 6, 'cool stock shelf', crate],
    [28, 8, 'cool stock barrel', barrel], [24, 26, 'dispatch ledger', counter],
    [28, 29, 'outgoing crate', crate],
  ],
  decor: [[4, 3], [13, 6], [5, 20], [20, 14], [28, 21], [24, 6], [20, 28]],
  rooms: [
    ['North counter and display', ['sales-floor', 'service-counter'], [3, 2, 14, 11], [9, 8]],
    ['West cutting room', ['butcher-workspace'], [4, 13, 16, 22], [10, 17]],
    ['East weighing and holding room', ['holding'], [18, 13, 28, 22], [23, 17]],
    ['Recessed north cold room', ['cold-storage'], [20, 5, 30, 11], [25, 9]],
    ['South dispatch depot', ['dispatch'], [18, 24, 31, 30], [25, 27]],
  ],
  links: [
    ['exterior', 'sales-floor', 'north double door'], ['sales-floor', 'butcher-workspace', 'paired rear opening'],
    ['butcher-workspace', 'holding', 'cross passage'], ['holding', 'cold-storage', 'cold room entrance'],
    ['holding', 'dispatch', 'double dispatch opening'],
  ],
  signature: 'Sales, cutting, weighing and dispatch form a bent route around a recessed cold-room wing.',
  ridges: [[2, 1, 15, 12, 'x', 2, 3], [19, 4, 31, 13, 'z', 2, 2], [17, 23, 32, 31, 'x', 2, 4]],
};

const cairnfacet = {
  category: 'jeweler', biome: 'mountain', size: 'small', variation: 2,
  title: 'Cairnfacet Jewel Gallery',
  extents: { x: 35, y: 13, z: 30 },
  parts: [[12, 1, 22, 11], [1, 8, 25, 17], [6, 16, 18, 28], [23, 11, 33, 25]],
  entry: [[16, 1], [17, 1]],
  partitions: [
    ['z', 11, 12, 22, [16, 17]], ['x', 23, 11, 17, [13, 14]],
    ['z', 17, 6, 18, [11, 12]], ['x', 8, 8, 16, [12, 13]],
  ],
  posts: [[15, 5], [19, 8], [4, 12], [11, 12], [15, 13], [19, 14], [26, 14],
    [30, 14], [28, 18], [27, 22], [30, 22], [9, 20], [14, 21], [10, 25], [15, 25]],
  fixtures: [
    [14, 4, 'entry counter', counter], [19, 5, 'featured stones', display],
    [12, 14, 'long jewelry display', display], [18, 13, 'consultation seat', seat],
    [4, 14, 'appointment bench', seat], [7, 10, 'inspection table', table],
    [28, 15, 'lapidary workbench', table], [30, 19, 'secure lapidary cabinet', crate],
    [27, 23, 'polishing table', table], [13, 22, 'vault dispatch counter', counter], [16, 25, 'vault chest', crate],
  ],
  decor: [[13, 7], [20, 4], [4, 10], [10, 14], [26, 16], [31, 23], [8, 24]],
  rooms: [
    ['High street service counter', ['sales-floor', 'service-counter'], [13, 2, 21, 10], [17, 8]],
    ['Cross-lit jewel gallery', ['jewelry-display'], [9, 9, 22, 16], [16, 15]],
    ['West appointment room', ['appointments'], [2, 9, 7, 16], [5, 13]],
    ['East lapidary workroom', ['secure-workroom'], [24, 12, 32, 24], [29, 20]],
    ['South secure inventory', ['stock-storage'], [7, 18, 17, 27], [12, 24]],
  ],
  links: [
    ['exterior', 'sales-floor', 'north double door'], ['sales-floor', 'jewelry-display', 'gallery threshold'],
    ['jewelry-display', 'appointments', 'west paired opening'], ['jewelry-display', 'secure-workroom', 'east secured opening'],
    ['jewelry-display', 'stock-storage', 'south paired opening'],
  ],
  signature: 'A narrow ridge entry overlooks the cross-lit gallery, with a broad lapidary workshop opposite a separate appointment room.',
  ridges: [[12, 1, 22, 11, 'z', 2, 2], [1, 8, 25, 17, 'z', 2, 2], [23, 11, 33, 25, 'x', 2, 3], [6, 17, 18, 28, 'x', 2, 3]],
};

const hoarfold = {
  category: 'tailor', biome: 'snow', size: 'small', variation: 4,
  title: 'Hoarfold Winter Garment House',
  extents: { x: 34, y: 13, z: 34 },
  parts: [[23, 1, 32, 14], [7, 10, 28, 22], [1, 18, 17, 32], [14, 23, 31, 30]],
  entry: [[27, 1], [28, 1]],
  partitions: [
    ['x', 24, 10, 14, [11, 12]], ['z', 18, 7, 28, [11, 12, 21, 22]],
    ['x', 15, 19, 30, [24, 25]], ['z', 24, 16, 30, [21, 22]],
  ],
  posts: [[26, 5], [29, 9], [12, 13], [17, 14], [21, 14], [25, 16], [11, 21], [5, 22],
    [7, 26], [11, 27], [12, 30], [19, 21], [24, 21], [20, 26], [25, 27], [28, 27]],
  fixtures: [
    [29, 4, 'tailor order counter', counter], [25, 7, 'display shelf', display],
    [11, 15, 'fabric display table', table], [15, 13, 'finished garment display', display],
    [19, 15, 'pattern consultation seat', seat], [4, 24, 'fitting seat', seat],
    [8, 28, 'folded garments chest', crate], [10, 24, 'fitting table', table],
    [20, 20, 'cutting table', table], [26, 20, 'sewing table', table],
    [19, 28, 'winter cloth stock', crate], [29, 28, 'finished coat stock', crate],
  ],
  decor: [[25, 4], [30, 10], [10, 12], [18, 16], [6, 20], [3, 28], [19, 27], [29, 25]],
  rooms: [
    ['Storm entrance and orders', ['sales-floor', 'service-counter'], [25, 2, 31, 13], [27, 8]],
    ['Garment and bolt gallery', ['garment-display'], [8, 11, 23, 17], [17, 16]],
    ['West fitting and alterations', ['fitting-area'], [2, 19, 14, 31], [9, 26]],
    ['Drafting and sewing room', ['sewing-workroom'], [16, 19, 27, 23], [22, 20]],
    ['Rear cloth store', ['cloth-storage'], [16, 25, 30, 29], [23, 27]],
  ],
  links: [
    ['exterior', 'sales-floor', 'sheltered north doors'], ['sales-floor', 'garment-display', 'west gallery opening'],
    ['garment-display', 'fitting-area', 'west fitting entrance'], ['garment-display', 'sewing-workroom', 'south workshop doors'],
    ['sewing-workroom', 'cloth-storage', 'stock room doors'],
  ],
  signature: 'The order wing shields a crosswise garment gallery, with the fitting room offset from a narrow heated sewing wing and cloth store.',
  ridges: [[23, 1, 32, 14, 'z', 2, 3], [7, 10, 28, 22, 'x', 2, 3], [1, 18, 17, 32, 'z', 2, 3], [15, 23, 31, 30, 'x', 3, 2]],
};

const amberstep = {
  category: 'temple', biome: 'desert', size: 'small', variation: 4,
  title: 'Amberstep Court of Offerings',
  extents: { x: 40, y: 13, z: 33 },
  parts: [[5, 1, 15, 15], [3, 10, 33, 21], [25, 15, 37, 29], [7, 20, 21, 31]],
  entry: [[9, 1], [10, 1]],
  partitions: [
    ['z', 12, 5, 15, [9, 10]], ['x', 25, 15, 21, [17, 18]],
    ['z', 21, 7, 21, [13, 14]], ['x', 11, 13, 20, [16, 17]],
  ],
  posts: [[8, 5], [12, 8], [6, 15], [7, 18], [12, 19], [16, 18], [18, 11], [22, 11], [22, 18],
    [27, 13], [30, 17], [34, 19], [28, 23], [32, 25], [34, 27], [11, 25], [16, 25], [19, 28]],
  fixtures: [
    [8, 7, 'arrival bench', seat], [11, 4, 'arrival bench', seat],
    [7, 14, 'offering preparation table', table], [8, 19, 'offering vessel crate', crate],
    [13, 15, 'courtyard stone bench', seat], [21, 16, 'courtyard stone bench', seat],
    [30, 20, 'altar-side bench', seat], [35, 22, 'altar-side bench', seat],
    [32, 24, 'offering altar', 'pack1:002'], [15, 27, 'records table', table], [18, 25, 'records chest', crate],
  ],
  decor: [[7, 3], [13, 9], [8, 17], [14, 13], [20, 17], [23, 14], [29, 15], [32, 22], [12, 28]],
  rooms: [
    ['West pilgrim approach', ['public-circulation'], [6, 2, 14, 11], [10, 7]],
    ['Open offering court', ['ceremonial-space'], [12, 13, 24, 20], [17, 16]],
    ['West offering preparation', ['preparation'], [4, 13, 10, 20], [8, 15]],
    ['Raised eastern altar roof', ['altar'], [26, 16, 36, 28], [31, 23]],
    ['South records chamber', ['votive-records'], [8, 22, 20, 30], [14, 25]],
  ],
  links: [
    ['exterior', 'public-circulation', 'north double door'], ['public-circulation', 'ceremonial-space', 'procession opening'],
    ['ceremonial-space', 'preparation', 'west double opening'], ['ceremonial-space', 'altar', 'east procession opening'],
    ['ceremonial-space', 'votive-records', 'south double opening'],
  ],
  signature: 'Two paths skirt the offering court, opening east to a raised roof above the altar and south to a lower records chamber.',
  ridges: [[5, 1, 15, 12, 'x', 2, 2], [25, 15, 37, 29, 'z', 2, 3], [7, 21, 21, 31, 'x', 2, 3]],
  courtyard: [14, 13, 21, 16],
};

const willowcue = {
  category: 'theater', biome: 'temperate', size: 'small', variation: 2,
  title: 'Willowcue Lantern Playhouse',
  extents: { x: 37, y: 14, z: 35 },
  parts: [[3, 1, 15, 14], [5, 11, 31, 24], [18, 22, 34, 32], [7, 24, 20, 33]],
  entry: [[9, 1], [10, 1]],
  partitions: [
    ['z', 14, 5, 15, [9, 10]], ['z', 24, 7, 31, [12, 13, 23, 24, 25, 26]],
    ['x', 19, 25, 32, [29, 30]],
  ],
  posts: [[6, 6], [12, 7], [8, 11], [13, 12], [8, 17], [12, 18], [17, 15], [20, 17], [24, 15],
    [27, 18], [28, 22], [17, 22], [22, 21], [30, 27], [24, 29], [31, 30], [11, 27], [15, 30]],
  fixtures: [
    [7, 5, 'ticket counter', counter], [12, 10, 'foyer bench', seat],
    ...[16, 19, 22].flatMap(z => [10, 11, 24, 25, 26].map(x => [x, z, 'audience seat', seat])),
    [11, 30, 'costume trunk', crate], [16, 27, 'set preparation table', table],
    [32, 26, 'performer bench', seat], [33, 30, 'props chest', crate],
  ],
  decor: [[5, 4], [13, 9], [7, 15], [30, 14], [9, 20], [18, 18], [29, 21], [32, 29], [9, 28]],
  rooms: [
    ['West ticket foyer', ['public-circulation'], [4, 2, 14, 13], [10, 8]],
    ['Bifurcated audience room', ['audience-area'], [6, 12, 30, 23], [16, 19]],
    ['Raised lantern stage', ['stage'], [21, 25, 29, 28], [26, 27, 3]],
    ['South costume and set room', ['backstage'], [8, 25, 18, 32], [13, 28]],
    ['East performer holding bay', ['performer-space'], [30, 25, 33, 31], [32, 28]],
  ],
  links: [
    ['exterior', 'public-circulation', 'north double doors'], ['public-circulation', 'audience-area', 'foyer double opening'],
    ['audience-area', 'stage', 'four stage stairs'], ['audience-area', 'backstage', 'service opening'],
    ['stage', 'performer-space', 'east stage edge'],
  ],
  signature: 'An off-axis ticket foyer joins a cross-aisle audience room with a short raised stage and two rear service wings.',
  ridges: [[3, 1, 15, 13, 'x', 2, 2], [5, 11, 31, 24, 'z', 2, 3], [18, 24, 34, 32, 'x', 2, 3]],
  stage: { deck: [21, 26, 29, 28], stair: [23, 26, 25] },
};

const contains = ([x0, z0, x1, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
const nativeMaterials = new Map([[timber, 'live:wood'], ['pack1:002', 'live:stone']]);

function buildRegionalVenue(plan) {
  const blueprint = buildCommerce(structuredClone(plan));
  const cells = new Map();
  const put = cell => {
    const at = [cell.x, cell.y, cell.z].join(',');
    if (cells.has(at)) throw new Error(`${plan.title} overlaps at ${at}`);
    cells.set(at, cell);
  };
  for (const cell of blueprint.voxels) {
    const { x, y, z, kind } = cell;
    if (kind !== 'roof') {
      put(cell);
      continue;
    }
    if (plan.courtyard && contains(plan.courtyard, x, z)) continue;
    if (y === 6) {
      put(cell);
      continue;
    }
    let rise = 0;
    for (const [x0, z0, x1, z1, axis, interval, cap] of plan.ridges) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const inset = axis === 'x' ? Math.min(x - x0, x1 - x) : Math.min(z - z0, z1 - z);
      rise = Math.max(rise, Math.min(cap, Math.floor(inset / interval)));
    }
    for (let dy = 0; dy <= rise; dy++) put({
      x, y: y + dy, z, kind, material: timber,
      role: dy === rise ? 'deck-backed timber cover' : 'full roof backing',
    });
  }
  if (plan.stage) {
    const stageCell = (x, z, kind, material, role) => {
      if (cells.get([x, 1, z].join(','))?.kind !== 'floor') throw new Error(`Stage lacks footing at ${x},${z}`);
      put({ x, y: 2, z, kind, material, role, orientation: 0 });
    };
    const { deck: [x0, z0, x1, z1], stair: [left, right, approachZ] } = plan.stage;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      stageCell(x, z, 'floor', timber, 'raised stage deck');
    }
    for (let x = left; x <= right; x++) stageCell(x, approachZ, 'stair', 'pack2:017', 'stage stair');
    blueprint.unresolvedDependencies.push({ ref: 'pack2:017', issue: 'Native stage transitions and host qualification' });
  }
  blueprint.openings = blueprint.openings.filter(opening => {
    if (opening.type !== 'window') return true;
    const { x, y, z } = opening;
    const at = [x, y, z].join(',');
    const window = cells.get(at);
    const [dx, dz] = window.orientation % 2 === 0 ? [1, 0] : [0, 1];
    const jambs = [[x - dx, y, z - dz], [x + dx, y, z + dz]];
    if (jambs.every(jamb => cells.get(jamb.join(','))?.kind === 'wall')) return true;
    cells.set(at, { x, y, z, kind: 'wall', material: timber, role: 'exterior' });
    return false;
  });
  blueprint.voxels = [...cells.values()].sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  blueprint.unresolvedDependencies = blueprint.unresolvedDependencies.filter(row => row.ref !== 'pack3:023');
  blueprint.nativeMaterialOverrides = blueprint.voxels.flatMap(({ x, y, z, material }) =>
    nativeMaterials.has(material) ? [{ at: [x, y, z], asset: nativeMaterials.get(material) }] : []);
  blueprint.routeTargets = plan.rooms.map(([name, , , [x, z, y = 2]]) => ({ name, x, y, z }));
  blueprint.roof = {
    form: plan.courtyard ? 'Roof tiers around an open offering court' : 'Stepped timber ridges on a continuous bearing deck',
    physicalSpanQualified: false,
  };
  if (plan.courtyard) blueprint.openCourtyard = [...plan.courtyard];
  validateBlueprint(blueprint);
  return blueprint;
}

export function buildMossknifeButcher() { return buildRegionalVenue(mossknife); }
export function buildCairnfacetJeweler() { return buildRegionalVenue(cairnfacet); }
export function buildHoarfoldTailor() { return buildRegionalVenue(hoarfold); }
export function buildAmberstepTemple() { return buildRegionalVenue(amberstep); }
export function buildWillowcuePlayhouse() { return buildRegionalVenue(willowcue); }

export function buildRegionalVenues() {
  return [buildMossknifeButcher(), buildCairnfacetJeweler(), buildHoarfoldTailor(), buildAmberstepTemple(), buildWillowcuePlayhouse()];
}
