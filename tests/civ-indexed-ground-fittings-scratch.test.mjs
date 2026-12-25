import test from 'node:test';
import assert from 'node:assert/strict';
import {composeTerrainMesh} from '../src/terrain-mesh-composition.mjs';
import {UPPER_STAGE_BYTES,UPPER_CPU_COMPOSITION_BYTES} from '../src/world-height-budget.mjs';
import {MAX_CHUNK_UPLOAD_BYTES,validateChunkUploadBytes} from '../src/gpu-recovery.mjs';
const triangle=Float32Array.from([0,0,0,1,2,3,4,5,6,1,0,0,1,2,3,4,5,6,0,1,0,1,2,3,4,5,6]);
function rawTriangles(n){const x=new Float32Array(n*triangle.length);for(let o=0;o<x.length;o+=triangle.length)x.set(triangle,o);return x;}
const fits={vertices:triangle,indices:Uint16Array.of(0,1,2)};
function compose(n,owned,withFits=true){return composeTerrainMesh(rawTriangles(n),null,new Float32Array(),null,0,0,0,null,withFits?fits:null,{reuseSurfaceSource:owned});}
test('owned indexed ground fittings use bounded transient scratch and preserve every original triangle word',()=>{
 assert.equal(UPPER_STAGE_BYTES,2*1024*1024);assert.equal(UPPER_CPU_COMPOSITION_BYTES,8*1024*1024);assert.equal(MAX_CHUNK_UPLOAD_BYTES,8*1024*1024);
 assert.throws(()=>compose(14000,false),e=>e.renderBudget?.cap===UPPER_STAGE_BYTES);
 const m=compose(14000,true);assert.equal(m.indices.length,42003);assert.ok(validateChunkUploadBytes(m.vertices)<=MAX_CHUNK_UPLOAD_BYTES);
 for(let i=0;i<m.indices.length;i++){const j=m.indices[i];for(let k=0;k<9;k++)assert.equal(m.vertices[j*9+k],triangle[(i%3)*9+k]);}
 assert.throws(()=>compose(90000,true),e=>e.renderBudget?.cap===UPPER_CPU_COMPOSITION_BYTES);
});
