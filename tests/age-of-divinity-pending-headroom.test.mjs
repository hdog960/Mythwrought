import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyReligionPendingHeadroom} from '../src/age-of-divinity/pending-headroom.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
function testHeadroom(check,gi,assert){
 let n=0;const ck=(x,m)=>{assert(x,m);n++};
 const scope={worldId:"w",profileId:"p",generation:"g"},state="{}",hostGI={scope,readContext:()=>({...scope,actorId:"a",mode:"survival",active:true,writable:true}),validateState:x=>x===state,canInitialize:()=>true,initialState:state};
 // Construct valid controlled retained histories to exercise the original decoder,
 // not thousands of redundant commits.
 function makeRaw(count,extended=false,ack=0){
  const receipts=Array.from({length:count},(_,i)=>({revision:i+1,request:{actorId:"a",source:"fixture",sourceRevision:"v1",attemptId:"a"+i,expectedRevision:i,evidence:""},claim:"claim:"+i,outcome:"{}"}));
  return JSON.stringify({version:extended?2:1,scope:JSON.stringify(["w","p","g"]),revision:count,state,receipts,...(extended?{consumers:["religion"],acknowledgments:[{consumer:"religion",through:ack,witness:ack?"fixture:witness":null}]}:{})});
 }
 let raw=makeRaw(2045),verified=true;
 const host={gi:hostGI,verifySnapshot:s=>s.raw===raw,verifyReservedBudget:()=>verified};
 const snap=()=>gi(raw,{kind:"snapshot"},hostGI).result;
 const request=()=>({actorId:"a",source:"divinity-reserve",sourceRevision:"v1",attemptId:"reserve",expectedRevision:JSON.parse(raw).revision,evidence:""});
 const budget={receipts:3,maxAdditionalChars:40000};
 const run=(b=budget)=>check(snap(),request(),state,host,gi,b);
 ck(run(),"last three legacy slots available");raw=makeRaw(2046);ck(!run(),"legacy two slots denied");
 raw=makeRaw(2045,true,2040);ck(!run({receipts:3,maxAdditionalChars:2097152}),"base byte limit before all acknowledgments");
 ck(run(),"unextended version2 still has base headroom");raw=makeRaw(2048,true,2047);ck(!run(),"partial acknowledgment denies extension");
 raw=makeRaw(4093,true,2048);ck(run(),"last three extended slots available");raw=makeRaw(4094,true,2048);ck(!run(),"extended two slots denied");
 raw=makeRaw(1);verified=false;ck(!run(),"unverified reservation budget denied");verified=true;ck(!run({receipts:2,maxAdditionalChars:40000}),"insufficient reservation count");
 ck(!run({receipts:3,maxAdditionalChars:0}),"empty budget denied");ck(!check(snap(),{...request(),expectedRevision:0},state,host,gi,budget),"stale request");ck(!check(snap(),request(),"{\"wrong\":true}",host,gi,budget),"state CAS");
 return n;
}
test('canonical three-receipt headroom',()=>assert.equal(testHeadroom(verifyReligionPendingHeadroom,gameplayTransition,(v,m)=>assert.ok(v,m)),12));
