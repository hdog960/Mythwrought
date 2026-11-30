// AD1 candidate same-snapshot multi-page batch and exact state/revision CAS. No separate store or receipt acknowledgement authority.
import {recoverAdventureSnapshot} from './snapshot-recovery.mjs';
import {validateCompleteRuns} from './run-validation.mjs';
export function planRecoveryBatch({raw,host,actorId,transition,ports,verifySnapshot,maxPages=8,limit=64}){
 const fail=reason=>({ok:false,reason});
 try{
 if(!Number.isInteger(maxPages)||maxPages<1||maxPages>8||!Number.isInteger(limit)||limit<1||limit>64)return fail("invalid-budget");
 const snap=transition(raw,{kind:"snapshot"},host).result;
 if(!snap.ok||snap.raw!==raw||verifySnapshot(snap,host.scope,actorId)!==true)return fail("unverified-snapshot");
 const aggregate=JSON.parse(JSON.parse(raw).state),initial=aggregate.adventure,scope={...host.scope,actorId};
 if(!initial||ports.verifyCompleteState(initial,scope)!==true)return fail("unverified-state");
 let current=initial,added=0,pages=0;
 while(current.cursor<snap.revision&&pages<maxPages){
 const x=recoverAdventureSnapshot({raw,host,actorId,transition,readState:()=>current,ports,verifySnapshot,limit});
 if(!x.ok||x.upToDate||x.expectedAggregateRevision!==snap.revision)return fail(x.reason??"changed-snapshot");
 current=x.plan.next;added+=x.plan.additions.length;pages++;
 }
 if(!validateCompleteRuns(scope,current.runs,()=>true))return fail("invalid-runs");
 const next=JSON.stringify({...aggregate,adventure:current});
 if(next.length>65536||host.validateState(next)!==true)return fail("aggregate-capacity");
 return {ok:true,expectedAggregateRevision:snap.revision,expectedState:JSON.parse(raw).state,nextState:next,expectedAdventureRevision:initial.revision,expectedCursor:initial.cursor,processedCursor:current.cursor,hasMore:current.cursor<snap.revision,writeRecommended:added>0,pages,added};
 }catch{return fail("unavailable");}
}

export function bindRecoveryPlan(q,rawState,plan,authority){
 try{
 if(!plan?.ok||!plan.writeRecommended||q.expectedRevision!==plan.expectedAggregateRevision||rawState!==plan.expectedState||typeof authority!=="function")return null;
 const witness=authority(q,plan);
 if(!witness||typeof witness.claim!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(witness.claim)||witness.approved!==true)return null;
 return {claim:witness.claim,state:plan.nextState,outcome:JSON.stringify({kind:"adventure-recovery",cursor:plan.processedCursor,added:plan.added})};
 }catch{return null;}
}
