import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { worldSlotKey } from '../src/seeds.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { readVillagePlacementSave, villagePlacementSaveKeys } from '../src/civilization/placement-save-repair.mjs';
import { describeOrdinarySettlementLocation, enableOrdinarySettlementSlot, readOrdinarySettlementIndex,
  recoverOrdinarySettlementPlacement, storeOrdinarySettlementLocation,
  verifyOrdinarySettlementLocation } from '../src/civilization/ordinary-settlement-index.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { openSettlementCatalogOffer } from '../src/civilization/settlement-catalog-offer.mjs';
import { inspectSnowVillageWorkplaces } from '../src/civilization/snow-village-workplaces.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
async function archived(name, digest) {
  const bytes = await readFile(new URL(name, evidence));
  assert.equal(sha256(bytes), digest);
  return JSON.parse(gunzipSync(bytes));
}
const { scope, placement: record, paving: roadRecord } = await archived('original-whitehook-v1268-frostfold-stage-pair.json.gz',
  '5dd2ca040767c6bbfbe23cd5c5ea9dd37c3640d86feddc6529d90ac76b4c8dfb');
const paid = await archived('original-whitehook-v1269-frostfold-paid-storage-state.json.gz',
  '91540d608a69c690fb8dba63db71ca912b3d4bcfa126764afb0511df0e915f28');
const { stage } = openVillagePlacementStage(record, scope);
const { stage: road } = openVillagePlacementStage(roadRecord, scope);
const [{ canonicalId, sourceVersion, origin, turns }] = stage.plots;
const ready = { record, roadRecord, settlementIdentity: { name: 'Frostfold', id: scope.site } };
const location = await describeOrdinarySettlementLocation(ready, scope);
assert.deepEqual(location, { scope, name: 'Frostfold', placementSha256: sha256(record), pavedStageSha256: sha256(roadRecord),
  roads: road.road.map(row => row.at.join(',')) });
for (const invalid of [
  { ...ready, record: record + ' ' },
  { ...ready, roadRecord: roadRecord + ' ' },
  { ...ready, settlementIdentity: { name: 'GenericSnow', id: scope.site } },
]) assert.equal(await describeOrdinarySettlementLocation(invalid, scope), null);
assert.equal(await describeOrdinarySettlementLocation(ready, { ...scope, site: 'civ:surface-v1:1518278573:-5:0' }), null);

const current = identity => identity.seed === scope.seed && identity.generator === scope.generator && identity.site === scope.site;
Object.defineProperty(globalThis, 'navigator', { configurable: true,
  value: { locks: { request: async (name, { mode }, callback) => callback({ name, mode }) } } });
function localStore(entries) {
  const values = new Map(entries);
  const raw = { get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
  return { raw, values, storage: mountainV8Storage(raw) };
}
const oldSlot = worldSlotKey(179), oldBytes = JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] });
const { raw, values, storage } = localStore([[oldSlot, oldBytes]]);
const saveOptions = { includePack3: true };
for (const [owner, keys] of Object.entries(villagePlacementSaveKeys(scope.seed, saveOptions))) {
  keys.forEach((key, index) => { if (stage.before[owner][index] !== null) storage.setItem(key, stage.before[owner][index]); });
}
enableOrdinarySettlementSlot(storage, scope.seed, scope.generator);
assert.equal(storeOrdinarySettlementLocation(storage, location), true);
const { indexedDB } = nativeJournalDatabases();
const verifyWriteAuthority = identity => current(identity) && identity.isolated;
const host = { storage: raw, indexedDB, seed: scope.seed, generator: scope.generator, verifyWriteAuthority };
const pending = await withVillagePlacementOwner({ ...host, isolated: true, scope }, owner => owner.prepare(record, { pavingRecord: roadRecord }));
assert.equal(pending.state, 'prior');
const catalogNoGenericRights = { get() { throw Error('A scope-only provision cannot request a generic catalog offer'); } };
const pendingBytes = structuredClone(values);
const deniedRecovery = await recoverOrdinarySettlementPlacement(host, [{ ...location, roads: [...location.roads].reverse() }],
  catalogNoGenericRights);
assert.deepEqual(deniedRecovery, { ok: false, state: 'unreviewed-placement' });
assert.deepEqual(values, pendingBytes);
const recovered = await recoverOrdinarySettlementPlacement(host, readOrdinarySettlementIndex(storage, scope.seed, scope.generator).sites,
  catalogNoGenericRights);
assert.equal(recovered.ok, true, JSON.stringify(recovered));
assert.deepEqual(readVillagePlacementSave(storage, scope.seed, saveOptions), road.staged);
assert.equal(await verifyOrdinarySettlementLocation(indexedDB, location, current), true);
assert.equal(await verifyOrdinarySettlementLocation(indexedDB, { ...location, name: 'OtherSnowVillage' }, current), false);
assert.equal(raw.getItem(oldSlot), oldBytes);

