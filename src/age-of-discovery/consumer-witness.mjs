// Candidate proof of durable prefix for canonical GI2. Owner must verify current committed bytes, complete state, material commit, every effect/irrelevant row and issue witness. No separate store.
import {validateCompleteRuns} from './run-validation.mjs';
export function reviewProcessedPrefix({raw,host,actorId,consumer,transition,ports}){
 const fail=reason=>({ok:false,reason});
 try{
 const snap=transition(raw,{kind:"snapshot"},host).result;
 if(!snap.ok||snap.raw!==raw||ports.verifySnapshot(snap,host.scope,actorId)!==true||!host.receiptConsumers?.includes(consumer))return fail("unverified-snapshot");
 const aggregate=JSON.parse(raw),state=JSON.parse(aggregate.state).adventure,scope={...host.scope,actorId};
 if(!state||!["worldId","profileId","generation","actorId"].every(k=>state.scope?.[k]===scope[k])||!Number.isSafeInteger(state.cursor)||state.cursor<1||state.cursor>=snap.revision||!validateCompleteRuns(scope,state.runs,()=>true)||ports.verifyCompleteState(state,snap,scope)!==true||!Array.isArray(state.claims)||state.claims.length>512)return fail("unverified-state");
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const key=x=>JSON.stringify([x.sourceType,x.semanticId]),claims=new Set();
 for(const c of state.claims){if(!token(c.sourceType)||!token(c.semanticId)||claims.has(key(c)))return fail("invalid-claims");claims.add(key(c));}
 // A retained material CAS receipt must attest the committed prefix. A cursor alone is insufficient.
 const material=aggregate.receipts.find(e=>{if(e.revision<=state.cursor||e.request.actorId!==actorId)return false;try{const o=JSON.parse(e.outcome);return o.kind==="adventure-recovery"&&o.cursor===state.cursor&&Number.isSafeInteger(o.added)&&o.added>0&&ports.verifyMaterialCommit(e,state,snap)===true;}catch{return false;}});
 if(!material)return fail("missing-material-commit");
 let relevant=0,irrelevant=0;
 for(let i=0;i<state.cursor;i++){
 const e=aggregate.receipts[i];if(!e||e.revision!==i+1)return fail("missing-prefix");
 const result=ports.classify(e,snap,scope);
 if(result?.kind==="irrelevant"&&ports.verifyIrrelevant(e,snap,scope)===true){irrelevant++;continue;}
 const n=result?.receipt;
 if(result?.kind!=="adventure"||e.request.actorId!==actorId||!n||n.revision!==e.revision||n.id!=="gi2:"+e.revision||n.committed!==true||n.reviewOnly!==false||!["worldId","profileId","generation","actorId"].every(k=>n.scope?.[k]===scope[k])||!token(n.sourceType)||!token(n.semanticId)||!claims.has(key(n))||ports.verifyEffect(e,n,state,snap) !== true)return fail("unverified-prefix");
 relevant++;
 }
 const witness=ports.issueWitness({consumer,through:state.cursor,materialRevision:material.revision,materialClaim:material.claim,relevant,irrelevant},snap);
 if(!token(witness))return fail("no-owner-witness");
 return {ok:true,ack:{consumer,through:state.cursor,witness,expectedRevision:snap.revision},materialRevision:material.revision,relevant,irrelevant};
 }catch{return fail("unavailable");}
}
