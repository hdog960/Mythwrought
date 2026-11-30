// Candidate contracts grounded in original owner sources. Tracking/crafting remain unbound until committed producer mappings exist; only survival consumption has a normalized receipt reader here.
export function activityContractCatalog(){
 const make=(slug,name,kind,source,target)=>({id:"discovery:quest:"+slug,version:1,name,repeatable:true,prerequisites:[],stages:[[{id:"discovery:objective:"+slug,kind,sourceRef:"discovery:source:"+source,target,optional:false}]]});
 return [make("trail-provisions","Trail Provisions","survival-consumption-settled","survival-consumption",3),make("trail-follower","Trail Follower","tracking-settled","wildlife-tracking",2),make("workshop-contract","Workshop Contract","craft-settled","artifice-crafting",3)];
}

export function readSurvivalContractReceipt({raw,host,actorId,revision,transition,verifySnapshot,verifyConsumption}){
 const fail=reason=>({ok:false,reason});
 try{
 const s=transition(raw,{kind:"snapshot"},host).result;
 if(!s.ok||s.raw!==raw||!Number.isSafeInteger(revision)||revision<1||revision>s.revision||verifySnapshot(s,host.scope,actorId)!==true)return fail("unverified-snapshot");
 const p=transition(raw,{kind:"receiptPage",actorId,afterRevision:revision-1,limit:1},host).result;
 const e=p.receipts?.[0];if(!p.ok||p.highWater!==s.revision||!e||e.revision!==revision||e.request.actorId!==actorId)return fail("missing-receipt");
 const o=JSON.parse(e.outcome),id=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 if(o.version!==1||o.kind!=="survival-item-consumption"||!/^artifice:consumable:[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(o.itemId)||o.itemId!==e.request.source||o.units!==1||o.sourceRevision!==e.request.sourceRevision||!id(o.sessionId)||!id(o.descriptorRevision)||!id(o.inventoryRevision)||!Number.isSafeInteger(o.survivalRevision)||o.survivalRevision<1||verifyConsumption(e,o,s)!==true)return fail("unverified-consumption");
 return {ok:true,receipt:{scope:{...host.scope,actorId},id:"gi2:"+revision,revision,sourceRevision:e.request.sourceRevision,semanticId:e.claim,kind:"survival-consumption-settled",sourceType:"survival-consumption",committed:true,reviewOnly:false}};
 }catch{return fail("unavailable");}
}

export function planConsumerAcknowledgment({raw,host,actorId,consumer,transition,verifySnapshot,verifyDurableState}){
 const fail=reason=>({ok:false,reason});
 try{
 const s=transition(raw,{kind:"snapshot"},host).result;
 if(!s.ok||s.raw!==raw||verifySnapshot(s,host.scope,actorId)!==true||!Array.isArray(host.receiptConsumers)||!host.receiptConsumers.includes(consumer))return fail("unverified-consumer");
 const state=JSON.parse(JSON.parse(raw).state).adventure;
 if(!state||!["worldId","profileId","generation","actorId"].every(k=>state.scope?.[k]===(k==="actorId"?actorId:host.scope[k]))||!Number.isSafeInteger(state.cursor)||state.cursor<1||state.cursor>s.revision)return fail("uncommitted-cursor");
 const proof=verifyDurableState(state,s,consumer);
 if(!proof||proof.approved!==true||typeof proof.witness!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(proof.witness))return fail("no-durable-witness");
 return {ok:true,ack:{consumer,through:state.cursor,witness:proof.witness,expectedRevision:s.revision}};
 }catch{return fail("unavailable");}
}
