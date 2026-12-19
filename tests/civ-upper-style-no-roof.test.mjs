import test from 'node:test';
import assert from 'node:assert/strict';
import {validateUpperSectionGeometry,UPPER_SECTION_BYTES} from '../src/world-height-budget.mjs';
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
