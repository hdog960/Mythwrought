import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { review } from '../../assets/civilization/seed27070-desert-village/review.mjs';
import { desertVillageHomes } from '../../assets/civilization/seed27206-v55-desert-village/residents.mjs';
import { openProductionBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { expandedDesertVillageHouseIds, inspectOrdinaryDesertVillageHomes,
  ordinaryDesertVillageHomeTemplates } from '../../src/civilization/desert-village-residents.mjs';
import { inspectDesertVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { settlementLandmarkId } from '../../src/civilization/settlement-identity.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [directory, evidencePath, mode, installedWorkplacesPath] = process.argv.slice(2);
const includeMediumHomes = mode === '--include-medium-homes';
const includeWorkplaces = mode === '--include-workplaces' || includeMediumHomes;
assert.ok(directory && evidencePath && (mode === undefined || mode === '--include-redwash' || includeWorkplaces) &&
  includeWorkplaces === Boolean(installedWorkplacesPath),
  'Pass an output directory and a new qualification evidence path. Workplace admissions require the installed workplace report.');
const includeRedwash = mode === '--include-redwash' || includeWorkplaces;
const root = new URL('../../', import.meta.url);
const day11 = 'docs/developer-checkpoints/evidence/2026-12-11/';
const day10 = 'docs/developer-checkpoints/evidence/2026-12-10/';
const day13 = 'docs/developer-checkpoints/evidence/2026-12-13/';
const nativeDir = day13 + 'v939-business-civ-ordinary-desert-population-';
const indexDir = 'assets/civilization/seed27070-desert-village/';
const read = path => readFile(new URL(path, root));
const sha = data => createHash('sha256').update(data).digest('hex');
const ref = (bytes, scope) => 'sha256:' + sha(bytes) + (scope ? '#' + scope : '');
const [intakeBytes, reviewBytes, residentBytes, cohortBytes, sourceIndex, sourceApprovals] = await Promise.all([
  read(day11 + 'v469-v48-desert-village-intake.json'), read(day11 + 'v469-v48-desert-village-review-record.json'),
  read(day11 + 'v530-reviewed-v55-residents-browser.json'), read(nativeDir + 'cohort.json.gz').then(gunzipSync),
  read(indexDir + 'catalog.json.gz').then(gunzipSync), read(indexDir + 'approvals.json.gz').then(gunzipSync),
]);
assert.deepEqual([sourceIndex.length, sha(sourceIndex), sourceApprovals.length, sha(sourceApprovals)],
  [review.indexBytes, review.indexSha256, review.approvalBytes, review.approvalSha256]);
const intake = JSON.parse(intakeBytes), prior = JSON.parse(reviewBytes), residents = JSON.parse(residentBytes);
const cohort = JSON.parse(cohortBytes), index = JSON.parse(sourceIndex), scoped = JSON.parse(sourceApprovals);
assert.deepEqual(intake.scope, review.scope);
assert.deepEqual(prior.scope, review.scope);
assert.deepEqual(scoped.scope, review.scope);
assert.equal(sha(intakeBytes), 'eeea7940f53ea1652386e8df8f9c8f28cfcf2d3f25bd7742d5b26a9ca9dea7f2');
assert.equal(index.geometry.builderHead, review.builderHead);
assert.equal(cohort.builderHead, review.builderHead);
assert.equal(cohort.builderTree, index.geometry.builderTree);
assert.equal(index.ledger.rows.length, 3030);
assert.equal(residents.residents.exactColdWorkday, true);

const mounted = [];
for (const [sequence, artifact] of ['first-stage', 'second-stage'].entries()) {
  const { placement, paving } = JSON.parse(gunzipSync(await read(nativeDir + artifact + '.json.gz')));
  const scope = villagePlacementStageScope(placement);
  const expected = cohort.rows[sequence];
  assert.deepEqual([scope.site, scope.seed, scope.generator, sha(placement), sha(paving)],
    [expected.site.id, expected.seed, expected.generator, expected.placementSha256, expected.pavingSha256]);
  assert.equal(expected.site.biome, 'desert');
  assert.equal(expected.site.classification, 'village');
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const { stage } = openVillagePlacementStage(paving, scope);
  const storage = storageForVillageImage(scope.seed, stage.staged);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(source, 'primary');
  assert.equal(world.base.generationProfile.generator, scope.generator);
  mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(stage.staged, 'pack3') });
  const homes = inspectOrdinaryDesertVillageHomes(world, scope.site, stage.plots, desertVillageHomes);
  assert.equal(homes.length, 8);
  mounted.push({ scope, plotById: new Map(stage.plots.map(plot => [plot.canonicalId, plot])), homes,
    ...(includeWorkplaces ? { workplaces: inspectDesertVillageWorkplaces(world, stage.plots) } : {}),
    pavingCells: stage.road.length, placementSha256: sha(placement), pavingSha256: sha(paving) });
}
assert.equal(new Set(mounted.map(row => row.scope.seed)).size, mounted.length);

