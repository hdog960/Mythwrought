// Physical formations from the original Frostbound catalog at 9546093f7.
import { BLOCK, worldKey } from '../voxel.mjs';
import { ENVIRONMENT_GROUND as geology } from '../environment-ground.mjs';
import { glacierlandsWeight, silverwoodWeight, whiteExpanseWeight } from './mirrorfrost-weight.mjs';

const nativeIce = new Set([272, 275, 276, 279]);

export function surveyGlacierBridge(world, { x, z, axis, span }) {
  if (![x, z, span].every(Number.isSafeInteger) || span < 5 || span > 11 || !['x', 'z'].includes(axis)) return null;
  const at = (run, across) => axis === 'x' ? [x + run, z + across] : [x + across, z + run];
  const protectedAt = (a, y, b) => world.environmentCaves.get(a, y, b) !== undefined ||
    world.edits.has(worldKey(a, y, b));
  function cap(a, b) {
    const column = world._columnPlan(a, b);
    if (!column.size || glacierlandsWeight(a, b, world.seed) < .53) return null;
    const y = Math.max(...column.keys());
    return nativeIce.has(world.get(a, y, b)) && !protectedAt(a, y, b) &&
      !protectedAt(a, y - 1, b) && world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const near = cap(x, z), far = cap(...at(span + 1, 0));
  if (near === null || far === null || Math.abs(near - far) > 1) return null;
  const deck = Math.max(near, far) + 1;
  if (deck < 5 || deck > 16) return null;
  const cells = [], route = [], banks = [];
  let deepFloor = 0;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  for (let run = -2; run <= span + 3; run++) {
    const across = run >= 0 && run <= span + 1 ? [-1, 0, 1] : [0];
    for (const width of across) {
      const [a, b] = at(run, width), terrain = cap(a, b);
      if (terrain === null) return null;
      const bank = run === 0 || run === span + 1;
      const covered = run > 0 && run <= span;
      const floor = bank || covered ? deck : terrain;
      if (terrain > floor || (bank && floor - terrain > 3)) return null;
      if ((run === -1 || run === span + 2) && deck - terrain > 1) return null;
      if (!clear(a, floor + 1, b) || !clear(a, floor + 2, b)) return null;
      if (bank) {
        if (terrain === deck) return null;
        banks.push([a, terrain, b]);
        for (let y = terrain + 1; y < deck; y++) {
          if (!clear(a, y, b)) return null;
          cells.push([a, y, b, 276]);
        }
      }
      if (bank || covered) {
        if (!clear(a, deck, b)) return null;
        cells.push([a, deck, b, width === 0 ? 275 : 276]);
      }
      if (covered && width === 0 && terrain <= deck - 2 && clear(a, deck - 1, b)) deepFloor++;
      if (width === 0) route.push([a, floor + 1, b]);
    }
  }
  if (deepFloor < Math.ceil(span / 2) || route.some((point, index) =>
    index > 0 && Math.abs(point[1] - route[index - 1][1]) > 1)) return null;
  return { name: 'Glacier Bridge', origin: [x, deck, z], axis, span, cells, banks, route, deepFloor };
}

const nativeFloor = new Set([272, 275, 276, 279, geology.slate, geology.gneiss]);
const pillars = [[-3, -3, 3], [-2, 2, 5], [2, -2, 4], [3, 3, 3]];

export function surveyWhisperingStones(world, { x, z, axis }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || silverwoodWeight(x, z, world.seed) < .8) return null;
  const at = (along, across) => axis === 'x' ? [x + along, z + across] : [x + across, z + along];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    if (silverwoodWeight(a, b, world.seed) < .7) return null;
    const floor = Math.max(...world._columnPlan(a, b).keys());
    if (floor < 3 || floor > 16 || !nativeFloor.has(world.get(a, floor, b)) ||
        world.get(a, floor - 1, b) === BLOCK.AIR || protectedAt(a, floor, b) || protectedAt(a, floor - 1, b)) return null;
    return floor;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [], cells = [], footings = [];
  for (let along = -5; along <= 5; along++) {
    const [a, b] = at(along, 0), y = cap(a, b);
    if (y !== floor) return null;
    for (let offset = 1; offset <= 3; offset++) {
      if (world.get(a, y + offset, b) !== BLOCK.AIR || protectedAt(a, y + offset, b)) return null;
    }
    route.push([a, y + 1, b]);
  }
  for (const [along, across, height] of pillars) {
    for (const width of [across, across + Math.sign(across)]) {
      const [a, b] = at(along, width), y = cap(a, b), top = width === across ? height : height - 1;
      if (y === null || Math.abs(y - floor) > 1) return null;
      footings.push([a, y, b]);
      for (let offset = 1; offset <= top; offset++) {
        if (world.get(a, y + offset, b) !== BLOCK.AIR || protectedAt(a, y + offset, b)) return null;
        cells.push([a, y + offset, b, offset === top ? 276 : width === across ? geology.slate : geology.gneiss]);
      }
    }
  }
  return { name: 'Whispering Stones', origin: [x, floor, z], axis, route, footings, cells };
}

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const ribs = [[-11, 3], [-7, 4], [-3, 4], [1, 5], [5, 4], [9, 3]];
const spineHeight = run => 11 - Math.floor(Math.abs(run - 1) / 3);

