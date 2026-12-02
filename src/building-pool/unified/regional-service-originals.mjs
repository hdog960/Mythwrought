import { blueprintId, validateBlueprint } from '../roadmap-1b/legacy-stable-schema.mjs';

const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = at => at.join(',');

function* rectangle([x0, z0, x1, z1]) {
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) yield [x, z];
  }
}

const stable = {
  category: 'stable',
  biome: 'desert',
  size: 'medium',
  index: 1,
  title: 'Ochreshade Split-Yard Stable',
  program: 'An offset windbreak links a shaded arrival hall, two stalls, a tack house, an open exercise yard, and separate wash and fodder rooms.',
  footprint: { width: 44, height: 10, depth: 31 },
  wings: [
    { name: 'arrival windbreak', bounds: [16, 1, 27, 13], ridge: 'z', eave: 7, pitch: 3 },
    { name: 'long stall house', bounds: [1, 5, 18, 20], ridge: 'x', eave: 5, pitch: 4 },
    { name: 'wash and fodder house', bounds: [26, 9, 43, 23], ridge: 'z', eave: 5, pitch: 4 },
    { name: 'rear tack house', bounds: [9, 20, 18, 30], ridge: 'z', eave: 6, pitch: 3 },
  ],
  uncovered: [
    { name: 'entry apron', bounds: [19, 0, 24, 0] },
    { name: 'exercise yard', bounds: [19, 14, 25, 23] },
  ],
  rooms: [
    ['arrival', 18, 2, 25, 12], ['west-aisle', 2, 6, 16, 13],
    ['quiet-stall', 2, 15, 8, 19], ['rest-stall', 10, 15, 17, 19],
    ['tack', 10, 21, 17, 29], ['exercise-yard', 19, 14, 25, 22],
    ['wash', 27, 17, 42, 22], ['fodder', 27, 10, 42, 15],
  ],
  partitions: [
    [17, 5, 17, 13], [2, 14, 17, 14], [9, 15, 9, 19],
    [9, 20, 17, 20], [26, 10, 26, 13], [27, 16, 42, 16],
  ],
  lowWalls: [[19, 23, 25, 23]],
  posts: [[5, 9], [11, 9], [13, 12], [7, 17], [15, 17], [20, 6], [24, 9],
    [30, 12], [35, 13], [40, 12], [30, 19], [35, 20], [40, 20], [13, 24], [15, 27]],
  openings: [
    ['outside', 'arrival', 21, 1, 0], ['arrival', 'west-aisle', 17, 8, 1],
    ['west-aisle', 'quiet-stall', 5, 14, 0], ['west-aisle', 'rest-stall', 13, 14, 0],
    ['rest-stall', 'tack', 12, 20, 0], ['arrival', 'exercise-yard', 22, 13, 0],
    ['exercise-yard', 'wash', 26, 18, 1], ['wash', 'fodder', 36, 16, 0],
  ],
  windows: [[17, 1, 'north'], [25, 1, 'north'], [1, 8, 'west'], [1, 17, 'west'],
    [7, 20, 'south'], [9, 25, 'west'], [15, 30, 'south'], [43, 12, 'east'], [43, 19, 'east'],
    [31, 23, 'south'], [39, 9, 'north']],
  fixtures: [
    [4, 17, 'live:stone', 'north', 'quiet stall trough'], [12, 17, 'live:stone', 'north', 'rest stall trough'],
    [16, 25, 'pack4:057', 'north', 'tack crate'], [11, 28, 'pack4:059', 'north', 'tack bench'],
    [32, 20, 'live:stone', 'north', 'wash basin'], [39, 19, 'pack4:058', 'west', 'grooming table'],
    [33, 12, 'pack4:057', 'north', 'fodder bin'], [38, 14, 'pack4:057', 'north', 'grain bin'],
  ],
};

