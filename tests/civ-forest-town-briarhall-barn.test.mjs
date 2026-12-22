import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { barnProductionForStockPolicy, deliveryStockForPolicy } from '../src/age-of-discovery/commerce-settlement.mjs';
import { openBarnStockCommerce } from '../src/civilization/barn-stock-commerce.mjs';
import { openForestSettlementServices } from '../src/civilization/ordinary-desert-village.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { admittedBriarhallTownPlot, briarhallCuringBarn, originalFiberBarns } from '../src/civilization/original-fiber-barns.mjs';
import { forestLumberyardWorkday } from '../src/civilization/original-forest-lumberyard.mjs';
import { elderwillowBathSanctuary } from '../src/civilization/original-forest-bathhouses.mjs';
import { isSettlementSizeEligible } from '../src/civilization/settlement-catalog-offer.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';

// Exact original: Builder adcdef73 roadmap-1b/m2-community-expansion.mjs buildBriarhallCuringBarn(), also the unified catalog's inspectBlueprint.
const version = 'f832eecbb32a04eeaf92222c3199e81fb1a549216fb604740ec10385edd435a0';
const evidence = name => new URL('../docs/developer-checkpoints/evidence/' + name, import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const briarhall = Object.freeze({ canonicalId: briarhallCuringBarn.canonicalId, sourceVersion: version, turns: 0, origin: [0, 0, 0] });
const yard = Object.freeze({ canonicalId: forestLumberyardWorkday.canonicalId, sourceVersion: forestLumberyardWorkday.sourceVersion, turns: 0, origin: [60, 0, 0] });
const bath = Object.freeze({ canonicalId: elderwillowBathSanctuary.canonicalId, sourceVersion: elderwillowBathSanctuary.sourceVersion, turns: 0, origin: [0, 0, 60] });
const house = Object.freeze({ canonicalId: 'r1:house:enchanted-forest:small:001', sourceVersion: '1'.repeat(64), turns: 0, origin: [90, 0, 0] });
const drift = plot => ({ ...plot, sourceVersion: plot.sourceVersion.slice(0, -1) + (plot.sourceVersion.endsWith('0') ? '1' : '0') });
const sites = { city: 'civ:surface-v1:1467945716:-8:0', town: 'civ:surface-v1:1467945716:5:1', village: 'civ:surface-v1:180:4:-2' };
const receipts = site => ({ scope: { site, seed: 1467945716, generator: 'mythwrought-world-ascension-v120' } });
const ports = (current = true) => ({ isCurrent: () => current, canTrade: () => true,
  getWorld() { throw Error('world read past a gate'); } });
// Hypothetical exact Town admission reduced to gate fields; not an actual admission or installed job proof.
const townRow = Object.freeze({ canonicalId: briarhall.canonicalId, sourceVersion: version, biome: 'enchanted-forest',
  category: 'farm-barn', size: 'large', settlements: ['town'], placement: { orientations: [0] } });
const catalogOf = row => ({ get: id => id === briarhall.canonicalId ? row : null });
const admittedTown = catalogOf(townRow);

function recorder({ yardOpens = true, barnOpens = true, stockOpens = true } = {}) {
  const calls = [];
  return { calls,
    workplaces: async (_ports, _receipts, { contracts }) => {
      calls.push(['workplaces', contracts.map(contract => contract.key)]);
      return contracts.flatMap(contract => contract === forestLumberyardWorkday ?
        yardOpens ? [{ citizen: 'lumber-worker', occupation: 'lumber-worker' }] : [] :
        contract === briarhallCuringBarn ? barnOpens ? [{ citizen: 'briarhall-barn-worker', occupation: 'barn-worker',
          canonicalId: contract.canonicalId, sourceVersion: contract.sourceVersion }] : [] :
        [{ citizen: 'bath-attendant', occupation: 'bath-attendant', observe: () => null }]);
    },
    barnStock: async (_ports, _receipts, barn, terms) => {
      calls.push(['barnStock', barn.canonicalId, terms]);
      return stockOpens ? { label: terms.label, commerce: { merchantId: barn.canonicalId }, isTradeAvailable: () => true } : null;
    },
    residents: async () => ['resident'] };
}

test('the rebuilt original hashes to the exact version, sits in Alpha, and its authored worker uses its own rooms', async () => {
  const bytes = gunzipSync(await readFile(evidence('2026-12-22/briarhall-f832eecb-builder-adcdef73.json.gz')));
  assert.equal(sha(bytes), version);
  const blueprint = JSON.parse(bytes);
  assert.deepEqual([blueprint.id, blueprint.category, blueprint.biome, blueprint.size ?? 'large'], [briarhall.canonicalId, 'farm-barn', 'enchanted-forest', 'large']);
  const [, scopeVersion, disposition] = alphaBuildingScope.originals.find(([id]) => id === briarhall.canonicalId);
  assert.deepEqual([scopeVersion, disposition], [version, 'alpha']);
  assert.ok(allowsNewAlphaBuilding({ canonicalId: briarhall.canonicalId, sourceVersion: version }));
  assert.equal(briarhallCuringBarn.sourceVersion, version);
  const rooms = new Map(blueprint.rooms.map(room => [room.id, room]));
  const inside = (id, [x, y, z]) => { const { min, max } = rooms.get(id);
    return x >= min[0] && x <= max[0] + 1 && y >= min[1] && y <= max[1] && z >= min[2] && z <= max[2] + 1; };
  assert.ok(inside('wagon-load-transverse', briarhallCuringBarn.publicCell));
  assert.ok(inside('east-plant-fiber-hall', briarhallCuringBarn.routeOffset[0]));
  assert.ok(inside('wagon-load-transverse', briarhallCuringBarn.routeOffset.at(-1)));
});

test('prior native evidence: the authored worker walk and a real Forest placement, both on this exact version', async () => {
  const bindings = await readFile(evidence('2026-12-14/original-v1194-three-forest-runtime-bindings-native.json.gz'));
  assert.equal(sha(bindings), '569dd99e77136295e0cba36729b7111a25223481e03607b3d991121065cff96d');
  const row = JSON.parse(gunzipSync(bindings)).results.find(result => result.canonicalId === briarhall.canonicalId);
  assert.deepEqual([row.state, row.sourceVersion, row.placement.orientations, row.workday.occupation, row.workday.liveCoverage],
    ['native-compatible', version, [0], 'barn-worker', true]);
  assert.deepEqual([row.workday.visitor.cell, row.workday.route], [briarhallCuringBarn.publicCell, briarhallCuringBarn.routeOffset]);
  assert.deepEqual(row.workday.verifiedMovementTicks, [622, 622]);
  const terrain = JSON.parse(await readFile(evidence('2026-12-14/original-v1194-three-forest-western-terrain-native.json')));
  const placed = terrain.results.find(result => result.canonicalId === briarhall.canonicalId);
  assert.deepEqual([terrain.site.biome, placed.state, placed.sourceVersion, placed.accepted.turns, placed.accepted.interiors.occupation],
    ['enchanted-forest', 'native-placement', version, 0, 'barn-worker']);
});

test('its stock is the existing Briarhall fiber policy on the shared barn terms, and nothing else', async () => {
  const supply = barnProductionForStockPolicy(briarhallCuringBarn.stockPolicyRevision);
  assert.deepEqual({ ...supply }, { canonicalId: briarhall.canonicalId, itemId: 'artifice:material:plant-fiber', capacity: 8 });
  assert.deepEqual(deliveryStockForPolicy('adventure:ad6:briarhall-fiber-v1'), supply);
  const fernhook = barnProductionForStockPolicy(originalFiberBarns[0].stockPolicyRevision);
  assert.deepEqual([fernhook.itemId, fernhook.capacity], [supply.itemId, supply.capacity]);
  // The shared barn owner refuses another building's barn under this policy before touching storage.
  assert.equal(await openBarnStockCommerce(ports(), receipts(sites.town), { canonicalId: originalFiberBarns[0].canonicalId },
    { stockPolicyRevision: briarhallCuringBarn.stockPolicyRevision }), null);
});

test('the roster gives a large original no Village weight, so Town is its first permitted class', async () => {
  assert.deepEqual(['village', 'town', 'city'].map(classification => isSettlementSizeEligible(classification, 'large')), [false, true, true]);
  const assets = new URL('../assets/civilization/', import.meta.url);
  const url = new URL('http://localhost/assets/civilization/');
  const { catalog } = await openOrdinaryDesertProduction({ assets: url, async fetcher(asset) {
    return new Response(await readFile(new URL(new URL(asset).pathname.slice(url.pathname.length), assets)));
  } });
  // The independently owner-reviewed original is now admitted only for Towns.
  assert.deepEqual(catalog.get(briarhall.canonicalId)?.settlements, ['town']);
  assert.deepEqual(admittedBriarhallTownPlot([briarhall], catalog), briarhall);
});

test('the Town gate takes only the exact admitted version and orientation', () => {
  assert.deepEqual(admittedBriarhallTownPlot([house, briarhall], admittedTown), briarhall);
  for (const [plots, rows] of [
    [[drift(briarhall)], admittedTown], [[{ ...briarhall, turns: 1 }], admittedTown], [[house, yard], admittedTown],
    [[briarhall], null], [[briarhall], catalogOf({ ...townRow, settlements: ['village'] })],
    [[briarhall], catalogOf({ ...townRow, settlements: ['city'] })], [[briarhall], catalogOf({ ...townRow, sourceVersion: '0'.repeat(64) })],
    [[briarhall], catalogOf({ ...townRow, placement: { orientations: [1] } })], [[briarhall], catalogOf({ ...townRow, biome: 'temperate' })],
  ]) assert.equal(admittedBriarhallTownPlot(plots, rows), null);
});

test('a Forest Town opens the Briarhall worker and its fiber counter beside the lumberyard', async () => {
  const rec = recorder();
  const town = await openForestSettlementServices(ports(), receipts(sites.town), [house, yard, briarhall], 'town', { ...rec, catalog: admittedTown });
  assert.deepEqual(town.citizens, ['resident', 'lumber-worker', 'briarhall-barn-worker']);
  assert.equal(town.isTradeAvailable(), true);
  assert.deepEqual(town.commerce, { merchantId: briarhall.canonicalId });
  assert.equal(town.commerceLabel, 'Briarhall Triple-Gallery Curing Barn');
  assert.deepEqual(rec.calls, [['workplaces', [forestLumberyardWorkday.key]], ['workplaces', ['briarhall']],
    ['barnStock', briarhall.canonicalId, { label: 'Briarhall Triple-Gallery Curing Barn', catalogRevision: 'civ:briarhall:wares-v1',
      valuationRevision: 'adventure:ad5:briarhall-v1', stockPolicyRevision: 'adventure:ad6:briarhall-fiber-v1' }]]);
});

test('each Forest Town service opens independently and none masks another', async () => {
  const barnOnly = await openForestSettlementServices(ports(), receipts(sites.town), [briarhall], 'town', { ...recorder({ yardOpens: false }), catalog: admittedTown });
  assert.deepEqual(barnOnly.citizens, ['resident', 'briarhall-barn-worker']);
  const noStock = await openForestSettlementServices(ports(), receipts(sites.town), [briarhall], 'town',
    { ...recorder({ yardOpens: false, stockOpens: false }), catalog: admittedTown });
  assert.deepEqual([noStock.citizens, noStock.isTradeAvailable(), noStock.openCommerce], [['resident', 'briarhall-barn-worker'], false, undefined]);
  const yardKept = await openForestSettlementServices(ports(), receipts(sites.town), [yard, briarhall], 'town', { ...recorder({ barnOpens: false }), catalog: admittedTown });
  assert.deepEqual([yardKept.citizens, yardKept.isTradeAvailable()], [['resident', 'lumber-worker'], false]);
  const all = await openForestSettlementServices(ports(), receipts(sites.town), [yard, bath, briarhall], 'town',
    { ...recorder(), catalog: admittedTown, bathAuthorized: true });
  assert.deepEqual(all.citizens, ['resident', 'lumber-worker', 'bath-attendant', 'briarhall-barn-worker']);
  assert.equal(typeof all.readWarmRoom, 'function');
  assert.equal(await openForestSettlementServices(ports(), receipts(sites.town), [yard, briarhall], 'town',
    { ...recorder({ yardOpens: false, barnOpens: false }), catalog: admittedTown }), null);
});

test('Briarhall never opens in a Forest City or Village, uncataloged, drifted, or for a stale session', async () => {
  for (const [site, classification, plots, rows] of [
    [sites.city, 'city', [briarhall], admittedTown], [sites.town, 'town', [briarhall], null],
    [sites.town, 'town', [briarhall], catalogOf({ ...townRow, settlements: ['village'] })],
    [sites.town, 'town', [drift(briarhall)], admittedTown], [sites.town, 'town', [{ ...briarhall, turns: 2 }], admittedTown],
  ]) {
    const rec = recorder({ yardOpens: false });
    assert.equal(await openForestSettlementServices(ports(), receipts(site), plots, classification, { ...rec, catalog: rows }), null);
    assert.ok(!rec.calls.some(([kind, keys]) => kind === 'barnStock' || kind === 'workplaces' && keys.includes('briarhall')));
  }
  assert.equal(await openForestSettlementServices(ports(), receipts(sites.village), [briarhall], 'village', { ...recorder(), catalog: admittedTown }), null);
  assert.equal(await openForestSettlementServices(ports(false), receipts(sites.town), [yard, briarhall], 'town', { ...recorder(), catalog: admittedTown }), null);
});

import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { isExactBriarhallTownPlot } from '../src/civilization/original-fiber-barns.mjs';
import { isForestTownInnPlot } from '../src/civilization/regional-town-services.mjs';
test('the shared Forest Town scheduler opens four independent role slots exactly once and keeps every service', async () => {
  const hc=originalRegionalInns.find(c=>c.key==='hawthorn'), hw={canonicalId:hc.canonicalId,sourceVersion:hc.sourceVersion,turns:hc.turns,origin:[90,0,90]};
  const hrow={canonicalId:hc.canonicalId,sourceVersion:hc.sourceVersion,biome:'enchanted-forest',category:'inn',settlements:['town'],placement:{orientations:[hc.turns]}};
  const catalog={get:id=>id===hw.canonicalId?hrow:admittedTown.get(id)};
  assert(isExactBriarhallTownPlot(briarhall)&&isForestTownInnPlot(hw));assert(!isExactBriarhallTownPlot(drift(briarhall))&&!isForestTownInnPlot(drift(hw)));
  const rec=recorder();let innCalls=0;
  const lodging=async (_ports,_receipts,plots,source)=>{innCalls++;assert(source===catalog);assert(plots.some(isForestTownInnPlot));return {citizen:'hawthorn-innkeeper',lodging:{readOffer:()=> 'offer',readRest:()=> 'rest'}};};
  const town=await openForestSettlementServices(ports(),receipts(sites.town),[yard,bath,briarhall,hw],'town',{...rec,catalog,bathAuthorized:true,lodging});
  assert.deepEqual(town.citizens,['resident','lumber-worker','bath-attendant','briarhall-barn-worker','hawthorn-innkeeper']);
  assert.equal(new Set(town.citizens).size,town.citizens.length);assert.equal(innCalls,1);
  assert.equal(rec.calls.filter(([kind,keys])=>kind==='workplaces'&&keys.includes('briarhall')).length,1);
  assert.equal(rec.calls.filter(([kind])=>kind==='barnStock').length,1);
  assert.equal(town.isTradeAvailable(),true);assert.equal(town.commerce.merchantId,briarhall.canonicalId);
  assert.deepEqual([typeof town.readWarmRoom,town.readLodgingOffer(),town.readGuestRest()],['function','offer','rest']);
});
test('Briarhall stock refusal does not disable Hawthorn lodging, and lodging refusal does not disable Briarhall stock',async()=>{
  const hc=originalRegionalInns.find(c=>c.key==='hawthorn'), hw={canonicalId:hc.canonicalId,sourceVersion:hc.sourceVersion,turns:hc.turns,origin:[90,0,90]};
  const inn={citizen:'hawthorn-innkeeper',lodging:{readOffer:()=> 'offer',readRest:()=> 'rest'}};
  const a=await openForestSettlementServices(ports(),receipts(sites.town),[briarhall,hw],'town',{...recorder({yardOpens:false,stockOpens:false}),catalog:admittedTown,lodging:async()=>inn});
  assert.deepEqual(a.citizens,['resident','briarhall-barn-worker','hawthorn-innkeeper']);assert.equal(a.readLodgingOffer(),'offer');assert.equal(a.isTradeAvailable(),false);
  const b=await openForestSettlementServices(ports(),receipts(sites.town),[briarhall,hw],'town',{...recorder({yardOpens:false}),catalog:admittedTown,lodging:async()=>null});
  assert.deepEqual(b.citizens,['resident','briarhall-barn-worker']);assert.equal(b.readLodgingOffer,undefined);assert.equal(b.isTradeAvailable(),true);
});

test('Forest Town commerce exposes late venue label and late stock host without freezing either getter', async () => {
  const rec = recorder({yardOpens:false});
  let available = false, host;
  const expected = {merchantId:briarhall.canonicalId, itemId:'artifice:material:plant-fiber'};
  const town = await openForestSettlementServices(ports(),receipts(sites.town),[briarhall],'town',{
    ...rec,catalog:admittedTown,barnStock:async (_ports,_receipts,barn,terms)=>({
      label:terms.label,get commerce(){return host;},isTradeAvailable:()=>available,
      openCommerce:async()=>{await Promise.resolve();host=expected;return host;}
    })
  });
  assert.equal(town.isTradeAvailable(),false);assert.equal(town.commerceLabel,undefined);assert.equal(town.commerce,undefined);
  available=true;assert.equal(town.isTradeAvailable(),true);assert.equal(town.commerceLabel,'Briarhall Triple-Gallery Curing Barn');
  assert.strictEqual(await town.openCommerce(),expected);assert.strictEqual(town.commerce,expected);
  assert.equal(town.commerceLabel,'Briarhall Triple-Gallery Curing Barn');
  available=false;assert.equal(town.isTradeAvailable(),false);assert.strictEqual(town.commerce,expected);
});
