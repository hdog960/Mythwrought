import { validateBlueprint } from '../roadmap-1b/legacy-stable-schema.mjs';

const id = 'r1:fishing-lodge:snow:medium:004';
const width = 46;
const height = 12;
const depth = 38;
const key = cells => cells.join(',');
const court = [24, 24, 28, 28];
const wings = [
  { name: 'north sled intake', bounds: [8, 0, 31, 12], ridge: 'x', base: 6 },
  { name: 'west drying gallery', bounds: [0, 10, 17, 27], ridge: 'z', base: 5 },
  { name: 'raised sorting hall', bounds: [14, 10, 31, 30], ridge: 'x', base: 7 },
  { name: 'east net workshop', bounds: [28, 15, 45, 27], ridge: 'x', base: 5 },
  { name: 'rear cold store and dispatch', bounds: [11, 27, 39, 37], ridge: 'z', base: 6 },
];
const room = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
const rooms = [
  room('sled-intake', 9, 2, 20, 11), room('weighing', 22, 2, 30, 11),
  room('sorting', 15, 13, 27, 23), room('net-drying', 1, 14, 16, 25),
  room('net-mending', 29, 16, 44, 26), room('cold-store', 12, 30, 29, 36),
  room('dispatch', 31, 29, 38, 36),
];
const portalLayout = [
  ['outside', 'sled-intake', 16, 1, 0], ['sled-intake', 'weighing', 21, 6, 1],
  ['sled-intake', 'sorting', 16, 12, 0], ['net-drying', 'sorting', 17, 20, 1],
  ['sorting', 'net-mending', 28, 19, 1], ['sorting', 'cold-store', 19, 29, 0],
  ['cold-store', 'dispatch', 30, 34, 1],
];
const partitions = [
  ['z', 1, 12, 20], ['x', 21, 2, 11], ['z', 12, 9, 30], ['x', 17, 14, 25],
  ['x', 28, 16, 23], ['z', 29, 13, 23], ['x', 30, 30, 36],
];
const windows = [
  [9, 0, 'north'], [23, 0, 'north'], [26, 0, 'north'], [0, 16, 'west'], [0, 24, 'west'],
  [45, 19, 'east'], [45, 24, 'east'], [13, 37, 'south'], [22, 37, 'south'], [33, 37, 'south'],
  [23, 26, 'east'], [29, 26, 'west'], [26, 23, 'south'], [26, 29, 'north'],
];
const posts = [
  [11, 5], [18, 8], [24, 4], [28, 8], [5, 13], [11, 14], [5, 20], [12, 20],
  [4, 24], [10, 24], [20, 15], [24, 17], [20, 21], [26, 21], [16, 25], [21, 25],
  [31, 17], [35, 18], [41, 18], [34, 23], [40, 24], [15, 31], [20, 33], [25, 32],
  [27, 35], [33, 32], [36, 35], [23, 10], [13, 10], [8, 17], [16, 15], [14, 18],
];
const fixtures = [
  [13, 5, 'pack4:059', 'winter-sled-seat'], [25, 6, 'pack4:058', 'weighing-table'],
  [22, 18, 'pack4:057', 'sorting-crate'], [8, 23, 'pack4:057', 'dry-net-rack'],
  [37, 22, 'pack4:058', 'mending-table'], [18, 35, 'pack4:057', 'cold-storage-crate'],
  [34, 35, 'pack4:059', 'dispatch-bench'],
];

