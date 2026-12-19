import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { builderRoleContracts } from '../builder-role-contracts.mjs';
import { projectAuthoredRole, verifyAuthoredRole } from '../authored-role-receiving.mjs';

const alpha = process.env.MYTHWROUGHT_ROLE_BASE ?? process.cwd();
const builder = process.env.MYTHWROUGHT_ROLE_BUILDER;
const evidenceRoot = 'docs/developer-checkpoints/evidence';
const load = path => import(pathToFileURL(resolve(alpha, path)));
const read = file => readFileSync(resolve(alpha, file));
const evidence = (path, date = '2026-12-17') => {
  const raw = read(evidenceRoot + '/' + date + '/' + path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(raw) : raw);
};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = value => hash(JSON.stringify(value));
const same = assert.deepEqual;
const [
  { openPinnedBuilderSources }, { tradePlacementTransform: transform },
  { tavernWorkday }, { saffroncupStockTerms }, { forestLumberyardWorkday }, { sunshaleAttendantCourse },
] = await Promise.all([
  load('tools/civilization/pinned-builder-sources.mjs'),
  load('src/civilization/trade-materializer.mjs'),
  load('assets/civilization/negative1247-v55-eastern-desert-town/saffroncup-workday.mjs'),
  load('src/civilization/saffroncup-stock-terms.mjs'),
  load('src/civilization/original-forest-lumberyard.mjs'),
  load('src/civilization/sunshale-citizen.mjs'),
]);
const frozen = await openPinnedBuilderSources(builder);
const contracts = builderRoleContracts({
  sources: frozen.sources, tavernWorkday, saffroncupStockTerms, forestLumberyardWorkday,
});
const inspect = original => {
  const source = frozen.sources.get(original.canonicalId);
  same(source.version, original.sourceVersion);
  same(frozen.git('rev-parse', frozen.builderHead + ':' + source.sourcePath), source.sourceBlob);
  return { source, plot: original, transform, readDependency: read, contract: contracts[original.canonicalId] };
};
const receiptPair = (placement, paving) => ({ placement, paving });
const marker = row => row ? { id: row.id, point: [row.x, row.y, row.z] } : null;
const served = row => ({ workerId: row.id, grounded: row.actor.grounded, station: row.actor.position,
  intent: row.intent, registrationRevision: row.registrationRevision, placementRevision: row.placementRevision });
const saved = (row, durable, fields = {}) => ({ settings: true, timeOrigin: row.timeOrigin, digest: digest(durable), ...fields });
const saffroncupContract = () => inspect(tavernWorkday.tavern);
const policy = saffroncupContract().contract.stock;

test('Willowcue retains its exact rotated original map entry without a production role grant', () => {
  const decision = evidence('hazelspan-willowcue-town/decision.json');
  const observed = evidence('hazelspan-willowcue-town/installed-grounded-discovery.json');
  const native = evidence('hazelspan-willowcue-town/current-native-readback.json');
  const data = inspect(decision.original);
  const receipts = receiptPair(decision.binding.placementSha256, decision.binding.pavingSha256);
  same(Object.values(receipts), native.digests);
  same(observed.errors, []);
  const binding = { plot: data.plot, scope: decision.scope, receipts, markerId: observed.marker.id };
  const proof = { plot: data.plot, scope: observed.scope, receipts, coldOrigin: observed.coldOrigin,
    before: { marker: marker(observed.before.marker) },
    live: { grounded: observed.walk.onGround, marker: marker(observed.discovered.marker) },
    ...Object.fromEntries(['saved', 'cold'].map(phase => [phase, saved(observed[phase],
      [observed[phase].construction, observed[phase].receiptDigest, observed[phase].clinicDigest],
      { marker: marker(observed[phase].marker) })])),
  };
  const input = { ...data, binding, proof };
  const pass = verifyAuthoredRole(input);
  assert.equal(pass.ok, true);
  same(pass.anchors.public, native.discovery.point);
  same(verifyAuthoredRole({ ...input, proof: { ...proof, live: { ...proof.live, grounded: false } } }),
    { ok: false, reason: 'grounded-marker' });
  same(verifyAuthoredRole({ ...input, proof: { ...proof, receipts: { ...receipts, paving: receipts.placement } } }),
    { ok: false, reason: 'signed-receipts' });
  same(verifyAuthoredRole({ ...input, readDependency: () => Buffer.from('different owner') }),
    { ok: false, reason: 'changed-dependency' });
});

