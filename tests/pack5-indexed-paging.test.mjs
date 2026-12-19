import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
import {consecutiveVillageRoadStages,openVillagePlacementStage,readVillageCohortPlacements,villagePlacementReceiptReference} from '../src/civilization/placement-stage.mjs';
import {resolvePack5BuilderAsset} from '../src/pack5-integration/catalog.mjs';
import {createPack5GpuStream,pack5IndexedPartition} from '../src/pack5-integration/terrain-buffer.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const path='docs/developer-checkpoints/evidence/2026-12-17/saffroncup-general/second-stages.json.gz';
const raw=await readFile(path);
assert.equal(sha(raw),'22d2c46b6cb672f02f19c971a10791fc2309edd13f67d6b6a58f0c190cb2e6c2');
const {scope,placement,paving,journal}=JSON.parse(gunzipSync(raw));
const psha='29b01c959e69caca005e0e71af797013d207531221295664a7283298acc1803b',rsha='60016aaf58d11a4ce774d717c53e63752fe312b9bec883d02d2c37b2bd1d13bf';
assert.deepEqual([sha(placement),sha(paving)],[psha,rsha]);assert.ok(consecutiveVillageRoadStages(placement,paving,scope));
const stage=openVillagePlacementStage(paving,scope).stage;
const pr=villagePlacementReceiptReference(scope,psha,'placement'),rr=villagePlacementReceiptReference(scope,rsha,'road');
const receipts=journal[0][1].find(([n])=>n==='profiles')[1].flatMap(([,raw])=>JSON.parse(raw).receipts??[]);
const placed=receipts.find(r=>r.revision===1&&r.request.evidence===pr);
assert.ok(placed&&receipts.some(r=>r.revision===2&&r.request.evidence===rr&&r.outcome===rr));
const roster=readVillageCohortPlacements(pr,placed.outcome);
assert.deepEqual(roster,stage.plots);
const sidecar=JSON.parse(stage.staged.pack5[0]);
const rows=sidecar.entries.map(([x,y,z,symbolicId,rotation,variant])=>({anchor:[x,y,z],symbolicId,rotation,variant:variant??null}));
const sameAnchor=at=>at.join(',');
const selectKey=r=>r.anchor.join(',')+'/'+r.symbolicId+'/'+r.rotation+'/'+(r.variant??'');
const mutable=new Map(rows.map(row=>[sameAnchor(row.anchor),row]));
const meshAt=at=>{
 const row=mutable.get(sameAnchor(at));
 if(!row)return null;
 const {descriptor,mesh}=resolvePack5BuilderAsset(row.symbolicId,row.variant);
 const m=mesh(descriptor,{rotation:row.rotation});
 return {...row,positions:Float32Array.from(m.positions,(value,i)=>value+row.anchor[i%3]),colors:m.colors,indices:m.indices};
};

