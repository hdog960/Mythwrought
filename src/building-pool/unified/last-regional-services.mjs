import { sourcePlan } from '../roadmap-1b/m2-community-structures.mjs';

const stone = 'live:stone';
const timber = 'live:wood';
const steps = [
  [0, 1], [-1, 0], [0, -1], [1, 0],
];

function* rectangle([x0, z0, x1, z1]) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) yield [x, z];
}

import { buildService } from './ridge-and-water-services.mjs';

const rushlight = {
  biome: 'temperate', size: 'small', index: 4, title: 'Rushlight Lock Beacon',
  dimensions: [38, 23, 34], tower: [5, 13, 21, 28], bevel: 2, roof: 'gable-z',
  wings: [[13, 1, 32, 15], [20, 18, 36, 27], [9, 27, 22, 32]], entry: 23,
  cuts: [[13, 1, 17, 4], [34, 25, 36, 27], [9, 31, 12, 32]],
  windows: [[20, 1, 'north'], [29, 1, 'north'], [32, 7, 'east'], [36, 22, 'east'],
    [18, 32, 'south'], [5, 20, 'west']],
  fixtures: [[21, 6, 'lock register table'], [27, 9, 'waiting bench'],
    [29, 22, 'oil stores'], [16, 30, 'keeper seat']],
  start: [8, 16], flights: [[3, 4], [0, 4], [1, 3]], lens: [12, 21],
  program: 'An offset lock register and oil wing flank a low signal tower. A three-flight stair reaches the glazed beacon and a sheltered service platform.',
};

function terraceRise(profile, x, z, bounds) {
  const [x0, z0, x1, z1] = bounds;
  const ax = Math.min(x - x0, x1 - x);
  const az = Math.min(z - z0, z1 - z);
  if (profile === 'gable-x') return Math.floor(ax / 3);
  if (profile === 'gable-z') return Math.floor(az / 3);
  if (profile === 'terraced') return Math.min(3, Math.floor((z - z0) / 4));
  if (profile === 'steep') return Math.floor(ax / 2);
  if (profile === 'offset') return Math.min(3, Math.floor((x - x0) / 4));
  return Math.floor(Math.min(ax, az) / 2);
}

