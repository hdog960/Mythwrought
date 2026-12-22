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

// Exact Sundial owner layout with one resolved authored Pack 5 fixture. The
// sparse control checks the window selection, not the independent saved proof.
test('resolved Pack 5 fixture does not suppress authored outer ground coverage',()=>{
 const player={x:1149.5,feet:10,z:-349.5},legacy=chunkWindow(player.x,player.z,2).map(c=>({...c,section:0}));
 const columns=['70,-20','70,-21','70,-22','71,-20','71,-21','71,-22','72,-20','72,-21','72,-22'];
 const roofs=new Set(columns.filter(k=>k!=='70,-22').map(k=>'sky:'+k+',0'));
 const edits=new Map(columns.map(k=>{const [x,z]=k.split(',').map(Number);return [[x*16,11,z*16].join(','),3]}));
 edits.upperOccupied=k=>roofs.has(k);
 const world={get(){throw Error('no voxel scans');},edits,pack2Cells:new Map(),pack3Runtime:{entries:()=>[]},manual14Layer:{entriesInSection:()=>[]},pack5Layer:{count:()=>1,list:()=>[{symbolicId:'pack5:080',variant:'hearth-running-bond',anchor:[1148,11,-333],rotation:0}]}};
 const selected=planHeightStream(world,player,legacy),keys=new Set(selected.map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));
 assert.equal(selected.length,25);for(const k of [...columns,...roofs])assert(keys.has(k),k);
 const fallback=planHeightStream({...world,pack5Layer:{count:()=>1}},player,legacy).map(c=>runtimeMeshKey(c.cx,c.cz,c.section));
 assert(!fallback.includes('70,-20')&&!fallback.includes('72,-20'));
});
// Genuine Meadowacre Starfield owner topology: eleven upper owners, twelve ground owners, and three natural near-body sections.
test('surface authored ground can retain one extra region without evicting nearby natural ground',()=>{
 const player={x:-4240.5,feet:7,z:1104.5},legacy=chunkWindow(player.x,player.z,2).map(c=>({...c,section:0}));
 const columns=Array.from({length:4},(_,i)=>-267+i).flatMap(x=>[69,70,71].map(z=>`${x},${z}`));
 const roofs=new Set(columns.filter(k=>k!=='-267,69').map(k=>'sky:'+k+',0'));
 const edits=new Map(columns.map(k=>{const [x,z]=k.split(',').map(Number);return [[x*16,9,z*16].join(','),3]}));
 edits.upperOccupied=k=>roofs.has(k);
 const world={get(){throw Error('no voxel scans');},edits,pack2Cells:new Map(),pack3Runtime:{entries:()=>[]},manual14Layer:{entriesInSection:()=>[]},pack5Layer:{count:()=>0,list:()=>[]}};
 const selected=planHeightStream(world,player,legacy),keys=new Set(selected.map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));
 assert.equal(selected.length,26);for(const k of [...columns,...roofs,'-266,68','-267,68','-265,68'])assert(keys.has(k),k);
});
