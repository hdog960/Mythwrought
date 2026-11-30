import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {religionReceiptRecovery} from '../src/age-of-divinity/receipt-recovery.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
function qualifyBookkeeping(api,settlement,divinity,gi,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 const scope={worldId:"w",profileId:"p",generation:"g"},id=divinity.religions[0].id;
 const s=settlement.validate({...settlement.initial("scope"),core:divinity.snapshot({...divinity.initial("scope"),active:id,records:[{id,devotion:100,joins:1}]})});
 const h={scope,readContext:()=>({...scope,actorId:"a",mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({divinity:s,divinityReceiptCursor:0}),validateState:v=>{try{settlement.validate(JSON.parse(v).divinity);return true}catch{return false}},plan:(q,state)=>({claim:"fixture:"+q.attemptId,state,outcome:"{}"})};
 let raw=gi(undefined,{kind:"initialize"},h).next;
 for(const source of ["divinity-reserve","divinity-clear","craft"]){const q={actorId:"a",source,sourceRevision:"v1",attemptId:source,expectedRevision:JSON.parse(raw).revision,evidence:"fixture"};const t=gi(raw,{kind:"commit",request:q},h);if(!t.result.ok)throw Error("fixture");raw=t.next}
 const snap=gi(raw,{kind:"snapshot"},h).result;
 const activity=r=>({kind:"activity",claim:r.claim,event:{kind:"activity",scope:"scope",covenant:id,joinEpoch:1,committed:true,activity:"smithing",quality:3,target:"fixture:"+r.revision,tick:r.revision}});
 const owner={actorId:"a",gi:h,verifySnapshot:x=>x.raw===raw,verifyCursor:()=>true,verifyClassification:()=>true,classify:r=>r.request.source==="craft"?activity(r):{kind:"irrelevant"}};
 let p=api.recover(snap,owner,gi);ck(p.ok&&p.material===1&&p.credited===20&&p.through===3,"verified bookkeeping ignored");
 for(const source of ["divinity-reserve","divinity-clear"]){
  ck(!api.recover(snap,{...owner,classify:r=>r.request.source===source?activity(r):owner.classify(r)},gi).ok,"bookkeeping cannot earn "+source);
  ck(!api.recover(snap,{...owner,verifyClassification:r=>r.request.source!==source},gi).ok,"bookkeeping needs owner proof "+source);
 }
 return n;
}
test('religion bookkeeping cannot produce devotion',()=>assert.equal(qualifyBookkeeping(religionReceiptRecovery,religionSettlement,divinity,gameplayTransition,(v,m)=>assert.ok(v,m)),5));
