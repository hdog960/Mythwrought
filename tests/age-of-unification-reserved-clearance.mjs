// AU2 lost clear request keeps exact identity across recovery, no new attempt.
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createPlayerHealthLifecyclePlan} from '../src/age-of-integration/player-health-lifecycle.mjs';
import {createHealthReservationHost} from '../src/age-of-integration/health-reservation.mjs';
import {openReservedMobHealth} from '../src/age-of-integration/reserved-mob-health.mjs';
let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}));};
const scope={worldId:'w',profileId:'p',generation:'g'};let raw,clearCalls=0,bookCalls=0,firstClear,mode='drop',activeMs=1000,serial=0;
const health=createPlayerHealthLifecyclePlan({scope,resolveEvent:q=>({...scope,actorId:q.actorId,sourceId:q.source,attemptId:q.attemptId,healthRevision:q.sourceRevision,authorized:true,active:true,creative:false,claim:'damage:'+q.attemptId,activeMs,kind:'damage',amount:10})});
const host={scope,readContext:()=>({...scope,actorId:'player',mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0}}),validateState:s=>!!JSON.parse(s).health,...createHealthReservationHost({plan:health,authorizeReserve:()=>true,authorizeClear:()=>true})};
const run=(kind,request)=>{const t=gameplayTransition(raw,{kind,request},host);if(Object.hasOwn(t,'next'))raw=t.next;return t.result;};
eq(run('initialize').ok,true);
const tx={snapshot:async()=>run('snapshot'),commit:async q=>{if(q.source==='health:clear'){clearCalls++;if(mode==='drop'){firstClear=q;throw Error('lost submission');}if(mode==='retry')eq(JSON.stringify(q),JSON.stringify(firstClear));}return run('commit',q);}};
const p=await openReservedMobHealth({transactions:tx,host,lease:()=>true,verifyMount:()=>true,makeRequest:(_e,_k,s,h)=>({actorId:'player',source:'health:event',sourceRevision:h.healthRevision,attemptId:'a'+(++serial),expectedRevision:s.revision+1,evidence:'controlled'}),makeBookkeeping:({source,pending,revision,evidence})=>({actorId:pending.request.actorId,source,sourceRevision:pending.request.sourceRevision,attemptId:source+':'+(++bookCalls),expectedRevision:revision,evidence})});
eq((await p.settleDamage({amount:10})).reason,'clear-unresolved');eq(clearCalls,1);eq(bookCalls,2);eq(p.pending,true);eq(run('read').revision,2);
mode='retry';const a=await p.recover();eq(a.status,'committed');eq(a.playEffect,false);eq(clearCalls,2);eq(bookCalls,2);eq(p.pending,false);eq(run('read').revision,3);eq(run('commit',firstClear).replayed,true);eq(p.project().health,90);
activeMs=2000;mode='drop';eq((await p.settleDamage({amount:10})).reason,'clear-unresolved');eq(run('commit',firstClear).ok,true);mode='retry';const b=await p.recover();eq(b.status,'committed');eq(b.playEffect,false);eq(p.pending,false);eq(p.project().health,80);eq(run('read').revision,6);eq(clearCalls,3);eq(bookCalls,4);
console.log('AU2 exact unknown clearance recovery:',n);
