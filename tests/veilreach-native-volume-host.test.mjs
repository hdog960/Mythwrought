import test from 'node:test';
import assert from 'node:assert/strict';
import {createVeilreachVolumeHost,veilreachHostPhysicalOwners} from '../src/veilreach/native-volume-host.mjs';

function fixture(){
  let lost=false,status=1,live=0,disposals=0,draws=0,requests=0,publishes=0,cancels=0,refuse=false,delay=0;
  const seenFocus=[];
  const deleted=[],issued=[],seenMasks=[];
  const gl={SYNC_GPU_COMMANDS_COMPLETE:4,TIMEOUT_EXPIRED:1,ALREADY_SIGNALED:2,CONDITION_SATISFIED:3,
    isContextLost:()=>lost,fenceSync:()=>{const f={id:issued.length};issued.push(f);return f;},flush(){},
    clientWaitSync:f=>{assert.ok(issued.includes(f));return status;},deleteSync:f=>deleted.push(f)};
  const makeExchange=()=>{live++;assert.equal(live,1);return {stats:()=>({failed:false}),dispose(){live--;disposals++;}};};
  const makeRuntime=exchange=>{
    let pending=false,ready=false,revision=null,request=null,remaining=0;
    return {request:r=>{requests++;if(refuse)return {accepted:false,reason:'rolled-back'};request=r;seenFocus.push({...r.focus});revision=r.revision;remaining=delay;pending=true;ready=false;return {accepted:true};},
      cancelPreparation(){cancels++;pending=ready=false;},
      advance(){if(pending&&remaining-->0)return {pending:true};if(pending){pending=false;ready=true;}return ready?{ready:true,pending:false}:{pending:false};},
      publish(){assert.ok(ready);assert.equal(request.readRevision(),revision);ready=false;publishes++;return {accepted:true};},
      draw:r=>{assert.equal(r.revision,revision);seenMasks.push([...r.masked].sort());draws++;return {drawn:true};},
      stats:()=>({pending,ready}),dispose(){exchange.dispose();}};
  };
  const host=createVeilreachVolumeHost(gl,{makeExchange,makeRuntime}),world={upperNaturalOccupied:key=>key==='natural'};
  let rev=1,physical=new Map([['natural',{section:1}],['buffered',{section:2,buffer:{},count:6}],['empty',{section:1}],['base',{section:0,buffer:{},count:6}]]);
  const id={},terrain={},rows=[{key:'old',values:[]}],offer=(opts={})=>host.offer({sourceIdentity:id,terrain,rows,
    focus:{x:1,z:2,feet:120},revision:rev,readRevision:()=>rev,readPhysical:()=>({world,chunks:physical}),...opts});
  return {host,offer,rows,gl,id,world,get physical(){return physical;},setPhysical:p=>physical=p,setRevision:r=>rev=r,
    setLost:v=>lost=v,setStatus:v=>status=v,setRefuse:v=>refuse=v,setDelay:v=>delay=v,seenFocus,counts:()=>({live,disposals,draws,requests,publishes,cancels,deleted:deleted.length,issued:issued.length}),seenMasks};
}
test('physical mask exactly follows the existing upper owner predicate',()=>{
  const f=fixture();
  assert.deepEqual([...veilreachHostPhysicalOwners(f.world,f.physical)],['natural','buffered']);
  assert.throws(()=>veilreachHostPhysicalOwners({},f.physical));
});
test('fence waits, latest owner mask, stale refusal, rollback and world replacement',()=>{
  const f=fixture(),h=f.host;
  assert.equal(h.hasVisual('old'),false);assert.equal(h.pendingVisuals(),false);
  assert.ok(f.offer().accepted);assert.ok(h.pendingVisuals());
  assert.ok(h.prepare().accepted);assert.ok(h.hasVisual('old'));assert.equal(f.counts().live,1);
  assert.ok(h.draw({}).drawn);assert.deepEqual(f.seenMasks.at(-1),['buffered','natural']);
  f.setPhysical(new Map([['old',{section:1,buffer:{},count:6}]]));
  assert.ok(h.draw({}).drawn);assert.deepEqual(f.seenMasks.at(-1),['old']);assert.ok(h.hasVisual('old'));
  const next=[{key:'new',values:[]}];
  assert.ok(f.offer({rows:next}).accepted);
  assert.equal(h.prepare().reason,'gpu-fence');assert.ok(h.hasVisual('old'));assert.equal(h.hasVisual('new'),false);
  assert.ok(h.finishFrame());assert.equal(h.finishFrame(),false);
  assert.equal(h.prepare().reason,'gpu-fence');assert.ok(h.draw({}).drawn);assert.equal(f.counts().requests,1);
  f.setStatus(f.gl.CONDITION_SATISFIED);
  f.setRefuse(true);assert.equal(h.prepare().reason,'rolled-back');assert.ok(h.hasVisual('old'));assert.equal(h.hasVisual('new'),false);
  f.setRefuse(false);assert.ok(f.offer({rows:next}).accepted);assert.ok(h.finishFrame());assert.ok(h.prepare().accepted);
  assert.ok(h.hasVisual('new'));assert.equal(h.hasVisual('old'),false);assert.equal(f.counts().live,1);
  // Same baseline focus update does not require a fallback upload, but the
  // ready hybrid publication still waits for the prior draw fence.
  assert.ok(h.draw({}).drawn);assert.ok(f.offer({rows:next,focus:{x:3,z:4,feet:120}}).accepted);
  assert.equal(h.prepare().reason,'gpu-fence');assert.ok(h.pendingVisuals());assert.ok(h.finishFrame());
  assert.ok(h.prepare().accepted);
  f.setRevision(2);assert.equal(h.hasVisual('new'),false);assert.equal(h.draw({}).drawn,false);
  assert.equal(f.offer({revision:1}).reason,'stale');
  assert.ok(f.offer({sourceIdentity:{},rows:[{key:'world2',values:[]}]}).accepted);
  assert.equal(f.counts().live,0);assert.ok(h.prepare().accepted);assert.ok(h.hasVisual('world2'));assert.equal(f.counts().live,1);
  f.setLost(true);assert.equal(h.prepare().reason,'context-lost');assert.equal(h.hasVisual('world2'),false);assert.equal(f.counts().live,0);
  f.setLost(false);assert.ok(f.offer().accepted);assert.ok(h.prepare().accepted);assert.ok(h.hasVisual('old'));h.dispose();assert.equal(f.counts().live,0);
  assert.equal(f.offer().reason,'unavailable');assert.equal(h.draw({}).drawn,false);
});
test('superseded queued requests never publish and a failed fence fails closed',()=>{
  const f=fixture(),h=f.host;
  assert.ok(f.offer().accepted);assert.ok(h.prepare().accepted);assert.ok(h.draw({}).drawn);
  assert.ok(f.offer({rows:[{key:'discard',values:[]}]}).accepted);
  assert.ok(f.offer({rows:[{key:'latest',values:[]}]}).accepted);
  assert.ok(h.finishFrame());f.setStatus(f.gl.ALREADY_SIGNALED);assert.ok(h.prepare().accepted);
  assert.equal(h.hasVisual('discard'),false);assert.ok(h.hasVisual('latest'));assert.equal(f.counts().requests,2);
  assert.ok(h.draw({}).drawn);assert.ok(f.offer().accepted);assert.ok(h.finishFrame());f.setStatus(99);
  assert.equal(h.prepare().reason,'host-failure');assert.equal(h.hasVisual('latest'),false);assert.equal(f.counts().live,0);
  h.dispose();
});

