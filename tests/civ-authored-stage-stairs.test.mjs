import test from 'node:test';
import assert from 'node:assert/strict';
import {openPinnedBuilderSources} from '../tools/civilization/pinned-builder-sources.mjs';
import {resolveAuthoredStageStairs} from '../tools/civilization/authored-stage-stairs.mjs';
const id='r2:theater:enchanted-forest:medium:01', version='4dcfbda9320fd0748b1cbb1c9b23fa728d40bc828a661b8e48d6b356cfdb0a13';
test('foreign or unproved source cannot resolve authored stage stairs',()=>{
 assert.equal(resolveAuthoredStageStairs({id,category:'theater',voxels:[]},version).ok,false);
 assert.equal(resolveAuthoredStageStairs({},'').ok,false);
});
test('exact Whisperroot source resolves two mirrored stairs without asserting native movement',{skip:!process.env.BUILDER},async()=>{
 const f=await openPinnedBuilderSources(process.env.BUILDER);
 const {blueprint}=await f.inherited.inspectPlacementSource(id,version);
 const result=resolveAuthoredStageStairs(blueprint,version);
 assert.equal(result.ok,true,result.reason);
 assert.deepEqual(result.choices.map(c=>[c.at,c.asset,c.variant,c.orientation]),
   [[[7,2,13],'pack1:008','lower',3],[[21,2,13],'pack1:008','lower',1]]);
 assert(result.choices.every(c=>c.sourceClearance.forward&&c.sourceClearance.reverse));
 assert.equal(result.nativeIntrinsic,'not-run');
 assert.equal(result.grantsAuthority,false);
 const {prepareAuthoredStageStairs,readPreparedAuthoredStageStairs}=await import('../src/civilization/authored-stage-stair-receiving.mjs');
 const {createManual14SavedBridge}=await import('../src/builder-assets/manual14-layer.mjs');
 const {BLOCK}=await import('../src/voxel.mjs');
 const {tradePlacementTransform,orientedTradeShape,placeVillageTrade}=await import('../src/civilization/trade-materializer.mjs');
 const {openPendingTheater}=await import('../tools/civilization/paired-theater-frontage.mjs');
 const handle=await openPendingTheater(process.env.BUILDER,{canonicalId:id,sourceVersion:version,placementContractSha256:'dffc30800730e6aa7634c58391b9bc299ad2fa51ce98f1a6bbee5a2478772fe1'});
 assert.equal(handle.targets,7); // upper stage approach has separate exact mounted route verifier
 const unopened=structuredClone(blueprint);
 assert.equal(readPreparedAuthoredStageStairs(unopened,version),null);
 assert.throws(()=>placeVillageTrade({}, {}, unopened,{plan:{sourceVersion:version}},()=>[]),/Unverified authored stage stairs/);
 const choices=await prepareAuthoredStageStairs(blueprint,version);
 assert.deepEqual(choices.map(c=>[c.lowerTarget,c.upperTarget]),
   [[[7.5,2,12.5],[8.5,3,13.5]],[[21.5,2,12.5],[20.5,3,13.5]]]);
 for(const turns of [0,1,2,3]){
   const world={seed:8,get:()=>BLOCK.AIR,set:()=>true,placePack2:()=>true};
   const kv=new Map(),storage={getItem:k=>kv.get(k)??null,setItem:(k,v)=>kv.set(k,v),removeItem:k=>kv.delete(k)};
   const owner=createManual14SavedBridge(world,storage,{allowCompactPack1:true});
   const plan={origin:[100,7,120],turns};
   const orient=tradePlacementTransform(blueprint,plan);
   const batch=choices.map(row=>{
      const s=orientedTradeShape(row.asset,row.orientation,turns,row.variant);
      return {at:orient(row.at),asset:row.asset,numericId:s.numericId,orientation:s.orientation,variant:s.variant};
   });
   // Controlled stock materializer translation; only the two targeted Manual14
   // rows persist here. Other owners are ports, not a building mount claim.
   const result=placeVillageTrade(world,{
     manual14:{placeMany(rows){
       const stairRows=rows.filter(row=>batch.some(b=>String(b.at)===String(row.at)));
       assert.deepEqual(stairRows,batch);
       return owner.placeMany(stairRows);
     }},
     pack3:{placeMany:()=>({ok:true})},
     pack5:{layer:{place:()=>({ok:true})},save:()=>{}},
   },blueprint,{plan:{...plan,sourceVersion:version,foundation:[]},approachFill:[]},orient);
   assert.equal(result.fixtureChoices.length,2);
   const bytes=storage.getItem(owner.key), reopen=createManual14SavedBridge({seed:8,get:()=>BLOCK.AIR},storage,{allowCompactPack1:true});
   assert.equal(reopen.blocked,null);assert.equal(reopen.layer.size(),2);assert.equal(JSON.stringify(reopen.snapshot()),bytes);
   for(const row of batch){
     const check=reopen.layer.get(row.at);
     assert.equal(check.orientation,row.orientation);
     assert.equal(check.variant,'lower');
     assert.deepEqual(reopen.layer.readShape(...row.at,'collision').boxes,
       orientedTradeShape(row.asset,row.orientation,0,'lower').collisionBoxes);
   }
 }
 for(const mutate of [b=>b.voxels.reverse(),b=>b.voxels.find(x=>x.role==='stage-stair-candidate').upperLanding.x++,b=>b.id='different']){
  const copy=structuredClone(blueprint);mutate(copy);assert.equal(resolveAuthoredStageStairs(copy,version).ok,false);
 }
});
