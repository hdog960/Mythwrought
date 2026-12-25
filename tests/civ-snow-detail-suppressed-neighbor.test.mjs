import test from 'node:test';import assert from 'node:assert/strict';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {inspectSettlementSnowDetail,inspectTerrainPreparationCell} from '../src/civilization/terrain-preparation-protection.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing} from '../src/civilization/site-discovery.mjs';import {planSnowTreeClearance} from '../src/civilization/prestige-snow-bearing.mjs';
import {isSuppressedForestGrove} from '../src/civilization/prestige-generated-trees.mjs';import {worldKey} from '../src/voxel.mjs';
const seed=1417612859,at=[1955,9,-3508],ghost=[1956,9,-3508];
test('real loose Snow detail beside hidden legacy grove is removable; actual reservations and wrong material are not',()=>{
 const base=new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120')),world=new Pack2LiveWorld(base),m=new Map();mountSettlementConstruction(world,{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},{includePack3:true,allowCompactPack1:true});
 const site=discoverProceduralSettlementSite(world,2,-5),none={reservedAt:()=>false},district=base.liveDistrictAt(ghost[0],ghost[2]),tree=district.trees.find(t=>t.cells.some(c=>c.slice(0,3).join()===ghost.join()));assert(tree&&isSuppressedForestGrove(base,district,tree));assert.equal(world.get(...ghost),0);assert.equal(world.get(...at),306);assert(base.isNaturalSnowDetailAt(...at,306));const before=JSON.stringify(world.save());
 assert.equal(inspectTerrainPreparationCell(world,at,'cut',none).ok,false);
 assert.deepEqual(inspectSettlementSnowDetail(world,at,306,none),{ok:true,at,material:306,ground:[1955,8,-3508],cap:272});
 assert.equal(inspectSettlementSnowDetail(world,at,306,{reservedAt:(...p)=>p.join()===ghost.join()}).reason,'reserved');assert.equal(inspectSettlementSnowDetail(world,at,271,none).ok,false);
 const proof=planSnowTreeClearance(world,site,{probes:[at],...none});assert.equal(proof.ok,true,proof.reason);assert.deepEqual(proof.cells,[{at,material:306}]);assert.equal(JSON.stringify(world.save()),before);base.edits.set(worldKey(...ghost),0);assert.equal(inspectSettlementSnowDetail(world,at,306,none).reason,'saved-edit');
});

test('winning Frostbound detail at the exact hidden legacy leaf is removable without touching named features',()=>{
 const seed=167826651,at=[-2541,11,1132],protectedAt=[-2584,8,1180];
 const base=new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120')),world=new Pack2LiveWorld(base),m=new Map();mountSettlementConstruction(world,{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},{includePack3:true,allowCompactPack1:true});
 const site=discoverProceduralSettlementSite(world,-4,1),none={reservedAt:()=>false},district=base.liveDistrictAt(at[0],at[2]),tree=district.trees.find(t=>t.cells.some(c=>c.slice(0,3).join()===at.join()));
 assert(tree&&isSuppressedForestGrove(base,district,tree));assert.equal(world.get(...at),274);assert(base.isNaturalSnowDetailAt(...at,274));const before=JSON.stringify(world.save());
 assert.deepEqual(inspectSettlementSnowDetail(world,at,274,none),{ok:true,at,material:274,ground:[-2541,10,1132],cap:276});
 assert.equal(inspectSettlementSnowDetail(world,at,274,{reservedAt:(...p)=>p.join()===at.join()}).reason,'reserved');
 assert.equal(inspectSettlementSnowDetail(world,at,271,none).ok,false);
 assert.equal(inspectSettlementSnowDetail(world,protectedAt,world.get(...protectedAt),none).ok,false);
 const proof=planSnowTreeClearance(world,site,{probes:[at],...none});assert.equal(proof.ok,true,proof.reason);assert.deepEqual(proof.cells,[{at,material:274}]);assert.equal(JSON.stringify(world.save()),before);
 base.edits.set(worldKey(...at),274);assert.equal(inspectSettlementSnowDetail(world,at,274,none).reason,'saved-edit');
});
