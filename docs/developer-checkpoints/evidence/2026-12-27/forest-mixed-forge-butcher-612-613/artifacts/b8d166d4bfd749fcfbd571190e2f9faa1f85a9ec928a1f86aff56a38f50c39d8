import assert from 'node:assert/strict';
// Bounded extra residency time only on genuine progress by a healthy, legal camera.
export function visualProgressWindow(start,{baseMs=18000,capMs=30000,progressMs=8000}={}){
 assert([start,baseMs,capMs,progressMs].every(Number.isFinite)&&baseMs>0&&capMs>=baseMs&&capMs<=30000&&progressMs>0);
 let deadline=start+baseMs,best=Infinity;
 return {get deadline(){return deadline},observe(w,now){assert(Number.isFinite(now)&&now>=start);const missing=w?.missing?.length;
  if(now<=deadline&&w?.healthy===true&&w.legal===true&&Number.isInteger(missing)&&missing<best){best=missing;deadline=Math.min(start+capMs,Math.max(deadline,now+progressMs))}return deadline;
 }};
}
