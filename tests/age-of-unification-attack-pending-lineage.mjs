import {openGameplayTransactions} from '../src/age-of-integration/gameplay-transactions.mjs';
import {composeDurableAttackPorts,attackReservationEvidence,recoverDurableAttack} from '../src/age-of-integration/durable-attack-reservation.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const records=new Map(),micro=fn=>Promise.resolve().then(fn);
const indexedDB={open(){const req={};micro(()=>{req.result={close(){},transaction(store,mode){const draft=new Map(records);let pending=0,aborted=false;const tx={durability:'strict',abort(){if(!aborted){aborted=true;micro(()=>tx.onabort());}},objectStore(){const schedule=fn=>{const r={};pending++;micro(()=>{if(aborted)return;r.result=fn();r.onsuccess();if(--pending===0&&!aborted)micro(()=>{if(aborted||pending)return;if(mode==='readwrite'){records.clear();for(const [k,v] of draft)records.set(k,v);}tx.oncomplete();});});return r;};return {get:k=>schedule(()=>draft.get(k)),getAllKeys:(range,count)=>schedule(()=>[...draft.keys()].filter(k=>k>=range.lower&&k<range.upper).sort().slice(0,count)),put(v,k){draft.set(k,v);}};}};return tx;}};req.onsuccess();});return req;}};
const scope=g=>({worldId:'w',profileId:'p',generation:g}),actorId='player';let active='a',cancellation=true;
const initialState=JSON.stringify({roster:JSON.stringify({checksum:'c0'}),protected:7});
async function open(g){
 const s=scope(g),base={scope:s,readContext:()=>({...s,actorId,mode:'survival',writable:true,active:active===g}),canInitialize:()=>true,initialState,validateState:raw=>JSON.parse(raw).protected===7};
 const routes=[{source:'mob:starter-nonlethal-hit',plan(q,raw){const a=JSON.parse(raw);return {claim:'mob:hit:hit1',state:JSON.stringify({...a,roster:JSON.stringify({checksum:'c1'})}),outcome:JSON.stringify({kind:'starter-mob-hit'})};}}];
 const ports=composeDurableAttackPorts({ports:{base,routes},authorizeReserve:()=>true,authorizeCancel:()=>cancellation});
 const host={...ports.base,plan:(q,raw)=>ports.routes.find(r=>r.source===q.source)?.plan(q,raw),commitGuard:ports.additionalCommitGuard};
 const tx=await openGameplayTransactions({...host,indexedDB,lineage:{keyRange:{bound:(lower,upper)=>({lower,upper})},authorize:()=>active===g}});
 return {host,transactions:tx,isCurrent:()=>active===g};
}
const a=await open('a'),at=a.transactions;
eq((await at.activateLineage({expectedRevision:0})).ok,true);eq((await at.initialize()).ok,true);
const q={actorId,source:'mob:starter-nonlethal-hit',sourceRevision:'r1',attemptId:'a1',expectedRevision:1,evidence:JSON.stringify({...scope('a'),actorId,sourceRevision:'r1',attemptId:'a1',hitId:'hit1',rosterChecksum:'c0',mode:'survival',playerAlive:true})};
const r={actorId,source:'mob:attack-reserve',sourceRevision:'r1',attemptId:'reserve',expectedRevision:0,evidence:attackReservationEvidence(q)};
eq((await at.commit(r)).ok,true);const prior=await at.snapshot(),marker=records.get(JSON.stringify(['w','p']));
active='b';const b=await open('b'),bt=b.transactions;eq((await bt.activateLineage({previousGeneration:'a',expectedRevision:1})).reason,'lineage-source-denied');eq(records.get(JSON.stringify(['w','p'])),marker);eq(records.get(JSON.stringify(['w','p','a'])),prior.raw);eq(records.has(JSON.stringify(['w','p','b'])),false);eq((await bt.read()).reason,'lineage-inactive');
active='a';cancellation=false;const clear=()=>recoverDurableAttack({world:a,actorId,cancel:true,makeClearRequest:f=>({...f,attemptId:'clear'})});eq((await clear()).ok,false);eq((await at.snapshot()).raw,prior.raw);cancellation=true;eq((await clear()).status,'cancelled');eq((await at.commit(q)).ok,false);const settled=await at.snapshot();
active='b';eq((await bt.activateLineage({previousGeneration:'a',expectedRevision:2})).ok,true);const carry=await bt.snapshot();eq(carry.revision,2);eq(JSON.parse(carry.raw).state,JSON.parse(settled.raw).state);eq(JSON.parse(carry.raw).receipts,JSON.parse(settled.raw).receipts);eq(records.get(JSON.stringify(['w','p','a'])),settled.raw);eq((await bt.commit(q)).ok,false);eq((await bt.commit(r)).replayed,true);active='a';eq((await at.read()).reason,'lineage-inactive');at.close();bt.close();
console.log('S47 attack pending lineage assertions',n);
