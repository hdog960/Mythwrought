import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { review as archived } from '../../assets/civilization/seed180-snow/review.mjs';
import { readFrostmugWorkday } from '../../src/civilization/frostmug-citizen.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [stagePath, geometryDirectory, ...extra] = process.argv.slice(2);
assert.ok(stagePath && geometryDirectory && !extra.length, 'Pass the paved village stage and its verified Builder payload directory.');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const { placement, paved } = JSON.parse(await readFile(stagePath, 'utf8'));
const scope = villagePlacementStageScope(paved);
const { stage } = openVillagePlacementStage(paved, scope);
const { stage: district } = openVillagePlacementStage(placement, scope);
assert.ok(stage?.road.length && district);
assert.equal(sha256(JSON.stringify(stage.before)), sha256(JSON.stringify(district.staged)));

const canonicalId = 'r1:tavern:snow:small:001';
const original = archived.selection.find(plot => plot.canonicalId === canonicalId);
const current = stage.plots.find(plot => plot.canonicalId === canonicalId);
assert.ok(current);
assert.equal(current.sourceVersion, original.sourceVersion);
assert.equal(current.turns, original.turns);
const reference = villagePlacementReceiptReference(archived.scope, archived.placementSha256);
const originalWorkday = readFrostmugWorkday({ claim: archived.scope.site,
  request: { source: 'civ:placement', evidence: reference },
  outcome: JSON.stringify({ reference, placements: archived.selection }) });
assert.ok(originalWorkday);
const project = point => point.map((value, axis) => value - original.origin[axis] + current.origin[axis]);
const course = originalWorkday.course.map(project), landmark = project(originalWorkday.landmark.point);
const geometry = await readFile(resolve(geometryDirectory, current.sourceVersion + '.json'));
assert.equal(sha256(geometry), current.sourceVersion);
const walkable = new Set(JSON.parse(geometry).walkable.map(String));
for (const point of [...course, landmark]) {
  assert.ok(walkable.has(point.map((value, axis) => Math.floor(value) - current.origin[axis]).join(',')));
}
const { serving, resting } = await inspectSavedVillageStage(paved, world => {
  const [x, y, z] = landmark;
  assert.equal(world.get(x, y - 1, z), BLOCK.WOOD);
  const poses = course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const serving = traverseRetainedDescent(world, poses), resting = traverseRetainedDescent(world, poses.toReversed());
  assert.ok(serving.ok && resting.ok, JSON.stringify({ serving, resting }));
  return { serving, resting };
});
console.log(JSON.stringify({ scope, canonicalId, sourceVersion: current.sourceVersion, origin: current.origin,
  stageSha256: sha256(paved), course, landmark, serving, resting, sourceAndSavedImageExact: true }, null, 2));
