import test from 'node:test';
import assert from 'node:assert/strict';
import {composeTerrainMesh} from '../src/terrain-mesh-composition.mjs';
import {validTerrainIndexRanges,planIndexedTerrainFinalBuffers} from '../src/indexed-terrain-geometry.mjs';
import {validateIndexedTerrainStylePacket,drawIndexedTerrainStyle} from '../src/indexed-terrain-style-gpu.mjs';
import {validateUpperSectionGeometry,admitUpperGpuBatch,UPPER_SECTION_BYTES} from '../src/world-height-budget.mjs';
const raw=(n,base=0)=>{const a=new Float32Array(n*9);for(let i=0;i<n;i++)a.set([base+i,1,2,0.25,0.5,0.75,0,1,3],i*9);return a;};
const empty=()=>new Float32Array();
test('stock owned upper composition retains exact ordered distinct physical vertices across local Uint16 draws',()=>{
 const a=raw(65538),expected=a.slice(), b=raw(6,80000), expectedFit=b.slice();
 assert.throws(()=>planIndexedTerrainFinalBuffers([a,b],null,()=>{},{allowGlobalDedup:true}),/addressable vertices/);
 const mesh=composeTerrainMesh(a,null,b,null,0,0,1,null,null,{reuseSurfaceSource:true});
 const p=mesh.styledOpaque;
 assert.ok(p.indexRanges.length>=2);
 const count=validateIndexedTerrainStylePacket(p);
 assert.equal(count,65544);
 assert.equal(validateUpperSectionGeometry(mesh.vertices,empty(),mesh.indices,undefined,undefined,false,p),p.geometryBytes);
 assert.ok(p.geometryBytes>UPPER_SECTION_BYTES);
 const output=new Float32Array(expected.length+expectedFit.length);
 let i=0; for(const r of p.indexRanges)for(let k=r.indexOffset;k<r.indexOffset+r.count;k++){
  const v=r.vertexOffset+p.indices[k];output.set(p.positions.subarray(v*3,v*3+3),i);
  const s=p.styleIds[v];output.set(p.texels.subarray(s*8,s*8+6),i+3);i+=9;
 }
 assert.deepEqual(output.subarray(0,expected.length),expected);
 assert.deepEqual(output.subarray(expected.length),expectedFit);
 const bad={...p,indexRanges:p.indexRanges.map(r=>({...r}))};bad.indexRanges[1].indexOffset--;
 assert.throws(()=>validateIndexedTerrainStylePacket(bad),/Invalid/);
 assert.throws(()=>validateUpperSectionGeometry(mesh.vertices,empty(),mesh.indices,undefined,undefined,false,{...p}),/Invalid segmented/);
 const saved=p.indices[0];p.indices[0]=65535;assert.equal(validTerrainIndexRanges(p.indices,count,p.indexRanges),false);p.indices[0]=saved;
 const batch=[{...mesh,water:empty(),section:1,key:'sky:0,0,1'},{...mesh,water:empty(),section:1,key:'sky:0,0,2'}];
 assert.throws(()=>admitUpperGpuBatch(new Map(),batch),/aggregate GPU budget/);
 const calls=[];const gl={ARRAY_BUFFER:1,ARRAY_BUFFER_BINDING:2,FLOAT:3,UNSIGNED_SHORT:4,TRIANGLES:5,
 getParameter:()=> 'previousArray',bindVertexArray:v=>calls.push(['vao',v]),bindBuffer:(...x)=>calls.push(['bind',...x]),
 vertexAttribPointer:(...x)=>calls.push(['position',...x]),vertexAttribIPointer:(...x)=>calls.push(['style',...x]),drawElements:(...x)=>calls.push(['draw',...x])};
 drawIndexedTerrainStyle(gl,{...p,vao:'owned',positionBuffer:'pos',styleBuffer:'style',atPos:1,atStyle:2},'previousVao');
 assert.deepEqual(calls.filter(x=>x[0]==='draw'),p.indexRanges.map(r=>['draw',5,r.count,4,r.indexOffset*2]));
 assert.deepEqual(calls.filter(x=>x[0]==='position').map(x=>x.at(-1)),p.indexRanges.map(r=>r.vertexOffset*12));
 assert.deepEqual(calls.filter(x=>x[0]==='style').map(x=>x.at(-1)),p.indexRanges.map(r=>r.vertexOffset*2));
 assert.deepEqual(calls.slice(-2),[['vao','previousVao'],['bind',1,'previousArray']]);
});
test('unowned path does not gain segmented allowance; true resident ceiling remains',()=>{
 assert.throws(()=>composeTerrainMesh(raw(65538),null,raw(6),null,0,0,1,null,null),/staging budget|addressable/);
 const larger=composeTerrainMesh(raw(105000),null,raw(6,200000),null,0,0,1,null,null,{reuseSurfaceSource:true});
 assert.ok(larger.styledOpaque.geometryBytes>1654668);
 assert.equal(validateUpperSectionGeometry(larger.vertices,empty(),larger.indices,null,null,false,larger.styledOpaque),larger.styledOpaque.geometryBytes);
 const pad=Math.floor((2097152-larger.styledOpaque.geometryBytes)/36);
 assert.ok(validateUpperSectionGeometry(larger.vertices,new Float32Array(pad*9),larger.indices,null,null,false,larger.styledOpaque)<=2097152);
 assert.throws(()=>validateUpperSectionGeometry(larger.vertices,new Float32Array((pad+1)*9),larger.indices,null,null,false,larger.styledOpaque),e=>e.renderBudget?.cap===2097152);
 assert.throws(()=>composeTerrainMesh(raw(135000),null,raw(6,200000),null,0,0,1,null,null,{reuseSurfaceSource:true}),/2 MiB budget/);
});
test('upper indexed roof-instance composition uses local ranges and retains packed source and roof accounting',()=>{
 const a=raw(65538),b=raw(6,80000);
 const compact={vertices:raw(3,90000),indices:new Uint16Array([2,1,0]),roofInstances:new Float32Array(9),roofInstanceScratchBytes:36};
 const roof={chunkNeedsIndex:()=>true,compactChunkMesh:()=>compact};
 const mesh=composeTerrainMesh(a,roof,b,null,0,0,1,null,null,{reuseSurfaceSource:true});
 const p=mesh.styledOpaque;assert.ok(p.indexRanges.length>=3);
 assert.equal(validateIndexedTerrainStylePacket(p),65547);
 const r=p.indexRanges.at(-1);assert.deepEqual(Array.from(p.indices.subarray(r.indexOffset)),[2,1,0]);
 assert.equal(mesh.roofInstances,compact.roofInstances);
 assert.equal(validateUpperSectionGeometry(mesh.vertices,empty(),mesh.indices,undefined,mesh.roofInstances,false,p),p.geometryBytes+56+p.indices.byteLength);
});
