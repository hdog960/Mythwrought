import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {applyBlockAction} from '../src/blocks.mjs';
import {saveWorldSafe,loadWorldSafe,SAVE_JOURNAL_SUFFIX} from '../src/persistence.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {projectMiningOutcome} from '../src/age-of-integration/mining-outcome.mjs';
function stage(){
 const world=new VoxelWorld(179),cell=[21,18,1],[x,y,z]=cell;
 assert.equal(world.set(...cell,BLOCK.STONE),true);
 const key=worldSlotKey(world.seed),bytes=new Map();let failPrimary=false;
 const storage={getItem:k=>bytes.get(k)??null,setItem(k,v){if(failPrimary&&k===key)throw Error('fixture interrupted primary write');bytes.set(k,v);}};
 assert.equal(saveWorldSafe(storage,world,{select:false}).ok,true);
 const scope={worldId:'fixture-world',profileId:'fixture-profile',source:'original:block-action',revision:'fixture-revision'};
 const context={...scope,mode:'survival',sequence:1,attemptId:'1',targetCell:cell,previous:world.get(...cell)};
 const cursor={...scope,sequence:0};
 function mine(){
  const receipt=applyBlockAction(world,[x+.5,y+.5,z+3.5],[0,0,-1],'mine',BLOCK.WOOD,{x:x+.5,z:z+3.5,feet:y-1.1},()=>{});
  assert.equal(receipt.ok,true);
  const proposal=projectMiningOutcome({scope,context,cursor,receipt,readCell:(...c)=>world.get(...c)});
  assert.equal(proposal.ok,true);assert.equal(cursor.sequence,0);assert.equal(proposal.proposedCursor.sequence,1);return proposal;
 }
 return {world,cell,key,storage,mine,interrupt:()=>{failPrimary=true;},resume:()=>{failPrimary=false;}};
}
function verifyVoxelOnly(raw,world){
 const p=JSON.parse(raw);
 assert.deepEqual(Object.keys(p).sort(),['edits','schema','seed']);
 assert.deepEqual(p,world.save());
}
function verifyJournalOnly(s,world){
 const journal=JSON.parse(s.storage.getItem(s.key+SAVE_JOURNAL_SUFFIX));
 assert.deepEqual(Object.keys(journal).sort(),['checksum','raw','seed','version']);
 verifyVoxelOnly(journal.raw,world);
}
test('GI2 original mining and schema-1 save survive reload but never establish a durable progression receipt',()=>{
 const s=stage();s.mine();
 assert.equal(saveWorldSafe(s.storage,s.world,{select:false}).ok,true);
 const restored=loadWorldSafe(s.storage,s.world.seed);
 assert.equal(restored.source,'primary');assert.equal(restored.recovered,false);
 assert.equal(restored.world.get(...s.cell),BLOCK.AIR);
 verifyVoxelOnly(s.storage.getItem(s.key),restored.world);
 verifyJournalOnly(s,restored.world);
});
test('GI2 original interrupted primary write can recover the mined voxel from the journal, not an award',()=>{
 const s=stage(),prior=s.storage.getItem(s.key);s.mine();
 s.interrupt();
 assert.equal(saveWorldSafe(s.storage,s.world,{select:false}).ok,false);
 assert.equal(s.storage.getItem(s.key),prior);
 const restored=loadWorldSafe(s.storage,s.world.seed);
 assert.equal(restored.source,'journal');assert.equal(restored.recovered,true);
 assert.equal(restored.world.get(...s.cell),BLOCK.AIR);
 verifyJournalOnly(s,restored.world);
 s.resume();assert.equal(saveWorldSafe(s.storage,restored.world,{select:false}).ok,true);
 const reconciled=loadWorldSafe(s.storage,s.world.seed);
 assert.equal(reconciled.recovered,false);assert.equal(reconciled.world.get(...s.cell),BLOCK.AIR);
 verifyVoxelOnly(s.storage.getItem(s.key),reconciled.world);
});
