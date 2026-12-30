import test from'node:test';
import fs from'node:fs';
import assert from'node:assert/strict';
import{createHash}from'node:crypto';
import{resolve}from'node:path';
import{prepareStockShopPreflight,exactReviewedPoseFilter,bindStockShopPreflights,registeredShopNeedsStockPreflight}from'../tools/civilization/stock-shop-preflight.mjs';
import{rankNativeLotShortlist}from'../tools/civilization/rank-ordinary-hill-parcels.mjs';
import{generalStoreSources}from'../src/civilization/original-general-store.mjs';
import{openVillagePlacementStage,villagePlacementStageScope}from'../src/civilization/placement-stage.mjs';
import{openStagedShopWorld}from'../tools/civilization/open-staged-shop-world.mjs';
const fixtureDir=process.env.CIV_STOCK_SHOP_FIXTURES??resolve(import.meta.dirname,'../docs/developer-checkpoints/evidence/2026-12-28/town-tailor-recovery/snowbobbin'),read=f=>fs.readFileSync(resolve(fixtureDir,f)),sha=b=>createHash('sha256').update(b).digest('hex');
const source={canonicalId:'r2:tailor:snow:large:02',sourceVersion:'b4451cfa2ccaaee37b9835bfd9c8d215341c7fa2cd3c8ec03c010ed73baf8ea1',placementSha256:'92ab0b5d1248d78007c49e42e5d41f24033272402c076abc843f339e51cb6337',biome:'snow',settlement:'town',size:'large'},raw=read('original-source.json'),pairBytes=read('native-pair.json'),contractRaw=fs.readFileSync(new URL('./fixtures/snowbobbin-stock-placement.json',import.meta.url));
assert.equal(sha(raw),source.sourceVersion);assert.equal(sha(contractRaw),source.placementSha256);assert.equal(sha(pairBytes),'ac360d140149592128591cf4ec074f54d4110e79169f0f9465653a73e723bf19');
const blueprint=JSON.parse(raw),contract=JSON.parse(contractRaw),pair=JSON.parse(pairBytes),preflight=await prepareStockShopPreflight({source,contract,blueprint}),rows=[{source,contract}],scope=villagePlacementStageScope(pair.placement),stage=openVillagePlacementStage(pair.paving,scope).stage,plot=stage.plots[0],poses=[{origin:[-5730,7,-1988],turns:0},{origin:[-5730,8,-2006],turns:0},{origin:[-5667,9,-1978],turns:0}];
const options={region:[-8,-3],reach:56,limit:3,deadline:performance.now()+50000,owners:{get stamp(){throw Error('EXACT_PREFLIGHT_GATE_PASSED');}}};
const noTerrain={seed:1518278573};
test('stock scout requires an issued exact preflight before any owner/terrain scan',()=>{
 assert.throws(()=>rankNativeLotShortlist(noTerrain,rows,options),/Missing or extra exact stock shop preflight/);
 assert.throws(()=>rankNativeLotShortlist(noTerrain,rows,{...options,sourcePreflights:[{...preflight}]}),/Unissued/);
 assert.throws(()=>rankNativeLotShortlist(noTerrain,rows,{...options,sourcePreflights:[preflight,preflight]}),/duplicate/);
 assert.throws(()=>rankNativeLotShortlist(noTerrain,[{source:{...source,sourceVersion:'0'.repeat(64)},contract}],{...options,sourcePreflights:[preflight]}),/Unknown reviewed shop version/);
 assert.throws(()=>rankNativeLotShortlist(noTerrain,[{source,contract:{...contract,setbacks:999}}],{...options,sourcePreflights:[preflight]}),/Changed stock preflight binding/);
 assert.throws(()=>rankNativeLotShortlist(noTerrain,[{source:{...source,biome:'desert'},contract}],{...options,sourcePreflights:[preflight]}),/Changed stock preflight class/);
 assert.throws(()=>rankNativeLotShortlist(noTerrain,rows,{...options,sourcePreflights:[preflight]}),/EXACT_PREFLIGHT_GATE_PASSED/);
 assert.equal(bindStockShopPreflights(rows,[preflight]).get(source.canonicalId),preflight);
 const butcher=generalStoreSources.find(x=>x.key==='rimebarrow');assert(!registeredShopNeedsStockPreflight(butcher));assert.equal(bindStockShopPreflights([{source:butcher,contract:{}}]).size,0);
 assert.throws(()=>bindStockShopPreflights([{source:butcher,contract:{}}],[preflight]),/Missing or extra/);
});
test('real stock source rejects all three archived nominee offsets before rank and exact selection',()=>{
 for(const pose of poses){assert(preflight.screenPose(pose));assert.throws(()=>exactReviewedPoseFilter(preflight,pose),/observer residency/);}
 const rank2=preflight.screenPose(poses[1]);assert.deepEqual(rank2.rejected,{'unprotected:-356,-124':10});
 assert.throws(()=>exactReviewedPoseFilter({...preflight},plot),/Unissued/);assert(!preflight.screenPose(plot));const f=exactReviewedPoseFilter(preflight,plot);assert(!f(plot));assert.equal(f({...plot,origin:[plot.origin[0]+1,...plot.origin.slice(1)]}).reason,'not-reviewed-exact-pose');
});
test('source and contract immutable; stale payload and mutated contract cannot issue',async()=>{
 await assert.rejects(prepareStockShopPreflight({source,contract:{...contract,setbacks:999},blueprint}),/stock contract/);
 await assert.rejects(prepareStockShopPreflight({source,contract,blueprint:{...blueprint,id:'wrong'}}),/original bytes/);
 const b=structuredClone(blueprint),c=structuredClone(contract),p=await prepareStockShopPreflight({source,contract:c,blueprint:b});c.entrances[0].at[0]++;b.voxels.length=0;assert.deepEqual(p.screenPose(poses[1]),preflight.screenPose(poses[1]));assert(Object.isFrozen(p));
});
test('closed actual historical A mounted source confirms genuine stock observer aside, no role replay', async()=>{
 const world=await openStagedShopWorld(stage.staged,scope),door=contract.entrances[0].at.map((n,i)=>n+plot.origin[i]);
 assert.throws(()=>preflight.verifyDryMounted(world,plot,[door[0]+1,...door.slice(1)]),/Changed authored entrance/);
 assert.throws(()=>preflight.verifyDryMounted(world,{...plot,origin:poses[1].origin},door),/residency/);
 const result=preflight.verifyDryMounted(world,plot,door);assert.equal(result.workerRoute,43);assert.equal(result.aside.ranked.length,7);assert.equal(result.authority,false);assert(result.stockSeatScreen);
});