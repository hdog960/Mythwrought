import { assertSlot } from '../roadmap-3b/roster.mjs';

const stone = 'builtin:stone';
const wood = 'builtin:wood';
const stairs = 'pack2:017';
const lantern = 'pack4:035';
const cardinal = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (...coordinates) => coordinates.join(',');
const planar = value => value.split(',').map(Number);

const desert = {
  biome: 'desert', variant: 1, title: 'Duneclasp Twin Freight Circuit',
  width: 469, depth: 381, deckY: 15,
  path: [[6, 6], [454, 6], [454, 76], [432, 76], [432, 124], [461, 124], [461, 211],
    [418, 211], [418, 264], [446, 264], [446, 371], [302, 371], [302, 345], [226, 345],
    [226, 374], [121, 374], [121, 339], [64, 339], [64, 364], [6, 364], [6, 255],
    [45, 255], [45, 192], [6, 192], [6, 97], [30, 97], [30, 52], [6, 52], [6, 6]],
  gates: [92, 278],
  stairRuns: [126, 318],
  shelters: [77, 264],
  rooms: [
    { id: 'freight-store', x: 58, z: 50, width: 25, depth: 16, door: 68, kind: 'provision-hall' },
    { id: 'covered-exchange', x: 208, z: 70, width: 28, depth: 19, door: 221, kind: 'trade-hall' },
  ],
  inside: [190, 101],
  detail: 'Two freight gates, split north-wall stair access and two stores serve a long, indented perimeter.',
};

const grove = {
  biome: 'enchanted-forest', variant: 1, title: 'Alderroot Forked Greenwall',
  width: 455, depth: 431, deckY: 17,
  path: [[6, 6], [390, 6], [390, 39], [441, 39], [441, 131], [406, 131],
    [406, 170], [426, 170], [426, 218], [389, 218], [389, 267], [443, 267],
    [443, 405], [343, 405], [343, 424], [255, 424], [255, 375], [188, 375],
    [188, 409], [65, 409], [65, 366], [11, 366], [11, 283], [49, 283], [49, 219],
    [82, 219], [82, 172], [6, 172], [6, 116], [33, 116], [33, 66], [6, 66], [6, 6]],
  gates: [173],
  stairRuns: [109, 279],
  shelters: [86, 215, 340],
  rooms: [
    { id: 'grove-welcome', x: 173, z: 47, width: 21, depth: 21, door: 183, kind: 'entry-hall' },
    { id: 'seed-exchange', x: 74, z: 89, width: 24, depth: 13, door: 87, kind: 'trade-hall' },
    { id: 'canopy-supply', x: 289, z: 67, width: 19, depth: 26, door: 297, kind: 'provision-hall' },
  ],
  inside: [150, 110],
  detail: 'A single grove gate feeds a branching courtyard spine, two independent ascents and three sheltered lookouts.',
};

function* area(x, z, width, depth) {
  for (let a = x; a < x + width; a++) {
    for (let b = z; b < z + depth; b++) yield [a, b];
  }
}

function* orthogonal([x, z], [endX, endZ]) {
  if (x !== endX && z !== endZ) throw new Error('Diagonal wall route');
  const dx = Math.sign(endX - x);
  const dz = Math.sign(endZ - z);
  yield [x, z];
  while (x !== endX || z !== endZ) {
    x += dx;
    z += dz;
    yield [x, z];
  }
}

