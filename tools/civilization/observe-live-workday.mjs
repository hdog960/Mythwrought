import assert from 'node:assert/strict';

const clock=()=>{
  const findings=[];
  const publish=(event)=>{findings.push(event);return event;};
  return {findings,publish};
};
const nearby=(a,b)=>Array.isArray(a)&&Math.hypot(...a.map((n,i)=>n-b[i]))<=.2;

// Nominal native movement time is advisory. A founding delivery counts only
// after the real site-bound persisted cycle is observed, and Trade still
// needs the real worker back at the grounded public station.
export function workdayProofObserver({id,home,station,homeIntent,publicIntent,initialCycles=0}){
  assert(typeof id==='string'&&home.length===3&&station.length===3&&Number.isSafeInteger(initialCycles));
  const {findings,publish}=clock();
  let stage='first-public-stop';
  const record=(next,event,elapsedMs,w)=>{stage=next;return publish({event,elapsedMs,id:w.id,actor:w.actor.id,
    position:[...w.actor.position],intent:w.intent,completedCycles:w.completedCycles});};
  return {
    findings,get stage(){return stage;},get complete(){return stage==='proved';},
    sample(observation,elapsedMs){
      const w=observation?.worker;
      if(!w?.actor?.grounded||w.id!==id||!Number.isSafeInteger(w.completedCycles))return null;
      if(stage==='first-public-stop'&&w.intent===publicIntent&&nearby(w.actor.position,station))
        return record('durable-first-cycle','initial-public-arrival',elapsedMs,w);
      // Immediately after a real cycle is saved, the intent changes from rest
      // to the next walk, so the durable count need not coexist with homeRest.
      const saved=observation.savedHomeCycle;
      const witnessedHome=nearby(w.actor.position,home)||saved?.id===id&&saved.completedCycles===w.completedCycles&&nearby(saved.position,home);
      if(stage==='durable-first-cycle'&&w.completedCycles>initialCycles&&witnessedHome)
        return record('ready-public-return','first-cycle-durably-read-at-home',elapsedMs,w);
      if(stage==='ready-public-return'&&w.completedCycles>initialCycles&&w.intent===publicIntent&&nearby(w.actor.position,station))
        return record('proved','staffed-public-return',elapsedMs,w);
      return null;
    },
  };
}

export async function observeLiveWorkday({sample,observer,maxMs,onTrace,interrupt=()=>null,pollMs=250,sleep=ms=>new Promise(ok=>setTimeout(ok,ms)),now=()=>performance.now()}){
  assert(maxMs>0&&typeof sample==='function'&&typeof onTrace==='function');
  const start=now();
  let latest=null,lastTrace=-Infinity,progress=null,terminal;
  while(now()-start<maxMs){
    latest=await sample();
    const elapsedMs=Math.round(now()-start);
    if(elapsedMs>=maxMs)break;
    terminal=interrupt(latest);if(terminal)break;
    const milestone=observer.sample(latest,elapsedMs);
    if(milestone||elapsedMs-lastTrace>=4000){
      lastTrace=elapsedMs;
      await onTrace({elapsedMs,stage:observer.stage,milestone,observation:latest});
    }
    const w=latest?.worker,frames=latest?.frames;
    if(w?.actor?.position&&Number.isFinite(frames)){
      const marker={elapsedMs,frames,position:w.actor.position,intent:w.intent,cycles:w.completedCycles,phase:observer.stage};
      if(!progress||progress.phase!==marker.phase||progress.intent!==marker.intent||progress.cycles!==marker.cycles||
        Math.hypot(...marker.position.map((n,i)=>n-progress.position[i]))>=.12)progress=marker;
      else if(elapsedMs-progress.elapsedMs>=24000&&frames-progress.frames>=240){terminal='worker-no-real-movement-with-rendered-frames';break;}
    }
    if(observer.complete)return {ok:true,elapsedMs,observations:observer.findings,last:latest};
    await sleep(Math.max(1,Math.min(pollMs,maxMs-(now()-start))));
  }
  const elapsedMs=Math.round(now()-start);
  await onTrace({elapsedMs,stage:observer.stage,observation:latest,...(terminal?{terminal}:{timedOut:true})});
  return {ok:false,elapsedMs,stage:observer.stage,terminal:terminal??'workday-deadline',observations:observer.findings,last:latest};
}

