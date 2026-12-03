import assert from 'node:assert/strict';
import test from 'node:test';
import {createVeilreachDistanceRenderer} from '../src/veilreach/distance.mjs';
import {VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {markMobSourceMutation} from '../src/mobs/source-edit-epoch.mjs';

// Deterministic host contract, not a browser or physical GPU benchmark.
// Use real source and renderer; simulate only clock and graphics driver.
test('V2 altitude replacement retains published atlas through fault and revision cancellation',()=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'performance');
  let now=0;
  Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
  let id=0,err=0,busy=false,reject=false,failures=0,maxTransfer=0,allocations=0,draws=[];
  const bound=new Map(),live=new Set(),deleted=new Set(),fences=new Set();
  const gl={canvas:{dataset:{}},ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,STATIC_DRAW:3,
    TRIANGLES:4,FLOAT:5,UNSIGNED_BYTE:6,UNSIGNED_SHORT:7,NO_ERROR:0,
    SYNC_GPU_COMMANDS_COMPLETE:37143,ALREADY_SIGNALED:37146,TIMEOUT_EXPIRED:37147,CONDITION_SATISFIED:37148,
    isContextLost:()=>false,createBuffer(){const b=++id;live.add(b);return b;},
    deleteBuffer(b){deleted.add(b);live.delete(b);},bindBuffer(t,b){bound.set(t,b);},
    bufferData(t){if(t===1)allocations++;assert.ok(live.has(bound.get(t)));},
    bufferSubData(t,o,d){maxTransfer=Math.max(maxTransfer,d.byteLength);
      assert.ok(live.has(bound.get(t)));if(reject&&t===1){err=1285;failures++;reject=false;}},
    getError(){const n=err;err=0;return n;},
    fenceSync(){const f=++id;fences.add(f);return f;},deleteSync(f){fences.delete(f);},flush(){},
    clientWaitSync(f,flags,timeout){assert.equal(timeout,0);assert.ok(fences.has(f));return busy?37147:37146;},
    vertexAttribPointer(){},drawElements(mode,count,type,offset){
      assert.ok(live.has(bound.get(1))&&live.has(bound.get(2)));
      assert.equal(count%6,0);assert.equal(offset%12,0);draws.push(bound.get(1));
    }};
  const world={upperSourceProfile:{seed:180,sourceVersion:VEILREACH_SOURCE_V2},edits:new Map(),
    get(){return 0;},upperNaturalOccupied(){return false;}};
  const renderer=createVeilreachDistanceRenderer(gl),player={x:56,feet:120,z:40};
  function frame(){
    now+=17;draws=[];
    renderer.prepare({world,player,caveShade:0});
    renderer.draw({world,chunks:new Map(),caveShade:0,atPos:0,atColor:1,atUv:2,atMat:3});
    renderer.finishFrame();return JSON.parse(gl.canvas.dataset.veilreachAtlas);
  }
  function until(fn,label){
    for(let i=0;i<2000;i++){const state=frame();if(fn(state))return state;}
    assert.fail('timeout '+label);
  }
  try{
    const first=until(s=>s.rebuilds>0,'cold');assert.ok(first.bytes>0);assert.equal(first.gpuDeferredFrames,0);
    const stable=until(s=>!s.pending,'complete'),old=draws[0];assert.ok(old&&live.has(old));
    player.feet=stable.center.feet+25;busy=true;
    const pending=until(s=>s.gpuDeferredFrames>stable.gpuDeferredFrames,'altitude fence');
    assert.notEqual(pending.center.feet,stable.center.feet);
    assert.ok(draws.length&&draws.every(b=>b===old));
    const beforeStage=allocations,anchor=pending.center.feet;player.feet=anchor+40;
    for(let i=0;i<5;i++){
      const s=frame();assert.equal(s.center.feet,anchor);assert.equal(s.rebuilds,stable.rebuilds);
      assert.ok(draws.every(b=>b===old));
    }
    assert.equal(allocations,beforeStage);
    busy=false;reject=true;
    const failed=until(()=>failures===1,'injected upload failure');
    assert.equal(failed.rebuilds,stable.rebuilds);assert.ok(live.has(old)&&!deleted.has(old));
    assert.ok(draws.every(b=>b===old));
    const beforeRetry=allocations;
    for(let i=0;i<10;i++)frame();assert.equal(allocations,beforeRetry);
    until(()=>allocations>beforeRetry,'retry stage');
    const stage=[...live].find(b=>b!==old&&b!==bound.get(2));assert.ok(stage);
    world.edits.set('63,120,40',3);markMobSourceMutation(world);
    const revised=frame();assert.ok(deleted.has(stage));assert.equal(revised.rebuilds,stable.rebuilds);
    assert.ok(live.has(old));
    const final=until(s=>!s.pending&&s.rebuilds>stable.rebuilds,'revision publication');
    assert.ok(deleted.has(old));assert.ok(final.bytes<=884736);assert.ok(maxTransfer<=65536);
    renderer.invalidate();assert.equal(live.size,0);assert.equal(fences.size,0);
  }finally{
    renderer.invalidate();
    if(descriptor)Object.defineProperty(globalThis,'performance',descriptor);
    else delete globalThis.performance;
  }
});
