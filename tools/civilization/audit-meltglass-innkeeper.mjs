import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openVillagePlacementStage, villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../../src/civilization/placement-stage.mjs';
import { readMeltglassWorkday } from '../../src/civilization/meltglass-innkeeper.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, innStage, ...extra] = process.argv.slice(2);
assert.ok(builder && innStage && !extra.length, 'Pass pinned Builder and the exact signed Meltglass Inn stage.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ inherited, builderHead }, { record }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }, inn] = await Promise.all([
  openPinnedBuilderSources(builder), readFile(innStage, 'utf8').then(JSON.parse),
  import(pathToFileURL(resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs'))),
  readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v331-signed-snow-inn-native.json', import.meta.url), 'utf8').then(JSON.parse),
]);
const { scope } = inn, digest = sha(record);
assert.equal(digest, inn.native.stage.sha256);
const reference = villagePlacementReceiptReference(scope, digest, 'extension', 'snow-signed-inn');
const { stage } = openVillagePlacementStage(record, scope);
const { source, claim } = villagePlacementReceiptRoute(reference);
const receipt = { claim, request: { source, evidence: reference }, outcome: JSON.stringify({ reference, placements: stage.plots }) };
const workday = readMeltglassWorkday(receipt);
assert.ok(workday);
assert.equal(readMeltglassWorkday({ ...receipt, claim: claim + ':foreign' }), null);
assert.equal(readMeltglassWorkday({ ...receipt, outcome: JSON.stringify({ reference, placements: stage.plots.slice(0, -1) }) }), null);
const { canonicalId, citizenId, course, landmark } = workday;
const { origin, sourceVersion } = stage.plots.at(-1);
const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
const translate = point => point.map((value, axis) => value + origin[axis]);
const nav = new Set(blueprint.walkable.map(at => translate(at).join(',')));
assert.ok(course.every(point => nav.has(point.map(Math.floor).join(','))));
for (const [name, point] of [['supper-hall', course[0]], ['reception', course.at(-1)]]) {
  const room = blueprint.rooms.find(({ id }) => id === name);
  assert.ok(point.every((coordinate, axis) => coordinate >= room.min[axis] + origin[axis] && coordinate < room.max[axis] + origin[axis]));
}
const { doors } = buildHearthsDoorSuccessor(blueprint);
const door = doors.find(({ from, to }) => from === 'reception' && to === 'supper-hall');
const box = hearthsDoorCrossing(door);
const center = translate([(box[0] + box[3]) / 2, box[1], (box[2] + box[5]) / 2]);
assert.ok(course.some(point => point.every((coordinate, axis) => Math.abs(coordinate - center[axis]) < 1e-8)));
const doorway = translate(door.portalAt);
const checked = await inspectSavedVillageStage(record, world => {
  assert.equal(world.getPack2State(...doorway).open, true);
  const [x, y, z] = landmark.point;
  assert.ok(nav.has(landmark.point.join(',')));
  assert.equal(world.get(x, y - 1, z), BLOCK.WOOD);
  const positions = course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const forward = traverseRetainedDescent(world, positions), reverse = traverseRetainedDescent(world, positions.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { forward, reverse };
});
console.log(JSON.stringify({ builderHead, scope, canonicalId, sourceVersion, origin, digest, citizenId, course, doorway, landmark, ...checked }, null, 2));
