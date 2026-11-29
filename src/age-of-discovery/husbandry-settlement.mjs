// Candidate composition of existing husbandry plans and canonical owner effects. No new roster, inventory or product identity.
import {planBreeding,planRenewableProduct} from './livestock-actions.mjs';
import {planBirthCompletion,planMaturation} from './offspring-lifecycle.mjs';
export function planHusbandrySettlement(request,rawState,host){
 try{
 const scope={...host.scope,actorId:request.actorId},intent=JSON.parse(request.evidence);
 if(!["breed","birth","mature","produce"].includes(intent.kind)||intent.attemptId!==request.attemptId||intent.expectedAggregateRevision!==request.expectedRevision||!["worldId","profileId","generation","actorId"].every(k=>intent.scope?.[k]===scope[k])||host.verifyHusbandryAction(request,rawState)!==true)return null;
 const frame=host.readHusbandryFrame(intent,rawState),before=JSON.stringify(frame);
 if(!frame||host.verifyHusbandryFrame(frame,intent,rawState)!==true||JSON.stringify(frame)!==before)return null;
 const verify=(...args)=>host.verifyHusbandryInputs(intent,rawState,...args)===true;
 let result;
 if(intent.kind==="breed")result=planBreeding(intent,frame.parents,frame.policy,frame.context,verify);
 if(intent.kind==="birth")result=planBirthCompletion(intent,frame.reservation,frame.context,frame.policy,verify);
 if(intent.kind==="mature")result=planMaturation(intent,frame.animal,frame.context,verify);
 if(intent.kind==="produce")result=planRenewableProduct(intent,frame.animal,frame.policy,verify);
 if(!result?.ok||JSON.stringify(frame)!==before)return null;
 const plan=JSON.parse(JSON.stringify(result.plan)),bytes=JSON.stringify(plan);
 const next=host.applyHusbandry(rawState,plan,intent.kind);
 if(typeof next!=="string"||next===rawState||next.length>65536||host.validateState(next)!==true||host.verifyHusbandryEffect(rawState,next,plan,intent.kind)!==true||JSON.stringify(plan)!==bytes)return null;
 const claim=host.husbandryClaim(request,plan,intent.kind);
 if(typeof claim!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(claim)||JSON.stringify(plan)!==bytes)return null;
 return {claim,state:next,outcome:JSON.stringify({version:1,kind:"adventure-husbandry-"+intent.kind,plan})};
 }catch{return null;}
}
