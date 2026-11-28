import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {checkGroundAxisSweep,sweptGroundRegionKeys} from '../src/movement12/ground-axis-sweep.mjs';
const pose=(x=.5,feet=200,z=.5)=>({x,feet,z});
test('original upper world sweep across a chunk seam includes both real region owners',()=>{
 const world=new VoxelWorld(179);
 for(const x of [15,16])assert.equal(world.set(x,199,0,BLOCK.STONE),true);
 const a=pose(15.7),b=pose(15.75);
 assert.equal(checkGroundAxisSweep(world,a,b),'clear');
 const keys=sweptGroundRegionKeys(a,b);assert.equal(keys.length,2);assert.ok(keys.every(k=>k.startsWith('sky:')));
 assert.equal(collides(world,a.x,a.feet,a.z),false);assert.equal(collides(world,b.x,b.feet,b.z),false);
});
test('actual Pack2 slab support and solid head obstruction use authored boxes',()=>{
 const world=new Pack2LiveWorld(new VoxelWorld(179));
 assert.equal(world.placePack2(0,199,0,63,{variant:'lower'}),true);
 const a=pose(.5,199.5),b=pose(.55,199.5);
 assert.equal(checkGroundAxisSweep(world,a,b),'clear');
 assert.equal(world.placePack2(0,201,0,63,{variant:'lower'}),true);
 assert.equal(checkGroundAxisSweep(world,a,b),'collision');
});
test('actual world union dispatch fails closed for overlay ambiguity and unsupported terrain',()=>{
 const w=new VoxelWorld(179),a=pose(),b=pose(.55);
 assert.equal(checkGroundAxisSweep(w,a,b),'unsupported');
 assert.equal(w.set(0,199,0,BLOCK.STONE),true);
 let seen;w.manual14Collision=body=>{seen=body;return true;};
 assert.equal(checkGroundAxisSweep(w,a,b),'collision');assert.equal(seen[0],a.x-.28);assert.equal(seen[3],b.x+.28);
 w.manual14Collision=()=>undefined;assert.equal(checkGroundAxisSweep(w,a,b),'geometry-unverified');
});