function buildWall(plan) {
  const { deckY, width, depth, path, gates, stairRuns } = plan;
  const id = assertSlot('city-wall', plan.biome, 'large', plan.variant);
  const cells = new Map();
  const modules = new Map();
  const spaces = [];
  const openings = [];
  const clearances = [];
  const clearanceKeys = new Set();
  const features = [];
  const nodes = new Map();
  const edges = [];
  const wallMask = new Set();
  const deck = new Set();
  const deckTravel = new Set();
  const groundTravel = new Set();
  const stairExit = new Set();
  const height = deckY + 7;
  const footing = (x, z) => {
    if (!cells.has(key(x, 0, z))) place(x, 0, z, 'foundation', stone);
  };

  function place(x, y, z, role, asset) {
    const coordinate = key(x, y, z);
    if (cells.has(coordinate) || x < 0 || x >= width || y < 0 || y >= height || z < 0 || z >= depth) {
      throw new Error(`${id} has invalid ${role} cell ${coordinate}`);
    }
    const cell = [x, y, z, asset];
    cells.set(coordinate, cell);
    if (!modules.has(role)) modules.set(role, []);
    modules.get(role).push(cell);
  }

  function clearance(x, y, z, width, depth, height = 3) {
    const signature = key(x, y, z, width, depth, height);
    if (clearanceKeys.has(signature)) return;
    clearanceKeys.add(signature);
    clearances.push({ x, y, z, width, height, depth });
  }

  function node(id, x, y, z) {
    if (nodes.has(id)) throw new Error(`Duplicate navigation node ${id}`);
    const item = { id, x, y, z, width: 2, headroom: 3 };
    nodes.set(id, item);
    clearance(x, y, z, 2, 1);
    return id;
  }

  function edge(from, to, kind = 'level') {
    const a = nodes.get(from);
    const b = nodes.get(to);
    if (!a || !b || (a.x !== b.x && a.z !== b.z)) throw new Error(`Invalid wall route ${from} to ${to}`);
    edges.push({ from, to, kind });
    if (kind === 'stair') return;
    if (a.y !== b.y) throw new Error('Level route changed height');
    const x = Math.min(a.x, b.x);
    const z = Math.min(a.z, b.z);
    const laneWidth = Math.abs(a.x - b.x) + 2;
    const laneDepth = Math.abs(a.z - b.z) + 1;
    const travel = a.y === 1 ? groundTravel : deckTravel;
    clearance(x, a.y, z, laneWidth, laneDepth);
    for (const [u, v] of area(x, z, laneWidth, laneDepth)) travel.add(key(u, v));
  }

  path.slice(0, -1).forEach(([x, z], index) => node(`perimeter-${index}`, x, deckY, z));
  for (let index = 0; index < path.length - 1; index++) {
    const [start, end] = path.slice(index, index + 2);
    const accessNode = `perimeter-${index}`;
    edge(accessNode, `perimeter-${(index + 1) % (path.length - 1)}`);
    const x = Math.min(start[0], end[0]);
    const z = Math.min(start[1], end[1]);
    spaces.push({ id: `run-${index}`, kind: 'wall-run', accessNode,
      bounds: { x, y: deckY, z, width: Math.abs(start[0] - end[0]) + 2, depth: Math.abs(start[1] - end[1]) + 1, height: 3 } });
    for (const [cx, cz] of orthogonal(start, end)) {
      for (const [u, v] of area(cx - 2, cz - 2, 5, 5)) wallMask.add(key(u, v));
    }
  }

  const courtyard = node('north-courtyard', gates[0], 1, 12);
  gates.forEach((x, index) => {
    const outside = node(`gate-${index}`, x, 1, 3);
    const inside = index === 0 ? courtyard : node(`gate-court-${index}`, x, 1, 12);
    edge(outside, inside);
    if (inside !== courtyard) edge(courtyard, inside);
    openings.push({ id: outside, facing: 'north', x, y: 1, z: 3, width: 2, height: 3 });
    spaces.push({ id: `passage-${index}`, kind: 'gateway', accessNode: outside,
      bounds: { x, y: 1, z: 3, width: 2, depth: 10, height: 3 } });
    features.push({ name: `Road gate ${index + 1}`, position: [x, 1, 6], assetRef: 'pack5:094', state: 'open-passage candidate' });
  });

  const stairFooting = [];
  const bridgePiers = [];
  stairRuns.forEach((runX, index) => {
    const prefix = `ascent-${index}`;
    const bend = node(prefix + '-court', runX, 1, 12);
    const startZ = 15;
    const start = node(prefix + '-base', runX, 1, startZ - 1);
    edge(courtyard, bend);
    edge(bend, start);
    let previous = start;
    for (let step = 0; step < deckY - 1; step++) {
      const z = startZ + step;
      const top = 1 + step;
      stairFooting.push([runX, top, z]);
      const next = node(prefix + '-step-' + step, runX, top + 1, z);
      edge(previous, next, 'stair');
      previous = next;
    }
    const landZ = startZ + deckY - 1;
    const landing = node(prefix + '-landing', runX, deckY, landZ);
    const bridgeX = runX + 5;
    const turn = node(prefix + '-turn', bridgeX, deckY, landZ);
    const junction = node(prefix + '-junction', bridgeX, deckY, 6);
    edge(previous, landing);
    edge(landing, turn);
    edge(turn, junction);
    edge(junction, 'perimeter-0');
    stairExit.add(key(runX, landZ));
    stairExit.add(key(runX + 1, landZ));
    for (const [x, z] of area(bridgeX - 1, 7, 4, landZ - 5)) deck.add(key(x, z));
    for (const [x, z] of area(runX, landZ, 9, 3)) deck.add(key(x, z));
    for (let z = 10; z < landZ; z += 5) bridgePiers.push([bridgeX + 1, z]);
    bridgePiers.push([bridgeX + 1, landZ + 1], [runX + 2, landZ + 1]);
    spaces.push({ id: prefix + '-watch', kind: 'battlement', accessNode: landing,
      bounds: { x: runX, y: deckY, z: landZ, width: 9, depth: 3, height: 3 } });
  });

  for (const hall of plan.rooms) {
    const { id, x, z, width, depth, door, kind } = hall;
    const turn = node(id + '-approach', door, 1, 12);
    const threshold = node(id + '-entry', door, 1, z);
    const inside = node(id + '-inside', door, 1, z + Math.floor(depth / 2));
    edge(courtyard, turn);
    edge(turn, threshold);
    edge(threshold, inside);
    spaces.push({ id, kind, accessNode: inside, bounds: { x, y: 1, z, width, depth, height: 3 } });
    features.push({ name: id + ' mounted lantern', position: [x + width - 3, 1, z + 3], assetRef: lantern });
  }

  for (const [index, x] of plan.shelters.entries()) {
    const accessNode = node(`sentry-${index}`, x, deckY, 6);
    edge('perimeter-0', accessNode);
    spaces.push({ id: `sentry-cover-${index}`, kind: 'covered-sentry', accessNode,
      bounds: { x: x - 3, y: deckY, z: 4, width: 9, depth: 5, height: 3 } });
  }

  for (const column of wallMask) {
    const [x, z] = planar(column);
    footing(x, z);
    deck.add(column);
    const gap = z >= 4 && z <= 8 && gates.some(gate => x >= gate && x < gate + 2);
    for (let y = gap ? 4 : 1; y < deckY - 1; y++) place(x, y, z, 'wall', stone);
  }
  for (const column of groundTravel) footing(...planar(column));
  for (const [x, y, z] of stairFooting) {
    for (const u of [x, x + 1]) {
      footing(u, z);
      for (let rise = 1; rise < y; rise++) place(u, rise, z, 'stair-bearing', stone);
      place(u, y, z, 'stair', stairs);
    }
  }
  for (const [x, z] of bridgePiers) {
    if (groundTravel.has(key(x, z))) continue;
    footing(x, z);
    for (let y = 1; y < deckY - 1; y++) place(x, y, z, 'bridge-bearing', stone);
  }
  for (const column of deckTravel) {
    if (!deck.has(column) && !stairFooting.some(([x, y, z]) => y === deckY - 1 &&
        (key(x, z) === column || key(x + 1, z) === column))) throw new Error(`Unsupported deck path ${column}`);
  }
  for (const column of deck) {
    const [x, z] = planar(column);
    place(x, deckY - 1, z, 'floor', stone);
    const border = cardinal.some(([dx, dz]) => !deck.has(key(x + dx, z + dz)));
    if (!border || stairExit.has(column) || deckTravel.has(column)) continue;
    place(x, deckY, z, 'parapet', stone);
    if ((x + z) % 5 < 2) place(x, deckY + 1, z, 'crenel', stone);
  }
  for (const hall of plan.rooms) {
    const { x, z, width, depth, door } = hall;
    for (const [u, v] of area(x, z, width, depth)) {
      footing(u, v);
      const side = u === x || u === x + width - 1;
      const boundary = side || v === z || v === z + depth - 1;
      const entrance = v === z && u >= door && u < door + 2;
      const pierRow = (v - z) % 4 === 2;
      const pierColumn = (u - x) % 4 === 1 || u === door - 2 || u === door + 3;
      const pier = pierRow && pierColumn && !groundTravel.has(key(u, v));
      if ((boundary && !entrance) || pier) {
        for (let y = 1; y < 4; y++) {
          if (side && y === 2 && (v - z) % 5 === 2) continue;
          place(u, y, v, boundary ? 'service-wall' : 'service-roof-bearing', stone);
        }
      }
      place(u, 4, v, 'roof', wood);
    }
    place(x + width - 3, 1, z + 3, 'furnishing', lantern);
  }
  for (const x of plan.shelters) {
    for (const [a, b] of area(x - 3, 4, 9, 5)) place(a, deckY + 3, b, 'roof', wood);
    for (const a of [x - 3, x + 1, x + 5]) {
      for (const b of [4, 8]) {
        for (let y = deckY; y < deckY + 3; y++) {
          if (!cells.has(key(a, y, b))) place(a, y, b, 'sentry-pier', wood);
        }
      }
    }
  }

  const blueprint = {
    id, type: 'city-wall', biome: plan.biome, size: 'large', variant: plan.variant, title: plan.title,
    status: 'theoretical', activated: false, envelope: { x: 0, y: 0, z: 0, width, height, depth },
    modules: [...modules].map(([role, cells]) => ({ id: role, role, cells })),
    clearances, openings, spaces, navigation: { entry: 'gate-0', nodes: [...nodes.values()], edges },
    features,
    fortification: {
      wallPath: path.map(at => [...at]), interiorWitness: [...plan.inside], gateIndices: [...gates],
      stairRuns: stairRuns.map(x => ({ x, width: 2, firstZ: 15, northFacingYaw: 0, rise: deckY - 1 })),
      profile: plan.detail,
    },
  };
  return blueprint;
}

export function buildDuneclaspFreightCircuit() {
  return buildWall(desert);
}

export function buildAlderrootGreenwall() {
  return buildWall(grove);
}
