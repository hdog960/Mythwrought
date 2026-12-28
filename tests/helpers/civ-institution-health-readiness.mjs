import assert from'node:assert/strict';

export function observedQualificationHealth(sample,scope,{allowGroundPending=false,seat=null,requireCanonicalHealth=false}={}){
 assert(sample&&sample.lease===true&&Array.isArray(sample.faults)&&sample.faults.length===0,'Missing actual save lease or graphics fault');
 const q=sample.qualification;assert(q?.active===true&&q.naturalBirthAllowed===false&&q.site===scope.site&&q.seed===scope.seed&&q.generator===scope.generator,'Stale actual qualification ecology');
 const p=sample.pose;assert(p?.seed===scope.seed&&p.creative===false&&[p.x,p.z,p.feet].every(Number.isFinite)&&typeof p.onGround==='boolean','Observer wrong world, creative or invalid pose');
 const poseReady=p.onGround===true&&(!seat||(sample.resident===true&&Math.hypot(p.x-seat[0]-.5,p.z-seat[2]-.5)<.025&&Math.abs(p.feet-seat[1])<.025));
 const pending=state=>{if(!poseReady){assert(allowGroundPending,'Observer not genuinely grounded at exact resident seat');return{ready:false,reason:'actual-observer-ground-or-seat-pending',observerReady:false,healthReason:state.reason};}return{...state,observerReady:true};};
 const writer=sample.writer;assert(!['busy','unavailable'].includes(writer),'Actual creature writer refused: '+writer);
 const mob=sample.mob;
 if(!mob){assert(writer==='pending'||writer==null,'Active creature writer lacks observed session');return pending({ready:false,reason:'actual-creature-session-pending'});}
 assert(mob.enabled===true&&mob.readonly===false&&!mob.damaged,'Actual creature session is not writable/healthy');
 if(requireCanonicalHealth&&writer==='active')assert(mob.healthAuthority==='canonical','Actual canonical player health receiver not bound');
 if(!Number.isFinite(mob.health)){assert(mob.health===null||mob.health===undefined,'Invalid actual health measurement');assert(writer==='pending'||writer==='active','No actual creature writer');return pending({ready:false,reason:'actual-health-measurement-pending'});}
 assert.equal(mob.health,100,'Measured actual health must equal 100 before/after preview');
 if(writer!=='active'){assert(writer==='pending','No actual leased creature writer');return pending({ready:false,reason:'actual-creature-writer-pending'});}
 return pending({ready:true,reason:'actual-leased-creature-health100',health:mob.health,healthAuthority:mob.healthAuthority??'stock-live-session'});
}
export async function awaitObservedQualificationHealth({scope,read,record,seat=null,requireHealth=true,requireCanonicalHealth=false,timeoutMs=20000,intervalMs=200,clock=()=>Date.now(),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}){
 assert(typeof read==='function'&&typeof record==='function'&&Number.isSafeInteger(timeoutMs)&&timeoutMs>0&&timeoutMs<=30000&&Number.isSafeInteger(intervalMs)&&intervalMs>0);
 const start=clock(),samples=[];let latest;
 try{for(;;){let timer;const remaining=Math.max(1,timeoutMs-(clock()-start));const raw=await Promise.race([Promise.resolve().then(read),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Actual health observation stalled')),remaining);})]).finally(()=>clearTimeout(timer));latest=raw;samples.push({elapsedMs:clock()-start,raw});const state=observedQualificationHealth(raw,scope,{allowGroundPending:true,seat,requireCanonicalHealth});samples.at(-1).state=state;if(state.ready||(!requireHealth&&state.observerReady)){const result={ready:true,elapsedMs:clock()-start,samples,measurement:state,requireHealth,requireCanonicalHealth,seat};await record(result);return result;}if(clock()-start>=timeoutMs)throw Error('Actual creature health readiness timeout: '+state.reason);await sleep(Math.min(intervalMs,timeoutMs-(clock()-start)));}}
 catch(error){await record({ready:false,elapsedMs:clock()-start,samples,last:latest,reason:String(error)});throw error;}
}
