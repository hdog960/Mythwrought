import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openForestSettlementServices } from '../src/civilization/ordinary-desert-village.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { forestLumberyardWorkday } from '../src/civilization/original-forest-lumberyard.mjs';
import { elderwillowBathSanctuary } from '../src/civilization/original-forest-bathhouses.mjs';
import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { inspectForestTownLodging, inspectMountainTownLodging, isForestTownInnPlot, openForestTownLodging }
  from '../src/civilization/regional-town-services.mjs';
import { readLodgingPolicy } from '../src/civilization/lodging-policy.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';

// Exact original: Builder adcdef73 unified/inns-and-taverns.mjs buildHawthornInn(), also the unified catalog's inspectBlueprint.
const version = '6e44cebb0a4d36b71cc53f133d5ad61e91fd12f1a5e844ea1b7afa76d8f586b1';
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-22/hawthorn-6e44cebb-builder-adcdef73.json.gz', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hawthornContract = originalRegionalInns.find(({ key }) => key === 'hawthorn');
const contractOf = key => originalRegionalInns.find(inn => inn.key === key);
const plotOf = (contract, origin = [0, 0, 0]) =>
  Object.freeze({ canonicalId: contract.canonicalId, sourceVersion: contract.sourceVersion, turns: contract.turns, origin });
const hawthorn = plotOf(hawthornContract);
const yard = Object.freeze({ ...plotOf(forestLumberyardWorkday, [60, 0, 0]), turns: 0 });
const bath = Object.freeze({ canonicalId: elderwillowBathSanctuary.canonicalId, sourceVersion: elderwillowBathSanctuary.sourceVersion, turns: 0, origin: [0, 0, 60] });
const house = Object.freeze({ canonicalId: 'r1:house:enchanted-forest:small:001', sourceVersion: '1'.repeat(64), turns: 0, origin: [90, 0, 0] });
const drift = plot => ({ ...plot, sourceVersion: plot.sourceVersion.slice(0, -1) + '0' });
const sites = { city: 'civ:surface-v1:1467945716:-8:0', town: 'civ:surface-v1:1467945716:5:1', village: 'civ:surface-v1:180:4:-2' };
const receipts = site => ({ scope: { site, seed: 1467945716, generator: 'mythwrought-world-ascension-v120' } });
const ports = (current = true) => ({ isCurrent: () => current, canTrade: () => true,
  getWorld() { throw Error('world read past a gate'); } });
// Every physical read goes through this world; a gate that refuses must refuse before it.
const untouchedWorld = new Proxy({}, { get() { throw Error('world read past a gate'); } });

let productionCatalog;
async function catalog() {
  if (productionCatalog) return productionCatalog;
  const assets = new URL('../assets/civilization/', import.meta.url);
  const url = new URL('http://localhost/assets/civilization/');
  ({ catalog: productionCatalog } = await openOrdinaryDesertProduction({ assets: url, async fetcher(asset) {
    return new Response(await readFile(new URL(new URL(asset).pathname.slice(url.pathname.length), assets)));
  } }));
  return productionCatalog;
}

// The shared owners are replaced by recorders so the composer branch itself is under test.
function recorder({ yardOpens = true, innOpens = true } = {}) {
  const calls = [];
  return { calls,
    workplaces: async (_ports, _receipts, { contracts }) => {
      calls.push(['workplaces', contracts.map(contract => contract.key)]);
      return contracts.flatMap(contract => contract === forestLumberyardWorkday ?
        yardOpens ? [{ citizen: 'lumber-worker', occupation: 'lumber-worker' }] :
        [] : [{ citizen: 'bath-attendant', occupation: 'bath-attendant', observe: () => null }]);
    },
    lodging: async (_ports, _receipts, plots, source) => {
      calls.push(['lodging', plots.map(plot => plot.canonicalId), Boolean(source)]);
      return innOpens ? { citizen: 'hawthorn-innkeeper', lodging: { readOffer: () => 'offer', readRest: () => 'rest' } } : null;
    },
    residents: async () => ['resident'] };
}

test('the rebuilt original hashes to the exact version and the stock contract sits in its authored rooms', async () => {
  const bytes = gunzipSync(await readFile(evidence));
  assert.equal(sha(bytes), version);
  const blueprint = JSON.parse(bytes);
  assert.deepEqual([blueprint.id, blueprint.category, blueprint.biome], [hawthornContract.canonicalId, 'inn', 'enchanted-forest']);
  assert.equal(hawthornContract.sourceVersion, version);
  const rooms = new Map(blueprint.rooms.map(room => [room.id, room]));
  const inside = (id, [x, y, z]) => { const { min, max } = rooms.get(id);
    return x >= min[0] && x <= max[0] && y >= min[1] && y <= max[1] && z >= min[2] && z <= max[2]; };
  assert.ok(inside('reception', hawthornContract.publicCell) && hawthornContract.route.every(point => inside('reception', point)));
  assert.deepEqual(hawthornContract.rooms.map(room => [room.id, inside(room.id, room.bed)]), [['west-guest', true], ['east-guest', true]]);
  // Existing paid lodging terms bind by exact version and orientation; nothing new is priced here.
  assert.equal(readLodgingPolicy(hawthorn)?.canonicalId, hawthorn.canonicalId);
  assert.equal(readLodgingPolicy({ ...hawthorn, turns: 0 }), null);
  assert.deepEqual(Object.values(sites).map(settlementClassForSite), ['city', 'town', 'village']);
});

