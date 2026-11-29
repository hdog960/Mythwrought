// SE1/SE3: continuous active rest, using owner-supplied observations only.
const id=x=>typeof x==='string'&&x.length>0&&x.length<=128;
const int=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const KEYS=['worldId','profileId','actorId','sessionId','attemptId','sourceId','geometryRevision'];
const validScope=s=>s&&KEYS.every(k=>id(s[k]));
const same=(a,b)=>KEYS.every(k=>a[k]===b[k]);
const pose=p=>p&&[p.x,p.feet,p.z].every(Number.isFinite)&&Number.isSafeInteger(Math.floor(p.x))&&Number.isSafeInteger(Math.floor(p.z))&&p.feet>=-210&&p.feet<=255.22;
const near=(a,b)=>Math.hypot(a.x-b.x,a.feet-b.feet,a.z-b.z)<=.05;
const eligible=o=>o.active===true&&o.visible===true&&o.creative===false&&o.environmentKnown===true&&o.cancelled===false&&o.interrupted===false&&o.inCombat===false&&o.safeRest===true&&o.grounded===true&&o.mounted===false&&o.moving===false&&pose(o.pose);
const deny=reason=>Object.freeze({ok:false,reason,rest:null});
export function beginRest(scope,observation,minActiveMs,enabled=false){
 if(enabled!==true)return deny('disabled');
 if(!validScope(scope)||!observation||!same(scope,observation)||!eligible(observation)||!int(observation.endMs)||!int(minActiveMs,1,600000))return deny('ineligible-start');
 return Object.freeze({ok:true,rest:Object.freeze({scope:Object.freeze(Object.fromEntries(KEYS.map(k=>[k,scope[k]]))),anchor:Object.freeze({...observation.pose}),lastEndMs:observation.endMs,completedActiveMs:0,minActiveMs,complete:false})});
}
export function advanceRest(rest,o,enabled=false){
 if(enabled!==true)return deny('disabled');
 if(!rest||rest.complete!==false||!validScope(rest.scope)||!pose(rest.anchor)||!int(rest.lastEndMs)||!int(rest.minActiveMs,1,600000)||!int(rest.completedActiveMs,0,rest.minActiveMs-1))return deny('invalid-or-finished');
 if(!o||!same(rest.scope,o)||!eligible(o)||!near(rest.anchor,o.pose))return deny('continuity-lost');
 if(o.startMs!==rest.lastEndMs||!int(o.endMs)||!int(o.endMs-o.startMs,1,1000))return deny('gap-overlap-or-invalid-time');
 const completedActiveMs=Math.min(rest.minActiveMs,rest.completedActiveMs+o.endMs-o.startMs);
 return Object.freeze({ok:true,rest:Object.freeze({...rest,lastEndMs:o.endMs,completedActiveMs,complete:completedActiveMs===rest.minActiveMs})});
}
// Completed rest remains review-only; the host must settle attempt/replay and health revision.
export function restEvidence(rest){
 if(!rest||rest.complete!==true||!validScope(rest.scope)||!int(rest.minActiveMs,1,600000)||rest.completedActiveMs!==rest.minActiveMs)return null;
 return Object.freeze({scope:rest.scope,completedActiveMs:rest.completedActiveMs,continuous:true,reviewOnly:true,committed:false});
}
