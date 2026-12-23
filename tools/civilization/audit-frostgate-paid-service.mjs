import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { prepareSurveyedRoadPlacement } from '../../src/civilization/combined-settlement-region.mjs';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { originalFiberBarns } from '../../src/civilization/original-fiber-barns.mjs';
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

const [builder, output, option, ...extra] = process.argv.slice(2);
assert.ok(builder && output && (!option || option === '--alderlamps') && !extra.length,
  'Pass the pinned Builder checkout and a fresh fixture path, with --alderlamps for the Forest pair');
const forest = option === '--alderlamps';
const innKey = forest ? 'alderlamps' : 'frostgate';
const inn = originalRegionalInns.find(contract => contract.key === innKey);
const barn = forest ? originalFiberBarns.find(contract => contract.key === 'fernhook') :
  originalSnowHearthWorkplaces.find(contract => contract.canonicalId === 'r1:farm-barn:snow:medium:001');
const [seed, regionX, regionZ] = forest ? [-1928978366, -2, -4] : [1518278573, -1, 3];
const pair = forest ? 'Alderlamps and Fernhook' : 'Frostgate and Fircrest';
const evidenceDirectory = new URL('../../docs/developer-checkpoints/evidence/', import.meta.url);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

async function readEvidence(name, date = '2026-12-14') {
  const bytes = await readFile(new URL(`${date}/${name}`, evidenceDirectory));
  return { name, ...(date !== '2026-12-14' && { date }), sha256: hash(bytes), report: JSON.parse(gunzipSync(bytes)) };
}

const inputs = await Promise.all([
  readEvidence(`original-${innKey}-v1222-natural-stage-pair.json.gz`),
  readEvidence(`original-${innKey}-v1222-natural-terrain.json.gz`),
  readEvidence('original-forest-snow-inn-runtime-witnesses-v1040-native.json.gz'),
  readEvidence(forest ? 'original-alderlamps-v1222-cohort-refusal.json.gz' : 'original-two-snow-workplaces-v1210-frostfold-roads.json.gz'),
  forest ? readEvidence('ordinary-cross-biome-agriculture-lodging-shelter-native.json.gz', '2026-12-13') :
    readEvidence('original-six-snow-workplaces-v1208-workday-bindings.json.gz'),
]);
const [innStage, innTerrain, innSource, barnTerrain, barnSource] = inputs.map(input => input.report);

