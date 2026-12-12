import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { createPlayerTreatment } from '../../src/age-of-integration/player-health-lifecycle.mjs';
import { observeGroundedService } from '../../src/civilization/grounded-service-visit.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { createCitizenWorkday } from '../../src/civilization/workplace-citizen.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { verifyOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const [builder, stagePath, reportPath, ...extra] = process.argv.slice(2);
assert.ok(builder && stagePath && reportPath && !extra.length,
  'Pass the pinned Builder checkout, the original Temperate town stage and its native report.');
async function read(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [source, { layout, placement, paved }, evidence, { hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), read(stagePath), read(reportPath),
  import(pathToFileURL(resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs'))),
]);
const scope = villagePlacementStageScope(placement);
assert.equal(layout, 'natural-temperate-town');
assert.deepEqual(scope, evidence.scope);
assert.equal(evidence.builderHead, source.builderHead);
assert.equal(sha(placement), evidence.placementSha256);
assert.equal(sha(paved), evidence.native.paved.stageSha256);
const { stage } = openVillagePlacementStage(paved, scope);
assert.deepEqual(stage.plots, evidence.selection);

async function originalPlot(canonicalId) {
  const plot = stage.plots.find(plot => plot.canonicalId === canonicalId);
  assert.ok(plot, 'Missing original institution ' + canonicalId);
  const blueprint = await source.inherited.inspectBlueprint(canonicalId, plot.sourceVersion);
  assert.equal(sha(JSON.stringify(blueprint)), plot.sourceVersion);
  return { plot, blueprint };
}

const [clinic, sanctuary] = await Promise.all([
  originalPlot('r4:healers-house:temperate:medium:01'),
  originalPlot('r2:temple:temperate:medium:02'),
]);
const positionKey = coordinate => coordinate.join(',');
const center = ([x, feet, z]) => ({ x: x + .5, feet, z: z + .5, onGround: true });
const healer = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:canopy-healer');
const { species } = healer;

const witnesses = await inspectSavedVillageStage(paved, (world, staged) => {
  const institution = originalInstitutionPlacement(clinic.blueprint, clinic.plot.sourceVersion);
  const facing = ['north', 'east', 'south', 'west'][clinic.plot.turns];
  const plan = { ...clinic.plot, entrances: [{ facing }] };
  const { at } = housePositions(institution.overlay, plan);
  const { rooms, fixtures } = verifyOriginalInstitution(world, clinic.blueprint, institution, plan,
    hearthsDoorCrossing, { includeWaypoints: true });
  const waiting = rooms.find(room => room.kind === 'waiting').waypoints;
  const treatment = rooms.find(room => room.kind === 'treatment').waypoints;
  let shared = 0;
  while (waiting[shared] && positionKey(waiting[shared]) === treatment[shared]?.join(',')) shared++;
  assert.ok(shared > 0);
  const route = [...waiting.slice(shared - 1).reverse(), ...treatment.slice(shared)];
  const worker = route.at(-1);
  const authoredSuite = clinic.blueprint.spaces.find(room => room.kind === 'treatment');
  assert.deepEqual(worker.map(Math.floor), at(authoredSuite.access));
  const patientPoint = route.at(-2).map(Math.floor);
  assert.ok(authoredSuite.footprint.some(([x, z]) => positionKey(at([x, authoredSuite.level, z])) === positionKey(patientPoint)));

  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const outbound = walkResidentRoute(query, route, scope.seed, species);
  const returning = walkResidentRoute(query, route.toReversed(), scope.seed, species);
  assert.ok(outbound.ok && outbound.grounded && returning.ok && returning.grounded);
  const playerRoute = route.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const forward = traverseRetainedDescent(world, playerRoute);
  const reverse = traverseRetainedDescent(world, playerRoute.toReversed());
  assert.ok(forward.ok && reverse.ok);

  const careScope = { worldId: 'world:' + scope.seed, profileId: scope.generator, generation: 'civ-temperate-treatment-rehearsal' };
  const actorId = 'civ-builder', sourceId = 'civ:temperate-treatment-rehearsal';
  const clinicId = 'citizen:temperate-rehearsal:' + scope.seed + ':healer';
  const home = route[0];
  const shifts = [route.slice(1), route.toReversed().slice(1)];
  const intents = { travel: ['walk-to-treatment', 'return-to-waiting'], rest: ['staff-treatment', 'staff-waiting'] };
  const citizen = { id: clinicId, species: { ...species, id: clinicId }, mesh: healer.mesh, isCurrent: () => true,
    registrationRevision: 1, placementRevision: 1, createWorkday: () => createCitizenWorkday(shifts, home, intents, null, null) };
  const ownerX = Math.floor(patientPoint[0] / 16), ownerZ = Math.floor(patientPoint[2] / 16);
  const live = createLiveMobSession({
    world, storage: storageForVillageImage(scope.seed, staged), seed: scope.seed, allowWrites: () => false,
    biomeAt: () => 'temperate', caveAt: () => null, skyAt: () => 1,
    resident: (x, z, section) => section === 0 && Math.max(Math.abs(x - ownerX), Math.abs(z - ownerZ)) <= 1,
    playerAt: () => [patientPoint[0] + .5, patientPoint[1], patientPoint[2] + .5], protectedCitizens: [citizen],
  });
  let patient = center(patientPoint);
  function observe() {
    const staff = live.citizenStatus(clinicId), actor = staff?.actor;
    if (staff?.id !== clinicId || staff.intent !== 'staff-treatment' || actor?.grounded !== true ||
        !['active', 'idle'].includes(actor.state) ||
        Math.hypot(...actor.position.map((coordinate, axis) => coordinate - worker[axis])) > .18) return null;
    return observeGroundedService({ getWorld: () => world, readPlayer: () => patient, isCurrent: () => true,
      point: patientPoint, floor: BLOCK.WOOD, source: { clinic: clinic.plot.canonicalId,
        sourceVersion: clinic.plot.sourceVersion, placement: sha(placement), healerId: staff.id } })?.read() ?? null;
  }
  let originalStaff, outcome;
  try {
    assert.equal(observe(), null);
    for (let frame = 0; frame < 400 && !observe(); frame++) live.advance(.1);
    originalStaff = live.citizenStatus(clinicId);
    const observed = observe();
    assert.ok(observed);
    const { plan: heal } = createPlayerTreatment({ scope: careScope, actorId, source: sourceId, observe,
      isPresent: state => state.settlement === scope.site });
    const health = { health: 93, healthMax: 100, healthRevision: 'health:8', lastActiveMs: 750, cooldownUntilMs: 1450 };
    const raw = JSON.stringify({ settlement: scope.site, health, healthPending: null });
    const request = { actorId, source: sourceId, sourceRevision: health.healthRevision,
      attemptId: '10', expectedRevision: 9, evidence: JSON.stringify(observed) };
    const healed = heal(request, raw);
    assert.ok(healed);
    outcome = JSON.parse(healed.outcome);
    assert.deepEqual(JSON.parse(healed.state).health, { ...health, health: 100, healthRevision: 'health:10' });
    assert.equal(heal({ ...request, sourceRevision: 'health:10', attemptId: '11', expectedRevision: 10 }, healed.state), null);
    assert.equal(heal(request, JSON.stringify({ ...JSON.parse(raw), healthPending: {} })), null);
    assert.equal(heal(request, JSON.stringify({ ...JSON.parse(raw), settlement: 'foreign' })), null);
    patient = { ...patient, feet: patient.feet + 1 };
    assert.equal(heal(request, raw), null);
    patient = center(patientPoint);
    for (let frame = 0; frame < 100 && live.citizenStatus(clinicId)?.intent !== 'return-to-waiting'; frame++)
      live.advance(.1);
    assert.equal(live.citizenStatus(clinicId)?.intent, 'return-to-waiting');
    assert.equal(heal(request, raw), null);
  } finally { live.dispose(); }

  const transform = tradePlacementTransform(sanctuary.blueprint, sanctuary.plot);
  const originalPositions = sanctuary.blueprint.routeTargets.map(({ name, x, y, z }) => {
    const point = transform([x, y, z]);
    const cell = sanctuary.blueprint.voxels.find(voxel => voxel.x === x && voxel.y === y - 1 && voxel.z === z);
    const override = sanctuary.blueprint.nativeMaterialOverrides.find(row => positionKey(row.at) === positionKey([x, y - 1, z]));
    assert.equal(cell?.kind, 'floor');
    assert.equal(override?.asset, 'live:wood');
    const room = observeGroundedService({ getWorld: () => world, readPlayer: () => center(point),
      isCurrent: () => true, point, floor: BLOCK.WOOD, source: { name } });
    assert.ok(room?.read(), 'Original sanctuary position is ungrounded: ' + name);
    return { name, point, originalFloor: cell.material, nativeFloor: override.asset };
  });
  assert.equal(originalPositions.length, 6);
  return {
    clinic: { ...clinic.plot, route, patientPoint, fixtures, outbound, returning, originalStaff, player: { forward, reverse },
      treatmentPlan: { outcome, fullHealthRefused: true, otherSiteRefused: true, pendingHealthRefused: true,
        wrongFloorRefused: true, offDutyRefused: true } },
    sanctuary: { ...sanctuary.plot, title: sanctuary.blueprint.title, authoredStandingPositions: originalPositions,
      nativeNavigation: evidence.native.buildings.find(building => building.id === sanctuary.plot.canonicalId).navigation },
  };
});
console.log(JSON.stringify({ builderHead: source.builderHead, scope, placementSha256: sha(placement),
  pavedStageSha256: sha(paved), ...witnesses, productionAdmitted: false }, null, 2));
