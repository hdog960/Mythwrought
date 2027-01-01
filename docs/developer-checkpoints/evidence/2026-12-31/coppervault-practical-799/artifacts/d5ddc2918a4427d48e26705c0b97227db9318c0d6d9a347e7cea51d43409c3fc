import assert from'node:assert/strict';
// Bounded extra residency time only for independently observed genuine progress.
// This is a deadline policy, never a visual acceptance decision.
export function visualProgressWindowStrict(start,{baseMs=18000,capMs=30000,progressMs=8000}={}){
 assert([start,baseMs,capMs,progressMs].every(Number.isFinite)&&baseMs>0&&capMs>=baseMs&&capMs<=30000&&progressMs>0);
 let deadline=start+baseMs,baseline=null,lastFrame=-1;const telemetry=[];
 const inspect=w=>{if(!w||w.healthy!==true||w.legal!==true||w.aimed!==true||w.fresh!==true||!Number.isSafeInteger(w.frame)||w.frame<0)return null;
  const fields=['expected','missing','pending','notDrawn'];if(fields.some(k=>!Array.isArray(w[k])||new Set(w[k]).size!==w[k].length||w[k].some(v=>typeof v!=='string'||!v.length))||!w.expected.length)return null;
  const expected=[...w.expected].sort(),domain=new Set(expected);if(fields.slice(1).some(k=>w[k].some(v=>!domain.has(v))))return null;
  const m=new Set(w.missing),p=new Set(w.pending),d=new Set(w.notDrawn);return {expected,states:expected.map(k=>m.has(k)?3:p.has(k)?2:d.has(k)?1:0),counts:{missing:m.size,pending:p.size,notDrawn:d.size},frame:w.frame};};
 return {get deadline(){return deadline},get telemetry(){return telemetry.map(x=>({...x,counts:x.counts&&{...x.counts},states:x.states&&[...x.states]}));},observe(w,now){assert(Number.isFinite(now)&&now>=start);if(now>deadline)return deadline;const snapshot=inspect(w);if(!snapshot||snapshot.frame<=lastFrame)return deadline;lastFrame=snapshot.frame;
  const {expected,states,counts,frame}=snapshot;if(!baseline){baseline=snapshot;telemetry.push({now,frame,counts,states,decision:'baseline',deadline});return deadline;}
  if(expected.length!==baseline.expected.length||expected.some((k,i)=>k!==baseline.expected[i])){telemetry.push({now,frame,counts,states,decision:'changed-expected-set',deadline});return deadline;}
  const decreases=states.some((v,i)=>v<baseline.states[i]),regresses=states.some((v,i)=>v>baseline.states[i]);
  if(decreases&&!regresses){baseline=snapshot;deadline=Math.min(start+capMs,Math.max(deadline,now+progressMs));telemetry.push({now,frame,counts,states,decision:'monotone-progress',deadline});}
  else telemetry.push({now,frame,counts,states,decision:regresses?'regression':'unchanged',deadline});return deadline;}};
}
// Legacy caller behavior remains byte-for-byte equivalent until opted in.

// Bounded extra residency time only on genuine progress by a healthy, legal camera.
export function visualProgressWindow(start,{baseMs=18000,capMs=30000,progressMs=8000}={}){
 assert([start,baseMs,capMs,progressMs].every(Number.isFinite)&&baseMs>0&&capMs>=baseMs&&capMs<=30000&&progressMs>0);
 let deadline=start+baseMs,best=Infinity;
 return {get deadline(){return deadline},observe(w,now){assert(Number.isFinite(now)&&now>=start);const missing=w?.missing?.length;
  if(now<=deadline&&w?.healthy===true&&w.legal===true&&Number.isInteger(missing)&&missing<best){best=missing;deadline=Math.min(start+capMs,Math.max(deadline,now+progressMs))}return deadline;
 }};
}
