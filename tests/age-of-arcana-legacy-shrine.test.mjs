import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,terrainHeight,baseBlock,WORLD_MAX_Y,raycast} from '../src/voxel.mjs';
import {voxelLandmarksForChunk} from '../src/voxel-landmarks.mjs';
import {inspectLegacyShrineSource,createLegacyShrineStudyReview,prepareLegacyShrineAttunementReview} from '../src/age-of-arcana/legacy-shrine-source.mjs';

function original(){
 // Exact original landmark test witness (seed179, shrine chunk2,-6).
 const world=new VoxelWorld(179),data=voxelLandmarksForChunk(2,-6,179,{heightAt:terrainHeight,baseAt:baseBlock,maxY:WORLD_MAX_Y});
 const site=data.sites.find(s=>s.kind==='shrine');assert.ok(site);
 const cell=[site.x,site.groundY+2,site.z+2],support=[cell[0],cell[1]-1,cell[2]];
 assert.equal(world.get(...cell),BLOCK.CRYSTAL);
 assert.equal(world.get(...support),BLOCK.STONE);
 const eye=[cell[0]+.5,cell[1]+.5,cell[2]+1.6],direction=[0,0,-1];
 assert.deepEqual(raycast(world,eye,direction,6)?.hit,cell);
 const ctx={world,eye,direction,worldId:'world',profileId:'profile',generation:'legacy',attemptId:'a1',enabled:true,mode:'survival',writable:true,inCombat:false,hostileEngagement:false,interrupted:false,now:0};
 return {ctx,cell,support};
}
test('MA1 original generated shrine crystal supports a detached sustained study and preserves original save',()=>{
 const {ctx,cell}=original(),before=JSON.stringify(ctx.world.save()),s=inspectLegacyShrineSource(ctx);
 assert.ok(s);assert.deepEqual(s.cell,cell);assert.equal(s.eligibleForXp,false);
 assert.equal(s.sourceAvailability,'generated-legacy-candidate');
 const review=createLegacyShrineStudyReview({readContext:()=>ctx});
 assert.equal(review.begin().ok,true);
 for(const t of [250,500,750]){ctx.now=t;assert.equal(review.advance().kind,'study-progress-review');}
 ctx.now=1000;const result=review.advance();
 assert.equal(result.kind,'study-completed-review');assert.equal(result.authoritative,false);assert.equal(result.committed,false);
 assert.equal(review.begin().reason,'session-repeat');
 assert.equal(JSON.stringify(ctx.world.save()),before);
 const loaded=VoxelWorld.restore(JSON.parse(before));
 assert.equal(inspectLegacyShrineSource({...ctx,world:loaded}).sourceId,s.sourceId);
});
test('MA2 actual original shrine source denies stale binding, mined altar, removed crystal and unrelated placed crystal',()=>{
 const {ctx,cell,support}=original(),s=inspectLegacyShrineSource(ctx);assert.ok(s);
 const binding={sourceId:s.sourceId,revision:3,bound:false};
 const attempt=()=>prepareLegacyShrineAttunementReview({readContext:()=>ctx,readBinding:()=>binding});
 assert.equal(attempt().committed,false);binding.bound=true;assert.equal(attempt().reason,'already-bound');binding.bound=false;
 assert.equal(ctx.world.set(...support,BLOCK.AIR),true);assert.equal(attempt().ok,false);
 assert.equal(ctx.world.set(...support,BLOCK.STONE),true);assert.equal(attempt().ok,true);
 assert.equal(ctx.world.set(...cell,BLOCK.AIR),true);assert.equal(attempt().ok,false);
 const other=[cell[0],cell[1],cell[2]+1];assert.equal(ctx.world.set(...other,BLOCK.CRYSTAL),true);
 assert.equal(inspectLegacyShrineSource(ctx),null);
 assert.equal(inspectLegacyShrineSource({...ctx,world:VoxelWorld.restore(ctx.world.save())}),null);
});
test('MA1 rejects unknown generator wrappers and rays facing away from the actual shrine',()=>{
 const {ctx}=original();
 assert.equal(inspectLegacyShrineSource({...ctx,direction:[0,0,1]}),null);
 assert.equal(inspectLegacyShrineSource({...ctx,eye:[0,256,0]}),null);
 class OtherWorld extends VoxelWorld{}
 assert.equal(inspectLegacyShrineSource({...ctx,world:new OtherWorld(179)}),null);
 ctx.world.pack5Layer={};assert.equal(inspectLegacyShrineSource(ctx),null);
});
