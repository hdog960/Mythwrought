import assert from 'node:assert/strict';
import test from 'node:test';
import { createGeneratedCaveSurvey } from '../src/age-of-discovery/generated-cave-surveyor.mjs';

test('original voxel caves have one source identity per connected interior', () => {
  const survey = createGeneratedCaveSurvey(27051);
  const first = 'cave:legacy:v46:27051:-31:0:-5';
  assert.equal(survey.locationId([-29, -1, -6]), first);
  assert.equal(survey.locationId([-28, -1, -6]), first);
  assert.equal(survey.locationId([-29, 0, -6]), first);
  assert.equal(createGeneratedCaveSurvey(27051).locationId([-30, -1, -6]), first);
  assert.equal(survey.locationId([183, 1, 162]), 'cave:legacy:v46:27051:180:2:164');
  assert.equal(survey.locationId([-270, -1, -162]), 'cave:legacy:v46:27051:-278:1:-158');
  assert.equal(survey.locationId([0, 15, 0]), null);
  assert.equal(survey.locationId([-29, -211, -6]), null);
  assert.equal(survey.location({ x: -28.5, feet: -1, z: -5.5, onGround: false }), null);
  assert.deepEqual(survey.location({ x: -28.5, feet: -1.01, z: -5.5, onGround: true }),
    { id: first, cell: [-29, -1, -6] });
});
