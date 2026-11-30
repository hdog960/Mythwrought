import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {observeCover} from '../src/age-of-endurance/cover.mjs';
const host={probePrismResident:true,geometryRevision:'g1'};
test('original voxel roof: open, partial, full, and removed roof',()=>{
 const w=new Pack2LiveWorld(new VoxelWorld(179)),p={x:.95,feet:201,z:.95};
 assert.equal(observeCover(w,p,host).coverRays,0);
 assert.equal(w.set(0,204,0,BLOCK.STONE),true);
 assert.equal(observeCover(w,p,host).coverRays,2);
 for(const [x,z] of [[0,1],[1,0],[1,1]])assert.equal(w.set(x,204,z,BLOCK.WOOD),true);
 const before=JSON.stringify(w.save());assert.equal(observeCover(w,p,host).coverRays,5);assert.equal(JSON.stringify(w.save()),before);
 assert.equal(w.set(1,204,1,BLOCK.AIR),true);assert.equal(observeCover(w,p,host).coverRays,4);
});
test('original source rejects unclassified cover and unproven residency',()=>{
 const w=new Pack2LiveWorld(new VoxelWorld(179)),p={x:.5,feet:201,z:.5};
 assert.equal(w.set(0,204,0,BLOCK.LEAVES),true);assert.equal(observeCover(w,p,host).known,false);
 assert.equal(observeCover(w,p,{...host,probePrismResident:false}).known,false);
 assert.equal(observeCover(w,p,{...host,geometryRevision:''}).known,false);
 assert.equal(observeCover(w,{...p,feet:256},host).known,false);
});