const [{ builderHead, builderTree, git, inherited, sources }, { createPlacementContract, planBuildingPlacement }] =
  await Promise.all([openPinnedBuilderSources(builder),
    import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')))]);

const scope = villagePlacementStageScope(innStage.placement);
assert.deepEqual(scope, { seed, generator: 'mythwrought-world-ascension-v120', site: `civ:surface-v1:${seed}:${regionX}:${regionZ}` });
const { stage: originalPlacement } = openVillagePlacementStage(innStage.placement, scope);
assert.ok(originalPlacement && openVillagePlacementStage(innStage.paving, scope).stage?.road.length);
const storage = storageForVillageImage(scope.seed, originalPlacement.before);
const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
assert.equal(source, 'primary');
mountSettlementConstruction(world, storage, { allowCompactPack1: true });
const site = discoverProceduralSettlementSite(world, regionX, regionZ);
assert.equal(site.id, scope.site);
const snapshot = () => JSON.stringify([world.save(), world.pack2Snapshot(),
  Array.from({ length: storage.length }, (_, index) => storage.key(index)).sort().map(key => [key, storage.getItem(key)])]);
const baseline = snapshot();

for (const report of [innTerrain, barnTerrain, innSource, barnSource]) {
  assert.deepEqual([report.builderHead, report.builderTree], [builderHead, builderTree]);
}
for (const terrain of forest ? [innTerrain] : [innTerrain, barnTerrain]) {
  assert.deepEqual([terrain.seed, terrain.generator, terrain.site.id, terrain.saveUnchanged],
    [scope.seed, scope.generator, scope.site, true]);
}

const innProof = innTerrain.results.find(row => row.canonicalId === inn.canonicalId).accepted;
assert.deepEqual([hash(innStage.placement), hash(innStage.paving)], [innProof.stageSha256, innProof.pavedStageSha256]);

function reusedBarnPlot() {
  const row = barnTerrain.rows.find(row => row.site.id === scope.site);
  assert.deepEqual([row?.seed, row?.generator], [scope.seed, scope.generator]);
  const plot = row.strongestRefusedLayout.plots.find(plot => plot.canonicalId === barn.canonicalId);
  assert.equal(plot?.sourceVersion, barn.sourceVersion);
  return plot;
}

async function reopenPlot(contract, terrain, sourceReport, retainedPlot) {
  const { canonicalId, sourceVersion, turns } = contract;
  const producer = sources.get(canonicalId);
  const witness = sourceReport.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  const checked = terrain.results?.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  assert.equal(witness?.state, 'native-compatible');
  if (!retainedPlot) assert.equal(checked?.state, 'native-placement');
  assert.deepEqual(witness.producer, { path: producer.sourcePath, blob: producer.sourceBlob });
  assert.equal(git('rev-parse', builderHead + ':' + producer.sourcePath), producer.sourceBlob);
  const transfer = retainedPlot && new URL('../../assets/civilization/negative743-woodland/', import.meta.url);
  const { blueprint: original, archiveRead } = await readOriginalGeometryTransfer(inherited, producer,
    transfer ? fileURLToPath(transfer) : undefined);
  const blueprint = original.id === canonicalId ? original : { ...original, id: canonicalId };
  const overlay = buildReviewedHearthOverlay(blueprint, sourceVersion, {
    fixtureOverlays: { [canonicalId]: { sourceVersion, overrides: witness.fixtureOverrides } },
  }, buildHearthsDoorSuccessor);
  const { origin, turns: retainedTurns, foundations } = retainedPlot ?? checked.accepted;
  assert.equal(retainedTurns, turns);
  const placement = createPlacementContract({ ...witness.placement, orientations: [turns] });
  const [extentX, , extentZ] = placement.dimensions;
  const [width, depth] = turns % 2 ? [extentZ, extentX] : [extentX, extentZ];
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
  assert.deepEqual([candidate.plan.origin, candidate.plan.foundationCells], [origin, foundations]);
  if (!retainedPlot) assert.deepEqual(candidate.plan.entrances, checked.accepted.mountedEntrances);
  return { candidate, blueprint, overlay, contract, witness, checked, archiveRead };
}

const buildings = [
  await reopenPlot(barn, barnTerrain, barnSource, forest ? reusedBarnPlot() : undefined),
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
    const { checked, candidate, witness } = buildings.find(row => row.contract.canonicalId === contract.canonicalId);
    if (checked) {
      const original = checked.accepted.interiors;
      assert.deepEqual([route, publicCell], [original.route, original.publicCell]);
    } else {
      const offset = cell => cell.map((coordinate, axis) => coordinate + candidate.plan.origin[axis]);
      assert.deepEqual([route, publicCell], [witness.workday.route.map(offset), offset(witness.workday.visitor.cell)]);
    }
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
  scope: `Scoped native ${pair} paid-service fixture`,
  productionQualified: false, wholeSettlementQualified: false, installedPaidServiceVerified: false,
  builderHead, builderTree, geometryReads: buildings.length,
  ...(forest && { archiveReads: buildings.filter(building => building.archiveRead).length }),
  evidence: inputs.map(({ report, ...reference }) => reference),
  identity: scope, plots: joint.plots, linkedRoad: link.route, pavingCells: joint.road.length,
  placementSha256: hash(placement.record), pavingSha256: hash(road.record), ...verification, originalSaveUnchanged: true,
};
const fixture = JSON.stringify({ placement: placement.record, paving: road.record, qualification }) + '\n';
await writeFile(output, output.endsWith('.gz') ? gzipSync(fixture) : fixture, { flag: 'wx' });
console.log(JSON.stringify(qualification));

