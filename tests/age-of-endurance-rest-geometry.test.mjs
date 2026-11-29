import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {WATER_CANDIDATE_ID,waterCell} from '../src/block-packs/pack-2/water.mjs';
import {observeRestGeometry} from '../src/age-of-endurance/rest-geometry.mjs';
const host={resident:true,hazardKnown:true,hazardContact:false,geometryRevision:'test-1'};
// Original engine on an isolated world; constructed high platform, not fabricated collision.
test('original voxel collision: ground, clearance, missing support and hazard denial',()=>{
 const w=new Pack2LiveWorld(new VoxelWorld(179)),p={x:.5,feet:201,z:.5,onGround:true};
 assert.equal(w.set(0,200,0,BLOCK.STONE),true);
 const before=JSON.stringify(w.save());
 assert.equal(observeRestGeometry(w,p,host).safeRest,true);
 assert.equal(JSON.stringify(w.save()),before);
 w.set(0,201,0,BLOCK.STONE);
 assert.equal(observeRestGeometry(w,p,host).safeRest,false);
 w.set(0,201,0,BLOCK.AIR);w.set(0,200,0,BLOCK.AIR);
 assert.equal(observeRestGeometry(w,p,host).safeRest,false);
 w.set(0,200,0,BLOCK.STONE);
 assert.equal(observeRestGeometry(w,p,{...host,hazardContact:true}).safeRest,false);
 assert.equal(observeRestGeometry(w,p,{...host,resident:false}).known,false);
 assert.equal(observeRestGeometry(w,p,{...host,hazardKnown:false}).known,false);
});
test('original water volume and upper body envelope deny rest',()=>{
 const w=new Pack2LiveWorld(new VoxelWorld(179)),p={x:.5,feet:201,z:.5,onGround:true};
 assert.equal(w.set(0,200,0,BLOCK.STONE),true);
 assert.equal(w.placePack2(0,201,0,WATER_CANDIDATE_ID,waterCell()),true);
 const before=JSON.stringify(w.pack2Snapshot()),r=observeRestGeometry(w,p,host);
 assert.equal(r.known,true);assert.ok(r.immersion>0);assert.equal(r.safeRest,false);
 assert.equal(JSON.stringify(w.pack2Snapshot()),before);
 assert.equal(observeRestGeometry(w,{...p,feet:256},host).known,false);
});
