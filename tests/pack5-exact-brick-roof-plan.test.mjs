import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planExactPack5BrickRoof} from '../src/pack5-integration/exact-brick-roof-plan.mjs';
import {pack5UpperRecord} from '../src/pack5-integration/upper-sections.mjs';
import {UPPER_SECTION_BYTES} from '../src/world-height-mesh-pages.mjs';
const fixture=()=>process.env.SUNVEIL_OAK_SOURCE?JSON.parse(fs.readFileSync(process.env.SUNVEIL_OAK_SOURCE)):{voxels:Array.from({length:152},(_,i)=>({x:i%13,y:8,z:Math.floor(i/13),material:'pack5:080',orientation:0,physicalVariant:'hearth-running-bond'}))};
const owner='sky:-360,-27,0';
function rows(){
 return fixture().voxels.filter(r=>r.material==='pack5:080')
   .map(r=>[r.x-5757,r.y+12,r.z-430,r.material,r.orientation,r.physicalVariant])
   .filter(r=>pack5UpperRecord(r)?.has(owner));
}
test('actual Sunveil owner keeps all stock triangles bit exact in the bounded instance plan',()=>{
 const stock=rows();assert.equal(stock.length,152);
 assert.equal(stock.reduce((s,r)=>s+pack5UpperRecord(r).get(owner).byteLength,0),8273664);
 const packet=planExactPack5BrickRoof(stock);assert.ok(packet);assert.equal(packet.owner,owner);
 assert.equal(packet.groups[0].indices.length*packet.groups[0].anchors.length/3,229824);
 console.log({exactSunveilBytes:packet.geometryBytes});
});
test('nonstock variant, duplicate anchors and true combined byte overflow refuse',()=>{
 const stock=rows(), first=stock[0];
 assert.equal(planExactPack5BrickRoof([[...first.slice(0,5),'foreign-roof']]),null);
 assert.equal(planExactPack5BrickRoof([first,first]),null);
 assert.equal(planExactPack5BrickRoof([first],{companions:UPPER_SECTION_BYTES-1}),null);
 assert.equal(planExactPack5BrickRoof([first],{cap:UPPER_SECTION_BYTES+1}),null);
});
import {brickRoofStockVertex,uploadExactBrickRoof,drawExactBrickRoof,deleteExactBrickRoof} from '../src/pack5-integration/exact-brick-roof-gpu.mjs';
test('GPU packet uses stock shader material 0, actual indexed instanced draw and failure rollback',()=>{
 const packet=planExactPack5BrickRoof(rows());
 const glMock=failAt=>{
   let id=0, uploads=0;const live=new Set(), draws=[], programs=[];
   const alloc=()=>{const a=++id;live.add(a);return a;};
   return {live,draws,programs,ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,STATIC_DRAW:3,FLOAT:4,INT:5,UNSIGNED_SHORT:6,TRIANGLES:7,NO_ERROR:0,
     createVertexArray:alloc,createBuffer:alloc, deleteVertexArray:x=>live.delete(x),deleteBuffer:x=>live.delete(x),
     bindVertexArray(){},bindBuffer(){},enableVertexAttribArray(){},vertexAttribPointer(){},
     vertexAttribIPointer(...args){assert.deepEqual(args,[2,3,5,12,0]);},vertexAttribDivisor(a,n){assert.deepEqual([a,n],[2,1]);},
     bufferData(){if(++uploads===failAt)throw Error('mock driver allocation');},
     isContextLost:()=>false,getError:()=>0,
     useProgram:p=>programs.push(p),drawElementsInstanced:(...a)=>draws.push(a)};
 };
 const stock='#version 300 es\nin vec3 aPos; in vec3 aColor; in vec2 aUv; in float aMat;\nvoid main(){ vec3 d=aPos-uEye; vColor=aColor; }';
 const shader=brickRoofStockVertex(stock);
 assert.match(shader,/const float aMat=0.0/);assert.match(shader,/vColor=aColor/);
 assert.throws(()=>brickRoofStockVertex(stock.replace('vec3 d=','vec3 q=')),/Unexpected stock/);
 const gpu={attrs:[0,1,2],program:'exact',uniforms:{}};
 const positive=glMock();
 const part=uploadExactBrickRoof(positive,gpu,packet);
 drawExactBrickRoof(positive,gpu,part,'terrain');
 assert.deepEqual(positive.draws,[[7,1512,6,0,152]]);
 assert.deepEqual(positive.programs,['exact','terrain']);
 deleteExactBrickRoof(positive,part);assert.equal(positive.live.size,0);
 for(const n of [1,2,3]){
   const faulty=glMock(n);assert.throws(()=>uploadExactBrickRoof(faulty,gpu,packet),/mock driver/);
   assert.equal(faulty.live.size,0);
 }
});
import {buildPack5UpperSections} from '../src/pack5-integration/upper-sections.mjs';
import {createUpperBatchBuilder,admitUpperGpuBatch,upperGpuStats,validateUpperSectionGeometry} from '../src/world-height-budget.mjs';