const harbor = {
  category: 'harbor-office',
  biome: 'enchanted-forest',
  size: 'small',
  index: 4,
  title: 'Reedglass Angled Quay Office',
  program: 'A registry off the road, a lantern-lit chart room and an offset records wing feed a divided cargo gallery with its own open quay.',
  footprint: { width: 32, height: 12, depth: 27 },
  wings: [
    { name: 'registry porch house', bounds: [4, 1, 16, 12], ridge: 'z', eave: 5, pitch: 3 },
    { name: 'chart hall', bounds: [14, 7, 30, 15], ridge: 'x', eave: 8, pitch: 2 },
    { name: 'records wing', bounds: [7, 12, 19, 22], ridge: 'x', eave: 5, pitch: 2 },
    { name: 'quay cargo gallery', bounds: [19, 14, 31, 23], ridge: 'z', eave: 6, pitch: 3 },
  ],
  uncovered: [
    { name: 'entry apron', bounds: [8, 0, 12, 0] },
    { name: 'open quay', bounds: [10, 24, 30, 26] },
    { name: 'quay stem', bounds: [13, 23, 18, 23] },
  ],
  rooms: [
    ['registry', 5, 2, 14, 11], ['chart-room', 16, 8, 29, 14],
    ['records', 8, 13, 18, 21], ['cargo', 20, 16, 25, 22],
    ['dispatch', 27, 16, 30, 22], ['quay', 10, 24, 30, 26],
  ],
  partitions: [
    [15, 7, 15, 11], [8, 12, 18, 12], [19, 16, 19, 22],
    [20, 15, 30, 15], [26, 16, 26, 22],
  ],
  lowWalls: [[10, 26, 17, 26], [25, 26, 30, 26]],
  posts: [[8, 5], [12, 7], [20, 10], [25, 11], [10, 16], [15, 16], [15, 20], [22, 18], [28, 21]],
  openings: [
    ['outside', 'registry', 10, 1, 0], ['registry', 'chart-room', 15, 9, 1],
    ['registry', 'records', 11, 12, 0], ['records', 'cargo', 19, 19, 1],
    ['chart-room', 'cargo', 24, 15, 0], ['cargo', 'dispatch', 26, 20, 1],
    ['cargo', 'quay', 22, 23, 0],
  ],
  windows: [[6, 1, 'north'], [14, 1, 'north'], [4, 7, 'west'], [20, 7, 'north'],
    [24, 7, 'north'], [28, 7, 'north'], [7, 16, 'west'], [7, 20, 'west'],
    [11, 22, 'south'], [16, 22, 'south'], [31, 18, 'east'], [31, 21, 'east'],
    [28, 23, 'south']],
  fixtures: [
    [7, 5, 'pack4:058', 'east', 'registry counter'], [12, 4, 'pack4:059', 'south', 'waiting bench'],
    [21, 12, 'pack4:058', 'north', 'chart table'], [27, 10, 'pack4:059', 'south', 'chart bench'],
    [11, 16, 'pack4:057', 'north', 'sealed manifests'], [17, 17, 'pack4:057', 'north', 'record box'],
    [21, 20, 'pack4:057', 'north', 'cargo docket crate'], [29, 18, 'pack4:058', 'west', 'dispatch desk'],
    [25, 10, 'live:crystal', 'north', 'chart hall lamp'],
  ],
};

