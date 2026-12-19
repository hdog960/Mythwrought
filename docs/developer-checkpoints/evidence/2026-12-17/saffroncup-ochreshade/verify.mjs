import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openOrdinaryDesertProduction } from '../../../../../src/civilization/ordinary-desert-production.mjs';
import { allowsNewAlphaBuilding } from '../../../../../src/civilization/alpha-building-scope.mjs';

const root = new URL('../../../../../', import.meta.url);
const read = name => readFile(new URL(name, import.meta.url));
const json = async name => JSON.parse(gunzipSync(await read(name)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const decision = JSON.parse(await read('decision.json'));
const { original, scope, binding, stage, purchase, qualification } = decision;
for (const [name, digest] of Object.entries(decision.evidenceSha256)) assert.equal(sha(await read(name)), digest, name);
assert.equal(decision.decision, 'reviewed-exact-site');
assert.equal(qualification.generalAdmission, false);
assert.equal(qualification.strictSettlementCredit, false);
assert.equal(binding.placementAuthority, 'reviewed-site');
assert.equal(binding.servicePath, 'reviewed-site');
assert.equal(decision.id, original.canonicalId + '@' + scope.site);
assert.ok(allowsNewAlphaBuilding(original));
const source = gunzipSync(await readFile(new URL(decision.receiving.source, root)));
assert.equal(sha(source), original.sourceVersion);
assert.equal(JSON.parse(source).id, original.canonicalId);

const easternBytes = await read(decision.reuse.easternDecision);
const eastern = JSON.parse(easternBytes);
assert.equal(sha(easternBytes), decision.reuse.easternDecisionSha256);
assert.equal(sha(await read(decision.reuse.easternOrdinaryWitness)), decision.reuse.easternOrdinaryWitnessSha256);
assert.deepEqual([eastern.original.canonicalId, eastern.original.sourceVersion, eastern.original.turns],
  [original.canonicalId, original.sourceVersion, original.turns]);
assert.notEqual(eastern.scope.site, scope.site);
assert.notEqual(eastern.receipts.paidJournalSha256, binding.paidJournalSha256);

const [report, paid, saved, recovered] = await Promise.all([
  json('installed-report.json.gz'), json('paid-before-settings.json.gz'), json('settings-saved.json.gz'), json('disconnected.json.gz'),
]);
assert.deepEqual(report.scope, scope);
assert.equal(report.seal, stage.id);
assert.equal(report.manifest, stage.manifestSha256);
assert.equal(report.failure, undefined);
assert.deepEqual(report.errors, []);
assert.equal(report.ordinary.citizens.length, 16);
assert.deepEqual(report.ordinary.citizens.toSorted(), report.reopened.citizens.toSorted());
assert.ok(report.ordinary.citizens.includes(binding.publicanId));
assert.ok(report.phases.find(({ label, worker }) => label === 'Stock publican reached the authored ledger' &&
  worker.id === binding.publicanId && worker.actor.grounded && worker.intent === 'staff-tavern-ledger'));
const phaseTimes = new Map(report.phases.map(({ label, ms }) => [label, ms]));
const savedPhase = phaseTimes.get('Normal Settings Save with world, worker and owner bytes retained');
const stopped = phaseTimes.get('Origin stopped and refused');
const cold = phaseTimes.get('Independent disconnected recovery matched');
assert.ok(savedPhase > phaseTimes.get('One authentic purchase with durable raw journal receipt'));
assert.ok(cold > stopped && stopped > savedPhase);
assert.equal(recovered.online, false);
assert.equal(sha(recovered.journal), binding.paidJournalSha256);
assert.equal(sha(recovered.worker), binding.workerSaveSha256);
assert.equal(paid.journal, saved.journal);
assert.equal(saved.journal, recovered.journal);
assert.equal(saved.worker, recovered.worker);
assert.deepEqual(saved.primary, recovered.primary);
assert.deepEqual([binding.placementSha256, binding.pavingSha256], recovered.signedScope);
const journal = JSON.parse(recovered.journal);
assert.deepEqual(JSON.parse(journal.scope), binding.ownerScope);
assert.equal(journal.revision, binding.paidJournalRevision);
assert.deepEqual(journal.receipts.slice(0, 2).map(row => JSON.parse(row.request.evidence).digest), recovered.signedScope);
const placement = JSON.parse(journal.receipts[0].outcome);
assert.equal(placement.placements.length, binding.plots);
assert.deepEqual(placement.placements.find(row => row.canonicalId === original.canonicalId), original);
const actions = journal.receipts.filter(({ request }) => request.source === 'civ:commerce:action');
assert.equal(actions.length, 1);
assert.equal(actions[0].revision, binding.tradeReceiptRevision);
const outcome = JSON.parse(actions[0].outcome);
const { merchantAccount, merchantOffer, inventory } = JSON.parse(journal.state);
assert.deepEqual([outcome.side, outcome.merchantId, outcome.itemId, outcome.quantity, outcome.currencyRef, outcome.totalUnits],
  ['buy', original.canonicalId, purchase.item, purchase.quantity, purchase.currency, purchase.totalUnits]);
assert.equal(merchantOffer.terms.placementVersion, original.sourceVersion);
assert.deepEqual(merchantAccount, { wallet: purchase.wallet, funds: purchase.funds, stock: purchase.stock, revision: purchase.revision });
assert.equal(inventory.stock[purchase.item], purchase.quantity);

const installedManifest = gunzipSync(await read('installed-assets.json.gz'));
const privateManifest = await readFile(new URL('nonblock-stage-assets.json', root));
assert.equal(sha(installedManifest), stage.manifestSha256);
assert.equal(sha(privateManifest), stage.privateCheckpointManifestSha256);
const first = JSON.parse(installedManifest).assets, next = JSON.parse(privateManifest).assets;
assert.deepEqual(Object.keys(first), Object.keys(next));
assert.deepEqual(Object.keys(first).filter(path => first[path] !== next[path]).sort(), stage.packagingOnlyDifferences);
for (const [path, hash] of Object.entries(next)) {
  const bytes = await readFile(new URL(path === './' ? 'index.html' : path, root));
  assert.equal(sha(bytes), hash, path);
}

const production = await openOrdinaryDesertProduction({
  assets: new URL('http://catalog.invalid/'),
  async fetcher(url) {
    const path = new URL(url).pathname.slice(1);
    return new Response(await readFile(new URL('assets/civilization/' + path, root)));
  },
});
assert.equal(production.qualifiedVersions, decision.counts.stagedGeneral);
assert.equal(production.catalog.get(original.canonicalId).sourceVersion, null);
assert.deepEqual(production.catalog.get(original.canonicalId).settlements, []);
assert.ok(!production.catalog.query({ biome: 'desert', settlement: 'town' }).some(row => row.canonicalId === original.canonicalId));
console.log(JSON.stringify({ id: decision.id, exactSiteRecorded: true, unchangedQualifiedVersions: production.qualifiedVersions,
  siteDecisions: decision.counts.siteDecisions, originRefused: true, offlineOwnersMatched: Object.keys(recovered.primary),
  packageAssets: Object.keys(next).length, newGeneral: 0 }));
