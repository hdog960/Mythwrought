// AU2 affected retained reservation proof and acknowledgement fence.
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createPlayerHealthLifecyclePlan} from '../src/age-of-integration/player-health-lifecycle.mjs';
import {createHealthReservationHost,healthReservationEvidence,healthClearanceEvidence} from '../src/age-of-integration/health-reservation.mjs';
let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}));};
const scope={worldId:'w',profileId:'p',generation:'g'};
const health=createPlayerHealthLifecyclePlan({scope,resolveEvent:q=>({...scope,actorId:q.actorId,sourceId:q.source,attemptId:q.attemptId,healthRevision:q.sourceRevision,authorized:true,active:true,creative:false,claim:'event:'+q.attemptId,activeMs:1000,kind:'damage',amount:10})});
const owner={scope,readContext:()=>({...scope,actorId:'player',mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0}}),validateState:s=>!!JSON.parse(s).health,receiptConsumers:['owner'],verifyAcknowledgment:()=>true,...createHealthReservationHost({plan:health,authorizeReserve:()=>true,authorizeClear:()=>true})};
let raw;const run=(command)=>{const t=gameplayTransition(raw,command,owner);if(Object.hasOwn(t,'next'))raw=t.next;return t.result;};
const q=(source,attemptId,expectedRevision,evidence='')=>({actorId:'player',source,sourceRevision:'initial',attemptId,expectedRevision,evidence});
const a=q('health:event','a',1),r=q('health:reserve','r',0,healthReservationEvidence('damage',a)),c=q('health:clear','c',1,healthClearanceEvidence(a));
eq(run({kind:'initialize'}).ok,true);eq(run({kind:'commit',request:r}).ok,true);
const good=raw;
const ack={consumer:'owner',through:1,witness:'owner-witness',expectedRevision:1};
eq(run({kind:'acknowledge',ack}).reason,'commit-guard-denied');eq(raw,good);
for(const alter of [x=>x.receipts[0].outcome='{}',x=>x.receipts[0].claim='wrong',x=>x.receipts[0].request.evidence='{}']){
 const row=JSON.parse(good);alter(row);raw=JSON.stringify(row);const prior=raw;
 eq(run({kind:'commit',request:a}).reason,'commit-guard-denied');eq(raw,prior);
 eq(run({kind:'commit',request:c}).reason,'commit-guard-denied');eq(raw,prior);
}
raw=good;eq(run({kind:'commit',request:a}).ok,true);
const clear={...c,expectedRevision:2};
eq(run({kind:'commit',request:clear}).ok,true);eq(run({kind:'read'}).revision,3);
eq(run({kind:'acknowledge',ack:{...ack,expectedRevision:3}}).ok,true);eq(JSON.parse(raw).receipts.length,3);eq(JSON.parse(raw).version,2);
console.log('AU2 retained reservation and ack fence:',n);
