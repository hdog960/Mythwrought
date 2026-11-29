import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, worldKey } from '../../src/voxel.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { openMirrorfrostPondWitness } from '../../src/frostbound/s5-frozen-pond.mjs';
import { openSunkenTempleWitness, surveySunkenTemple } from '../../src/frostbound/s7-sunken-temple.mjs';

test('Sunken Temple keeps the native shelves, frozen crossing and Mirrorfrost water volume', () => {
  const source = new FrostboundSixRegionsCandidate(179), site = { x: 142, z: 322, axis: 'x' };
  const plan = surveySunkenTemple(source, site), { pond } = plan;
  const frozen = new Pack2LiveWorld(openSunkenTempleWitness(source, plan, { iceCover: true }));
  const thawed = new Pack2LiveWorld(openSunkenTempleWitness(source, plan));
  const originalPond = new Pack2LiveWorld(openMirrorfrostPondWitness(source, pond, { iceCover: false }));
  assert.deepEqual(plan.origin, [145, 7, 319]);
  assert.deepEqual(plan.crest, [145, 13, 319]);
  assert.equal(plan.footings.length, 4);
  assert.equal(plan.cells.length, 40);
  assert.equal(plan.route.length, 13);
  assert.deepEqual(plan.walk, { forward: 172, reverse: 172 });
  assert.deepEqual(plan.bankSteps, [[140, 6, 319], [150, 6, 319]]);
  const steps = new Set(plan.bankSteps.map(point => worldKey(...point)));
  assert.equal(pond.water.length, 57);
  for (const point of pond.water) {
    assert.deepEqual(frozen.getPack2State(...point), originalPond.getPack2State(...point));
    if (steps.has(worldKey(...point))) {
      assert.equal(thawed.getPack2State(...point), null);
      assert.equal(thawed.get(...point), source.get(...point));
    } else assert.deepEqual(thawed.getPack2State(...point), originalPond.getPack2State(...point));
  }
  for (const [x, y, z, id] of plan.cells) {
    assert.equal(source.get(x, y, z), BLOCK.AIR);
    assert.equal(source.environmentCaves.get(x, y, z), undefined);
    assert.equal(frozen.get(x, y, z), id);
    assert.equal(thawed.get(x, y, z), id);
  }
  for (const point of plan.footings) assert.equal(thawed.get(...point), source.get(...point));
  const [a, y, b] = plan.crest;
  assert.equal(surveySunkenTemple(source, { ...site, reservedAt: (x, h, z) => x === a && h === y && z === b }), null);
  assert.equal(source.edits.size, 0);
  console.log('SUNKEN TEMPLE ' + JSON.stringify({ seed: source.seed, water: pond.water.length - steps.size,
    cells: plan.cells.length, bankSteps: plan.bankSteps, route: plan.swimBanks }));
});
