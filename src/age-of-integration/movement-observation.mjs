// GI4 review-only projection of bounded released Physics observations; never a movement engine or award.
export function projectMovementObservation({scope,context,cursor,before,after,result,contact,dt}={}){
 const deny=reason=>({ok:false,reason});
 const id=v=>typeof v==="string"&&v.length>0&&v.length<=128&&v.trim()===v;
 if(!scope||!context||!cursor||!before||!after||!result||!contact)return deny("missing-context");
 if(scope.source!=="original:step-player"||![scope.worldId,scope.profileId,scope.revision,scope.actorId].every(id))return deny("unknown-source");
 const keys=["worldId","profileId","revision","actorId","source"];
 if(keys.some(k=>context[k]!==scope[k]||cursor[k]!==scope[k]))return deny("scope-mismatch");
 if(context.mode!=="survival"||context.active!==true||context.visible!==true||
    context.continuous!==true||context.riding!==false||context.writable!==true)return deny("ineligible-context");
 if(!Number.isSafeInteger(cursor.sequence)||cursor.sequence<0||!Number.isSafeInteger(context.sequence)||
    context.sequence!==cursor.sequence+1||context.attemptId!==String(context.sequence))return deny("sequence");
 if(!Number.isFinite(dt)||dt<=0||dt>.05)return deny("unbounded-frame");
 const valid=p=>[p.x,p.feet,p.z].every(Number.isFinite)&&p.feet>=-210&&p.feet<=255.22&&typeof p.onGround==="boolean";
 if(!valid(before)||!valid(after)||!contact.clearBefore||!contact.clearAfter||
    contact.clearBefore!==true||contact.clearAfter!==true)return deny("invalid-pose");
 if(!["stepped","landed","jumped","hitWall","ceiling"].every(k=>typeof result[k]==="boolean")||result.hitWall||result.ceiling)return deny("blocked-or-unknown");
 const rise=after.feet-before.feet, horizontal=Math.hypot(after.x-before.x,after.z-before.z);
 if(horizontal>4.25*dt+.002||Math.abs(rise)>1.012||Math.abs(rise)+horizontal<.000001)return deny("discontinuous-or-stationary");
 let kind=null;
 if(result.stepped&&!result.jumped&&before.onGround&&after.onGround&&rise>.01&&horizontal>0&&contact.climbBefore===false&&contact.climbAfter===false)
  kind="ground-step-observation";
 else if(!result.stepped&&!result.jumped&&!result.landed&&contact.climbBefore===true&&contact.climbAfter===true&&rise>.000001&&rise<=2*dt+.002)
  kind="climb-ascent-observation";
 else if(!result.stepped&&!result.jumped&&!result.landed&&contact.climbBefore===false&&contact.climbAfter===false&&
    contact.liquidKnown===true&&[contact.bodyBefore,contact.bodyAfter,contact.headBefore,contact.headAfter].every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&
    contact.bodyBefore>=.35&&contact.bodyAfter>=.35&&contact.headBefore>=.99&&contact.headAfter>=.99&&
    rise<-.000001&&-rise<=4*dt+.002)
  kind="submerged-descent-observation";
 if(!kind)return deny("no-recognized-traversal");
 const event=Object.freeze({schemaVersion:1,kind,...Object.fromEntries(keys.map(k=>[k,scope[k]])),
   sequence:context.sequence,attemptId:context.attemptId,
   replayId:JSON.stringify([...keys.map(k=>scope[k]),context.sequence]),
   rise,horizontal,reviewOnly:true,durable:false,eligibleForXp:false});
 return {ok:true,event,proposedCursor:Object.freeze({...cursor,sequence:context.sequence})};
}
