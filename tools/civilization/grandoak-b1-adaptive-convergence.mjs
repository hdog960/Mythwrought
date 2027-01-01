import assert from 'node:assert/strict';
const sort=x=>[...new Set(x)].sort(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),setKey=x=>JSON.stringify(sort(x));
/** A camera candidate is not settled simply because it has ANY four-frame subset.
 * This is a bounded readiness scheduler, NOT visual proof or a renderer modification.
 * It uses genuine stock observation facts; final physical, four frames, post-frame,
 * image and complete-union verification still independently required. */
export function createAdaptiveConvergence(start,{baseMs=18000,capMs=30000,plateauMs=8000,progressMs=8000}={}){
 assert(Number.isFinite(start)&&baseMs>0&&capMs>=baseMs&&capMs<=30000&&plateauMs>=8000&&progressMs>0);
 let deadline=start+baseMs,lastTime=start,lastFrame=-1,lastFingerprint=null,steadySince=start,bestSource=0,bestResident=0,bestPending=Infinity,ring=[];
 return {get deadline(){return deadline;},invalidate(now){assert(Number.isFinite(now)&&now>=lastTime);lastTime=now;steadySince=now;lastFingerprint=null;ring=[];},observe({frame,fact,planned},now){
  assert(Number.isFinite(now)&&now>=lastTime);lastTime=now;
  assert(Number.isSafeInteger(frame.frame)&&Array.isArray(planned)&&planned.length&&fact.frame===frame.frame&&fact.witness.healthy&&fact.witness.legal&&fact.witness.aimed&&fact.witness.fresh);
  assert(fact.covered.length>0&&fact.covered.every(k=>fact.witness.expected.includes(k))&&Array.isArray(frame.resident)&&Array.isArray(frame.pending));
  if(frame.frame<=lastFrame)return {ready:false,reason:'not-new-frame',deadline,stable:[],frames:[]};
  lastFrame=frame.frame;
  const sourceReady=fact.covered.length,resident=frame.resident.length,pending=frame.pending.length;
  // Only objective improvement extends time, not arbitrary changing look/mesh churn.
  const progress=sourceReady>bestSource||resident>bestResident||pending<bestPending;
  bestSource=Math.max(bestSource,sourceReady);bestResident=Math.max(bestResident,resident);bestPending=Math.min(bestPending,pending);
  if(progress&&now<=deadline)deadline=Math.min(start+capMs,Math.max(deadline,now+progressMs));
  const fingerprint=JSON.stringify([setKey(fact.witness.expected),setKey(fact.covered),setKey(fact.blocked),setKey(frame.wanted),setKey(frame.resident),setKey(frame.pending)]);
  if(fingerprint!==lastFingerprint){lastFingerprint=fingerprint;steadySince=now;ring=[];}
  ring.push({frame,fact});if(ring.length>4)ring.shift();
  const stable=ring.length===4?ring[0].fact.covered.filter(k=>ring.every(q=>q.fact.covered.includes(k))):[];
  const fullPlanned=planned.every(k=>fact.witness.expected.includes(k)&&stable.includes(k));
  const complete=ring.length===4&&fullPlanned&&fact.blocked.length===0&&fact.witness.expected.every(k=>stable.includes(k));
  const plateau=ring.length===4&&stable.length>0&&now-steadySince>=plateauMs&&planned.every(k=>fact.witness.expected.includes(k));
  const ready=now<=deadline&&(complete||plateau);return{ready,reason:ready?(complete?'full-expected-stable':'stock-loading-plateau-stable'):'still-converging',deadline,stable,frames:ring.map(q=>q.frame),facts:ring.map(q=>q.fact),steadyMs:now-steadySince,sourceReady,globalResident:resident,globalPending:pending};
 }};
}
