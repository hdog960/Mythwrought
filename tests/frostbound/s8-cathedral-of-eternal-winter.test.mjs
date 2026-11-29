import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk, raycast, worldKey } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { UPPER_SECTION_BYTES } from '../../src/world-height-budget.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';
import { openCathedralOfEternalWinterWitness, surveyCathedralOfEternalWinter }
  from '../../src/frostbound/s8-cathedral-of-eternal-winter.mjs';

const adjacent = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

test('Cathedral of Eternal Winter connects its frozen ribs and spire to native footings', () => {
  for (const [seed, x, z, turn, count, high] of [[42, 104, 611, 3, 174, 23], [-743, 112, 621, 0, 172, 23],
    [10301, 105, 609, 3, 175, 24]]) {
    const source = new FrostboundSixRegionsCandidate(seed), site = { x, z, turn };
    const plan = surveyCathedralOfEternalWinter(source, site), world = openCathedralOfEternalWinterWitness(source, plan);
    const cells = new Set(plan.cells.map(([a, y, b]) => worldKey(a, y, b))), upper = new Map();
    assert.equal(plan.cells.length, count);
    assert.equal(cells.size, count);
    assert.equal(plan.crest[1], high);
    assert.equal(plan.footings.length, 10);
    assert.equal(plan.route.length, 19);
    assert.deepEqual(inspectFrostboundFormationWalk(source, plan), { forward: 256, reverse: 256 });
    const joined = [plan.crest];
    cells.delete(worldKey(...plan.crest));
    for (const [a, y, b] of joined) for (const [dx, dy, dz] of adjacent) {
      const next = [a + dx, y + dy, b + dz];
      if (cells.delete(worldKey(...next))) joined.push(next);
    }
    assert.equal(joined.length, count);
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(source.get(a, y, b), BLOCK.AIR);
      assert.equal(source.environmentCaves.get(a, y, b), undefined);
      assert.equal(world.get(a, y, b), id);
      const cx = Math.floor(a / 16), cz = Math.floor(b / 16), section = runtimeSectionForY(y);
      if (section > 0) upper.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
    }
    for (const point of plan.footings) assert.equal(world.get(...point), source.get(...point));
    for (const [a, feet, b] of plan.route) for (const dy of [-1, 0, 1, 2]) {
      assert.equal(world.get(a, feet + dy, b), source.get(a, feet + dy, b));
    }
    const [a, y, b] = plan.crest;
    assert.deepEqual(raycast(world, [a + .5, y + 3, b + .5], [0, -1, 0], 5)?.hit, plan.crest);
    assert.equal(surveyCathedralOfEternalWinter(source, { ...site, reservedAt: (x, h, z) => x === a && h === y && z === b }), null);
    let upperBytes = 0;
    for (const [key, coords] of upper) {
      const mesh = meshChunk(world, ...coords);
      assert.ok(world.upperNaturalOccupied(key) && mesh.byteLength > 0 && mesh.byteLength <= UPPER_SECTION_BYTES);
      upperBytes += mesh.byteLength;
    }
    assert.ok(upper.size > 0 && upper.size <= 8);
    assert.equal(source.edits.size, 0);
    console.log('ETERNAL WINTER CATHEDRAL ' + JSON.stringify({ seed, origin: plan.origin, count, high,
      upperOwners: upper.size, upperBytes }));
  }
});
