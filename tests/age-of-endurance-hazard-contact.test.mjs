import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {WATER_CANDIDATE_ID,waterCell} from '../src/block-packs/pack-2/water.mjs';
import {observeSubmersion} from '../src/age-of-endurance/hazard-contact.mjs';
const host={bodyPrismResident:true,geometryRevision:'g1'};
test('real Pack2 water: dry, body only, then actual head immersion',()=>{
 const w=new Pack2LiveWorld(new VoxelWorld(179)),p={x:.5,feet:201,z:.5};
 assert.equal(observeSubmersion(w,p,host).headImmersionPermille,0);
 assert.equal(w.placePack2(0,201,0,WATER_CANDIDATE_ID,waterCell()),true);
 const wet=observeSubmersion(w,p,host);assert.ok(wet.bodyImmersionPermille>0);assert.equal(wet.headImmersionPermille,0);
 assert.equal(w.placePack2(0,202,0,WATER_CANDIDATE_ID,waterCell()),true);
 const before=JSON.stringify(w.pack2Snapshot()),full=observeSubmersion(w,p,host);
 assert.equal(full.headImmersionPermille,1000);assert.equal(full.bodyImmersionPermille,1000);assert.equal(JSON.stringify(w.pack2Snapshot()),before);
 assert.equal(observeSubmersion(w,p,{...host,bodyPrismResident:false}).known,false);
 assert.equal(observeSubmersion(w,{...p,feet:256},host).known,false);
});
