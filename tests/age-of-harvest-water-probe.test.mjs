import test from 'node:test';
import assert from 'node:assert/strict';
import {FourRegionWorld,fourRegionProfile,M7_ENVIRONMENT_GENERATOR} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {oasisSites} from '../src/manual-biomes/environment-oasis.mjs';
import {v6BiomeAt} from '../src/manual-biomes/v6-balanced-biomes.mjs';
import {terrainHeight,BLOCK,VoxelWorld} from '../src/voxel.mjs';
import {probeNaturalOasisWater} from '../src/age-of-harvest/water-probe.mjs';
test('original environment oasis observation excludes edits and placed water',()=>{
 const seed=179,base=new FourRegionWorld(seed,fourRegionProfile(seed,M7_ENVIRONMENT_GENERATOR)),world=new Pack2LiveWorld(base);
 let found=null;
 const centers=[];
 for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){
  const region=v6BiomeAt(x*512,z*512,seed);
  if(region?.name==='desert')centers.push(region.center);
 }
 for(const center of centers){
  for(const [x,z] of oasisSites(center,seed)){
   const y=terrainHeight(x,z,seed)-1;
   const p=probeNaturalOasisWater(world,[x,y,z]);
   if(p){found=p;break;}
  }
  if(found)break;
 }
 assert.ok(found,'bounded original desert site search must find natural water');
 assert.equal(found.eligibility,'unverified');assert.equal(base.edits.size,0);assert.equal(world.pack2Cells.size,0);
 assert.equal(base.set(...found.cell,BLOCK.AIR),true);assert.equal(probeNaturalOasisWater(world,found.cell),null);
 const legacy=new Pack2LiveWorld(new VoxelWorld(seed));assert.equal(probeNaturalOasisWater(legacy,found.cell),null);
 assert.equal(probeNaturalOasisWater({get:()=>76},found.cell),null);
});
