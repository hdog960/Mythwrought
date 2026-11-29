// Detached owner-backed controller; no storage or authority, every outcome re-read from canonical snapshot. Recovery never rebases or prepares a new reservation.
import {readQuestReservation} from './quest-pending-history.mjs';
export function openQuestActionController({host,actorId,transition,ports}){
 let busy=false,closed=false,view=null,tracked=null;
 const locked=()=>({ok:false,status:"unresolved"});
 const clone=x=>JSON.parse(JSON.stringify(x));
 const snapshot=async()=>{
 const raw=await ports.snapshot(),s=transition(raw,{kind:"snapshot"},host).result;
 if(closed||!s.ok||s.raw!==raw||ports.verifySnapshot(s,host.scope,actorId)!==true)throw Error("unverified snapshot");
 const state=JSON.parse(JSON.parse(raw).state).adventure;
 if(!state||!Object.hasOwn(state,"pendingTrade")||state.scope?.actorId!==actorId)throw Error("unverified state");
 view={raw,s,pending:state.pendingTrade};return view;
 };
 const history=(v,revision)=>readQuestReservation({raw:v.raw,host,transition,actorId,reservationRevision:revision,ports});
 const send=async q=>{try{await ports.commit(clone(q));}catch{}return snapshot();};
 async function finish(v,allowSubmit){
 if(closed)return locked();
 if(!tracked&&v.pending?.actionKind==="quest")tracked={pending:clone(v.pending)};
 if(!tracked)return locked();
 const p=tracked.pending,rev=p.request.expectedRevision;
 let h=history(v,rev);
 if(!h.ok&&tracked.reserve){
 const q=tracked.reserve,rec=transition(v.raw,{kind:"recover",request:q},host).result;
 if(rec.reason==="not-committed"&&v.s.revision>q.expectedRevision&&ports.verifyReservationDenial?.(clone(q),clone(p),v.s)===true){tracked=null;return {verified:true,status:"denied"};}
 }
 if(!h.ok||JSON.stringify(h.pending)!==JSON.stringify(p))return locked();
 if(!h.clearance&&!h.result&&allowSubmit&&v.s.revision===rev&&ports.verifyExecution(p,v.s)===true){
 v=await send(p.request);h=history(v,rev);
 }
 if(!h.ok||JSON.stringify(h.pending)!==JSON.stringify(p)||!h.result)return locked();
 if(!h.clearance){
 if(JSON.stringify(v.pending)!==JSON.stringify(p))return locked();
 const q=await ports.prepareClear(clone(p),clone(h.result),v.s);
 if(closed||!q||q.expectedRevision!==v.s.revision||q.actorId!==actorId||ports.verifyClearRequest(q,p,h.result,v.s)!==true)return locked();
 v=await send(q);h=history(v,rev);
 }
 if(!h.ok||!h.clearance||!h.result||JSON.stringify(h.pending)!==JSON.stringify(p))return locked();
 const result={verified:true,status:h.result.status};tracked=null;return result;
 }
 async function exclusive(fn){if(busy||closed)return locked();busy=true;try{return await fn();}catch{view=null;return locked();}finally{busy=false;}}
 return {
 readPending:()=>closed||busy||!view?{ok:false}:{ok:true,attempt:clone(view.pending??tracked?.pending??null)},
 refresh:()=>exclusive(async()=>{await snapshot();return {ok:true};}),
 submit:action=>exclusive(async()=>{
 const v=await snapshot();if(v.pending!==null||tracked)return locked();
 const made=await ports.prepareReservation(clone(action),v.s);
 if(!made?.pending||!made.request||made.pending.actionKind!=="quest"||made.pending.request?.expectedRevision!==v.s.revision+1||made.request.expectedRevision!==v.s.revision||made.request.actorId!==actorId||ports.verifyPrepared(action,made,v.s)!==true)return locked();
 if(closed)return locked();
 tracked={pending:clone(made.pending),reserve:clone(made.request)};
 return finish(await send(made.request),true);
 }),
 recover:()=>exclusive(async()=>finish(await snapshot(),true)),
 dispose:()=>{closed=true;view=null;}
 };
}
