import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openCityServices, snowCityServices } from '../src/civilization/city-capability.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { openOriginalDesertShops, originalDesertShopWorkplaces } from '../src/civilization/original-desert-shop-workplaces.mjs';
import { openOriginalSunbarterMarketStaff } from '../src/civilization/original-sunbarter-market.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference, villagePlacementReceiptRoute,
  villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openOriginalDesertTemple } from '../src/civilization/settlement-temple.mjs';
import { snowLibrary } from '../src/civilization/snow-library-librarian.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/', import.meta.url);
const assets = new URL('../assets/civilization/', import.meta.url);
const packed = async name => gunzipSync(await readFile(new URL(name, evidence))).toString();
const { catalog } = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
  fetcher: async url => new Response(await readFile(new URL('.' + new URL(url).pathname, assets))) });
Object.defineProperty(navigator, 'locks', { value: { request: (name, options, run) => run({ name, mode: options.mode }) } });
const ids = city => city?.citizens.map(({ id }) => id).sort() ?? null;

/** Mount one signed City and issue the receipt that its placement owner records. */
function openCity(record, placements) {
  const scope = villagePlacementStageScope(record), { stage } = openVillagePlacementStage(record, scope);
  const storage = storageForVillageImage(scope.seed, stage.staged), { world } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(stage.staged, 'pack3'), allowCompactPack1: true });
  const placementSha256 = createHash('sha256').update(record).digest('hex');
  const receiptsFor = (site, digest = placementSha256) => {
    const reference = villagePlacementReceiptReference(site, digest, 'placement'), { source, claim } = villagePlacementReceiptRoute(reference);
    return { scope: site, placementSha256, placement: { claim, revision: 1, request: { source, evidence: reference },
      outcome: JSON.stringify({ reference, placements: placements ?? stage.plots }) } };
  };
  const saved = new Map(), { indexedDB } = nativeJournalDatabases();
  const ports = { indexedDB, storage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) },
    getWorld: () => world, readPlayer: () => null, readCitizen: () => null, isCurrent: () => true, canTrade: () => true };
  return { scope, stage, world, ports, receiptsFor, receipts: receiptsFor(scope) };
}

// Real stock workers, opened by their unmodified owners in the signed Desert City, stand in for separately built roles.
const staff = venues => venues.length ? { citizens: venues.map(({ citizen }) => citizen),
  venues: venues.flatMap(({ commerce }) => commerce ?? []), observe: () => null } : null;
const role = (canonicalId, open) => ({ canonicalId, sourceVersion: catalog.get(canonicalId).sourceVersion,
  turns: [0, 1, 2, 3], inspect: () => true, open });
const shop = canonicalId => role(canonicalId, async (ports, receipts) =>
  staff((await openOriginalDesertShops(ports, receipts, { catalog })).filter(row => row.canonicalId === canonicalId)));
const [bookshop, butcher, tailor] = ['bookshop', 'butcher', 'tailor'].map(type => shop('r2:' + type + ':desert:large:03'));
const market = role('r2:market-square:desert:large:03', async (...city) => staff(await openOriginalSunbarterMarketStaff(...city)));
const temple = role('r2:temple:desert:medium:05', (ports, receipts, plots) => {
  const altar = openOriginalDesertTemple(ports, receipts, plots);
  return altar && { temple: altar, observe: altar.read };
});