const evidence = [], geometry = {};
const candidates = scoped.admissions.filter(row => row.canonicalId.includes(':house:'));
assert.equal(candidates.length, 4);
for (const candidate of candidates) {
  const { canonicalId, sourceVersion, placement } = candidate;
  const priorPlot = prior.admitted.find(row => row.canonicalId === canonicalId);
  const row = intake.buildings.find(row => row.canonicalId === canonicalId);
  const capture = await read(day11 + 'v469-v48-desert-village-entrances/' + row.visual.file);
  assert.equal(row.sourceVersion, sourceVersion);
  assert.equal(sha(capture), row.visual.sha256);
  assert.deepEqual([priorPlot.canonicalId, priorPlot.sourceVersion, priorPlot.origin, priorPlot.turns],
    [canonicalId, sourceVersion, row.origin, row.turns]);
  assert.ok(row.structural.sourceCells > 0 && row.structural.nativeStandingCells > 0);
  assert.ok(row.functional.nativeDoorPairs > 0 && row.functional.stockEntryVerified);
  assert.ok(placement.orientations.includes(row.turns));
  const sourceHomes = desertVillageHomes.filter(home => home.house === canonicalId);
  assert.equal(sourceHomes.length, 2);
  const installedResidents = sourceHomes.map(home => {
    assert.equal(home.sourceVersion, sourceVersion);
    const live = residents.residents.registered.find(entry => entry.id === home.id);
    assert.ok(live?.registrationRevision === 1 && live.placementRevision === 1);
    return live.id;
  });
  const placements = mounted.map(({ scope, plotById, homes, workplaces: _workplaces, ...stages }) => {
    const plot = plotById.get(canonicalId);
    assert.equal(plot.sourceVersion, sourceVersion);
    assert.equal(plot.turns, row.turns);
    const witnessed = homes.filter(home => home.house === canonicalId);
    assert.deepEqual(witnessed.map(home => home.room).sort(), sourceHomes.map(home => home.room).sort());
    return { scope, origin: plot.origin, turns: plot.turns, ...stages, rooms: witnessed.map(home => ({
      room: home.room, bed: home.bed, bedVariant: home.bedVariant, bedRotation: home.bedRotation,
      bidirectionalPositions: home.route.length,
    })) };
  });
  evidence.push({ canonicalId, sourceVersion, name: row.title, orientation: row.turns, residentCapacity: 2,
    structural: row.structural, functional: row.functional, visual: { ...row.visual, scope: review.scope },
    installedResidents, placements });
}

