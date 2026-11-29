// AD1–AD3: one semantic claim and all matching quest updates must be committed together by GI2; controlled source adapters are not receipts. No second quest engine.
import {validateQuest,applyQuestReceipt} from './quest-engine.mjs';
import {selectQuestOutcome} from './adventure-policies.mjs';
export function regionalQuestCatalog(){
 const make=(slug,name,kind,source,target,repeatable)=>({id:"discovery:quest:"+slug,version:1,name,repeatable,prerequisites:[],stages:[[{id:"discovery:objective:"+slug,kind,sourceRef:source,target,optional:false}]]});
 return [
 make("five-horizons","Five Horizons","biome-discovered","discovery:source:v6-surface-biome",5,false),
 make("stones-of-history","Stones of History","landmark-discovered","discovery:source:legacy-voxel-landmark",3,true),
 make("angler-contract","Angler's Contract","harvest-settled","discovery:source:fishing",3,true),
 make("forager-contract","Forager's Contract","harvest-settled","discovery:source:foraging",3,true),
 make("excavator-contract","Excavator's Contract","harvest-settled","discovery:source:excavation",2,true),
 make("wildlife-contract","Wildlife Contract","hunt-settled","discovery:source:natural-wildlife",3,true)];
}

export function routeAdventureReceipt(scope,receipt,runs,host){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>token(a[k])&&a[k]===b[k]);
 if(!same(scope,receipt?.scope)||!token(receipt.id)||!token(receipt.sourceRevision)||!token(receipt.semanticId)||!Number.isSafeInteger(receipt.revision)||receipt.revision<1||receipt.committed!==true||receipt.reviewOnly!==false||host.verifyReceipt(receipt)!==true||!Array.isArray(runs)||runs.length>32)return fail("unverified-receipt-or-runs");
 const mappings={
 "natural-cave-observed":["legacy-natural-cave","natural-cave-discovered"],
 "biome-observed":["v6-surface-biome","biome-discovered"],
 "landmark-observed":["legacy-voxel-landmark","landmark-discovered"],
 "harvest-settled":[["fishing","foraging","excavation"],"harvest-settled"],
 "hunt-settled":["natural-wildlife","hunt-settled"],
 "dungeon-boss-settled":["dungeon-boss","dungeon-boss-settled"],
 "dungeon-room-observed":["dungeon-room","dungeon-room-discovered"],
 "island-observed":["veilreach-island","island-discovered"],
 "creature-observed":["original-creature","creature-discovered"],
 "monument-observed":["dungeon-monument","monument-discovered"],
 "survival-consumption-settled":["survival-consumption","survival-consumption-settled"]};
 if(!Object.hasOwn(mappings,receipt.kind))return fail("unknown-source");
 const [allowed,kind]=mappings[receipt.kind];
 if(!(Array.isArray(allowed)?allowed.includes(receipt.sourceType):allowed===receipt.sourceType))return fail("wrong-source");
 if(receipt.kind==="biome-observed"&&!["plains","mountain","desert","snow","enchanted"].some(b=>receipt.semanticId==="biome:"+b))return fail("unknown-biome");
 const claim={scope:{...scope},sourceType:receipt.sourceType,semanticId:receipt.semanticId};
 const prior=host.readSemanticClaim(claim);
 if(!prior||prior.known!==false||!Number.isSafeInteger(prior.revision)||prior.revision<0||host.verifyClaimState(claim,prior)!==true)return fail("known-or-unverified-claim");
 const keys=new Set(),updates=[];
 const event={id:receipt.id,revision:receipt.revision,scope:{...scope},kind,sourceRef:"discovery:source:"+receipt.sourceType,quantity:1};
 for(const row of runs){
 const {definition,run}=row;
 validateQuest(definition);
 const key=JSON.stringify([definition.id,run?.attempt]);
 if(keys.has(key)||!same(scope,run?.scope)||run.questId!==definition.id||run.definitionVersion!==definition.version||host.verifyRun(row,scope)!==true)return fail("unverified-or-duplicate-run");
 keys.add(key);
 if(run.status!=="active")continue;
 const result=applyQuestReceipt(definition,run,event,e=>e===event);
 if(result.ok)updates.push({questId:run.questId,attempt:run.attempt,expectedRevision:run.lastRevision,nextQuest:result.run});
 else if(!["no-objective-match","replay-or-stale"].includes(result.reason))return fail(result.reason);
 }
 return {ok:true,plan:{claim,expectedClaimRevision:prior.revision,receiptId:receipt.id,receiptRevision:receipt.revision,updates}};
 }catch{return fail("unavailable");}
}

export function planOutcomeSettlement(def,run,policy,selected,host){
 const fail=reason=>({ok:false,reason});
 try{
 const p=selectQuestOutcome(def,run,policy,selected,(v,plan)=>host.verifyOutcomePolicy(v,plan)===true);
 if(!p.ok)return p;
 const plan=p.plan, claimKey={scope:plan.scope,questId:plan.questId,attempt:plan.attempt};
 const state=host.readCompletion(claimKey);
 if(!state||state.claimed!==false||!Number.isSafeInteger(state.revision)||state.revision<0||host.verifyCompletionState(claimKey,state)!==true)return fail("already-claimed-or-unverified");
 const reward=host.readReward(plan);
 if(!reward||host.verifyReward(reward,plan)!==true||typeof reward.rewardRef!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(reward.rewardRef)||typeof reward.revision!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(reward.revision))return fail("unapproved-reward");
 return {ok:true,plan:{...plan,claimKey,expectedCompletionRevision:state.revision,expectedQuestRevision:run.lastRevision,rewardRef:reward.rewardRef,rewardRevision:reward.revision}};
 }catch{return fail("unavailable");}
}
