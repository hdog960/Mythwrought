import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {UPPER_STAGE_BYTES,UPPER_SECTION_BYTES} from '../src/world-height-budget.mjs';
import {createPhysicalCircuitScene} from '../src/resonance/devices48/physical-circuit-scene.mjs';
const y=240,section=runtimeSectionForY(y);
test('eight nonempty upper owners fit actual packed geometry; ninth and duplicate owners fail closed',()=>{
 const world=new VoxelWorld(179),lamps=Array.from({length:9},(_,i)=>({id:'lamp'+i,anchor:[i*16,y,0]}));
 const scene=createPhysicalCircuitScene({world,isResident:()=>true,lamps});
 const req=lamps.map((_,cx)=>({cx,cz:0,section}));
 const a=scene.meshBatch(req.slice(0,8));assert.equal(a.upper.owners,8);
 assert.equal(a.bytes,a.batch.reduce((n,b)=>n+b.vertices.byteLength,0));
 assert.ok(a.bytes<=UPPER_STAGE_BYTES);assert.ok(a.batch.every(b=>b.vertices.byteLength>0&&b.vertices.byteLength<=UPPER_SECTION_BYTES));
 assert.throws(()=>scene.meshBatch(req),/budget/);assert.throws(()=>scene.meshBatch([req[0],req[0]]),/duplicate/);
 assert.throws(()=>scene.meshBatch(Array.from({length:26},(_,cx)=>({cx,cz:0,section}))),/owner budget/);
 world.set(128,y,0,BLOCK.STONE);assert.equal(scene.meshBatch(req).upper.owners,8);
});
test('dense sixteen-part moving geometry uses bounded original shared height batch and independent buffers',()=>{
 const world=new VoxelWorld(179);const parts=Array.from({length:16},(_,i)=>({id:'part'+i,offset:[i%4,0,Math.floor(i/4)],playerPlaced:false,assetApproved:true}));
 const machines=Array.from({length:8},(_,i)=>({id:'assembly'+i,kind:'assembly',anchor:[i*16,240,0],axis:1,travel:4,speed:.5,parts}));
 const s=createPhysicalCircuitScene({world,isResident:()=>true,machines});
 const req=machines.map((_,cx)=>({cx,cz:0,section}));
 const a=s.meshBatch(req);assert.equal(a.upper.owners,8);
 assert.equal(a.bytes,8*16*36*36);assert.ok(a.bytes<UPPER_STAGE_BYTES);
 a.batch[0].vertices.fill(0);const b=s.meshBatch(req);assert.ok(b.batch[0].vertices.some(v=>v!==0));
 assert.equal(s.diagnostics().geometryBuilds,1);
});
test('signed seam geometry and empty upper owners preserve actual section keys',()=>{
 const world=new VoxelWorld(179),s=createPhysicalCircuitScene({world,isResident:()=>true,lamps:[{id:'negative',anchor:[-1,240,-1]}]});
 const a=s.meshBatch([{cx:-1,cz:-1,section},{cx:0,cz:0,section}]);
 assert.equal(a.upper.owners,1);assert.ok(a.batch[0].vertices.byteLength>0);assert.equal(a.batch[1].vertices.byteLength,0);
 assert.equal(a.bytes,a.batch[0].vertices.byteLength);
});
