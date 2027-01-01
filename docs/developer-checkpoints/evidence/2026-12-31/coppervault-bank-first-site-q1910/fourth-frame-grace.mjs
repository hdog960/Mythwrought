// Private bounded fourth-frame grace; no new qualification policy.
export function beginFourthFrameGrace({now,deadline,streak,lastFrame,frame,qualified,maxMs=4000}){
 if(!Number.isFinite(now)||!Number.isFinite(deadline)||now<deadline||streak!==3||!qualified||!Number.isSafeInteger(lastFrame)||frame!==lastFrame||!Number.isInteger(maxMs)||maxMs<1||maxMs>4000||now>=deadline+maxMs)return null;
 return Object.freeze({lastFrame,deadline:deadline+maxMs,streak:3});
}
export function observeFourthFrameGrace(grace,{now,frame,qualified}){
 if(!grace||!Number.isFinite(now)||now>=grace.deadline||!qualified||!Number.isSafeInteger(frame)||frame<grace.lastFrame)return 'failed';
 if(frame===grace.lastFrame)return 'waiting'; // duplicate/frozen telemetry never advances; absolute grace deadline fails closed
 return 'fourth';
}
export function exactExpectedGroups(actual,planned){
 return Array.isArray(actual)&&Array.isArray(planned)&&planned.length>0&&actual.length===planned.length&&new Set(actual).size===actual.length&&new Set(planned).size===planned.length&&planned.every(k=>actual.includes(k));
}