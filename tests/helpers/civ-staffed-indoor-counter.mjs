/** Pure, narrow supplemental indoor clerk picture gate. It cannot qualify any
 * exterior, admit a source, or change visualFrameHandoff.ready.
 */
const categories=new Set(['general-store','potion-shop','magic-shop']);
const vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const list=x=>Array.isArray(x)&&x.every(k=>typeof k==='string'&&k.length>0)&&new Set(x).size===x.length;
const empty=x=>Array.isArray(x)&&x.length===0;
const sorted=x=>[...x].sort();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function poseValid(p,scope,counter){return p?.seed===scope.seed&&p.onGround===true&&p.creative===false&&[p.x,p.z,p.feet].every(Number.isFinite)&&Math.hypot(p.x-counter[0]-.5,p.z-counter[2]-.5)<.15&&Math.abs(p.feet-counter[1])<.025;}
export function indoorCounterContext({category,occupation,name,sourceBound,exterior,scope,counter,station,workerId,expectedWorker,anchorOwners,baseline}){
 if(!categories.has(category)||occupation!=='shopkeeper'||!['counter.png','cold-counter.png'].includes(name)||sourceBound!==true||exterior?.reviewPending!==true||exterior.failed===true||!Number.isSafeInteger(exterior.visualOwners)||exterior.visualOwners<=0||!(/^[a-f0-9]{64}$/.test(exterior.visualReportSha256??''))||!Number.isSafeInteger(scope?.seed)||typeof scope.site!=='string'||!vec(counter)||!vec(station)||typeof workerId!=='string'||expectedWorker?.id!==workerId||typeof expectedWorker.actor?.id!=='string'||!Number.isSafeInteger(expectedWorker.completedCycles)||expectedWorker.completedCycles<1||expectedWorker.restored!==(name==='cold-counter.png')||!list(anchorOwners)||!anchorOwners.length||!Number.isSafeInteger(baseline)||baseline<0)return null;
 return {name,scope,counter,station,workerId,expectedWorker,anchorOwners:sorted(anchorOwners),baseline};
}
export function inspectIndoorCounterFrame(ctx,{frame,view,state,incident},last=null){
 if(!ctx||incident||!frame||!view||!state||!Number.isSafeInteger(frame.frame)||frame.frame<=ctx.baseline+8||view.frame!==frame.frame||view.ready!==false||view.reason!=='camera-selection'||view.legal!==true||view.aimed!==true||view.fresh!==true||view.healthy!==true)return null;
 if(!poseValid(frame.pose,ctx.scope,ctx.counter)||!poseValid(state.pose,ctx.scope,ctx.counter)||!empty(state.missing)||!empty(state.pending)||!empty(state.faults)||state.pack5Pending!==0||state.registered!==true||state.available!==true||!empty(view.missing)||!empty(view.pending)||!empty(view.notDrawn)||!list(view.expected)||!view.expected.length||!list(view.ineligible)||!view.ineligible.length||!list(frame.resident)||!list(frame.drawn)||!list(frame.pending))return null;
 if(view.expected.some(k=>view.ineligible.includes(k)||!frame.resident.includes(k)||frame.pending.includes(k))||!ctx.anchorOwners.every(k=>view.expected.includes(k)&&frame.drawn.includes(k)))return null;
 const hr=state.health,w=state.worker,e=ctx.expectedWorker;
 if(hr?.state!=='ready'||hr.readinessFault!=null||hr.incident!=null||hr.lease!==true||hr.measured?.health!==100||hr.measured?.authority!=='canonical'||!Number.isFinite(hr.measured.elapsed)||hr.measured.elapsed<0||!poseValid(hr.customer,ctx.scope,ctx.counter)||w?.id!==ctx.workerId||w.registrationRevision!==e.registrationRevision||w.placementRevision!==e.placementRevision||w.intent!==e.intent||w.intent!=='staff-sales-counter'||w.restored!==e.restored||w.completedCycles!==e.completedCycles||w.distant===true||w.actor?.id!==e.actor.id||w.actor.grounded!==true||w.actor.state==='dormant'||!vec(w.actor.position)||distance(w.actor.position,ctx.station)>.18||Math.abs(w.actor.position[1]-ctx.station[1])>.025)return null;
 const expected=sorted(view.expected),excluded=sorted(view.ineligible);
 if(last&&(frame.frame<last.frame||!same(last.expected,expected)||!same(last.excluded,excluded)))return null;
 return {frame:frame.frame,expected,excluded,pose:frame.pose,worker:{id:w.id,actor:w.actor.id,cycle:w.completedCycles,restored:w.restored},health:{value:hr.measured.health,authority:hr.measured.authority,lease:hr.lease},reason:view.reason,legal:view.legal,aimed:view.aimed,fresh:view.fresh,healthy:view.healthy,missing:view.missing,pending:view.pending,notDrawn:view.notDrawn,pack5Pending:state.pack5Pending,raw:{frame,view,state,incident:incident??null}};
}
export function advanceIndoorCounter(ctx,lastState,input){
 const prior=lastState?.frames??[],last=prior.at(-1)??null,c=inspectIndoorCounterFrame(ctx,input,last);
 if(!c)return {frames:[],ready:false};if(last&&c.frame===last.frame)return {frames:prior,ready:prior.length>=4};
 const frames=[...prior,c].slice(-4);return {frames,ready:frames.length===4};
}


/** Reopen the future raw proof offline using the unchanged stock visualFrameHandoff,
 * with exact source rows and target supplied by the trusted source reader. This
 * verifies supplemental indoor frames only, never exterior or actual admission. */
export function recheckIndoorCounterProof(ctx,proof,{source,version,target,rows,visualFrameHandoff}){
 if(!ctx||proof?.schema!=='mythwrought.staffed-indoor-counter-frame.v1'||proof.scope!==ctx.scope.site||proof.source!==source||proof.version!==version||proof.priorFrame!==ctx.baseline||!same(proof.anchorOwners,ctx.anchorOwners)||!same(proof.target,target)||proof.exteriorReviewPending!==true||!Array.isArray(proof.frames)||proof.frames.length!==4||typeof visualFrameHandoff!=='function')return false;
 try{let prior=null;for(const saved of [...proof.frames,proof.after]){if(!saved?.raw)return false;const view=visualFrameHandoff(rows,saved.raw.frame,{target,priorFrame:ctx.baseline});if(!same(view,saved.raw.view))return false;const verified=inspectIndoorCounterFrame(ctx,{...saved.raw,view},prior);if(!verified||!same(verified,saved)||prior&&saved!==proof.after&&saved.frame<=prior.frame)return false;prior=verified;}return same(proof.selected,proof.after.expected)}catch{return false}
}
