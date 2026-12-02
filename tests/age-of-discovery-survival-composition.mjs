// Actual original Survival reducer, GI2 settlement, and Adventure routing. Inject pinned owner modules; inventory and authorization controlled, not live acquisition.
export function tests(m,assert){
 const {createSurvivalState,validSurvivalState,starterDescriptor,planConsumption,createSurvivalItemPlan,gameplayTransition,activityContractCatalog,startQuest,readSurvivalContractReceipt,routeAdventureReceipt}=m;
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a",full={...scope,actorId};
 const item="artifice:consumable:trail-ration",descriptor=starterDescriptor(item),d=activityContractCatalog()[0],run=startQuest(d,full,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const initial={survival:{...createSurvivalState("session"),food:10000},inventory:{revision:"i0",units:4},adventure:{runs:[{definition:d,run}]},other:9};
 let authorized=true,corrupt=false;
 const readState=raw=>{const x=JSON.parse(raw);return {survival:x.survival,inventoryRevision:x.inventory.revision,units:x.inventory.units}};
 const plan=createSurvivalItemPlan({scope,readState,planConsumption,validSurvivalState,resolveAttempt:(q,raw)=>{const before=readState(raw),action={...scope,actorId,sessionId:"session",attemptId:q.attemptId,sourceId:item,sourceRevision:q.sourceRevision,expectedRevision:before.survival.revision};return {generation:scope.generation,inventoryRevision:before.inventoryRevision,claim:"fixture:consume:"+q.attemptId,action,descriptor,host:{...action,active:true,visible:true,creative:false,environmentKnown:true,cancelled:false,interrupted:false,replayStatus:"unused",ownerDecision:authorized?"eligible":"denied",activeMs:1000,cooldownMs:0,lastCommitActiveMs:null,descriptorRevision:descriptor.revision,availableUnits:before.units}}},applyItemConsumption:(raw,x)=>{const st=JSON.parse(raw);return JSON.stringify({...st,survival:x.nextSurvival,inventory:{revision:"i"+x.nextSurvival.revision,units:st.inventory.units-(corrupt?0:x.units)}})}});
 const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify(initial),validateState:s=>{try{return validSurvivalState(JSON.parse(s).survival)}catch{return false}},plan};
 let raw=gameplayTransition(undefined,{kind:"initialize"},host).next;
 const request=(i)=>({actorId,source:item,sourceRevision:"r1",attemptId:"c"+i,expectedRevision:i,evidence:"controlled"});
 const commit=q=>gameplayTransition(raw,{kind:"commit",request:q},host);
 assert(descriptor.food===25000,"actual descriptor");
 authorized=false;assert(!commit(request(0)).next,"owner denied");authorized=true;
 corrupt=true;assert(!commit(request(0)).next,"incorrect inventory debit");corrupt=false;
 const read=(rev)=>readSurvivalContractReceipt({raw,host,actorId,revision:rev,transition:gameplayTransition,verifySnapshot:s=>s.raw===raw,verifyConsumption:(e,o)=>e.request.source===item&&o.descriptorRevision===descriptor.revision&&o.delta.food===25000});
 assert(!read(1).ok,"precommit");
 let runs=initial.adventure.runs,claims=[];
 for(let i=0;i<3;i++){const c=commit(request(i));assert(c.result.ok,"actual survival settlement");raw=c.next;const p=read(i+1);assert(p.ok&&p.receipt.semanticId===c.result.receipt.claim,"exact outcome");const route=routeAdventureReceipt(full,p.receipt,runs,{verifyReceipt:r=>r===p.receipt,readSemanticClaim:x=>({known:claims.includes(x.semanticId),revision:i}),verifyClaimState:()=>true,verifyRun:()=>true});assert(route.ok,"quest route");runs=[{definition:d,run:route.plan.updates[0].nextQuest}];claims.push(p.receipt.semanticId);}
 const after=JSON.parse(JSON.parse(raw).state);assert(after.survival.food===85000&&after.inventory.units===1,"three real reducer deltas");assert(runs[0].run.status==="ready","three consumption quest");assert(after.adventure.runs[0].run.status==="active"&&after.other===9,"no implicit adventure mutation");assert(commit(request(0)).result.replayed===true,"exact replay");assert(!read(4).ok,"missing receipt");
}
