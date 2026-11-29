// Focused byte-boundary delta: acknowledgment alone cannot expand the byte cap early.
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player';
const host={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),validateState:s=>s==='{}',plan:q=>({claim:q.attemptId,state:'{}',outcome:'x'.repeat(65536)}),receiptConsumers:['xp'],verifyAcknowledgment:()=>true};
const request=i=>({actorId,source:'src',sourceRevision:'r',attemptId:'a'+i,expectedRevision:i,evidence:'x'.repeat(65536)});
const receipts=Array.from({length:15},(_,i)=>({revision:i+1,request:request(i),claim:'a'+i,outcome:'x'.repeat(65536)}));
let raw=JSON.stringify({version:1,scope:JSON.stringify(['w','p','g']),revision:15,state:'{}',receipts});
const run=command=>{const t=gameplayTransition(raw,command,host);if(Object.hasOwn(t,'next'))raw=t.next;return t.result;};
eq(run({kind:'acknowledge',ack:{consumer:'xp',through:15,witness:'proof',expectedRevision:15}}).ok,true);
const saved=raw;eq(run({kind:'commit',request:request(15)}).reason,'byte-capacity');eq(raw,saved);
eq(run({kind:'recover',request:request(0)}).replayed,true);eq(JSON.parse(raw).receipts.length,15);
console.log('AU2 early byte-cap boundary:',n);