test('continuous focus offers retain one active preparation and latest focus without starving publication',()=>{
  const f=fixture(),h=f.host;f.setDelay(4);f.setStatus(f.gl.CONDITION_SATISFIED);
  assert.ok(f.offer().accepted);assert.ok(h.prepare().pending);const initialCancels=f.counts().cancels;
  for(let i=0;i<4;i++){
    assert.ok(h.draw({}).drawn);
    assert.equal(f.offer({focus:{x:i+4,z:2,feet:120+i}}).reason,'focus-coalesced');
    h.prepare();h.finishFrame();assert.equal(f.counts().requests,1);
  }
  assert.equal(f.counts().cancels,initialCancels);assert.ok(h.pendingVisuals());
  assert.ok(h.prepare().accepted);assert.equal(f.counts().publishes,1);
  assert.ok(h.prepare().pending);assert.equal(f.counts().requests,2);
  assert.deepEqual(f.seenFocus.at(-1),{x:7,z:2,feet:123});
  // Guard changes supersede rather than coalesce and stale revision denies draw.
  assert.ok(f.offer({protectedOwners:new Set(['old'])}).accepted);
  assert.ok(f.counts().cancels>initialCancels);assert.ok(h.prepare().pending);
  f.setRevision(2);assert.equal(h.hasVisual('old'),false);assert.equal(h.draw({}).drawn,false);
  h.dispose();assert.equal(f.counts().live,0);
});