if (includeRedwash) {
  const canonicalId = 'r2:butcher:desert:small:01';
  const candidate = scoped.admissions.find(row => row.canonicalId === canonicalId);
  const row = intake.buildings.find(source => source.canonicalId === canonicalId);
  const capture = await read(day11 + 'v469-v48-desert-village-entrances/' + row.visual.file);
  assert.equal(sha(capture), row.visual.sha256);
  assert.equal(candidate.sourceVersion, row.sourceVersion);
  assert.ok(row.structural.sourceCells && row.functional.nativeDoorPairs && row.functional.stockEntryVerified);
  const [commerceBytes, suppliesBytes, installedBytes, doorBytes] = await Promise.all([
    read(day11 + 'v539-redwash-stock-browser.json'), read(day11 + 'v539-redwash-stock-supply-browser.json'),
    read(day13 + 'ordinary-copperfold-installed-registration.json.gz').then(gunzipSync),
    read(day13 + 'ordinary-desert-redwash-doorway.json'),
  ]);
  const commerce = JSON.parse(commerceBytes), supplies = JSON.parse(suppliesBytes), installed = JSON.parse(installedBytes);
  const door = JSON.parse(doorBytes);
  assert.deepEqual([commerce.trade.wallet, commerce.trade.funds, commerce.trade.stock], [960, 1040, 8]);
  assert.equal(commerce.trade.exactOfflineRecovery, true);
  assert.equal(commerce.trade.neighborRefused, true);
  assert.equal(supplies.trade.supply.exactOfflineRecovery, true);
  assert.equal(JSON.parse(supplies.trade.supply.receipt.outcome).merchantId, canonicalId);
  for (const trade of commerce.trade.committed) assert.equal(JSON.parse(trade.outcome).merchantId, canonicalId);
  const placements = mounted.map(({ scope, plotById, homes: _homes, workplaces: _workplaces, ...stages }) => {
    const plot = plotById.get(canonicalId);
    assert.equal(plot.sourceVersion, row.sourceVersion);
    assert.equal(plot.turns, row.turns);
    return { scope, origin: plot.origin, turns: plot.turns, ...stages };
  });
  const witness = placements.find(item => item.scope.site === door.scope.site);
  assert.deepEqual(witness.scope, door.scope);
  assert.ok(door.forward.ok && door.reverse.ok && door.nativeWorldUnchanged);
  assert.equal(sha(JSON.stringify(door.route)), door.routeSha256);
  const [x, y, z] = tradePlacementTransform({ extents: { x: 31, z: 28 } }, witness)([10, 2, 7]);
  assert.deepEqual(door.route.at(-1), [x + .5, y, z + .5]);
  assert.equal(installed.liveVillage.site.site, witness.scope.site);
  assert.equal(installed.receipts.placement, witness.placementSha256);
  assert.equal(installed.receipts.paving, witness.pavingSha256);
  assert.ok(installed.liveVillage.citizens.includes('citizen:redwash:' + witness.scope.site.slice('civ:surface-v1:'.length) + ':merchant'));
  candidates.push(candidate);
  evidence.push({ canonicalId, sourceVersion: row.sourceVersion, name: row.title, orientation: row.turns,
    structural: row.structural, functional: row.functional, visual: { ...row.visual, scope: review.scope },
    placements, nativePublicCounter: [x, y, z], nativeDoorway: ref(doorBytes),
    exactInstalledRegistration: ref(installedBytes), originalBuySell: ref(commerceBytes), originalSupply: ref(suppliesBytes) });
}

