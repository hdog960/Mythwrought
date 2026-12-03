import { validateBlueprint } from '../roadmap-2b/schema.mjs';
import { buildTradePlan } from './workshops-and-markets.mjs';

const counter = 'pack5:086';
const seat = 'pack4:058';
const table = 'pack4:059';
const chest = 'pack4:057';
const timber = 'pack2:013';
const stair = 'pack2:017';

const seating = (columns, rows) => rows.flatMap(z => columns.map(x => [x, z, 'audience bench', seat]));

function buildTheater(spec) {
  const { width, depth, entryX, rooms, links, platforms, stairs, ...plan } = spec;
  const blueprint = buildTradePlan({
    ...plan, category: 'theater', extents: { x: width, y: 13, z: depth },
    entry: [[entryX, 1], [entryX + 1, 1]],
    rooms: rooms.map(([name, use, bounds, target]) => [name, [use], bounds, target]),
    links: [['exterior', 'public-circulation', 'paired ticket entrance'], ...links],
  });
  const key = (x, y, z) => [x, y, z].join(',');
  const cells = new Map(blueprint.voxels.map(cell => [key(cell.x, cell.y, cell.z), cell]));
  function stageCell(x, z, kind, material, role) {
    const at = key(x, 2, z);
    if (cells.has(at) || cells.get(key(x, 1, z))?.kind !== 'floor') {
      throw new Error(`${blueprint.id} stage lacks clearance or footing at ${at}`);
    }
    cells.set(at, { x, y: 2, z, kind, material, role, orientation: 0 });
    if (kind === 'floor') blueprint.nativeMaterialOverrides.push({ at: [x, 2, z], asset: 'live:wood' });
  }
  for (const [x0, z0, x1, z1] of platforms) {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) stageCell(x, z, 'floor', timber, 'raised stage deck');
    }
  }
  for (const [x0, x1, z] of stairs) {
    for (let x = x0; x <= x1; x++) stageCell(x, z, 'stair', stair, 'stage stair');
  }
  blueprint.voxels = [...cells.values()].sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  blueprint.routeTargets = rooms.map(([name, , , [x, z, y = 2]]) => ({ name, x, y, z }));
  blueprint.unresolvedDependencies.push({ ref: stair, issue: 'Physical stage step transitions and host qualification' });
  if (plan.courtyard) blueprint.roof.form = 'Open audience court with covered stage and service wings';
  validateBlueprint(blueprint);
  return blueprint;
}