test('real workers open independently, whatever the other roles do', async () => {
  const { placement } = JSON.parse(await packed('2026-12-12/v550-desert-city-native-stage.json.gz'));
  const city = openCity(placement), { scope, world, ports, receipts, receiptsFor, stage } = city;
  const services = [bookshop, temple, butcher, market, tailor], options = { biome: 'desert', services };
  const open = (changes = {}) => openCityServices(ports, changes.receipts ?? receipts, changes.catalog ?? catalog, { ...options, ...changes.options });
  const at = suffix => scope.site + ':' + suffix;
  const people = { bookshop: [at('duneleaf:bookseller')], butcher: [at('carmineford:butcher')], tailor: [at('sandhem:tailor')],
    market: [at('sunbarter-eastern-stalls:market-vendor'), at('sunbarter-western-stalls:market-vendor')] };
  const everyone = Object.values(people).flat().sort(), without = name => everyone.filter(id => !people[name].includes(id));

  const all = await open();
  assert.deepEqual([ids(all), all.venues.length], [everyone, 4]);
  assert.equal(all.fields.temple, undefined, 'the temple stands at a turn its approval does not cover');

  const swap = (row, change) => ({ options: { services: services.map(service => service === row ? { ...row, ...change } : service) } });
  const named = [['bookshop', bookshop], ['butcher', butcher], ['tailor', tailor], ['market', market]];
  const warn = console.warn;
  console.warn = () => {};
  try {
    for (const [name, row] of named) for (const [reason, change] of [
      ['refuses', { open: async () => null }],
      ['fails', { open: async () => { throw Error('broken service'); } }],
      ['belongs to another site', { open: async () => ({ citizens: [{ id: scope.site + '0:worker' }] }) }],
      ['is another source version', { sourceVersion: '0'.repeat(64) }],
      ['was proven at another turn', { turns: [0] }],
    ]) {
      assert.deepEqual(ids(await open(swap(row, change))), without(name), name + ' ' + reason);
    }

    // One identity never opens twice. This receipt lists the tailor before the butcher, and the first to open keeps it.
    const claim = id => [{ id }, { id: at('second-hand') }], late = claim(people.tailor[0]), early = claim(people.butcher[0]);
    const after = await open(swap(butcher, { open: async () => ({ citizens: late }) }));
    assert.deepEqual([ids(after), after.citizens.includes(late[0])], [without('butcher'), false], 'the repeated role is refused whole');
    const before = await open(swap(tailor, { open: async () => ({ citizens: early }) }));
    assert.deepEqual([ids(before), before.citizens.includes(early[0])], [[...without('tailor'), at('second-hand')].sort(), true]);
  } finally { console.warn = warn; }

  // Block one real shop. Only its worker is missing, and clearing the floor brings that worker back.
  const contract = originalDesertShopWorkplaces.find(({ canonicalId }) => canonicalId === butcher.canonicalId);
  const cell = tradePlacementTransform(contract, stage.plots.find(({ canonicalId }) => canonicalId === butcher.canonicalId))(contract.route[1]);
  assert.equal(world.set(...cell, BLOCK.STONE), true);
  assert.deepEqual(ids(await open()), without('butcher'));
  world.set(...cell, BLOCK.AIR);
  assert.deepEqual(ids(await open()), everyone);

  const approval = change => ({ catalog: { ...catalog, get(id) {
    const entry = catalog.get(id);
    return id === butcher.canonicalId ? { ...entry, ...change } : entry;
  } } });
  for (const change of [{ sourceVersion: '0'.repeat(64) }, { settlements: ['village'] }, { placement: { orientations: [0] } }, { settlements: [], placement: null }])
    assert.deepEqual(ids(await open(approval(change))), without('butcher'), JSON.stringify(change));
  for (const change of [{ options: { biome: 'snow' } }, { options: { services: [] } }, { catalog: { get: () => null } },
    { receipts: receiptsFor(scope, '0'.repeat(64)) }, { receipts: receiptsFor({ ...scope, site: 'civ:surface-v1:32231:3:5' }) }])
    assert.equal(await open(change), null);
});

test('services open one at a time, within the catalog load limit', async () => {
  const { placement } = JSON.parse(await packed('2026-12-12/v550-desert-city-native-stage.json.gz'));
  const scope = villagePlacementStageScope(placement), { stage } = openVillagePlacementStage(placement, scope);
  const load = ({ canonicalId, sourceVersion }) => catalog.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion });
  const rows = [bookshop, butcher, tailor].map(row => ({ ...row, open: async (ports, receipts, [plot]) =>
    ({ citizens: [{ id: scope.site + ':' + (await load(plot)).id }] }) }));
  assert.equal((await Promise.allSettled(rows.map(load))).filter(({ status }) => status === 'rejected').length, 1, 'three at once exceed it');
  const reference = villagePlacementReceiptReference(scope, 'a'.repeat(64), 'placement');
  const receipts = { scope, placementSha256: 'a'.repeat(64), placement: { revision: 1, claim: scope.site, request: { source: 'civ:placement', evidence: reference },
    outcome: JSON.stringify({ reference, placements: stage.plots }) } };
  assert.equal((await openCityServices({ isCurrent: () => true }, receipts, catalog, { biome: 'desert', services: rows })).citizens.length, 3);
});

test('the exact Snow library opens beside other Snow roles, whether they open or refuse', async () => {
  const lot = '2026-12-22/original-snow-library-recorded-lot/', source = JSON.parse(await packed(lot + snowLibrary.sourceVersion + '.json.gz'));
  // Exact originals whose services are built separately. These openers are test doubles, not those services.
  const clerk = { canonicalId: 'r4:civic-hall:snow:medium:01', sourceVersion: 'e104fbaae7a122bb862c2a42a37701403c107106982b13a8616c7455cc1f6efc', turns: 0 };
  const smith = { canonicalId: 'r3:blacksmith:snow:medium:1', sourceVersion: '220e3a9cf9aec90da9840f0988a83270b1823575fe96de3966ee9aa872d2c596', turns: 0 };
  const record = await packed(lot + 'placement.json.gz'), [library] = openVillagePlacementStage(record, villagePlacementStageScope(record)).stage.plots;
  const plots = [{ ...clerk, origin: [5400, 9, 4332] }, library, { ...smith, origin: [5450, 9, 4332] }];
  const { ports, receipts, scope } = openCity(record, plots);
  // Every building here is only received for this test. Production still needs each typed City approval.
  const candidate = { get: id => { const plot = plots.find(({ canonicalId }) => canonicalId === id);
    return plot && { ...plot, name: null, settlements: ['city'], placement: { orientations: [plot.turns] } }; },
  loadBlueprint: async id => id === library.canonicalId ? source : null };
  const librarian = scope.site + ':library:librarian', worker = suffix => ({ id: scope.site + suffix });
  const open = (openClerk, openSmith) => openCityServices(ports, receipts, candidate, { biome: 'snow', services: [...snowCityServices.filter(
    ({ canonicalId }) => canonicalId === library.canonicalId), { ...clerk, inspect: () => true, open: openClerk }, { ...smith, inspect: () => true, open: openSmith }] });

  const warn = console.warn;
  console.warn = () => {};
  const council = { observe: () => null }, forge = { isTradeAvailable: () => false }, visit = { id: 'council' };
  const seated = async () => ({ citizens: [worker(':civic-hall:clerk')], civicLesson: council, observe: () => visit });
  try {
    const alone = await open(async () => null, async () => { throw Error('broken service'); });
    assert.deepEqual([ids(alone), Object.keys(alone.fields)], [[librarian], ['libraryLesson']]);
    // A second service cannot replace a field the game already reads from another.
    const contested = await open(seated, async () => ({ citizens: [worker(':blacksmith')], civicLesson: { observe: () => null } }));
    assert.deepEqual([ids(contested), contested.fields.civicLesson], [[librarian, scope.site + ':civic-hall:clerk'].sort(), council]);
  } finally { console.warn = warn; }

  const together = await open(seated, async () => ({ citizens: [worker(':blacksmith')], venues: [forge] }));
  assert.deepEqual(ids(together), [librarian, worker(':civic-hall:clerk').id, worker(':blacksmith').id].sort());
  assert.deepEqual([together.fields.civicLesson, together.venues, together.observe()], [council, [forge], visit]);
  assert.equal(typeof together.fields.libraryLesson.connect, 'function');
});

