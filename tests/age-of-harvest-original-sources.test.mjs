import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,terrainHeight} from '../src/voxel.mjs';
import {FourRegionWorld,fourRegionProfile,M7_ENVIRONMENT_GENERATOR} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {OASIS_WATER} from '../src/manual-biomes/environment-oasis.mjs';
import {probeNaturalOasisWater} from '../src/age-of-harvest/water-probe.mjs';
import {probeLegacyTimber} from '../src/age-of-harvest/timber-probe.mjs';
import {probePlannedFungi} from '../src/age-of-harvest/forage-probe.mjs';
test('real Pack2 placed water on environmental profile never becomes natural fish source',()=>{
 const seed=179,base=new FourRegionWorld(seed,fourRegionProfile(seed,M7_ENVIRONMENT_GENERATOR)),world=new Pack2LiveWorld(base);
 const cell=[0,15,0];
 assert.equal(base.get(...cell),BLOCK.AIR);
 assert.equal(base.environmentWaterState(...cell),null);
 assert.equal(world.placePack2(...cell,OASIS_WATER.id,OASIS_WATER),true);
 assert.equal(world.get(...cell),OASIS_WATER.id);assert.equal(world.getPack2State(...cell).id,OASIS_WATER.id);
 assert.equal(probeNaturalOasisWater(world,cell),null);
 // Also test an in-range physical water cell, not only a height rejection.
 let low=null;
 for(let z=-4;z<=4&&!low;z++)for(let x=-4;x<=4;x++){
   const y=terrainHeight(x,z,seed)+1;
   if(y>=2&&y<=13&&base.get(x,y,z)===BLOCK.AIR){low=[x,y,z];break;}
 }
 assert.ok(low);
 assert.equal(world.placePack2(...low,OASIS_WATER.id,OASIS_WATER),true);
 assert.equal(world.get(...low),OASIS_WATER.id);assert.equal(probeNaturalOasisWater(world,low),null);
});
test('actual original legacy tree plan timber readback, placed wood excluded',()=>{
 const w=new VoxelWorld(179);let found=null;
 for(let dz=-1;dz<=1&&!found;dz++)for(let dx=-1;dx<=1;dx++){
  const x=dx*128+32,z=dz*128+32;
  w.naturalAndLandmarkBlock(x,terrainHeight(x,z,179),z);
  const d=w.liveDistrictCache.get(dx+','+dz);
  for(const tree of d?.trees??[]){
   const cell=tree.cells.find(row=>row[3]===BLOCK.WOOD)?.slice(0,3);
   if(cell&&probeLegacyTimber(w,cell)){found=cell;break;}
  }
  if(found)break;
 }
 assert.ok(found);assert.equal(probeLegacyTimber(w,found).eligibility,'unverified');assert.equal(w.edits.size,0);
 assert.equal(w.set(...found,BLOCK.AIR),true);assert.equal(probeLegacyTimber(w,found),null);
 const placed=[0,18,0];assert.equal(w.get(...placed),BLOCK.AIR);assert.equal(w.set(...placed,BLOCK.WOOD),true);assert.equal(probeLegacyTimber(w,placed),null);
});
test('bounded original environmental plan finds fungal scenery, not live eligibility',()=>{
 const seed=179,w=new FourRegionWorld(seed,fourRegionProfile(seed,M7_ENVIRONMENT_GENERATOR));
 let found=[];
 for(let z=-2;z<=2&&!found.length;z++)for(let x=-2;x<=2;x++){
  found=probePlannedFungi(w,x,z);if(found.length)break;
 }
 assert.ok(found.length,'expected original fungal scenery plan in bounded meadow search');
 assert.equal(w.edits.size,0);
 for(const p of found){assert.equal(p.eligibility,'unverified');assert.ok(p.instanceKey);assert.equal(p.seed,seed);}
 assert.deepEqual(probePlannedFungi(new VoxelWorld(seed),0,0),[]);
 assert.deepEqual(probePlannedFungi(w,625,0),[]);
});
