import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK,terrainHeight,baseBlock,WORLD_MAX_Y} from '../src/voxel.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {VEILREACH_GENERATOR} from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {voxelLandmarksForChunk} from '../src/voxel-landmarks.mjs';
import {inspectCombinedShrineSource,createCombinedShrineStudyReview,prepareCombinedShrineAttunementReview} from '../src/age-of-arcana/combined-shrine-source.mjs';
function witness(){
 // Seed179 is used by the original Veilreach integration tests. Survey only
 // the 25 bounded original shrine district coordinates, not arbitrary terrain.
 const seed=179,world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,VEILREACH_GENERATOR)));
 for(const cx of [2,-8,12,-18,22])for(const cz of [-6,4,-16,14,24]){
  const site=voxelLandmarksForChunk(cx,cz,seed,{heightAt:terrainHeight,baseAt:baseBlock,maxY:WORLD_MAX_Y}).sites.find(s=>s.kind==='shrine');
  if(!site)continue;
  const cell=[site.x,site.groundY+2,site.z+2];
  for(const direction of [[0,0,-1],[0,0,1],[-1,0,0],[1,0,0]]){
   const eye=cell.map((n,i)=>n+.5-direction[i]*2.1);
   if(world.get(...eye.map(Math.floor))!==BLOCK.AIR)continue;
   const ctx={world,eye,direction,worldId:'w',profileId:'p',generation:VEILREACH_GENERATOR,attemptId:'a',enabled:true,mode:'survival',writable:true,inCombat:false,hostileEngagement:false,interrupted:false,now:0};
   const source=inspectCombinedShrineSource(ctx);if(source)return {ctx,cell,source};
  }
 }
 assert.fail('No accessible original shrine in bounded combined-profile survey');
}
test('MA1 normal combined-profile source supports detached study without save edits',()=>{
 const {ctx,cell,source}=witness(),before=JSON.stringify(ctx.world.save()),overlay=JSON.stringify(ctx.world.pack2Snapshot());
 assert.deepEqual(source.cell,cell);assert.equal(source.sourceAvailability,'generated-combined-candidate');
 const study=createCombinedShrineStudyReview({readContext:()=>ctx});assert.equal(study.begin().ok,true);
 for(const t of [250,500,750,1000]){ctx.now=t;const result=study.advance();assert.equal(result.ok,true);if(t===1000){assert.equal(result.kind,'study-completed-review');assert.equal(result.committed,false);assert.equal(result.eligibleForXp,false);}}
 assert.equal(study.begin().reason,'session-repeat');assert.equal(JSON.stringify(ctx.world.save()),before);assert.equal(JSON.stringify(ctx.world.pack2Snapshot()),overlay);
});
test('MA2 combined shrine rejects changed real altar and wrong profile identity',()=>{
 const {ctx,cell,source}=witness(),support=[cell[0],cell[1]-1,cell[2]];
 const binding={sourceId:source.sourceId,revision:3,bound:false};
 const attempt=()=>prepareCombinedShrineAttunementReview({readContext:()=>ctx,readBinding:()=>binding});
 assert.equal(attempt().committed,false);binding.bound=true;assert.equal(attempt().reason,'already-bound');binding.bound=false;
 assert.equal(ctx.world.set(...support,BLOCK.AIR),true);assert.equal(attempt().ok,false);
 assert.equal(ctx.world.set(...support,BLOCK.STONE),true);assert.equal(attempt().ok,true);
 assert.equal(inspectCombinedShrineSource({...ctx,generation:'legacy'}),null);
 assert.equal(inspectCombinedShrineSource({...ctx,world:ctx.world.base}),null);
 const wall=ctx.eye.map((n,i)=>Math.floor(n+ctx.direction[i]));
 assert.equal(ctx.world.set(...wall,BLOCK.STONE),true);assert.equal(attempt().ok,false);
});
