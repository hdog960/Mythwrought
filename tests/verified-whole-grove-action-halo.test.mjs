import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{createHash}from'node:crypto';
import{openVillagePlacementStage,villagePlacementStageScope}from'../src/civilization/placement-stage.mjs';
import{storageForVillageImage}from'../tools/civilization/village-plot-replay.mjs';
import{openM2World,planM2WorldChoice}from'../src/manual-biomes/m2-runtime-bridge.mjs';
import{discoverProceduralSettlementSite,settlementRegionContains,settlementCellProtected}from'../src/civilization/site-discovery.mjs';
import{mountSettlementConstruction}from'../src/civilization/settlement-materializer.mjs';
import{authorizeOrdinaryInstitutionHill,planVerifiedOrdinaryTemperateGroves}from'../src/civilization/ordinary-theater-hill.mjs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
test('bank exact whole 226-cell ordinary grove can cross a search window, but never independent real protection', async t=>{
 const raw=read('../docs/developer-checkpoints/evidence/2026-12-25/willowcrown-town-job-ready/pair.json');assert.equal(sha(raw),'9cdb459582921461b65415909b23edc65d796181f869b979a9318fda9b086a1e');
 const pair=JSON.parse(raw),scope=villagePlacementStageScope(pair.placement),before=openVillagePlacementStage(pair.placement,scope).stage.before,storage=storageForVillageImage(scope.seed,before),{world,source}=openM2World(storage,planM2WorldChoice(String(scope.seed)));assert.equal(source,'primary');mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:true});
 const site=discoverProceduralSettlementSite(world,-3,1);assert.equal(site.id,'civ:surface-v1:2131249359:-3:1');assert.equal(site.biome,'temperate');assert.equal(site.classification,'town');const original=read('../docs/developer-checkpoints/evidence/2026-12-26/business-pool-03-finance-ii-iii/proofs/r2-bank-temperate-large-01/original.json'),contractBytes=read('./fixtures/temperate-bank-grove-contract.json');assert.equal(sha(original),'736f067e5c8d34006a15f38d22e51383156bc5b07ad17d019d609983bf8128bb');assert.equal(sha(contractBytes),'2c7f31776ca9a7af1f7d0db6ea7e9b047e493991d5dd6454544eb041d27fae5e');const contract=JSON.parse(contractBytes);assert(await authorizeOrdinaryInstitutionHill(site,JSON.parse(original),contract));
 const pose={origin:[-1986,7,1089],turns:0},contact=[-1903,16,1100],failed=[-1899,15,1100],center=[-1944,1124],reach=44,independentReservedAt=(a,_y,b)=>!settlementRegionContains(-3,1,a,b),reservedAt=(a,y,b)=>independentReservedAt(a,y,b)||Math.abs(a-center[0])>reach||Math.abs(b-center[1])>reach||Boolean(settlementCellProtected(world,a,y,b)),initial=JSON.stringify([world.save(),world.pack2Snapshot()]),input={site,contract,pose,probes:[contact],reservedAt,current:()=>true},boundary={center,reach,independentReservedAt};
 const plan=(extra={})=>planVerifiedOrdinaryTemperateGroves(world,{...input,groveActionBoundary:boundary,...extra});
 assert.deepEqual(planVerifiedOrdinaryTemperateGroves(world,input),{ok:false,reason:'reserved',at:failed});assert.equal(world.get(...failed),0);assert.equal(world.base.legacyBlockAt(...failed),0);assert(!settlementCellProtected(world,...failed));const good=plan();assert.equal(good.ok,true);assert.equal(good.cells.length,226);
 const same=(a,b)=>a.join(',')===b.join(',');
 const foreign=plan({groveActionBoundary:{...boundary,independentReservedAt:(...at)=>independentReservedAt(...at)||same(at,failed)}});assert.equal(foreign.ok,false);assert.equal(foreign.reason,'reserved');assert.deepEqual(foreign.at,failed);
 const inside=plan({reservedAt:(...at)=>reservedAt(...at)||same(at,contact)});assert.equal(inside.ok,false);assert.equal(inside.reason,'reserved');
 assert.equal(plan({site:{...site,biome:'mountain'}}).reason,'invalid-independent-grove-action-boundary');
 assert.equal(plan({groveActionBoundary:{...boundary,center:[0,0]}}).reason,'outside-independent-grove-search');
 assert.equal(plan({groveActionBoundary:{...boundary,reach:193}}).reason,'invalid-independent-grove-action-boundary');
 assert.equal(plan({probes:[failed]}).reason,'unrelated-independent-grove-contact');
 const has=world.base.edits.has.bind(world.base.edits),saved=t.mock.method(world.base.edits,'has',k=>k===failed.join(',')||has(k));try{assert.equal(plan().ok,false,'A real saved edit must not be cleared')}finally{saved.mock.restore();}
 const water=[-1903,0,1100],get=world.get.bind(world),wet=t.mock.method(world,'get',(...at)=>same(at,water)?76:get(...at));try{const refusal=plan();assert.equal(refusal.ok,false);assert.equal(refusal.reason,'protected-grove-water');assert.deepEqual(refusal.at,water)}finally{wet.mock.restore();}
 assert.equal(JSON.stringify([world.save(),world.pack2Snapshot()]),initial);
});