const [archivedOrigin] = paid.storageState.origins;
const archivedEntries = archivedOrigin.localStorage.map(({ name, value }) => [name, value]);
const cold = localStore(archivedEntries);
const coldJournal = nativeJournalDatabases();
for (const db of archivedOrigin.indexedDB) {
  coldJournal.databases.set(db.name, new Map(db.stores.map(store =>
    [store.name, new Map(store.records.map(({ key, value }) => [JSON.stringify(key), value]))])));
}
const originalJournal = structuredClone(coldJournal.databases);
const archivedSites = readOrdinarySettlementIndex(cold.storage, scope.seed, scope.generator).sites;
assert.deepEqual(archivedSites, [{ ...location, scope: { ...scope, isolated: true } }]);
const [archivedLocation] = archivedSites;
assert.equal(await verifyOrdinarySettlementLocation(coldJournal.indexedDB, archivedLocation, current), true);
const reopened = openM2World(cold.storage, planM2WorldChoice(String(scope.seed)));
assert.equal(reopened.source, 'primary');
const { world } = reopened;
mountSettlementConstruction(world, cold.storage, { includePack3: true, allowCompactPack1: true });
const [{ contract, route, publicCell }] = inspectSnowVillageWorkplaces(world, stage.plots);
let player = { x: publicCell[0] + .5, feet: publicCell[1], z: publicCell[2] + .5, onGround: true };
const staff = { registrationRevision: 1, placementRevision: 1, intent: contract.intents.rest[0],
  actor: { grounded: true, position: route.at(-1) } };
const ports = { indexedDB: coldJournal.indexedDB, storage: cold.storage, getWorld: () => world,
  isCurrent: () => true, readPlayer: () => player, readCitizen: () => staff, canTrade: () => true };
const workerOwner = await openOrdinarySettlement(ports, archivedLocation.scope);
const worker = workerOwner?.citizens.find(citizen => citizen.id.endsWith(':r1-farm-barn-snow-small-003:barn-worker'));
assert.deepEqual([worker?.registrationRevision, worker?.placementRevision, worker?.createWorkday().restored], [1, 1, true]);
assert.equal(worker.readCompletedCycles(), 1);
assert.equal(workerOwner.isTradeAvailable(), true);
const shop = await workerOwner.openCommerce();
assert.equal(shop.readWallet(), 880);
assert.equal(shop.readInventory().stock['artifice:material:threshed-grain'], 1);
assert.deepEqual(shop.readOffers(), { ok: true, rows: [{ offerId: 'sell', label: 'Sell Threshed Grain' }] });
const quote = await shop.requestQuote('sell');
assert.ok(quote.ok && quote.totalUnits > 0 && quote.currencyLabel === 'coins');
player = { ...player, x: player.x + 1 };
assert.equal(workerOwner.isTradeAvailable(), false);
assert.equal(await workerOwner.openCommerce(), null);
assert.deepEqual(coldJournal.databases, originalJournal);
assert.deepEqual(cold.values, new Map(archivedEntries));
assert.equal(await openOrdinarySettlement({ ...ports, isCurrent: () => false }, scope), null);
const [database] = coldJournal.databases.values(), rows = database.get('profiles');
const combinedKey = [...rows.keys()].find(key => key.includes('combined-civ-placement-v1'));
const combinedBytes = rows.get(combinedKey);
assert.equal(sha256(combinedBytes), paid.receiptSha256);
const combined = JSON.parse(combinedBytes);
assert.equal(combined.revision, 7);
for (const altered of [{ turns: 1 }, { origin: [origin[0] + 1, ...origin.slice(1)] }, { sourceVersion: '0'.repeat(64) }]) {
  const forged = structuredClone(combined);
  const outcome = JSON.parse(forged.receipts[0].outcome);
  Object.assign(outcome.placements[0], altered);
  forged.receipts[0].outcome = JSON.stringify(outcome);
  rows.set(combinedKey, JSON.stringify(forged));
  assert.equal(await verifyOrdinarySettlementLocation(coldJournal.indexedDB, location, current), false);
  assert.equal(await openOrdinarySettlement(ports, scope), null);
}
rows.set(combinedKey, combinedBytes);
assert.equal(world.set(...road.road[0].at, 0), true);
assert.equal(await openOrdinarySettlement(ports, scope), null);
assert.deepEqual(cold.values, new Map(archivedEntries));
assert.deepEqual(coldJournal.databases, originalJournal);

const stock = await openOrdinaryDesertProduction({ assets: new URL('http://catalog.invalid/'),
  async fetcher(url) {
    const bytes = await readFile(new URL('../assets/civilization' + new URL(url).pathname, import.meta.url));
    return new Response(bytes);
  } });
assert.equal(stock.qualifiedVersions, 210);
assert.equal(stock.catalog.query({}).length, 3030);
assert.ok(!stock.catalog.query({ biome: 'snow', settlement: 'village' }).some(row => row.canonicalId === canonicalId));
for (const id of [scope.site, 'civ:surface-v1:38612:-4:2']) {
  const generic = openSettlementCatalogOffer({ catalog: stock.catalog, site: { id, classification: 'village', biome: 'snow' },
    isGeographicallyEligible: () => true });
  assert.equal(generic.ok, true);
  assert.ok(!generic.candidates(0, []).some(row => row.canonicalId === canonicalId));
  assert.equal(generic.plan(stock.catalog.get(canonicalId), { origin, turns }), null);
}
assert.equal(await stock.catalog.loadBlueprint(canonicalId, { settlement: 'village', version: sourceVersion }), null);
console.log(JSON.stringify({
  canonicalId, sourceVersion, scope, origin, turns, originalPavers: location.roads.length, scopedOffers: 1,
  genericQualifiedVersions: stock.qualifiedVersions, originalVersions: stock.catalog.query({}).length,
  genuineOwnerRecovery: recovered.state, paidArchiveRecoveredReadOnly: true,
  worker: { id: worker.id, registrationRevision: worker.registrationRevision, placementRevision: worker.placementRevision },
  commerce: { existingLedgerRevision: combined.revision, purse: shop.readWallet(), nativeSellQuote: quote.totalUnits },
  denied: ['changed placement', 'changed paving', 'other Snow Village', 'aliased name', 'wrong road order', 'lost writer',
    'adjacent counter cell', 'changed turn', 'changed origin', 'changed version', 'missing paver'],
}));
