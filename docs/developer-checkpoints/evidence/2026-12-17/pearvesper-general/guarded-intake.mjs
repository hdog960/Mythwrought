import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const [from, output] = process.argv.slice(2);
const installedPin = 'fc9b9613546d46bbcb67e36e3f6549b53d24f308de8c81759a50e32ca4c4a633';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const read = path => readFile(resolve(from, path));
const open = path => import(pathToFileURL(resolve(path)));
const [
  { openPinnedBuilderSources, authenticatePinnedBlueprint }, { assessOriginalProductionIntake, openProductionQualificationReceipt },
  { openOriginalServiceProduction, writeQualifiedOriginalServiceProduction }, { openVillagePlacementStage, consecutiveVillageRoadStages },
  { verifyOrdinarySettlementLocation }, { nativeJournalDatabases }, { settlementClassForSite },
] = await Promise.all([
  'tools/civilization/pinned-builder-sources.mjs', 'tools/civilization/production-qualification-receipts.mjs',
  'tools/civilization/write-original-service-production.mjs', 'src/civilization/placement-stage.mjs',
  'src/civilization/ordinary-settlement-index.mjs', 'tests/helpers/duplicative-rpg-native-journal-db.mjs',
  'src/civilization/settlement-identity.mjs',
].map(open));

const inputPins = {
  prefab: '897c306e228ee234921300a9680973361a4e48faaf3e26077abca959769ca1ff',
  prefabWitness: '5d2df2335c2ff94489060c3315fde9d763db17ac55584c4346ce519149e845ec',
  witnessSeal: 'f410ed054aa866a4ecc0b7c04031a8d549d3eff90b9448fe846232ca2426e842',
  preexistingApprovals: 'c7ecb5d8e4c723b33180bfb8ee83923a84029672a46fbc6d29f61dda9322579e',
};
const started = performance.now();
const prefabBytes = await read('prefab-receipt.json');
const prefabWitness = await read('prefab-witness.json');
assert.equal(sha(prefabWitness), inputPins.prefabWitness);
const expectedPrefab = JSON.parse(prefabWitness);
const { canonicalId, sourceVersion } = expectedPrefab.subject;
const builder = await openPinnedBuilderSources('/workspace/scratch/mythwrought-frozen-builder');
const productionDir = 'assets/civilization/ordinary-desert-production';
const production = await openOriginalServiceProduction(productionDir, builder);
const prior = production.packet.admissions.map(row => JSON.stringify(row));
assert.equal(prior.length, 211);
assert.ok(!production.packet.admissions.some(row => row.canonicalId === canonicalId));
assert.equal(hash(production.packet), inputPins.preexistingApprovals);
const existingEntries = new Map(production.packet.admissions.map(row => [row.canonicalId, row]));
const source = builder.sources.get(canonicalId);
assert.equal(source.version, sourceVersion);
assert.deepEqual([builder.builderHead, builder.builderTree, source.sourceBlob],
  [expectedPrefab.source.commit, expectedPrefab.source.tree, expectedPrefab.source.blob]);
const historicalDir = 'assets/civilization/seed180-brookmere';
const historical = JSON.parse(gunzipSync(await readFile(historicalDir + '/approvals.json.gz')));
const historicalCatalog = JSON.parse(gunzipSync(await readFile(historicalDir + '/catalog.json.gz')));
const record = historicalCatalog.geometry.records.find(row => row.canonicalId === canonicalId);
assert.ok(record);
const { placement } = historical.admissions.find(row => row.canonicalId === canonicalId);
assert.equal(hash(placement), expectedPrefab.subject.placementContractSha256);
const payload = gunzipSync(await readFile(historicalDir + '/' + sourceVersion + '.json.gz'));
assert.equal(authenticatePinnedBlueprint(JSON.parse(payload), source), expectedPrefab.source.payloadSha256);
for (const [path, pin] of expectedPrefab.closures) assert.equal(sha(await readFile(path)), pin, path);
assert.equal(hash(expectedPrefab.closures), expectedPrefab.subject.prefabDependenciesSha256);
const prefab = await openProductionQualificationReceipt({
  bytes: prefabBytes, expectedSha256: inputPins.prefab, readArtifact: digest => digest === inputPins.prefabWitness ? prefabWitness : null,
  verifyAssertion({ check, reference, receipt, bytes }) {
    const artifact = JSON.parse(bytes);
    return reference.artifactSha256 === inputPins.prefabWitness && artifact.isoClaims.includes(check) &&
      hash(receipt.subject) === hash(expectedPrefab.subject);
  },
});

