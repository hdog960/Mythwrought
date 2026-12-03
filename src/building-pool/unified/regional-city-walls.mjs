import { assertSlot } from '../roadmap-3b/roster.mjs';

const stone = 'builtin:stone';
const wood = 'builtin:wood';
const stairs = 'pack2:017';
const panel = 'pack2:020';
const lantern = 'pack4:035';
const key = (...coords) => coords.join(',');
const point = pair => pair.split(',').map(Number);
const neighbors = [[-1, 0], [1, 0], [0, -1], [0, 1]];

const shalegate = {
  title: 'Shalegate Recessed Ridge Circuit', biome: 'mountain',
  width: 431, depth: 322, deckY: 12,
  path: [[7, 6], [402, 6], [402, 45], [421, 45], [421, 93], [397, 93], [397, 156],
    [416, 156], [416, 246], [380, 246], [380, 313], [301, 313], [301, 284], [243, 284],
    [243, 240], [174, 240], [174, 305], [89, 305], [89, 285], [16, 285], [16, 224],
    [65, 224], [65, 158], [43, 158], [43, 109], [7, 109], [7, 6]],
  shoulders: [[421, 93, 4], [397, 156, 4], [380, 246, 5], [243, 240, 4], [174, 240, 4], [65, 158, 4]],
  gates: [99, 303], stairsAt: [121, 279], shelters: [[67, 3], [180, 4], [349, 3]],
  rooms: [
    { id: 'ridge-pass-registrar', kind: 'entry-hall', x: 82, z: 43, width: 24, depth: 19, door: 94 },
    { id: 'sheltered-grain-store', kind: 'provision-hall', x: 163, z: 65, width: 31, depth: 24, door: 181 },
    { id: 'ridgework-supply', kind: 'provision-hall', x: 329, z: 42, width: 23, depth: 18, door: 338 },
  ],
  interior: [150, 118],
  detail: 'The south perimeter steps around a deep ridge recess. Two highland road gates feed an inner path linking three service rooms and two independent deck ascents.',
};

const reedcross = {
  title: 'Reedcross Double Reach Circuit', biome: 'temperate',
  width: 414, depth: 369, deckY: 14,
  path: [[7, 6], [386, 6], [386, 83], [406, 83], [406, 157], [355, 157], [355, 223],
    [383, 223], [383, 301], [349, 301], [349, 359], [256, 359], [256, 326], [198, 326],
    [198, 350], [111, 350], [111, 322], [42, 322], [42, 286], [18, 286], [18, 213],
    [12, 213], [12, 168], [87, 168], [87, 101], [7, 101], [7, 6]],
  shoulders: [[386, 83, 4], [406, 157, 4], [355, 223, 4], [349, 301, 5], [111, 322, 4], [87, 168, 5]],
  gates: [47, 172, 318], stairsAt: [97, 242], shelters: [[65, 3], [148, 3], [301, 4], [364, 3]],
  rooms: [
    { id: 'west-porter-lodge', kind: 'entry-hall', x: 52, z: 39, width: 21, depth: 17, door: 60 },
    { id: 'reed-goods-exchange', kind: 'trade-hall', x: 134, z: 66, width: 32, depth: 19, door: 148 },
    { id: 'central-provisions', kind: 'provision-hall', x: 196, z: 47, width: 23, depth: 23, door: 209 },
    { id: 'east-road-registry', kind: 'entry-hall', x: 324, z: 50, width: 24, depth: 18, door: 334 },
  ],
  interior: [173, 115],
  detail: 'Three lowland road gates open to a long inner walkway. Wide corner platforms overlook two recesses on the east and west reaches.',
};

function* rectangle(x, z, width, depth) {
  for (let u = x; u < x + width; u++) {
    for (let v = z; v < z + depth; v++) yield [u, v];
  }
}

function* line([x, z], [endX, endZ]) {
  if (x !== endX && z !== endZ) throw new Error('Wall segments must be orthogonal');
  const dx = Math.sign(endX - x);
  const dz = Math.sign(endZ - z);
  yield [x, z];
  while (x !== endX || z !== endZ) {
    x += dx;
    z += dz;
    yield [x, z];
  }
}

