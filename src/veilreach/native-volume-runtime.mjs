// Owner-local frame driver for the hybrid exchange. Not mounted in main.
// Source rows and revision identity are supplied by the authorized host.
// Keep one drawable bank and one cooperative preparation; no queued banks.
import {prepareVeilreachHybridBank,veilreachPriorityOwners} from './native-volume-hybrid.mjs';
import {VEILREACH_FIXED_VOLUME_CAPACITY} from './native-volume-exchange.mjs';

export function createVeilreachVolumeRuntime(exchange,{clock=()=>performance.now()}={}){
  let pending=null,ready=null,source=null,revision=null,last=null,lastAttempt=null,closed=false;
  const stats={requests:0,canceled:0,completed:0,refused:0,steps:0,frames:0,maxStepMs:0,maxAdvanceMs:0,commitMs:0};
  const cancel=()=>{
    if(pending){pending.iterator.return();pending=null;stats.canceled++;}
    if(ready){exchange.discardPrepared(ready.ticket);ready=null;stats.canceled++;}
  };
  const options=r=>({revision:r.revision,readRevision:r.readRevision,
    expectedOwners:r.owners,masked:new Set(r.readMasked()),protectedOwners:r.protectedOwners,editedTiles:r.editedTiles});
  function request({terrain,rows,focus,revision:nextRevision,readRevision,readMasked,protectedOwners=new Set(),editedTiles=new Set(),priorityOwners=[]}){
    if(closed)throw Error('volume runtime disposed');
    if(typeof readRevision!=='function'||typeof readMasked!=='function'||readRevision()!==nextRevision)return {accepted:false,reason:'stale'};
    if(![focus.x,focus.z,focus.feet].every(Number.isFinite))throw Error('invalid volume focus');
    const owners=new Set(rows.map(r=>r.key));
    if(owners.size!==rows.length||rows.some(r=>r.nativeVolume))throw Error('invalid immutable baseline');
    cancel();stats.requests++;
    const r={terrain,rows,focus:{...focus},revision:nextRevision,readRevision,readMasked,owners,
      protectedOwners:new Set(protectedOwners),editedTiles:new Set(editedTiles),priorityOwners:veilreachPriorityOwners(priorityOwners)};
    if(source!==rows||revision!==nextRevision){
      const t=clock(),result=exchange.commit({rows,volumes:[]},options(r));stats.commitMs+=clock()-t;
      if(!result.accepted){stats.refused++;return result;}
      source=rows;revision=nextRevision;last={kind:'fallback',owners:0};lastAttempt=null;
    }
    function* prepare(){
      const bank=yield* prepareVeilreachHybridBank(terrain,rows,r.focus,{masked:new Set(readMasked()),
        protectedOwners:r.protectedOwners,editedTiles:r.editedTiles,maxVolumes:VEILREACH_FIXED_VOLUME_CAPACITY,retainWitnesses:false,priorityOwners:r.priorityOwners,allowMeshOnly:true});
      const detail={ownersCount:bank.volumes.length,meshOnlyAccepted:bank.stats.meshOnlyAccepted,meshPromoted:bank.stats.meshPromoted,meshPromotionVertices:bank.stats.meshPromotionVertices,connectedReserveRefusals:bank.stats.connectedReserveRefusals,bytes:bank.bytes,
        ordinaryAttempts:bank.stats.ordinaryAttempts,visibleAttempts:bank.stats.visibleAttempts,attempts:bank.stats.attempts,underside:bank.stats.underside,priorityOutcomes:bank.priorityOutcomes};
      if(!bank.volumes.length&&!bank.stats.meshOnlyAccepted)return {ticket:null,...detail};
      const ticket=yield* exchange.prepare(bank);
      return {ticket,...detail};
    }
    pending={...r,iterator:prepare()};return {accepted:true};
  }
  function advance({maxSteps=8,maxMs=4}={}){
    if(!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>64||!Number.isFinite(maxMs)||maxMs<=0||maxMs>16)throw Error('invalid preparation budget');
    stats.frames++;
    if(closed)return {pending:false};
    if(ready){if(ready.readRevision()!==ready.revision){cancel();return {pending:false,reason:'stale'};}return {pending:false,ready:true};}
    if(!pending)return {pending:false};
    const r=pending,start=clock();
    if(r.readRevision()!==r.revision){cancel();return {pending:false,reason:'stale'};}
    try{
      for(let i=0;i<maxSteps;i++){
        const at=clock(),step=r.iterator.next();stats.steps++;stats.maxStepMs=Math.max(stats.maxStepMs,clock()-at);
        if(step.done){
          pending=null;
          if(r.readRevision()!==r.revision){if(step.value?.ticket)exchange.discardPrepared(step.value.ticket);stats.canceled++;return {pending:false,reason:'stale'};}
          const {ticket,...detail}=step.value;
          lastAttempt={...detail,focus:{...r.focus},request:stats.requests,outcome:ticket?'ready':'no-volume'};
          if(!ticket){stats.refused++;return {pending:false,reason:'no-volume'};}
          // Never hide the synchronous GPU publication inside the
          // cooperative CPU preparation budget. The host chooses its
          // frame boundary and can cancel a ready-but-unpublished bank.
          ready={revision:r.revision,readRevision:r.readRevision,readMasked:r.readMasked,owners:r.owners,protectedOwners:r.protectedOwners,editedTiles:r.editedTiles,...step.value};
          return {pending:false,ready:true};
        }
        if(clock()-start>=maxMs)break;
      }
      return {pending:true};
    }catch(e){cancel();stats.refused++;return {pending:false,reason:'preparation-error',error:String(e.message??e)};}
    finally{stats.maxAdvanceMs=Math.max(stats.maxAdvanceMs,clock()-start);}
  }
  function publish(){
    if(closed||!ready)return {accepted:false,reason:'not-ready'};
    const r=ready;ready=null;
    if(r.readRevision()!==r.revision){exchange.discardPrepared(r.ticket);stats.canceled++;return {accepted:false,reason:'stale'};}
    const t=clock();
    try{
      const result=exchange.commitPrepared(r.ticket,options(r));
      if(lastAttempt)lastAttempt={...lastAttempt,outcome:result.accepted?'published':result.reason};
      if(result.accepted){stats.completed++;last={kind:'hybrid',owners:r.ownersCount,meshOnlyAccepted:r.meshOnlyAccepted,meshPromoted:r.meshPromoted,meshPromotionVertices:r.meshPromotionVertices,connectedReserveRefusals:r.connectedReserveRefusals,ordinaryAttempts:r.ordinaryAttempts,visibleAttempts:r.visibleAttempts,attempts:r.attempts,underside:r.underside,bytes:r.bytes,...(r.priorityOutcomes?{priorityOutcomes:r.priorityOutcomes}:{})};}
      else stats.refused++;
      return result;
    }finally{exchange.discardPrepared(r.ticket);stats.commitMs+=clock()-t;}
  }
  function draw(args){
    if(closed)return {drawn:false};
    return exchange.draw(args);
  }
  return {request,advance,publish,draw,cancelPreparation:cancel,stats:()=>({...stats,pending:Boolean(pending),ready:Boolean(ready),pendingFocus:pending?{...pending.focus}:null,lastAttempt:lastAttempt?{...lastAttempt}:null,last: last?{...last,...(last.priorityOutcomes?{priorityOutcomes:last.priorityOutcomes.map(x=>({...x}))}:{})}:null}),
    dispose(){if(closed)return;cancel();closed=true;source=null;last=lastAttempt=null;exchange.dispose();}};
}
