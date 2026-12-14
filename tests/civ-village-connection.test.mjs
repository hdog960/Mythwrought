import assert from 'node:assert/strict';
import test from 'node:test';
import { settlementBiomeAt } from '../src/civilization/site-discovery.mjs';
import { findVillageConnection, hasWalkableSettlementEntrance, scanVillageConnection,
  verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { createManual14Layer } from '../src/builder-assets/manual14-layer.mjs';
import { groundCell } from '../src/block-packs/pack-2/ground.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';

const start = [0, 5, 0];
const end = [2, 5, 0];
const direct = [start, [1, 5, 0], end];
const seed = 19;
const site = { biome: settlementBiomeAt(0, 0, seed) };

const world = stagedNonblockCollision => ({
  seed, edits: new Map(), naturalUnderworldCutAt: () => false, environmentCaves: new Map(),
  get: (x, y, z) => y <= 4 ? BLOCK.STONE : BLOCK.AIR,
  stagedNonblockCollision,
});
const seamObstacle = ([x, y, z, maxX, maxY, maxZ]) =>
  x < 1.04 && maxX > .96 && y < 9 && maxY > 5 && z < .8 && maxZ > .2;

test('keeps the original shortest route when the native controller walks it', () => {
  const result = findVillageConnection(world(() => false), site, start, end, () => false);
  assert.deepEqual(result.route, direct);
  assert.ok(result.forward.ok && result.reverse.ok);
});

test('finds a native detour around a thin collision between supported centers', () => {
  const result = findVillageConnection(world(seamObstacle), site, start, end, () => false);
  assert.notDeepEqual(result.route, direct);
  assert.deepEqual(result.route[0], start);
  assert.deepEqual(result.route.at(-1), end);
  assert.ok(result.forward.ok && result.reverse.ok);
});

test('keeps the failed route diagnostic when reservations prevent a detour', () => {
  const result = findVillageConnection(world(seamObstacle), site, start, end, (x, z) => z !== 0);
  assert.deepEqual(result.route, direct);
  assert.equal(result.forward.ok, false);
  assert.equal(result.reverse.ok, false);
});

test('a suspended route preserves native movement and stops reading when its authority changes', () => {
  const terrain = world(() => false);
  const target = [40, 5, 0], args = [terrain, site, start, target, () => false];
  const search = scanVillageConnection(...args);
  let step = search.next();
  assert.deepEqual(step, { done: false, value: 'route-search' });
  const boundaries = [];
  while (!step.done) {
    boundaries.push(step.value);
    step = search.next();
  }
  assert.ok(boundaries.includes('route-walk'));
  assert.ok(step.value.forward.ok && step.value.reverse.ok);
  assert.deepEqual(step.value, findVillageConnection(...args));

  let reads = 0, authorized = true;
  const revoked = scanVillageConnection(...args, { isCurrent: () => authorized,
    bearingColumnAt: () => { reads++; return { topY: 4 }; } });
  assert.deepEqual(revoked.next(), { done: false, value: 'route-search' });
  const before = reads;
  authorized = false;
  assert.deepEqual(revoked.next(), { done: true, value: null });
  assert.equal(reads, before);
});

test('checks both directions at the actual staged cobble height', () => {
  const cobble = groundCell(VILLAGE_ROAD_PAVING_ID, 1);
  const terrain = world(() => false);
  const naturalGet = terrain.get;
  terrain.get = (x, y, z) => x === 1 && y === 4 && z === 0 ? cobble.id : naturalGet(x, y, z);
  terrain.getPack2State = (x, y, z) => x === 1 && y === 4 && z === 0 ? cobble : null;
  assert.deepEqual(verifyPavedVillageConnections(terrain, [direct]), { ok: true });
  terrain.stagedNonblockCollision = seamObstacle;
  const refused = verifyPavedVillageConnections(terrain, [direct]);
  assert.equal(refused.ok, false);
  assert.equal(refused.routeIndex, 0);
  assert.ok(refused.forward.reason || refused.reverse.reason);
});

test('joins a natural branch to the physical height of existing cobble', () => {
  const cobble = groundCell(VILLAGE_ROAD_PAVING_ID, 1);
  const terrain = world(() => false);
  const naturalGet = terrain.get;
  const junction = (x, y, z) => x === end[0] && y === end[1] - 1 && z === end[2];
  terrain.get = (x, y, z) => junction(x, y, z) ? cobble.id : naturalGet(x, y, z);
  terrain.getPack2State = (x, y, z) => junction(x, y, z) ? cobble : null;
  const connection = findVillageConnection(terrain, site, start, end, () => false,
    { bearingColumnAt: () => ({ topY: 4 }) });
  assert.deepEqual(connection.route, direct);
  assert.ok(connection.forward.ok && connection.reverse.ok);
});

test('the mounted public entrance refuses a road waypoint inside its raised doorstep', () => {
  const terrain = world(() => false);
  terrain.get = (x, y) => y <= (x >= 0 ? 5 : 4) ? BLOCK.STONE : BLOCK.AIR;
  const plan = { entrances: [{ at: [1, 6, 0], facing: 'west' }] };
  const outside = [[-1, 5, 0], [-2, 5, 0]];
  assert.equal(hasWalkableSettlementEntrance(terrain, { plan, approaches: [[[0, 5, 0], ...outside]] }), false);
  assert.equal(hasWalkableSettlementEntrance(terrain, { plan, approaches: [outside] }), true);
  terrain.stagedNonblockCollision = ([x, y, , maxX, maxY]) => x < 1.05 && maxX > .95 && y < 8 && maxY > 6;
  assert.equal(hasWalkableSettlementEntrance(terrain, { plan, approaches: [outside] }), false);
});

test('an original half-height entrance deck must provide real clearance and grounding', () => {
  const terrain = world(() => false);
  const layer = createManual14Layer(terrain);
  terrain.manual14Layer = layer;
  terrain.manual14Collision = layer.collision;
  layer.placeMany([1, 2].map(x => ({ asset: 'pack1:007', numericId: 15, at: [x, 5, 0] })));
  const plan = { entrances: [{ at: [1, 6, 0], facing: 'west' }] };
  const approaches = [[[0, 5, 0], [-1, 5, 0], [-2, 5, 0]]];
  assert.equal(hasWalkableSettlementEntrance(terrain, { plan, approaches }), true);
  terrain.stagedNonblockCollision = ([x, y, , maxX, maxY]) => x < 1.04 && maxX > .96 && y < 8 && maxY > 5.8;
  assert.equal(hasWalkableSettlementEntrance(terrain, { plan, approaches }), false);
  terrain.stagedNonblockCollision = () => false;
  layer.remove([1, 5, 0]);
  assert.equal(hasWalkableSettlementEntrance(terrain, { plan, approaches }), false);
});
