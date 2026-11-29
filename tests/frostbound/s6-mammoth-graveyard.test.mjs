import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk, worldKey } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { openMammothGraveyardWitness, surveyMammothGraveyard } from '../../src/frostbound/s6-mammoth-graveyard.mjs';

function countRootedFigures(plan) {
  const crests = new Set(plan.skulls.map(point => worldKey(...point)));
  const remaining = new Set(plan.cells.map(([x, y, z]) => worldKey(x, y, z)));
  const roots = new Set(plan.footings.map(([x, y, z]) => worldKey(x, y + 1, z)));
  let figures = 0;
  while (remaining.size) {
    const first = remaining.values().next().value;
    const stack = [first.split(',').map(Number)];
    remaining.delete(first);
    let heads = 0, supported = 0;
    for (const [x, y, z] of stack) {
      const key = worldKey(x, y, z);
      heads += Number(crests.has(key));
      supported += Number(roots.has(key));
      for (const point of [[x - 1, y, z], [x + 1, y, z], [x, y - 1, z],
        [x, y + 1, z], [x, y, z - 1], [x, y, z + 1]]) {
        if (remaining.delete(worldKey(...point))) stack.push(point);
      }
    }
    assert.equal(heads, 1);
    assert.equal(supported, 6);
    figures++;
  }
  return figures;
}

test('the Mammoth Graveyard keeps three separately rooted skeletons beside an original walk', () => {
  const observations = [];
  for (const [seed, site, count] of [[42, { x: 86, z: 599, turn: 1 }, 198], [-743, { x: 121, z: 630, turn: 1 }, 195]]) {
    const terrain = new FrostboundSixRegionsCandidate(seed), plan = surveyMammothGraveyard(terrain, site);
    assert.equal(plan?.cells.length, count);
    assert.equal(plan.footings.length, 18);
    assert.equal(countRootedFigures(plan), 3);
    assert.deepEqual(plan.walk, { forward: 256, reverse: 256 });
    const witness = openMammothGraveyardWitness(terrain, plan);
    for (const [x, y, z, id] of plan.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(witness.get(x, y, z), id);
    }
    for (const point of plan.footings) {
      assert.notEqual(terrain.get(...point), BLOCK.AIR);
      assert.equal(witness.get(...point), terrain.get(...point));
    }
    for (const [x, feet, z] of plan.route) for (let offset = -1; offset <= 2; offset++) {
      assert.equal(witness.get(x, feet + offset, z), terrain.get(x, feet + offset, z));
    }
    const [a, b, c] = plan.skulls[1];
    const chunk = [Math.floor(a / 16), Math.floor(c / 16)];
    assert.notDeepEqual(meshChunk(witness, ...chunk), meshChunk(terrain, ...chunk));
    assert.equal(surveyMammothGraveyard(terrain, { ...site, reservedAt: (x, y, z) => x === a && y === b && z === c }), null);
    assert.equal(terrain.edits.size, 0);
    observations.push({ seed, origin: plan.origin, cells: count, skulls: plan.skulls, footings: plan.footings.length, ...plan.walk });
  }
  console.log('MAMMOTH GRAVEYARDS ' + JSON.stringify(observations));
});
