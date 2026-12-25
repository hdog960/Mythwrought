import test from 'node:test';
import assert from 'node:assert/strict';
import {validateUpperSectionGeometry,UPPER_SECTION_BYTES,UPPER_STAGE_BYTES} from '../src/world-height-budget.mjs';
import {planIndexedTerrainFinalBuffers} from '../src/indexed-terrain-geometry.mjs';
import {encodeIndexedTerrainStyles} from '../src/indexed-terrain-style.mjs';

test('exact styles preserve upper mesh words and honor the same combined cap without a roof instance owner',()=>{
 const raw=new Float32Array([0,0,0,1,2,3,4,5,6,1,0,0,1,2,3,4,5,6,0,1,0,1,2,3,4,5,6]);
 const plan=planIndexedTerrainFinalBuffers([raw],null,()=>{});
 const standard=plan.materializeVertices();const expected=new Uint32Array(standard.buffer);
 const encoded=encodeIndexedTerrainStyles(plan,raw,{residentCompanions:0,retainedSourceBytes:raw.byteLength});
 const positions=new Uint32Array(encoded.positions.buffer,encoded.positions.byteOffset,encoded.positions.length);
 const styles=new Uint32Array(encoded.texels.buffer);
 for(const [i,id] of encoded.styleIds.entries())for(let word=0;word<9;word++)
   assert.equal(word<3?positions[3*i+word]:styles[8*id+word-3],expected[9*i+word]);
 const water=new Float32Array(9);
 const empty=new Float32Array();
 assert.equal(validateUpperSectionGeometry(empty,water,encoded.indices,null,null,false,encoded),encoded.geometryBytes+water.byteLength);
 assert.throws(()=>validateUpperSectionGeometry(empty,water,encoded.indices.slice(),null,null,false,encoded),/Invalid styled opaque/);
 assert.throws(()=>validateUpperSectionGeometry(empty,new Float32Array(Math.floor(UPPER_SECTION_BYTES/36)*9),encoded.indices,null,null,false,encoded),/864 KiB/);
});

import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';

const triangle = new Float32Array([0,0,0,1,2,3,4,5,6,1,0,0,1,2,3,4,5,6,0,1,0,1,2,3,4,5,6]);
function triangles(count) { const output = new Float32Array(count * triangle.length); for (let at=0; at<output.length; at+=triangle.length) output.set(triangle,at); return output; }

test('ordinary Pack 3 triangles count toward the full upper draw and are assembled only once',()=>{
 const upper=triangles(7700), fittings=triangle, roofVertices=triangles(600);
 assert.ok(upper.byteLength+fittings.byteLength<UPPER_SECTION_BYTES);
 assert.ok(upper.byteLength+fittings.byteLength+roofVertices.byteLength>UPPER_SECTION_BYTES);
 let calls=0;
 const roof={size:()=>1,chunkNeedsIndex:()=>false,chunkMesh(){calls++;return roofVertices;}};
 const indexed=composeTerrainMesh(upper,roof,fittings,null,0,0,1);
 assert.equal(indexed.indexedUpperFittings,true);
 assert.ok(validateUpperSectionGeometry(indexed.vertices,new Float32Array(),indexed.indices)<=UPPER_SECTION_BYTES);
 assert.equal(calls,1);
 const small=composeTerrainMesh(triangle,roof,fittings,null,0,0,1);
 assert.equal(small.vertices.length,2*triangle.length+roofVertices.length);
 assert.equal(calls,2);
});

test('an upper roof can own exact positions when the terrain span is empty, within both byte limits',()=>{
 const empty=new Float32Array(), source=triangles(10000);
 for(let i=0;i<source.length;i+=9){source[i]=i/9;source[i+1]=-0;}
 const saved=new Uint32Array(source.slice().buffer);
 const roof={size:()=>1,chunkNeedsIndex:()=>true,chunkMesh:()=>source};
 const mesh=composeTerrainMesh(empty,roof,new Float32Array(),null,0,0,1,null,null,{reuseSurfaceSource:true});
 const style=mesh.styledOpaque;
 assert.equal(style.indices,mesh.indices);
 assert.equal(style.indices.length,source.length/9);
 assert.notEqual(style.positions.buffer,source.buffer);
 const pos=new Uint32Array(style.positions.buffer),tex=new Uint32Array(style.texels.buffer);
 for(const [i,j] of style.indices.entries())for(let k=0;k<9;k++)
   assert.equal(k<3?pos[3*j+k]:tex[8*style.styleIds[j]+k-3],saved[i*9+k]);
 assert.deepEqual(new Uint32Array(source.buffer),saved);
 assert.equal(validateUpperSectionGeometry(mesh.vertices,empty,mesh.indices,null,null,false,style),style.geometryBytes);
 const plan=planIndexedTerrainFinalBuffers([empty,source],null,()=>{});
 const limits={residentCompanions:0,retainedSourceBytes:UPPER_STAGE_BYTES-style.geometryBytes};
 assert.throws(()=>encodeIndexedTerrainStyles(plan,empty,limits),/exclusive storage/);
 limits.allowSeparatePositions=true;
 assert.equal(encodeIndexedTerrainStyles(plan,empty,limits).geometryBytes,style.geometryBytes);
 assert.throws(()=>encodeIndexedTerrainStyles(plan,empty,{...limits,retainedSourceBytes:limits.retainedSourceBytes+1}),/staging budget/);
 assert.throws(()=>encodeIndexedTerrainStyles(plan,empty,{...limits,residentCompanions:UPPER_SECTION_BYTES-style.geometryBytes+1}),/864 KiB/);
});