for (const { sourceVersion } of candidates) geometry[sourceVersion] = 'seed27051-desert-village';
if (includeWorkplaces) {
  const [installedBytes, nativeBytes, visualBytes] = await Promise.all([
    readFile(installedWorkplacesPath),
    read('docs/developer-checkpoints/evidence/2026-12-05/v362-seed42-supplemental-native.json'),
    read(day10 + 'v389-seed42-current-entrances/manifest.json'),
  ]);
  const installed = JSON.parse(installedBytes), native = JSON.parse(nativeBytes), visual = JSON.parse(visualBytes);
  const { site } = installed.liveVillage;
  const fresh = mounted.find(({ scope }) => scope.site === site.site);
  assert.deepEqual(site, fresh.scope);
  assert.deepEqual(installed.errors, []);
  assert.ok(installed.offline && installed.cold.exactReceipts && installed.cold.exactLedger && installed.cold.restoredCitizens >= 11);
  assert.equal(installed.receipts.placement, fresh.placementSha256);
  assert.equal(installed.receipts.paving, fresh.pavingSha256);
  assert.equal(installed.mapDiscovery.mapId, settlementLandmarkId(site.site));
  assert.equal(native.builderHead, review.builderHead);
  assert.deepEqual([visual.placementSha256, visual.pavedStageSha256], [native.placementSha256, native.pavedStageSha256]);
  assert.equal(installed.barn.inventory.stock['artifice:material:threshed-grain'], 1);
  assert.equal(installed.barn.account.wallet, installed.merchant ? 840 : 880);
  assert.equal(installed.barn.grain.merchantId, 'r1:farm-barn:desert:medium:001');
  assert.ok(installed.barn.grain.cycle > 0 && installed.barn.grain.cycle <= installed.barn.worker.completedCycles);
  assert.equal(installed.bath.bathMapId, settlementLandmarkId(site.site, 'saffron-court-bathhouse'));

  for (const { canonicalId, producer, field, actor, staffed, nativeRoute, expectedPlacements } of [
    { canonicalId: 'r1:farm-barn:desert:medium:001', producer: 'negative1247-v55-western-desert-town',
      field: 'barnStops', actor: installed.barn.worker, staffed: 'attend-cart-receiving',
      nativeRoute: 'ordinary-copperfold-saltwind-public-route.json.gz', expectedPlacements: 2 },
    { canonicalId: 'r1:bathhouse:desert:medium:001', producer: 'negative1247-v55-eastern-desert-town',
      field: 'bathStops', actor: installed.bath.attendant, staffed: 'attend-warm-room',
      nativeRoute: 'ordinary-copperfold-saltwind-to-saffron.json.gz', expectedPlacements: 1 },
  ]) {
    const asset = 'assets/civilization/' + producer + '/';
    const { review: producerReview } = await import(new URL(asset + 'review.mjs', root));
    const [producerIndexBytes, packetBytes, routeBytes] = await Promise.all([
      read(asset + 'catalog.json.gz').then(gunzipSync), read(asset + 'approvals.json.gz').then(gunzipSync),
      read(day13 + nativeRoute).then(gunzipSync),
    ]);
    assert.deepEqual([producerIndexBytes.length, sha(producerIndexBytes), packetBytes.length, sha(packetBytes)],
      [producerReview.indexBytes, producerReview.indexSha256, producerReview.approvalBytes, producerReview.approvalSha256]);
    const producerIndex = JSON.parse(producerIndexBytes), packet = JSON.parse(packetBytes), route = JSON.parse(routeBytes);
    assert.deepEqual([producerIndex.geometry.builderHead, producerIndex.geometry.builderTree, packet.builderHead],
      [review.builderHead, index.geometry.builderTree, review.builderHead]);
    assert.deepEqual(packet.scope, producerReview.scope);
    assert.deepEqual(producerIndex.ledger, index.ledger);
    const candidate = packet.admissions.find(row => row.canonicalId === canonicalId);
    const source = producerIndex.sources.find(row => row.canonicalId === canonicalId);
    const record = producerIndex.geometry.records.find(row => row.canonicalId === canonicalId);
    const structural = native.originalApproachesAndWalkableCells.find(row => row.canonicalId === canonicalId);
    const capture = visual.captures.find(row => row.canonicalId === canonicalId);
    assert.deepEqual([candidate.sourceVersion, source.version, record.version, structural.sourceVersion, capture.sourceVersion],
      Array(5).fill(candidate.sourceVersion));
    assert.equal(record.sourceBlob, structural.sourceBlob);
    assert.equal(sha(await read(day10 + 'v389-seed42-current-entrances/' + capture.file)), capture.sha256);
    assert.ok(structural.native.walkableCellsChecked > 0 && structural.native.exteriorWalk.frames > 0);
    assert.ok(capture.enteredWithStockControls && capture.render.glError === 0 && !capture.render.contextLost);
    assert.ok(actor.actor.grounded && actor.intent === staffed && installed.liveVillage.citizens.includes(actor.id));
    assert.deepEqual(route.scope, fresh.scope);
    assert.deepEqual(route.stages, { placement: fresh.placementSha256, paving: fresh.pavingSha256 });
    assert.equal(sha(JSON.stringify(route.route)), route.routeSha256);
    assert.ok(route.forward.ok && route.reverse.ok && route.terrainAndPack2Exact);
    const placements = mounted.flatMap(({ scope, plotById, workplaces, homes: _homes, ...stages }) => {
      const plot = plotById.get(canonicalId);
      if (!plot) return [];
      const workplace = workplaces.find(({ contract }) => contract.canonicalId === canonicalId);
      assert.equal(plot.sourceVersion, candidate.sourceVersion);
      assert.equal(plot.turns, structural.turns);
      assert.ok(workplace);
      return [{ scope, origin: plot.origin, turns: plot.turns, ...stages, publicCell: workplace.publicCell, workRoute: workplace.route }];
    });
    assert.equal(placements.length, expectedPlacements);
    const witness = placements.find(item => item.scope.site === fresh.scope.site);
    assert.deepEqual(route.goal, witness.publicCell);
    const [x, feet, z] = witness.publicCell;
    assert.deepEqual(installed[field].at(-1).point, [x + .5, feet, z + .5]);
    assert.ok(installed[field].every(stop => stop.reached.onGround && !stop.reached.creative));
    evidence.push({ canonicalId, sourceVersion: candidate.sourceVersion, orientation: structural.turns,
      structural: { ...structural.native, source: ref(nativeBytes) }, visual: { ...capture, scope: native.scope },
      placements, sourceBlob: structural.sourceBlob, scopedPredecessor: ref(packetBytes), nativePublicRoute: ref(routeBytes),
      installedWork: { actor: actor.id, intent: actor.intent, report: ref(installedBytes) } });
    candidates.push(candidate);
    geometry[candidate.sourceVersion] = producer;
    index.sources.push(source);
    index.geometry.records.push(record);
  }
}