function buildBeacon(plan) {
  const { biome, size, index, title, dimensions: [width, height, depth] } = plan;
  const source = sourcePlan('lighthouse', biome, size, index, title, width, height, depth);
  const [x0, z0, x1, z1] = plan.tower;
  const solid = biome === 'mountain' ? stone : timber;
  const key = (x, z) => [x, z].join(',');
  const contains = ([a, b, c, d], x, z) => x >= a && x <= c && z >= b && z <= d;
  const domain = new Map();
  const lowRoofs = new Map();
  const tower = new Set();
  for (const wing of plan.wings) for (const [x, z] of rectangle(wing)) {
    if (plan.cuts.some(cut => contains(cut, x, z))) continue;
    const column = key(x, z);
    const [west, north, east, south] = wing;
    const inset = east - west >= south - north ? Math.min(z - north, south - z) : Math.min(x - west, east - x);
    lowRoofs.set(column, Math.max(lowRoofs.get(column) ?? 0, 5 + Math.floor(inset / 3)));
    domain.set(column, [x, z]);
  }
  for (const [x, z] of rectangle(plan.tower)) {
    const corner = Math.min(x - x0, x1 - x) + Math.min(z - z0, z1 - z);
    if (corner < plan.bevel || plan.cuts.some(cut => contains(cut, x, z))) continue;
    tower.add(key(x, z));
    domain.set(key(x, z), [x, z]);
  }
  const isEdge = (shape, x, z) => steps.some(([dx, dz]) => !shape.has(key(x + dx, z + dz)));
  const rise = plan.flights.reduce((total, [, count]) => total + count, 0);
  const beaconFeet = 1 + rise;
  const roofBase = beaconFeet + 4;
  const roofInset = [...tower].some(column => {
    const [x, z] = domain.get(column);
    return roofBase + terraceRise(plan.roof, x, z, plan.tower) >= height;
  });
  if (roofInset) throw new Error(`${title} roof exceeds height`);
  function solidAt(x, y, z, role, asset) {
    if (source.clear(x, y, z)) source.put(x, y, z, role, asset);
  }

  for (let x = plan.entry - 2; x <= plan.entry + 2; x++) {
    source.put(x, 0, 0, 'foundation', stone);
  }
  const groundPiers = new Set([
    key(x0 + 3, z0 + 1), key(x1 - 3, z0 + 1),
    key(x0 + 3, z1 - 1), key(x1 - 3, z1 - 1),
  ]);
  for (const [x, z] of domain.values()) {
    const k = key(x, z);
    source.put(x, 0, z, 'foundation', stone);
    const outer = isEdge(domain, x, z);
    const towerEdge = tower.has(k) && isEdge(tower, x, z);
    const wallTop = towerEdge ? roofBase - 1 : outer ? 4 : 0;
    for (let y = towerEdge && !outer && !groundPiers.has(k) ? 5 : 1; y <= wallTop; y++) {
      source.put(x, y, z, 'wall', y < 5 ? solid : y >= beaconFeet ? timber : solid);
    }
    if (!tower.has(k)) {
      const roof = lowRoofs.get(k);
      for (let y = 4; y < roof; y++) solidAt(x, y, z, 'support', timber);
      source.put(x, roof, z, 'roof', timber);
    } else {
      const roof = roofBase + terraceRise(plan.roof, x, z, plan.tower);
      for (let y = roofBase - 1; y < roof; y++) solidAt(x, y, z, 'support', timber);
      source.put(x, roof, z, 'roof', solid);
    }
  }
  for (const [wx, wz, face] of plan.windows) {
    if (source.clear(wx, 2, wz)) throw new Error(`${title} window off a wall at ${wx},${wz}`);
    source.pane(wx, wz, face);
  }
  source.opening(plan.entry, 1);
  source.room('keeper-hall', 2, 2, width - 1, depth - 1);
  source.portal('outside', 'keeper-hall', plan.entry, 1);

  const stairRoute = [];
  const stations = [];
  let [x, z] = plan.start;
  let feet = 1;
  const approach = [x, feet, z];
  for (const [yaw, count] of plan.flights) {
    const [dx, dz] = steps[yaw];
    for (let step = 0; step < count; step++) {
      const sx = x + dx;
      const sz = z + dz;
      const landingX = x + dx * 2;
      const landingZ = z + dz * 2;
      if (![key(sx, sz), key(landingX, landingZ)].every(column => tower.has(column))) {
        throw new Error(`${title} stair flight exits the tower`);
      }
      for (let y = Math.max(1, feet - 2); y < feet; y++) solidAt(sx, y, sz, 'support', timber);
      source.put(sx, feet, sz, 'stair', 'pack2:017', ['north', 'east', 'south', 'west'][yaw]);
      for (let y = Math.max(1, feet - 2); y <= feet; y++) solidAt(landingX, y, landingZ,
        y === feet ? 'floor' : 'support', timber);
      stairRoute.push({ at: [sx, feet, sz], yaw, landing: [landingX, feet + 1, landingZ] });
      x = landingX;
      z = landingZ;
      feet++;
    }
    stations.push([x, feet, z]);
  }
  const routeClearance = new Set(stairRoute.slice(-3).flatMap(({ at: [sx, , sz], yaw, landing: [lx, , lz] }) => {
    const [dx, dz] = steps[yaw];
    return [key(sx - dx, sz - dz), key(sx, sz), key(lx, lz)];
  }));
  routeClearance.delete(key(x, z));
  for (const column of tower) {
    const [tx, tz] = domain.get(column);
    if (!routeClearance.has(column)) solidAt(tx, beaconFeet - 1, tz, 'floor', timber);
  }
  const lensOffsets = size === 'small' ? [-2, 0, 2] : [-4, -2, 0, 2, 4];
  for (const [tx, tz, face] of [
    [Math.floor((x0 + x1) / 2), z0, 'north'], [Math.floor((x0 + x1) / 2), z1, 'south'],
    [x0, Math.floor((z0 + z1) / 2), 'west'], [x1, Math.floor((z0 + z1) / 2), 'east'],
  ]) {
    const [dx, dz] = face === 'north' || face === 'south' ? [1, 0] : [0, 1];
    for (const offset of lensOffsets) {
      const wx = tx + dx * offset;
      const wz = tz + dz * offset;
      const y = beaconFeet + 1;
      if ([-1, 0, 1].some(side => source.clear(wx + dx * side, y, wz + dz * side))) continue;
      source.cut(wx, y, wz);
      source.put(wx, y, wz, 'window', 'pack4:030', face);
    }
  }
  source.put(plan.lens[0], beaconFeet, plan.lens[1], 'support', stone);
  source.put(plan.lens[0], beaconFeet + 1, plan.lens[1], 'lighting', 'live:crystal');
  const entryColumn = key(x, z);
  const visited = new Map([[entryColumn, null]]);
  const queue = [[x, z]];
  const target = key(plan.lens[0] - 1, plan.lens[1]);
  for (const [lx, lz] of queue) {
    if (visited.has(target)) break;
    for (const [dx, dz] of steps) {
      const nx = lx + dx;
      const nz = lz + dz;
      const column = key(nx, nz);
      if (!tower.has(column) || routeClearance.has(column) || visited.has(column) || source.clear(nx, beaconFeet - 1, nz) ||
          !source.clear(nx, beaconFeet, nz) || !source.clear(nx, beaconFeet + 1, nz)) continue;
      visited.set(column, key(lx, lz));
      queue.push([nx, nz]);
    }
  }
  if (!visited.has(target)) throw new Error(`${title} beacon cannot be serviced from the stair`);
  const upperWalk = [];
  for (let column = target; column !== null; column = visited.get(column)) {
    const [ux, uz] = domain.get(column);
    upperWalk.unshift([ux, beaconFeet, uz]);
  }
  for (const [fx, fz, purpose] of plan.fixtures) {
    source.fitting(fx, fz, purpose, purpose.includes('bench') || purpose.includes('seat')
      ? 'pack4:058' : purpose.includes('store') || purpose.includes('box') ? 'pack4:057' : 'pack4:059');
  }
  const original = source.finish(plan.program, {
    towerPlan: plan.tower, stairFlights: plan.flights.length, roofProfile: plan.roof,
    beaconHeight: beaconFeet, beaconStation: [x, beaconFeet, z],
    beaconRoom: { min: [x0 + 1, beaconFeet, z0 + 1], max: [x1, beaconFeet + 3, z1], use: 'beacon-service' },
    upperRoute: { approach, stairs: stairRoute, stations, upperWalk },
  });
  const at = [plan.entry, 1, 1];
  const doors = [{
    id: `${original.id}#portal:${at.join(',')}`, portalAt: at, cells: [at, [at[0], 2, 1]],
    axis: [0, 1], yaw: 0, openOffset: 0.1, asset: 'pack2:020', initialOpen: true, from: 'outside', to: 'keeper-hall',
  }];
  return { original, staticPlacements: original.placements, doors };
}

