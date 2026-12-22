import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { forestLumberyardTrade } from '../src/civilization/original-forest-lumberyard.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { recoverReviewedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';
import { forestLumberyardSource as source, receiveForestLumberyardTown } from '../tools/civilization/forest-lumberyard-town.mjs';
import { originalModulePlacement } from '../tools/civilization/original-module-placement.mjs';
import { openProductionQualificationReceipt } from '../tools/civilization/production-qualification-receipts.mjs';
import { reviewedForestLumberyardPairs as pairs, verifyReviewedForestLumberyard } from '../tools/civilization/reviewed-forest-lumberyard-job.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { writeOriginalServiceProduction, writeQualifiedOriginalServiceProduction } from '../tools/civilization/write-original-service-production.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex'), build = 'b'.repeat(64);
const evidence = name => gunzipSync(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-22/forest-lumberyard-forest-towns/' + name, import.meta.url)));
const { maxSurfaceRise, maxFoundationCells, ...contract } = originalModulePlacement(JSON.parse(evidence('original.json.gz')), source.sourceVersion, source.biome);
const entry = Object.freeze({ canonicalId: source.canonicalId, sourceVersion: source.sourceVersion, biome: source.biome, role: 'lumber-worker', classes: ['town'],
  placement: { ...contract, maxFoundationCells, maxSurfaceRise }, source: { path: source.path, blob: source.blob } });
const prefab = { subject: { role: 'lumber-worker' } };
const siteFor = (received, reportSha256, manifestSha256) => ({ scope: { ...received.scope, classification: 'town', biome: source.biome, origin: received.plot.origin, turns: 0,
  placementAuthority: 'ordinary', servicePath: 'ordinary', placementSha256: received.placementSha256, pavingSha256: received.pavedStageSha256, baselineSha256: build, runtimeDependenciesSha256: manifestSha256 },
evidence: Object.fromEntries([['bearing', received.pairSha256], ['road', received.pairSha256], ['gameplay', reportSha256], ['settingsSave', reportSha256], ['offlineRecovery', reportSha256]]
  .map(([assertion, artifactSha256]) => [assertion, { assertion, artifactSha256 }])) });

/** Control input only. The stock commerce owner writes each ledger at the real pair; the installed report around it is a stand-in, never evidence. */
async function controlSale(bytes) {
  const received = receiveForestLumberyardTown(bytes, { pairSha256: sha(bytes) }), { scope, plot, pair, station, counter, workerId } = received, { seed, generator } = scope;
  const { stage } = openVillagePlacementStage(pair.placement, scope), values = new Map();
  const raw = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
  const storage = storageForVillageImage(seed, stage.before, mountainV8Storage(raw)), { indexedDB, databases } = nativeJournalDatabases();
  const host = { storage: raw, indexedDB, verifyWriteAuthority: row => row.seed === seed && row.isolated === true };
  await withVillagePlacementOwner({ ...host, scope, isolated: true }, owner => owner.prepare(pair.placement, { pavingRecord: pair.paving }));
  assert.ok((await recoverReviewedVillagePlacement({ ...host, seed, generator, verifyReview: row => row.record === pair.placement })).ok);
  const { world } = openM2World(storage, planM2WorldChoice(String(seed)));
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  const worker = { id: workerId, registrationRevision: 1, placementRevision: 1, intent: forestLumberyardTrade.intents.rest[0], completedCycles: 1, actor: { grounded: true, position: station } };
  const pose = { x: counter[0] + .5, feet: counter[1], z: counter[2] + .5, seed, creative: false, onGround: true };
  const catalog = { get: id => id === source.canonicalId ? { ...entry, category: 'lumberyard', settlements: ['town'] } : null };
  const town = await openOrdinarySettlement({ getWorld: () => world, storage, indexedDB, isCurrent: () => true, canTrade: () => true, readPlayer: () => pose, readCitizen: () => worker }, scope, { catalog });
  assert.ok(town.citizens[0].saveWorkday({ shift: 0, waypoint: forestLumberyardTrade.route.length - 2, wait: .001, position: station, completedCycles: 1 }));
  const shop = await town.openCommerce(), { quoteId } = await shop.requestQuote('buy');
  assert.ok((await shop.submitTrade({ quoteId, offerId: 'buy' })).committed);
  const ledger = [...databases.values()].flatMap(db => [...db.get('profiles') ?? []]).find(([key]) => String(key).includes('combined-civ-placement'))[1];
  const receipt = { placementSha256: received.placementSha256, pavedStageSha256: received.pavedStageSha256, plots: [plot] };
  const seen = { worker, pose, receipt, ledgerSha256: sha(ledger), workdaySha256: 'd'.repeat(64) };
  return { received, bytes, ledger, report: { scope, plot, pairSha256: received.pairSha256, manifestSha256: build, candidateOnly: true, installed: true, admitted: false, errors: [],
    saved: 'World edits verified and saved', originClosed: 'ECONNREFUSED', warm: { ...seen, startedMs: 1, closedMs: 2 }, cold: { ...seen, startedMs: 3, fromServiceWorker: true, glError: 0, contextLost: false } } };
}
/** Pin every artifact again after an edit, so a refusal comes from its content and never from a stale hash. */
function review(sales, edit = () => {}) {
  const copy = structuredClone(sales.map(({ received: { pair, ...received }, ...sale }) => ({ received, ...sale })));
  edit(...copy);
  const artifacts = new Map(), sites = copy.map(({ received, bytes, ledger, report, site = () => {} }) => {
    if (report.cold.ledgerSha256 === report.warm.ledgerSha256) report.cold.ledgerSha256 = sha(ledger);
    report.warm.ledgerSha256 = sha(ledger);
    const packed = JSON.stringify(report), row = siteFor(received, sha(packed), build);
    for (const artifact of [Buffer.from(bytes), ledger, packed]) artifacts.set(sha(artifact), artifact);
    site(row);
    return row;
  });
  return { entry, prefab, sites, artifacts, readArtifact: pin => artifacts.get(pin), readStaffedArtifact: pin => artifacts.get(pin) };
}
const state = change => sale => { const row = JSON.parse(sale.ledger), value = JSON.parse(row.state); change(value); row.state = JSON.stringify(value); sale.ledger = JSON.stringify(row); };
const outcome = (index, change) => sale => { const row = JSON.parse(sale.ledger), value = JSON.parse(row.receipts[index].outcome); change(value); row.receipts[index].outcome = JSON.stringify(value); sale.ledger = JSON.stringify(row); };

test('another source, role, class, biome, contract or Town set is refused before any evidence is read', async () => {
  const never = () => assert.fail('evidence was read'), sites = Object.keys(pairs).map(site => ({ scope: { site } }));
  for (const change of [{ canonicalId: 'r3:lumberyard:desert:small:1' }, { sourceVersion: '0'.repeat(64) }, { role: 'barn-worker' }, { classes: ['village'] }, { classes: ['town', 'city'] },
    { biome: 'desert' }, { placement: { ...entry.placement, orientations: [1] } }, { source: { ...entry.source, blob: '0'.repeat(40) } }])
    await assert.rejects(verifyReviewedForestLumberyard({ entry: { ...entry, ...change }, prefab, sites, readArtifact: never }), /exact Forest Lumberyard/);
  for (const wrong of [[], [sites[0]], [sites[0], sites[0]], [...sites, { scope: { site: 'civ:surface-v1:27206:-2:9' } }]])
    await assert.rejects(verifyReviewedForestLumberyard({ entry, prefab, sites: wrong, readArtifact: never }), /Both reviewed Forest Towns/);
});

test('the owner writer calls this check, takes only a matching sale, route, Save and offline recovery at both Towns, and writes nothing on refusal', async t => {
  const locks = Object.getOwnPropertyDescriptor(navigator, 'locks');
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: (name, { mode }, run) => run({ name, mode }) } });
  t.after(() => locks ? Object.defineProperty(navigator, 'locks', locks) : delete navigator.locks);
  const sales = [await controlSale(evidence('moonroot-pair.json.gz')), await controlSale(evidence('elderreach-pair.json.gz'))];
  const accepted = review(sales), pins = await verifyReviewedForestLumberyard(accepted);
  assert.deepEqual(pins, accepted.sites.flatMap(({ evidence: { gameplay, bearing } }, index) => [gameplay.artifactSha256, sha(sales[index].ledger), bearing.artifactSha256]));

  const sold = change => outcome(5, change), offer = change => state(({ merchantOffer }) => change(merchantOffer.terms)), site = change => sale => { sale.site = change; }, run = change => ({ report }) => change(report);
  const refusals = {
    'sale price': [sold(row => { row.totalUnits = 119; }), /119/], 'sold, not bought': [sold(row => { row.side = 'sell'; }), /'sell'/], 'two at once': [sold(row => { row.quantity = 2; }), /adventure-trade/],
    'other ware': [sold(row => { row.itemId = 'artifice:material:dry-twig'; }), /dry-twig/], 'other seller': [sold(row => { row.merchantId = 'r3:lumberyard:desert:small:1'; }), /lumberyard:desert/],
    'approved price': [offer(terms => { terms.baseUnits = 110; }), /120 to buy and 80 to sell/], 'approved cap': [offer(terms => { terms.stockCapacity = 9; }), /different offer/], 'founding stock': [offer(terms => { terms.stock = 1; }), /different offer/],
    'other policy': [offer(terms => { terms.stockPolicyRevision = 'adventure:ad6:desert-lumberyard-workday-v1'; }), /different offer/], 'two slats in a day': [outcome(3, row => { row.quantity = 2; }), /adventure-merchant-restock/],
    'no completed day': [run(report => { report.warm.worker.completedCycles = 0; }), /attend-sapling-depot/], 'purse': [state(({ merchantAccount }) => { merchantAccount.wallet = 1000; }), /wallet: 1000/],
    'only one Town installed': [(_, { report }) => { report.installed = false; }, /detached installed run/], 'worker off route': [run(report => { report.warm.worker.actor.position[2]++; }), /authored freight stop/], 'other worker': [run(report => { report.cold.worker.id += 'x'; }), /lumber-workerx/],
    'customer elsewhere': [run(report => { report.warm.pose.x++; }), /at the counter/], 'moved lot': [site(row => { row.scope.origin = [0, 0, 0]; }), /native pair/], 'other road': [site(row => { row.scope.pavingSha256 = build; }), /native pair/],
    'road proof from the other Town': [(a, b) => { a.site = row => { row.evidence.road.artifactSha256 = b.received.pairSha256; }; }, /native pair/], 'site-only authority': [site(row => { row.scope.placementAuthority = 'reviewed-site'; }), /native pair/],
    'run from the other Town': [(a, b) => { a.report = b.report; a.ledger = b.ledger; }, /different site/], 'ledger from the other Town': [(a, b) => { a.ledger = b.ledger; }, /different site/], 'report from the other Town': [(a, b) => { a.report = b.report; }, /detached installed run/],
    'other build': [run(report => { report.manifestSha256 = 'c'.repeat(64); }), /different build/], 'Save from another run': [site(row => { row.evidence.settingsSave.artifactSha256 = build; }), /one installed run/], 'not saved': [run(report => { report.saved = 'UNSAVED'; }), /Settings Save/],
    'server still up': [run(report => { report.originClosed = 'still open'; }), /origin stopped/], 'cold ledger': [run(report => { report.cold.ledgerSha256 = build; }), /same purchase/], 'cold workday': [run(report => { report.cold.workdaySha256 = build; }), /same purchase/],
    'same browser': [run(report => { report.cold.startedMs = 1; }), /separate later process/], 'page error': [run(report => { report.errors.push('x'); }), /detached installed run/],
  };
  for (const [name, [edit, reason]] of Object.entries(refusals)) await assert.rejects(verifyReviewedForestLumberyard(review(sales, edit)), reason, name);
  const { sites, artifacts } = accepted;
  for (const missing of pins) await assert.rejects(verifyReviewedForestLumberyard({ entry, prefab, sites, readArtifact: pin => pin === missing ? Buffer.from('{}') : artifacts.get(pin) }), /missing or changed/);

  // The same evidence through the real owner writer, with typed receipts and a sale that does not match.
  const output = join(tmpdir(), 'forest-lumberyard-never-written-' + process.pid), packet = { admissions: [] };
  const mismatch = review(sales, sold(row => { row.totalUnits = 119; })), original = evidence('original.json.gz');
  const subject = { canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion, role: entry.role, placementContractSha256: source.placementContractSha256, prefabDependenciesSha256: build };
  const open = async body => { const bytes = Buffer.from(JSON.stringify({ schema: 'mythwrought.production-qualification-receipt.v1', subject, ...body }));
    return openProductionQualificationReceipt({ bytes, expectedSha256: sha(bytes), readArtifact: pin => pin === sha(original) ? original : mismatch.artifacts.get(pin), verifyAssertion: () => true }); };
  const typedPrefab = await open({ kind: 'prefab', evidence: Object.fromEntries(['structure', 'collision', 'entrance', 'foundationContract', 'renderBudget', 'visual', 'authoredRole']
    .map(assertion => [assertion, { assertion, artifactSha256: sha(original) }])) });
  const typedSites = await Promise.all(mismatch.sites.map(site => open({ kind: 'site', ...site })));
  await assert.rejects(writeQualifiedOriginalServiceProduction({ expectedApprovalSha256: sha(JSON.stringify(packet)), packet, output, reviewedEntries: [{ entry: { ...entry, prefabDependenciesSha256: build },
    prefab: typedPrefab, sites: typedSites, expectedScopes: typedSites.map(({ scope }) => scope), readStaffedArtifact: mismatch.readStaffedArtifact }] }), /119/);
  for (const row of [entry, { ...entry, role: 'staffed lumber production' }, { ...entry, canonicalId: 'r3:lumberyard:snow:small:1' }])
    await assert.rejects(writeOriginalServiceProduction({ output, packet, entries: [row] }), /typed two-site Forest Town sale owner writer/);
  assert.deepEqual([existsSync(output), packet], [false, { admissions: [] }]);
});

