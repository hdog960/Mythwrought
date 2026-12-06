import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { openVillagePlacementStage, villagePlacementReceiptReference, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { readSaffroncupWorkday } from '../../src/civilization/saffroncup-publican.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [stagePath, ...extra] = process.argv.slice(2);
assert.ok(stagePath && !extra.length, 'Pass the signed desert city placement and paved stage bundle.');
const { placement, paved } = JSON.parse(await readFile(stagePath, 'utf8'));
const scope = villagePlacementStageScope(placement);
const digest = createHash('sha256').update(placement).digest('hex');
const { stage } = openVillagePlacementStage(placement, scope);
const { stage: road } = openVillagePlacementStage(paved, scope);
assert.deepEqual(road.before, stage.staged);
assert.deepEqual(road.plots, stage.plots);

const reference = villagePlacementReceiptReference(scope, digest);
const outcome = JSON.stringify({ reference, placements: stage.plots });
const receipt = { claim: scope.site, request: { source: 'civ:placement', evidence: reference }, outcome };
const workday = readSaffroncupWorkday(receipt);
assert.ok(workday);
assert.equal(readSaffroncupWorkday({ ...receipt, claim: scope.site + ':foreign' }), null);
const foreign = stage.plots.map(plot => plot.canonicalId === 'r1:tavern:desert:medium:001'
  ? { ...plot, sourceVersion: '0'.repeat(64) } : plot);
assert.equal(readSaffroncupWorkday({ ...receipt, outcome: JSON.stringify({ reference, placements: foreign }) }), null);

const { landmark, course } = workday;
const route = await inspectSavedVillageStage(paved, world => {
  const [x, feet, z] = landmark.point;
  assert.equal(world.get(x, feet - 1, z), landmark.floor);
  const positions = course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const forward = traverseRetainedDescent(world, positions);
  const reverse = traverseRetainedDescent(world, positions.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { forward, reverse };
});
console.log(JSON.stringify({ scope, digest, workday, route, foreignReceiptAndVersionRefused: true }, null, 2));
