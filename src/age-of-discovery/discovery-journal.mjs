// AD2/AD4 legacy-cave quest definitions, pure atomic proposals and journal projection. No source receipt issuance, persistence or reward grant.
import {validateQuest,applyQuestReceipt} from './quest-engine.mjs';
export function discoveryCatalog(){
 const make=(slug,name,description,repeatable,prerequisites,target)=>({id:"discovery:quest:"+slug,version:1,name,description,repeatable,prerequisites,stages:[[{id:"discovery:objective:"+slug+"-caves",kind:"natural-cave-discovered",sourceRef:"discovery:source:legacy-natural-cave",target,optional:false,description:target===1?"Reach a previously undiscovered natural cave.":"Discover three distinct previously undiscovered natural caves."}]]});
 return [make("first-descent","First Descent","Follow the natural passages beneath the surface.",false,[],1),make("cave-surveyor","Cave Surveyor","Seek new passages beyond those already recorded in your journal.",true,["discovery:quest:first-descent"],3)];
}

export function planDiscoveryProgress(def,run,receipt,host){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>token(a[k])&&a[k]===b[k]);
 if(!receipt||!token(receipt.id)||!token(receipt.locationId)||!token(receipt.sourceRevision)||receipt.kind!=="natural-cave-observed"||receipt.sourceType!=="legacy-natural-cave"||!same(run.scope,receipt.scope)||!Number.isSafeInteger(receipt.revision)||receipt.revision<1||host.verifyObservationReceipt(receipt)!==true)return fail("unverified-observation");
 const location={scope:{...run.scope},sourceType:receipt.sourceType,locationId:receipt.locationId};
 const prior=host.readDiscovery(location);
 if(!prior||prior.known!==false||!Number.isSafeInteger(prior.revision)||prior.revision<0||host.verifyDiscoveryState(location,prior)!==true)return fail("known-or-unverified-location");
 const event={id:receipt.id,revision:receipt.revision,scope:{...run.scope},kind:"natural-cave-discovered",sourceRef:"discovery:source:legacy-natural-cave",quantity:1};
 const progress=applyQuestReceipt(def,run,event,e=>e===event);
 if(!progress.ok)return fail(progress.reason);
 return {ok:true,plan:{location,expectedDiscoveryRevision:prior.revision,observationReceiptId:receipt.id,observationSourceRevision:receipt.sourceRevision,expectedQuestRevision:run.lastRevision,expectedQuestAttempt:run.attempt,nextQuest:progress.run}};
 }catch{return fail("unavailable");}
}

export function buildAdventureJournal(scope,entries,verifyEntry,filter="all"){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 if(!scope||!["worldId","profileId","generation","actorId"].every(k=>token(scope[k]))||!Array.isArray(entries)||entries.length>256||!["all","active","completed","ready","abandoned"].includes(filter)||typeof verifyEntry!=="function")return fail("invalid-journal");
 const rows=[],seen=new Set();
 for(const entry of entries){
 const {definition:d,run:r}=entry;
 validateQuest(d);
 const key=JSON.stringify([d.id,r?.attempt]);
 if(!r||seen.has(key)||verifyEntry(entry,scope)!==true||!["worldId","profileId","generation","actorId"].every(k=>r.scope?.[k]===scope[k])||r.questId!==d.id||r.definitionVersion!==d.version||!Number.isSafeInteger(r.attempt)||r.attempt<1||!Number.isSafeInteger(r.stage)||r.stage<0||r.stage>=d.stages.length||!["active","ready","completed","abandoned"].includes(r.status))return fail("unverified-entry");
 seen.add(key);
 const objectives=d.stages.flatMap((stage,i)=>stage.map(o=>({id:o.id,description:o.description??o.id,optional:o.optional,stage:i,target:o.target,progress:r.counts?.[o.id]})));
 if(objectives.some(o=>!Number.isSafeInteger(o.progress)||o.progress<0||o.progress>o.target))return fail("invalid-progress");
 if(filter==="all"||filter===r.status)rows.push({questId:d.id,attempt:r.attempt,title:d.name??d.id,description:d.description??"",status:r.status,stage:r.stage,objectives:objectives.filter(o=>o.stage<=r.stage),rewardPreview:"Unverified rewards unavailable",mapGuidance:null});
 }
 return {ok:true,rows};
 }catch{return fail("unavailable");}
}
