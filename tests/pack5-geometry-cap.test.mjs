import test from 'node:test';
import assert from 'node:assert/strict';
import {createPack5GpuStream,pack5TerrainVertices,pack5IndexedPartition,PACK5_DRAW_INSTANCE_BUDGET,
 PACK5_GPU_RESIDENT_BYTES,PACK5_GPU_MAX_PAGES,PACK5_GPU_PAGE_BYTES,PACK5_GPU_PAGE_INSTANCES,
 PACK5_MESH_REFERENCE_LIMIT} from '../src/pack5-integration/terrain-buffer.mjs';
import {resolvePack5BuilderAsset} from '../src/pack5-integration/catalog.mjs';

const symbolicId='pack5:080',variant='hearth-running-bond';
const asset=resolvePack5BuilderAsset(symbolicId,variant);
const m=asset.mesh(asset.descriptor,{rotation:0});
const meshAt=at=>({...m,positions:Float32Array.from(m.positions,(v,i)=>v+at[i%3])});
const rows=Array.from({length:289},(_,i)=>({anchor:[i%17-8,5,Math.floor(i/17)-8],symbolicId,variant,rotation:0}));
function run(inList,options={}){
 let pending, buffer;
 const draws=[],uploads=[];
 const gl={ARRAY_BUFFER:1,STATIC_DRAW:2,NO_ERROR:0,createBuffer:()=>({}),deleteBuffer(){},getError:()=>0,
  bindBuffer(_,b){buffer=b;},bufferData(_,data){buffer.x=data[0];uploads.push(data.byteLength);},
  vertexAttribPointer(){},drawArrays(_,i,n){draws.push([buffer.x,n]);}};
 const pager=createPack5GpuStream(gl,{list:()=>inList,meshAt},options);
 for(let i=1;i<=PACK5_GPU_MAX_PAGES;i++){
  const before=uploads.length;pager.refresh([0,5,0],i*1000);assert.ok(uploads.length-before<=1);
  pending=pager.stats().pendingPages;if(!pending)break;
 }
 assert.equal(pending,0);
 pager.draw({atPos:0,atColor:1,atUv:2,atMat:3});
 return {stats:pager.stats(),draws,uploads};
}
const old={maxInstances:256,maxPages:8,maxBytes:2*1024*1024};
test('real authored geometry exceeds all three old aggregate budgets while retaining page bounds',t=>{
 assert.deepEqual([PACK5_DRAW_INSTANCE_BUDGET,PACK5_GPU_MAX_PAGES,PACK5_GPU_RESIDENT_BYTES],[2560,80,20*1024*1024]);
 assert.deepEqual([PACK5_GPU_PAGE_BYTES,PACK5_GPU_PAGE_INSTANCES],[384*1024,12]);
 const legacy=run(rows,old), current=run(rows);
 assert.ok(legacy.stats.instances<rows.length&&legacy.stats.drawCalls<=8);
 assert.equal(current.stats.instances,rows.length);
 assert.equal(current.stats.budgetExcluded,0);
 assert.ok(current.stats.drawCalls>8&&current.stats.drawCalls<=PACK5_GPU_MAX_PAGES);
 assert.ok(current.stats.bytes>old.maxBytes&&current.stats.bytes<=PACK5_GPU_RESIDENT_BYTES);
 assert.ok(current.uploads.every(x=>x<=PACK5_GPU_PAGE_BYTES));
 t.diagnostic(JSON.stringify({old:[legacy.stats.instances,legacy.stats.drawCalls,legacy.stats.bytes],new:[current.stats.instances,current.stats.drawCalls,current.stats.bytes]}));
});
test('old and new options keep exact low-density page/draw ordering',()=>{
 const input=rows.slice(0,14);
 const legacy=run(input,old),current=run(input);
 assert.deepEqual(legacy.draws,current.draws);assert.deepEqual(legacy.uploads,current.uploads);
});
test('expanded reference policy keeps complete triangles and the Uint16 restart fence',()=>{
 assert.equal(PACK5_MESH_REFERENCE_LIMIT,1_000_000);
 const geometry={positions:Float32Array.of(0,0,0,1,0,0,0,0,1),colors:new Float32Array(12).fill(1),
  indices:Uint16Array.from({length:100_002},(_,i)=>i%3)};
 assert.equal(pack5TerrainVertices(geometry).length,100_002*9);
 const n=65536, many={positions:new Float32Array(n*3),colors:new Float32Array(n*4).fill(1),
  indices:Uint16Array.from({length:n+2},(_,i)=>i%n)};
 for(let i=0;i<n;i++)many.positions[i*3]=i;
 const edge={...many,indices:many.indices.subarray(0,65535)};
 for(const exactWords of [true,false]){
  const admitted=pack5IndexedPartition(edge,{exactWords});
  assert.equal(admitted.vertices.length/8,65535);
  assert.equal(admitted.indices.at(-1),65534);
 }
 assert.throws(()=>pack5IndexedPartition(many),/index overflow/);
 assert.throws(()=>pack5IndexedPartition(many,{exactWords:true}),/index overflow/);
});
