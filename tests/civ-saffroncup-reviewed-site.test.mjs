import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { tavernWorkday } from '../assets/civilization/negative1247-v55-eastern-desert-town/saffroncup-workday.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { openReviewedEasternTownPublican } from '../src/civilization/reviewed-eastern-town-publican.mjs';
import { combinedVillagePlacementScope, inspectCombinedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { V8_STORAGE_PREFIX, mountainV8DatabaseFactory } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-17/saffroncup-eastern-town/', import.meta.url);
const read = name => readFile(new URL(name, evidence));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const decision = JSON.parse(await read('decision.json'));
const { scope, original, physical, receipts, purchase } = decision;
const stockBytes = gunzipSync(await read('stock-report.json.gz'));
const stock = JSON.parse(stockBytes);
const { placement, paving } = JSON.parse(gunzipSync(await read('stages.json.gz')));
const placementStage = openVillagePlacementStage(placement, scope).stage;
const pavingStage = openVillagePlacementStage(paving, scope).stage;
const journal = stock.cold.journal;
const owner = combinedVillagePlacementScope(scope);
const journalKey = JSON.stringify([owner.worldId, owner.profileId, owner.generation]);

test('Saffroncup evidence binds the paid journal to the authored original and exact v120 stages', async () => {
  for (const [name, digest] of Object.entries(decision.evidenceSha256)) assert.equal(sha(await read(name)), digest, name);
  assert.equal(decision.decision, 'reviewed-exact-site');
  assert.equal(decision.qualification.generalAdmission, false);
  assert.equal(decision.qualification.strictSettlementCredit, false);
  assert.deepEqual(stock.scope, scope);
  assert.equal(stock.seal, decision.stage.manifestSha256);
  assert.equal(sha(stockBytes), decision.installed.rawReportSha256);
  assert.equal(stock.coldOrigin, 'ECONNREFUSED');
  assert.notEqual(stock.saved.timeOrigin, stock.cold.timeOrigin);
  assert.equal(stock.paid.journal, journal);
  assert.equal(stock.saved.journal, journal);
  assert.equal(sha(journal), receipts.paidJournalSha256);

  assert.deepEqual([sha(placement), sha(paving)], [receipts.placementSha256, receipts.pavedStageSha256]);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  assert.equal(placementStage.plots.length, physical.plots);
  assert.equal(pavingStage.road.length, physical.pavers);
  assert.deepEqual(placementStage.plots.find(plot => plot.canonicalId === original.canonicalId), original);
  assert.deepEqual(tavernWorkday.tavern, original);
  assert.equal(tavernWorkday.route.length, physical.workdayWaypoints);
  assert.equal(tavernWorkday.residentId, physical.publicanId);

  const paid = JSON.parse(journal);
  assert.equal(paid.scope, journalKey);
  assert.deepEqual(JSON.parse(paid.scope), receipts.ownerScope);
  assert.equal(paid.revision, receipts.paidJournalRevision);
  const prefix = paid.receipts.slice(0, 2);
  assert.deepEqual(prefix, JSON.parse(stock.initial.journal).receipts);
  assert.deepEqual(prefix.map(row => JSON.parse(row.request.evidence).digest), stock.expected);
  const action = paid.receipts.find(row => row.revision === receipts.tradeRevision);
  assert.equal(action.request.source, 'civ:commerce:action');
  const result = JSON.parse(action.outcome);
  assert.deepEqual([result.kind, result.side, result.merchantId, result.itemId, result.quantity, result.currencyRef, result.totalUnits],
    ['adventure-trade', 'buy', original.canonicalId, purchase.item, purchase.quantity, purchase.currency, purchase.totalUnits]);
  const state = JSON.parse(paid.state);
  assert.equal(state.merchantOffer.terms.placementVersion, original.sourceVersion);
  assert.deepEqual(state.merchantAccount, { wallet: purchase.wallet, funds: purchase.funds, stock: purchase.stock, revision: 1 });
});

test('the ordinary Town reopens Saffroncup only for its signed site and preserves the paid journal', () =>
  inspectSavedVillageStage(paving, async world => {
    const { databases, indexedDB } = nativeJournalDatabases();
    const rows = new Map([[JSON.stringify(journalKey), journal]]);
    databases.set(V8_STORAGE_PREFIX + GAMEPLAY_DB, new Map([[GAMEPLAY_STORE, rows]]));
    const storage = storageForVillageImage(scope.seed, pavingStage.staged);
    let visitor = null;
    let observed = null;
    const ports = {
      indexedDB, storage, getWorld: () => world, isCurrent: () => true, canTrade: () => true,
      readPlayer: () => visitor,
      readCitizen: id => id === physical.publicanId ? observed : null,
    };
    const status = await inspectCombinedVillagePlacement({
      indexedDB, identity: scope, isCurrent: ports.isCurrent, includePaving: true,
    });
    assert.equal(status.ok, true);
    assert.deepEqual([status.placementSha256, status.pavedStageSha256, status.revision],
      [receipts.placementSha256, receipts.pavedStageSha256, receipts.paidJournalRevision]);
    const refs = { ...status, scope, placement: status.receipt };
    const alternate = { ...ports, indexedDB: mountainV8DatabaseFactory(indexedDB) };
    function withAlteredOriginal(changes) {
      const outcome = JSON.parse(refs.placement.outcome);
      Object.assign(outcome.placements.find(plot => plot.canonicalId === original.canonicalId), changes);
      return { ...refs, placement: { ...refs.placement, outcome: JSON.stringify(outcome) } };
    }
    for (const refused of [
      { ...refs, scope: { ...scope, site: 'civ:surface-v1:-1247:2:4' } },
      { ...refs, scope: { ...scope, generator: 'mythwrought-world-ascension-v55' } },
      { ...refs, placementSha256: '0'.repeat(64) },
      { ...refs, pavedStageSha256: '0'.repeat(64) },
      { ...refs, paving: { ...refs.paving, outcome: 'changed' } },
      withAlteredOriginal({ sourceVersion: '0'.repeat(64) }),
      withAlteredOriginal({ origin: [1927, 13, 2734] }),
      withAlteredOriginal({ turns: 1 }),
    ]) assert.equal(await openReviewedEasternTownPublican(alternate, refused), null);
    assert.deepEqual([...rows], [[JSON.stringify(journalKey), journal]]);
    assert.equal(await openOrdinarySettlement(ports, { ...scope, site: 'civ:surface-v1:-1247:2:4' }), null);

    const settlement = await openOrdinarySettlement(ports, scope);
    const staff = settlement.citizens.filter(citizen => citizen.id === physical.publicanId);
    assert.equal(staff.length, 1);
    assert.equal(staff[0].isCurrent(), true);
    assert.equal(settlement.isTradeAvailable(), false);
    visitor = stock.coldGrounded;
    observed = { placementRevision: receipts.placementRevision, registrationRevision: 1,
      intent: 'staff-tavern-ledger', actor: { grounded: true, state: 'idle', position: tavernWorkday.counter }, completedCycles: 1 };
    assert.deepEqual(settlement.observe()?.point, tavernWorkday.standing);
    assert.equal(settlement.isTradeAvailable(), true);
    const commerce = await settlement.openCommerce();
    assert.equal(settlement.commerceLabel, 'Saffroncup');
    assert.ok(commerce.readOffers().rows.some(row => row.label === 'Buy Dry Twig'));
    assert.equal(rows.get(JSON.stringify(journalKey)), journal);
  }, { allowCompactPack1: true }));
