// AD6 pending-bound composition of existing commerce reducer. Host provides actual inventory/wallet mutation and effect verification; no new store.
import {planCommerceSettlement} from './commerce-settlement.mjs';
export function planReservedTrade(request,rawState,host){
 try{
 const st=JSON.parse(rawState),p=st.adventure?.pendingTrade;
 if(!p||p.actionKind==="quest"||!p.request||!p.scope||JSON.stringify(p.request)!==JSON.stringify(request)||!["worldId","profileId","generation"].every(k=>p.scope[k]===host.scope[k]))return null;
 Object.freeze(p.scope);Object.freeze(p.request);Object.freeze(p);
 if(host.verifyPending(p,rawState)!==true)return null;
 const frame=host.readCommerceFrame(rawState,request,p),ev=host.resolveCommerceRequest(request,p);
 if(!frame||!ev||ev.attemptId!==request.attemptId||ev.expectedAggregateRevision!==request.expectedRevision||ev.scope?.actorId!==request.actorId||!["worldId","profileId","generation"].every(k=>ev.scope[k]===host.scope[k]))return null;
 const result=planCommerceSettlement(ev,frame,(q,f)=>host.verifyCommerce(q,f,request,p,rawState)===true);
 if(!result.ok)return null;
 const v=result.plan,immutable=Object.freeze({...v,scope:Object.freeze({...v.scope})});
 const next=host.applyCommerce(rawState,immutable);
 if(typeof next!=="string"||next===rawState||next.length>65536||host.validateState(next)!==true||JSON.stringify(JSON.parse(next).adventure?.pendingTrade)!==JSON.stringify(p)||host.verifyCommerceEffect(rawState,next,immutable)!==true)return null;
 const claim=host.tradeClaim(request,p,immutable);
 if(typeof claim!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(claim))return null;
 return {claim,state:next,outcome:JSON.stringify({kind:"adventure-trade",pendingRevision:p.pendingRevision,quoteId:p.quoteId,merchantId:v.merchantId,itemId:v.itemId,side:v.side,quantity:v.quantity,currencyRef:v.currencyRef,totalUnits:v.totalUnits})};
 }catch{return null;}
}
