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