const stall = 'pack4:057';
const bench = 'pack4:058';
const table = 'pack4:059';
const barrel = 'pack4:056';

const sandhalter = {
  kind: 'stable', biome: 'desert', size: 'large', index: 1,
  title: 'Sandhalter Rear Yard Stable', footprint: [51, 13, 38],
  program: 'A shaded intake leads to separated stall aisles, a supply room and an open rear exercise yard with a covered watering bay.',
  walls: stone, cover: timber,
  wings: [
    { name: 'shade intake', bounds: [5, 1, 22, 12], ridge: 'z', eave: 5 },
    { name: 'central feed aisle', bounds: [14, 10, 31, 24], ridge: 'z', eave: 7 },
    { name: 'east stall wing', bounds: [28, 9, 45, 22], ridge: 'x', eave: 5 },
    { name: 'west stall wing', bounds: [2, 19, 17, 34], ridge: 'x', eave: 5 },
    { name: 'south tack house', bounds: [16, 23, 37, 33], ridge: 'z', eave: 6 },
    { name: 'watering bay', bounds: [38, 19, 48, 31], ridge: 'z', eave: 5 },
  ],
  uncovered: [
    { name: 'arrival apron', bounds: [8, 0, 15, 0] },
    { name: 'exercise yard', bounds: [18, 34, 37, 36] },
    { name: 'south water apron', bounds: [38, 32, 47, 36] },
  ],
  segments: [[14, 12, 22, 12], [28, 10, 28, 21], [14, 19, 14, 24],
    [2, 27, 17, 27], [18, 24, 31, 24], [38, 19, 38, 22], [27, 25, 27, 33]],
  doors: [
    ['outside', 'intake', 11, 1, 0], ['intake', 'feed-aisle', 19, 12, 0],
    ['feed-aisle', 'east-stalls', 28, 16, 1], ['feed-aisle', 'west-stalls', 14, 22, 1],
    ['west-stalls', 'south-stalls', 8, 27, 0], ['feed-aisle', 'tack', 22, 24, 0],
    ['tack', 'supply', 27, 28, 1], ['east-stalls', 'water', 38, 21, 1],
    ['supply', 'exercise-yard', 33, 33, 0], ['water', 'exercise-yard', 43, 31, 0],
  ],
  rooms: [
    ['intake', 6, 2, 21, 11], ['feed-aisle', 15, 13, 27, 23], ['east-stalls', 29, 10, 37, 21],
    ['west-stalls', 3, 20, 13, 26], ['south-stalls', 3, 28, 16, 33], ['tack', 17, 25, 26, 32],
    ['supply', 28, 25, 36, 32], ['water', 39, 20, 47, 30], ['exercise-yard', 18, 32, 47, 36],
  ],
  windows: [[7, 1, 'north'], [16, 1, 'north'], [5, 7, 'west'], [32, 9, 'north'],
    [40, 9, 'north'], [45, 14, 'east'], [2, 23, 'west'], [2, 31, 'west'],
    [11, 34, 'south'], [48, 25, 'east'], [21, 33, 'south'], [47, 19, 'north']],
  posts: [[8, 5], [14, 5], [19, 6], [8, 9], [16, 9], [17, 15], [23, 15], [25, 19],
    [18, 20], [21, 22], [31, 13], [35, 14], [32, 19], [41, 12], [42, 17],
    [5, 21], [10, 21], [5, 25], [11, 25], [5, 30], [11, 30], [14, 32],
    [20, 27], [24, 27], [21, 31], [30, 27], [35, 26], [33, 30], [40, 25], [45, 23], [45, 28]],
  fixtures: [
    [11, 6, table, 'intake register'], [18, 8, bench, 'waiting seat'],
    [23, 19, stall, 'feed crate'], [34, 16, barrel, 'east feed barrel'],
    [8, 23, barrel, 'west feed barrel'], [8, 31, stall, 'south feed chest'],
    [22, 29, table, 'tack worktable'], [34, 27, stall, 'supply chest'],
    [43, 27, barrel, 'watering barrel'], [29, 35, bench, 'yard seat'],
  ],
};