const sunfold = {
  title: 'Sunfold Open Court Theater', biome: 'desert', size: 'large', variation: 2, width: 45, depth: 40, entryX: 16,
  parts: [[9, 1, 26, 13], [10, 10, 33, 28], [1, 16, 14, 30], [31, 15, 43, 32], [12, 26, 33, 38]],
  partitions: [['z', 13, 10, 26, [16, 17]], ['x', 12, 16, 28, [21, 22]],
    ['x', 32, 15, 28, [21, 22]], ['z', 34, 12, 33, [20, 21, 28, 29]]],
  posts: [[12, 5], [16, 6], [20, 6], [23, 8], [14, 10], [20, 11], [24, 11], [15, 16],
    [20, 15], [26, 15], [29, 18], [15, 23], [20, 24], [28, 24], [31, 25], [22, 27],
    [5, 19], [8, 20], [5, 24], [9, 26], [7, 28], [36, 18], [40, 20], [36, 24], [40, 26],
    [36, 29], [39, 30], [13, 31], [31, 31], [16, 35], [23, 35], [30, 36]],
  fixtures: [[13, 6, 'ticket counter', counter], [21, 8, 'foyer bench', seat],
    ...seating([16, 17, 23, 24, 25, 27], [18, 21, 23]), [6, 20, 'performer rehearsal bench', seat],
    [8, 26, 'rehearsal table', table], [36, 20, 'costume order table', table], [40, 24, 'costume chest', chest],
    [37, 30, 'props crate', chest], [18, 36, 'stage preparation table', table], [27, 36, 'spare scenery chest', chest]],
  decor: [[11, 4], [22, 10], [15, 15], [21, 18], [26, 21], [15, 25], [29, 26], [8, 23], [38, 23], [25, 35]],
  rooms: [['Shaded north ticket hall', 'public-circulation', [10, 2, 25, 12], [17, 9]],
    ['Open banked audience court', 'audience-area', [13, 14, 31, 26], [21, 22]],
    ['Raised court stage', 'stage', [15, 28, 30, 32], [22, 29, 3]],
    ['West rehearsal wing', 'performer-space', [2, 17, 11, 29], [8, 24]],
    ['East costume and storage wing', 'costumes', [33, 16, 42, 31], [37, 25]],
    ['Rear scenery room', 'backstage', [13, 35, 32, 37], [25, 36]]],
  links: [['public-circulation', 'audience-area', 'paired court passage'], ['audience-area', 'stage', 'two stage stair banks'],
    ['audience-area', 'performer-space', 'west rehearsal doors'], ['audience-area', 'costumes', 'east costume doors'],
    ['audience-area', 'backstage', 'stage-side aisles to rear doors']],
  courtyard: [16, 17, 28, 22],
  platforms: [[15, 28, 30, 32]],
  stairs: [[17, 19, 27], [25, 27, 27]],
  ridges: [[9, 1, 26, 13, 'x', 2, 3], [1, 16, 12, 30, 'z', 2, 2],
    [32, 15, 43, 32, 'x', 2, 3], [12, 29, 33, 38, 'z', 2, 3]],
  signature: 'A daylit audience court faces a wide twin stair stage with open side aisles to separate costume and rehearsal rooms.',
};

const redclay = {
  title: 'Redclay Cross Stage Playhouse', biome: 'desert', size: 'large', variation: 3, width: 46, depth: 39, entryX: 31,
  parts: [[24, 1, 41, 15], [13, 10, 31, 27], [1, 14, 18, 29], [26, 19, 44, 35], [10, 25, 26, 37]],
  partitions: [['x', 26, 10, 15, [12, 13]], ['x', 16, 14, 27, [18, 19]],
    ['x', 28, 19, 27, [22, 23]], ['z', 27, 10, 26, [19, 20]], ['z', 30, 26, 44, [31, 32]]],
  posts: [[28, 5], [32, 6], [36, 6], [38, 9], [31, 11], [36, 12],
    [18, 13], [22, 13], [20, 17], [24, 17], [19, 24], [24, 24], [26, 25],
    [5, 17], [10, 17], [7, 21], [12, 22], [6, 26], [11, 26], [14, 26],
    [31, 20], [35, 20], [40, 22], [31, 26], [41, 27], [30, 32], [36, 32], [40, 33],
    [14, 30], [20, 31], [24, 33], [17, 34]],
  fixtures: [[29, 6, 'ticket counter', counter], [36, 8, 'entry bench', seat], ...seating([18, 21, 22, 25], [16, 20, 22]),
    [7, 18, 'rehearsal table', table], [9, 25, 'rehearsal bench', seat], [38, 22, 'east audience seat', seat],
    [37, 33, 'scenery chest', chest], [33, 32, 'backstage table', table],
    [16, 31, 'costume table', table], [22, 34, 'costume chest', chest]],
  decor: [[26, 4], [36, 10], [17, 15], [23, 19], [25, 23], [5, 22], [32, 23], [42, 29], [18, 33], [38, 32]],
  rooms: [['Northeast box office', 'public-circulation', [27, 2, 40, 14], [32, 8]],
    ['Cross-aisle audience hall', 'audience-area', [17, 12, 27, 26], [23, 21]],
    ['East offset raised stage', 'stage', [32, 25, 40, 29], [36, 27, 3]],
    ['West rehearsal wing', 'performer-space', [2, 15, 15, 28], [9, 23]],
    ['South costumes and props', 'costumes', [11, 28, 25, 36], [20, 33]],
    ['East backstage annex', 'backstage', [27, 31, 43, 34], [35, 33]]],
  links: [['public-circulation', 'audience-area', 'west box office passage'], ['audience-area', 'stage', 'east aisle stage stairs'],
    ['audience-area', 'performer-space', 'west rehearsal passage'], ['audience-area', 'costumes', 'south costume opening'],
    ['audience-area', 'backstage', 'east side aisle access']],
  platforms: [[32, 25, 40, 29], [33, 24, 36, 24]],
  stairs: [[33, 35, 23], [37, 39, 24]],
  ridges: [[24, 1, 41, 15, 'x', 2, 3], [13, 11, 29, 27, 'z', 2, 3], [1, 14, 16, 29, 'x', 2, 2],
    [29, 19, 44, 35, 'x', 2, 3], [10, 27, 26, 37, 'z', 2, 2]],
  signature: 'A cross-aisle hall turns east onto a staggered platform, with a rear prop annex and separate southwest costume room.',
};

