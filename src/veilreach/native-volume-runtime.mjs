// Owner-local frame driver for the hybrid exchange. Not mounted in main.
// Source rows and revision identity are supplied by the authorized host.
// Keep one drawable bank and one cooperative preparation; no queued banks.
import {prepareVeilreachHybridBank} from './native-volume-hybrid.mjs';
import {VEILREACH_FIXED_VOLUME_CAPACITY} from './native-volume-exchange.mjs';

export function createVeilreachVolumeRuntime(exchange,{clock=()=>performance.now()}={}){
  let pending=null,source=null,revision=null,last=null,closed=false;
  const stats={requests:0,canceled:0,completed:0,refused:0,steps:0,frames:0,maxStepMs:0,maxAdvanceMs:0,commitMs:0};
  const cancel=()=>{
    if(pending){pending.iterator.return();pending=null;stats.canceled++;}
  };
  const options=r=>({revision:r.revision,readRevision:r.readRevision,
    expectedOwners:r.owners,masked:new Set(r.readMasked()),protectedOwners:r.protectedOwners,editedTiles:r.editedTiles});
  function request({terrain,rows,focus,revision:nextRevision,readRevision,readMasked,protectedOwners=new Set(),editedTiles=new Set()}){
    if(closed)throw Error('volume runtime disposed');
    if(typeof readRevision!=='function'||typeof readMasked!=='function'||readRevision()!==nextRevision)return {accepted:false,reason:'stale'};
    if(![focus.x,focus.z,focus.feet].every(Number.isFinite))throw Error('invalid volume focus');
    const owners=new Set(rows.map(r=>r.key));
    if(owners.size!==rows.length||rows.some(r=>r.nativeVolume))throw Error('invalid immutable baseline');
    cancel();stats.requests++;
    const r={terrain,rows,focus:{...focus},revision:nextRevision,readRevision,readMasked,owners,
      protectedOwners:new Set(protectedOwners),editedTiles:new Set(editedTiles)};
    if(source!==rows||revision!==nextRevision){
      const t=clock(),result=exchange.commit({rows,volumes:[]},options(r));stats.commitMs+=clock()-t;
      if(!result.accepted){stats.refused++;return result;}
      source=rows;revision=nextRevision;last={kind:'fallback',owners:0};
    }
    const iterator=prepareVeilreachHybridBank(terrain,rows,r.focus,{masked:new Set(readMasked()),
      protectedOwners:r.protectedOwners,editedTiles:r.editedTiles,maxVolumes:VEILREACH_FIXED_VOLUME_CAPACITY,retainWitnesses:false});
    pending={...r,iterator};return {accepted:true};
  }
  function advance({maxSteps=8,maxMs=4}={}){
    if(!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>64||!Number.isFinite(maxMs)||maxMs<=0||maxMs>16)throw Error('invalid preparation budget');
    stats.frames++;
    if(closed||!pending)return {pending:false};
    const r=pending,start=clock();
    if(r.readRevision()!==r.revision){cancel();return {pending:false,reason:'stale'};}
    try{
      for(let i=0;i<maxSteps;i++){
        const at=clock(),step=r.iterator.next();stats.steps++;stats.maxStepMs=Math.max(stats.maxStepMs,clock()-at);
        if(step.done){
          pending=null;
          if(r.readRevision()!==r.revision){stats.canceled++;return {pending:false,reason:'stale'};}
          if(!step.value.volumes.length){stats.refused++;return {pending:false,reason:'no-volume'};}
          const t=clock(),result=exchange.commit(step.value,options(r));stats.commitMs+=clock()-t;
          if(result.accepted){stats.completed++;last={kind:'hybrid',owners:step.value.volumes.length,bytes:step.value.bytes};}
          else stats.refused++;
          return {pending:false,...result};
        }
        if(clock()-start>=maxMs)break;
      }
      return {pending:true};
    }catch(e){cancel();stats.refused++;return {pending:false,reason:'preparation-error',error:String(e.message??e)};}
    finally{stats.maxAdvanceMs=Math.max(stats.maxAdvanceMs,clock()-start);}
  }
  function draw(args){
    if(closed)return {drawn:false};
    return exchange.draw(args);
  }
  return {request,advance,draw,stats:()=>({...stats,pending:Boolean(pending),last: last?{...last}:null}),
    dispose(){if(closed)return;cancel();closed=true;source=null;last=null;exchange.dispose();}};
}
