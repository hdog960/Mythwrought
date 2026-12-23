import test from 'node:test';
import assert from 'node:assert/strict';
import {walkRepresentativeSegments} from './helpers/civ-fast-representative.mjs';
test('target coverage captures actual required versus unrelated fault identity and still refuses both',async()=>{
 const owner='sky:23,-18,0',other='sky:25,-19,0',at=[404.5,15,-267.5];
 for(const lost of [false,true]) {
  const oldWindow=globalThis.window,oldDocument=globalThis.document,oldRaf=globalThis.requestAnimationFrame;
  try {
   globalThis.window={__mythwroughtTest:{startCivVisualWitness(){},snapshot:()=>({graphics:{lost,shaderReady:true},chunks:[other],pending:[owner],gpuRetry:{pendingRetries:2}}),
    m5ObservedPose:()=>({x:at[0],feet:at[1],z:at[2],onGround:true,creative:false}),gpuUploadFaults:()=>[{key:owner,reason:'Indexed terrain section exceeds addressable vertices',attempt:2,until:5},{key:other,reason:'other actual fault',attempt:1,until:8}],
    civVisualWitnessFrame:()=>({wanted:[owner,other],drawn:[other]})}};
   globalThis.document={querySelector:()=>({dataset:{renderedFrames:'81'}})};
   globalThis.requestAnimationFrame=cb=>setImmediate(cb);
   await assert.rejects(walkRepresentativeSegments({evaluate:(f,v)=>f(v)},{segments:[],route:[at],owners:[owner],atOwners:()=>new Set([owner])}),e=>{
    const f=e.coverageFault;assert.equal(f.kind,lost?'context-lost':'gpu-upload-retry');assert.equal(f.frame,81);assert.deepEqual(f.at,at);assert.equal(f.faults[0].required,true);assert.equal(f.faults[0].pending,true);assert.equal(f.faults[0].drawn,false);assert.equal(f.faults[1].required,false);assert.equal(f.faults[1].drawn,true);assert.deepEqual(f.requiredMissing,[owner]);return true;
   });
  }finally{globalThis.window=oldWindow;globalThis.document=oldDocument;globalThis.requestAnimationFrame=oldRaf;}
 }
});
