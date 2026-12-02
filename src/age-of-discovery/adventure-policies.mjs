// Candidate policy reducers; outputs require atomic canonical host settlement. No stock store, merchant access, clock or reward authority.
import {questCompletionPlan} from './quest-engine.mjs';
export function planStockReplenishment(stock,policy,clock,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const id=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 if(!stock||!policy||!clock||typeof verify!=="function"||verify(stock,policy,clock)!==true)return fail("unverified-stock-policy-clock");
 if(!id(stock.merchantId)||!id(stock.itemId)||policy.merchantId!==stock.merchantId||policy.itemId!==stock.itemId||!id(policy.revision)||stock.policyRevision!==policy.revision||!int(stock.revision,0,Number.MAX_SAFE_INTEGER-1)||!int(policy.capacity,1,999)||!int(stock.quantity,0,policy.capacity)||!int(policy.batch,1,policy.capacity)||!int(policy.interval,1,Number.MAX_SAFE_INTEGER)||!int(stock.lastTick,0,Number.MAX_SAFE_INTEGER)||!int(clock.tick,stock.lastTick,Number.MAX_SAFE_INTEGER))return fail("invalid-stock");
 const elapsed=BigInt(clock.tick)-BigInt(stock.lastTick),interval=BigInt(policy.interval),periods=elapsed/interval;
 if(periods===0n)return fail("not-due");
 const possible=periods*BigInt(policy.batch),available=BigInt(policy.capacity-stock.quantity),added=Number(possible<available?possible:available);
 const lastTick=Number(BigInt(stock.lastTick)+periods*interval);
 return {ok:true,expectedRevision:stock.revision,policyRevision:policy.revision,added,next:{...stock,quantity:stock.quantity+added,lastTick,revision:stock.revision+1}};
 }catch{return fail("unavailable");}
}

export function selectQuestOutcome(def,run,policy,selected,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const plan=questCompletionPlan(def,run);
 const id=v=>typeof v==="string"&&/^discovery:outcome:[a-z][a-z0-9-]{0,63}$/.test(v);
 if(!policy||policy.questId!==def.id||policy.definitionVersion!==def.version||!Number.isSafeInteger(policy.version)||policy.version<1||!Array.isArray(policy.outcomes)||policy.outcomes.length<1||policy.outcomes.length>16||!id(policy.defaultId)||typeof verify!=="function"||verify(policy,plan)!==true)return fail("unverified-outcome-policy");
 const ids=new Set(),objectives=new Map(def.stages.flat().map(o=>[o.id,o]));
 for(const row of policy.outcomes){
 if(!row||!id(row.id)||ids.has(row.id)||!Array.isArray(row.requires)||row.requires.length>16||new Set(row.requires).size!==row.requires.length||row.requires.some(k=>objectives.get(k)?.optional!==true))return fail("invalid-outcome");
 ids.add(row.id);
 }
 const defaultRow=policy.outcomes.find(o=>o.id===policy.defaultId);
 if(!defaultRow||defaultRow.requires.length)return fail("invalid-default");
 const eligible=policy.outcomes.filter(o=>o.requires.every(k=>plan.objectiveCounts[k]===objectives.get(k).target)).map(o=>o.id);
 const choice=selected??policy.defaultId;
 if(!eligible.includes(choice))return fail("ineligible-outcome");
 return {ok:true,plan:{...plan,outcomeId:choice,outcomePolicyVersion:policy.version},eligible};
 }catch{return fail("unavailable");}
}