export function surveyFrozenWorldwyrm(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function' ||
      glacierlandsWeight(x, z, world.seed) < .78) return null;
  const at = (run, cross) => axis === 'x' ? [x + run, z + cross] : [x + cross, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const vacant = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (glacierlandsWeight(a, b, world.seed) < .6) return null;
    const floor = Math.max(...world._columnPlan(a, b).keys());
    if (floor < 4 || floor > 13 || !caps.has(world.get(a, floor, b)) || protectedAt(a, floor, b) ||
        protectedAt(a, floor - 1, b) || world.get(a, floor - 1, b) === BLOCK.AIR) return null;
    return floor;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = new Map(), footings = [], route = [];
  function add(a, low, high, b, id) {
    for (let y = low; y <= high; y++) {
      if (!vacant(a, y, b)) return false;
      const key = worldKey(a, y, b);
      if (!cells.has(key)) cells.set(key, [a, y, b, id]);
    }
    return true;
  }
  for (let run = -10; run <= 10; run++) {
    const [a, b] = at(run, 0), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 1 ||
        (route.length > 0 && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => vacant(a, ground + dy, b))) return null;
    route.push([a, ground + 1, b]);
  }
  for (let run = -15; run <= 13; run++) {
    const [a, b] = at(run, 0), crown = floor + spineHeight(run);
    if (!add(a, crown - 1, crown, b, run % 4 === 0 ? rime : blueIce)) return null;
  }
  for (const [run, width] of ribs) for (const side of [-1, 1]) {
    const [a, b] = at(run, width * side), ground = cap(a, b), crown = floor + spineHeight(run);
    if (ground === null || Math.abs(ground - floor) > 2) return null;
    footings.push([a, ground, b]);
    // Every inward step shares an edge with the outer step and the spine.
    let outerTop = crown - Math.ceil(width * .8);
    if (!add(a, ground + 1, outerTop, b, blueIce)) return null;
    for (let cross = width - 1; cross >= 1; cross--) {
      const [c, d] = at(run, cross * side), top = crown - Math.floor(cross * .8);
      if (!add(c, outerTop, top, d, cross === 1 ? clearIce : blueIce)) return null;
      outerTop = top;
    }
  }
  for (let run = 13; run <= 15; run++) {
    const crown = floor + spineHeight(13);
    for (let cross = -2; cross <= 2; cross++) {
      const [a, b] = at(run, cross);
      if (!add(a, crown - 2, crown + Number(run < 15), b, Math.abs(cross) === 2 ? rime : blueIce)) return null;
    }
  }
  return { name: 'Frozen Worldwyrm', origin: [x, floor, z], axis, cells: [...cells.values()], footings, route };
}

const peaks = [[-7, 0, 6], [-6, -4, 9], [-3, -7, 11], [0, -8, 13], [3, -7, 10], [6, -4, 9], [7, 0, 6]];

export function surveyCrownOfWinter(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function' ||
      whiteExpanseWeight(x, z, world.seed) < .82) return null;
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const at = (a, b) => [x + a * dx - b * dz, z + a * dz + b * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const vacant = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (whiteExpanseWeight(a, b, world.seed) < .65) return null;
    const floor = Math.max(...world._columnPlan(a, b).keys());
    if (floor < 4 || floor > 14 || !caps.has(world.get(a, floor, b)) || protectedAt(a, floor, b) ||
        protectedAt(a, floor - 1, b) || world.get(a, floor - 1, b) === BLOCK.AIR) return null;
    return floor;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = [], footings = [], route = [];
  for (let run = 6; run >= -5; run--) {
    const [a, b] = at(0, run), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 2 ||
        (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => vacant(a, ground + dy, b))) return null;
    route.push([a, ground + 1, b]);
  }
  for (const [a, b, height] of peaks) {
    const crown = floor + height, shoulder = Math.sign(a);
    for (const [dx, dz, top] of [[0, 0, crown], [0, 1, crown - 3], [shoulder || 1, 0, crown - 5]]) {
      const [c, d] = at(a + dx, b + dz), ground = cap(c, d);
      if (ground === null || Math.abs(ground - floor) > 2 || ground >= top) return null;
      footings.push([c, ground, d]);
      for (let y = ground + 1; y <= top; y++) {
        if (!vacant(c, y, d)) return null;
        cells.push([c, y, d, y === top ? rime : dx === 0 && dz === 0 && y > crown - 4 ? clearIce : blueIce]);
      }
    }
  }
  const [a, b] = at(0, -8);
  return { name: 'Crown of Winter', origin: [x, floor, z], axis: turn % 2 === 0 ? 'z' : 'x',
    tip: [a, floor + 13, b], cells, footings, route };
}