function buildCircuit(plan) {
  const { width, depth, deckY, path, gates, stairsAt } = plan;
  const height = deckY + 7;
  const id = assertSlot('city-wall', plan.biome, 'large', 2);
  const cellKeys = new Set();
  const structural = new Map();
  const clearances = new Map();
  const spaces = [];
  const openings = [];
  const features = [];
  const gateAssemblies = [];
  const nodes = new Map();
  const edges = [];
  const perimeter = new Set();
  const elevatedPlatform = new Set();
  const elevatedRoute = new Set();
  const groundRoute = new Set();

  function place(x, y, z, asset, role) {
    const address = key(x, y, z);
    if (cellKeys.has(address) || x < 0 || z < 0 || y < 0 || x >= width || z >= depth || y >= height) {
      throw new RangeError(`${id} has an invalid ${role} cell at ${address}`);
    }
    if (!structural.has(role)) structural.set(role, []);
    structural.get(role).push([x, y, z, asset]);
    cellKeys.add(address);
  }

  function footing(x, z) {
    if (!cellKeys.has(key(x, 0, z))) place(x, 0, z, stone, 'foundation');
  }

  function reserve(x, y, z, width, depth) {
    clearances.set(key(x, y, z, width, depth), { x, y, z, width, depth, height: 3 });
  }

  function addNode(name, x, y, z) {
    if (nodes.has(name)) throw new Error(`Duplicate navigation node ${name}`);
    nodes.set(name, { id: name, x, y, z, width: 2, headroom: 3 });
    reserve(x, y, z, 2, 1);
    return name;
  }

  function link(from, to, kind = 'level') {
    const a = nodes.get(from);
    const b = nodes.get(to);
    if (!a || !b || (a.x !== b.x && a.z !== b.z)) throw new Error(`Invalid link ${from} to ${to}`);
    edges.push({ from, to, kind });
    if (kind === 'stair') return;
    const x = Math.min(a.x, b.x);
    const z = Math.min(a.z, b.z);
    const width = Math.abs(a.x - b.x) + 2;
    const depth = Math.abs(a.z - b.z) + 1;
    reserve(x, a.y, z, width, depth);
    const route = a.y === 1 ? groundRoute : elevatedRoute;
    for (const at of rectangle(x, z, width, depth)) route.add(key(...at));
  }

  const corners = path.slice(0, -1).map(([x, z], index) => addNode(`perimeter-${index}`, x, deckY, z));
  for (const [index, corner] of corners.entries()) {
    const [start, end] = path.slice(index, index + 2);
    link(corner, corners[(index + 1) % corners.length]);
    const radius = index === 0 || index % 4 !== 2 ? 2 : 3;
    for (const [x, z] of line(start, end)) {
      for (const at of rectangle(x - radius, z - radius, 2 * radius + 1, 2 * radius + 1)) perimeter.add(key(...at));
    }
    spaces.push({ id: `run-${index}`, kind: 'wall-run', accessNode: corner, bounds: {
      x: Math.min(start[0], end[0]), y: deckY, z: Math.min(start[1], end[1]),
      width: Math.abs(start[0] - end[0]) + 2, depth: Math.abs(start[1] - end[1]) + 1, height: 3,
    } });
  }
  for (const [x, z, radius] of plan.shoulders) {
    for (const at of rectangle(x - radius, z - radius, 2 * radius + 1, 2 * radius + 1)) perimeter.add(key(...at));
  }

  const mainRoute = addNode('inside-road', gates[0], 1, 12);
  for (const [index, x] of gates.entries()) {
    const gate = addNode(`gate-${index}`, x, 1, 3);
    const lane = index === 0 ? mainRoute : addNode(`inside-road-${index}`, x, 1, 12);
    link(gate, lane);
    if (index) link(mainRoute, lane);
    openings.push({ id: gate, facing: 'north', x, y: 1, z: 3, width: 2, height: 3 });
    spaces.push({ id: `passage-${index}`, kind: 'gateway', accessNode: gate,
      bounds: { x, y: 1, z: 3, width: 2, depth: 10, height: 3 } });
    const cells = [x, x + 1].flatMap(u => [1, 2, 3].map(y => [u, y, 6]));
    gateAssemblies.push({ openingId: gate, facing: 'north', asset: panel, orientation: 0, defaultState: { open: true }, cells });
    features.push({ name: `Road gate ${index + 1}`, position: [x, 1, 6], assetRef: panel, state: 'open-panel assembly candidate' });
  }

  const treads = [];
  const piers = [];
  for (const [index, x] of stairsAt.entries()) {
    const prefix = `ascent-${index}`;
    const bend = addNode(prefix + '-road', x, 1, 12);
    const base = addNode(prefix + '-base', x, 1, 14);
    link(mainRoute, bend);
    link(bend, base);
    let previous = base;
    for (let y = 1; y < deckY; y++) {
      const z = 14 + y;
      const tread = addNode(prefix + '-step-' + (y - 1), x, y + 1, z);
      link(previous, tread, 'stair');
      treads.push([x, y, z]);
      previous = tread;
    }
    const endZ = 14 + deckY;
    const bridgeX = x + 5;
    const landing = addNode(prefix + '-landing', x, deckY, endZ);
    const turn = addNode(prefix + '-turn', bridgeX, deckY, endZ);
    const junction = addNode(prefix + '-junction', bridgeX, deckY, 6);
    link(previous, landing);
    link(landing, turn);
    link(turn, junction);
    link(junction, corners[0]);
    for (const at of rectangle(bridgeX - 1, 8, 4, endZ - 6)) elevatedPlatform.add(key(...at));
    for (const at of rectangle(x, endZ, 9, 3)) elevatedPlatform.add(key(...at));
    for (let z = 10; z <= endZ; z += 4) piers.push([bridgeX + 1, z]);
    piers.push([x + 2, endZ + 1]);
    spaces.push({ id: prefix + '-watch', kind: 'battlement', accessNode: landing,
      bounds: { x, y: deckY, z: endZ, width: 9, depth: 3, height: 3 } });
  }

  for (const room of plan.rooms) {
    const { id, kind, x, z, width, depth, door } = room;
    const turn = addNode(id + '-road', door, 1, 12);
    const entry = addNode(id + '-entry', door, 1, z);
    const middle = addNode(id + '-inside', door, 1, z + Math.floor(depth / 2));
    link(mainRoute, turn);
    link(turn, entry);
    link(entry, middle);
    spaces.push({ id, kind, accessNode: middle, bounds: { x, y: 1, z, width, depth, height: 3 } });
  }

  for (const [index, [x, reach]] of plan.shelters.entries()) {
    const sentry = addNode(`sentry-${index}`, x, deckY, 6);
    link(corners[0], sentry);
    spaces.push({ id: `sentry-cover-${index}`, kind: 'covered-sentry', accessNode: sentry,
      bounds: { x: x - reach, y: deckY, z: 4, width: 2 * reach + 3, depth: 5, height: 3 } });
  }

  for (const address of perimeter) {
    const [x, z] = point(address);
    footing(x, z);
    elevatedPlatform.add(address);
    const openThreshold = z >= 4 && z <= 8 && gates.some(gate => x === gate || x === gate + 1);
    for (let y = openThreshold ? 4 : 1; y < deckY - 1; y++) place(x, y, z, stone, 'wall');
  }
  for (const address of groundRoute) footing(...point(address));
  for (const [x, y, z] of treads) {
    for (const u of [x, x + 1]) {
      footing(u, z);
      for (let rise = 1; rise < y; rise++) place(u, rise, z, stone, 'stair-bearing');
      place(u, y, z, stairs, 'stair');
    }
  }
  for (const [x, z] of piers) {
    const address = key(x, z);
    if (perimeter.has(address) || groundRoute.has(address)) continue;
    footing(x, z);
    for (let y = 1; y < deckY - 1; y++) place(x, y, z, stone, 'bridge-bearing');
  }

  for (const address of elevatedPlatform) {
    const [x, z] = point(address);
    place(x, deckY - 1, z, stone, 'floor');
    const border = neighbors.some(([dx, dz]) => !elevatedPlatform.has(key(x + dx, z + dz)));
    if (!border || elevatedRoute.has(address)) continue;
    place(x, deckY, z, stone, 'parapet');
    if ((2 * x + z) % 7 < 3) place(x, deckY + 1, z, stone, 'crenel');
  }

  for (const room of plan.rooms) {
    const { id, x, z, width, depth, door } = room;
    for (const [u, v] of rectangle(x, z, width, depth)) {
      footing(u, v);
      const side = u === x || u === x + width - 1;
      const boundary = side || v === z || v === z + depth - 1;
      const gate = v === z && (u === door || u === door + 1);
      const pier = ((u - x) % 4 === 2 || u === door - 2 || u === door + 3)
        && (v - z) % 4 === 1 && !groundRoute.has(key(u, v));
      if ((boundary && !gate) || pier) {
        for (let y = 1; y <= 3; y++) {
          if (side && y === 2 && (v - z) % 6 === 3) continue;
          place(u, y, v, stone, boundary ? 'service-wall' : 'service-roof-bearing');
        }
      }
      place(u, 4, v, wood, 'roof');
    }
    const mount = [x + width - 3, 1, z + 3];
    place(...mount, lantern, 'furnishing');
    features.push({ name: id + ' mounted lantern', position: mount, assetRef: lantern });
  }

  for (const [x, reach] of plan.shelters) {
    const start = x - reach;
    const end = x + reach + 2;
    for (const [u, z] of rectangle(start, 4, end - start + 1, 5)) place(u, deckY + 3, z, wood, 'roof');
    for (let u = start; u <= end; u += 3) {
      for (const z of [4, 8]) {
        for (let y = deckY; y < deckY + 3; y++) {
          if (!cellKeys.has(key(u, y, z))) place(u, y, z, wood, 'sentry-pier');
        }
      }
    }
  }

  return {
    id, title: plan.title, type: 'city-wall', biome: plan.biome, size: 'large', variant: 2,
    status: 'theoretical', activated: false, envelope: { x: 0, y: 0, z: 0, width, height, depth },
    modules: [...structural].map(([role, cells]) => ({ id: role, role, cells })),
    clearances: [...clearances.values()], openings, spaces, navigation: { entry: 'gate-0', nodes: [...nodes.values()], edges },
    features, gateAssemblies,
    fortification: {
      wallPath: path.map(at => [...at]), interiorWitness: [...plan.interior], gateIndices: [...gates],
      stairRuns: stairsAt.map(x => ({ x, width: 2, firstZ: 15, northFacingYaw: 0, rise: deckY - 1 })),
      profile: plan.detail,
    },
  };
}

export function buildShalegateCityWall() { return buildCircuit(shalegate); }
export function buildReedcrossCityWall() { return buildCircuit(reedcross); }
