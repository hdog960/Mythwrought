import {startQuest,applyQuestReceipt} from '../src/age-of-discovery/quest-engine.mjs';
import {planPendingReservation} from '../src/age-of-discovery/pending-trade-plan.mjs';
import {planReservedQuest,readQuestOutcome} from '../src/age-of-discovery/reserved-quest.mjs';
import {planQuestClear,readQuestReservation} from '../src/age-of-discovery/quest-pending-history.mjs';
import {openQuestActionController} from '../src/age-of-discovery/quest-action-controller.mjs';
import {mountCanonicalAdventureHub} from '../src/age-of-discovery/canonical-adventure-hub.mjs';
export async function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},full={...scope,actorId:"a"};
 const d={id:"discovery:quest:fixture",version:1,repeatable:false,prerequisites:[],stages:[[{id:"discovery:objective:fixture",kind:"observe",sourceRef:"fixture:source",target:1,optional:false}]]};
 const run=startQuest(d,full,1,{completed:[],acceptedAfterRevision:0},()=>true),ready=applyQuestReceipt(d,run,{scope:full,id:"fixture:e",revision:1,kind:"observe",sourceRef:"fixture:source",quantity:1},()=>true).run;
 const policy={questId:d.id,definitionVersion:1,version:1,defaultId:"discovery:outcome:normal",outcomes:[{id:"discovery:outcome:normal",requires:[]}]};
 const q={actorId:"a",source:"fixture:quest",sourceRevision:"r1",attemptId:"q1",expectedRevision:1,evidence:JSON.stringify({kind:"complete",questId:d.id,attempt:1,definitionVersion:1,expectedAdventureRevision:0,expectedQuestRevision:1,expectedCompletionRevision:0,outcomeId:policy.defaultId,rewardRef:"fixture:reward",rewardRevision:"r1",policyVersion:1})};
 const p={scope,request:q,quoteId:"fixture:offer",pendingRevision:"p1",actionKind:"quest"};
 let raw;const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:{scope:full,revision:0,runs:[{definition:d,run:ready}],pendingTrade:null},items:0}),validateState:s=>!!JSON.parse(s).adventure,verifyReservation:()=>true,reservationClaim:()=>"fixture:reserve",verifyPending:()=>true,verifyRuns:()=>true,verifyAction:()=>true,lifecycleClaim:()=>"fixture:completion",readOutcomePolicy:()=>policy,verifyOutcomePolicy:()=>true,readCompletion:()=>({claimed:false,revision:0}),verifyCompletionState:()=>true,readReward:()=>({rewardRef:"fixture:reward",revision:"r1"}),verifyReward:()=>true,applyReward:s=>{const x=JSON.parse(s);return JSON.stringify({...x,items:x.items+1})},verifyRewardEffect:(a,b)=>JSON.parse(b).items===JSON.parse(a).items+1,verifyCompletionProposal:()=>true,plan:(r,s)=>r.source==="fixture:reserve"?planPendingReservation(r,s,p,host):r.source==="fixture:clear"?planQuestClear({raw,host,transition,request:r,rawState:s,ports}):planReservedQuest(r,s,host)};
 const ports={verifySnapshot:()=>true,verifyPending:()=>true,verifyReservationRow:()=>true,verifyRewardEffect:()=>true,verifyFinalDenial:()=>false,verifyClear:()=>true,clearClaim:()=>"fixture:clear",verifyClearanceRow:()=>true};
 raw=transition(undefined,{kind:"initialize"},host).next;const commit=r=>transition(raw,{kind:"commit",request:r},host);

 const reserve={actorId:"a",source:"fixture:reserve",sourceRevision:"r",attemptId:"r1",expectedRevision:0,evidence:"controlled"};
 let count=0,lose=true,allow=true;
 const controllerPorts={...ports,snapshot:async()=>raw,commit:async req=>{count++;const c=commit(req);if(c.next)raw=c.next;if(lose)throw Error("lost reply");return c.result;},prepareReservation:async()=>({pending:p,request:reserve}),verifyPrepared:()=>true,verifyExecution:()=>allow,prepareClear:async(p,result,s)=>({actorId:"a",source:"fixture:clear",sourceRevision:"r",attemptId:"c1",expectedRevision:s.revision,evidence:"controlled"}),verifyClearRequest:()=>true};

 class N{constructor(tag,d){this.ownerDocument=d;this.children=[];this.events={};this.attrs={};this.textContent="";}setAttribute(k,v){this.attrs[k]=v;}append(...ns){for(const n of ns){n.parent=this;this.children.push(n);}}replaceChildren(){this.children=[];}addEventListener(k,v){this.events[k]=v;}remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}}
 const doc={createElement:t=>new N(t,doc)},root=new N("root",doc);
 const controller=openQuestActionController({host,actorId:"a",transition,ports:controllerPorts});
 let tradeCalls=0,tradeRecover=0,common=true;
 const hub=mountCanonicalAdventureHub(root,{journal:{readJournal:()=>({ok:true,rows:[]}),onTrack:()=>{}},overview:()=>({ok:false}),commerce:{readOffers:()=>({ok:true,rows:[{offerId:"fixture:trade",label:"Trade"}]}),requestQuote:()=>({ok:true,quoteId:"fixture:q",totalUnits:1,currencyLabel:"test"}),submitTrade:async()=>{tradeCalls++;return {committed:true}},recoverTrade:async()=>{tradeRecover++;return {verified:true}}},readQuestOffers:()=>({ok:true,rows:[{actionId:"fixture:offer",revision:"r1",kind:"complete",label:"Complete quest"}]}),questController:controller,ownsQuestController:true,readCommonPending:()=>common?{ok:true,attempt:JSON.parse(JSON.parse(raw).state).adventure.pendingTrade}:{ok:false},onClose:()=>{}});
 const body=root.children[0].children[1];hub.select("quests");assert(body.children[0].children[0].children.length===0,"initial locked");
 await hub.refresh();let [offers,status,confirm,recover]=body.children[0].children;assert(offers.children.length===1,"verified initial offer");
 allow=false;offers.children[0].events.click();await confirm.events.click();assert(count===1&&offers.children.length===0,"actual reserved quest locks");
 hub.select("commerce");let commerce=body.children[0];assert(commerce.children[2].children.length===0,"commerce locked");await commerce.children[5].events.click();assert(tradeRecover===0&&tradeCalls===0,"wrong recovery denied");
 hub.select("quests");[offers,status,confirm,recover]=body.children[0].children;allow=true;await recover.events.click();assert(count===3&&JSON.parse(JSON.parse(raw).state).items===1,"actual controller recovered through UI");assert(offers.children.length===1,"quest UI unlocked");
 hub.select("commerce");assert(body.children[0].children[2].children.length===1,"commerce unlocked");
 common=false;await hub.refresh();assert(body.children[0].children[2].children.length===0,"common guard unavailable locks");
 assert(root.children[0].children[0].children.some(n=>n.textContent==="Refresh Adventure"),"explicit refresh control");
 common=true;await hub.refresh();assert(body.children[0].children[2].children.length===1,"refresh restores access");
 const ongoing=hub.refresh();assert(!(await hub.refresh()).ok,"concurrent refresh denied");await ongoing;
 hub.dispose();assert(root.children.length===0,"hub disposed");assert(!controller.readPending().ok,"owned controller disposed");assert(!(await hub.refresh()).ok,"disposed refresh denied");
}
