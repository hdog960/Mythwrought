import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { inspectVillageWorkplaces, openVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { openForestSettlementServices } from '../src/civilization/ordinary-desert-village.mjs';
import { elderwillowBathSanctuary, isExactElderwillowPlot, ordinaryForestSettlementBaths, originalForestBathhouses }
  from '../src/civilization/original-forest-bathhouses.mjs';
import { admittedElderwillowTownPlot, authorizesElderwillowTownService } from '../src/civilization/elderwillow-town-capability.mjs';
import { villagePlacementReceiptReference } from '../src/civilization/placement-stage.mjs';
import { ordinaryDiscoveryBiomes } from '../src/civilization/ordinary-settlement-generation.mjs';
import { forestLumberyardWorkday } from '../src/civilization/original-forest-lumberyard.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';

// Exact original: Builder adcdef73 roadmap-1b/m2-next-regions.mjs elderwillowCanopyBath(), also the unified catalog's inspectBlueprint.
const version = 'c06a877f56990a126387edb4966e4cea759c10e2b5f04d76b2351726f364fedc';
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-22/elderwillow-c06a877f-builder-adcdef73.json.gz', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const bath = Object.freeze({ canonicalId: 'r1:bathhouse:enchanted-forest:large:001', sourceVersion: version, turns: 0, origin: [0, 0, 0] });
const yard = Object.freeze({ canonicalId: forestLumberyardWorkday.canonicalId, sourceVersion: forestLumberyardWorkday.sourceVersion, turns: 0, origin: [40, 0, 0] });
const house = Object.freeze({ canonicalId: 'r1:house:enchanted-forest:small:001', sourceVersion: '1'.repeat(64), turns: 0, origin: [80, 0, 0] });
const moonfern = Object.freeze({ canonicalId: originalForestBathhouses[0].canonicalId, sourceVersion: originalForestBathhouses[0].sourceVersion, turns: 0, origin: [0, 0, 40] });
const drift = plot => ({ ...plot, sourceVersion: plot.sourceVersion.slice(0, -1) + '0' });
const sites = { city: 'civ:surface-v1:1467945716:-8:0', town: 'civ:surface-v1:1467945716:5:1', village: 'civ:surface-v1:180:4:-2' };
const receipts = site => ({ scope: { site, seed: 1467945716, generator: 'mythwrought-world-ascension-v120' } });
const ports = (canTrade = true) => ({ isCurrent: () => true, canTrade: () => canTrade,
  getWorld() { throw Error('world read past a gate'); } });

// The shared owner is replaced by a recorder so the composer branch itself is under test; the real owner's gates are tested below.
function recorder({ yardOpens = true, bathOpens = true, bathAtStation = true } = {}) {
  const calls = [];
  return { calls, bathAuthorized: true, workplaces: async (_ports, _receipts, { biome, contracts }) => {
    calls.push([biome, contracts.map(contract => contract.key)]);
    return contracts.flatMap(contract => contract === forestLumberyardWorkday ?
      yardOpens ? [{ citizen: 'lumber-worker', occupation: 'lumber-worker' }] : [] :
      bathOpens ? [{ citizen: 'bath-attendant', occupation: 'bath-attendant', canonicalId: contract.canonicalId,
        observe: () => bathAtStation ? { service: 'bathhouse', canonicalId: contract.canonicalId } : null }] : []);
  }, residents: async () => ['resident'] };
}

test('the rebuilt original hashes to the exact version and keeps the stock attendant binding', () => {
  const bytes = gunzipSync(readFileSync(evidence));
  assert.equal(sha(bytes), version);
  const blueprint = JSON.parse(bytes);
  assert.equal(blueprint.id, bath.canonicalId);
  const rooms = new Map(blueprint.rooms.map(room => [room.id, room]));
  const inside = (id, [x, , z]) => { const { min, max } = rooms.get(id); return x >= min[0] && x <= max[0] && z >= min[2] && z <= max[2]; };
  assert.equal(elderwillowBathSanctuary.sourceVersion, version);
  assert.deepEqual(ordinaryForestSettlementBaths, [elderwillowBathSanctuary]);
  assert.equal(elderwillowBathSanctuary.occupation, 'bath-attendant');
  assert.equal(elderwillowBathSanctuary.registryGeneration, undefined, 'Town and City use the existing Forest attendant registry');
  assert.equal(elderwillowBathSanctuary.routeOffset.length, 41);
  assert.equal(sha(JSON.stringify(elderwillowBathSanctuary.routeOffset)), '763e8a34e4936a56dc2211d9ba66b32f90603f6259eb7f4f2fc7e3a89a2296ee');
  assert.ok(inside('rear-dressing-vault', elderwillowBathSanctuary.routeOffset[0]));
  assert.ok(inside('west-therapy-pavilion', elderwillowBathSanctuary.publicCell));
  assert.deepEqual(Object.values(sites).map(settlementClassForSite), ['city', 'town', 'village']);
});

test('a Forest Town opens the stock lumberyard and the exact Elderwillow attendant together', async () => {
  const { calls, workplaces, residents, bathAuthorized } = recorder();
  const town = await openForestSettlementServices(ports(), receipts(sites.town), [house, yard, bath], 'town', { workplaces, residents, bathAuthorized });
  assert.deepEqual(calls.sort(), [['enchanted-forest', ['elderwillow-bath-sanctuary']], ['enchanted-forest', ['forest-lumberyard']]]);
  assert.deepEqual(town.citizens, ['resident', 'lumber-worker', 'bath-attendant']);
  assert.equal(town.readWarmRoom().canonicalId, bath.canonicalId);
  assert.equal(town.isTradeAvailable(), false);
});

test('a Forest City stays closed even with a Town authorization flag', async () => {
  const { calls, workplaces, residents, bathAuthorized } = recorder();
  const city = await openForestSettlementServices(ports(), receipts(sites.city), [house, bath], 'city', { workplaces, residents });
  assert.deepEqual(calls, []);
  assert.equal(city, null);
});

test('neither service masks the other, and the Town lumberyard result is unchanged without the bath', async () => {
  const yardOnly = recorder();
  const town = await openForestSettlementServices(ports(), receipts(sites.town), [house, yard], 'town', yardOnly);
  assert.deepEqual(yardOnly.calls, [['enchanted-forest', ['forest-lumberyard']]]);
  assert.deepEqual(Object.keys(town).sort(), ['citizens', 'isCurrent', 'isTradeAvailable', 'site']);
  assert.deepEqual(town.citizens, ['resident', 'lumber-worker']);
  const yardRefused = recorder({ yardOpens: false });
  assert.deepEqual((await openForestSettlementServices(ports(), receipts(sites.town), [yard, bath], 'town', yardRefused)).citizens,
    ['resident', 'bath-attendant']);
  const bathRefused = recorder({ bathOpens: false });
  assert.deepEqual((await openForestSettlementServices(ports(), receipts(sites.town), [yard, bath], 'town', bathRefused)).citizens,
    ['resident', 'lumber-worker']);
  const both = recorder({ yardOpens: false, bathOpens: false });
  assert.equal(await openForestSettlementServices(ports(), receipts(sites.town), [yard, bath], 'town', both), null);
  assert.equal(await openForestSettlementServices(ports(), receipts(sites.city), [bath], 'city', recorder({ bathOpens: false })), null);
});

test('a Forest Town without bath authorization still opens the existing lumberyard', async () => {
  const options = {...recorder(), bathAuthorized:false};
  const owner = await openForestSettlementServices(ports(), receipts(sites.town), [yard,bath], 'town', options);
  assert.deepEqual(owner.citizens, ['resident','lumber-worker']);
  assert.equal(owner.readWarmRoom, undefined);
});
test('the bath is served only while trade is open and the attendant stands at the station', async () => {
  const away = recorder({ bathAtStation: false });
  assert.equal((await openForestSettlementServices(ports(), receipts(sites.town), [bath], 'town', away)).readWarmRoom(), null);
  const closed = recorder();
  assert.equal((await openForestSettlementServices(ports(false), receipts(sites.town), [bath], 'town', closed)).readWarmRoom(), null);
});

test('drifted, turned or other Forest baths, villages, mixed biomes and empty plots never reach the bath opener', async () => {
  for (const [classification, plots] of [['city', [drift(bath)]], ['city', [{ ...bath, turns: 1 }]], ['city', [moonfern]],
    ['town', [yard, drift(bath)]], ['town', [yard, moonfern]], ['village', [yard, bath]], ['city', []],
    ['city', [bath, { ...house, canonicalId: 'r1:house:desert:small:001' }]]]) {
    const { calls, workplaces, residents, bathAuthorized } = recorder();
    const result = await openForestSettlementServices(ports(), receipts(sites[classification]), plots, classification, { workplaces, residents });
    assert.ok(!calls.some(([, keys]) => keys.includes('elderwillow-bath-sanctuary')), JSON.stringify([classification, plots]));
    if (classification === 'city' || classification === 'village') assert.equal(result, null);
  }
  assert.ok(isExactElderwillowPlot(bath));
  assert.ok(![drift(bath), { ...bath, turns: 1 }, moonfern, null].some(isExactElderwillowPlot));
});

test('the real shared owner refuses a drifted or turned Elderwillow and a foreign receipt before any world read', async () => {
  // A real v120 generator so the owner's reader builds; every voxel or layer read throws.
  const refuse = () => { throw Error('world read past the owner gate'); };
  const world = { generationProfile: { generator: 'mythwrought-world-ascension-v120' }, get: refuse, getPack2State: refuse,
    get manual14Layer() { return refuse(); }, get pack5Layer() { return refuse(); } };
  assert.deepEqual(inspectVillageWorkplaces(world, [drift(bath)], ordinaryForestSettlementBaths), []);
  assert.deepEqual(inspectVillageWorkplaces(world, [{ ...bath, turns: 1 }], ordinaryForestSettlementBaths), []);
  const placement = { request: { evidence: JSON.stringify({ site: sites.town, seed: 1, generator: 'other', digest: 'a'.repeat(64) }) }, outcome: {} };
  assert.deepEqual(await openVillageWorkplaces({ getWorld: () => world, isCurrent: () => true },
    { ...receipts(sites.town), placement, placementSha256: 'a'.repeat(64) }, { biome: 'enchanted-forest', contracts: ordinaryForestSettlementBaths }), []);
});

const townScope={site:'civ:surface-v1:167826651:-3:-4',seed:167826651,generator:'mythwrought-world-ascension-v120'};
const nativeBath={...bath,origin:[-1920,4,-2766]};
function gateFixture(scope=townScope, plots=[nativeBath]){
 const placementSha256='a'.repeat(64),pavedStageSha256='b'.repeat(64);
 const evidence=villagePlacementReceiptReference(scope,placementSha256);
 const road=villagePlacementReceiptReference(scope,pavedStageSha256,'road');
 const placement={claim:scope.site,revision:1,request:{source:'civ:placement',evidence},outcome:JSON.stringify({reference:evidence,placements:plots})};
 const paving={claim:scope.site+':road',revision:2,request:{source:'civ:road',expectedRevision:1,evidence:road},outcome:road};
 return {scope,placement,paving,placementSha256,pavedStageSha256};
}
const entry={canonicalId:bath.canonicalId,category:'bathhouse',biome:'enchanted-forest',sourceVersion:version,settlements:['town'],
 placement:{canonicalId:bath.canonicalId,sourceVersion:version,orientations:[0]}};
const asCatalog=e=>({get:id=>id===bath.canonicalId?e:null});
test('exact existing Town paired receipt and catalog admission authorize the original plot but not fresh discovery',()=>{
 assert.deepEqual(admittedElderwillowTownPlot(gateFixture(),asCatalog(entry)),nativeBath);
 for(const e of [null,{...entry,settlements:['village']},{...entry,settlements:['city']},{...entry,sourceVersion:'f'.repeat(64)},
   {...entry,placement:{...entry.placement,orientations:[1]}}])
   assert.equal(admittedElderwillowTownPlot(gateFixture(),asCatalog(e)),null);
 assert.deepEqual(ordinaryDiscoveryBiomes('town'),['desert']);
 assert(!ordinaryDiscoveryBiomes('city').includes('enchanted-forest'));
});
test('misbound roads, wrong settlements, source drift and mixed receipts refuse before world lookup',()=>{
 const noWorld={get(){throw Error('must refuse before reading the world');}};
 for(const wrong of [
   gateFixture({...townScope,site:sites.city,seed:1467945716}),
   gateFixture(townScope,[drift(nativeBath)]),gateFixture(townScope,[{...nativeBath,turns:1}]),
   gateFixture(townScope,[nativeBath,{...house,canonicalId:'r1:house:desert:small:001'}]),
   {...gateFixture(),paving:undefined},{...gateFixture(),pavedStageSha256:'c'.repeat(64)},
   {...gateFixture(),paving:{...gateFixture().paving,request:{...gateFixture().paving.request,expectedRevision:0}}}
 ])assert.equal(authorizesElderwillowTownService(noWorld,wrong,asCatalog(entry),[]),false);
});
test('live native walk accepts a connected paved Town frontage and rejects lost or isolated road blocks',()=>{
 const x=nativeBath.origin[0]+15,z=nativeBath.origin[2];
 const roads=[[x,3,z-2],[x+1,3,z-2]].map(p=>p.join(','));
 const paving=new Set(roads);
 const world={seed:townScope.seed,base:{generationProfile:{generator:townScope.generator}},
   get(a,b,c){return paving.has([a,b,c].join(','))?71:b<=3?3:0;},
   getPack2State(a,b,c){return paving.has([a,b,c].join(','))?{id:71,rotation:0}:null;}};
 assert.equal(authorizesElderwillowTownService(world,gateFixture(),asCatalog(entry),roads),true);
 paving.delete(roads[1]);
 assert.equal(authorizesElderwillowTownService(world,gateFixture(),asCatalog(entry),roads),false);
});
