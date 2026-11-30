import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {applyBlockAction} from '../src/blocks.mjs';
import {projectMiningOutcome} from '../src/age-of-integration/mining-outcome.mjs';

const scope={worldId:'fixture-world',profileId:'fixture-profile',source:'original:block-action',revision:'fixture-revision'};
function stage(){
 const w=new VoxelWorld(179), cell=[21,18,1], [x,y,z]=cell;
 w.set(x,y,z,BLOCK.STONE);
 const eye=[x+.5,y+.5,z+3.5],dir=[0,0,-1],player={x:x+.5,z:z+3.5,feet:y-1.1};
 const context={...scope,mode:'survival',sequence:1,attemptId:'1',targetCell:cell,previous:w.get(...cell)};
 const cursor={...scope,sequence:0};
 const run=(rebuild=()=>{})=>applyBlockAction(w,eye,dir,'mine',BLOCK.WOOD,player,rebuild);
 const project=(receipt,patch={})=>projectMiningOutcome({scope,context,cursor,receipt,readCell:(...c)=>w.get(...c),...patch});
 return {w,cell,context,cursor,run,project};
}
test('GI1 original block action produces one immutable candidate observation; not XP',()=>{
 const s=stage(),receipt=s.run();
 assert.equal(receipt.ok,true); assert.equal(s.w.get(...s.cell),BLOCK.AIR);
 const r=s.project(receipt); assert.equal(r.ok,true);
 assert.equal(r.event.previous,BLOCK.STONE); assert.deepEqual(r.event.cell,s.cell);
 assert.equal(r.proposedCursor.sequence,1); assert.equal(s.cursor.sequence,0);
 assert.equal(Object.isFrozen(r.event.cell),true);
 assert.equal(Object.hasOwn(r.event,'xp'),false);
 assert.equal(s.project(receipt,{cursor:r.proposedCursor}).ok,false);
});
test('GI1 original failed rebuild does not yield observation or alter save bytes',()=>{
 const s=stage(), before=JSON.stringify(s.w.save());
 const receipt=s.run(()=>{throw Error('fixture rebuild failure')});
 assert.equal(receipt.ok,false); assert.equal(JSON.stringify(s.w.save()),before);
 assert.equal(s.project(receipt).ok,false);
});
test('GI1 actual original receipt rejects stale identity, Creative, out-of-order and conflicting readback',()=>{
 const s=stage(), receipt=s.run();
 assert.equal(receipt.ok,true);
 for(const patch of [
  {context:{...s.context,mode:'creative'}},
  {context:{...s.context,revision:'stale'}},
  {context:{...s.context,source:'unregistered'}},
  {context:{...s.context,sequence:3,attemptId:'3'}},
  {context:{...s.context,attemptId:'duplicate-token'}},
  {cursor:{...s.cursor,profileId:'other'}},
  {readCell:()=>BLOCK.STONE},
  {readCell:()=>{throw Error('unavailable')}}
 ])assert.equal(s.project(receipt,patch).ok,false);
});
