// GH5 action proposals only. Existing owner must atomically settle seeds,
// plot state, harvest items and renewal; no local inventory or save ledger.
const id=v=>typeof v==='string'&&v.length>0&&v.length<=160&&/^[A-Za-z0-9:._/-]+$/.test(v);
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const fail=reason=>Object.freeze({ok:false,reason});
const scopes=['world','profile','plot','actor'];
export function requestCropAction(observation,action){
 const o=observation,a=action;
 if(!o||!a||!scopes.every(k=>id(o[k])&&a[k]===o[k])||!id(a.attempt)||
    !nat(o.revision)||a.expectedRevision!==o.revision||
    !['plant','harvest','renew'].includes(a.kind))return fail('invalid-or-stale');
 if(o.authorized!==true||o.resident!==true||o.reachable!==true||o.protected!==false||o.creative!==false)
    return fail('denied');
 if(!id(o.crop)||o.descriptorApproved!==true)return fail('crop-unapproved');
 if(a.kind==='plant'){
   if(o.stage!=='empty'||o.soilEligible!==true||o.seedEligible!==true||!id(o.seedItem))
      return fail('cannot-plant');
 }else if(a.kind==='harvest'){
   if(o.stage!=='mature'||o.outputEligible!==true||!id(o.outputItem))return fail('cannot-harvest');
 }else{
   if(o.stage!=='depleted'||o.renewable!==true||o.renewalReady!==true||
      o.soilEligible!==true||o.environmentKnown!==true||o.moistureEligible!==true||o.lightEligible!==true)
      return fail('cannot-renew');
 }
 const intent={world:o.world,profile:o.profile,plot:o.plot,actor:o.actor,attempt:a.attempt,crop:o.crop,
    kind:a.kind,expectedRevision:o.revision,expectedStage:o.stage};
 if(a.kind==='plant')intent.seedItem=o.seedItem;
 if(a.kind==='harvest')intent.outputItem=o.outputItem;
 // No quantities, committed result, advancement or item effects are authored here.
 return Object.freeze({ok:true,reviewOnly:true,durable:false,request:Object.freeze(intent)});
}
