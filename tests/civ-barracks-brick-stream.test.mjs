import test from 'node:test';
import assert from 'node:assert/strict';
import {createBarracksBrickStream} from '../src/civilization/barracks-brick-stream.mjs';
import {PACK5_GPU_PAGE_BYTES, PACK5_GPU_RESIDENT_BYTES} from '../src/pack5-integration/terrain-buffer.mjs';
import {barracksBrickPacket} from '../src/civilization/barracks-brick-packet.mjs';

test('the authenticated brick stream evicts before replacing, observes range, resets and disposes',()=>{
  const rows=Array.from({length:2110},(_,i)=>({anchor:[i%22,12+Math.floor(i/484),Math.floor(i/22)%22],
    symbolicId:'pack5:080',variant:'hearth-running-bond',rotation:0}));
  const live=new Map(), bound=new Map(), draws=[];
  let peak=0;
  const empty=()=>{};
  const gl={createBuffer:()=>({}),createVertexArray:()=>({}),deleteVertexArray:empty,bindVertexArray:empty,
    deleteBuffer:b=>live.delete(b),isContextLost:()=>false,getError:()=>0,NO_ERROR:0,
    ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,bindBuffer:(k,b)=>bound.set(k,b),
    bufferData:(k,d)=>{live.set(bound.get(k),d.byteLength);peak=Math.max(peak,[...live.values()].reduce((a,b)=>a+b,0));},
    useProgram:empty,enableVertexAttribArray:empty,vertexAttribPointer:empty,vertexAttribIPointer:empty,
    vertexAttribDivisor:empty,drawElementsInstanced:(mode,n,type,offset,count)=>draws.push([n,count])};
  const gpu=createBarracksBrickStream(gl,{list:()=>rows,meshAt:empty},()=>true,()=>({attrs:[0,1,2]}));
  const eye=[10,13,10],attributes={atPos:0,atColor:1,atUv:2,atMat:3};
  const refresh=()=>{gpu.refresh(eye);gpu.refresh(eye);};
  refresh();
  assert.equal(gpu.stats().bytes,barracksBrickPacket(rows).geometryBytes);
  assert.equal(gpu.draw(attributes,{},empty),2110*1512);
  assert.deepEqual(draws,[[1512,2110]]);
  assert.equal(gpu.stats().pendingPages,0);
  assert.equal(gpu.stats().budgetExcluded,0);
  assert.equal(gpu.stats().maxResidentBytes,PACK5_GPU_RESIDENT_BYTES);
  const limit=gpu.stats().bytes;
  rows.pop();refresh();
  assert.equal(gpu.stats().instances,2109);
  assert.equal(peak,limit);
  assert(peak<PACK5_GPU_PAGE_BYTES);
  gpu.refresh([100,10,100]);
  assert.equal(live.size,0);
  assert.equal(gpu.draw(attributes,{},empty),0);
  refresh();
  live.clear();
  gpu.invalidate();
  assert.equal(gpu.draw(attributes,{},empty),0);
  refresh();
  assert.equal(gpu.draw(attributes,{},empty),2109*1512);
  gpu.dispose();
  assert.equal(live.size,0);
});
