import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {religionReceiptRecovery} from '../src/age-of-divinity/receipt-recovery.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
function qualify(api,settlement,divinity,gi,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 const scope={worldId:"w",profileId:"p",generation:"g"},id=divinity.religions[0].id;
 const s=settlement.validate({...settlement.initial("w:p:g:a"),core:divinity.snapshot({...divinity.initial("w:p:g:a"),active:id,records:[{id,devotion:100,joins:1}]})});
 let actor="a",raw,requestSnapshot=null;
 const valid=v=>{try{const p=JSON.parse(v);settlement.validate(p.divinity);return Number.isSafeInteger(p.divinityReceiptCursor)&&p.divinityReceiptCursor>=0&&p.unrelated===17}catch{return false}};
 const h={scope,readContext:()=>({...scope,actorId:actor,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({divinity:s,divinityReceiptCursor:0,unrelated:17}),validateState:valid,plan:(q,state)=>q.source==="divinity-recovery"?api.plan(q,state,owner,gi):{claim:"claim:"+q.attemptId,state,outcome:"{}"}};
 raw=gi(undefined,{kind:"initialize"},h).next;
 const commit=(source,attemptId,rev=JSON.parse(raw).revision)=>{const q={actorId:actor,source,sourceRevision:"v1",attemptId,expectedRevision:rev,evidence:"fixture"};const x=gi(raw,{kind:"commit",request:q},h);if(x.next)raw=x.next;return x};
 const snapshot=()=>gi(raw,{kind:"snapshot"},h).result;
 let denySource=null,wrongClaim=false;
 const owner={actorId:"a",gi:h,verifySnapshot:x=>x.raw===raw,verifyCursor:()=>true,verifyClassification:r=>r.request.source!==denySource,classify:r=>r.request.source==="craft"&&r.request.actorId==="a"?{kind:"activity",claim:wrongClaim?"wrong":r.claim,event:{kind:"activity",scope:"w:p:g:a",covenant:id,joinEpoch:1,committed:true,activity:"smithing",quality:3,target:"fixture:forge:"+r.revision,tick:r.revision}}:{kind:"irrelevant"},resolveRecovery:q=>({snapshot:requestSnapshot,claim:"recovery:"+q.attemptId}),verifyRecoveryRequest:()=>true,verifyCommittedRecovery:()=>true};
 for(let i=0;i<129;i++){if(i===63)actor="b";else actor="a";if(!commit(i===64?"divinity":"misc","r"+i).result.ok)throw Error("fixture commit")}
 actor="a";commit("craft","material");
 let p=api.recover(snapshot(),owner,gi);ck(p.ok&&p.pages===3&&p.through===130&&p.credited===20&&p.material===1,"material beyond two irrelevant pages");ck(JSON.parse(p.nextState).divinityReceiptCursor===130,"complete prefix");ck(JSON.parse(p.nextState).unrelated===17,"unrelated preserved");ck(!p.acknowledgmentAuthorized,"no ack");
 let p2=api.recover(snapshot(),owner,gi,1);ck(p2.ok&&p2.pages===130&&p2.nextState===p.nextState,"batch size invariant");
 denySource="divinity";ck(!api.recover(snapshot(),owner,gi).ok,"own receipt requires classification");denySource="misc";ck(!api.recover(snapshot(),owner,gi).ok,"irrelevant authority required");denySource=null;
 wrongClaim=true;ck(!api.recover(snapshot(),owner,gi).ok,"claim binding");wrongClaim=false;
 ck(!api.recover(snapshot(),{...owner,actorId:"b"},gi).ok,"actor context");ck(!api.recover(snapshot(),{...owner,verifyCursor:()=>false},gi).ok,"cursor authority");
 ck(!api.recover({...snapshot(),revision:129},owner,gi).ok,"snapshot revision");ck(!api.recover(snapshot(),owner,gi,65).ok,"page bounds");
 requestSnapshot=snapshot();commit("misc","intervening");ck(!commit("divinity-recovery","stale",130).result.ok,"stale revision CAS");ck(!commit("divinity-recovery","stale-state").result.ok,"stale snapshot denied even current revision");
 requestSnapshot=snapshot();const committed=commit("divinity-recovery","good");ck(committed.result.ok,"actual GI2 commit");const state=JSON.parse(gi(raw,{kind:"read"},h).result.state);ck(state.divinityReceiptCursor===131&&state.divinity.core.records[0].devotion===120,"atomic progress and full cursor");
 const witness=api.inspectCommitted(snapshot(),132,owner,gi);ck(witness?.through===131&&witness.claim==="recovery:good"&&!witness.acknowledgmentAuthorized,"retained committed row candidate");ck(api.inspectCommitted(snapshot(),132,{...owner,verifyCommittedRecovery:()=>false},gi)===null,"durability authority denied");ck(api.inspectCommitted(snapshot(),130,owner,gi)===null,"non-recovery row");
 p=api.recover(snapshot(),owner,gi);ck(p.ok&&!p.writeRecommended&&p.through===132&&p.credited===0,"own tail no feedback");requestSnapshot=snapshot();ck(!commit("divinity-recovery","own-loop").result.ok,"no cursor-only commit");
 const forged={...owner,classify:r=>({kind:"activity",claim:r.claim,event:{kind:"activity",scope:"w:p:g:a",covenant:id,joinEpoch:1,committed:true,activity:"smithing",quality:3,target:"fixture:bad",tick:200}})};ck(!api.recover(snapshot(),forged,gi).ok,"own activity forbidden");
 return n;
}
test('full bounded GI2 recovery and committed witness',()=>assert.equal(qualify(religionReceiptRecovery,religionSettlement,divinity,gameplayTransition,(v,m)=>assert.ok(v,m)),22));