const ochrelamp = {
  title: 'Ochrelamp Stepside Theater', biome: 'desert', size: 'small', variation: 1, width: 33, depth: 32, entryX: 9,
  parts: [[3, 1, 16, 12], [6, 9, 27, 23], [22, 14, 31, 29], [8, 20, 21, 30]],
  partitions: [['z', 12, 6, 16, [9, 10]], ['x', 24, 14, 23, [18, 19]], ['z', 26, 8, 21, [12, 13]]],
  posts: [[6, 5], [11, 6], [13, 9], [9, 10], [10, 15], [15, 14], [20, 14], [12, 19], [17, 19], [22, 19],
    [10, 22], [20, 24], [27, 18], [27, 22], [27, 26], [11, 28], [16, 28]],
  fixtures: [[7, 6, 'tickets table', counter], [12, 7, 'waiting bench', seat],
    ...seating([12, 13, 17, 18, 19], [16, 18]), [27, 19, 'props table', table], [28, 25, 'props chest', chest],
    [12, 28, 'costume bench', seat], [17, 27, 'wardrobe chest', chest]],
  decor: [[5, 4], [13, 10], [9, 15], [15, 17], [21, 17], [26, 17], [28, 27], [10, 27]],
  rooms: [['Low northwest ticket porch', 'public-circulation', [4, 2, 15, 11], [10, 8]],
    ['Compact two-block audience hall', 'audience-area', [7, 13, 23, 23], [15, 19]],
    ['Short raised stage', 'stage', [11, 21, 19, 24], [16, 22, 3]],
    ['East scenery wing', 'backstage', [25, 15, 30, 28], [27, 24]],
    ['South costume store', 'costumes', [9, 27, 20, 29], [14, 27]]],
  links: [['public-circulation', 'audience-area', 'paired foyer opening'], ['audience-area', 'stage', 'three center stairs'],
    ['audience-area', 'backstage', 'east scenery doors'], ['audience-area', 'costumes', 'aisle around stage']],
  platforms: [[11, 21, 19, 24]],
  stairs: [[14, 16, 20]],
  ridges: [[3, 1, 16, 12, 'x', 2, 2], [6, 12, 26, 23, 'z', 2, 2],
    [24, 14, 31, 29, 'x', 2, 1], [8, 24, 21, 30, 'z', 2, 1]],
  signature: 'A small ticket porch serves two compact seating blocks, with a short stair stage and separate scenery and wardrobe rooms.',
};

