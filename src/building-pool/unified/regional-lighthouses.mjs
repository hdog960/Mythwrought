import { sourcePlan } from '../roadmap-1b/m2-community-structures.mjs';

const stone = 'live:stone';
const timber = 'live:wood';
const steps = [
  [0, 1], [-1, 0], [0, -1], [1, 0],
];

function* rectangle([x0, z0, x1, z1]) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) yield [x, z];
}

const briarwatch = {
  biome: 'enchanted-forest', size: 'large', index: 4, title: 'Briarwatch Twin Gallery Beacon',
  dimensions: [44, 26, 33], tower: [19, 12, 36, 29], bevel: 2, roof: 'hip',
  wings: [[8, 1, 26, 17], [4, 16, 20, 31], [35, 18, 42, 27]],
  entry: 16, cuts: [[19, 12, 21, 13], [35, 28, 36, 29]],
  windows: [[10, 1, 'north'], [23, 1, 'north'], [4, 24, 'west'], [42, 22, 'east'], [9, 31, 'south']],
  fixtures: [[12, 7, 'signal log table'], [20, 7, 'arrival bench'], [9, 22, 'repair store'],
    [39, 22, 'timber maintenance table']],
  start: [22, 15], flights: [[3, 5], [0, 5], [1, 5]], lens: [26, 21],
  program: 'Two maintenance galleries flank an inset signal tower. A three-flight stair connects the entrance level to a crystal beacon.',
};
const moonbark = {
  biome: 'enchanted-forest', size: 'medium', index: 3, title: 'Moonbark Lantern Spur',
  dimensions: [32, 25, 29], tower: [3, 12, 18, 26], bevel: 1, roof: 'gable-x',
  wings: [[10, 1, 24, 15], [16, 19, 30, 25]], entry: 16,
  cuts: [[3, 25, 4, 26], [29, 24, 30, 25]],
  windows: [[12, 1, 'north'], [20, 1, 'north'], [3, 18, 'west'], [30, 22, 'east'], [22, 25, 'south']],
  fixtures: [[14, 6, 'arrival bench'], [20, 8, 'signal records table'], [24, 22, 'lens stores']],
  start: [6, 15], flights: [[3, 4], [0, 4], [1, 4], [2, 3]], lens: [11, 18],
  program: 'A long keeper’s spur angles toward the woods. The compact stair turns around the beacon core and finishes on a sheltered deck.',
};
const slatecrown = {
  biome: 'mountain', size: 'medium', index: 2, title: 'Slatecrown Pass Beacon',
  dimensions: [36, 25, 30], tower: [13, 9, 30, 26], bevel: 2, roof: 'terraced',
  wings: [[12, 1, 24, 14], [2, 11, 16, 23], [28, 15, 34, 23]], entry: 17,
  cuts: [[2, 11, 5, 15], [31, 15, 34, 16]],
  windows: [[14, 1, 'north'], [21, 1, 'north'], [2, 19, 'west'], [34, 21, 'east'], [7, 23, 'south']],
  fixtures: [[16, 6, 'pass register'], [21, 8, 'waiting bench'], [8, 18, 'signal oil stores']],
  start: [16, 12], flights: [[0, 5], [3, 5], [2, 5]], lens: [22, 17],
  program: 'A broad stone lookout stands above an offset pass register, with an open switchback route inside the recessed shoulder of the tower.',
};
const gritsill = {
  biome: 'mountain', size: 'small', index: 3, title: 'Gritsill Ridge Lantern',
  dimensions: [27, 21, 26], tower: [4, 8, 20, 23], bevel: 3, roof: 'gable-z',
  wings: [[10, 1, 19, 12], [17, 15, 25, 21]], entry: 14,
  cuts: [[24, 19, 25, 21]],
  windows: [[11, 1, 'north'], [17, 1, 'north'], [4, 15, 'west'], [25, 17, 'east'], [21, 21, 'south']],
  fixtures: [[12, 5, 'trail register'], [16, 7, 'keeper bench'], [23, 17, 'maintenance crate']],
  start: [7, 11], flights: [[3, 4], [0, 4], [1, 3]], lens: [13, 16],
  program: 'The narrow spur entrance meets a short, beveled tower. Its watchers use three open flights to reach a high crystal lantern.',
};
const palegale = {
  biome: 'snow', size: 'large', index: 3, title: 'Palegale Snow Lantern',
  dimensions: [41, 32, 34], tower: [21, 12, 38, 31], bevel: 2, roof: 'steep',
  wings: [[6, 1, 26, 17], [2, 16, 23, 27]], entry: 19,
  cuts: [[2, 22, 6, 27], [6, 1, 9, 5], [35, 29, 38, 31]],
  windows: [[12, 1, 'north'], [24, 1, 'north'], [2, 19, 'west'], [38, 20, 'east'], [11, 27, 'south']],
  fixtures: [[16, 6, 'keeper table'], [23, 6, 'warming bench'], [11, 20, 'snow shutter store'], [17, 24, 'dry linen box']],
  start: [24, 15], flights: [[3, 5], [0, 6], [1, 5], [2, 4]], lens: [31, 21],
  program: 'A high snow lantern rises above a sheltered entry and a broad shutter store. Four flights link the keeper hall to the lens deck.',
};
const celandine = {
  biome: 'temperate', size: 'small', index: 3, title: 'Celandine River Beacon',
  dimensions: [34, 22, 29], tower: [13, 9, 26, 23], bevel: 1, roof: 'offset',
  wings: [[7, 1, 20, 13], [18, 19, 31, 26]], entry: 11,
  cuts: [[7, 1, 8, 4], [29, 24, 31, 26]],
  windows: [[14, 1, 'north'], [18, 1, 'north'], [7, 8, 'west'], [31, 22, 'east'], [23, 26, 'south']],
  fixtures: [[10, 6, 'river ledger table'], [17, 7, 'keeper seat'], [28, 22, 'tools and oil crate']],
  start: [16, 12], flights: [[3, 3], [0, 4], [1, 3]], lens: [19, 15],
  program: 'A winding river-side keep links a low ledger wing to a rear tool house. Timber stairs rise to a compact glazed crystal room.',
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

export function buildBriarwatchBeacon() { return buildBeacon(briarwatch).original; }
export function buildMoonbarkBeacon() { return buildBeacon(moonbark).original; }
export function buildSlatecrownBeacon() { return buildBeacon(slatecrown).original; }
export function buildGritsillBeacon() { return buildBeacon(gritsill).original; }
export function buildPalegaleBeacon() { return buildBeacon(palegale).original; }
export function buildCelandineBeacon() { return buildBeacon(celandine).original; }

export function buildRegionalLighthouseOverlays() {
  return [briarwatch, moonbark, slatecrown, gritsill, palegale, celandine].map(buildBeacon);
}