test('packed upper suffix is charged once when the encoder reads it by reference',()=>{
 // Synthetic attributes, byte lengths from Alderglass sky:-121,217,0.
 const original=triangles(1172), packed={vertices:new Float32Array(828000/4),indices:new Uint16Array(193200/2)};
 for(let i=0;i<packed.vertices.length;i+=9)packed.vertices[i]=i/9+.125;
 for(let i=0;i<packed.indices.length;i++)packed.indices[i]=i%(packed.vertices.length/9);
 const saved=packed.vertices.slice(), empty=new Float32Array();
 const roof={chunkNeedsIndex:()=>true,compactChunkMesh:()=>packed};
 const retained=original.byteLength+packed.vertices.byteLength+packed.indices.byteLength;
 const mesh=composeTerrainMesh(original,roof,empty,null,-121,217,1,null,null,{reuseSurfaceSource:true});
 const style=mesh.styledOpaque;
 assert.equal(retained+mesh.indices.byteLength+packed.vertices.byteLength,2176008);
 assert.ok(retained+style.geometryBytes<=UPPER_STAGE_BYTES);
 assert.ok(style.geometryBytes<=UPPER_SECTION_BYTES);
 assert.deepEqual(packed.vertices,saved);
 for(const [i,j] of packed.indices.entries())
   assert.equal(style.positions[3*mesh.indices[original.length/9+i]],saved[9*j]);
});

import { prepareOwnedUpperSource } from '../src/terrain-mesh-composition.mjs';

test('plain upper fittings reuse owned terrain before allocation and preserve every ordered vertex word',()=>{
 // Two independent sizes observed in the same Mountain section group. Synthetic attributes.
 for(const [n,m] of [[40716,3744],[52104,10428]]){
  const raw=triangles(n/3), fittings=triangles(m/3);
  for(const part of [raw,fittings])for(let i=0;i<part.length;i+=9){
   part[i]+=Math.floor(i/54)*2;
   part[i+2]=-0;
   part[i+8]=part===raw?4:19;
  }
  const expected=new Uint32Array((n+m)*9);
  expected.set(new Uint32Array(raw.buffer));
  expected.set(new Uint32Array(fittings.buffer),raw.length);
  const compose=(source,allow=true)=>composeTerrainMesh(source,null,fittings,null,0,0,1,null,null,{reuseSurfaceSource:allow});
  assert.throws(()=>compose(raw,false),/staging budget/);
  const prefix=prepareOwnedUpperSource(raw,m);
  assert.equal(raw.byteLength===0,n===52104);
  const mesh=compose(prefix), style=mesh.styledOpaque;
  assert.equal(mesh.indexedUpperFittings,true);
  assert.equal(style.positions.buffer,(prefix.vertices??prefix).buffer);
  assert.equal(style.indices.length,n+m);
  const positions=new Uint32Array(style.positions.buffer), texels=new Uint32Array(style.texels.buffer);
  for(const [i,j] of style.indices.entries())for(let k=0;k<9;k++)
   assert.equal(k<3?positions[3*j+k]:texels[style.styleIds[j]*8+k-3],expected[9*i+k]);
  assert.deepEqual(new Uint32Array(fittings.buffer),expected.subarray(n*9));
  assert.equal(validateUpperSectionGeometry(mesh.vertices,new Float32Array(),mesh.indices,null,null,false,style),style.geometryBytes);
  assert.throws(()=>validateUpperSectionGeometry(mesh.vertices,new Float32Array(9*43691),mesh.indices,null,null,false,style),/1.5 MiB/);
 }
 const tooLarge=triangles(20000);
 assert.throws(()=>prepareOwnedUpperSource(tooLarge,500),/staging budget/);
 assert.equal(tooLarge.byteLength,2160000);
});

test('plain authored upper Pack 3 roof compacts an overflowing base even without manual fittings',()=>{
 const raw=triangles(14604),roofVertices=triangles(1562),empty=new Float32Array();
 for(const [span,style] of [[raw,4],[roofVertices,19]])for(let i=0;i<span.length;i+=9){span[i]+=Math.floor(i/54)*2;span[i+2]=-0;span[i+8]=style;}
 const expected=new Uint32Array(raw.length+roofVertices.length);expected.set(new Uint32Array(raw.buffer));expected.set(new Uint32Array(roofVertices.buffer),raw.length);
 let calls=0;const roof={size:()=>1,chunkNeedsIndex:()=>false,chunkMesh(){calls++;return roofVertices;}};
 const m=composeTerrainMesh(raw,roof,empty,null,257,-505,1,null,null,{reuseSurfaceSource:true});
 assert.ok(validateUpperSectionGeometry(m.vertices,empty,m.indices,null,null,false,m.styledOpaque,undefined,'sky:257,-505,0')<=UPPER_STAGE_BYTES);
 assert.equal(calls,1);assert.equal(m.indices.length,expected.length/9);
 const dense=new Uint32Array(m.vertices.buffer),s=m.styledOpaque,pos=s&&new Uint32Array(s.positions.buffer,s.positions.byteOffset,s.positions.length),tex=s&&new Uint32Array(s.texels.buffer);
 for(const [i,j] of m.indices.entries())for(let k=0;k<9;k++)assert.equal(s?(k<3?pos[3*j+k]:tex[8*s.styleIds[j]+k-3]):dense[9*j+k],expected[9*i+k]);
});