const gladecue = {
  title: 'Gladecue Three Bay Theater', biome: 'enchanted-forest', variation: 2, size: 'medium', width: 39, depth: 36, entryX: 19,
  parts: [[12, 1, 27, 13], [7, 10, 30, 25], [1, 17, 13, 30], [26, 17, 37, 31], [10, 23, 28, 34]],
  partitions: [['z', 13, 12, 27, [19, 20]], ['x', 11, 17, 25, [20, 21]],
    ['x', 28, 17, 25, [21, 22]], ['z', 30, 10, 28, [16, 17, 24, 25]]],
  posts: [[15, 5], [20, 6], [24, 8], [16, 10], [22, 10], [13, 16], [18, 15], [23, 16],
    [25, 20], [18, 21], [13, 22], [25, 24], [5, 20], [8, 22], [6, 26], [9, 28], [31, 19],
    [33, 21], [31, 25], [34, 26], [32, 28], [12, 28], [26, 28], [14, 32], [25, 32]],
  fixtures: [[16, 6, 'ticket desk', counter], [23, 8, 'foyer seat', seat],
    ...seating([14, 15, 20, 21, 23], [17, 20, 22]),
    [6, 21, 'rehearsal table', table], [7, 25, 'waiting bench', seat], [31, 21, 'wardrobe bench', seat],
    [34, 28, 'costume chest', chest], [17, 32, 'backstage table', table], [23, 32, 'scenery chest', chest]],
  decor: [[14, 4], [25, 10], [16, 16], [22, 18], [24, 21], [6, 23], [30, 23], [35, 27], [21, 33]],
  rooms: [['North forest foyer', 'public-circulation', [13, 2, 26, 12], [20, 9]],
    ['Three-bay audience room', 'audience-area', [12, 14, 27, 23], [19, 21]],
    ['Raised hooked stage', 'stage', [14, 24, 25, 28], [19, 26, 3]],
    ['West rehearsal bay', 'performer-space', [2, 18, 10, 29], [7, 24]],
    ['East dressing bay', 'costumes', [29, 18, 36, 30], [32, 23]],
    ['Rear scenery gallery', 'backstage', [11, 31, 27, 33], [20, 32]]],
  links: [['public-circulation', 'audience-area', 'paired audience doors'], ['audience-area', 'stage', 'staggered stage stairs'],
    ['audience-area', 'performer-space', 'west rehearsal doors'], ['audience-area', 'costumes', 'east costume doors'],
    ['audience-area', 'backstage', 'rear access around stage']],
  platforms: [[14, 24, 22, 28], [23, 25, 25, 28]],
  stairs: [[16, 19, 23], [23, 24, 24]],
  ridges: [[12, 1, 27, 13, 'x', 2, 3], [7, 13, 30, 25, 'z', 2, 3], [1, 17, 11, 30, 'x', 2, 2],
    [28, 17, 37, 31, 'z', 2, 2], [10, 25, 28, 34, 'x', 2, 2]],
  signature: 'A timber audience hall faces an offset platform extension, with rehearsal and dressing rooms opening across its separate side bays.',
};

