import {validateQuest,startQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {routeAdventureReceipt} from '../src/age-of-discovery/quest-routing.mjs';
import {activityContractCatalog,readSurvivalContractReceipt,planConsumerAcknowledgment} from '../src/age-of-discovery/activity-contracts.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a",full={...scope,actorId};
 const catalog=activityContractCatalog();assert(catalog.length===3&&catalog.every(validateQuest),"candidate definitions");
 const def=catalog[0],run=startQuest(def,full,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const st={scope:full,cursor:0,revision:0,claims:[],runs:[{definition:def,run}]};
 const outcome={version:1,kind:"survival-item-consumption",itemId:"artifice:consumable:trail-ration",units:1,sessionId:"s",sourceRevision:"r1",descriptorRevision:"d1",survivalRevision:1,inventoryRevision:"i1"};
 const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:st}),validateState:s=>!!JSON.parse(s).adventure,receiptConsumers:["fixture-adventure"],verifyAcknowledgment:()=>true,plan:(q,s)=>({claim:"fixture:consumption",state:JSON.stringify({...JSON.parse(s),adventure:{...st,cursor:1}}),outcome:JSON.stringify(outcome)})};
 const init=transition(undefined,{kind:"initialize"},host),q={actorId,source:outcome.itemId,sourceRevision:"r1",attemptId:"a1",expectedRevision:0,evidence:"controlled"};
 const c=transition(init.next,{kind:"commit",request:q},host);assert(c.result.ok,"controlled commit");
 const args={raw:c.next,host,actorId,revision:1,transition,verifySnapshot:()=>true,verifyConsumption:()=>true};
 const p=readSurvivalContractReceipt(args);assert(p.ok,"exact consumption shape");assert(p.receipt.semanticId===c.result.receipt.claim,"claim");
 assert(!readSurvivalContractReceipt({...args,raw:init.next}).ok,"uncommitted");assert(!readSurvivalContractReceipt({...args,verifyConsumption:()=>false}).ok,"owner denied");
 const route=routeAdventureReceipt(full,p.receipt,[{definition:def,run}],{verifyReceipt:()=>true,readSemanticClaim:()=>({known:false,revision:0}),verifyClaimState:()=>true,verifyRun:()=>true});
 assert(route.ok&&route.plan.updates[0].nextQuest.counts[def.stages[0][0].id]===1,"survival route");
 const ackArgs={raw:c.next,host,actorId,consumer:"fixture-adventure",transition,verifySnapshot:()=>true,verifyDurableState:()=>({approved:true,witness:"fixture:witness"})};
 const ack=planConsumerAcknowledgment(ackArgs);assert(ack.ok&&ack.ack.through===1,"durable cursor candidate");
 assert(!planConsumerAcknowledgment({...ackArgs,raw:init.next}).ok,"no read cursor ack");assert(!planConsumerAcknowledgment({...ackArgs,verifyDurableState:()=>null}).ok,"no witness");assert(!planConsumerAcknowledgment({...ackArgs,consumer:"other"}).ok,"unknown consumer");
 const committed=transition(c.next,{kind:"acknowledge",ack:ack.ack},host);assert(committed.result.ok,"actual ack interface");assert(JSON.parse(committed.next).receipts.length===1,"retained history");
}