// Point this at a folder holding the two runs' report.json and ledger.json files, under any names, before the owner write.
const folder = process.env.MYTHWROUGHT_FOREST_LUMBERYARD_REVIEW_DIR;
test('the two genuine installed runs verify, and losing any one of their artifacts is refused', { skip: !folder }, async () => {
  const artifacts = new Map(['moonroot-pair.json.gz', 'elderreach-pair.json.gz'].map(evidence).concat(readdirSync(folder, { withFileTypes: true }).filter(file => file.isFile())
    .map(({ name }) => readFileSync(join(folder, name)))).map(bytes => [sha(bytes), bytes]));
  const sites = [...artifacts].flatMap(([pin, bytes]) => {
    let report; try { report = JSON.parse(bytes); } catch { return []; }
    return report.verified === true ? [siteFor(receiveForestLumberyardTown(artifacts.get(pairs[report.scope.site]), { pairSha256: pairs[report.scope.site] }), pin, report.manifestSha256)] : [];
  });
  const pins = await verifyReviewedForestLumberyard({ entry, prefab, sites, readArtifact: pin => artifacts.get(pin) });
  assert.equal(new Set(pins).size, 6);
  for (const missing of pins) await assert.rejects(verifyReviewedForestLumberyard({ entry, prefab, sites, readArtifact: pin => pin === missing ? null : artifacts.get(pin) }), /missing or changed/);
});
