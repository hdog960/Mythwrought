import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { avalancheHospitalReference, readAvalancheHospitalWorkday, readAvalancheTreatment } from '../../src/civilization/avalanche-hospital.mjs';
import { observeGroundedService } from '../../src/civilization/grounded-service-visit.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage, villageCohortPlacementOutcome, villageExtensionPlacementOutcome, villagePlacementReceiptReference,
  villagePlacementReceiptRoute } from '../../src/civilization/placement-stage.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, stagePath, ...extra] = process.argv.slice(2);
assert.ok(builder && stagePath && !extra.length, 'Pass pinned Builder and the authenticated Avalanche Field Hospital stage.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ inherited, builderHead }, fixture] = await Promise.all([openPinnedBuilderSources(builder), read(stagePath)]);
const northern = typeof fixture.placement === 'string';
const evidenceName = northern ? 'v330-signed-snow-institutions-native.json' : 'v328-snow-district-infirmary-native.json';
const evidence = await read(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + evidenceName, import.meta.url));
const record = northern ? fixture.placement : fixture.record;
const worldRecord = northern ? fixture.paved : record;
assert.equal(sha(record), northern ? evidence.placementSha256 : evidence.replay.stage.sha256);
if (northern) assert.equal(sha(worldRecord), evidence.native.paved.stageSha256);
const { stage } = openVillagePlacementStage(record, evidence.scope);
const plot = stage.plots.at(-1);
const blueprint = await inherited.inspectBlueprint(plot.canonicalId, plot.sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), plot.sourceVersion);
const reference = northern ? villagePlacementReceiptReference(evidence.scope, sha(record)) : avalancheHospitalReference;
const { source, claim } = villagePlacementReceiptRoute(reference);
const outcome = (northern ? villageCohortPlacementOutcome : villageExtensionPlacementOutcome)(reference, record);
const receipt = { claim, request: { source, evidence: reference }, outcome };
const workday = readAvalancheHospitalWorkday(receipt);
assert.ok(workday);
assert.equal(readAvalancheHospitalWorkday({ ...receipt, claim: claim + ':foreign' }), null);
const [width, , depth] = blueprint.bounds;
const entrance = northern ? evidence.stockEntrances.find(row => row.canonicalId === plot.canonicalId) : evidence.stockEntrance;
const { at } = housePositions({ original: { footprint: { width, depth } } }, { ...plot, entrances: [entrance.anchor] });
const positions = new Set(blueprint.navigation.map(({ at: local }) => at(local).join(',')));
assert.ok(workday.course.every(point => positions.has(point.map(Math.floor).join(','))));
const authored = kind => at(blueprint.spaces.find(space => space.kind === kind).access);
assert.deepEqual(workday.course[0].map(Math.floor), authored('waiting'));
assert.deepEqual(workday.course.at(-1).map(Math.floor), authored('treatment'));
const { landmark, course, citizenId, treatmentPoint } = workday;
const result = await inspectSavedVillageStage(worldRecord, world => {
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
  const [wx, wy, wz] = treatmentPoint;
  player = { x: wx + .5, feet: wy, z: wz + .5, onGround: true };
  const healer = { id: citizenId, intent: 'staff-treatment', actor: { grounded: true }, registrationRevision: 1 };
  const ports = { getWorld: () => world, readPlayer: () => player, isCurrent: () => true };
  assert.equal(readAvalancheTreatment({ ...ports, readHealer: () => ({ ...healer, id: 'other' }) }, workday), null);
  assert.deepEqual(readAvalancheTreatment({ ...ports, readHealer: () => healer }, workday).point, treatmentPoint);
  return { forward, reverse, ...(northern ? { treatmentPoint, foreignHealerRefused: true } : {}) };
});
console.log(JSON.stringify({ builderHead, scope: evidence.scope, placementVersion: plot.sourceVersion,
  stageSha256: sha(record), citizenId, landmark, course, ...result,
  outsideMarkerRefused: true, foreignReceiptRefused: true }, null, 2));
