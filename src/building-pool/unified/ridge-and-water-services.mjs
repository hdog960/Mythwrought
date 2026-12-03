import { sourcePlan } from '../roadmap-1b/m2-community-structures.mjs';

const stone = 'live:stone';
const timber = 'live:wood';
const table = 'pack4:059';
const bench = 'pack4:058';
const crate = 'pack4:057';
const barrel = 'pack4:056';
const counter = 'pack5:086';
const lantern = 'pack4:035';
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function* rectangle([x0, z0, x1, z1]) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) yield [x, z];
}

const cairnspring = {
  kind: 'bathhouse', biome: 'mountain', size: 'medium', index: 2,
  title: 'Cairnspring Twin Basin Baths', footprint: [38, 12, 31],
  program: 'The stone entrance and changing hall flank two separate plunge basins, with a warm rear chamber and open resting terrace.',
  walls: stone, cover: stone,
  wings: [
    { name: 'entrance hall', bounds: [9, 1, 28, 11], ridge: 'z', eave: 6 },
    { name: 'west bath', bounds: [2, 8, 15, 23], ridge: 'x', eave: 5 },
    { name: 'east bath', bounds: [23, 8, 35, 23], ridge: 'x', eave: 6 },
    { name: 'warm hall', bounds: [13, 10, 25, 22], ridge: 'x', eave: 5 },
    { name: 'rear warming room', bounds: [16, 22, 30, 29], ridge: 'z', eave: 6 },
  ],
  uncovered: [{ name: 'north apron', bounds: [16, 0, 23, 0] },
    { name: 'southwest resting terrace', bounds: [5, 24, 15, 28] }],
  segments: [[18, 2, 18, 9], [9, 10, 28, 10], [13, 11, 13, 21], [24, 11, 24, 21],
    [16, 22, 25, 22]],
  doors: [
    ['outside', 'reception', 16, 1, 0], ['reception', 'changing', 18, 6, 1],
    ['reception', 'warm-hall', 15, 10, 0], ['changing', 'warm-hall', 21, 10, 0],
    ['warm-hall', 'west-bath', 13, 14, 1], ['warm-hall', 'east-bath', 24, 16, 1],
    ['warm-hall', 'rear-warming', 20, 22, 0], ['west-bath', 'terrace', 9, 23, 0],
  ],
  rooms: [
    ['reception', 10, 2, 17, 9], ['changing', 19, 2, 27, 9],
    ['warm-hall', 14, 11, 23, 21], ['west-bath', 3, 11, 12, 22],
    ['east-bath', 25, 11, 34, 22], ['rear-warming', 17, 23, 29, 28],
    ['terrace', 5, 24, 15, 28],
  ],
  windows: [[12, 1, 'north'], [24, 1, 'north'], [2, 13, 'west'], [2, 19, 'west'],
    [35, 13, 'east'], [35, 19, 'east'], [18, 29, 'south'], [27, 29, 'south']],
  posts: [[12, 5], [21, 5], [25, 6], [6, 11], [10, 13], [4, 19], [10, 21], [16, 14], [21, 15],
    [17, 19], [21, 19], [27, 13], [32, 12], [31, 18], [28, 21], [19, 26], [24, 25], [27, 26]],
  fixtures: [[13, 4, bench, 'arrival bench'], [24, 4, crate, 'towel storage'],
    [18, 16, lantern, 'warm hall lantern'], [4, 16, bench, 'west plunge seat'],
    [31, 15, bench, 'east plunge seat'], [23, 26, table, 'warm drink table'],
    [9, 26, bench, 'terrace seat']],
  basins: [[6, 15, 10, 18, 8], [27, 15, 29, 20, 28]],
};

