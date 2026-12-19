import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { brassfanWorkplace } from '../../src/civilization/brassfan-reception.mjs';
import { prepareSurveyedRoadPlacement } from '../../src/civilization/combined-settlement-region.mjs';
import { inspectDesertVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection, hasWalkableSettlementEntrance, verifyPavedVillageConnections }
  from '../../src/civilization/village-connection.mjs';
import { inspectVillageGuestRooms } from '../../src/civilization/village-lodging.mjs';
import { hearthPlotReservation, scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const [builder, output, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Pass PINNED_BUILDER and a fresh scoped fixture output.');
const started = performance.now();
const sha = value => createHash('sha256').update(value).digest('hex');
const folder = new URL('../../docs/developer-checkpoints/evidence/', import.meta.url);
const scopeFor = seed => ({ seed, generator: 'mythwrought-world-ascension-v120',
  site: seed === 1417612859 ? 'civ:surface-v1:1417612859:1:5' : 'civ:surface-v1:1467945716:-2:3' });
const scope = scopeFor(1417612859);
const { seed, generator } = scope;
const evidence = async filename => {
  const bytes = await readFile(new URL(filename, folder));
  return { filename, sha256: sha(bytes), report: JSON.parse(gunzipSync(bytes)) };
};
const inputs = await Promise.all([
  '2026-12-14/original-brassfan-v1256-copperfold-native.json.gz',
  '2026-12-14/original-brassfan-v1256-copperfold-stage-pair.json.gz',
  '2026-12-14/original-brassfan-v1256-ochrehollow-native.json.gz',
  '2026-12-14/original-brassfan-v1256-ochrehollow-stage-pair.json.gz',
  '2026-12-13/ordinary-desert-six-building-inn-stages.json.gz',
  '2026-12-13/ordinary-production-siltarch-natural-composition-native.json.gz',
  '2026-12-14/mythwrought-v1196-original-inn-cohort-1-native.json.gz',
  '2026-12-14/original-brassfan-v1222-paid-lodging-installed.json.gz',
  '2026-12-13/ordinary-copperfold-saltwind-public-route.json.gz',
  '2026-12-13/ordinary-copperfold-production-planner-native-repeat.json.gz',
].map(evidence));
const [copper, copperPair, ochre, ochrePair, priorPair, priorCohort, hearths, priorPaid, publicRoute, publicCohort] =
  inputs.map(input => input.report);
const [{ builderHead, builderTree, inherited, sources }, { createPlacementContract, planBuildingPlacement }] =
  await Promise.all([openPinnedBuilderSources(builder),
    import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')))]);
const inn = brassfanWorkplace;
const authenticScope = (report, pair, identity) => {
  assert.deepEqual([report.builderHead, report.builderTree, report.seed, report.generator, report.site.id, report.saveUnchanged],
    [builderHead, builderTree, identity.seed, identity.generator, identity.site, true]);
  assert.ok(consecutiveVillageRoadStages(pair.placement, pair.paving, identity));
  const original = report.results.find(row => row.canonicalId === inn.canonicalId);
  const { stage } = openVillagePlacementStage(pair.placement, identity);
  const [plot] = stage.plots;
  assert.deepEqual(stage.plots, [{ canonicalId: inn.canonicalId, sourceVersion: inn.sourceVersion,
    turns: inn.turns, origin: original.accepted.origin }]);
  assert.deepEqual([sha(pair.placement), sha(pair.paving)], [original.accepted.stageSha256, original.accepted.pavedStageSha256]);
  return { original: original.accepted, plot, before: stage.before };
};
const copperInn = authenticScope(copper, copperPair, scope);
authenticScope(ochre, ochrePair, scopeFor(1467945716));
assert.ok(priorPaid.pass && priorPaid.exactOfflineRecovery && priorPaid.lodging.exactOfflineLedger);
assert.deepEqual(priorPaid.errors, []);
assert.equal(priorPaid.scope.generator, 'mythwrought-world-ascension-v55');
assert.ok(priorPaid.lodging.wrongRoomRefused && priorPaid.lodging.repeatRefused);
assert.equal(priorPaid.lodging.walletBefore - priorPaid.lodging.walletAfter, 120);
assert.ok(consecutiveVillageRoadStages(priorPair.placement, priorPair.paving, scope));
const { stage: prior } = openVillagePlacementStage(priorPair.placement, scope);
assert.deepEqual(prior.before, copperInn.before);
const barnId = 'r1:farm-barn:desert:medium:001';
const barn = prior.plots.find(plot => plot.canonicalId === barnId);
const priorLayout = priorCohort.rows.find(row => row.site.id === scope.site);
assert.deepEqual([sha(priorPair.placement), sha(priorPair.paving)], [priorLayout.placementSha256, priorLayout.pavingSha256]);
const barnPlan = priorLayout.plots.find(plot => plot.canonicalId === barnId);
assert.deepEqual([barn.origin, barn.sourceVersion, barn.turns], [barnPlan.origin, barnPlan.sourceVersion, barnPlan.turns]);
const witness = hearths.results.find(row => row.canonicalId === inn.canonicalId);
const producer = sources.get(inn.canonicalId);
assert.deepEqual([witness.state, witness.sourceVersion, witness.turns, witness.producer],
  ['native-compatible', inn.sourceVersion, inn.turns, { path: producer.sourcePath, blob: producer.sourceBlob }]);
assert.deepEqual([hearths.builderHead, hearths.builderTree], [builderHead, builderTree]);
const transfer = fileURLToPath(new URL('../../assets/civilization/seed30231-v55-brassfan/', import.meta.url));
const { blueprint: authored } = await readOriginalGeometryTransfer(inherited, producer, transfer);
const innBlueprint = { ...authored, id: inn.canonicalId };
const innOverlay = buildReviewedHearthOverlay(innBlueprint, inn.sourceVersion, {
  fixtureOverlays: { [inn.canonicalId]: { sourceVersion: inn.sourceVersion, overrides: witness.fixtureOverrides } },
}, buildHearthsDoorSuccessor);
const assets = new URL('../../assets/civilization/', import.meta.url);
const catalog = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/assets/civilization/'),
  async fetcher(url) {
    return new Response(await readFile(new URL(new URL(url).pathname.slice('/assets/civilization/'.length), assets)));
  },
});
const barnEntry = catalog.catalog.get(barnId);
assert.equal(barnEntry.sourceVersion, barn.sourceVersion);
assert.ok(barnEntry.settlements.includes('village'));
const barnBlueprint = await catalog.catalog.loadBlueprint(barnId, { version: barn.sourceVersion, settlement: 'village' });
assert.equal(barnBlueprint.id, barnId);
const storage = storageForVillageImage(seed, copperInn.before);
const opened = openM2World(storage, planM2WorldChoice(String(seed))), { world } = opened;
assert.equal(opened.source, 'primary');
mountSettlementConstruction(world, storage, { allowCompactPack1: true });
const site = discoverProceduralSettlementSite(world, 1, 5);
assert.deepEqual([site.id, site.biome, site.classification], [scope.site, 'desert', 'village']);
const unchanged = () => JSON.stringify([world.save(), world.pack2Snapshot(),
  Array.from({ length: storage.length }, (_, index) => [storage.key(index), storage.getItem(storage.key(index))])]);
const originalSave = unchanged();
function reopenPlot(plot, placement, recorded) {
  const contract = createPlacementContract({ ...placement, orientations: [plot.turns] });
  const [width, , depth] = contract.dimensions;
  const [dx, dz] = plot.turns % 2 ? [depth, width] : [width, depth];
  const [x, y, z] = plot.origin, center = [x + Math.floor(dx / 2), y, z + Math.floor(dz / 2)];
  const scan = scanHearthPlot(world, site, contract, planBuildingPlacement, site.classification, {
    centers: [center], radius: 1, stride: 1, supportApproach: true, detourApproach: true,
    screenFoundation: (a, b) => a === x && b === z ? undefined : 'other-pose',
    acceptPlacement: ({ plan }) => plan.origin.every((point, axis) => point === plot.origin[axis]) || 'other-foundation',
  });
  let result = scan.next();
  while (!result.done) result = scan.next();
  const candidate = result.value.candidate;
  assert.ok(candidate, plot.canonicalId + ' exact retained pose refused');
  assert.deepEqual([candidate.plan.foundationCells, candidate.plan.entrances], recorded);
  return candidate;
}
const barnCandidate = reopenPlot(barn, barnEntry.placement, [barnPlan.foundationCells, barnPlan.entrances]);
const innCandidate = reopenPlot(copperInn.plot, witness.placement, [copperInn.original.foundations, copperInn.original.mountedEntrances]);
const survey = { site, plots: [barnCandidate, innCandidate].map(candidate => ({ candidate })), isCurrent: () => true };
const writer = await prepareSettlementMaterializer({ world, survey,
  catalog: { loadBlueprint(id, { version }) {
    if (id === inn.canonicalId && version === inn.sourceVersion) return innBlueprint;
    if (id === barnId && version === barn.sourceVersion) return barnBlueprint;
  } },
  buildHearthsDoorSuccessor: (blueprint, sourceVersion) => blueprint === innBlueprint ? innOverlay :
    catalog.buildHearthsDoorSuccessor(blueprint, sourceVersion),
});
let draft;
const placement = writer.stage(storage, readback => { draft = readback; });
assert.ok(placement.ok && draft.reopened.source === 'primary');
const built = draft.reopened.world;
mountSettlementConstruction(built, draft.storage, { allowCompactPack1: draft.allowCompactPack1 });
const reservations = [barnCandidate, innCandidate].map(hearthPlotReservation);
const [barnRoad, innRoad] = [barnCandidate, innCandidate].map(({ approaches }) => approaches[0].at(-1));
const link = findVillageConnection(built, site, barnRoad, innRoad, (x, z) => reservations.some(check => check(x, z)), { detourMargin: 32 });
assert.ok(link?.forward.ok && link.reverse.ok, JSON.stringify({ barnRoad, innRoad, link }));
const road = prepareSurveyedRoadPlacement({ survey: { ...survey, links: [link.route] }, world: built, storage: draft.storage,
  retainNaturalApproaches: true, verifyNavigation: true }).plan;
assert.ok(road.ok, JSON.stringify(road));
assert.ok(consecutiveVillageRoadStages(placement.record, road.record, scope));
const { stage: paved } = openVillagePlacementStage(road.record, scope);
assert.deepEqual(paved.plots, [barn, copperInn.plot]);
const controls = await inspectSavedVillageStage(road.record, cold => {
  assert.ok([barnCandidate, innCandidate].every(candidate => hasWalkableSettlementEntrance(cold, candidate)));
  assert.ok(verifyPavedVillageConnections(cold, [link.route]).ok);
  const mounted = inspectDesertVillageWorkplaces(cold, paved.plots);
  assert.equal(mounted.length, 2);
  const [keeper, grain] = [inn.canonicalId, barnId].map(id => mounted.find(row => row.contract.canonicalId === id));
  assert.deepEqual([keeper.route, keeper.publicCell], [copperInn.original.interiors.route, copperInn.original.interiors.publicCell]);
  const query = createWorldQuery(createM7MobCollisionReader(cold), { resident: () => true });
  const worker = ELDERWOOD_WORKERS.find(({ id }) => id === inn.appearance).species;
  const species = { ...worker, movement: { ...worker.movement, stepHeight: 0 } };
  const workdays = [grain, keeper].map(({ contract, route, publicCell }) => {
    const forward = walkResidentRoute(query, route, seed, species);
    const reverse = walkResidentRoute(query, route.toReversed(), seed, species);
    assert.ok(forward.ok && reverse.ok);
    return { canonicalId: contract.canonicalId, publicCell, intent: contract.intents.rest[contract.publicShift], forward, reverse };
  });
  const guests = inspectVillageGuestRooms(cold, copperInn.plot);
  assert.ok(guests && guests.policy.tariff === 120 && guests.policy.currencyRef === 'adventure:coin');
  const center = ([x, feet, z]) => [x + .5, feet, z + .5];
  const visit = route => {
    const native = route.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
    const forward = traverseRetainedDescent(cold, native);
    const reverse = traverseRetainedDescent(cold, native.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ from: route[0], to: route.at(-1), forward, reverse }));
    return { route, forward, reverse };
  };
  const fromOriginal = point => point.map((value, axis) => value + copperInn.plot.origin[axis] - witness.nativeOrigin[axis]);
  const rooms = guests.rooms.map(({ id, bed, stance, variant, rotation }) => {
    const source = witness.rooms.find(row => row.room === id);
    assert.deepEqual([bed, variant, rotation], [fromOriginal(source.bed), source.bedVariant, source.bedRotation]);
    const course = source.route.map(fromOriginal);
    assert.deepEqual(course.at(-1), stance);
    return { id, bed, stance, variant, rotation, ...visit(course) };
  });
  assert.deepEqual(rooms.map(({ route }) => route.length), [37, 38, 44]);
  const roadPose = ([x, feet, z]) => center([x, cold.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID ?
    pavedRoadPosition(cold, x, feet, z).feet : feet, z]);
  const roadRoute = visit(link.route.map(roadPose));
  const innAccess = innCandidate.approaches[0].toReversed().map(roadPose);
  const entry = rooms[0].route[0], desk = center(keeper.publicCell);
  const deskCourse = rooms[0].route.slice(0, rooms[0].route.findIndex(point => point[0] === desk[0] && point[2] === desk[2] + 1) + 1);
  assert.ok(deskCourse.length > 1);
  const deskRoute = visit([...innAccess, ...deskCourse, desk]);

  const reference = publicCohort.rows.find(row => row.site.id === publicRoute.scope.site);
  const oldBarn = reference.plots.find(row => row.canonicalId === barnId);
  assert.deepEqual([oldBarn.sourceVersion, oldBarn.turns, reference.placementSha256, reference.pavingSha256, sha(JSON.stringify(publicRoute.route))],
    [barn.sourceVersion, barn.turns, publicRoute.stages.placement, publicRoute.stages.paving, publicRoute.routeSha256]);
  const [,, z] = oldBarn.origin;
  const front = publicRoute.route.findIndex(point => point[2] >= z && point[1] === oldBarn.origin[1] + 1);
  assert.ok(front > 0);
  const barnInside = publicRoute.route.slice(front).map(point =>
    center(point.map((coordinate, axis) => coordinate + barn.origin[axis] - oldBarn.origin[axis])));
  assert.deepEqual(barnInside.at(-1), center(grain.publicCell));
  const barnRoute = visit([...barnCandidate.approaches[0].toReversed().map(roadPose), ...barnInside]);
  return { workdays, rooms, roadRoute, deskRoute, barnRoute, entrance: entry, tariff: guests.policy.tariff, currency: guests.policy.currencyRef };
}, { allowCompactPack1: true });
assert.equal(unchanged(), originalSave);
const qualification = { scope, name: 'Copperfold', productionQualified: false, wholeSettlementQualified: false,
  installedPaidServiceVerified: false, originalSaveUnchanged: true, builderHead, builderTree,
  sources: inputs.map(({ filename, sha256 }) => ({ filename, sha256 })), placementSha256: sha(placement.record),
  pavingSha256: sha(road.record), pavingCells: paved.road.length, plots: paved.plots,
  ...controls, milliseconds: Math.round(performance.now() - started) };
const bytes = JSON.stringify({ qualification, placement: placement.record, paving: road.record }) + '\n';
await writeFile(output, output.endsWith('.gz') ? gzipSync(bytes, { level: 9 }) : bytes, { flag: 'wx' });
console.log(JSON.stringify({ scope, plots: qualification.plots, rooms: controls.rooms.map(({ id, route }) => [id, route.length]),
  pavingCells: qualification.pavingCells, roadPositions: link.route.length, milliseconds: qualification.milliseconds }));
