import test from 'node:test';
import assert from 'node:assert/strict';
import {planHeightStream} from '../src/world-height-stream.mjs';
import {runtimeMeshKey} from '../src/world-height.mjs';
import {chunkWindow} from '../src/voxel.mjs';
import {admitUpperGpuBatch,UPPER_SECTION_BYTES} from '../src/world-height-budget.mjs';
test('grounded Frostfold geometry keeps all eight authored owners plus competing natural owner',()=>{
 const player={x:-410.5,feet:10,z:2677.5};
 const roofs=new Set(['-25,168','-25,169','-26,167','-26,168','-26,169','-27,167','-27,168','-27,169'].map(k=>'sky:'+k+',0'));
 const natural='sky:-26,166,0';
 const world={edits:{upperOccupied:k=>roofs.has(k)},base:{surfaceApproachUpperOccupied:k=>k===natural}};
 const legacy=chunkWindow(player.x,player.z,2).map(c=>({...c,section:0}));
 const selected=planHeightStream(world,player,legacy),keys=new Set(selected.map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));
 assert.equal(selected.length,25);assert.equal(selected.filter(c=>c.occupied).length,9);
 for(const k of [...roofs,natural])assert(keys.has(k),k);
 assert.equal(planHeightStream({...world,edits:{upperOccupied:()=>false}},player,legacy).filter(c=>c.occupied).length,1);
});
test('expanded admission preserves default and staging/section checks',()=>{
 const resident=new Map(Array.from({length:8},(_,i)=>['k'+i,{section:1,count:UPPER_SECTION_BYTES/36,waterCount:0}]));
 const item={key:'ninth',section:1,vertices:new Float32Array(9),water:new Float32Array()};
 assert.throws(()=>admitUpperGpuBatch(resident,[item]),/aggregate/);
 assert.equal(admitUpperGpuBatch(resident,[item],9).owners,9);
 assert.throws(()=>admitUpperGpuBatch(resident,[{...item,vertices:new Float32Array(UPPER_SECTION_BYTES/4+9)}],9),/864 KiB/);
 assert.throws(()=>admitUpperGpuBatch(resident,[item],13),/capacity/);
});