test('Snow City role list exposes exactly real channels; wrong approval/turn/site and stale leases refuse independently', async () => {
  const declared = [...new Map(snowCityServices.map(row=>[row.canonicalId,row])).values()].map(({canonicalId,sourceVersion,turns}) => ({canonicalId,sourceVersion,turns:turns[0]}));
  assert.deepEqual(declared.map(x=>x.canonicalId.split(':')[1]).sort(), ['blacksmith','civic-hall','healers-house','library','market-square','temple']);
  const site='civ:surface-v1:-743:3:4', scope={site,seed:-743,generator:'mythwrought-world-ascension-v120'};
  const reference=villagePlacementReceiptReference(scope,'c'.repeat(64),'placement');
  const plots=declared.map((row,i)=>({...row,origin:[i*80,8,0]}));
  const receipt=(rows=plots)=>({scope,placementSha256:'c'.repeat(64),placement:{revision:1,claim:site,
    request:{source:'civ:placement',evidence:reference},outcome:JSON.stringify({reference,placements:rows})}});
  const approval=new Map(declared.map(q=>[q.canonicalId,{sourceVersion:q.sourceVersion,settlements:['city'],placement:{orientations:[q.turns]}}]));
  const channels={library:{libraryLesson:{}},'civic-hall':{civicLesson:{}},blacksmith:{blacksmith:{},venues:[{label:'forge'}]},
    'healers-house':{clinic:{}},'market-square':{venues:[{label:'Four-Winds stalls'}]}};
  let current=true,opened=[];
  // Test doubles isolate registry/receipt fault handling; real library and role-specific native cases are above/in the service suites.
  const services=snowCityServices.map(s=>({...s,open:async(_p,_r,[q])=>{const kind=q.canonicalId.split(':')[1];opened.push(kind);
    if(kind==='civic-hall'&&opened.includes('make-stale'))current=false;
    return {citizens:[{id:site+':workplace:'+kind}],...channels[kind]};}}));
  const open=(receipts=receipt())=>openCityServices({isCurrent:()=>current},receipts,{get:id=>approval.get(id)},{biome:'snow',services});
  const all=await open();
  assert.deepEqual(Object.keys(all.fields).sort(),['blacksmith','civicLesson','clinic','libraryLesson']);
  assert.equal(all.venues.length,2);assert.equal(all.citizens.length,6);
  const forge=declared.find(q=>q.canonicalId.includes(':blacksmith:'));
  approval.set(forge.canonicalId,{...approval.get(forge.canonicalId),sourceVersion:'f'.repeat(64)});
  assert.equal((await open()).fields.blacksmith,undefined);
  assert.ok((await open()).fields.clinic);
  approval.set(forge.canonicalId,{...approval.get(forge.canonicalId),sourceVersion:forge.sourceVersion});
  const wrongTurn=plots.map(q=>q.canonicalId===forge.canonicalId?{...q,turns:3}:q);
  assert.equal((await open(receipt(wrongTurn))).fields.blacksmith,undefined);
  assert.ok((await open(receipt(wrongTurn))).fields.clinic);
  const mixed=plots.map((q,i)=>i===0?{...q,canonicalId:q.canonicalId.replace(':snow:',':desert:')}:q);
  opened=[];assert.equal(await open(receipt(mixed)),null);assert.deepEqual(opened,[]);
  assert.equal(await open({...receipt(),placement:{...receipt().placement,revision:2}}),null);assert.deepEqual(opened,[]);
  opened=['make-stale'];assert.equal(await open(),null);assert.equal(opened.includes('healers-house'),false);
});
