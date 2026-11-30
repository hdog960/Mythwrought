import {reviewPendingTrade} from '../src/age-of-discovery/trade-recovery.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a";
 const q={actorId,source:"fixture:trade",sourceRevision:"r1",attemptId:"t1",expectedRevision:0,evidence:"exact quote"};
 const pending={scope,quoteId:"fixture:q",pendingRevision:"pending1",request:q};
 const host={scope,readContext:()=>({...scope,actorId,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:"{}",validateState:()=>true,plan:()=>({claim:"fixture:trade-claim",state:"{}",outcome:"fixture outcome"})};
 const raw=transition(undefined,{kind:"initialize"},host).next,c=transition(raw,{kind:"commit",request:q},host);
 const args={raw:c.next,host,transition,pending,verifySnapshot:()=>true,verifyPending:()=>true,verifyOutcome:e=>e.outcome==="fixture outcome",verifyFinalDenial:()=>false};
 const check=x=>reviewPendingTrade({...args,...x});
 const ok=check({});assert(ok.ok&&ok.status==="committed"&&ok.receiptRevision===1,"recover exact");
 assert(ok.expectedPendingRevision==="pending1","pending CAS");
 assert(!check({pending:{...pending,request:{...q,evidence:"altered"}}}).ok,"attempt conflict");
 assert(!check({verifyOutcome:()=>false}).ok,"outcome denied");
 assert(!check({raw}).ok,"missing not final");
 assert(check({raw,verifyFinalDenial:()=>true}).status==="denied","owner verified terminal noncommit");
 assert(!check({verifySnapshot:()=>false}).ok,"snapshot denied");
 assert(!check({verifyPending:()=>false}).ok,"pending denied");
 assert(!check({pending:{...pending,scope:{...scope,generation:"other"}}}).ok,"foreign scope");
 assert(!check({pending:{...pending,request:{...q,attemptId:"t2"}}}).ok,"unknown attempt");
 assert(!check({pending:{...pending,request:{...q,extra:true}}}).ok,"exact request fields");
 let mutable={...pending,request:{...q},scope:{...scope}};
 assert(!check({pending:mutable,verifyPending:()=>{mutable.pendingRevision="changed";return true;}}).ok,"pending mutation");
 mutable={...pending,request:{...q},scope:{...scope}};
 assert(!check({pending:mutable,verifyOutcome:()=>{mutable.request.evidence="changed";return true;}}).ok,"request mutation during recovery");
 mutable={...pending,request:{...q},scope:{...scope}};
 assert(!check({pending:mutable,verifySnapshot:()=>{mutable.scope.generation="changed";return true;}}).ok,"scope mutation");
}