test('Saffroncup uses the exact authored ledger and the existing paid Dry Twig delta', () => {
  const decision = evidence('saffroncup-eastern-town/decision.json');
  const stock = evidence('saffroncup-eastern-town/stock-report.json.gz');
  const native = evidence('saffroncup-eastern-town/native-v120.json');
  const data = saffroncupContract();
  same(data.plot, decision.original);
  const receipts = receiptPair(decision.receipts.placementSha256, decision.receipts.pavedStageSha256);
  same(Object.values(receipts), native.digests);
  same(stock.errors, []);
  const committed = JSON.parse(stock.paid.journal);
  const state = JSON.parse(committed.state);
  const row = committed.receipts.find(entry => entry.request.source === 'civ:commerce:action');
  const outcome = JSON.parse(row.outcome), request = JSON.parse(row.request.evidence);
  same([outcome.kind, outcome.merchantId, outcome.side, request.expectedStockPolicyRevision, request.expectedCurrencyRef],
    ['adventure-trade', data.source.canonicalId, 'buy', policy.policy, policy.currency]);
  same([request.expectedCatalogRevision, request.expectedValuationRevision, request.expectedTotalUnits],
    [policy.catalog, policy.valuation, outcome.totalUnits]);
  assert.ok(Math.abs(stock.entered.feet - tavernWorkday.standing[1]) < .025);
  const workerId = native.result.publican;
  const routeSha256 = digest(tavernWorkday.route);
  const binding = { plot: data.plot, scope: decision.scope, receipts, workerId, routeSha256, intent: 'staff-tavern-ledger',
    placementRevision: decision.receipts.placementRevision, registrationRevision: 1 };
  const proof = { plot: data.plot, scope: stock.scope, receipts, coldOrigin: stock.coldOrigin,
    nativeRouteSha256: routeSha256,
    live: { ledger: { workerId, grounded: stock.entered.onGround, placementRevision: decision.receipts.placementRevision,
      publicStation: [stock.entered.x, tavernWorkday.standing[1], stock.entered.z], nativeRouteWaypoints: native.result.workerWaypoints } },
    saved: saved(stock.saved, stock.saved.journal),
    cold: saved(stock.cold, stock.cold.journal, { workerId }),
    delta: { itemId: outcome.itemId, currency: outcome.currencyRef, policy: request.expectedStockPolicyRevision,
      revision: row.revision, totalUnits: outcome.totalUnits, quantity: outcome.quantity, receipt: row,
      before: { wallet: state.merchantOffer.terms.playerFunds, funds: state.merchantOffer.terms.merchantFunds,
        stock: state.merchantOffer.terms.stock, inventory: state.merchantOffer.terms.items },
      after: { ...state.merchantAccount, inventory: state.inventory.stock[outcome.itemId] } },
  };
  const input = { ...data, binding, proof, capability: 'trade' };
  const pass = verifyAuthoredRole(input);
  assert.equal(pass.ok, true);
  same(pass.anchors.ledger, tavernWorkday.ledger.anchor);
  same(verifyAuthoredRole({ ...input, proof: { ...proof, delta: { ...proof.delta, totalUnits: 1 } } }),
    { ok: false, reason: 'staffed-station' });
  same(verifyAuthoredRole({ ...input, proof: { ...proof, nativeRouteSha256: proof.receipts.placement } }),
    { ok: false, reason: 'no-authored-site-worker-route' });
  const wrongScope = JSON.stringify({ ...request, scope: { ...request.scope, worldId: 'another-town' } });
  same(verifyAuthoredRole({ ...input, proof: { ...proof, delta: { ...proof.delta,
    receipt: { ...row, request: { ...row.request, evidence: wrongScope } } } } }),
    { ok: false, reason: 'staffed-station' });
  same(verifyAuthoredRole({ ...input, proof: { ...proof, cold: { ...proof.cold, digest: proof.receipts.paving } } }),
    { ok: false, reason: 'save-recovery' });
});

