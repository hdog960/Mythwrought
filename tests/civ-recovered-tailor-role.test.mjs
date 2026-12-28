import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {generalStoreSources,prepareReviewedGeneralStore,reviewedGeneralStorePlacement} from '../src/civilization/original-general-store.mjs';
import {deliveryStockForPolicy,merchantRestockQuantity} from '../src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';
const rows=[
 ['r2:tailor:mountain:small:02','d6f33d36f91781b6944ffae574fabb36ddd8f33779bf7542e237ab3abc30cc95','b2d4607730f89cee5699b04e70725d64e34d3cf148e72a754108c8903028d628','artifice:material:wool-winter-coat',true],
 ['r2:tailor:mountain:medium:01','7fab3091f79d3946e1f8f7dfd081ffdbd471f2bba7184e91c9f17f424dea788b','c1bab60d18497e514d7590bfbbe14b361ef9c251908d070a5a87b8002d8c2021','artifice:material:cliff-wool',false],
 ['r2:tailor:temperate:medium:04','7e245589db6538f2687554b9d431eb32e42ae7ef1c0e8fbcd9e5079ecd64e02b','33971c23b4213afe8935ca5a305fe70760234d7844690981197d7f5c58b2e213','artifice:material:sandhem-finished-robe',false]];
for(const [id,version,contract,item,daily] of rows)test(id+' exact existing role/stock policy remains finite and workday-bound',()=>{
 const matches=generalStoreSources.filter(x=>x.canonicalId===id);assert.equal(matches.length,1);const [s]=matches;
 assert.deepEqual([s.sourceVersion,s.placementSha256,s.itemId,s.occupation,Boolean(s.dailyTopUp)],[version,contract,item,'tailor',daily]);
 const delivery=deliveryStockForPolicy(s.stockPolicyRevision);assert.deepEqual([delivery.canonicalId,delivery.itemId,delivery.capacity,Boolean(delivery.dailyTopUp)],[id,item,8,daily]);
 const terms={...redwashTerms,itemId:item,merchantId:id,stockCapacity:8,stockPolicyRevision:s.stockPolicyRevision,stock:7,revision:0,quantity:1};assert.deepEqual(['buy','sell'].map(side=>priceQuote({...terms,side},()=>true).unitUnits),[120,80]);assert.equal(merchantRestockQuantity(terms,0,0,0),0);assert.equal(merchantRestockQuantity(terms,0,0,1),daily?8:1);
});
test('exact frozen three tailors retain current source, paired doors, contracts, and reject source drift',{skip:!process.env.BUILDER&&'BUILDER=pinned Builder'},async()=>{
 const {openPinnedBuilderSources,readPinnedBlueprint}=await import('../tools/civilization/pinned-builder-sources.mjs'),b=process.env.BUILDER,ctx=await openPinnedBuilderSources(b);
 const {createTradeFixtureContract}=await import(pathToFileURL(resolve(b,'tools/building-pool/fixture-placement-contracts.mjs'))),{createPlacementContract}=await import(pathToFileURL(resolve(b,'src/building-pool/unified/placement.mjs')));
 const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
 for(const [id,version,contract] of rows){const original=ctx.sources.get(id);assert.equal(original.version,version);const {blueprint}=await readPinnedBlueprint(ctx.inherited,original);const bound=await prepareReviewedGeneralStore(blueprint,version);assert(bound&&bound.authority===false);assert.deepEqual([bound.role.occupation,bound.doors.length],['tailor',2]);
 const stock=createTradeFixtureContract(blueprint,{sourceVersion:version,turns:0,maxFoundationCells:blueprint.voxels.filter(v=>v.kind==='foundation').length*4});const actual=await reviewedGeneralStorePlacement(blueprint,version,stock,createPlacementContract);assert.equal(hash(actual),contract);
 const wrong=structuredClone(blueprint);wrong.voxels[0].x++;assert.equal(await prepareReviewedGeneralStore(wrong,version),null);assert.equal(await prepareReviewedGeneralStore(blueprint,'0'.repeat(64)),null);
 }
});