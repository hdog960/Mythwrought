import assert from 'node:assert/strict';
import test from 'node:test';
import {composeTerrainMesh,prepareOwnedUpperSource} from '../src/terrain-mesh-composition.mjs';
import {UPPER_CPU_COMPOSITION_BYTES,UPPER_STAGE_BYTES,UPPER_SECTION_BYTES,validateUpperSectionGeometry,createUpperBatchBuilder,admitUpperGpuBatch} from '../src/world-height-budget.mjs';
const empty=()=>new Float32Array();
const triangle=Float32Array.from([0,0,0,1,2,3,4,5,6,1,0,0,1,2,3,4,5,6,0,1,0,1,2,3,4,5,6]);
// Exact same byte-order synthetic pair repeated: 3 distinct vertices per 6
// valid triangle vertices, no fake geometry or claim about actual Boulderfall.
function rawPairs(n,distinct=false){
 const raw=new Float32Array(n*54);
 for(let offset=0;offset<raw.length;offset+=27)raw.set(triangle,offset);
 if(distinct)for(let i=0;i<raw.length;i+=9)raw[i]=i/9;
 return raw;
}
const compose=(raw,fittings=triangle,owned=true)=>composeTerrainMesh(raw,null,fittings,null,0,0,1,null,null,{reuseSurfaceSource:owned});
test('measured-size 3,402,672 byte transient upper input can compact losslessly within 8MiB CPU cap',()=>{
 const raw=rawPairs(14924),prior=raw.byteLength,expectedWords=new Uint32Array(raw.slice().buffer),fitWords=new Uint32Array(triangle.buffer);
 assert.equal(prior+raw.length/9*2,3402672);
 assert.equal(UPPER_STAGE_BYTES,2097152);assert.equal(UPPER_SECTION_BYTES,884736);assert.equal(UPPER_CPU_COMPOSITION_BYTES,8388608);
 assert.throws(()=>compose(rawPairs(14924),triangle,false),/staging budget/);
 const owned=prepareOwnedUpperSource(raw,triangle.length/9,{allowExpandedCpuScratch:true});assert.equal(owned,raw);
 const m=compose(owned),q=m.styledOpaque;assert.ok(q);assert.equal(q.positions.byteLength,q.positions.buffer.byteLength);
 assert.equal(q.indices.length,expectedWords.length/9+fitWords.length/9);
 const pos=new Uint32Array(q.positions.buffer),tex=new Uint32Array(q.texels.buffer);
 for(const [i,j] of q.indices.entries())for(let k=0;k<9;k++){
   const expected=i<expectedWords.length/9?expectedWords[9*i+k]:fitWords[9*(i-expectedWords.length/9)+k];
   assert.equal(k<3?pos[3*j+k]:tex[8*q.styleIds[j]+k-3],expected);
 }
 assert.ok(validateUpperSectionGeometry(m.vertices,empty(),m.indices,null,null,false,q)<UPPER_SECTION_BYTES);
 // Final resident water and aggregate upload validation remain exact old caps.
 assert.throws(()=>validateUpperSectionGeometry(m.vertices,new Float32Array(43691*9),m.indices,null,null,false,q),/1.5 MiB/);
 const batch=createUpperBatchBuilder(()=>true);
 const item={...m,section:1,water:empty()};
 batch.add({...item,key:'sky:0,0,0'});batch.add({...item,key:'sky:1,0,0'});
 assert.throws(()=>batch.add({...item,key:'sky:2,0,0'}),/Upper staging budget/);
 assert.throws(()=>admitUpperGpuBatch(new Map(),[0,1,2].map(i=>({...item,key:'sky:'+i+',0,0'}))),/aggregate GPU budget/);
});
test('CPU scratch ceiling and final 16-bit index and resident ceilings still refuse',()=>{
 const large=rawPairs(39000);
 assert.throws(()=>compose(large),e=>e.renderBudget?.phase==='indexed-staging'&&e.renderBudget.cap===8388608);
 const distinct=rawPairs(11000,true);
 assert.throws(()=>compose(distinct),/addressable vertices/);
 // The transient allocation is admissible but styled final residency is not.
 const big=rawPairs(17000);
 const mesh=compose(big);
 assert.throws(()=>validateUpperSectionGeometry(mesh.vertices,new Float32Array(43691*9),mesh.indices,null,null,false,mesh.styledOpaque),e=>e.renderBudget?.phase==='section-resident'&&e.renderBudget.cap===1572864&&e.renderBudget.bytes>e.renderBudget.cap);
});