const aldermask = {
  title: 'Aldermask Glade Playhouse', biome: 'enchanted-forest', size: 'small', variation: 3, width: 33, depth: 35, entryX: 23,
  parts: [[16, 1, 31, 13], [7, 10, 25, 24], [1, 15, 11, 28], [12, 21, 25, 33]],
  partitions: [['x', 19, 10, 13, [11, 12]], ['x', 9, 15, 24, [19, 20]], ['z', 27, 12, 25, [22, 23]]],
  posts: [[19, 5], [23, 6], [27, 7], [28, 10], [22, 11], [12, 13], [16, 14], [21, 15],
    [12, 18], [15, 21], [21, 20], [12, 23], [22, 23], [4, 18], [7, 20], [4, 24], [7, 25], [16, 29], [21, 30]],
  fixtures: [[21, 6, 'entry counter', counter], [27, 8, 'waiting bench', seat],
    ...seating([13, 14, 18, 19], [15, 18]), [5, 20, 'performer bench', seat], [6, 23, 'rehearsal table', table],
    [15, 30, 'prop work table', table], [22, 30, 'costume chest', chest]],
  decor: [[18, 4], [27, 10], [11, 15], [16, 18], [23, 17], [5, 22], [6, 26], [21, 28]],
  rooms: [['Off-axis east ticket porch', 'public-circulation', [20, 2, 30, 12], [24, 8]],
    ['Short audience glade hall', 'audience-area', [10, 13, 24, 21], [16, 20]],
    ['Deep narrow raised stage', 'stage', [14, 22, 20, 26], [17, 25, 3]],
    ['West rehearsal wing', 'performer-space', [2, 16, 8, 27], [5, 24]],
    ['Rear wardrobe and scenery store', 'backstage', [13, 28, 24, 32], [18, 31]]],
  links: [['public-circulation', 'audience-area', 'west porch passage'], ['audience-area', 'stage', 'center stage steps'],
    ['audience-area', 'performer-space', 'rehearsal doors'], ['audience-area', 'backstage', 'left and right stage aisles']],
  platforms: [[14, 22, 20, 26]],
  stairs: [[16, 18, 21]],
  ridges: [[16, 1, 31, 13, 'x', 2, 3], [9, 12, 25, 24, 'z', 2, 2],
    [1, 15, 9, 28, 'x', 2, 2], [12, 24, 25, 33, 'x', 2, 2]],
  signature: 'An offset forest porch and slim side rehearsal bay flank a narrow deep stage under a separate rear gable.',
};

const frostverse = {
  title: 'Frostverse Winter Cross-Aisle Theater', biome: 'snow', size: 'medium', variation: 2, width: 40, depth: 39, entryX: 10,
  parts: [[4, 1, 21, 15], [9, 12, 30, 29], [1, 18, 14, 33], [27, 16, 38, 30], [10, 25, 30, 37]],
  partitions: [['z', 14, 9, 21, [12, 13]], ['x', 12, 18, 29, [22, 23]],
    ['x', 28, 16, 29, [20, 21]], ['z', 33, 10, 30, [16, 17, 24, 25]]],
  posts: [[7, 5], [11, 5], [16, 6], [18, 9], [11, 11], [16, 12],
    [14, 17], [18, 17], [23, 16], [26, 19], [14, 22], [20, 24], [24, 22], [26, 24],
    [5, 21], [8, 21], [5, 25], [9, 28], [7, 30], [31, 19], [34, 20], [33, 23], [35, 25], [32, 27],
    [12, 30], [27, 30], [15, 34], [21, 34], [26, 35]],
  fixtures: [[8, 6, 'winter ticket counter', counter], [16, 8, 'warming bench', seat],
    ...seating([15, 16, 20, 21, 23], [18, 21, 23]), [6, 22, 'rehearsal worktable', table],
    [8, 27, 'performers bench', seat], [32, 21, 'costume table', table], [35, 27, 'winter costume chest', chest],
    [17, 34, 'set table', table], [24, 35, 'scenery chest', chest]],
  decor: [[6, 4], [17, 10], [14, 19], [19, 20], [25, 21], [6, 24], [34, 22], [36, 27], [20, 35]],
  rooms: [['Protected north ticket hall', 'public-circulation', [5, 2, 20, 13], [11, 8]],
    ['Covered winter cross-aisle', 'audience-area', [13, 15, 27, 27], [19, 22]],
    ['Raised winter stage', 'stage', [14, 28, 26, 31], [20, 30, 3]],
    ['West warmup room', 'performer-space', [2, 19, 11, 32], [7, 26]],
    ['East costume wing', 'costumes', [29, 17, 37, 29], [33, 22]],
    ['Enclosed rear scenery room', 'backstage', [11, 34, 29, 36], [20, 34]]],
  links: [['public-circulation', 'audience-area', 'paired lobby doors'], ['audience-area', 'stage', 'two stepped stage approaches'],
    ['audience-area', 'performer-space', 'left cross-aisle'], ['audience-area', 'costumes', 'right cross-aisle'],
    ['audience-area', 'backstage', 'side aisles around platform']],
  platforms: [[14, 28, 26, 31], [14, 27, 18, 27]],
  stairs: [[15, 17, 26], [23, 25, 27]],
  ridges: [[4, 1, 21, 15, 'x', 2, 3], [9, 15, 30, 29, 'x', 2, 3], [1, 18, 12, 33, 'z', 2, 2],
    [28, 16, 38, 30, 'x', 2, 2], [10, 28, 30, 37, 'z', 2, 3]],
  signature: 'A deep sheltered audience room places two stair banks at staggered positions on a covered stage between warmup and costume wings.',
};

