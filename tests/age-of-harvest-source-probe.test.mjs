import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK,VoxelWorld,baseBlock,terrainHeight} from '../src/voxel.mjs';
import {probeLegacyOre} from '../src/age-of-harvest/source-probe.mjs';
test('original seeded ore probe, edited or ordinary cells excluded; no save mutation',()=>{
 const world=new VoxelWorld(179);let cell=null;
 for(let z=-12;z<=12&&!cell;z++)for(let x=-12;x<=12&&!cell;x++)for(let y=1;y<terrainHeight(x,z,179)-2;y++){
  if(baseBlock(x,y,z,179)===BLOCK.ORE&&probeLegacyOre(world,[x,y,z])){cell=[x,y,z];break;}
 }
 assert.ok(cell);const size=world.edits.size;const p=probeLegacyOre(world,cell);
 assert.equal(p.block,BLOCK.ORE);assert.equal(p.eligibility,'unverified');assert.equal(world.edits.size,size);
 assert.equal(probeLegacyOre(world,[0,-100,0]),null);assert.equal(probeLegacyOre(world,[0,257,0]),null);
 assert.equal(world.set(...cell,BLOCK.AIR),true);assert.equal(probeLegacyOre(world,cell),null);
 assert.equal(probeLegacyOre({get:()=>BLOCK.ORE},cell),null);
});
