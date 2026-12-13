import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { review } from '../../assets/civilization/seed27070-desert-village/review.mjs';
import { desertVillageHomes } from '../../assets/civilization/seed27206-v55-desert-village/residents.mjs';
import { openProductionBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { inspectOrdinaryDesertVillageHomes } from '../../src/civilization/desert-village-residents.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [directory, evidencePath, mode] = process.argv.slice(2);
assert.ok(directory && evidencePath && (mode === undefined || mode === '--include-redwash'),
  'Pass an output directory and a new qualification evidence path. Use --include-redwash for the commercial source.');
const includeRedwash = mode === '--include-redwash';
const root = new URL('../../', import.meta.url);
const day11 = 'docs/developer-checkpoints/evidence/2026-12-11/';
const day13 = 'docs/developer-checkpoints/evidence/2026-12-13/';
const nativeDir = day13 + 'v939-business-civ-ordinary-desert-population-';
const indexDir = 'assets/civilization/seed27070-desert-village/';
const producerDir = 'assets/civilization/seed27051-desert-village/';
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
  const homes = inspectOrdinaryDesertVillageHomes(world, scope.site, stage.plots);
  assert.equal(homes.length, 8);
  mounted.push({ scope, plotById: new Map(stage.plots.map(plot => [plot.canonicalId, plot])), homes,
    pavingCells: stage.road.length, placementSha256: sha(placement), pavingSha256: sha(paving) });
}
assert.equal(new Set(mounted.map(row => row.scope.seed)).size, mounted.length);

const evidence = [], candidates = scoped.admissions.filter(row => row.canonicalId.includes(':house:'));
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
  const placements = mounted.map(({ scope, plotById, homes, ...stages }) => {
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
  const placements = mounted.map(({ scope, plotById, homes: _homes, ...stages }) => {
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
      structural: ref(intakeBytes, row.canonicalId), functional: ref(decision, row.canonicalId),
      visual: 'sha256:' + row.visual.sha256, placement: ref(cohortBytes, row.canonicalId),
      approval: ref(decision, row.canonicalId),
    } };
});
const approvals = Buffer.from(JSON.stringify({ schema: 'mythwrought.production-building-approvals.v1',
  builderHead: review.builderHead, indexSha256: sha(indexBytes), admissions }));
const pins = { expectedBuilderHead: review.builderHead, expectedIndexBytes: indexBytes.length,
  expectedIndexSha256: sha(indexBytes), expectedApprovalBytes: approvals.length, expectedApprovalSha256: sha(approvals) };
let geometryReads = 0;
const verified = await openProductionBoundedSettlementCatalog('http://localhost/ordinary-desert-production/', { ...pins,
  createBuildingCatalog, async fetchGeometry(url) {
    const name = url.pathname.split('/').at(-1);
    if (name === 'catalog.json') return new Response(indexBytes);
    if (name === 'production-approvals.json') return new Response(approvals);
    geometryReads++;
    return new Response(gunzipSync(await read(producerDir + name + '.gz')));
  },
});
assert.equal(geometryReads, 0);
assert.equal(verified.qualifiedVersions, includeRedwash ? 5 : 4);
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
