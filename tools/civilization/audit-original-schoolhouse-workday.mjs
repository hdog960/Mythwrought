import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { observeGroundedService } from '../../src/civilization/grounded-service-visit.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, stagePath, evidencePath, ...extra] = process.argv.slice(2);
assert.ok(builder && stagePath && evidencePath && !extra.length, 'Pass the pinned Builder and exact native Schoolhouse stage and evidence.');
async function readJson(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const originalModule = path => import(pathToFileURL(resolve(builder, path)));
const [{ builderHead, inherited }, bundle, evidence, { createPlacementContract }, { hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), readJson(stagePath), readJson(evidencePath),
  originalModule('src/building-pool/unified/placement.mjs'),
  originalModule('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
]);
const { scope, id, sourceVersion } = evidence;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
assert.equal(builderHead, evidence.builderHead);
assert.deepEqual(scope, bundle.scope);
assert.equal(sha(bundle.record), evidence.replay.stage.sha256);
assert.match(id, /^r4:schoolhouse:desert:(?:medium|large):\d+$/);
const { stage } = openVillagePlacementStage(bundle.record, scope);
const plot = stage.plots.at(-1);
assert.deepEqual(plot, { canonicalId: id, sourceVersion, origin: evidence.origin, turns: evidence.turns });
const blueprint = await inherited.inspectBlueprint(id, sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
const institution = prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
const plan = { ...plot, entrances: [evidence.stockEntrance.anchor] };
const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:root-archivist');

const proof = await inspectSavedVillageStage(bundle.record, world => {
  const { rooms, fixtures } = verifyOriginalInstitution(world, blueprint, institution, plan, hearthsDoorCrossing, { includeWaypoints: true });
  assert.deepEqual(fixtures, evidence.fixtures);
  const teacher = rooms.find(room => room.kind === 'teacher-area').waypoints;
  const classroom = rooms.find(room => room.kind === 'classroom').waypoints;
  let common = 0;
  while (common + 1 < Math.min(teacher.length, classroom.length) &&
    teacher[common + 1].every((value, axis) => value === classroom[common + 1][axis])) common++;
  const route = [...teacher.slice(common).reverse(), ...classroom.slice(common + 1)];
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const outbound = walkResidentRoute(query, route, scope.seed, species);
  const returning = walkResidentRoute(query, route.toReversed(), scope.seed, species);
  const [x, feet, z] = route.at(-1);
  const point = [x, feet, z].map(Math.floor);
  const floor = world.get(point[0], point[1] - 1, point[2]);
  assert.ok([BLOCK.WOOD, BLOCK.STONE].includes(floor));
  let player = { x, feet, z, onGround: true };
  let current = true;
  const access = observeGroundedService({ getWorld: () => world, readPlayer: () => player,
    isCurrent: () => current, point, floor, source: { canonicalId: id, sourceVersion } });
  assert.deepEqual(access.read()?.point, point);
  player = { ...player, x: x + 1 };
  assert.equal(access.read(), null);
  player = { x, feet, z, onGround: true };
  current = false;
  assert.equal(access.read(), null);
  return { route, outbound, returning, classroomStanding: point, verifiedFixtures: fixtures.length,
    groundedClassroomVisit: true, neighborRefused: true, withdrawnLeaseRefused: true };
});
console.log(JSON.stringify({ scope, id, sourceVersion, stageSha256: sha(bundle.record), ...proof, productionAdmitted: false }, null, 2));
if (!proof.outbound.ok || !proof.returning.ok) process.exitCode = 1;
