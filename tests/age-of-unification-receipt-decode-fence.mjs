// Reject fabricated expanded records with incomplete consumer acknowledgment.
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player';
const host={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),validateState:s=>s==='{}',plan:()=>null};
const receipts=Array.from({length:2049},(_,i)=>({revision:i+1,request:{actorId,source:'s',sourceRevision:'r',attemptId:'a'+i,expectedRevision:i,evidence:''},claim:'c'+i,outcome:'ok'}));
const record={version:2,scope:JSON.stringify(['w','p','g']),revision:2049,state:'{}',receipts,consumers:['xp'],acknowledgments:[{consumer:'xp',through:2048,witness:'proof'}]};
const read=r=>gameplayTransition(JSON.stringify(r),{kind:'read'},host).result;
eq(read(record).ok,true);eq(read({...record,acknowledgments:[{consumer:'xp',through:2047,witness:'proof'}]}).ok,false);
eq(read({...record,acknowledgments:[{consumer:'xp',through:0,witness:null}]}).ok,false);
eq(read({...record,consumers:['xp','defeat']}).ok,false);
eq(read({...record,version:1}).ok,false);
console.log('AU2 expanded record decode fence:',n);