test('the production catalog admits Hawthorn for Towns at its one orientation, and only Hawthorn is bound', async () => {
  const source = await catalog();
  const entry = source.get(hawthorn.canonicalId);
  assert.deepEqual([entry.biome, entry.category, entry.sourceVersion, entry.placement.orientations], ['enchanted-forest', 'inn', version, [1]]);
  assert.ok(entry.settlements.includes('town'));
  assert.ok(isForestTownInnPlot(hawthorn));
  for (const refused of [drift(hawthorn), { ...hawthorn, turns: 0 }, plotOf(contractOf('alderlamps')), plotOf(contractOf('elmguard')),
    plotOf(contractOf('quarrystone')), null]) assert.equal(isForestTownInnPlot(refused), false);
  // Alderlamps is Village-only in the catalog; Elmguard is Town-admitted but has no native reception record, so it stays out.
  assert.deepEqual(source.get(contractOf('alderlamps').canonicalId).settlements, ['village']);
});

test('the Forest Town gate refuses before any world read', async () => {
  const source = await catalog();
  const villageOnly = { get: id => id === hawthorn.canonicalId ? { ...source.get(id), settlements: ['village'] } : source.get(id) };
  const wrongOrientation = { get: id => id === hawthorn.canonicalId ?
    { ...source.get(id), placement: { ...source.get(id).placement, orientations: [0] } } : source.get(id) };
  for (const [plots, rows] of [
    [[drift(hawthorn)], source], [[{ ...hawthorn, turns: 0 }], source], [[hawthorn], villageOnly], [[hawthorn], wrongOrientation],
    [[plotOf(contractOf('alderlamps')), plotOf(contractOf('elmguard'))], source], [[house, yard], source],
  ]) assert.equal(inspectForestTownLodging(untouchedWorld, plots, rows), null);
  // A Mountain inn never opens through the Forest gate, and Hawthorn never through the Mountain one.
  assert.equal(inspectForestTownLodging(untouchedWorld, [plotOf(contractOf('quarrystone'))], source), null);
  assert.equal(inspectMountainTownLodging(untouchedWorld, [hawthorn], source), null);
  assert.equal(await openForestTownLodging(ports(), receipts(sites.town), [hawthorn], null), null);
  assert.equal(await openForestTownLodging(ports(false), receipts(sites.town), [hawthorn], source), null);
});

test('a Forest Town opens the Hawthorn innkeeper with the stock lumberyard, and lodging reaches the settlement', async () => {
  const rec = recorder();
  const town = await openForestSettlementServices(ports(), receipts(sites.town), [house, yard, hawthorn], 'town',
    { ...rec, catalog: {} });
  assert.deepEqual(town.citizens, ['resident', 'lumber-worker', 'hawthorn-innkeeper']);
  assert.deepEqual([town.readLodgingOffer(), town.readGuestRest()], ['offer', 'rest']);
  assert.deepEqual(rec.calls, [['workplaces', [forestLumberyardWorkday.key]], ['lodging', [house, yard, hawthorn].map(p => p.canonicalId), true]]);
});

test('each Forest Town service opens independently and none masks another', async () => {
  const innOnly = await openForestSettlementServices(ports(), receipts(sites.town), [hawthorn], 'town',
    { ...recorder({ yardOpens: false }), catalog: {} });
  assert.deepEqual(innOnly.citizens, ['resident', 'hawthorn-innkeeper']);
  const yardKept = await openForestSettlementServices(ports(), receipts(sites.town), [yard, hawthorn], 'town',
    { ...recorder({ innOpens: false }), catalog: {} });
  assert.deepEqual(yardKept.citizens, ['resident', 'lumber-worker']);
  assert.equal(yardKept.readLodgingOffer, undefined);
  const withBath = await openForestSettlementServices(ports(), receipts(sites.town), [yard, bath, hawthorn], 'town',
    { ...recorder(), catalog: {}, bathAuthorized: true });
  assert.deepEqual(withBath.citizens, ['resident', 'lumber-worker', 'bath-attendant', 'hawthorn-innkeeper']);
  assert.equal(typeof withBath.readWarmRoom, 'function');
  assert.equal(await openForestSettlementServices(ports(), receipts(sites.town), [yard, hawthorn], 'town',
    { ...recorder({ yardOpens: false, innOpens: false }), catalog: {} }), null);
});

test('Hawthorn never opens in a Forest City, without the catalog, at a drifted version or for a stale session', async () => {
  for (const [site, classification, plots, options] of [
    [sites.city, 'city', [hawthorn], { catalog: {} }],
    [sites.town, 'town', [hawthorn], {}],
    [sites.town, 'town', [drift(hawthorn)], { catalog: {} }],
    [sites.town, 'town', [{ ...hawthorn, turns: 0 }], { catalog: {} }],
  ]) {
    const rec = recorder({ yardOpens: false });
    assert.equal(await openForestSettlementServices(ports(), receipts(site), plots, classification, { ...rec, ...options }), null);
    assert.ok(!rec.calls.some(([kind]) => kind === 'lodging'));
  }
  assert.equal(await openForestSettlementServices(ports(), receipts(sites.village), [hawthorn], 'village', { ...recorder(), catalog: {} }), null);
  assert.equal(await openForestSettlementServices(ports(false), receipts(sites.town), [yard, hawthorn], 'town', { ...recorder(), catalog: {} }), null);
});
