import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk, raycast, worldKey } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { UPPER_SECTION_BYTES } from '../../src/world-height-budget.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';
import { openHollowGlacierWitness, surveyHollowGlacier } from '../../src/frostbound/s8-hollow-glacier.mjs';

const adjacent = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

test('Hollow Glacier connects both cave mouths around a retained twenty-block ice hall', () => {
  for (const [seed, x, z, turn, count, high, forward, reverse] of [[179, -138, 341, 3, 504, 23, 284, 284],
    [-743, -128, 339, 3, 520, 19, 285, 284], [10301, -137, 340, 3, 519, 22, 284, 285]]) {
    const terrain = new FrostboundSixRegionsCandidate(seed), site = { x, z, turn };
    const plan = surveyHollowGlacier(terrain, site), world = openHollowGlacierWitness(terrain, plan);
    const shell = new Set(plan.cells.map(([a, y, b]) => worldKey(a, y, b))), owners = new Map();
    assert.equal(plan.cells.length, count);
    assert.equal(shell.size, count);
    assert.equal(plan.crest[1], high);
    assert.equal(plan.footings.length, 34);
    assert.equal(plan.route.length, 21);
    assert.deepEqual(inspectFrostboundFormationWalk(terrain, plan), { forward, reverse });
    const connected = [plan.crest];
    shell.delete(worldKey(...plan.crest));
    for (const [a, y, b] of connected) for (const [dx, dy, dz] of adjacent) {
      const next = [a + dx, y + dy, b + dz];
      if (shell.delete(worldKey(...next))) connected.push(next);
    }
    assert.equal(connected.length, count);
    for (const point of plan.footings) {
      assert.equal(world.get(...point), terrain.get(...point));
      assert.notEqual(world.get(point[0], point[1] + 1, point[2]), BLOCK.AIR);
    }
    for (const [a, feet, b] of plan.route) for (const dy of [-1, 0, 1, 2]) {
      assert.equal(world.get(a, feet + dy, b), terrain.get(a, feet + dy, b));
    }
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(terrain.get(a, y, b), BLOCK.AIR);
      assert.equal(terrain.environmentCaves.get(a, y, b), undefined);
      assert.equal(world.get(a, y, b), id);
      const cx = Math.floor(a / 16), cz = Math.floor(b / 16), section = runtimeSectionForY(y);
      if (section > 0) owners.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
    }
    const [a, y, b] = plan.crest;
    assert.deepEqual(raycast(world, [a + .5, y + 3, b + .5], [0, -1, 0], 5)?.hit, plan.crest);
    assert.equal(surveyHollowGlacier(terrain, { ...site, reservedAt: (x, h, z) => x === a && y === h && z === b }), null);
    let upperBytes = 0;
    for (const [key, coords] of owners) {
      const mesh = meshChunk(world, ...coords);
      assert.ok(world.upperNaturalOccupied(key) && mesh.byteLength > 0 && mesh.byteLength <= UPPER_SECTION_BYTES);
      upperBytes += mesh.byteLength;
    }
    assert.equal(owners.size > 0, high >= 20);
    assert.ok(owners.size <= 8);
    assert.equal(terrain.edits.size, 0);
    console.log('HOLLOW GLACIER ' + JSON.stringify({ seed, count, high, footings: plan.footings.length,
      upperOwners: owners.size, upperBytes }));
  }
});
