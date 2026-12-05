import assert from 'node:assert/strict';
import test from 'node:test';
import { settlementBiomeAt } from '../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../src/civilization/village-connection.mjs';
import { BLOCK } from '../src/voxel.mjs';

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
