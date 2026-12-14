import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { prepareSurveyedRoadPlacement } from '../../src/civilization/combined-settlement-region.mjs';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { originalSnowHearthWorkplaces } from '../../src/civilization/original-snow-hearth-workplaces.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { discoverProceduralSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { findVillageConnection, hasWalkableSettlementEntrance, verifyPavedVillageConnections }
  from '../../src/civilization/village-connection.mjs';
import { inspectVillageGuestRooms } from '../../src/civilization/village-lodging.mjs';
import { hearthPlotReservation, scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const [builder, output] = process.argv.slice(2);
assert.ok(builder && output && process.argv.length === 4, 'Pass the pinned Builder checkout and a fresh Frostgate fixture path');

const evidenceDirectory = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

async function readEvidence(name) {
  const bytes = await readFile(new URL(name, evidenceDirectory));
  return { name, sha256: hash(bytes), report: JSON.parse(gunzipSync(bytes)) };
}

const inputs = await Promise.all([
  'original-frostgate-v1222-natural-stage-pair.json.gz',
  'original-frostgate-v1222-natural-terrain.json.gz',
  'original-forest-snow-inn-runtime-witnesses-v1040-native.json.gz',
  'original-two-snow-workplaces-v1210-frostfold-roads.json.gz',
  'original-six-snow-workplaces-v1208-workday-bindings.json.gz',
].map(readEvidence));
const [innStage, innTerrain, innSource, barnTerrain, barnSource] = inputs.map(input => input.report);

const [{ builderHead, builderTree, git, inherited, sources }, { createPlacementContract, planBuildingPlacement }] =
  await Promise.all([openPinnedBuilderSources(builder),
    import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')))]);

const scope = villagePlacementStageScope(innStage.placement);
assert.deepEqual(scope, { seed: 1518278573, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:1518278573:-1:3' });
const { stage: originalPlacement } = openVillagePlacementStage(innStage.placement, scope);
assert.ok(originalPlacement && openVillagePlacementStage(innStage.paving, scope).stage?.road.length);
const storage = storageForVillageImage(scope.seed, originalPlacement.before);
const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
assert.equal(source, 'primary');
mountSettlementConstruction(world, storage, { allowCompactPack1: true });
const site = discoverProceduralSettlementSite(world, -1, 3);
assert.equal(site.id, scope.site);
const snapshot = () => JSON.stringify([world.save(), world.pack2Snapshot(),
  Array.from({ length: storage.length }, (_, index) => storage.key(index)).sort().map(key => [key, storage.getItem(key)])]);
const baseline = snapshot();

for (const report of [innTerrain, barnTerrain, innSource, barnSource]) {
  assert.deepEqual([report.builderHead, report.builderTree], [builderHead, builderTree]);
}
for (const terrain of [innTerrain, barnTerrain]) {
  assert.deepEqual([terrain.seed, terrain.generator, terrain.site.id, terrain.saveUnchanged],
    [scope.seed, scope.generator, scope.site, true]);
}

const inn = originalRegionalInns.find(contract => contract.key === 'frostgate');
const barn = originalSnowHearthWorkplaces.find(contract => contract.canonicalId === 'r1:farm-barn:snow:medium:001');
const innProof = innTerrain.results.find(row => row.canonicalId === inn.canonicalId).accepted;
assert.deepEqual([hash(innStage.placement), hash(innStage.paving)], [innProof.stageSha256, innProof.pavedStageSha256]);

async function reopenPlot(contract, terrain, sourceReport) {
  const { canonicalId, sourceVersion, turns } = contract;
  const producer = sources.get(canonicalId);
  const witness = sourceReport.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  const checked = terrain.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  assert.equal(witness?.state, 'native-compatible');
  assert.equal(checked?.state, 'native-placement');
  assert.deepEqual(witness.producer, { path: producer.sourcePath, blob: producer.sourceBlob });
  assert.equal(git('rev-parse', builderHead + ':' + producer.sourcePath), producer.sourceBlob);
  const { blueprint: original } = await readOriginalGeometryTransfer(inherited, producer);
  const blueprint = original.id === canonicalId ? original : { ...original, id: canonicalId };
  const overlay = buildReviewedHearthOverlay(blueprint, sourceVersion, {
    fixtureOverlays: { [canonicalId]: { sourceVersion, overrides: witness.fixtureOverrides } },
  }, buildHearthsDoorSuccessor);
  const { origin, turns: retainedTurns, foundations } = checked.accepted;
  assert.equal(retainedTurns, turns);
  const placement = createPlacementContract({ ...witness.placement, orientations: [turns] });
  const [width, , depth] = placement.dimensions;
  assert.equal(turns, 0);
  const center = [origin[0] + Math.floor(width / 2), origin[1], origin[2] + Math.floor(depth / 2)];
  const search = scanHearthPlot(world, site, placement, planBuildingPlacement, site.classification, {
    centers: [center], radius: 1, stride: 1, supportApproach: true, detourApproach: true,
    screenFoundation: (x, z) => x === origin[0] && z === origin[2] ? undefined : 'different-retained-pose',
    acceptPlacement: ({ plan }) => plan.origin.every((coordinate, axis) => coordinate === origin[axis]) ||
      'changed-retained-foundation',
  });
  let step = search.next();
  while (!step.done) step = search.next();
  const { candidate } = step.value;
  assert.ok(candidate, canonicalId + ': exact retained plot refused');
  assert.deepEqual([candidate.plan.origin, candidate.plan.foundationCells, candidate.plan.entrances],
    [origin, foundations, checked.accepted.mountedEntrances]);
  return { candidate, blueprint, overlay, contract, witness, checked };
}

const buildings = [
  await reopenPlot(barn, barnTerrain, barnSource),
  await reopenPlot(inn, innTerrain, innSource),
];
const survey = { site, plots: buildings.map(({ candidate }) => ({ candidate })), isCurrent: () => true };
const writer = await prepareSettlementMaterializer({
  world, survey,
  catalog: { loadBlueprint(id, { version, settlement }) {
    assert.equal(settlement, site.classification);
    return buildings.find(({ contract }) => contract.canonicalId === id && contract.sourceVersion === version)?.blueprint;
  } },
  buildHearthsDoorSuccessor: blueprint => buildings.find(building => building.blueprint === blueprint).overlay,
});
let readback;
const placement = writer.stage(storage, value => { readback = value; });
assert.ok(placement.ok && readback.reopened.source === 'primary');
const built = readback.reopened.world;
mountSettlementConstruction(built, readback.storage, { allowCompactPack1: readback.allowCompactPack1 });

const reservations = buildings.map(({ candidate }) => hearthPlotReservation(candidate));
const reserved = (x, z) => reservations.some(check => check(x, z));
const [barnRoad, innRoad] = buildings.map(({ candidate }) => candidate.approaches[0].at(-1));
const link = findVillageConnection(built, site, barnRoad, innRoad, reserved, { detourMargin: 32 });
assert.ok(link?.forward.ok && link.reverse.ok, JSON.stringify({ barnRoad, innRoad, link }));
const { plan: road } = prepareSurveyedRoadPlacement({
  survey: { ...survey, links: [link.route] }, world: built, storage: readback.storage,
  retainNaturalApproaches: true, verifyNavigation: true,
});
assert.ok(road.ok, 'Joint paving refused: ' + road.state);

const { stage: joint } = openVillagePlacementStage(road.record, scope);
assert.ok(joint.road.length && joint.plots.length === 2);
const verification = await inspectSavedVillageStage(road.record, cold => {
  assert.ok(buildings.every(({ candidate }) => hasWalkableSettlementEntrance(cold, candidate)));
  assert.ok(verifyPavedVillageConnections(cold, [link.route]).ok);
  const workers = inspectVillageWorkplaces(cold, joint.plots, [barn, inn]);
  assert.equal(workers.length, 2);
  const query = createWorldQuery(createM7MobCollisionReader(cold), { resident: () => true });
  const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
  const workdays = workers.map(({ contract, route, publicCell }) => {
    const original = buildings.find(row => row.contract.canonicalId === contract.canonicalId).checked.accepted.interiors;
    assert.deepEqual([route, publicCell], [original.route, original.publicCell]);
    const forward = walkResidentRoute(query, route, scope.seed, species);
    const reverse = walkResidentRoute(query, route.toReversed(), scope.seed, species);
    assert.ok(forward.ok && reverse.ok, contract.canonicalId + ': workday blocked after joint paving');
    return { canonicalId: contract.canonicalId, route, publicCell, forward, reverse };
  });
  const innPlot = joint.plots.find(plot => plot.canonicalId === inn.canonicalId);
  const guestRooms = inspectVillageGuestRooms(cold, innPlot);
  assert.equal(guestRooms?.rooms.length, inn.rooms.length);
  const witness = buildings[1].witness;
  const guests = guestRooms.rooms.map(({ id, bed, stance, rotation, variant }) => {
    const room = witness.rooms.find(row => row.room === id);
    const offset = innPlot.origin.map((coordinate, axis) => coordinate - witness.nativeOrigin[axis]);
    const path = room.route.map(([x, feet, z]) => ({ x: x + offset[0] - .5, feet: feet + offset[1], z: z + offset[2] - .5 }));
    const forward = traverseRetainedDescent(cold, path), reverse = traverseRetainedDescent(cold, path.toReversed());
    assert.ok(forward.ok && reverse.ok, id + ': guest route blocked after joint paving');
    return { id, bed, stance, rotation, variant, forward, reverse };
  });
  return { workdays, guests };
}, { allowCompactPack1: true });
assert.equal(snapshot(), baseline);

const qualification = {
  scope: 'Scoped native Frostgate and Fircrest paid-service fixture',
  productionQualified: false, wholeSettlementQualified: false, installedPaidServiceVerified: false,
  builderHead, builderTree, geometryReads: buildings.length, evidence: inputs.map(({ name, sha256 }) => ({ name, sha256 })),
  identity: scope, plots: joint.plots, linkedRoad: link.route, pavingCells: joint.road.length,
  placementSha256: hash(placement.record), pavingSha256: hash(road.record), ...verification, originalSaveUnchanged: true,
};
const fixture = JSON.stringify({ placement: placement.record, paving: road.record, qualification }) + '\n';
await writeFile(output, output.endsWith('.gz') ? gzipSync(fixture) : fixture, { flag: 'wx' });
console.log(JSON.stringify(qualification));