test('Sunshale uses the original turn-one staffed court on catalog-backed Umberbrook', () => {
  const stock = evidence('sunshale-general/ordinary-catalog-installed.json');
  const data = inspect(stock.original);
  same(stock.errors, []);
  assert.equal(stock.catalog.exceptionOff, true);
  const receipts = receiptPair('363a1d1c4b21cdc4f341905ee0f804139f05bf4351fdfaa30f21e2965f483b3a',
    '51dc065e37cdc00ce1d291800b3ede4d63c3b1d7fc87af520e27e351725441d2');
  const routeSha256 = digest(sunshaleAttendantCourse.map(([x, y, z]) => [z - 3610, y - 11, 2737 + 36 - x]));
  const binding = { plot: data.plot, scope: stock.scope, receipts, workerId: stock.workerId, routeSha256,
    markerId: stock.served.observer.visit.id, intent: 'attend-lamp-court', placementRevision: 1, registrationRevision: 1 };
  const proof = { plot: data.plot, scope: stock.scope, receipts, coldOrigin: stock.origin,
    nativeRouteSha256: routeSha256, before: { marker: marker(stock.before.map) },
    live: { grounded: stock.walk.onGround, marker: { id: stock.served.observer.visit.id,
      point: stock.served.observer.visit.point }, staff: served(stock.served.staff) },
    ...Object.fromEntries(['saved', 'cold'].map(phase => [phase, saved(stock[phase],
      [stock[phase].constructionJournal, stock[phase].registration, stock[phase].workday, stock[phase].primary],
      { marker: marker(stock[phase].map), workerId: stock[phase].attendant.id })])),
  };
  const pass = verifyAuthoredRole({ ...data, binding, proof });
  assert.equal(pass.ok, true);
  same(pass.anchors.staff, stock.served.observer.visit.point);
  same(verifyAuthoredRole({ ...data, binding, proof, plot: { ...data.plot, turns: 0 } }),
    { ok: false, reason: 'source-or-pose' });
});

test('Moonbridge proves both actual grounded workday stations and refuses productive forestry', () => {
  const d = evidence('forest-lumberyard-moonbridge/decision.json');
  const stock = evidence('forest-lumberyard-moonbridge/stock-report.json.gz');
  const route = forestLumberyardWorkday.route;
  const data = inspect(d.original);
  const receipts = receiptPair(d.receipts.placementSha256, d.receipts.pavingSha256);
  same(stock.errors, []);
  const routeSha256 = digest(route);
  const binding = { plot: data.plot, scope: d.scope, receipts, workerId: d.receipts.workerId, routeSha256,
    intent: forestLumberyardWorkday.intents.rest[0], returnIntent: forestLumberyardWorkday.intents.rest[1],
    placementRevision: d.receipts.placementRevision, registrationRevision: d.receipts.citizenRegistrationRevision };
  const proof = { plot: data.plot, scope: stock.scope, receipts, coldOrigin: stock.coldOrigin,
    nativeRouteSha256: routeSha256, live: { staff: served(stock.depot), returned: served(stock.rack) },
    ...Object.fromEntries(['saved', 'cold'].map(phase => [phase, saved(stock[phase],
      [stock[phase].placement, stock[phase].registration, stock[phase].workday, stock[phase].world],
      { workerId: stock.restored.id })])),
  };
  const pass = verifyAuthoredRole({ ...data, binding, proof });
  assert.equal(pass.ok, true);
  same(verifyAuthoredRole({ ...data, binding, proof, capability: 'productive-forestry' }),
    { ok: false, reason: 'missing-production-policy' });
  same(verifyAuthoredRole({ ...data, binding, proof: { ...proof, live: { ...proof.live, returned: null } } }),
    { ok: false, reason: 'grounded-return' });
});

test('held-out signed Ochreshade tavern projects its own local fixtures but has no legal resident binding', () => {
  const trail = process.env.MYTHWROUGHT_OCHRESHADE_REPORT ??
    '/workspace/scratch/process-reset-1373/lead/ochreshade-roster-report.json';
  const holdout = JSON.parse(readFileSync(trail, 'utf8'));
  const data = saffroncupContract();
  same([holdout.plots, holdout.pavers], [12, 1006]);
  const projected = projectAuthoredRole(data.contract, data.source, holdout.original, transform);
  same(projected.anchors, { ledger: [2757, 12, 3607], public: [2757, 12, 3608] });
  const receipts = receiptPair(...holdout.sourceDigest);
  const binding = { plot: holdout.original, scope: holdout.scope, receipts };
  const proof = { plot: holdout.original, scope: holdout.scope, receipts };
  same(verifyAuthoredRole({ ...data, plot: holdout.original, binding, proof }),
    { ok: false, reason: 'no-authored-site-worker-route' });
  const eastern = evidence('saffroncup-eastern-town/decision.json');
  same(verifyAuthoredRole({ ...data, plot: holdout.original,
    binding: { ...binding, scope: eastern.scope, workerId: eastern.physical.publicanId }, proof }),
    { ok: false, reason: 'signed-scope' });
});