const netwillow = {
  kind: 'fishing-lodge', biome: 'enchanted-forest', size: 'small', index: 4,
  title: 'Netwillow Split Slip Lodge', footprint: [34, 12, 30],
  program: 'A timber weighing hall links a net-mending room and a cold store to separate drying and loading faces on a split quay.',
  walls: timber, cover: timber,
  wings: [
    { name: 'weighing office', bounds: [8, 1, 23, 11], ridge: 'z', eave: 6 },
    { name: 'work gallery', bounds: [5, 9, 27, 19], ridge: 'x', eave: 5 },
    { name: 'west net room', bounds: [1, 13, 12, 23], ridge: 'z', eave: 6 },
    { name: 'cold store', bounds: [20, 16, 31, 25], ridge: 'z', eave: 5 },
    { name: 'loading shed', bounds: [14, 18, 23, 24], ridge: 'x', eave: 6 },
  ],
  uncovered: [
    { name: 'arrival apron', bounds: [12, 0, 18, 0] },
    { name: 'loading quay', bounds: [14, 25, 19, 28] },
    { name: 'outer cold-store quay', bounds: [20, 26, 31, 28] },
    { name: 'net drying apron', bounds: [2, 24, 11, 27] },
  ],
  segments: [[8, 10, 23, 10], [11, 13, 11, 19], [20, 16, 20, 24], [14, 19, 19, 19]],
  doors: [
    ['outside', 'weighing', 15, 1, 0], ['weighing', 'gallery', 15, 10, 0],
    ['gallery', 'net-room', 11, 16, 1], ['gallery', 'cold-store', 20, 17, 1],
    ['gallery', 'loading-shed', 17, 19, 0], ['loading-shed', 'quay', 17, 24, 0],
    ['net-room', 'drying', 7, 23, 0],
  ],
  rooms: [
    ['weighing', 9, 2, 22, 9], ['gallery', 12, 11, 19, 18],
    ['net-room', 2, 14, 10, 22], ['cold-store', 21, 17, 30, 24],
    ['loading-shed', 15, 20, 19, 23], ['quay', 14, 25, 31, 28],
    ['drying', 2, 24, 11, 27],
  ],
  windows: [[10, 1, 'north'], [21, 1, 'north'], [1, 17, 'west'], [1, 20, 'west'],
    [27, 13, 'east'], [31, 20, 'east'], [28, 25, 'south'], [23, 25, 'south']],
  posts: [[11, 5], [17, 5], [21, 7], [8, 12], [15, 14], [18, 16], [23, 13], [25, 17],
    [5, 15], [8, 17], [5, 21], [16, 22], [23, 21], [27, 20], [29, 23]],
  fixtures: [
    [14, 5, counter, 'weighing ledger counter', 'ledger-service'], [19, 7, barrel, 'arrival catch barrel'],
    [16, 16, table, 'sorting table'], [6, 16, table, 'net mending table'], [8, 20, bench, 'net mending bench'],
    [27, 22, crate, 'cold stock crate'], [29, 19, barrel, 'cool catch barrel'],
    [18, 21, crate, 'loading manifest crate'], [24, 27, barrel, 'quay barrel'],
  ],
};

const tidalroot = {
  kind: 'harbor-office', biome: 'enchanted-forest', size: 'medium', index: 3,
  title: 'Tidalroot Twin Pier Registry', footprint: [39, 13, 36],
  program: 'A road registry and central chart hall lead to a west manifest archive and an east dispatch room overlooking two separate piers.',
  walls: timber, cover: timber,
  wings: [
    { name: 'east road registry', bounds: [23, 1, 36, 14], ridge: 'z', eave: 5 },
    { name: 'transverse chart hall', bounds: [10, 10, 28, 24], ridge: 'x', eave: 7 },
    { name: 'west archive', bounds: [2, 17, 15, 28], ridge: 'z', eave: 5 },
    { name: 'dispatch hall', bounds: [24, 21, 37, 29], ridge: 'z', eave: 6 },
    { name: 'pier head', bounds: [16, 23, 25, 28], ridge: 'x', eave: 5 },
  ],
  uncovered: [
    { name: 'road apron', bounds: [27, 0, 32, 0] },
    { name: 'archive dock gate', bounds: [10, 29, 15, 31] },
    { name: 'boardwalk trunk', bounds: [16, 29, 23, 32] },
    { name: 'dispatch pier', bounds: [24, 30, 36, 32] },
    { name: 'west pier finger', bounds: [11, 32, 15, 34] },
    { name: 'east pier finger', bounds: [32, 33, 36, 34] },
  ],
  segments: [[24, 10, 24, 14], [14, 17, 14, 24], [24, 21, 24, 27], [16, 24, 23, 24]],
  doors: [
    ['outside', 'registry', 29, 1, 0], ['registry', 'charts', 24, 12, 1],
    ['charts', 'archive', 14, 20, 1], ['charts', 'dispatch', 24, 23, 1],
    ['charts', 'pier-head', 20, 24, 0], ['pier-head', 'boardwalk', 20, 28, 0],
    ['archive', 'boardwalk', 11, 28, 0], ['dispatch', 'boardwalk', 30, 29, 0],
  ],
  rooms: [
    ['registry', 25, 2, 35, 13], ['charts', 15, 11, 23, 23], ['archive', 3, 18, 13, 27],
    ['dispatch', 25, 22, 36, 28], ['pier-head', 17, 25, 23, 27], ['boardwalk', 10, 29, 36, 34],
  ],
  windows: [[25, 1, 'north'], [33, 1, 'north'], [36, 6, 'east'], [36, 10, 'east'],
    [14, 10, 'north'], [19, 10, 'north'], [2, 20, 'west'], [2, 25, 'west'],
    [7, 28, 'south'], [37, 24, 'east'], [34, 29, 'south']],
  posts: [[26, 6], [31, 6], [33, 10], [13, 14], [18, 13], [21, 16], [17, 18],
    [20, 21], [11, 22], [6, 20], [6, 24], [11, 25], [27, 24], [31, 24], [34, 26], [22, 26]],
  fixtures: [
    [28, 5, counter, 'harbor registry counter', 'ledger-service'], [34, 8, bench, 'registry waiting bench'],
    [17, 15, table, 'chart table'], [21, 19, lantern, 'chart lantern'],
    [8, 21, crate, 'sealed manifest chest'], [5, 25, table, 'archive work table'],
    [29, 24, counter, 'dispatch counter', 'ledger-service'], [33, 27, crate, 'dispatch bin'],
    [18, 26, bench, 'pier head bench'], [12, 34, barrel, 'west pier mooring barrel'],
  ],
};