const lockmere = {
  kind: 'harbor-office', biome: 'temperate', size: 'large', index: 2,
  title: 'Lockmere Split Customs Harbor Office', footprint: [54, 13, 39],
  program: 'An offset road vestibule opens to a customs counter. Cargo inspection and records use different wings and the covered dispatch bay leads to twin quay aprons.',
  walls: stone, cover: timber,
  wings: [
    { name: 'road vestibule', bounds: [20, 1, 37, 13], ridge: 'z', eave: 6 },
    { name: 'customs hall', bounds: [13, 9, 43, 22], ridge: 'x', eave: 7 },
    { name: 'west records wing', bounds: [2, 17, 17, 30], ridge: 'z', eave: 5 },
    { name: 'east cargo inspection', bounds: [36, 18, 51, 34], ridge: 'z', eave: 6 },
    { name: 'south bonded store', bounds: [18, 20, 32, 33], ridge: 'x', eave: 5 },
  ],
  uncovered: [
    { name: 'road apron', bounds: [24, 0, 32, 0] },
    { name: 'west quay', bounds: [19, 34, 31, 37] },
    { name: 'east quay', bounds: [37, 35, 51, 37] },
  ],
  segments: [[20, 13, 37, 13], [16, 17, 16, 22], [37, 18, 37, 22],
    [18, 22, 32, 22], [8, 23, 8, 30], [36, 27, 51, 27], [25, 23, 25, 33]],
  doors: [
    ['outside', 'vestibule', 28, 1, 0], ['vestibule', 'customs', 28, 13, 0],
    ['customs', 'registry', 16, 19, 1], ['customs', 'inspection', 37, 20, 1],
    ['registry', 'records', 8, 25, 1], ['customs', 'west-store', 22, 22, 0],
    ['customs', 'east-store', 29, 22, 0], ['west-store', 'east-store', 25, 28, 1],
    ['inspection', 'dispatch', 44, 27, 0], ['east-store', 'west-quay', 29, 33, 0],
    ['dispatch', 'east-quay', 45, 34, 0],
  ],
  rooms: [
    ['vestibule', 21, 2, 36, 12], ['customs', 17, 14, 36, 21], ['registry', 9, 18, 15, 29],
    ['records', 3, 18, 7, 29], ['inspection', 38, 19, 50, 26], ['dispatch', 37, 28, 50, 33],
    ['west-store', 19, 23, 24, 32], ['east-store', 26, 23, 31, 32],
    ['west-quay', 19, 34, 31, 37], ['east-quay', 37, 35, 51, 37],
  ],
  windows: [[23, 1, 'north'], [33, 1, 'north'], [37, 6, 'east'], [20, 6, 'west'],
    [15, 9, 'north'], [40, 9, 'north'], [2, 21, 'west'], [2, 27, 'west'],
    [13, 30, 'south'], [51, 22, 'east'], [51, 30, 'east'], [41, 34, 'south'], [21, 33, 'south']],
  posts: [[23, 5], [29, 5], [34, 5], [24, 9], [31, 9], [34, 11], [16, 11],
    [19, 15], [24, 16], [29, 16], [34, 16], [20, 19], [25, 19], [32, 19],
    [40, 14], [5, 20], [11, 20], [12, 23], [5, 26], [11, 27], [40, 21], [46, 21], [48, 24],
    [40, 25], [39, 31], [45, 30], [48, 31], [22, 25], [22, 30], [29, 26], [28, 31]],
  fixtures: [
    [27, 7, bench, 'arrival bench'], [33, 8, table, 'visitor register'],
    [26, 17, table, 'customs counter'], [31, 19, stall, 'sealed duty receipts'],
    [10, 22, table, 'registry desk'], [5, 24, stall, 'shipment archive'],
    [44, 23, table, 'inspection table'], [46, 25, barrel, 'inspection sample'],
    [42, 31, stall, 'dispatch crate'], [22, 28, stall, 'bonded store crate'],
    [29, 30, barrel, 'sealed cargo barrel'], [24, 36, barrel, 'quay barrel'],
  ],
};

export function buildRushlightBeacon() { return buildBeacon(rushlight).original; }
export function buildSandhalterStable() { return buildService(sandhalter).original; }
export function buildLockmereHarborOffice() { return buildService(lockmere).original; }
export function buildReleasedLighthouseOverlay() { return buildBeacon(rushlight); }
export function buildReleasedServiceOverlays() { return [sandhalter, lockmere].map(buildService); }
