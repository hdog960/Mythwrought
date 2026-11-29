import {dungeonContractCatalog,readDungeonContractReceipt} from '../src/age-of-discovery/dungeon-contracts.mjs';
export function tests(transition,createDungeonDefeatSettlement,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a";
 // Controlled original-reflector interface, not a generated dungeon or live actor.
 const row={id:"fixture:boss",kind:"boss",actorIds:["fixture:boss-actor"]};
 const progression={rows:[row],operationId:id=>"fixture:operation:"+id,reflect:(state,id,rec,verify)=>verify(rec)&&!state.defeatedBosses.includes(id)?{changed:true,state:{...state,defeatedBosses:[id]}}:{changed:false},restore:(state,read,verify)=>({...state,defeatedBosses:state.defeatedBosses.filter(id=>{const r=read("fixture:operation:"+id);return r&&verify(r);})})};
 const settlement=createDungeonDefeatSettlement({scope,progression,resolveDefeat:q=>({...scope,actorId,authorized:true,active:true,creative:false,attemptId:q.attemptId,sourceRevision:q.sourceRevision,tick:1,encounterId:row.id,actors:row.actorIds.map(id=>({id,encounter:true,state:"downed",health:0}))})});
 const host={scope,readContext:()=>({...scope,actorId,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({dungeon:{defeatedBosses:[],discovered:[]}}),validateState:s=>!!JSON.parse(s).dungeon,plan:settlement.plan};
 const init=transition(undefined,{kind:"initialize"},host);
 const q={actorId,source:"fd:defeat",sourceRevision:"r1",attemptId:"a1",expectedRevision:0,evidence:"controlled"};
 const c=transition(init.next,{kind:"commit",request:q},host);
 assert(c.result.ok,"actual settlement commit");
 const read=(raw=c.next,rev=1,verifySnapshot=()=>true)=>readDungeonContractReceipt({raw,host,actorId,revision:rev,transition,settlement,progression,verifySnapshot});
 const p=read();assert(p.ok,"actual recover");assert(p.receipt.semanticId===c.result.receipt.claim,"exact claim");assert(p.receipt.id==="gi2:1","exact revision");assert(!read(init.next).ok,"uncommitted");assert(!read(c.next,2).ok,"future");assert(!read(c.next,1,()=>false).ok,"snapshot denied");
 const broken=JSON.parse(c.next),o=JSON.parse(broken.receipts[0].outcome);o.receipt.status="rejected";broken.receipts[0].outcome=JSON.stringify(o);assert(!read(JSON.stringify(broken)).ok,"corrupt receipt");
 assert(dungeonContractCatalog()[0].stages[0][0].sourceRef==="discovery:source:dungeon-boss","definition mapping");
}