const stonebridle = {
  kind: 'stable', biome: 'mountain', size: 'small', index: 3,
  title: 'Stonebridle Switch Yard Stable', footprint: [37, 12, 28],
  program: 'A windbreak arrival hall bends through a roofed stall barn, a separate groom room and an open exercise yard.',
  walls: stone, cover: timber,
  wings: [
    { name: 'arrival windbreak', bounds: [9, 1, 25, 11], ridge: 'z', eave: 6 },
    { name: 'west stall barn', bounds: [1, 8, 16, 20], ridge: 'x', eave: 5 },
    { name: 'east wash and shoeing', bounds: [22, 9, 35, 22], ridge: 'z', eave: 5 },
    { name: 'rear tack shed', bounds: [10, 19, 23, 26], ridge: 'x', eave: 6 },
  ],
  uncovered: [
    { name: 'arrival apron', bounds: [13, 0, 20, 0] },
    { name: 'exercise yard', bounds: [17, 12, 21, 18] },
  ],
  segments: [[15, 8, 15, 11], [2, 13, 16, 13], [7, 14, 7, 20], [10, 20, 16, 20],
    [23, 15, 34, 15]],
  doors: [
    ['outside', 'arrival', 17, 1, 0], ['arrival', 'west-aisle', 15, 10, 1],
    ['west-aisle', 'short-stall', 4, 13, 0], ['west-aisle', 'long-stall', 11, 13, 0],
    ['arrival', 'exercise', 19, 11, 0], ['exercise', 'shoeing', 22, 13, 1],
    ['shoeing', 'wash', 30, 15, 0], ['long-stall', 'tack', 12, 20, 0],
    ['tack', 'exercise', 19, 19, 0],
  ],
  rooms: [
    ['arrival', 16, 2, 24, 10], ['west-aisle', 2, 9, 14, 12],
    ['short-stall', 2, 14, 6, 19], ['long-stall', 8, 14, 15, 19],
    ['exercise', 17, 12, 21, 18], ['shoeing', 23, 10, 34, 14],
    ['wash', 23, 16, 34, 21], ['tack', 11, 20, 22, 25],
  ],
  windows: [[11, 1, 'north'], [22, 1, 'north'], [1, 11, 'west'], [1, 17, 'west'],
    [35, 12, 'east'], [35, 18, 'east'], [26, 22, 'south'], [13, 26, 'south'], [20, 26, 'south']],
  posts: [[13, 5], [19, 5], [22, 8], [5, 10], [9, 10], [6, 16], [10, 16], [13, 17],
    [26, 12], [31, 12], [26, 18], [30, 19], [33, 18], [13, 23], [17, 23], [21, 23]],
  fixtures: [
    [17, 5, bench, 'arrival waiting bench'], [5, 18, stone, 'short stall trough'],
    [12, 16, stone, 'long stall trough'], [27, 12, table, 'shoeing table'],
    [32, 18, stone, 'wash trough'], [28, 19, barrel, 'wash barrel'],
    [15, 24, crate, 'tack chest'], [20, 22, bench, 'saddle bench'],
  ],
};