if (includeMediumHomes) {
  const producer = 'negative1247-v55-western-desert-town';
  const asset = 'assets/civilization/' + producer + '/';
  const producerReview = (await import(new URL(asset + 'review.mjs', root))).review;
  const sourceVisual = day10 + 'v412-duneflute/';
  const comparison = day13 + 'ordinary-desert-six-building-';
  const [producerIndexBytes, producerPacketBytes, visualBytes, originalNativeBytes, originalInstalledBytes, expansionBytes] =
    await Promise.all([read(asset + 'catalog.json.gz').then(gunzipSync), read(asset + 'approvals.json.gz').then(gunzipSync),
      read(sourceVisual + 'intake.json'), read('docs/developer-checkpoints/evidence/2026-12-12/v917-western-desert-town-native.json'),
      read('docs/developer-checkpoints/evidence/2026-12-12/v917-western-desert-town-stock.json'),
      read(comparison + 'native-housing.json.gz').then(gunzipSync)]);
  assert.deepEqual([producerIndexBytes.length, sha(producerIndexBytes), producerPacketBytes.length, sha(producerPacketBytes)],
    [producerReview.indexBytes, producerReview.indexSha256, producerReview.approvalBytes, producerReview.approvalSha256]);
  const producerIndex = JSON.parse(producerIndexBytes), producerPacket = JSON.parse(producerPacketBytes);
  assert.deepEqual([producerIndex.geometry.builderHead, producerIndex.geometry.builderTree, producerPacket.scope],
    [review.builderHead, index.geometry.builderTree, producerReview.scope]);
  const originalNative = JSON.parse(originalNativeBytes), originalInstalled = JSON.parse(originalInstalledBytes);
  for (const source of [originalNative, originalInstalled]) {
    assert.deepEqual([source.scope, source.placementSha256, source.pavedStageSha256],
      [producerReview.scope, producerReview.placementSha256, producerReview.pavedStageSha256]);
  }
  assert.equal(originalInstalled.pass, true);
  assert.equal(originalInstalled.exactColdOrdinarySave, true);
  assert.equal(originalInstalled.residents.exactColdWorkday, true);
  assert.deepEqual(originalInstalled.errors, []);
  const visuals = JSON.parse(visualBytes);
  const expansion = JSON.parse(expansionBytes);
  assert.deepEqual([expansion.builderHead, expansion.builderTree, expansion.originalBuildingCount],
    [review.builderHead, index.geometry.builderTree, 6]);
  assert.deepEqual(expansion.diagnosticHousingCandidates, expandedDesertVillageHouseIds);
  const expandedHomes = [];
  for (const [sequence, kind] of ['bathhouse', 'inn'].entries()) {
    const { placement, paving } = JSON.parse(gunzipSync(await read(comparison + kind + '-stages.json.gz')));
    const scope = villagePlacementStageScope(placement), expected = expansion.rows[sequence];
    assert.deepEqual([scope.site, scope.seed, scope.generator, sha(placement), sha(paving)],
      [expected.site.id, expected.seed, expected.generator, expected.placementSha256, expected.pavingSha256]);
    assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
    const { stage } = openVillagePlacementStage(paving, scope);
    assert.equal(stage.plots.length, 6);
    const storage = storageForVillageImage(scope.seed, stage.staged);
    const reopened = openM2World(storage, planM2WorldChoice(String(scope.seed)));
    assert.equal(reopened.source, 'primary');
    mountSettlementConstruction(reopened.world, storage, { includePack3: Object.hasOwn(stage.staged, 'pack3') });
    const homes = inspectOrdinaryDesertVillageHomes(reopened.world, scope.site, stage.plots, ordinaryDesertVillageHomeTemplates);
    assert.equal(homes.length, 8);
    expandedHomes.push({ scope, homes, plots: stage.plots, pavingCells: stage.road.length,
      placementSha256: sha(placement), pavingSha256: sha(paving) });
  }
  assert.equal(new Set(expandedHomes.map(row => row.scope.site)).size, 2);
  for (const canonicalId of expansion.diagnosticHousingCandidates) {
    const candidate = producerPacket.admissions.find(row => row.canonicalId === canonicalId);
    const { sourceVersion } = candidate;
    const visual = visuals.buildings.find(row => row.canonicalId === canonicalId);
    const capture = await read(sourceVisual + 'entrances/' + visual.stockVisual.file);
    assert.equal(sha(capture), visual.stockVisual.sha256);
    assert.equal(visual.sourceVersion, sourceVersion);
    assert.ok(visual.structural.sourceCells > 0 && visual.structural.nativeStandingCells > 0 &&
      visual.functional.nativeDoorPairs > 0 && visual.functional.stockEntryVerified === true);
    const originalPlot = producerReview.selection.find(row => row.canonicalId === canonicalId);
    assert.deepEqual([originalPlot.sourceVersion, originalPlot.turns], [sourceVersion, visual.turns]);
    assert.ok(candidate.placement.orientations.includes(visual.turns));
    const originalRooms = originalNative.residents.filter(home => home.house === canonicalId);
    assert.equal(originalRooms.length, 3);
    for (const room of originalRooms) {
      assert.deepEqual([room.sourceVersion, room.turns, room.origin], [sourceVersion, visual.turns, originalPlot.origin]);
      assert.ok(room.outward.ok && room.returnPath.ok && originalInstalled.residents.ids.includes(room.id));
    }
    const placements = expandedHomes.map(({ homes, plots, ...stages }) => {
      const plot = plots.find(row => row.canonicalId === canonicalId);
      assert.deepEqual([plot.sourceVersion, plot.turns], [sourceVersion, visual.turns]);
      const rooms = homes.filter(home => home.house === canonicalId).map(home => ({ room: home.room,
        bed: home.bed, bedVariant: home.bedVariant, bedRotation: home.bedRotation, bidirectionalPositions: home.route.length }));
      assert.deepEqual(rooms.map(room => room.room).sort(), originalRooms.map(room => room.room).sort());
      return { ...stages, origin: plot.origin, turns: plot.turns, rooms };
    });
    const source = producerIndex.sources.find(row => row.canonicalId === canonicalId);
    const record = producerIndex.geometry.records.find(row => row.canonicalId === canonicalId);
    assert.deepEqual([source.version, record.version], [sourceVersion, sourceVersion]);
    candidates.push(candidate);
    geometry[sourceVersion] = producer;
    index.sources.push(source);
    index.geometry.records.push(record);
    evidence.push({ canonicalId, sourceVersion, name: visual.title, orientation: visual.turns, residentCapacity: 3,
      structural: { ...visual.structural, source: ref(visualBytes, canonicalId) }, functional: visual.functional,
      visual: { ...visual.stockVisual, scope: visuals.scope }, placements, placementEvidence: ref(expansionBytes, canonicalId),
      originalRoomRoutes: ref(originalNativeBytes, canonicalId), originalInstalledResidents: ref(originalInstalledBytes, canonicalId),
      installedResidents: originalRooms.map(room => room.id) });
  }
}