const inputs = [
  { label: 'copper', seed: 1467945716, region: [1, 1], archivePin: 'cc9266ee0ae4b0f75d7547798a58eec4733b78518b3afd68f8bc7b7c0099ee1d',
    sourcePlacement: '448c812c683cdc74c3a4b927c2ec57b66cea40d4ef2009df0f480b0e570a5327',
    paving: 'e4c1f9156dc37ebc0b77f919c7289d9c41316568ce77e9d93de0e49cf00d55b7', origin: [1078, 7, 1020], installed: true },
  { label: 'umber', seed: 1417612859, region: [-1, -3], archivePin: '8baddff21bea1e6a2c6fcd924fecaf67ed3491293a95e33c318b106fb92d881e',
    sourcePlacement: 'b286f2436dbf90f6e8557aa1a7c341010e728446119c8dad5f91c3c2c21ea6ca',
    paving: '5b3b7fb4ae86a57296a26c7e316bdbbef37b93c36b4365ffe8489c6ee0ef30f9', origin: [-467, 9, -2072], installed: false },
];

async function verifySite(input) {
  const { label, seed, region } = input;
  const [archive, planBytes, routeBytes] = await Promise.all([
    read(label + '-stages.json.gz'), read(label + '-selection.json'), read(label + '-route.json'),
  ]);
  assert.equal(sha(archive), input.archivePin);
  const stored = JSON.parse(gunzipSync(archive));
  const plan = JSON.parse(planBytes);
  const route = JSON.parse(routeBytes);
  const scope = { seed, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:' + [seed, ...region].join(':') };
  assert.deepEqual([stored.scope, plan.scope], [scope, scope]);
  const classification = settlementClassForSite(scope.site);
  assert.equal(classification, 'village');
  assert.deepEqual([sha(stored.placement), sha(stored.paving)], [input.sourcePlacement, input.paving]);
  assert.ok(consecutiveVillageRoadStages(stored.placement, stored.paving, scope));
  const unpaved = openVillagePlacementStage(stored.placement, scope).stage;
  const paved = openVillagePlacementStage(stored.paving, scope).stage;
  assert.ok(plan.naturalSelection && plan.chosen && plan.nativePriorityReservation === false);
  assert.equal(plan.ownerResult, 'placed');
  assert.equal(plan.normalCount, 8);
  assert.equal(unpaved.plots.length, plan.normalCount);
  assert.equal(stored.links.length, unpaved.plots.length - 1);
  assert.equal(plan.archive.sha256, input.archivePin);
  const [plot] = unpaved.plots.filter(row => row.canonicalId === canonicalId);
  assert.deepEqual([plot.sourceVersion, plot.origin, plot.turns], [sourceVersion, input.origin, 2]);
  assert.deepEqual(route.plot, { canonicalId, sourceVersion, origin: input.origin, turns: 2 });
  assert.ok(route.pass && route.forward.ok && route.reverse.ok);
  assert.equal(route.forward.reached, route.waypoints.length);
  assert.equal(route.reverse.reached, route.waypoints.length);
  assert.equal(route.pavers, paved.road.length);
  assert.ok(unpaved.plots.filter(row => row.canonicalId !== canonicalId)
    .every(row => existingEntries.get(row.canonicalId)?.sourceVersion === row.sourceVersion));
  assert.ok(plan.candidatePlotSurveys.some(row => row.canonicalId === canonicalId && row.placed));
  assert.equal(hash(unpaved.before), plan.beforeImageSha256);

  const { indexedDB, databases } = nativeJournalDatabases();
  for (const [database, stores] of stored.journal)
    databases.set(database, new Map(stores.map(([store, entries]) => [store, new Map(entries)])));
  const location = { scope, placementSha256: input.sourcePlacement, pavedStageSha256: input.paving };
  const current = value => hash(value) === hash(scope);
  assert.equal(await verifyOrdinarySettlementLocation(indexedDB, location, current), true);
  assert.equal(await verifyOrdinarySettlementLocation(indexedDB, { ...location, pavedStageSha256: input.sourcePlacement }, current), false);
  assert.equal(await verifyOrdinarySettlementLocation(indexedDB, { ...location, scope: { ...scope, seed: seed + 1 } }, current), false);

  const physical = { scope, plot: route.plot, beforeImageSha256: plan.beforeImageSha256, placementSha256: input.sourcePlacement,
    pavingSha256: input.paving, archiveSha256: input.archivePin, selectionSha256: sha(planBytes), routeSha256: sha(routeBytes),
    bearing: { authenticatedOrdinaryPlacement: true, preregistered: true, reservationsOrPriorityOverrides: false },
    road: { signedRoadCells: route.pavers, links: stored.links.length, forward: route.forward, reverse: route.reverse } };
  const physicalBytes = Buffer.from(JSON.stringify(physical, null, 2) + '\n');
  const physicalSha = sha(physicalBytes);
  const artifactTable = new Map([[physicalSha, physicalBytes]]);
  const evidence = Object.fromEntries(['bearing', 'road'].map(assertion => [assertion, { assertion, artifactSha256: physicalSha }]));
  let installed;
  if (input.installed) {
    const artifact = await read('installed.json');
    assert.equal(sha(artifact), installedPin);
    installed = JSON.parse(artifact);
    assert.deepEqual(installed.scope, scope);
    assert.deepEqual(installed.original, route.plot);
    assert.deepEqual(installed.receipts, [input.sourcePlacement, input.paving]);
    assert.equal(installed.archiveSha256, input.archivePin);
    assert.equal(installed.routeNative, sha(routeBytes));
    assert.equal(installed.seal, inputPins.witnessSeal);
    assert.ok(installed.healthy && installed.errors.length === 0);
    assert.equal(installed.launches, 2);
    assert.equal(installed.saved.revision, 4);
    assert.match(installed.discovery, /^Pearvesper Orchard Door Shrine · /);
    assert.equal(installed.cold.origin, 'ECONNREFUSED');
    assert.notEqual(installed.cold.timeOrigin, installed.saved.timeOrigin);
    assert.equal(installed.cold.religionSha256, installed.saved.religionSha256);
    assert.equal(installed.cold.constructionSha256, installed.saved.constructionSha256);
    for (const view of ['altar','exterior']) assert.equal(sha(await read(view + '.png')), installed[view + 'Sha256']);
    artifactTable.set(installedPin, artifact);
    for (const assertion of ['gameplay', 'settingsSave', 'offlineRecovery'])
      evidence[assertion] = { assertion, artifactSha256: installedPin };
  }
  const reviewedScope = { ...scope, classification, biome: 'temperate', origin: input.origin, turns: 2,
    baselineSha256: physical.beforeImageSha256, runtimeDependenciesSha256: inputPins.witnessSeal,
    placementAuthority: 'ordinary', servicePath: installed ? 'ordinary' : 'unverified',
    placementSha256: input.sourcePlacement, pavingSha256: input.paving };
  const bytes = Buffer.from(JSON.stringify({ schema: 'mythwrought.production-qualification-receipt.v1', kind: 'site',
    subject: prefab.subject, scope: reviewedScope, evidence }, null, 2) + '\n');
  const verified = await openProductionQualificationReceipt({
    bytes, expectedSha256: sha(bytes), readArtifact: digest => artifactTable.get(digest),
    verifyAssertion({ check, receipt, bytes: artifact }) {
      if (hash(receipt.scope) !== hash(reviewedScope) || hash(receipt.subject) !== hash(prefab.subject)) return false;
      if (check === 'bearing') return sha(artifact) === physicalSha && physical.bearing.authenticatedOrdinaryPlacement;
      if (check === 'road') return sha(artifact) === physicalSha && physical.road.forward.ok && physical.road.reverse.ok;
      if (sha(artifact) !== installedPin || !installed) return false;
      if (check === 'gameplay') return installed.route.length > 0 && installed.discovery.startsWith('Pearvesper Orchard Door Shrine');
      if (check === 'settingsSave') return installed.saved.revision === 4;
      return check === 'offlineRecovery' && installed.cold.origin === 'ECONNREFUSED';
    },
  });
  await writeFile(resolve(from, label + '-physical-witness.json'), physicalBytes);
  await writeFile(resolve(from, label + '-site-receipt.json'), bytes);
  return { verified, scope: reviewedScope, installed, route, plan };
}

const results = await Promise.all(inputs.map(verifySite));
const sites = results.map(result => result.verified);
const expectedScopes = results.map(result => result.scope);
const entry = { ...prefab.subject, classes: ['village'], biome: 'temperate', turns: 2, placement };
const claim = { entry, prefab, sites, expectedScopes };
assert.equal(assessOriginalProductionIntake(claim).state, 'ready-for-owner-write');
assert.deepEqual(assessOriginalProductionIntake({ ...claim, sites: sites.slice(0, 1) }).missing,
  [{ classification: 'village', check: 'independent-ordinary-placement', count: 1 }]);
assert.deepEqual(assessOriginalProductionIntake({ ...claim, sites: sites.slice(1) }).missing.map(note => note.check),
  ['independent-ordinary-placement', 'ordinary-installed-gameplay-save-cold']);
assert.throws(() => assessOriginalProductionIntake({ ...claim, expectedScopes: expectedScopes.slice(0, 1) }), /differs from the reviewed/);
assert.equal(assessOriginalProductionIntake({ ...claim, entry: { ...entry, role: 'housing' } }).state, 'needs-prefab-receipt');
assert.equal(assessOriginalProductionIntake({ ...claim, entry: { ...entry, sourceVersion: '0'.repeat(64) } }).state, 'needs-prefab-receipt');

const { catalog, geometry } = production;
assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId));
assert.ok(!catalog.geometry.records.some(row => row.canonicalId === canonicalId));
catalog.sources.push({ ...source, sourceSelection: 'bounded' });
catalog.geometry.records.push(record);
geometry[sourceVersion] = 'seed180-brookmere';
const result = await writeQualifiedOriginalServiceProduction({
  output, ...builder, ...production, expectedApprovalSha256: inputPins.preexistingApprovals,
  reviewedEntries: [claim], payloads: new Map([[sourceVersion, payload]]),
});
const approvalBytes = gunzipSync(await readFile(resolve(output, 'production-approvals.json.gz')));
const after = JSON.parse(approvalBytes).admissions;
assert.equal(result.newlyAdmitted, 1);
assert.equal(result.qualifiedVersions, 212);
assert.deepEqual(after.slice(0, 211).map(row => JSON.stringify(row)), prior);
assert.deepEqual(after.slice(211).map(({ canonicalId, sourceVersion, settlements }) => ({ canonicalId, sourceVersion, settlements })),
  [{ canonicalId, sourceVersion, settlements: ['village'] }]);
const report = {
  before: 211, after: 212, priorRowsRetained: 211, removed: [], added: [{ canonicalId, sourceVersion, classes: ['village'] }],
  authoritativeApprovalSha256Before: inputPins.preexistingApprovals, approvalSha256After: sha(approvalBytes), ...result,
  prefabReceipt: prefab.sha256, ordinarySiteReceipts: sites.map(receipt => receipt.sha256),
  roles: ['verdant-covenant-shrine'], historicalSiteOnlyDelta: 0, strictSettlementDelta: 0,
  witness: { installedReportSha256: installedPin, seal: inputPins.witnessSeal,
    launches: results[0].installed.launches, elapsedMs: results[0].installed.phases.at(-1).ms },
  nativeElapsedMs: results.map(({ plan, route }) => [plan.elapsedMs, route.elapsedMs]),
  verificationElapsedMs: Math.round(performance.now() - started),
};
await writeFile(resolve(from, 'intake-verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