function produce(plan) {
  const { category, biome, size, index, title, footprint } = plan;
  const id = blueprintId(category, biome, size, index);
  const columns = new Map();
  for (const { bounds, ridge, eave, pitch } of plan.wings) {
    for (const at of rectangle(bounds)) {
      const cross = ridge === 'x' ? 1 : 0;
      const inset = Math.min(at[cross] - bounds[cross], bounds[cross + 2] - at[cross]);
      const column = key(at);
      const height = eave + Math.min(2, Math.floor(inset / pitch));
      columns.set(column, Math.max(columns.get(column) ?? 0, height));
    }
  }
  for (const { bounds } of plan.uncovered) {
    for (const at of rectangle(bounds)) {
      const column = key(at);
      if (columns.has(column)) throw new Error(`Open terrace intersects a roof in ${id} at ${column}`);
      columns.set(column, 0);
    }
  }

  const cells = new Map();
  const get = (x, y, z) => cells.get(key([x, y, z]));
  function place(x, y, z, role, asset, orientation = 'north', details = {}) {
    const at = [x, y, z];
    if (get(...at)) throw new Error(`Duplicate ${id} placement at ${key(at)}`);
    const occupancy = asset.startsWith('live:')
      ? { kind: 'full-cell', bounds: [0, 0, 0, 1, 1, 1] }
      : { kind: 'unresolved', bounds: null, reason: 'Resolve actual Pack geometry in the native host' };
    cells.set(key(at), { at, role, asset, orientation, occupancy, ...details });
  }
  function supportColumn(x, z, top, role) {
    for (let y = 1; y <= top; y++) {
      if (!get(x, y, z)) place(x, y, z, role, y <= 2 ? 'live:stone' : 'live:wood');
    }
  }

  for (const [column, roof] of columns) {
    const [x, z] = column.split(',').map(Number);
    const timberFloor = biome === 'enchanted-forest' ? z > 0 : x > 9 && x < 18 && z > 20 && z < 30;
    place(x, 0, z, 'foundation', timberFloor ? 'live:wood' : 'live:stone');
    if (!roof) continue;
    const neighborRoofs = neighbors.map(([dx, dz]) => columns.get(key([x + dx, z + dz])) ?? 0);
    const perimeter = neighborRoofs.includes(0);
    if (perimeter) supportColumn(x, z, roof - 2, 'wall');
    for (const lower of neighborRoofs) {
      if (!lower) continue;
      for (let y = lower; y < roof - 1; y++) {
        if (!get(x, y, z)) place(x, y, z, 'support', 'live:wood', 'north', { roofSeam: true });
      }
    }
    place(x, roof - 1, z, 'support', 'live:wood', 'north', { roofBacking: true });
    const ridgeStone = plan.biome === 'desert' && perimeter;
    place(x, roof, z, 'roof', ridgeStone ? 'live:stone' : 'live:wood');
  }
  for (const bounds of plan.partitions) {
    for (const [x, z] of rectangle(bounds)) supportColumn(x, z, 4, 'partition');
  }
  for (const bounds of plan.lowWalls) {
    for (const [x, z] of rectangle(bounds)) supportColumn(x, z, 1, 'wall');
  }
  for (const [x, z] of plan.posts) {
    const roof = columns.get(key([x, z]));
    if (!roof) throw new Error(`Unsupported post in ${id} at ${x},${z}`);
    supportColumn(x, z, roof - 2, 'support');
  }

  const rooms = plan.rooms.map(([id, x0, z0, x1, z1]) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] }));
  const doors = [];
  const portals = plan.openings.map(([from, to, x, z, yaw]) => {
    for (const y of [1, 2]) {
      const cell = get(x, y, z);
      if (!cell || !['wall', 'partition'].includes(cell.role)) throw new Error(`Door without wall at ${key([x, y, z])}`);
      cells.delete(key(cell.at));
    }
    for (const side of [-1, 1]) {
      const [jx, jz] = yaw ? [x, z + side] : [x + side, z];
      supportColumn(jx, jz, 4, 'support');
    }
    const at = [x, 1, z];
    doors.push({
      id: `${id}#portal:${key(at)}`, portalAt: [...at], axis: yaw ? [1, 0] : [0, 1],
      cells: [[...at], [x, 2, z]], yaw, openOffset: 0.1, asset: 'pack2:020', initialOpen: true, from, to,
    });
    return { from, to, at, passable: true, opening: 'two-high-physical-opening' };
  });
  for (const [x, z, facing] of plan.windows) {
    const at = [x, 2, z];
    if (get(...at)?.role !== 'wall') throw new Error(`Window without wall in ${id} at ${key(at)}`);
    cells.delete(key(at));
    place(...at, 'window', 'pack4:030', facing);
  }
  for (const [x, z, asset, facing, purpose] of plan.fixtures) {
    if (!get(x, 0, z) || get(x, 2, z)) throw new Error(`Blocked fixture in ${id} at ${x},${z}`);
    place(x, 1, z, asset === 'live:crystal' ? 'lighting' : 'furnishing', asset, facing, { purpose });
  }

  const walkable = [...columns.keys()].map(column => column.split(',').map(Number))
    .filter(([x, z]) => !get(x, 1, z) && !get(x, 2, z)).map(([x, z]) => [x, 1, z]);
  const placements = [...cells.values()];
  const dependencies = [...new Set(placements.filter(({ asset }) => asset.startsWith('pack')).map(({ asset }) => asset))]
    .sort().map(asset => ({ asset, status: 'unresolved', requires: ['Actual Pack shape and runtime qualification'] }));
  const original = {
    schema: 'mythwrought.building-pool.roadmap-1.v1', id, category, biome, size, index, title,
    status: 'candidate', frame: 'local-x-east-y-up-z-south', footprint: { ...footprint },
    placements, walkable, rooms, portals, dependencies, footprintReservations: [],
    architecturalIdentity: {
      program: plan.program,
      wings: plan.wings.map(({ name, bounds }) => ({ name, bounds: [...bounds] })),
      uncovered: plan.uncovered.map(({ name, bounds }) => ({ name, bounds: [...bounds] })),
    },
    worldPlacement: false, liveIntegration: false,
  };
  validateBlueprint(original);
  return { original, staticPlacements: placements, doors };
}

export function buildOchreshadeStableDoorOverlay() {
  return produce(stable);
}

export function buildOchreshadeStable() {
  return buildOchreshadeStableDoorOverlay().original;
}

export function buildReedglassQuayOfficeDoorOverlay() {
  return produce(harbor);
}

export function buildReedglassQuayOffice() {
  return buildReedglassQuayOfficeDoorOverlay().original;
}