const decision = Buffer.from(JSON.stringify({ schema: includeRedwash ? 'mythwrought.production-desert-village-decision.v1' :
  'mythwrought.production-desert-homes-decision.v1',
  authority: '2026-12-13 permanent Civilization production acceleration directive',
  builderHead: review.builderHead, builderTree: index.geometry.builderTree, geography: 'desert', settlements: ['village'],
  originalReviews: { intake: ref(intakeBytes), scopedApproval: ref(reviewBytes), installedResidents: ref(residentBytes) },
  buildings: evidence }, null, 2) + '\n');
const indexBytes = Buffer.from(JSON.stringify(index));
const admissions = evidence.map(row => {
  const candidate = candidates.find(entry => entry.canonicalId === row.canonicalId);
  return { ...candidate, placement: { ...candidate.placement, orientations: [row.orientation] },
    settlements: ['village'], ...(row.residentCapacity === undefined ? {} : { residentCapacity: row.residentCapacity }), receipts: {
      structural: row.structural.source ?? ref(intakeBytes, row.canonicalId), functional: ref(decision, row.canonicalId),
      visual: 'sha256:' + row.visual.sha256, placement: row.placementEvidence ?? ref(cohortBytes, row.canonicalId),
      approval: ref(decision, row.canonicalId),
    } };
});
const approvals = Buffer.from(JSON.stringify({ schema: 'mythwrought.production-building-approvals.v1',
  builderHead: review.builderHead, indexSha256: sha(indexBytes), admissions }));