test('settled focus deduplicates only identical trusted readers and mask, then refocus publishes',()=>{
  const f=fixture(),h=f.host;f.setStatus(f.gl.CONDITION_SATISFIED);
  const readRevision=()=>1,readPhysical=()=>({world:f.world,chunks:f.physical});
  const stable={readRevision,readPhysical};assert.ok(f.offer(stable).accepted);assert.ok(h.prepare().accepted);
  const initial=f.counts();for(let i=0;i<60;i++)assert.equal(f.offer(stable).reason,'already-settled');
  assert.equal(f.counts().requests,initial.requests);assert.equal(f.counts().publishes,initial.publishes);
  assert.equal(h.pendingVisuals(),false);assert.deepEqual(h.stats().committedFocus,{x:1,z:2,feet:120});
  f.setPhysical(new Map());assert.ok(f.offer(stable).accepted);assert.ok(h.pendingVisuals());assert.ok(h.prepare().accepted);
  assert.equal(f.counts().requests,initial.requests+1);assert.equal(h.stats().settledOffers,60);
  assert.ok(h.draw({}).drawn);assert.ok(f.offer({...stable,focus:{x:40,z:20,feet:110}}).accepted);
  assert.equal(h.prepare().reason,'gpu-fence');assert.deepEqual(h.stats().requestedFocus,{x:40,z:20,feet:110});
  assert.deepEqual(h.stats().committedFocus,{x:1,z:2,feet:120});assert.ok(h.finishFrame());assert.ok(h.prepare().accepted);
  assert.deepEqual(h.stats().committedFocus,{x:40,z:20,feet:110});h.dispose();assert.equal(f.counts().live,0);
});

test('visible priority changes coalesce and are never mistaken for settled focus',()=>{
  const f=fixture(),h=f.host;f.setStatus(f.gl.CONDITION_SATISFIED);f.setDelay(1);
  const stable={readRevision:()=>1,readPhysical:()=>({world:f.world,chunks:f.physical})};
  assert.ok(f.offer({...stable,priorityOwners:['old']}).accepted);assert.ok(h.prepare().pending);
  assert.equal(f.offer({...stable,priorityOwners:['other','old']}).reason,'focus-coalesced');
  assert.ok(h.prepare().accepted);assert.ok(h.prepare().pending);assert.ok(h.prepare().accepted);
  assert.equal(f.counts().requests,2);assert.equal(f.offer({...stable,priorityOwners:['other','old']}).reason,'already-settled');
  assert.notEqual(f.offer({...stable,priorityOwners:['old','other']}).reason,'already-settled');
  assert.throws(()=>f.offer({...stable,priorityOwners:['old','old']}));h.dispose();assert.equal(f.counts().live,0);
});