export function buildRimebankNetLodge() {
  const floor = new Map();
  for (const { bounds: [x0, z0, x1, z1], ridge, base } of wings) {
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        if (x >= court[0] && z >= court[1] && x <= court[2] && z <= court[3]) continue;
        const k = key([x, z]);
        const inset = ridge === 'x' ? Math.min(z - z0, z1 - z) : Math.min(x - x0, x1 - x);
        floor.set(k, Math.max(base + Math.min(2, Math.floor(inset / 3)), floor.get(k) ?? 0));
      }
    }
  }

  const cells = new Map();
  const put = (x, y, z, role, asset = 'live:wood', orientation = 'north', details = {}) => {
    const at = [x, y, z];
    const k = key(at);
    if (cells.has(k) || x < 0 || x >= width || y < 0 || y >= height || z < 0 || z >= depth) {
      throw new Error(`Invalid Rimebank placement at ${k}`);
    }
    const occupancy = asset.startsWith('live:') ? { kind: 'full-cell', bounds: [0, 0, 0, 1, 1, 1] } :
      { kind: 'unresolved', bounds: null, reason: 'Verify the exact physical producer and runtime support' };
    cells.set(k, { at, role, asset, orientation, occupancy, ...details });
  };
  const occupied = (x, y, z) => cells.has(key([x, y, z]));
  const isFloor = (x, z) => floor.has(key([x, z]));
  const nearby = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [k, roof] of floor) {
    const [x, z] = k.split(',').map(Number);
    put(x, 0, z, 'foundation', 'live:stone');
    const porch = z === 0 && x >= 12 && x <= 20;
    const perimeter = nearby.some(([dx, dz]) => !isFloor(x + dx, z + dz));
    if (perimeter && !porch) {
      for (let y = 1; y < roof - 1; y++) put(x, y, z, 'wall');
    }
    put(x, roof - 1, z, 'support', 'live:wood', 'north', { roofBacking: true });
    put(x, roof, z, 'roof', 'live:wood', 'north', { profile: 'stepped winter ridge' });
    // Close vertical roof seams against neighboring wings with lower decks.
    for (const [dx, dz] of nearby) {
      const neighbor = floor.get(key([x + dx, z + dz]));
      if (neighbor === undefined) continue;
      for (let y = neighbor; y < roof - 1; y++) if (!occupied(x, y, z)) put(x, y, z, 'support');
    }
  }
  for (const [axis, fixed, from, to] of partitions) {
    for (let offset = from; offset <= to; offset++) {
      const [x, z] = axis === 'x' ? [fixed, offset] : [offset, fixed];
      if (!isFloor(x, z)) continue;
      for (let y = 1; y <= 3; y++) if (!occupied(x, y, z)) put(x, y, z, 'partition');
    }
  }
  for (const [x, z] of posts) {
    const roof = floor.get(key([x, z]));
    if (!roof) throw new Error(`Rimebank post outside foundation at ${x},${z}`);
    for (let y = 1; y < roof - 1; y++) {
      if (!occupied(x, y, z)) put(x, y, z, 'support', 'live:wood', 'north', { groundedPost: true });
    }
  }
  const portals = portalLayout.map(([from, to, x, z, yaw]) => {
    if (!isFloor(x, z)) throw new Error(`Rimebank portal has no foundation at ${x},${z}`);
    cells.delete(key([x, 1, z]));
    cells.delete(key([x, 2, z]));
    for (const side of [-1, 1]) {
      const [jx, jz] = yaw ? [x, z + side] : [x + side, z];
      for (let y = 1; y <= 4; y++) if (!occupied(jx, y, jz)) put(jx, y, jz, 'partition');
    }
    for (const y of [3, 4]) if (!occupied(x, y, z)) put(x, y, z, 'partition');
    return { from, to, at: [x, 1, z], passable: true, opening: 'two-high-physical-opening' };
  });
  for (const [x, z, facing] of windows) {
    const k = key([x, 2, z]);
    if (cells.get(k)?.role !== 'wall') throw new Error(`Rimebank window has no wall at ${x},${z}`);
    cells.delete(k);
    put(x, 2, z, 'window', 'pack4:030', facing);
  }
  for (const [x, z, asset, purpose] of fixtures) {
    if (!isFloor(x, z) || occupied(x, 2, z)) throw new Error(`Rimebank fixture is blocked at ${x},${z}`);
    put(x, 1, z, 'furnishing', asset, 'north', { purpose });
  }
  const walkable = [...floor.keys()].map(k => k.split(',').map(Number))
    .filter(([x, z]) => !occupied(x, 1, z) && !occupied(x, 2, z)).map(([x, z]) => [x, 1, z]);
  const placements = [...cells.values()];
  const dependencies = [...new Set(placements.map(row => row.asset).filter(asset => asset.startsWith('pack')))]
    .sort().map(asset => ({ asset, status: 'unresolved', requires: ['Exact physical support and runtime qualification'] }));
  const blueprint = {
    schema: 'mythwrought.building-pool.roadmap-1.v1', id, category: 'fishing-lodge', biome: 'snow', size: 'medium',
    index: 4, title: 'Rimebank Sled-and-Net Lodge', status: 'candidate', frame: 'local-x-east-y-up-z-south',
    footprint: { width, height, depth }, placements, walkable,
    rooms: rooms.map(({ id, min, max }) => ({ id, min: [...min], max: [...max] })),
    portals, dependencies, footprintReservations: [],
    architecturalIdentity: {
      program: 'Sled receiving, catch weighing, covered sorting, net drying and mending, chilled storage and dispatch around an open snow court.',
      sourceWings: wings.map(({ name, bounds, ridge, base }) => ({ name, bounds: [...bounds], ridge, base })),
      openSnowCourt: [...court], structuralApproval: false, weatherproofApproval: false, creatorApproval: false,
    },
    worldPlacement: false, liveIntegration: false,
  };
  validateBlueprint(blueprint);
  return blueprint;
}

export function buildRimebankNetLodgeDoorOverlay() {
  const original = buildRimebankNetLodge();
  const doors = portalLayout.map(([from, to, x, z, yaw]) => ({
    id: `${id}#portal:${x},1,${z}`, portalAt: [x, 1, z], axis: yaw ? [1, 0] : [0, 1],
    cells: [[x, 1, z], [x, 2, z]], yaw, openOffset: 0.1, asset: 'pack2:020', initialOpen: true, from, to,
  }));
  return { original, staticPlacements: original.placements, doors };
}
