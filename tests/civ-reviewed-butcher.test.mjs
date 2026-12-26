import test from 'node:test';import assert from 'node:assert/strict';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {readTradeShopFixtures} from '../src/civilization/original-trade-shop-fixtures.mjs';
import {originalShopWares,reviewedButcherWares,villageButcherWares} from '../src/civilization/original-shop-wares.mjs';
import {deliveryStockForPolicy,merchantRestockQuantity} from '../src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';
import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';
import {registeredSettlement} from '../tools/civilization/reviewed-shop-site.mjs';
import {authorizeOrdinaryInstitutionHill,ordinaryTheaterHillDoorLanes} from '../src/civilization/ordinary-theater-hill.mjs';

const butchers=generalStoreSources.filter(s=>s.category==='butcher');
test('a reviewed butcher sells the approved Salted Provisions at 120/80, one lot for each finished workday',()=>{
  assert(butchers.length&&butchers.length===reviewedButcherWares.length);
  const carmineford=originalShopWares.find(w=>w.canonicalId==='r2:butcher:desert:large:03'),approved=deliveryStockForPolicy(carmineford.policy);
  const policies=[carmineford,...villageButcherWares,...reviewedButcherWares].map(w=>w.policy);assert.equal(new Set(policies).size,policies.length);
  for(const s of butchers){
    const ware=reviewedButcherWares.find(w=>w.canonicalId===s.canonicalId),delivery=deliveryStockForPolicy(s.stockPolicyRevision);
    // Large butchers belong to Towns, the others to Villages, for the source and version registered here only.
    assert.equal(registeredSettlement(s.canonicalId,s.sourceVersion,s.placementSha256),s.size==='large'?'town':'village');assert.throws(()=>registeredSettlement(s.canonicalId,'0'.repeat(64)));
    assert.equal(ware.item,carmineford.item);assert.equal(ware.policy,s.stockPolicyRevision);
    assert.deepEqual(delivery,{...approved,canonicalId:s.canonicalId});assert.deepEqual([delivery.itemId,s.dailyTopUp],[s.itemId,false]);
    const terms={...redwashTerms,itemId:delivery.itemId,merchantId:s.canonicalId,stockCapacity:8,stockPolicyRevision:s.stockPolicyRevision,stock:7,revision:0,quantity:1};
    assert.deepEqual(['buy','sell'].map(side=>priceQuote({...terms,side},()=>true).unitUnits),[120,80]);
    assert.deepEqual([[0,0,0],[0,0,1],[0,1,2],[3,8,9]].map(([stock,prior,done])=>merchantRestockQuantity(terms,stock,prior,done)),[0,1,1,0]);
  }
});
test('each exact frozen butcher binds its own counters, trays, tables, crates, floor and doors; a changed source is refused',
  {skip:!process.env.BUILDER&&'BUILDER=pinned Builder checkout'},async()=>{
  const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs'),frozen=await openPinnedBuilderSources(process.env.BUILDER);
  for(const s of butchers){
    const {blueprint}=await frozen.inherited.inspectPlacementSource(s.canonicalId,s.sourceVersion),bound=await prepareReviewedGeneralStore(blueprint,s.sourceVersion);
    assert.equal(bound.authority,false);assert.deepEqual([bound.role.displayName,bound.role.occupation,bound.doors?.length??1],['Butcher','butcher',s.paired?2:1]);
    // The game's own aisle rule picks the same counters and trays from the frozen source.
    const stock=readTradeShopFixtures(blueprint,({material})=>material==='pack5:086'?'ledger-service':'stepped-market-tray');
    // A single-door shop turns the same counters to its street door, as the single-door tailors do. One against a wall faces its open side.
    const filled=new Set(blueprint.voxels.filter(v=>v.y===2).map(v=>v.x+','+v.z)),facing=c=>s.paired?c:{...c,orientation:c.asset==='pack5:087'?bound.choices.find(q=>q.at.join()===c.at.join())?.orientation:filled.has(c.at[0]+','+(c.at[2]-1))?0:2};
    const pose=({at,asset,variant,orientation})=>[at.join(),asset,variant,orientation];assert.deepEqual(bound.choices.map(pose).sort(),stock.map(c=>pose(facing(c))).sort());
    if(s.paired)assert.deepEqual(bound.role.publicCell,stock.find(c=>c.asset==='pack5:086').aisle);else assert(stock.some(c=>c.asset==='pack5:086'&&c.at.map((v,i)=>i===2?v-1:v).join()===bound.role.publicCell.join()));
    for(const w of s.workstations)assert(bound.role.fixtures.some(f=>f.asset===w.asset&&f.at.join()===w.at.join()));
    // Some originals name native wood for their floor. The worker's floor check has to expect exactly what the source mounts.
    const native=new Map((blueprint.nativeMaterialOverrides??[]).map(({at,asset})=>[at.join(),asset])),floors=new Set(blueprint.voxels.filter(v=>v.kind==='floor').map(v=>native.get([v.x,v.y,v.z].join())??v.material));
    assert.deepEqual([...floors].sort(),[].concat(s.floor).map(f=>f===4?'live:wood':f===59?'pack2:013':f.asset).sort());
    // The worker starts beside an authored work table, or in the original's own cutting or cold-store room.
    // A shop furnished with counters only serves at the one in its authored service-counter room.
    const within=(use,[x,,z])=>blueprint.rooms?.some(({uses,bounds:r})=>uses?.includes(use)&&x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1),start=s.route[0];
    assert(s.workstations.some(w=>/table|workbench|cutting|prep/.test(w.role)&&Math.abs(w.at[0]-start[0])+Math.abs(w.at[2]-start[2])===1)||within('butcher-workspace',start)||within('cold-storage',start),s.key);
    if(!s.workstations.length)for(const cell of [s.publicCell,s.route.at(-1)])assert(within('service-counter',cell),s.key);
    // And never crosses the customer's cell or a street door.
    assert(s.route.every(p=>![s.publicCell,...s.paired?.entrances.map(e=>e.at)??[s.entrance]].some(q=>q.join()===p.join())));
    const moved=structuredClone(blueprint);moved.voxels.find(v=>s.workstations.length?v.role===s.workstations[0].role:v.material==='pack5:086').x--;
    assert.equal(await prepareReviewedGeneralStore(moved,s.sourceVersion),null);assert.equal(await prepareReviewedGeneralStore(blueprint,'0'.repeat(64)),null);
  }
});
test('hill ground can be prepared for an exact reviewed butcher only: another payload, contract, biome, settlement or trade is refused',
  {skip:!process.env.BUILDER&&'BUILDER=pinned Builder checkout'},async()=>{
  const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs'),frozen=await openPinnedBuilderSources(process.env.BUILDER);
  const load=path=>import(new URL(path,'file://'+process.env.BUILDER+'/')),{createTradeFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs'),{createPlacementContract}=await load('src/building-pool/unified/placement.mjs');
  const {reviewedGeneralStorePlacement}=await import('../src/civilization/original-general-store.mjs');
  const open=async s=>{const {blueprint}=await frozen.inherited.inspectPlacementSource(s.canonicalId,s.sourceVersion);await prepareReviewedGeneralStore(blueprint,s.sourceVersion);
    return {blueprint,contract:await reviewedGeneralStorePlacement(blueprint,s.sourceVersion,createTradeFixtureContract(blueprint,{sourceVersion:s.sourceVersion,turns:0,maxFoundationCells:blueprint.voxels.filter(v=>v.kind==='foundation').length*4}),createPlacementContract)};};
  for(const s of butchers){
    const {blueprint,contract}=await open(s),kind=s.settlement??'village',site={classification:kind,biome:s.biome},pose={origin:[0,9,0],turns:0};
    assert(await authorizeOrdinaryInstitutionHill(site,blueprint,contract),s.key);assert(ordinaryTheaterHillDoorLanes(contract,pose)?.size,s.key);
    const moved=structuredClone(blueprint);moved.voxels[0].x++;assert.equal(await authorizeOrdinaryInstitutionHill(site,moved,contract),null);
    assert.equal(await authorizeOrdinaryInstitutionHill(site,blueprint,{...contract,setbacks:contract.setbacks+1}),null);
    for(const other of [{...site,classification:kind==='town'?'village':'town'},{...site,biome:s.biome==='snow'?'desert':'snow'}])assert.equal(await authorizeOrdinaryInstitutionHill(other,blueprint,contract),null);
    if(contract.entrances[0].facing==='west')assert.equal(ordinaryTheaterHillDoorLanes({...contract,dimensions:contract.dimensions.map(n=>n+1)},pose),null);
  }
  const tailor=generalStoreSources.find(s=>s.category==='tailor'),other=await open(tailor);assert.equal(await authorizeOrdinaryInstitutionHill({classification:'village',biome:tailor.biome},other.blueprint,other.contract),null);
});
