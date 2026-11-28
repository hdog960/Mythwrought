import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk, raycast, worldKey } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { UPPER_SECTION_BYTES } from '../../src/world-height-budget.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';
import { openFrozenWorldwyrmWitness, surveyFrozenWorldwyrm } from '../../src/frostbound/s8-frozen-worldwyrm.mjs';

const adjacent = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

test('Frozen Worldwyrm ice ribs connect original caps to a visible upper spine', () => {
  const results = [];
  for (const [seed, site, cells, high] of [[179, { x: -137, z: 340, axis: 'x' }, 255, 22],
    [10301, { x: -139, z: 343, axis: 'z' }, 256, 21]]) {
    const terrain = new FrostboundSixRegionsCandidate(seed), plan = surveyFrozenWorldwyrm(terrain, site);
    assert.equal(plan?.cells.length, cells);
    assert.equal(plan.footings.length, 12);
    const world = openFrozenWorldwyrmWitness(terrain, plan);
    const remaining = new Map(), owners = new Map();
    for (const [x, y, z, id] of plan.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
      remaining.set(worldKey(x, y, z), [x, y, z]);
      const a = Math.floor(x / 16), b = Math.floor(z / 16), section = runtimeSectionForY(y);
      owners.set(runtimeMeshKey(a, b, section), [a, b, section]);
    }
    const visit = [remaining.values().next().value];
    for (let index = 0; index < visit.length; index++) {
      const [x, y, z] = visit[index];
      remaining.delete(worldKey(x, y, z));
      for (const [a, b, c] of adjacent) {
        const key = worldKey(x + a, y + b, z + c), cell = remaining.get(key);
        if (cell) {
          visit.push(cell);
          remaining.delete(key);
        }
      }
    }
    assert.equal(visit.length, cells);
    for (const [x, y, z] of plan.footings) {
      assert.equal(world.get(x, y, z), terrain.get(x, y, z));
      assert.equal(world.get(x, y + 1, z), 276);
    }
    const walk = inspectFrostboundFormationWalk(terrain, plan);
    assert.deepEqual(walk, { forward: 284, reverse: 284 });
    const tip = plan.cells.find(([, y]) => y === high).slice(0, 3);
    const [x, y, z] = tip;
    assert.deepEqual(raycast(world, [x + .5, y + 3, z + .5], [0, -1, 0], 5)?.hit, tip);
    assert.equal(surveyFrozenWorldwyrm(terrain, { ...site, reservedAt: (a, b, c) => a === x && b === y && c === z }), null);
    let upperOwners = 0, upperBytes = 0;
    for (const [key, coords] of owners) {
      const mesh = meshChunk(world, ...coords);
      assert.notDeepEqual(mesh, meshChunk(terrain, ...coords));
      if (coords[2] > 0) {
        assert.equal(world.upperNaturalOccupied(key), true);
        assert.ok(mesh.byteLength <= UPPER_SECTION_BYTES);
        upperOwners++;
        upperBytes += mesh.byteLength;
      }
    }
    assert.ok(upperOwners > 0 && upperOwners <= 8);
    assert.equal(terrain.edits.size, 0);
    assert.throws(() => world.save(), /separate save profile/);
    results.push({ seed, origin: plan.origin, high, cells, footings: plan.footings.length, upperOwners, upperBytes, ...walk });
  }
  console.log('FROSTBOUND FROZEN WORLDWYRMS ' + JSON.stringify(results));
});
