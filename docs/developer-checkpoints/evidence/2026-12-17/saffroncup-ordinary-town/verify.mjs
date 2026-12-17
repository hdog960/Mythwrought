import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { ordinarySaffroncupPlot } from '../../../../../src/civilization/ordinary-saffroncup-publican.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../../../../src/civilization/placement-stage.mjs';
import { saffroncupOriginal } from '../../../../../src/civilization/saffroncup-town-identity.mjs';
import { combinedVillagePlacementScope } from '../../../../../src/civilization/service-placement.mjs';

const sha = value => createHash('sha256').update(value).digest('hex');
function read(path, expected) {
  const bytes = readFileSync(new URL(path, import.meta.url));
  if (expected) assert.equal(sha(bytes), expected, path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}

const native = read('native-stages.json.gz', 'df0c9d024ad75852448f30cee8da7f59e45166e8ecbe3b7c63dfab5307982942');
const selection = read('native-selection.json', '8079cd21748c5280ac677f0dcfbb954b3f333b7b5a50d2eae64abd23e530ec4b');
const installed = read('report.json.gz', '2c2ddff96c7154e2dc0d8094028293742cbad09176a549055e13955162b1cca4');
const paid = read('paid-before-settings.json.gz', '57aeefa9629d2ee0a62253aa616a848cb0f066bda755da892f1ab2c1dd6df11f');
const saved = read('settings-saved.json.gz', '604cbe2dac7fc79e3af873754e63a5c4d164013143cfc1f3364ca52f49546532');
const cold = read('disconnected.json.gz', 'fd601d58ec7d6d2e6e4aafd4db0d77e013cc353ec738baeb3f67c98a8f87d4bf');
const production = read('../../../../../assets/civilization/ordinary-desert-production/production-approvals.json.gz',
  '11f8c190c9ad1d326d04d79839b7cd49983a28eb8d859392e50c0919644f4ae7');

const { scope, placement, paving, role } = native;
const { canonicalId, sourceVersion } = saffroncupOriginal;
assert.equal(scope.site, 'civ:surface-v1:2131249359:-3:-2');
assert.deepEqual(scope, selection.scope);
assert.deepEqual(scope, installed.scope);
assert.deepEqual(selection.stageDigests, [sha(placement), sha(paving)]);
assert.deepEqual(installed.stageDigests, selection.stageDigests);
assert.equal(selection.ownerState, 'placed');
assert.equal(selection.admissions, 0);
assert.equal(selection.plots.length, 14);
assert.equal(selection.plots[5].canonicalId, canonicalId);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { stage } = openVillagePlacementStage(paving, scope);
assert.equal(stage.road.length, 874);
const entry = { canonicalId, sourceVersion, biome: 'desert', settlements: ['town'],
  placement: { canonicalId, sourceVersion, orientations: [0] } };
const getCatalog = value => ({ get: id => id === canonicalId ? value : null });
const plot = ordinarySaffroncupPlot(stage.plots, getCatalog(entry));
assert.equal(plot?.sourceVersion, sourceVersion);
assert.deepEqual(plot.origin, [-2016, 13, -1059]);
assert.equal(plot.turns, 0);
assert.equal(ordinarySaffroncupPlot(stage.plots, getCatalog({ ...entry, sourceVersion: 'stale' })), null);
assert.equal(ordinarySaffroncupPlot(stage.plots, getCatalog({ ...entry, settlements: ['village'] })), null);
assert.equal(ordinarySaffroncupPlot([{ ...plot, turns: 1 }], getCatalog(entry)), null);
assert.equal(ordinarySaffroncupPlot(stage.plots, getCatalog(null)), null);
assert.equal(ordinarySaffroncupPlot(stage.plots, getCatalog({ ...entry,
  placement: { canonicalId, sourceVersion } })), null);
assert.ok(stage.plots.some(({ canonicalId }) => canonicalId === role.lodging.canonicalId));
assert.equal(role.course.length, 142);
assert.equal(sha(JSON.stringify(role.course)), '31486efaac88a802418dbcbe9a2db1360890d511fd40455b364d920ca2f2820a');

const owner = combinedVillagePlacementScope(scope);
const ownerKey = JSON.stringify([owner.worldId, owner.profileId, owner.generation]);
const [, tables] = native.journal.find(([name]) => name.endsWith(':mythwrought-gameplay-transactions-v1'));
const predecessor = new Map(new Map(tables).get('profiles')).get(JSON.stringify(ownerKey));
assert.equal(sha(predecessor), installed.signedPredecessor);
assert.equal(installed.failure, undefined);
assert.deepEqual(installed.errors, []);
const phase = name => installed.phases.find(row => row.label === name);
assert.ok(phase('Origin stopped and refused').ms < phase('Independent disconnected recovery matched').ms);
assert.equal(installed.manifest, 'bcfb12800b2a9dcd18687dec8a5a0c5bc7454ea9f93c2cddd1ccc6ad0cea1a6a');
assert.equal(installed.ordinary.citizens.length, 21);
assert.deepEqual(installed.ordinary.citizens.toSorted(), installed.reopened.citizens.toSorted());
const service = phase('Selector-backed Saffroncup publican reached the authored ledger').worker;
assert.equal(service.id, role.staff);
assert.equal(service.actor.grounded, true);
assert.equal(service.intent, 'staff-tavern-ledger');
assert.deepEqual(service.actor.position, role.course.at(-1));

assert.equal(paid.journal, saved.journal);
assert.equal(saved.journal, cold.journal);
assert.deepEqual(cold.primary, saved.primary);
assert.equal(cold.worker, saved.worker);
assert.equal(cold.online, false);
assert.deepEqual(cold.signedScope, selection.stageDigests);
assert.equal(JSON.parse(JSON.parse(saved.worker).payload).id, role.staff);
const journal = JSON.parse(saved.journal);
assert.deepEqual(journal.receipts.slice(0, 2), JSON.parse(predecessor).receipts);
const actions = journal.receipts.filter(row => row.request.source === 'civ:commerce:action');
assert.equal(actions.length, 1);
const sale = JSON.parse(actions[0].outcome);
assert.deepEqual([sale.merchantId, sale.side, sale.itemId, sale.quantity, sale.totalUnits],
  [canonicalId, 'buy', 'artifice:material:dry-twig', 1, 120]);
const state = JSON.parse(journal.state);
assert.equal(state.merchantOffer.terms.placementVersion, sourceVersion);
assert.deepEqual([state.merchantAccount.wallet, state.merchantAccount.stock, state.inventory.stock[sale.itemId]], [880, 7, 1]);
assert.equal(production.admissions.length, 212);
assert.ok(!production.admissions.some(row => row.canonicalId === canonicalId));
console.log(JSON.stringify({ site: scope.site, acceptedOrdinarySites: 1, exactSelectorNegatives: 5, waypoints: 142,
  installedMs: installed.elapsedMs, purchaseUnits: sale.totalUnits, recoveredCitizens: 21, generalAdmissions: 0 }));
