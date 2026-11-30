import test from 'node:test';
import assert from 'node:assert/strict';
import {FourRegionWorld,fourRegionProfile,M8_MOUNTAIN_GENERATOR} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK,baseBlock,terrainHeight,VoxelWorld} from '../src/voxel.mjs';
import {VEILREACH_GENERATOR} from '../src/environment-ground.mjs';
import {probeProfileOre} from '../src/age-of-harvest/profile-ore-probe.mjs';
for(const generator of [M8_MOUNTAIN_GENERATOR,VEILREACH_GENERATOR]){
 test('original combined profile buried ore diagnostic '+generator,()=>{
  const seed=179,base=new FourRegionWorld(seed,fourRegionProfile(seed,generator)),world=new Pack2LiveWorld(base);
  let found=null;
  for(let z=-12;z<=12&&!found;z++)for(let x=-12;x<=12&&!found;x++)for(let y=1;y<terrainHeight(x,z,seed)-2;y++){
    if(baseBlock(x,y,z,seed)===BLOCK.ORE){found=probeProfileOre(world,[x,y,z]);if(found)break;}
  }
  assert.ok(found);assert.equal(found.generator,generator);assert.equal(found.block,BLOCK.ORE);assert.equal(found.eligibility,'unverified');assert.equal(base.edits.size,0);
  assert.equal(world.set(...found.cell,BLOCK.AIR),true);assert.equal(probeProfileOre(world,found.cell),null);
  assert.equal(probeProfileOre(new Pack2LiveWorld(new VoxelWorld(seed)),found.cell),null);
  assert.equal(probeProfileOre(world,[0,-211,0]),null);assert.equal(probeProfileOre(world,[0,257,0]),null);
 });
}