test('stock composed owner carries unchanged dense geometry, exact roof and original aggregate limits',()=>{
 const stock=rows(),denseRow=[-5750,24,-423,'pack5:079',0,'chalk-lime-oak-backed'];
 const fallback=buildPack5UpperSections([denseRow,stock[0]]);
 assert.equal(fallback.section(owner).brickRoof,null);
 assert.deepEqual(fallback.get(owner),fallback.section(owner).dense);
 const index=buildPack5UpperSections([...stock,denseRow]);
 const section=index.section(owner);
 assert.deepEqual(section.dense,pack5UpperRecord(denseRow).get(owner));
 assert.equal(section.brickRoof.geometryBytes,15600);
 const {brickRoof,dense:vertices}=section, water=new Float32Array();
 const work={key:owner,section:1,vertices,water,brickRoof};
 const bytes=vertices.byteLength+brickRoof.geometryBytes;
 const batch=createUpperBatchBuilder(()=>true);
 batch.add(work);assert.equal(batch.staged,bytes);
 assert.equal(admitUpperGpuBatch(new Map(),batch.finish()).bytes,bytes);
 assert.equal(upperGpuStats(new Map([[owner,{section:1,count:vertices.length/9,waterCount:0,brickRoof:{bytes:brickRoof.geometryBytes}}]])).bytes,bytes);
 assert.throws(()=>validateUpperSectionGeometry(vertices,water,null,null,null,false,null,undefined,'sky:0,0,0',brickRoof),/Unverified brick roof owner/);
 assert.throws(()=>validateUpperSectionGeometry(vertices,water,null,null,null,false,null,undefined,owner,{...brickRoof}),/Unverified brick roof owner/);
 const saturated=new Float32Array(UPPER_SECTION_BYTES/4);
 assert.throws(()=>validateUpperSectionGeometry(saturated,water,null,null,null,false,null,undefined,owner,brickRoof),/budget/);
 const later=index.withRemoved(stock[0].slice(0,3)).index;
 assert.equal(later.section(owner).brickRoof.vertexCount,151*1512);
 assert.equal(section.brickRoof.vertexCount,152*1512);
});
test('brick pass derives from actual stock terrain shader source, preserving fragment ABI',async()=>{
 const {withCompactPack3RoofVertex}=await import('../src/builder-assets/pack3-roof-compaction.mjs');
 const {runInNewContext}=await import('node:vm');
 const code=fs.readFileSync(new URL('../src/main.mjs',import.meta.url),'utf8');
 const match=code.match(/const VS=withCompactPack3RoofVertex\((\[[\s\S]*?\]\.join\('\\n'\))\);/);
 assert.ok(match);
 const base=withCompactPack3RoofVertex(runInNewContext(match[1]));
 const vertex=brickRoofStockVertex(base);
 assert.match(vertex,/vRoofUvChannels\[3\]/);
 assert.match(vertex,/out vec3 vColor,vSkyWorld/);
 assert.match(vertex,/vVeilreachSky=int\(uVeilreachWorld>.5&&aPos.y>=35.0\)/);
 assert.match(vertex,/vColor=aColor; vSkyWorld=aPos; vDistance=length\(d\); vTextureUv=aUv/);
});
test('second real Sunveil translation above counterfactual raw cap uses exact packet without widening any buffer',()=>{
 const proof=process.env.SUNVEIL_OAK_SOURCE?fixture().voxels.filter(r=>r.material==='pack5:080')
   .map(r=>[r.x+4927,r.y+12,r.z+1951,r.material,r.orientation,r.physicalVariant])
   .filter(r=>pack5UpperRecord(r)?.has('sky:308,122,0')):
   Array.from({length:179},(_,i)=>[4928+i%13,20,1952+Math.floor(i/13),'pack5:080',0,'hearth-running-bond']);
 const key='sky:308,122,0';
 assert.equal(proof.length,179);
 assert.equal(proof.reduce((sum,row)=>sum+pack5UpperRecord(row).get(key).byteLength,0),9743328);
 assert.equal(UPPER_SECTION_BYTES,884736);
 const index=buildPack5UpperSections(proof), packet=index.section(key);
 assert.equal(packet.dense.byteLength,0);
 assert.equal(packet.brickRoof.geometryBytes,15924);
 assert.equal(packet.brickRoof.vertexCount,270648);
 assert.equal(index.withRemoved(proof[0].slice(0,3)).index.section(key).brickRoof.geometryBytes,15912);
 const mixed=proof.map((r,i)=>i===proof.length-1?[...r.slice(0,4),1,r[5]]:r);
 assert.throws(()=>buildPack5UpperSections(mixed),/geometry budget/);
 const full=new Float32Array(UPPER_SECTION_BYTES/4),empty=new Float32Array();
 assert.throws(()=>validateUpperSectionGeometry(full,empty,null,null,null,false,null,undefined,key,packet.brickRoof),/budget/);
});
