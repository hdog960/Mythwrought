// Actual original generated dungeon + latest UNI defeat settlement + Adventure routing.
// Inject exact owner modules; downed owner observations controlled, not live gameplay.
export function tests(m,assert){
 const {candidateForRegion,buildGraph,graphStateBinding,buildDungeonGeometry,furnishDungeon,compileDefeatProgression,compileEncounters,gameplayTransition,createDungeonDefeatSettlement,dungeonContractCatalog,readDungeonContractReceipt,startQuest,routeAdventureReceipt}=m;
 const c=candidateForRegion(-4,-3,2),g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),binding=graphStateBinding(g,{profile:"adventure-fixture",sourceVersion:"fd-v5"});
 const progression=compileDefeatProgression(g,b,f,binding),encounters=compileEncounters(g,b,f,binding),boss=progression.rows.find(r=>r.kind==="boss");
 assert(!!boss,"compiled boss");
 const dungeon={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(k=>[k,[]])),discovered:g.rooms.map(q=>q.id),openDoors:f.gates.map(q=>q.id)};
 const scope={worldId:"world",profileId:"profile",generation:"g"},actorId="player",full={...scope,actorId};
 const def=dungeonContractCatalog()[0],run=startQuest(def,full,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const adventure={scope:full,cursor:0,revision:0,claims:[],runs:[{definition:def,run}]};
 const settlement=createDungeonDefeatSettlement({scope,progression,encounters,resolveDefeat:q=>({...scope,actorId,attemptId:q.attemptId,sourceRevision:q.sourceRevision,authorized:true,active:true,creative:false,tick:100,encounterId:boss.id,actors:boss.actorIds.map(id=>({id,encounter:true,state:"downed",health:0}))})});
 const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({dungeon,adventure}),validateState:s=>{try{return !!JSON.parse(s).dungeon&&!!JSON.parse(s).adventure}catch{return false}},plan:settlement.plan};
 const init=gameplayTransition(undefined,{kind:"initialize"},host);assert(init.result.ok,"init");
 const q={actorId,source:"fd:defeat",sourceRevision:"r1",attemptId:"boss1",expectedRevision:0,evidence:"controlled"};
 const result=gameplayTransition(init.next,{kind:"commit",request:q},host);assert(result.result.ok,"actual compiled settlement");
 const raw=result.next;
 const read=(revision=1,bytes=raw)=>readDungeonContractReceipt({raw:bytes,host,actorId,revision,transition:gameplayTransition,settlement,progression,verifySnapshot:s=>s.raw===bytes});
 const receipt=read();assert(receipt.ok,"actual compiled recovery");assert(receipt.receipt.semanticId===result.result.receipt.claim,"original semantic claim");assert(!read(1,init.next).ok,"no precommit credit");
 const p=routeAdventureReceipt(full,receipt.receipt,adventure.runs,{verifyReceipt:r=>r===receipt.receipt,readSemanticClaim:()=>({known:false,revision:0}),verifyClaimState:()=>true,verifyRun:()=>true});
 assert(p.ok,"actual receipt route");assert(p.plan.updates[0].nextQuest.status==="ready","boss contract ready");assert(p.plan.claim.semanticId===receipt.receipt.semanticId,"one semantic claim");
 assert(gameplayTransition(raw,{kind:"commit",request:q},host).result.replayed===true,"exact replay");
 assert(!gameplayTransition(raw,{kind:"commit",request:{...q,attemptId:"boss2",expectedRevision:1}},host).result.ok,"semantic duplicate");
 const corrupt=JSON.parse(raw);const o=JSON.parse(corrupt.receipts[0].outcome);o.receipt.actorIds=["wrong"];corrupt.receipts[0].outcome=JSON.stringify(o);assert(!read(1,JSON.stringify(corrupt)).ok,"corrupt roster");
 assert(JSON.parse(JSON.parse(raw).state).adventure.runs[0].run.status==="active","no implicit persistence");
 return {boss:boss.id,actors:boss.actorIds.length};
}