const eye=[-959.5,13.5,-2017.5],far=[-800,15,-2000],attrs={atPos:0,atColor:1,atUv:2,atMat:3};
function mockGL(){
 const deleted=[],calls=[],uploaded=[];
 let serial=0,bound;const bindings=new Map();
 return {deleted,calls,uploaded, failPackedIndex:false,ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,
    ARRAY_BUFFER_BINDING:34964,ELEMENT_ARRAY_BUFFER_BINDING:34965,STATIC_DRAW:35044,TRIANGLES:4,FLOAT:5126,UNSIGNED_SHORT:5123,NO_ERROR:0,
    createBuffer:()=>({id:++serial}),deleteBuffer:b=>deleted.push(b.id),getError:()=>0,
    getParameter(p){return bindings.get(p===this.ARRAY_BUFFER_BINDING?this.ARRAY_BUFFER:this.ELEMENT_ARRAY_BUFFER)??null;},
    bindBuffer(t,buffer){bound=buffer;bindings.set(t,buffer);calls.push(['bind',t,buffer?.id]);},
    bufferData(target,data){
      if(target===this.ELEMENT_ARRAY_BUFFER&&this.failPackedIndex)throw Error('simulated packed EBO failure');
      uploaded.push({target,id:bound.id,data:data.slice()});
    },
    vertexAttribPointer(){},disableVertexAttribArray(loc){calls.push(['disable',loc]);},
    enableVertexAttribArray(loc){calls.push(['enable',loc]);},vertexAttrib1f(loc,value){calls.push(['constant',loc,value]);},
    drawArrays(_t,_first,count){calls.push(['dense',count]);},drawElements(_t,count,type,offset){calls.push(['index',count,type,offset]);}};
}
function mount(gl,options={},read=meshAt){
 return createPack5GpuStream(gl,{list:()=>rows,meshAt:read},{includeRecord:row=>row.anchor[1]<20,...options});
}
const bytes=data=>Buffer.from(data.buffer,data.byteOffset,data.byteLength);
const draws=gl=>gl.calls.filter(([event])=>event==='dense'||event==='index');
const state=(stream)=>stream.stats();
function reconstruct(gl){
 const [vertex,indices]=gl.uploaded.map(row=>row.data);
 const dense=new Float32Array(indices.length*9);
 for(const [j,i] of indices.entries())dense.set(vertex.subarray(i*8,i*8+8),j*9);
 return dense;
}
test('held Umbercross complete page is bit-exact and ordered, one GPU call, unchanged default',()=>{
 const denseGL=mockGL(),packedGL=mockGL(),explicitOffGL=mockGL();
 const dense=mount(denseGL),packed=mount(packedGL,{indexNewDensePages:true}),off=mount(explicitOffGL,{indexNewDensePages:false});
 for(const stream of [dense,packed,off]){assert.equal(stream.refresh(eye,1000),true);stream.draw(attrs);}
 assert.equal(state(dense).instances,7);
 assert.equal(state(packed).instances,7);
 assert.deepEqual(state(off),state(dense));
 assert.deepEqual(bytes(explicitOffGL.uploaded[0].data),bytes(denseGL.uploaded[0].data));
 assert.equal(state(dense).bytes,365472);
 assert.equal(state(packed).bytes,88912);
 assert.deepEqual(draws(packedGL),[['index',10152,5123,0]]);
 assert.deepEqual(packedGL.calls.slice(-6),[['constant',3,0],['index',10152,5123,0],['enable',3],['bind',34963,undefined],['bind',34962,undefined],['bind',34963,undefined]]);
 assert.deepEqual(bytes(reconstruct(packedGL)),bytes(denseGL.uploaded[0].data));
 assert.equal(packed.refresh(far,2000),true);
 assert.equal(state(packed).pages,0);
 assert.deepEqual(packedGL.deleted,[1,2]);
});
test('packed upload failure cleans both GPU resources and dense fallback is newly reserved, not dual-resident',()=>{
 const gl=mockGL(),stream=mount(gl,{indexNewDensePages:true,maxBytes:400000});
 gl.failPackedIndex=true;
 assert.equal(stream.refresh(eye,1000),false);
 assert.equal(state(stream).bytes,0);
 assert.equal(state(stream).uploadFailures,1);
 assert.deepEqual(gl.deleted,[2,1]);
 gl.failPackedIndex=false;
 assert.equal(stream.refresh(eye,100000),true);
 assert.equal(state(stream).bytes,365472);
 gl.calls.length=0;stream.draw(attrs);
 assert.deepEqual(draws(gl),[['dense',10152]]);
 assert.deepEqual(gl.uploaded.map(row=>row.target),[34962,34962]);
});
test('an unsupported/suspect page measurement leaves stock fallback intact',()=>{
 const gl=mockGL(),seen=new Set();
 const stream=mount(gl,{indexNewDensePages:true,maxPages:1}, at=>{
  const key=at.join(','),m=meshAt(at);
  if(key==='-960,13,-2018'&&!seen.has(key)){
   seen.add(key);
   return {...m,indices:Uint16Array.of(0,1,65535)};
  }
  return m;
 });
 assert.equal(stream.refresh(eye,1000),true);
 assert.equal(state(stream).bytes,365472);
 stream.draw(attrs);
 assert.deepEqual(draws(gl),[['dense',10152]]);
});
test('same priority and first-256 restriction, extra byte-affordable pages only, ordinary range',()=>{
 const denseGL=mockGL(),packedGL=mockGL(),maxBytes=400000;
 const dense=mount(denseGL,{maxBytes,maxInstances:14}),packed=mount(packedGL,{indexNewDensePages:true,maxBytes,maxInstances:14});
 for(let i=0;i<8;i++) {dense.refresh(eye,1000+i);packed.refresh(eye,1000+i);}
 const a=state(dense),b=state(packed);
 assert.equal(a.visibleCandidates,b.visibleCandidates);
 assert.ok(b.instances<=14&&b.instances>=a.instances);
 assert.ok(b.pages>a.pages);
 assert.ok(b.bytes<=maxBytes);
 console.log('exact held cap control:',JSON.stringify({visible:a.visibleCandidates,dense:{pages:a.pages,instances:a.instances,bytes:a.bytes},packed:{pages:b.pages,instances:b.instances,bytes:b.bytes},maxBytes}));
 assert.deepEqual(bytes(reconstruct(packedGL)),bytes(denseGL.uploaded[0].data));
 const uploads=packedGL.uploaded.length;
 packed.refresh(eye,4000);
 assert.equal(packedGL.uploaded.length,uploads,'same resident page must never be reuploaded');
 packed.invalidate();
 assert.deepEqual(packedGL.deleted,[],'lost context owns invalid buffers');
 assert.equal(state(packed).bytes,0);
});