const pins = { expectedBuilderHead: review.builderHead, expectedIndexBytes: indexBytes.length,
  expectedIndexSha256: sha(indexBytes), expectedApprovalBytes: approvals.length, expectedApprovalSha256: sha(approvals),
  geometry };
let geometryReads = 0;
const verified = await openProductionBoundedSettlementCatalog('http://localhost/ordinary-desert-production/', { ...pins,
  createBuildingCatalog, async fetchGeometry(url) {
    const name = url.pathname.split('/').at(-1);
    if (name === 'catalog.json') return new Response(indexBytes);
    if (name === 'production-approvals.json') return new Response(approvals);
    geometryReads++;
    const producer = geometry[name.slice(0, -5)];
    assert.ok(producer);
    return new Response(gunzipSync(await read('assets/civilization/' + producer + '/' + name + '.gz')));
  },
});
assert.equal(geometryReads, 0);
assert.equal(verified.qualifiedVersions, includeMediumHomes ? 9 : includeWorkplaces ? 7 : includeRedwash ? 5 : 4);
assert.equal(verified.catalog.query({}).length, 3030);
assert.equal(verified.catalog.query({ biome: 'desert', settlement: 'village' }).length, verified.qualifiedVersions);
for (const admission of admissions) {
  const building = await verified.catalog.inspectPlacementSource(admission.canonicalId, admission.sourceVersion);
  assert.ok(building?.blueprint);
  assert.equal(verified.residentCapacity(building.entry), admission.residentCapacity ?? 0);
}
assert.equal(geometryReads, verified.qualifiedVersions);
await mkdir(directory);
await Promise.all([
  writeFile(resolve(directory, 'catalog.json.gz'), gzipSync(indexBytes), { flag: 'wx' }),
  writeFile(resolve(directory, 'production-approvals.json.gz'), gzipSync(approvals), { flag: 'wx' }),
  writeFile(resolve(directory, 'catalog-pins.mjs'), 'export const pins = ' + JSON.stringify(pins, null, 2) + ';\n', { flag: 'wx' }),
  writeFile(evidencePath, decision, { flag: 'wx' }),
]);
console.log(JSON.stringify({ qualifiedVersions: verified.qualifiedVersions, originalDesigns: 3030, geometryReads, ...pins }));
