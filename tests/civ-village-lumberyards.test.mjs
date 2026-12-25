import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
import {allowsRegisteredMerchantWare,deliveryStockForPolicy,forestLumberyardStockPolicy,merchantRestockQuantity,villageLumberyardStockPolicy} from '../src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';
import {originalModulePlacement} from '../src/civilization/original-module-placement-contract.mjs';import {originalModuleStaticPlacements} from '../src/civilization/settlement-materializer.mjs';
import {villageLumberyardForPlot,villageLumberyards} from '../src/civilization/original-village-lumberyards.mjs';import {openVillageLumberyard,villageLumberyardStreet} from '../src/civilization/ordinary-village-lumberyard.mjs';
import {readCommittedVillagePlots} from '../src/civilization/ordinary-reviewed-general-store.mjs';import {isSettlementSizeEligible} from '../src/civilization/settlement-catalog-offer.mjs';import {settlementClassAtRegion} from '../src/civilization/site-discovery.mjs';import {supportsOrdinaryInstitutionHillSite} from '../src/civilization/ordinary-theater-hill.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
test('each Village yard sells the approved splitwood slat at 120/80, one lot for each finished shift, under its own merchant id',()=>{
  const approved=deliveryStockForPolicy(forestLumberyardStockPolicy);assert.equal(new Set(villageLumberyards.map(y=>y.stockPolicyRevision)).size,villageLumberyards.length);
  for(const y of villageLumberyards){const supply=deliveryStockForPolicy(y.stockPolicyRevision);assert.deepEqual(supply,{...approved,canonicalId:y.canonicalId});
    const terms={...redwashTerms,itemId:supply.itemId,merchantId:y.canonicalId,stockPolicyRevision:y.stockPolicyRevision,stockCapacity:8,stock:2,revision:0,quantity:1};assert(allowsRegisteredMerchantWare(terms));
    assert.deepEqual(['buy','sell'].map(side=>priceQuote({...terms,side},()=>true).totalUnits),[120,80]);assert.deepEqual([[0,0,0],[0,0,1],[0,1,2],[3,8,9]].map(row=>merchantRestockQuantity(terms,...row)),[0,1,1,0]);}
  assert.equal(villageLumberyardStockPolicy('r3:lumberyard:temperate:small:3'),undefined);
});
test('a wrong version, turn, gate side or missing street is refused before the world is read, and both files reach the offline list',()=>{
  const world={get:()=>assert.fail('read the world for a refused yard')},scope={site:'civ:surface-v1:167826651:-4:3',seed:167826651},[y]=villageLumberyards,plot={canonicalId:y.canonicalId,sourceVersion:y.sourceVersion,turns:0,origin:[-2595,10,2805]};
  assert.equal(villageLumberyardForPlot(plot),y);for(const change of [{sourceVersion:'0'.repeat(64)},{turns:1},{canonicalId:'r3:lumberyard:snow:small:3'}])assert.equal(villageLumberyardStreet(world,scope,{...plot,...change},['-2583,11,2831']),false);
  assert.equal(villageLumberyardStreet(world,scope,plot,[]),false);const offline=readFileSync(new URL('../sw-m5.js',import.meta.url),'utf8');for(const f of ['ordinary-village-lumberyard','original-village-lumberyards'])assert(offline.includes('"./src/civilization/'+f+'.mjs"'));
});
test('each yard opens only in the settlement class its row names, and that class admits its size',async()=>{
  for(const y of villageLumberyards){const [,,,size]=y.canonicalId.split(':');assert(isSettlementSizeEligible(y.classification,size),y.canonicalId);assert.equal(y.classification,size==='large'?'town':'village');}
  // Town hill preparation takes only the exact registered yard, in its own biome and class.
  for(const {canonicalId,sourceVersion,biome} of villageLumberyards.filter(y=>y.classification==='town')){const hill=(site,change)=>supportsOrdinaryInstitutionHillSite({classification:'town',biome,...site},{canonicalId,sourceVersion,...change});
    assert.equal(hill(),true);assert.deepEqual([hill({},{sourceVersion:'0'.repeat(64)}),hill({biome:biome==='snow'?'desert':'snow'}),hill({classification:'city'})],[false,false,false]);}
  // The committed-plot reader refuses another class, and any class it was not written for, before it looks at a receipt.
  const seed=1417612859,generator='mythwrought-world-ascension-v120',find=kind=>{for(let x=-9;x<=9;x++)for(let z=-9;z<=9;z++)if(settlementClassAtRegion(seed,x,z)===kind)return 'civ:surface-v1:'+[seed,x,z].join(':');},world={seed,base:{generationProfile:{generator}},get:()=>assert.fail('read the world for a refused class')};
  for(const [kind,wrong] of [['village','town'],['town','village'],['town','city']]){const receipts={scope:{site:find(kind),seed,generator},placementSha256:'a'.repeat(64),pavedStageSha256:'b'.repeat(64),placement:new Proxy({},{get:()=>assert.fail('read a receipt of the wrong class')})};assert.equal(readCommittedVillagePlots(world,receipts,()=>true,wrong),null);}
  assert.equal(await openVillageLumberyard({isCurrent:()=>true,getWorld:()=>world},{scope:{site:find('town'),seed,generator}},{roads:[],catalog:null}),null);
});
test('each exact frozen yard keeps its gate, clear worker lane, customer place and both authored stocks',{skip:!process.env.BUILDER&&'BUILDER=pinned Builder checkout'},async()=>{
  const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs'),{createPlacementContract}=await import('file://'+process.env.BUILDER+'/src/building-pool/unified/placement.mjs'),frozen=await openPinnedBuilderSources(process.env.BUILDER);
  for(const y of villageLumberyards){const {blueprint}=await frozen.inherited.inspectPlacementSource(y.canonicalId,y.sourceVersion);assert.equal(hash(blueprint),y.sourceVersion);
    const contract=createPlacementContract(originalModulePlacement(blueprint,y.sourceVersion,y.biome));assert.equal(hash(contract),y.placementContractSha256);assert.deepEqual(contract.entrances,[{at:y.gate,facing:'south',road:true}]);assert.deepEqual([contract.dimensions[0],contract.dimensions[2]],[y.extents.x,y.extents.z]);
    const cells=new Map(originalModuleStaticPlacements(blueprint,y.sourceVersion).map(c=>[c.at.join(),c.asset])),clear=([x,,z])=>cells.has([x,1,z].join())&&!cells.has([x,2,z].join())&&!cells.has([x,3,z].join());
    assert([...y.route,y.publicCell].every(clear)&&!y.route.some(p=>p.join()===y.publicCell.join()));assert(y.route.slice(1).every((p,i)=>Math.abs(p[0]-y.route[i][0])+Math.abs(p[2]-y.route[i][2])===1));
    const beside=(p,q)=>Math.abs(p[0]-q[0])+Math.abs(p[2]-q[2])===1,[timber,freight]=y.fixtures;assert(beside(timber.at,y.route[0])&&beside(freight.at,y.route.at(-1))&&beside(y.publicCell,y.route.at(-1)));
    assert.equal(cells.get(timber.at.join()),'builtin:wood');assert(['pack4:057','pack2:013'].includes(cells.get(freight.at.join())));
  }
});

test('held Desert yards cannot receive a worker or stock policy',()=>{for(const id of ['r3:lumberyard:desert:large:1','r3:lumberyard:desert:medium:4']){assert(!villageLumberyards.some(y=>y.canonicalId===id));assert.equal(villageLumberyardStockPolicy(id),undefined);}});
