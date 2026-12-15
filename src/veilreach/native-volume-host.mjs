// Owner-local host bridge. NOT mounted in main/distance. Strict mixed
// revised raster acceptance is qualified; shared-owner acknowledgment remains a prerequisite.
// One exchange, one queued request, one cooperative preparation, no second
// resident atlas. The real game must supply immutable baseline rows.
import {createVeilreachHybridExchange} from './native-volume-exchange.mjs';
import {createVeilreachVolumeRuntime} from './native-volume-runtime.mjs';
import {veilreachPriorityOwners} from './native-volume-hybrid.mjs';

// Exact physical exclusion predicate used by the existing distance host.
// Occupied upper natural sections suppress proxy drawing even before
// their physical mesh has a nonempty buffer.
export function veilreachHostPhysicalOwners(world,chunks){
  if(!world||typeof world.upperNaturalOccupied!=='function'||!chunks||typeof chunks[Symbol.iterator]!=='function')
    throw Error('invalid physical owner snapshot');
  const owners=new Set();
  for(const [key,c] of chunks)if(c.section>0&&(c.buffer&&c.count||c.packedOpaque||c.sectionPalette||world.upperNaturalOccupied(key)))owners.add(key);
  return owners;
}

export function createVeilreachVolumeHost(gl,{
  makeExchange=()=>createVeilreachHybridExchange(gl),
  makeRuntime=exchange=>createVeilreachVolumeRuntime(exchange)
}={}){
  let exchange=null,runtime=null,current=null,queued=null,identity=null,fence=null,used=false,closed=false,committedDetail=null;
  const counters={offers:0,accepted:0,publications:0,refusals:0,deferred:0,fences:0,invalidations:0,coalesced:0,duplicateOffers:0,settledOffers:0,residentReturns:0};
  const sameSet=(a,b)=>a.size===b.size&&[...a].every(k=>b.has(k));
  const compatible=(a,b)=>Boolean(a&&b&&a.identity===b.identity&&a.terrain===b.terrain&&
    a.rows===b.rows&&a.revision===b.revision&&sameSet(a.protectedOwners,b.protectedOwners)&&sameSet(a.editedTiles,b.editedTiles));
  const sameFocus=(a,b)=>a.focus.x===b.focus.x&&a.focus.z===b.focus.z&&a.focus.feet===b.focus.feet&&Boolean(a.focus.underside)===Boolean(b.focus.underside);
  const sameIntent=(a,b)=>sameFocus(a,b)&&a.priorityOwners.length===b.priorityOwners.length&&a.priorityOwners.every((k,i)=>k===b.priorityOwners[i]);
  const active=()=>{const s=runtime?.stats();return Boolean(s?.pending||s?.ready);};
  function clearFence(lost=false){
    if(fence&&!lost)gl.deleteSync(fence);
    fence=null;
  }
  function invalidate(lost=gl.isContextLost()){
    clearFence(lost);
    try{runtime?.dispose();}finally{
      runtime=exchange=current=queued=identity=committedDetail=null;used=false;counters.invalidations++;
    }
  }
  function ensure(){
    if(runtime)return;
    exchange=makeExchange();
    try{runtime=makeRuntime(exchange);}catch(error){exchange.dispose();exchange=null;throw error;}
  }
  function valid(s){
    return Boolean(s&&s.identity===identity&&s.readRevision()===s.revision);
  }
  function available(){
    if(closed||gl.isContextLost()||!runtime||exchange.stats().failed)return false;
    try{return valid(current);}catch{return false;}
  }
  function offer({sourceIdentity,terrain,rows,focus,revision,readRevision,readPhysical,protectedOwners=new Set(),editedTiles=new Set(),priorityOwners=[]}){
    if(closed||gl.isContextLost())return {accepted:false,reason:'unavailable'};
    if(sourceIdentity==null||revision==null||typeof readRevision!=='function'||typeof readPhysical!=='function'||
      !Array.isArray(rows)||![focus?.x,focus?.z,focus?.feet].every(Number.isFinite))throw Error('invalid host request');
    if(readRevision()!==revision)return {accepted:false,reason:'stale'};
    const keys=new Set(rows.map(r=>r.key));
    if(keys.size!==rows.length||rows.some(r=>!r.key||r.nativeVolume))throw Error('invalid host baseline');
    // World/source replacement cannot inherit even a same-numbered
    // revision. Dispose the old exchange before allocating a successor.
    if(identity!==null&&identity!==sourceIdentity)invalidate(false);
    identity=sourceIdentity;
    const next={identity:sourceIdentity,terrain,rows,keys,focus:{...focus},revision,readRevision,readPhysical,
      protectedOwners:new Set(protectedOwners),editedTiles:new Set(editedTiles),priorityOwners:veilreachPriorityOwners(priorityOwners)};
    counters.offers++;
    // Focus-only movement cannot invalidate the exact baseline or its guard
    // sets. Finish one bank, retain at most the latest desired focus, and
    // avoid canceling preparation on every frame of continuous flight.
    // Source, revision, rows or protection changes remain immediate cancels.
    // Repeated stationary offers are free only with identical trusted readers,
    // source/guards and the exact mask witnessed at the start of a successful
    // preparation. Never suppress a retry after a rejected/stale bank.
    const committed=committedDetail?.request;
    // Exact return to a still-resident bank: the active detour has not
    // published and cannot replace it. Cancel only the now-obsolete work.
    // No relaxed spatial equivalence, no change of revision/guards/readers.
    if(available()&&committed&&compatible(committed,current)&&compatible(committed,next)&&
      sameIntent(committed,next)&&committed.readRevision===readRevision&&committed.readPhysical===readPhysical&&
      sameSet(committedDetail.mask,readMasked(next))){
      if(queued||active()){
        runtime.cancelPreparation();queued=null;clearFence();current=committed;
        counters.residentReturns++;return {accepted:true,reason:'resident-return'};
      }
      if(committed===current){counters.settledOffers++;return {accepted:true,reason:'already-settled'};}
    }
    // Camera mode switches are explicit intent transitions. Do not force
    // an obsolete ordinary refinement to finish before the upward request.
    // Preserve the committed drawable bank; cancel only private work.
    if(active()&&compatible(current,next)&&valid(current)&&Boolean(current.focus.underside)!==Boolean(next.focus.underside)){
      runtime.cancelPreparation();queued=next;counters.coalesced++;
      return {accepted:true,reason:'camera-mode-superseded'};
    }
    if(active()&&compatible(current,next)&&valid(current)){
      if(sameIntent(current,next)){queued=null;counters.duplicateOffers++;}
      else {queued=next;counters.coalesced++;}
      return {accepted:true,reason:'focus-coalesced'};
    }
    if(compatible(queued,next)&&sameIntent(queued,next)){
      queued=next;counters.duplicateOffers++;return {accepted:true,reason:'duplicate-offer'};
    }
    runtime?.cancelPreparation();queued=next;
    return {accepted:true};
  }
  const readMasked=s=>{
    const {world,chunks}=s.readPhysical();
    return veilreachHostPhysicalOwners(world,chunks);
  };
  function needsUpload(){
    const baseline=queued&&(!current||current.rows!==queued.rows||current.revision!==queued.revision);
    return Boolean(baseline||runtime?.stats().ready);
  }
  function fenceReady(){
    // No previously submitted draw against this resident bank.
    if(!used)return true;
    if(!fence){counters.deferred++;return false;}
    const status=gl.clientWaitSync(fence,0,0);
    if(status===gl.TIMEOUT_EXPIRED){counters.deferred++;return false;}
    clearFence();
    if(status!==gl.ALREADY_SIGNALED&&status!==gl.CONDITION_SATISFIED)throw Error('host GPU fence failed');
    return true;
  }
  function uploaded(){clearFence();used=false;}
  function prepare(budget={maxSteps:8,maxMs:4}){
    if(closed)return {pending:false,reason:'disposed'};
    if(gl.isContextLost()){invalidate(true);return {pending:false,reason:'context-lost'};}
    try{
      if(queued&&!(active()&&compatible(current,queued)&&valid(current))){
        const q=queued;
        if(!valid(q)){queued=null;counters.refusals++;return {pending:false,reason:'stale'};}
        const baseline=!current||current.rows!==q.rows||current.revision!==q.revision;
        if(baseline&&!fenceReady())return {pending:true,reason:'gpu-fence'};
        ensure();
        queued=null;
        const result=runtime.request({...q,readMasked:()=>readMasked(q)});
        if(!result.accepted){
          counters.refusals++;
          if(exchange.stats().failed)invalidate();
          return {pending:false,...result};
        }
        if(baseline){uploaded();committedDetail=null;}
        q.startMask=readMasked(q);current=q;counters.accepted++;
      }
      if(!runtime)return {pending:false};
      if(!available()){
        runtime.cancelPreparation();
        return {pending:false,reason:'stale'};
      }
      const progress=runtime.advance(budget);
      if(!progress.ready)return progress;
      if(!fenceReady())return {pending:true,ready:true,reason:'gpu-fence'};
      const result=runtime.publish();
      if(result.accepted){uploaded();counters.publications++;committedDetail={request:current,mask:current.startMask};}
      else {counters.refusals++;if(exchange.stats().failed)invalidate();}
      return {pending:Boolean(queued),...result};
    }catch(error){
      invalidate();return {pending:false,reason:'host-failure',error:String(error.message??error)};
    }
  }
  // CPU-only progress for the already-authorized active request. No queue
  // activation, GPU allocation/upload, fence, publication or draw here.
  function advanceBackground(budget){
    if(!available()||!runtime.stats().pending)return null;
    return runtime.advance(budget);
  }
  function draw({vp,eye,drawMesh,debug=0,appearance=null,productionState=false,deferDrawValidation=false}){
    if(!available())return {drawn:false};
    try{
      const out=runtime.draw({vp,eye,drawMesh,debug,appearance,productionState,deferDrawValidation,
        revision:current.revision,masked:readMasked(current)});
      if(out.drawn)used=true;
      return out;
    }catch(error){invalidate();return {drawn:false,reason:'host-failure',error:String(error.message??error)};}
  }
  function finishFrame(){
    if(closed||gl.isContextLost()||!used||fence||!needsUpload())return false;
    try{
      fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      if(!fence)throw Error('host GPU fence unavailable');
      gl.flush();counters.fences++;
      return true;
    }catch(error){invalidate();return false;}
  }
  // Coverage means a committed drawable owner, even if that owner is
  // temporarily masked by a physical mesh. Stale revisions never admit
  // physical streaming handoff.
  function hasVisual(key){return available()&&current.keys.has(key);}
  function pendingVisuals(){
    if(closed||gl.isContextLost())return false;
    if(queued&&valid(queued))return true;
    return available()&&Boolean(runtime.stats().pending||runtime.stats().ready);
  }
  return Object.freeze({offer,prepare,advanceBackground,draw,finishFrame,hasVisual,pendingVisuals,invalidate,
    stats:()=>({...counters,drawable:available(),owners:available()?current.keys.size:0,
      queued:Boolean(queued),fenced:Boolean(fence),requestedFocus:available()?{...current.focus}:null,
      queuedFocus:queued?{...queued.focus}:null,committedFocus:available()&&compatible(committedDetail?.request,current)?{...committedDetail.request.focus}:null,
      runtime:runtime?.stats()??null,gpu:exchange?.stats()??null}),
    dispose(){if(closed)return;closed=true;invalidate();}});
}
