import assert from 'node:assert/strict';
// Bounded extra residency time only on genuine progress by a healthy, legal camera.
export function visualProgressWindow(start,{baseMs=18000,capMs=30000,progressMs=8000}={}){
 assert([start,baseMs,capMs,progressMs].every(Number.isFinite)&&baseMs>0&&capMs>=baseMs&&capMs<=30000&&progressMs>0);
 let deadline=start+baseMs,best=Infinity,graceUsed=false;
 return {get deadline(){return deadline},observe(w,now){assert(Number.isFinite(now)&&now>=start);const missing=w?.missing?.length;
  if(!graceUsed&&now<=deadline&&w?.healthy===true&&w.legal===true&&Number.isInteger(missing)&&missing<best){best=missing;deadline=Math.min(start+capMs,Math.max(deadline,now+progressMs))}return deadline;
  },
  // One bounded final-settle window, only after a newly sampled, completely
  // drawn and fully qualified strict image frame. Never grants readiness by
  // itself: caller must still collect all four distinct qualifying frames.
  // No extension for missing/pending owners, stale/repeated frames, bad
  // geometry, or a merely healthy camera failing source coverage.
  completeGrace(w,now,{required,coverageMode,streak,frame,sampleStarted,geometryChecked}={}){
   const validList=v=>Array.isArray(v)&&v.length>0&&v.every(k=>typeof k==='string'&&k.length>0)&&new Set(v).size===v.length;
   if(graceUsed||![now,sampleStarted].every(Number.isFinite)||sampleStarted<start||sampleStarted>=deadline||now<sampleStarted||now<deadline-1250||now>deadline+1000||geometryChecked!==true||!Number.isSafeInteger(streak)||streak<1||streak>3||!Number.isSafeInteger(frame)||frame!==w?.frame||w.legal!==true||w.aimed!==true||w.fresh!==true||w.healthy!==true||!validList(required)||!validList(w.expected)||!required.every(k=>w.expected.includes(k))||![w.missing,w.pending,w.notDrawn].every(v=>Array.isArray(v)&&v.length===0))return deadline;
   const ready=w.ready===true&&w.reason==='capture-for-review'||coverageMode==='complete-union'&&w.reason==='camera-selection'&&Array.isArray(w.ineligible)&&w.ineligible.length>0&&!required.some(k=>w.ineligible.includes(k));
   if(!ready)return deadline;graceUsed=true;deadline=Math.min(start+capMs+2500,deadline+2500);return deadline;
  },get graceUsed(){return graceUsed}};
}
