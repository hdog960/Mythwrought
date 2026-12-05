import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { avalancheHospitalCitizenId, avalancheHospitalReference, readAvalancheHospitalWorkday } from '../../src/civilization/avalanche-hospital.mjs';
import { observeGroundedService } from '../../src/civilization/grounded-service-visit.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage, villageExtensionPlacementOutcome, villagePlacementReceiptRoute } from '../../src/civilization/placement-stage.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillage } from './village-plot-replay.mjs';

const [builder, stagePath, ...extra] = process.argv.slice(2);
assert.ok(builder && stagePath && !extra.length, 'Pass pinned Builder and the authenticated Avalanche Field Hospital stage.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ inherited, builderHead }, fixture, evidence] = await Promise.all([
  openPinnedBuilderSources(builder), read(stagePath),
  read(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v328-snow-district-infirmary-native.json', import.meta.url)),
]);
assert.equal(sha(fixture.record), evidence.replay.stage.sha256);
const { stage } = openVillagePlacementStage(fixture.record, evidence.scope);
const plot = stage.plots.at(-1);
const blueprint = await inherited.inspectBlueprint(plot.canonicalId, plot.sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), plot.sourceVersion);
const reference = avalancheHospitalReference;
const { source, claim } = villagePlacementReceiptRoute(reference);
const outcome = villageExtensionPlacementOutcome(reference, fixture.record);
const receipt = { claim, request: { source, evidence: reference }, outcome };
const workday = readAvalancheHospitalWorkday(receipt);
assert.ok(workday);
assert.equal(readAvalancheHospitalWorkday({ ...receipt, claim: claim + ':foreign' }), null);
const [width, , depth] = blueprint.bounds;
const { at } = housePositions({ original: { footprint: { width, depth } } }, { ...plot, entrances: [evidence.stockEntrance.anchor] });
const positions = new Set(blueprint.navigation.map(({ at: local }) => at(local).join(',')));
assert.ok(workday.course.every(point => positions.has(point.map(Math.floor).join(','))));
const authored = kind => at(blueprint.spaces.find(space => space.kind === kind).access);
assert.deepEqual(workday.course[0].map(Math.floor), authored('waiting'));
assert.deepEqual(workday.course.at(-1).map(Math.floor), authored('treatment'));
const { landmark, course } = workday;
const result = await inspectSavedVillage(fixture, world => {
  const poses = course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const forward = traverseRetainedDescent(world, poses), reverse = traverseRetainedDescent(world, poses.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  const [x, feet, z] = landmark.point;
  let player = { x: x + .5, feet, z: z + .5, onGround: true };
  const visit = observeGroundedService({ getWorld: () => world, readPlayer: () => player, isCurrent: () => true,
    point: landmark.point, floor: BLOCK.WOOD, source: landmark });
  assert.deepEqual(visit.read().point, landmark.point);
  player = { ...player, z: z + 1.5 };
  assert.equal(visit.read(), null);
  return { forward, reverse };
});
console.log(JSON.stringify({ builderHead, scope: evidence.scope, placementVersion: plot.sourceVersion,
  stageSha256: sha(fixture.record), citizenId: avalancheHospitalCitizenId, landmark, course, ...result,
  outsideMarkerRefused: true, foreignReceiptRefused: true }, null, 2));
