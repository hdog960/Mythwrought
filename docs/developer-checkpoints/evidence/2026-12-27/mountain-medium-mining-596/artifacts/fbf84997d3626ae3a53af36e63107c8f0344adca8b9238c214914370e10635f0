import {petShopSources} from '../civilization/original-pet-shops.mjs';
import {applyPrivateInventoryDelta,readPrivateInventory,replacePrivateInventory} from './private-inventory-ports.mjs';
import {livestockFeedItem,rimecroftFeedPolicy,rimecroftFeedWorkplace,regionalLivestockFeedBarns} from '../civilization/rimecroft-feed-stock.mjs';

export const livestockFeedSource='livestock:feed-v1';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const scopeKeys=['worldId','profileId','generation'];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const scoped=(scope)=>scopeKeys.map(k=>scope[k]);

export function readLivestockFeedIntent(request,scope){
  try {
    if(request?.source!==livestockFeedSource||!id(request.actorId)||!id(request.attemptId)||
       !id(request.sourceRevision)||!scopeKeys.every(k=>id(scope?.[k])))return null;
    const [scopeKey,animalId]=JSON.parse(request.evidence);
    if(!same(scoped(scope),scopeKey)||!id(animalId)||request.evidence!==JSON.stringify([scopeKey,animalId]))return null;
    return Object.freeze({animalId,actorId:request.actorId,attemptId:request.attemptId,
      sourceRevision:request.sourceRevision,scope:scopeKey});
  }catch{return null;}
}

// Compose under the real inventory journal. The owner guard must verify the
// persisted single pending intent, exact creature, slot and reach at commit.
export function planLivestockFeedDebit(request,raw,scope,verifyPending){
  const intent=readLivestockFeedIntent(request,scope);
  if(!intent||verifyPending(intent)!==true)return null;
  const inventory=readPrivateInventory(raw,request.actorId);
  if(!inventory)return null;
  const next=applyPrivateInventoryDelta(inventory,{itemId:livestockFeedItem.id,playerItemDelta:-1});
  if(!next)return null;
  const state=replacePrivateInventory(raw,request.actorId,next);
  return state&&{claim:'feed:'+request.attemptId,state,
    outcome:JSON.stringify({intent,itemId:livestockFeedItem.id,units:1,inventoryRevision:next.revision})};
}

// Only trusted journal recover(request) can supply the receipt. Roster port
// performs one compare-and-write of nourishment and the receipt marker,
// holding the world/revision lease. A refused write keeps the intent pending.
export async function reconcileLivestockFeed({request,scope,journal,roster}){
  const intent=readLivestockFeedIntent(request,scope);
  if(!intent)return 'foreign-intent';
  const recovered=await journal.recover(request);
  if(!recovered?.ok)return recovered?.reason==='not-committed'?'not-debited':'pending-journal';
  const receipt=recovered.receipt;
  if(!same(receipt?.request,request)||receipt.claim!=='feed:'+request.attemptId||
     !Number.isSafeInteger(receipt.revision)||receipt.revision!==request.expectedRevision+1)return 'foreign-receipt';
  let output;
  try{output=JSON.parse(receipt.outcome);}catch{return 'foreign-receipt';}
  if(!same(output?.intent,intent)||output.itemId!==livestockFeedItem.id||output.units!==1||
     !Number.isSafeInteger(output.inventoryRevision)||output.inventoryRevision<1)return 'foreign-receipt';
  const result=await roster.applyVerifiedFeed(Object.freeze({intent,receiptRevision:receipt.revision}));
  return result==='applied'||result==='already-applied'?result:'pending-roster';
}

export function validRimecroftFeedBinding(scope,settlement,terms){
  return typeof settlement==='string'&&/^civ:surface-v1:-?[0-9]+:-?[0-9]+:-?[0-9]+$/.test(settlement)&&
    scope?.worldId==='world:'+settlement.split(':')[2]+':'+settlement&&
    scope.profileId==='mythwrought-world-ascension-v120'&&scope.generation==='combined-civ-placement-v1'&&
    terms?.itemId===livestockFeedItem.id&&(
      (terms.merchantId===rimecroftFeedWorkplace.canonicalId&&terms.placementVersion===rimecroftFeedWorkplace.sourceVersion&&
       terms.stockPolicyRevision===rimecroftFeedPolicy&&terms.catalogRevision==='civ:rimecroft:feed-wares-v1'&&terms.valuationRevision==='adventure:ad5:rimecroft-feed-v1')||
      [...regionalLivestockFeedBarns,...petShopSources].some(w=>terms.merchantId===w.canonicalId&&terms.placementVersion===w.sourceVersion&&
        terms.stockPolicyRevision===w.stockPolicyRevision&&terms.catalogRevision==='civ:'+w.key+':wares-v1'&&terms.valuationRevision==='adventure:ad5:'+w.key+'-v1'));
}

// Cold merchant replay checks only the transaction it owns: exact stock
// registration, item, revision and one debit. The animal side reopens its
// separately leased roster and validates the durable feed marker there.
export function replayRimecroftFeedInventory({scope,settlement,terms,inventory,receipt,actorId}){
  const request=receipt?.request;
  if(!validRimecroftFeedBinding(scope,settlement,terms)||request?.actorId!==actorId||
     receipt.revision!==request.expectedRevision+1||!readLivestockFeedIntent(request,scope))return null;
  const plan=planLivestockFeedDebit(request,JSON.stringify({inventory}),scope,()=>true);
  return plan&&receipt.claim===plan.claim&&receipt.outcome===plan.outcome?JSON.parse(plan.state).inventory:null;
}
