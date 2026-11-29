import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {recoverReligionReceipts} from '../src/age-of-divinity/receipt-recovery.mjs';
import {mountReligionJournal} from '../src/age-of-divinity/journal-ui.mjs';
// Execute in authorized composition with exact current GI2 source.
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
function testRecovery(recover,settlement,divinity,gi,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 const scope={worldId:"w",profileId:"p",generation:"g"},id=divinity.religions[0].id;
 const s=settlement.validate({...settlement.initial("w:p:g:a"),core:divinity.snapshot({...divinity.initial("w:p:g:a"),active:id,records:[{id,devotion:100,joins:1}]})});
 let actor="a",raw;const valid=v=>{try{const p=JSON.parse(v);settlement.validate(p.divinity);return Number.isSafeInteger(p.divinityReceiptCursor)&&p.divinityReceiptCursor>=0}catch{return false}};
 let proposal=null;
 const h={scope,readContext:()=>({...scope,actorId:actor,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({divinity:s,divinityReceiptCursor:0}),validateState:valid,plan:(q,state)=>q.source==="divinity-recovery"?proposal&&proposal.expectedState===state&&proposal.expectedRevision===q.expectedRevision?{claim:"recovery:"+q.attemptId,state:proposal.nextState,outcome:"{}"}:null:{claim:"claim:"+q.attemptId,state,outcome:"{}"}};
 raw=gi(undefined,{kind:"initialize"},h).next;
 const commit=(source,attemptId)=>{const q={actorId:actor,source,sourceRevision:"v1",attemptId,expectedRevision:JSON.parse(raw).revision,evidence:"fixture"};const x=gi(raw,{kind:"commit",request:q},h);if(x.next)raw=x.next;return x};
 commit("craft","one");actor="b";commit("craft","other");actor="a";commit("divinity","own");commit("misc","last");
 const snapshot=()=>gi(raw,{kind:"snapshot"},h).result;
 const owner={actorId:"a",gi:h,verifySnapshot:x=>x.raw===raw,verifyCursor:()=>true,verifyClassification:()=>true,classify:r=>r.request.source==="craft"?{kind:"activity",event:{kind:"activity",scope:"w:p:g:a",covenant:id,joinEpoch:1,committed:true,activity:"smithing",quality:3,target:"fixture:forge",tick:1}}:{kind:"irrelevant"}};
 let p=recover(snapshot(),owner,gi,2);ck(p.ok&&p.through===2&&p.hasMore&&p.credited===20&&p.material===1,"actor filtered global gaps");ck(JSON.parse(p.nextState).divinity.core.cursors.activity===1,"local sequence");ck(p.acknowledgmentAuthorized===false,"no acknowledgment");
 ck(!recover(snapshot(),{...owner,verifySnapshot:()=>false},gi).ok,"snapshot authority");
 ck(!recover(snapshot(),{...owner,verifyClassification:()=>false},gi).ok,"classification authority");
 ck(!recover(snapshot(),{...owner,classify:()=>null},gi).ok,"unknown receipt blocks cursor");
 ck(!recover(snapshot(),{...owner,verifyCursor:()=>false},gi).ok,"cursor authority");
 ck(!recover({...snapshot(),revision:99},owner,gi).ok,"snapshot revision");
 proposal=recover(snapshot(),owner,gi);ck(proposal.ok&&proposal.through===4&&proposal.credited===20&&proposal.writeRecommended,"full page");
 ck(commit("divinity-recovery","settle").result.ok,"GI2 commits proposal");const after=JSON.parse(gi(raw,{kind:"read"},h).result.state);ck(after.divinity.core.records[0].devotion===120&&after.divinityReceiptCursor===4,"atomic cursor and progress");
 p=recover(snapshot(),owner,gi);ck(p.ok&&p.through===5&&!p.writeRecommended&&p.credited===0,"self receipt no feedback write");
 ck(!recover(snapshot(),owner,gi,65).ok,"bounded page");
 ck(!recover(snapshot(),{...owner,actorId:"b"},gi).ok,"actor mismatch");
 return n;
}
async function testOfferUI(mount,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 class Node{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent="";this.disabled=false}append(...x){this.children.push(...x)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}remove(){this.removed=true}}
 const root=new Node("host");root.ownerDocument={createElement:t=>new Node(t)};
 const flat=n=>[n,...n.children.flatMap(flat)],offers=()=>flat(root).filter(x=>x.tag==="button"&&x.textContent.startsWith("Offer ")),has=t=>flat(root).some(x=>x.textContent===t);
 const row={id:"faith",name:"Faith",active:true,symbol:"symbol",lore:"lore",tradition:"tradition",rank:"Champion",devotion:900,activities:[],rankProgress:0,switchAction:"leave",blessings:[],offering:{category:"refined-metal",quantity:2},trial:{status:"unmapped"},rewards:[]};
 const journal={rows:[row],unaffiliated:false,undiscovered:7,rollingDevotionRemaining:60};
 const one={kind:"offer",id:"one",covenant:"faith",revision:"v1",available:true,itemId:"fixture:metal-a",itemName:"Metal A",quantity:2,ownedQuantity:4,quality:2};
 const two={...one,id:"two",itemId:"fixture:metal-b",itemName:"Metal B",quality:3};
 let caps=[one,two],calls=[],resolve;
 const view=mount(root,{readJournal:()=>journal,readActions:()=>caps,onClose:()=>{},onRequest:x=>{calls.push(x);return new Promise(r=>resolve=r)}});
 ck(offers().length===2&&offers()[0].textContent!==offers()[1].textContent,"distinct item labels");
 ck(offers()[0].textContent.includes("fixture:metal-a")&&offers()[1].textContent.includes("quality 3"),"exact identity and quality");
 const stale=offers()[0];caps=[{...one,ownedQuantity:3},two];stale.onclick();ck(calls.length===0&&has("Action no longer available."),"changed quantity denies stale request");
 offers()[1].onclick();ck(calls.length===1&&calls[0].itemId===two.itemId&&calls[0].quantity===2&&calls[0].quality===3,"precise command");ck(offers().every(b=>b.disabled),"pending disables");
 resolve({ok:false});await Promise.resolve();await Promise.resolve();ck(offers().every(b=>!b.disabled),"deny recovery");
 caps=[{...one,ownedQuantity:1},{...two,quantity:3}];view.refresh();ck(offers().length===0,"bad quantity hidden");
 caps=[{...one,itemName:""},{...two,quality:1}];view.refresh();ck(offers().length===0,"invalid item hidden");
 caps=[one,two];row.active=false;view.refresh();ck(offers().length===0,"inactive hides offering");
 return n;
}
test('GI2 snapshot religion recovery',()=>assert.equal(testRecovery(recoverReligionReceipts,religionSettlement,divinity,gameplayTransition,(v,m)=>assert.ok(v,m)),14));
test('offering selection mock DOM',async()=>assert.equal(await testOfferUI(mountReligionJournal,(v,m)=>assert.ok(v,m)),9));
