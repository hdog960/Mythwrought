// AD1 isolated quest-owned transitions. No storage, rewards or world mutation. Trusted owner callbacks and atomic mounting are not yet bound.
function requireQuest(ok,message){if(!ok)throw new Error(message)}

function validToken(v){return typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v)}

function sameScope(a,b){return !!a&&!!b&&["worldId","profileId","generation","actorId"].every(k=>validToken(a[k])&&a[k]===b[k])}

export function validateQuest(def){
 requireQuest(def&&/^discovery:quest:[a-z][a-z0-9-]{0,63}$/.test(def.id)&&Number.isSafeInteger(def.version)&&def.version>0&&typeof def.repeatable==="boolean","invalid quest");
 requireQuest(Array.isArray(def.stages)&&def.stages.length>=1&&def.stages.length<=16,"invalid stages");
 requireQuest(Array.isArray(def.prerequisites)&&def.prerequisites.length<=32&&new Set(def.prerequisites).size===def.prerequisites.length&&def.prerequisites.every(k=>/^discovery:quest:[a-z][a-z0-9-]{0,63}$/.test(k)&&k!==def.id),"invalid prerequisites");
 const ids=new Set();
 for(const stage of def.stages){
  requireQuest(Array.isArray(stage)&&stage.length>=1&&stage.length<=16&&stage.some(o=>o?.optional===false),"invalid stage");
  for(const o of stage){
   requireQuest(o&&/^discovery:objective:[a-z][a-z0-9-]{0,63}$/.test(o.id)&&!ids.has(o.id)&&validToken(o.kind)&&validToken(o.sourceRef)&&typeof o.optional==="boolean"&&Number.isSafeInteger(o.target)&&o.target>=1&&o.target<=100000,"invalid objective");
   ids.add(o.id);
  }
 }
 return true;
}

export function startQuest(def,scope,attempt,history,verifyHistory){
 validateQuest(def);
 requireQuest(sameScope(scope,scope)&&Number.isSafeInteger(attempt)&&attempt>=1,"invalid scope or attempt");
 requireQuest(typeof verifyHistory==="function"&&verifyHistory(history,scope,def.id,attempt)===true&&Array.isArray(history?.completed)&&Number.isSafeInteger(history.acceptedAfterRevision)&&history.acceptedAfterRevision>=0,"unverified history");
 requireQuest(def.prerequisites.every(k=>history.completed.includes(k)),"missing prerequisite");
 requireQuest(def.repeatable||!history.completed.includes(def.id),"unique quest already completed");
 return {version:1,questId:def.id,definitionVersion:def.version,scope:{worldId:scope.worldId,profileId:scope.profileId,generation:scope.generation,actorId:scope.actorId},attempt,status:"active",stage:0,counts:Object.fromEntries(def.stages.flat().map(o=>[o.id,0])),lastRevision:history.acceptedAfterRevision,seen:[]};
}

function checkRun(def,run){
 validateQuest(def);
 requireQuest(run&&run.version===1&&run.questId===def.id&&run.definitionVersion===def.version&&sameScope(run.scope,run.scope)&&Number.isSafeInteger(run.attempt)&&run.attempt>0&&["active","ready","completed","abandoned"].includes(run.status),"invalid run");
 requireQuest(Number.isSafeInteger(run.stage)&&run.stage>=0&&run.stage<def.stages.length&&Number.isSafeInteger(run.lastRevision)&&run.lastRevision>=0&&Array.isArray(run.seen)&&run.seen.length<=2048&&run.seen.every(validToken)&&new Set(run.seen).size===run.seen.length,"invalid cursor");
 const all=def.stages.flat();
 requireQuest(run.counts&&Object.keys(run.counts).length===all.length&&all.every(o=>Object.hasOwn(run.counts,o.id)&&Number.isSafeInteger(run.counts[o.id])&&run.counts[o.id]>=0&&run.counts[o.id]<=o.target),"invalid counts");
 for(let i=0;i<run.stage;i++)requireQuest(def.stages[i].every(o=>o.optional||run.counts[o.id]===o.target),"invalid prior stage");
 for(let i=run.stage+1;i<def.stages.length;i++)requireQuest(def.stages[i].every(o=>run.counts[o.id]===0),"invalid future stage");
 const met=def.stages[run.stage].every(o=>o.optional||run.counts[o.id]===o.target);
 requireQuest(run.status==="abandoned"||(run.status==="active"?!met:met&&run.stage===def.stages.length-1),"invalid stage state");
}

export function applyQuestReceipt(def,run,event,verifyEvent){
 checkRun(def,run);
 if(run.status!=="active")return {ok:false,reason:"inactive",run};
 if(!event||!sameScope(run.scope,event.scope)||!validToken(event.id)||!validToken(event.kind)||!validToken(event.sourceRef)||!Number.isSafeInteger(event.revision)||event.revision<1||!Number.isSafeInteger(event.quantity)||event.quantity<1||event.quantity>100000||typeof verifyEvent!=="function"||verifyEvent(event,run.scope)!==true)return {ok:false,reason:"unverified-event",run};
 if(event.revision<=run.lastRevision||run.seen.includes(event.id))return {ok:false,reason:"replay-or-stale",run};
 if(run.seen.length===2048)return {ok:false,reason:"event-capacity",run};
 const matches=def.stages[run.stage].filter(o=>o.kind===event.kind&&o.sourceRef===event.sourceRef&&run.counts[o.id]<o.target);
 if(!matches.length)return {ok:false,reason:"no-objective-match",run};
 const counts={...run.counts};
 for(const o of matches)counts[o.id]=Math.min(o.target,counts[o.id]+event.quantity);
 const met=def.stages[run.stage].every(o=>o.optional||counts[o.id]===o.target);
 const last=run.stage===def.stages.length-1;
 const next={...run,counts,seen:[...run.seen,event.id],lastRevision:event.revision,stage:met&&!last?run.stage+1:run.stage,status:met&&last?"ready":"active"};
 return {ok:true,run:next};
}

export function questCompletionPlan(def,run){
 checkRun(def,run);
 requireQuest(run.status==="ready","quest not ready");
 return {questId:run.questId,definitionVersion:run.definitionVersion,attempt:run.attempt,scope:{...run.scope},objectiveCounts:{...run.counts}};
}

export function confirmQuestCompletion(def,run,receipt,verifySettlement){
 const plan=questCompletionPlan(def,run);
 if(!receipt||!validToken(receipt.claim)||typeof verifySettlement!=="function"||verifySettlement(receipt,plan)!==true)return {ok:false,reason:"unverified-settlement",run};
 return {ok:true,run:{...run,status:"completed",completionClaim:receipt.claim}};
}

export function abandonQuest(def,run){
 checkRun(def,run);
 requireQuest(run.status==="active"||run.status==="ready","quest not abandonable");
 return {...run,status:"abandoned"};
}

// Read-only validation for the canonical Adventure aggregate consumer.
export function validateQuestRun(def,run){checkRun(def,run);return true;}
