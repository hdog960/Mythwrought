import assert from'node:assert/strict';
const d=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
/** Initial observer is ranked by actual entry path cost and the latest physically verified outbound switch, not role-only travel length. */
export function rankStartupObserverPlans(candidates,{observedRouteIndexPerWalkPoint=.52}={}){
 assert(Number.isFinite(observedRouteIndexPerWalkPoint)&&observedRouteIndexPerWalkPoint>0);
 return candidates.map(c=>{assert(c.plan?.physicallyVerified&&c.plan.requiresActualGuard&&c.firstWalk.length&&c.plan.outboundSwitch.length);const maxStart=Math.max(...c.plan.outboundSwitch.map(w=>w.start));assert(maxStart<=c.plan.homePrefix);return{...c,maxStart,margin:maxStart-c.firstWalk.length*observedRouteIndexPerWalkPoint};}).sort((a,b)=>b.margin-a.margin||a.plan.score-b.plan.score);
}
/** This uses actual actor and player positions; never infer a passed residence guard from a static timing prediction. */
export function verifyStartupObserverFrame(row,{plan,citizenId}){
 const pose=row.pose,w=row.smith,a=w?.actor?.position;assert(w?.id===citizenId&&pose?.onGround===true&&pose.creative===false&&d([pose.x,pose.feet,pose.z],plan.home)<=.3,'Wrong actual initial observer');
 if(!a||!w.actor.grounded||!['active','idle'].includes(w.actor.state))return{pending:true};
 const ds=plan.route.map(p=>d(p,a)),index=ds.indexOf(Math.min(...ds)),distance=d(a,[pose.x,pose.feet,pose.z]),maxWindow=Math.max(...plan.outboundSwitch.map(w=>w.start));assert(ds[index]<=.85&&distance>=.75&&distance<=17.5,'Actual startup observer outside safe route margin');
 if(w.intent==='walk-to-anvil')assert(index<=maxWindow,'Actual initial actor has passed final verified outbound switch');return{pending:false,index,distance,maxWindow};
}