test('exact return cancels only the obsolete detour, retains the committed bank and requires unchanged mask',()=>{
  const f=fixture(),h=f.host;f.setStatus(f.gl.CONDITION_SATISFIED);
  const stable={readRevision:()=>1,readPhysical:()=>({world:f.world,chunks:f.physical}),priorityOwners:['old']};
  assert.ok(f.offer(stable).accepted);assert.ok(h.prepare().accepted);
  const initial=f.counts();f.setDelay(4);
  assert.ok(f.offer({...stable,focus:{x:20,z:2,feet:120}}).accepted);
  assert.ok(h.prepare().pending);assert.ok(h.draw({}).drawn);
  assert.equal(f.offer({...stable,focus:{x:40,z:2,feet:120}}).reason,'focus-coalesced');
  assert.equal(f.offer(stable).reason,'resident-return');assert.equal(h.pendingVisuals(),false);
  assert.equal(f.counts().publishes,initial.publishes);assert.equal(f.counts().requests,initial.requests+1);
  assert.deepEqual(h.stats().committedFocus,{x:1,z:2,feet:120});assert.equal(h.stats().residentReturns,1);
  assert.ok(h.draw({}).drawn);assert.equal(f.offer(stable).reason,'already-settled');
  assert.ok(f.offer({...stable,focus:{x:20,z:2,feet:120}}).accepted);assert.ok(h.prepare().pending);
  f.setPhysical(new Map());assert.notEqual(f.offer(stable).reason,'resident-return');
  assert.equal(h.stats().residentReturns,1);h.dispose();assert.equal(f.counts().live,0);
});
test('return cannot reuse a committed bank across guard, reader, source or revision changes',()=>{
  for(const change of ['guard','reader','source','revision']){
    const f=fixture(),h=f.host;f.setStatus(f.gl.CONDITION_SATISFIED);
    const stable={readRevision:()=>1,readPhysical:()=>({world:f.world,chunks:f.physical}),priorityOwners:['old']};
    assert.ok(f.offer(stable).accepted);assert.ok(h.prepare().accepted);f.setDelay(3);
    assert.ok(f.offer({...stable,focus:{x:20,z:2,feet:120}}).accepted);assert.ok(h.prepare().pending);
    const altered=change==='guard'?{editedTiles:new Set(['0,0'])}:change==='reader'?{readPhysical:()=>({world:f.world,chunks:f.physical})}:change==='source'?{sourceIdentity:{}}:{revision:2,readRevision:()=>2};
    assert.notEqual(f.offer({...stable,...altered}).reason,'resident-return');assert.equal(h.stats().residentReturns,0);
    h.dispose();assert.equal(f.counts().live,0);
  }
});

test('background advances only active CPU work, never starts requests or publishes outside guarded frame',()=>{
  const f=fixture(),h=f.host,budget={maxSteps:16,maxMs:4};f.setDelay(2);
  assert.equal(h.advanceBackground(budget),null);
  assert.ok(f.offer().accepted);assert.equal(h.advanceBackground(budget),null);
  assert.equal(f.counts().requests,0);assert.ok(h.prepare().pending);
  assert.ok(h.draw({}).drawn);assert.ok(h.advanceBackground(budget).pending);
  assert.ok(h.advanceBackground(budget).ready);assert.equal(f.counts().publishes,0);
  assert.equal(h.advanceBackground(budget),null);assert.equal(h.prepare().reason,'gpu-fence');
  assert.ok(h.finishFrame());f.setStatus(f.gl.CONDITION_SATISFIED);
  assert.ok(h.prepare().accepted);assert.equal(f.counts().publishes,1);
  assert.ok(f.offer({focus:{x:4,z:2,feet:120}}).accepted);assert.ok(h.prepare().pending);
  f.setRevision(2);assert.equal(h.advanceBackground(budget),null);assert.equal(h.draw({}).drawn,false);
  f.setLost(true);assert.equal(h.advanceBackground(budget),null);h.dispose();assert.equal(f.counts().live,0);
});

test('camera mode supersedes private normal work while retaining resident owner and frame fence',()=>{
  const f=fixture(),h=f.host;f.setStatus(f.gl.CONDITION_SATISFIED);
  const readers={readRevision:()=>1,readPhysical:()=>({world:f.world,chunks:f.physical})};
  assert.ok(f.offer(readers).accepted);assert.ok(h.prepare().accepted);
  f.setDelay(3);
  assert.ok(f.offer({...readers,focus:{x:2,z:2,feet:120,underside:false}}).accepted);
  assert.ok(h.prepare().pending);assert.ok(h.draw({}).drawn);
  const n=f.counts();
  assert.equal(f.offer({...readers,focus:{x:2,z:2,feet:120,underside:true}}).reason,'camera-mode-superseded');
  assert.equal(f.counts().publishes,n.publishes);assert.ok(f.counts().cancels>n.cancels);assert.ok(h.hasVisual('old'));assert.ok(h.draw({}).drawn);
  assert.ok(h.prepare().pending);assert.equal(f.seenFocus.at(-1).underside,true);
  h.advanceBackground();h.advanceBackground();h.advanceBackground();
  assert.equal(h.prepare().reason,'gpu-fence');assert.ok(h.finishFrame());assert.ok(h.prepare().accepted);
  assert.equal(f.counts().publishes,n.publishes+1);h.dispose();assert.equal(f.counts().live,0);
});