const snowreel = {
  title: 'Snowreel Corner Stage Hall', biome: 'snow', size: 'small', variation: 3, width: 33, depth: 34, entryX: 14,
  parts: [[8, 1, 23, 13], [5, 10, 27, 24], [2, 17, 12, 29], [18, 21, 31, 32]],
  partitions: [['z', 13, 8, 23, [14, 15]], ['x', 10, 17, 24, [20, 21]], ['z', 28, 18, 31, [29, 30]]],
  posts: [[11, 5], [15, 6], [19, 7], [13, 10], [20, 11], [9, 14], [13, 16],
    [17, 16], [22, 16], [20, 22], [12, 22], [16, 23], [26, 20], [5, 20], [7, 23], [6, 26],
    [19, 27], [29, 26], [21, 30], [28, 30]],
  fixtures: [[12, 6, 'snow entry ticket desk', counter], [19, 8, 'warming seat', seat],
    ...seating([11, 12, 18, 19, 21, 22], [18, 20]),
    [6, 21, 'performer seat', seat], [5, 24, 'dressing table', table], [22, 30, 'prop table', table], [26, 30, 'costume chest', chest]],
  decor: [[10, 4], [18, 9], [12, 15], [17, 19], [23, 18], [6, 22], [8, 27], [25, 31]],
  rooms: [['Short warming foyer', 'public-circulation', [9, 2, 22, 12], [15, 8]],
    ['Small crosswise winter audience', 'audience-area', [11, 14, 26, 23], [17, 21]],
    ['Southeast raised corner stage', 'stage', [20, 24, 28, 27], [24, 26, 3]],
    ['West performers and costumes', 'performer-space', [3, 18, 9, 28], [7, 25]],
    ['Rear covered prop room', 'backstage', [19, 29, 30, 31], [25, 30]]],
  links: [['public-circulation', 'audience-area', 'warming foyer doors'], ['audience-area', 'stage', 'short southeast stage stairs'],
    ['audience-area', 'performer-space', 'warming west passage'], ['audience-area', 'backstage', 'east corner aisle']],
  platforms: [[20, 24, 28, 27]],
  stairs: [[22, 25, 23]],
  ridges: [[8, 1, 23, 13, 'x', 2, 3], [5, 12, 27, 24, 'z', 2, 2], [2, 17, 10, 29, 'x', 2, 1],
    [18, 23, 31, 32, 'x', 2, 2]],
  signature: 'A compact covered winter hall angles its audience toward a southeast corner stage with a short side route to its props room.',
};

export function buildSunfoldTheater() { return buildTheater(sunfold); }
export function buildRedclayTheater() { return buildTheater(redclay); }
export function buildOchrelampTheater() { return buildTheater(ochrelamp); }
export function buildGladecueTheater() { return buildTheater(gladecue); }
export function buildAldermaskTheater() { return buildTheater(aldermask); }
export function buildFrostverseTheater() { return buildTheater(frostverse); }
export function buildSnowreelTheater() { return buildTheater(snowreel); }

export function buildRegionalTheaterCohort() {
  return [sunfold, redclay, ochrelamp, gladecue, aldermask, frostverse, snowreel].map(buildTheater);
}
