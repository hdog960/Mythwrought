import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openVillagePlacementStage, villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../../src/civilization/placement-stage.mjs';
import { readSnowLibraryWorkday } from '../../src/civilization/snow-library-librarian.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { prepareOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, libraryStage, ...extra] = process.argv.slice(2);
assert.ok(builder && libraryStage && !extra.length, 'Pass pinned Builder and the exact signed northern Library stage.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ inherited, builderHead }, { record, scope }, { hearthsDoorCrossing }, { createPlacementContract }] = await Promise.all([
  openPinnedBuilderSources(builder),
  readFile(libraryStage, 'utf8').then(JSON.parse),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  load('src/building-pool/unified/placement.mjs'),
]);
const digest = sha(record);
const reference = villagePlacementReceiptReference(scope, digest, 'extension', 'snow-signed-library');
const { stage } = openVillagePlacementStage(record, scope);
const { source, claim } = villagePlacementReceiptRoute(reference);
const receipt = { claim, request: { source, evidence: reference }, outcome: JSON.stringify({ reference, placements: stage.plots }) };
const workday = readSnowLibraryWorkday(receipt);
assert.ok(workday);
assert.equal(readSnowLibraryWorkday({ ...receipt, claim: claim + ':foreign' }), null);
assert.equal(readSnowLibraryWorkday({ ...receipt, outcome: JSON.stringify({ reference, placements: stage.plots.slice(0, -1) }) }), null);
const { canonicalId, citizenId, course, landmark } = workday;
const { origin, sourceVersion } = stage.plots.at(-1);
const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
const translate = point => point.map((value, axis) => value + origin[axis]);
const access = kind => blueprint.spaces.find(space => space.kind === kind).access;
assert.deepEqual(course[0].map(Math.floor), translate(access('catalogue')));
assert.deepEqual(course.at(-1).map(Math.floor), translate(access('reading-room')));
const nav = new Set(blueprint.navigation.map(({ at }) => translate(at).join(',')));
assert.ok(course.every(point => nav.has(point.map(Math.floor).join(','))));
const { overlay } = prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
const doors = overlay.doors.filter(door => door.from === 'inside');
assert.equal(doors.length, 2);
const checked = await inspectSavedVillageStage(record, world => {
  for (const door of doors) {
    const box = hearthsDoorCrossing(door);
    const center = translate([(box[0] + box[3]) / 2, box[1], (box[2] + box[5]) / 2]);
    assert.ok(course.some(point => point.every((coordinate, axis) => Math.abs(coordinate - center[axis]) < 1e-8)));
    assert.equal(world.getPack2State(...translate(door.portalAt)).open, true);
  }
  assert.ok(nav.has(landmark.point.join(',')));
  const positions = course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const forward = traverseRetainedDescent(world, positions), reverse = traverseRetainedDescent(world, positions.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { forward, reverse };
});
console.log(JSON.stringify({ builderHead, scope, canonicalId, sourceVersion, origin, digest, citizenId, course, landmark, ...checked }, null, 2));
