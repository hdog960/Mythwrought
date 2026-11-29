// AD1 material-only recovery recomputed against exact current snapshot and state. No new store or consumer registration.
import {recoverAdventureSnapshot} from './snapshot-recovery.mjs';
import {validateCompleteRuns} from './run-validation.mjs';
export function planMaterialRecovery(input,request,rawState,authorize){
 try{
 const {raw,host,actorId,transition,ports,verifySnapshot}=input;
 const snap=transition(raw,{kind:"snapshot"},host).result;
 if(!snap.ok||snap.raw!==raw||request.actorId!==actorId||request.expectedRevision!==snap.revision||JSON.parse(raw).state!==rawState||verifySnapshot(snap,host.scope,actorId)!==true)return null;
 // Exhaust bounded canonical history in small pages, without a cursor-only commit.
 const initial=JSON.parse(rawState).adventure;
 if(!initial||!Number.isSafeInteger(initial.cursor)||initial.cursor<0||initial.cursor>snap.revision||snap.revision>4096||ports.verifyCompleteState(initial,{...host.scope,actorId})!==true)return null;
 let current=initial,added=0;
 while(current.cursor<snap.revision){
 const x=recoverAdventureSnapshot({raw,host,actorId,transition,readState:()=>current,ports,verifySnapshot,limit:64});
 if(!x.ok||x.upToDate||x.expectedAggregateRevision!==snap.revision||x.plan.next.cursor<=current.cursor)return null;
 current=x.plan.next;added+=x.plan.additions.length;
 }
 if(!added||!validateCompleteRuns({...host.scope,actorId},current.runs,()=>true))return null;
 const next=JSON.stringify({...JSON.parse(rawState),adventure:current});
 if(next.length>65536||host.validateState(next)!==true)return null;
 const binding=Object.freeze({scope:Object.freeze({...host.scope,actorId}),expectedRevision:snap.revision,from:initial.cursor,through:current.cursor,added,previousState:rawState,nextState:next});
 const proof=authorize(Object.freeze({...request}),binding,snap);
 if(!proof?.approved||typeof proof.claim!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(proof.claim))return null;
 return {claim:proof.claim,state:next,outcome:JSON.stringify({kind:"adventure-recovery",cursor:current.cursor,added,from:initial.cursor,baseRevision:snap.revision})};
 }catch{return null;}
}
