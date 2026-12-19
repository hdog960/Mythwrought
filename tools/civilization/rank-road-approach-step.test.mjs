import assert from 'node:assert/strict';
import test from 'node:test';
import { STEP_HEIGHT } from '../../src/physics.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { describeRejectedRoadApproachStep } from './rank-road-ready-parcels.mjs';

test('straight-screen diagnostic names first failed edge and does not touch owners for a natural edge', () => {
  const world = {get() { assert.fail('non-paver edge needs no world lookup'); }};
  const threshold = [4, 12, 9], approach = [[4,10,8],[4,9,7],[4,8,6]];
  assert.deepEqual(describeRejectedRoadApproachStep(world, threshold, approach, 0), {
    edgeIndex:0, from:{at:threshold,kind:'authored-threshold',feet:12},
    to:{at:approach[0],kind:'natural-projection',feet:10},
    integerDelta:-2, normalizedDelta:-2, stepHeight:STEP_HEIGHT
  });
});

test('terminal diagnostic uses actual stock normalization and never changes the integer route', () => {
  const at = (x,y,z) => x===4&&y===5&&z===6;
  const state = Object.freeze({id:VILLAGE_ROAD_PAVING_ID,rotation:0});
  const world = Object.freeze({get:(...p) => at(...p) ? state.id : BLOCK.AIR,
    getPack2State:(...p) => at(...p) ? state : null});
  const threshold = [4, 8, 9], approach = [[4,8,8],[4,8,7],[4,6,6]];
  const snapshot = JSON.stringify(approach);
  const feet = pavedRoadPosition(world,4,6,6).feet;
  assert.ok(feet>5.9&&feet<6);
  const sample = describeRejectedRoadApproachStep(world, threshold, approach, 2);
  assert.deepEqual(sample.from, {at:approach[1],kind:'natural-projection',feet:8});
  assert.deepEqual(sample.to, {at:approach[2],kind:'owned-paver',feet});
  assert.equal(sample.integerDelta,-2);
  assert.equal(sample.normalizedDelta,feet-8);
  assert.equal(JSON.stringify(approach),snapshot);
});