test('exact packed inputs retain signed-zero positions and reject invalid source references',()=>{
 const geometry={positions:Float32Array.of(-0,1,1,+0,1,1,1,1,1),
  colors:Float32Array.of(1,1,1,1,1,1,1,1,1,1,1,1),indices:Uint16Array.of(0,1,2)};
 const legacy=pack5IndexedPartition(geometry),exact=pack5IndexedPartition(geometry,{exactWords:true});
 assert.deepEqual([...legacy.indices],[0,0,1]);
 assert.deepEqual([...exact.indices],[0,1,2]);
 assert.ok(Object.is(exact.vertices[0],-0)&&Object.is(exact.vertices[8],+0));
 assert.throws(()=>pack5IndexedPartition({...geometry,indices:Uint16Array.of(0,1,65535)},{exactWords:true}),/index outside mesh/);
});
test('live buffer allocations never exceed the unchanged combined cap through range retirement',()=>{
 const gl=mockGL(),resident=new Map(),maxBytes=400000;
 let bound;
 const originalBind=gl.bindBuffer,originalUpload=gl.bufferData,originalDelete=gl.deleteBuffer;
 gl.bindBuffer=function(target,buffer){bound=buffer;originalBind.call(this,target,buffer);};
 gl.bufferData=function(target,data){
  originalUpload.call(this,target,data);
  resident.set(bound.id,data.byteLength);
  assert.ok([...resident.values()].reduce((a,b)=>a+b,0)<=maxBytes);
 };
 gl.deleteBuffer=function(buffer){resident.delete(buffer.id);originalDelete.call(this,buffer);};
 const stream=mount(gl,{indexNewDensePages:true,maxBytes});
 for(let i=0;i<9;i++)stream.refresh(eye,1000+i);
 assert.ok(resident.size>2);
 assert.equal(state(stream).bytes,[...resident.values()].reduce((a,b)=>a+b,0));
 stream.refresh(far,2000);
 assert.equal(resident.size,0);
 assert.equal(state(stream).bytes,0);
});

test('new indexed upload restores original array and VAO element bindings on success and error',()=>{
 for(const fail of [false,true]){
  const gl=mockGL(),stream=mount(gl,{indexNewDensePages:true});
  const array={id:'old array'},elements={id:'old elements'};
  gl.bindBuffer(gl.ARRAY_BUFFER,array);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
  gl.failPackedIndex=fail;
  assert.equal(stream.refresh(eye,1000),!fail);
  assert.equal(gl.getParameter(gl.ARRAY_BUFFER_BINDING),array);
  assert.equal(gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING),elements);
  if(!fail){stream.draw(attrs);assert.equal(gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING),elements);assert.equal(gl.getParameter(gl.ARRAY_BUFFER_BINDING),array);}
 }
});
