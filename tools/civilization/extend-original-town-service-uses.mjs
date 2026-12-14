import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { openProductionBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { cinnabarProduceWorkday } from '../../src/civilization/original-cinnabar-produce.mjs';
import { representedSettlementFunctions } from '../../src/civilization/settlement-catalog-offer.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { review as westernTown } from '../../assets/civilization/negative1247-v55-western-desert-town/review.mjs';
import { review as desertCity } from '../../assets/civilization/seed32231-v55-desert-city/review.mjs';
import { openOriginalServiceProduction } from './write-original-service-production.mjs';

const [production, output, ...extra] = process.argv.slice(2);
const westernHousing = extra[0] === '--western-housing';
const villageHousing = extra[0] === '--village-housing';
const cityMarket = extra[0] === '--city-cinnabar';
const cityHousing = extra[0] === '--city-housing';
const city = cityMarket || cityHousing;
assert.ok(production && output && extra.length === Number(westernHousing || villageHousing || city),
  'Pass the pinned production catalog, a new output directory and optionally the housing or City market evidence family');
const began = performance.now();
const builderHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const builderTree = '37724a4ae58188243c8482dc97f36ba1cdc39b37';
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-13/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
const scopes = new Map([
  ['ordinary-siltarch-lodging-production-decision.json', 'lodging'],
  ['ordinary-four-original-inns-production-decisions.json', 'lodging'],
  ['ordinary-desert-production-nine-versions.json', 'specialized-trade'],
]);
const sources = new Map(catalog.sources.map(source => [source.canonicalId, source]));
const admissions = new Map(packet.admissions.map(admission => [admission.canonicalId, admission]));
const checked = [];
for (const [file, role] of westernHousing || villageHousing || city ? [] : scopes) {
  const bytes = await readFile(new URL(file, evidence));
  const proof = JSON.parse(bytes);
  assert.deepEqual([proof.builderHead, proof.builderTree], [builderHead, builderTree]);
  const originals = role === 'lodging' ? proof.entries : proof.buildings.filter(row => row.canonicalId === 'r2:butcher:desert:small:01');
  const scope = role === 'lodging' ? 'staffed paid lodging' : 'original Redwash commerce and replenishment';
  for (const original of originals) {
    const { canonicalId, sourceVersion, turns = original.orientation } = original;
    const source = sources.get(canonicalId), admission = admissions.get(canonicalId);
    const previous = 'sha256:' + sha(bytes) + '#' + canonicalId;
    assert.deepEqual([source.version, admission.sourceVersion, admission.placement.sourceVersion, admission.receipts.approval],
      [sourceVersion, sourceVersion, sourceVersion, previous]);
    assert.deepEqual(admission.settlements, ['village']);
    assert.deepEqual(admission.placement.orientations, [turns]);
    const placement = sha(JSON.stringify(admission.placement));
    if (role === 'lodging') {
      assert.equal(original.role, scope);
      assert.equal(original.placementContractSha256, placement);
      assert.ok(original.guestRooms >= 2 && original.functional && original.native);
      assert.deepEqual([admission.receipts.structural, admission.receipts.functional], [original.native, original.functional]);
    } else {
      assert.ok(original.originalBuySell && original.originalSupply && original.nativeDoorway && original.placements.length >= 2);
    }
    checked.push({ canonicalId, sourceVersion, role, scope, turns, previousApproval: previous, placementContractSha256: placement,
      classes: ['village', 'town'], retainedEvidence: { ...admission.receipts } });
  }
}
if (westernHousing) {
  const [prior, native, installed] = await Promise.all([
    readFile(new URL('ordinary-desert-production-nine-versions.json', evidence)),
    readFile(new URL('../2026-12-12/v917-western-desert-town-native.json', evidence)),
    readFile(new URL('../2026-12-12/v917-western-desert-town-stock.json', evidence)),
  ]);
  const qualification = JSON.parse(prior), routes = JSON.parse(native), runtime = JSON.parse(installed);
  assert.deepEqual([qualification.builderHead, qualification.builderTree, routes.builderHead, westernTown.builderHead],
    [builderHead, builderTree, builderHead, builderHead]);
  assert.equal(settlementClassForSite(westernTown.scope.site), 'town');
  for (const { scope, placementSha256, pavedStageSha256 } of [routes, runtime])
    assert.deepEqual([scope, placementSha256, pavedStageSha256],
      [westernTown.scope, westernTown.placementSha256, westernTown.pavedStageSha256]);
  assert.ok(runtime.pass && runtime.exactColdOrdinarySave && runtime.residents.exactColdWorkday &&
    runtime.residents.restored.restored === true && runtime.residents.restored.actor.grounded);
  assert.deepEqual(runtime.errors, []);
  for (const plot of westernTown.selection) {
    const { canonicalId, sourceVersion, origin, turns } = plot;
    const admission = admissions.get(canonicalId);
    if (!canonicalId.startsWith('r1:house:') || admission?.settlements?.includes('town')) continue;
    const original = qualification.buildings.find(row => row.canonicalId === canonicalId);
    const homes = routes.residents.filter(row => row.house === canonicalId);
    const previous = 'sha256:' + sha(prior) + '#' + canonicalId;
    assert.deepEqual([sources.get(canonicalId).version, original.sourceVersion, admission.sourceVersion, admission.receipts.approval],
      [sourceVersion, sourceVersion, sourceVersion, previous]);
    assert.deepEqual(admission.settlements, ['village']);
    assert.deepEqual(admission.placement.orientations, [turns]);
    assert.equal(homes.length, admission.residentCapacity);
    assert.equal(new Set(homes.map(home => home.room)).size, homes.length);
    assert.ok(homes.length > 0 && homes.every(home => home.sourceVersion === sourceVersion && home.turns === turns &&
      home.origin.every((value, axis) => value === origin[axis]) && home.bedVariant && home.outward.ok && home.returnPath.ok &&
      home.outward.grounded && home.returnPath.grounded && runtime.residents.ids.includes(home.id)));
    checked.push({ canonicalId, sourceVersion, role: 'housing', scope: 'original Town residences', turns, rooms: homes.length,
      previousApproval: previous, placementContractSha256: sha(JSON.stringify(admission.placement)), classes: ['village', 'town'],
      nativeTownRoutes: 'sha256:' + sha(native), installedTownResidents: 'sha256:' + sha(installed), retainedEvidence: { ...admission.receipts } });
  }
}
if (villageHousing) {
  const [prior, representative, native, installed] = await Promise.all([
    readFile(new URL('ordinary-desert-production-nine-versions.json', evidence)),
    readFile(new URL('../2026-12-14/original-western-desert-town-housing-v1066-decision.json', evidence)),
    readFile(new URL('../2026-12-12/v917-western-desert-town-native.json', evidence)),
    readFile(new URL('../2026-12-12/v917-western-desert-town-stock.json', evidence)),
  ]);
  const qualification = JSON.parse(prior), shared = JSON.parse(representative), routes = JSON.parse(native), runtime = JSON.parse(installed);
  for (const proof of [qualification, shared]) assert.deepEqual([proof.builderHead, proof.builderTree], [builderHead, builderTree]);
  assert.equal(routes.builderHead, builderHead);
  assert.equal(settlementClassForSite(routes.scope.site), 'town');
  assert.ok(runtime.pass && runtime.exactColdOrdinarySave && runtime.residents.exactColdWorkday && runtime.residents.restored.actor.grounded);
  assert.deepEqual(runtime.errors, []);
  const witnessedTown = shared.entries.find(row => row.canonicalId.startsWith('r1:house:desert:small:') && row.rooms === 2);
  assert.ok(witnessedTown && witnessedTown.classes.includes('town'));
  assert.deepEqual([witnessedTown.nativeTownRoutes, witnessedTown.installedTownResidents], ['sha256:' + sha(native), 'sha256:' + sha(installed)]);
  for (const { canonicalId, sourceVersion, orientation: turns, residentCapacity: beds, functional, installedResidents, placements,
    structural, visual } of qualification.buildings) {
    const admission = admissions.get(canonicalId);
    if (!canonicalId.startsWith('r1:house:desert:small:') || admission?.settlements?.includes('town')) continue;
    const previous = 'sha256:' + sha(prior) + '#' + canonicalId;
    assert.deepEqual([sources.get(canonicalId).version, admission.sourceVersion, admission.receipts.approval, admission.residentCapacity],
      [sourceVersion, sourceVersion, previous, beds]);
    assert.deepEqual(admission.settlements, ['village']);
    assert.deepEqual(admission.placement.orientations, [turns]);
    assert.ok(beds === witnessedTown.rooms && installedResidents.length === beds && new Set(installedResidents).size === beds &&
      structural.sourceCells > 0 && structural.nativeStandingCells > 0 && functional.nativeDoorPairs > 0 && functional.stockEntryVerified && visual.sha256);
    assert.ok(new Set(placements.map(row => row.scope.seed)).size >= 2 && placements.every(row => row.turns === turns &&
      row.placementSha256 && row.pavingSha256 && row.pavingCells > 0 && row.rooms.length === beds &&
      row.rooms.every(room => room.bedVariant && room.bidirectionalPositions > 1 &&
        installedResidents.some(id => id.endsWith('-' + room.room)))));
    checked.push({ canonicalId, sourceVersion, role: 'housing', scope: 'original small Desert residences', turns, rooms: beds,
      previousApproval: previous, placementContractSha256: sha(JSON.stringify(admission.placement)), classes: ['village', 'town'],
      versionScopedPlacements: placements, installedResidents, retainedEvidence: { ...admission.receipts },
      sharedTownHousing: 'sha256:' + sha(representative) + '#' + witnessedTown.canonicalId });
  }
}
if (cityMarket) {
  const read = file => readFile(new URL('../2026-12-14/' + file, evidence));
  const [prior, installed, ...terrain] = await Promise.all([
    read('original-cinnabar-production-v1060-decision.json'), read('original-cinnabar-produce-v1056-installed.json'),
    read('original-cinnabar-city-v1070-native.json'), read('original-desert-city-markets-v1082-native.json'),
  ]);
  const { canonicalId, sourceVersion, stall, turns, route, fixtures } = cinnabarProduceWorkday;
  const admission = admissions.get(canonicalId);
  const qualification = JSON.parse(prior);
  assert.deepEqual([qualification.builderHead, qualification.builderTree], [builderHead, builderTree]);
  const originalMarket = qualification.entries.find(entry => entry.canonicalId === canonicalId);
  const previousApproval = 'sha256:' + sha(prior) + '#' + canonicalId;
  assert.deepEqual([sources.get(canonicalId).version, admission.sourceVersion, admission.receipts.approval],
    [sourceVersion, sourceVersion, previousApproval]);
  assert.deepEqual([admission.settlements, admission.placement.orientations], [['town'], [turns]]);
  const runtime = JSON.parse(installed), { produce } = runtime;
  assert.deepEqual([originalMarket.sourceVersion, originalMarket.turns, originalMarket.functional, originalMarket.installedStage],
    [sourceVersion, turns, 'sha256:' + sha(installed) + '#' + canonicalId, runtime.placementSha256]);
  assert.equal(originalMarket.placementContractSha256, sha(JSON.stringify(admission.placement)));
  assert.ok(runtime.pass && runtime.browserAppliedNativeCohort && runtime.exactColdOrdinarySave &&
    produce.exactColdCommerce && produce.neighborRefused && produce.vendor.actor.grounded && produce.vendor.completedCycles > 0);
  assert.deepEqual(runtime.errors, []);
  const delivery = JSON.parse(produce.delivery.outcome);
  assert.deepEqual([produce.stall.binding.terms.placementVersion, produce.stall.binding.terms.originalStall.name,
    delivery.merchantId, delivery.itemId], [sourceVersion, stall, produce.stall.binding.terms.merchantId, 'artifice:material:threshed-grain']);
  assert.ok(delivery.cycle > 0 && delivery.quantity > 0 && produce.inventory[delivery.itemId] === 1);
  const placements = terrain.flatMap(bytes => {
    const proof = JSON.parse(bytes);
    assert.deepEqual([proof.builderHead, proof.builderTree, proof.classification, proof.biome], [builderHead, builderTree, 'city', 'desert']);
    return proof.rows.map(({ site, results }) => {
      const original = results.find(result => result.canonicalId === canonicalId);
      assert.equal(settlementClassForSite(site.id), 'city');
      assert.equal(original.sourceVersion, sourceVersion);
      const witness = original.tested.find(candidate => candidate.turns === turns);
      assert.ok(witness?.circulation.reachedPositions > 0 && witness.approach.length > 1);
      assert.deepEqual([witness.produce.visitor.name, witness.produce.localRoute, witness.produce.fixtures], [stall, route, fixtures]);
      assert.ok(witness.produce.verifiedMovementTicks.length === 2 && witness.produce.verifiedMovementTicks.every(ticks => ticks > 0));
      return { seed: proof.seed, site: site.id, generator: proof.generator, origin: witness.origin,
        stageSha256: witness.stageSha256, evidence: 'sha256:' + sha(bytes) };
    });
  });
  assert.ok(new Set(placements.map(({ seed }) => seed)).size >= 2);
  checked.push({ canonicalId, sourceVersion, role: 'market', scope: 'original staffed produce stall on verified City terrain', turns,
    previousApproval, placementContractSha256: sha(JSON.stringify(admission.placement)), classes: ['town', 'city'],
    versionScopedPlacements: placements, installedMarket: 'sha256:' + sha(installed), retainedEvidence: { ...admission.receipts } });
}
if (cityHousing) {
  const [native, installed, ...terrain] = await Promise.all([
    '../2026-12-12/v552-desert-city-native-residents.json', '../2026-12-12/v552-desert-city-stock-residents.json',
    '../2026-12-14/original-desert-city-housing-v1096-first-native.json',
    '../2026-12-14/original-desert-city-housing-v1096-second-native.json',
  ].map(file => readFile(new URL(file, evidence))));
  const reviewed = JSON.parse(native), runtime = JSON.parse(installed);
  assert.equal(settlementClassForSite(desertCity.scope.site), 'city');
  for (const { scope, placementSha256, pavedStageSha256 } of [reviewed, runtime])
    assert.deepEqual([scope, placementSha256, pavedStageSha256],
      [desertCity.scope, desertCity.placementSha256, desertCity.pavedStageSha256]);
  assert.ok(runtime.pass && runtime.exactColdOrdinarySave && runtime.residents.exactColdWorkday &&
    runtime.residents.registered === reviewed.logicalPopulation && runtime.residents.restored.actor.grounded);
  assert.deepEqual(runtime.errors, []);
  for (const canonicalId of ['r1:house:desert:medium:011', 'r1:house:desert:medium:018']) {
    const admission = admissions.get(canonicalId);
    const { sourceVersion, origin, turns } = desertCity.selection.find(plot => plot.canonicalId === canonicalId);
    assert.equal(sources.get(canonicalId).version, sourceVersion);
    assert.equal(admission.sourceVersion, sourceVersion);
    assert.deepEqual([admission.settlements, admission.placement.orientations], [['village', 'town'], [turns]]);
    const rooms = reviewed.homes.filter(home => home.house === canonicalId).sort((a, b) => a.room.localeCompare(b.room));
    assert.equal(rooms.length, admission.residentCapacity);
    assert.equal(new Set(rooms.map(home => home.room)).size, rooms.length);
    assert.ok(rooms.every(home => home.sourceVersion === sourceVersion && home.positions > 1 && home.homeRouteSha256));
    const relativeBeds = (homes, placed) => homes.map(({ room, bed, variant, rotation, positions }) =>
      [room, bed.map((value, axis) => value - placed[axis]), variant, rotation, positions]);
    const places = terrain.flatMap(bytes => {
      const proof = JSON.parse(bytes), { site, seed, generator } = proof;
      assert.deepEqual([proof.builderHead, proof.builderTree, site.biome], [builderHead, builderTree, 'desert']);
      assert.equal(settlementClassForSite(site.id), 'city');
      assert.ok(proof.saveUnchanged && seed !== desertCity.scope.seed);
      const row = proof.results.find(result => result.canonicalId === canonicalId);
      assert.equal(row?.sourceVersion, sourceVersion);
      if (row.state !== 'native-placement') return [];
      const placed = row.accepted;
      assert.equal(placed.turns, turns);
      assert.ok(placed.interiors.exactColdHousing && placed.mountedEntrances.length === 1);
      const placedRooms = placed.interiors.rooms.map(({ room, bed, bedVariant: variant, bedRotation: rotation, routePositions: positions }) =>
        ({ room, bed, variant, rotation, positions })).sort((a, b) => a.room.localeCompare(b.room));
      assert.deepEqual(relativeBeds(placedRooms, placed.origin), relativeBeds(rooms, origin));
      return { seed, site: site.id, generator, origin: placed.origin, stageSha256: placed.stageSha256, evidence: 'sha256:' + sha(bytes) };
    });
    assert.ok(places.length > 0);
    checked.push({ canonicalId, sourceVersion, role: 'housing', scope: 'original three-bedroom City residence', turns, rooms: rooms.length,
      previousApproval: admission.receipts.approval, placementContractSha256: sha(JSON.stringify(admission.placement)),
      classes: ['village', 'town', 'city'], reviewedCity: 'sha256:' + sha(native), installedCity: 'sha256:' + sha(installed),
      versionScopedPlacements: places, retainedEvidence: { ...admission.receipts } });
  }
}
assert.ok(checked.length > 0);
assert.equal(new Set(checked.map(row => row.canonicalId)).size, checked.length);
const additionalUses = city ? { additionalCityUses: checked.length } : { additionalTownUses: checked.length };
const record = JSON.stringify({ schema: 'mythwrought.original-service-eligibility.v1', builderHead, builderTree,
  previousProductionVersions: admissions.size, ...additionalUses, settlementPlacementsApproved: 0,
  entries: checked }, null, 2) + '\n';
const decision = sha(record);
const index = JSON.stringify(catalog);
assert.equal(sha(index), packet.indexSha256);
for (const use of checked) {
  const admission = admissions.get(use.canonicalId);
  admission.settlements = use.classes;
  admission.receipts.approval = 'sha256:' + decision + '#' + use.canonicalId;
}
const approvals = JSON.stringify(packet);
const pins = { expectedBuilderHead: builderHead, expectedIndexBytes: Buffer.byteLength(index), expectedIndexSha256: sha(index),
  expectedApprovalBytes: Buffer.byteLength(approvals), expectedApprovalSha256: sha(approvals), geometry };
let geometryReads = 0;
const opened = await openProductionBoundedSettlementCatalog('http://localhost/ordinary-town-services/', { ...pins, createBuildingCatalog,
  fetchGeometry(url) {
    const file = url.pathname.split('/').at(-1);
    if (file === 'catalog.json') return new Response(index);
    if (file === 'production-approvals.json') return new Response(approvals);
    geometryReads++;
    throw Error('Metadata-only eligibility attempted a geometry read');
  },
});
assert.equal(opened.qualifiedVersions, admissions.size);
assert.equal(opened.catalog.query({}).length, 3030);
for (const use of checked) {
  const entry = opened.catalog.get(use.canonicalId);
  assert.ok((city ? ['medium', 'large'] : ['small', 'medium']).includes(entry.size));
  assert.ok(representedSettlementFunctions(city ? 'city' : 'town', [entry.category]).includes(use.role));
  assert.deepEqual(entry.settlements, use.classes.toSorted());
  assert.equal(entry.biome, use.canonicalId.split(':')[2]);
  assert.deepEqual(entry.placement.surfaceKinds, admissions.get(use.canonicalId).placement.surfaceKinds);
  assert.equal(entry.sourceVersion, use.sourceVersion);
}
await mkdir(output);
await Promise.all([
  writeFile(resolve(output, 'production-approvals.json.gz'), gzipSync(approvals), { flag: 'wx' }),
  writeFile(resolve(output, 'catalog-pins.mjs'), 'export const pins = ' + JSON.stringify(pins, null, 2) + ';\n', { flag: 'wx' }),
  writeFile(resolve(output, 'decision.json'), record, { flag: 'wx' }),
]);
console.log(JSON.stringify({ ...additionalUses, qualifiedVersions: opened.qualifiedVersions,
  geometryReads, decisionSha256: decision, milliseconds: Math.round(performance.now() - began) }));
