import test from 'node:test';import assert from 'node:assert/strict';
import {VoxelWorld} from '../src/voxel.mjs';import {liveVoxelDistrict} from '../src/live-voxel-world.mjs';
import {snowLegacyGroveSuppressedByClimate,suppressedSnowLegacyGrove} from '../tools/civilization/plan-initial-prestige-frontage.mjs';
test('real source-suppressed Snow legacy owners never authorize a coarse mask release without live pristine provenance',()=>{
 const seed=1417612859,raw={seed,landmarkCache:new Map()};
 const district=liveVoxelDistrict(seed,8,20,(...at)=>VoxelWorld.prototype.legacyBlockAt.call(raw,...at));
 for(const row of [{root:[1078,8,2596],falseAt:[1077,11,2598],ys:[12,13],count:58},{root:[1078,7,2618],falseAt:[1080,7,2616],ys:[12,13,14,15,16],count:226}]){
  const tree=district.trees.find(t=>t.origin.join()===row.root.join());assert.equal(tree.cells.length,row.count);
  const [x,,z]=row.falseAt;assert.deepEqual(tree.cells.filter(([a,,b])=>a===x&&b===z).map(([,y])=>y),row.ys);
  assert.equal(snowLegacyGroveSuppressedByClimate(seed,tree),true);assert.equal(snowLegacyGroveSuppressedByClimate(-1,tree),false);assert.equal(suppressedSnowLegacyGrove({seed},district,tree),false);
 }
});
test('Winterglass source district releases an actually suppressed tree but retains a real neighboring Snow grove',async()=>{
 const {FourRegionWorld,fourRegionProfile}=await import('../src/manual-biomes/profile-world.mjs');
 const {Pack2LiveWorld}=await import('../src/pack2-world.mjs');
 const {mountSettlementConstruction}=await import('../src/civilization/settlement-materializer.mjs');
 const seed=1417612859,base=new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120')),world=new Pack2LiveWorld(base),m=new Map();
 mountSettlementConstruction(world,{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},{includePack3:true,allowCompactPack1:true});
 const before=JSON.stringify(world.save());
 const district=liveVoxelDistrict(seed,-27,-70,(...a)=>base.legacyBlockAt(...a));
 const tree=district.trees.find(t=>t.origin.join()===('-3443,7,-8910'));assert.equal(tree.cells.length,58);
 assert(tree.cells.every(([x,y,z,id])=>world.get(x,y,z)!==id));
 assert.equal(suppressedSnowLegacyGrove(world,district,tree),true);
 const neighbor=liveVoxelDistrict(seed,-28,-70,(...a)=>base.legacyBlockAt(...a));
 const retained=neighbor.trees.find(t=>t.origin.join()===('-3575,4,-8943'));assert.equal(retained.cells.length,65);
 assert(retained.cells.every(([x,y,z,id])=>world.get(x,y,z)===id));
 assert.equal(suppressedSnowLegacyGrove(world,neighbor,retained),false);
 assert.equal(JSON.stringify(world.save()),before);assert.equal(world.edits.size,0);
});