export function buildService(plan) {
  const { kind, biome, size, index, title, footprint: [width, height, depth] } = plan;
  const source = sourcePlan(kind, biome, size, index, title, width, height, depth);
  const columns = new Map();
  for (const wing of plan.wings) {
    const [x0, z0, x1, z1] = wing.bounds;
    for (const [x, z] of rectangle(wing.bounds)) {
      const inset = wing.ridge === 'z' ? Math.min(x - x0, x1 - x) : Math.min(z - z0, z1 - z);
      const at = [x, z].join(',');
      columns.set(at, Math.max(columns.get(at) ?? 0, wing.eave + Math.min(2, Math.floor(inset / 3))));
    }
  }
  for (const { bounds } of plan.uncovered) for (const at of rectangle(bounds)) {
    const column = at.join(',');
    if (columns.has(column)) throw new Error(`${title} covered exterior deck at ${column}`);
    columns.set(column, 0);
  }
  for (const [column, roof] of columns) {
    const [x, z] = column.split(',').map(Number);
    source.put(x, 0, z, 'foundation', biome === 'mountain' ? stone : timber);
    if (!roof) continue;
    const perimeter = directions.some(([dx, dz]) => !columns.get([x + dx, z + dz].join(',')));
    if (perimeter) {
      for (let y = 1; y <= 3; y++) source.put(x, y, z, 'wall', plan.walls);
    }
    for (let y = 4; y < roof; y++) source.put(x, y, z, 'support', timber, 'none', { roofBacking: true });
    source.put(x, roof, z, 'roof', plan.cover);
  }
  for (const bounds of plan.segments) for (const [x, z] of rectangle(bounds)) {
    if (!columns.get([x, z].join(','))) continue;
    for (let y = 1; y <= 3; y++) if (source.clear(x, y, z)) source.put(x, y, z, 'partition', plan.walls);
  }
  for (const [x, z] of plan.posts) {
    if (!columns.get([x, z].join(',')) || !source.clear(x, 1, z)) throw new Error(`${title} obstructed pier at ${x},${z}`);
    source.support(x, z, 3, plan.walls, 'grounded roof pier');
  }
  for (const [x, z, facing] of plan.windows) {
    if (source.clear(x, 2, z)) throw new Error(`${title} window off a wall at ${x},${z}`);
    source.pane(x, z, facing);
  }
  for (const [x, z, asset, purpose, variant] of plan.fixtures) {
    if (!columns.has([x, z].join(',')) || !source.clear(x, 2, z)) throw new Error(`${title} blocked fixture at ${x},${z}`);
    source.put(x, 1, z, 'furnishing', asset, 'north', { purpose, workingMechanics: false, ...(variant ? { variant } : {}) });
  }
  for (const [x0, z0, x1, z1, gap] of plan.basins ?? []) {
    source.rim(x0, x1, z0, z1, gap, stone, 'plunge basin coping');
  }
  for (const [name, x0, z0, x1, z1] of plan.rooms) source.room(name, x0, z0, x1 + 1, z1 + 1);
  for (const [from, to, x, z] of plan.doors) {
    if ([1, 2].some(y => source.clear(x, y, z))) throw new Error(`${title} unframed portal at ${x},${z}`);
    source.opening(x, z);
    source.portal(from, to, x, z);
  }
  const original = source.finish(plan.program, {
    wings: plan.wings.map(({ name, bounds }) => ({ name, bounds })),
    uncovered: plan.uncovered,
    ...(plan.basins ? { basins: plan.basins.map(bounds => bounds.slice(0, 4)) } : {}),
  });
  const rooms = new Map(original.rooms.map(room => [room.id, room]));
  const walk = new Set(original.walkable.map(at => at.join(',')));
  const contains = (room, at) => at.every((value, axis) => value >= room.min[axis] && value < room.max[axis]);
  const doors = plan.doors.map(([from, to, x, z, yaw]) => {
    const [dx, dz] = yaw ? [1, 0] : [0, 1];
    const a = [x - dx, 1, z - dz];
    const b = [x + dx, 1, z + dz];
    const fromRoom = at => from === 'outside' ? at[2] === 0 : contains(rooms.get(from), at);
    const connected = (fromRoom(a) && contains(rooms.get(to), b)) || (fromRoom(b) && contains(rooms.get(to), a));
    if (!connected || !walk.has(a.join(',')) || !walk.has(b.join(','))) throw new Error(`${title} blocked portal at ${x},${z}`);
    return {
      id: `${original.id}#portal:${x},1,${z}`, portalAt: [x, 1, z], cells: [[x, 1, z], [x, 2, z]],
      axis: [dx, dz], yaw, openOffset: 0.1, asset: 'pack2:020', initialOpen: true, from, to,
    };
  });
  return { original, staticPlacements: original.placements, doors };
}

export function buildCairnspringBaths() { return buildService(cairnspring).original; }
export function buildNetwillowLodge() { return buildService(netwillow).original; }
export function buildTidalrootRegistry() { return buildService(tidalroot).original; }
export function buildStonebridleStable() { return buildService(stonebridle).original; }

export function buildRidgeAndWaterOverlays() {
  return [cairnspring, netwillow, tidalroot, stonebridle].map(buildService);
}
