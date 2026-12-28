import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {openVillagePlacementStage,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';
import {storageForVillageImage} from '../tools/civilization/village-plot-replay.mjs';
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {discoverProceduralSettlementSite,settlementRegionContains,settlementCellProtected} from '../src/civilization/site-discovery.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {isVerifiedOrdinaryHillOreBearing,inspectTerrainPreparationCell} from '../src/civilization/terrain-preparation-protection.mjs';
import {planPrestigeHillBrush} from '../src/civilization/prestige-hill-brush.mjs';
import {BLOCK,worldKey} from '../src/voxel.mjs';
test('ordinary native ore at the pad elevation is retained as solid, not falsely filled or cut',t=>{
 const bytes=fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-25/willowcrown-town-job-ready/pair.json',import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),'9cdb459582921461b65415909b23edc65d796181f869b979a9318fda9b086a1e');
 const pair=JSON.parse(bytes),scope=villagePlacementStageScope(pair.placement),before=openVillagePlacementStage(pair.placement,scope).stage.before,storage=storageForVillageImage(scope.seed,before),{world,source}=openM2World(storage,planM2WorldChoice(String(scope.seed)));assert.equal(source,'primary');mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:true});
 const site=discoverProceduralSettlementSite(world,-3,1),at=[-1944,6,1130],reservedAt=(x,y,z)=>!settlementRegionContains(-3,1,x,z)||Math.abs(x+1944)>44||Math.abs(z-1124)>44||Boolean(settlementCellProtected(world,x,y,z)),same=(a,b)=>a.join()===b.join(),initial=JSON.stringify([world.save(),world.pack2Snapshot()]);assert.equal(world.get(...at),BLOCK.ORE);
 const authentic=()=>isVerifiedOrdinaryHillOreBearing(world,at,{reservedAt});assert.equal(authentic(),true);
 assert.equal(inspectTerrainPreparationCell(world,at,'fill',{reservedAt}).ok,false);assert.equal(inspectTerrainPreparationCell(world,at,'cut',{reservedAt}).ok,false);
 const brush=(authorized)=>planPrestigeHillBrush({scope:{site:site.id,seed:world.seed,generator:scope.generator,beforeSha256:'a'.repeat(64)},biome:site.biome,footprint:{min:[at[0],at[2]],max:[at[0]+1,at[2]+1]},padY:at[1],clearHeight:2,current:()=>true,readCell(x,y,z){const here=same([x,y,z],at);return {id:here?BLOCK.ORE:y<=at[1]?BLOCK.STONE:BLOCK.AIR,kind:here?!authorized?'protected':'solid':y<=at[1]?'solid':'empty'};}});assert.equal(brush(false).reason,'protected-fill');const good=brush(authentic());assert.equal(good.ok,true);assert.equal(good.edits.some(e=>same(e.at,at)),false);assert.equal(good.edits.length,0);
 assert.equal(isVerifiedOrdinaryHillOreBearing(world,at,{reservedAt:(...a)=>reservedAt(...a)||same(a,at)}),false);assert.equal(isVerifiedOrdinaryHillOreBearing(world,at,{}),false);
 const has=world.base.edits.has.bind(world.base.edits),saved=t.mock.method(world.base.edits,'has',k=>k===worldKey(...at)||has(k));try{assert.equal(authentic(),false)}finally{saved.mock.restore();}
 const get=world.get.bind(world),water=t.mock.method(world,'get',(...a)=>same(a,at)?76:get(...a));try{assert.equal(authentic(),false)}finally{water.mock.restore();}
 const natural=world.base.naturalAndLandmarkBlock.bind(world.base),changed=t.mock.method(world.base,'naturalAndLandmarkBlock',(...a)=>same(a,at)?BLOCK.STONE:natural(...a));try{assert.equal(authentic(),false)}finally{changed.mock.restore();}
 const original=world.base.naturalUnderworldCutAt.bind(world.base),protectedRoute=t.mock.method(world.base,'naturalUnderworldCutAt',(...a)=>same(a,at)||original(...a));try{assert.equal(authentic(),false)}finally{protectedRoute.mock.restore();}
 assert.equal(JSON.stringify([world.save(),world.pack2Snapshot()]),initial);
});
