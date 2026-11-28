// Existing creature-side activities only; original movement commits position.
// Water, ground, shelter and air use actual owner facts.
import {expansionSupport} from './environment-support.mjs';
import {planBodyVolume} from './body-contract.mjs';
import {shallowWade,shelteredAt} from './wildlife-activities.mjs';
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const eps=1e-5;
function checks(actor,view,roster){
 const q=view.query,b=actor.species.body,rev=view.revision();
 const peers=roster.filter(e=>e.id!==actor.id).map(e=>planBodyVolume(e.position,e.species.body));
 const safe=(at,kind='air')=>{
  const plan=planBodyVolume(at,b),env=q.environment(at);
  return !!plan&&env?.biome===actor.candidate.requirement.biome&&env.hazard===false&&
   plan.cells.every(({x,y,z})=>view.materialAt(x,y,z)!==undefined)&&
   peers.every(p=>p&&![0,1,2].every(i=>p.bounds[i+3]>plan.bounds[i]+eps&&plan.bounds[i+3]>p.bounds[i]+eps))&&
   expansionSupport(q,at,b,kind)&&view.revision()===rev;
 };
 const route=(from,to,kind='air')=>{
  const d=dist(from,to);if(d>6)return false;
  const n=Math.max(1,Math.ceil(d/.2));
  for(let i=1;i<=n;i++)if(!safe(from.map((v,j)=>v+(to[j]-v)*i/n),kind))return false;
  return true;
 };
 return {q,b,rev,safe,route};
}
// Ibis alternates shallow wade with a dry-bank flight cycle. The wet
// takeoff is a vertical exit, not an air-only assertion on wet feet.
export function shoreFlight(actor,view,roster,tick,threat){
 if(actor.species.id!=='oasis-ibis'||!Number.isSafeInteger(tick))return null;
 const p=actor.position,{q,b,rev,safe,route}=checks(actor,view,roster);
 if(actor.shoreRevision!==rev){actor.shoreRevision=rev;actor.shorePhase=null;actor.shoreBank=null;actor.shoreUntil=tick+30;}
 const wet=shallowWade(q,p,b);
 if(!actor.shorePhase&&!threat&&tick<actor.shoreUntil)return null;
 if(!actor.shoreBank||!safe(actor.shoreBank,'ground')||!safe(actor.shoreBank)){
  actor.shoreBank=null;
  const base=wet?p:actor.home;
  for(const [dx,dz] of dirs){
   for(let i=1;i<=16;i++){
    const at=[base[0]+dx*i*.25,base[1],base[2]+dz*i*.25],above=[at[0],at[1]+1.25,at[2]];
    if(!safe(at,'ground')||!safe(at)||!route(above,at))continue;
    const rise=[p[0],Math.max(p[1],above[1]),p[2]];
    if(!safe(rise)||!route(rise,above))continue;
    actor.shoreBank=Object.freeze(at);break;
   }
   if(actor.shoreBank)break;
  }
 }
 const bank=actor.shoreBank;if(!bank)return null;
 const high=[bank[0],bank[1]+1.25,bank[2]];
 if(!actor.shorePhase)actor.shorePhase='rise';
 if(actor.shorePhase==='rise'){
  const at=[p[0],Math.max(p[1],high[1]),p[2]];
  if(dist(p,at)>.025){
   // Check every intermediate full body for known clear volume; wet
   // initial portion is permitted only over an actual shallow wade.
   const n=Math.ceil(dist(p,at)/.1);
   for(let i=1;i<=n;i++){
    const next=p.map((v,j)=>v+(at[j]-v)*i/n),plan=planBodyVolume(next,b),env=q.environment(next);
    if(!plan||env?.hazard!==false||env.biome!=='desert'||q.volume(next,b)!=='clear'||plan.cells.some(c=>view.materialAt(c.x,c.y,c.z)===undefined))return null;
   }
   if(view.revision()!==rev)return null;
   return {action:'shore-rise',goal:at};
  }
  actor.shorePhase='cross';
 }
 if(actor.shorePhase==='cross'){
  if(dist(p,high)>.025)return route(p,high)?{action:'shore-flight',goal:high}:null;
  actor.shorePhase='land';
 }
 if(actor.shorePhase==='land'){
  if(dist(p,bank)>.025)return route(p,bank)?{action:'shore-flight',goal:bank}:null;
  if(!safe(p,'ground')||!safe(p))return null;
  actor.shorePhase='rest';actor.shoreUntil=tick+25;
 }
 if(actor.shorePhase==='rest'){
  if(tick<actor.shoreUntil)return {action:'shore-rest',goal:bank};
  // Bank remains the stable return site. Make another short supported
  // flight from it; do not manufacture a water destination.
  actor.shorePhase='rise';actor.shoreUntil=tick+25;
  return {action:'shore-rest',goal:bank};
 }
 return null;
}
// Rest after bounded activity. No rewards, forced concealment or fabricated
// shelter: Sproutling needs actual roof contact; Prismwing needs real air.
export function forestRest(actor,view,roster,tick,threat){
 const id=actor.species.id;if(!['sproutling','prismwing'].includes(id)||!Number.isSafeInteger(tick))return null;
 const p=actor.position,{q,b,rev,safe,route}=checks(actor,view,roster);
 if(threat){actor.restUntil=tick;actor.restGoal=null;return null;}
 if(actor.restRevision!==rev){actor.restRevision=rev;actor.restUntil=tick;actor.restGoal=null;actor.restNext=tick+30;}
 if(tick<actor.restUntil){
  if(id==='prismwing'&&safe(p))return {action:'hover-rest',goal:p};
  if(id==='sproutling'&&safe(p,'ground')&&shelteredAt(q,p,b))return {action:'shelter-rest',goal:p};
 }
 if(tick<actor.restNext&&!actor.restGoal)return null;
 if(id==='prismwing'){
  if(!safe(p))return null;
  if(actor.restUntil<=tick){if(tick<actor.restNext)return null;actor.restUntil=tick+18;actor.restNext=tick+60;}
  return tick<actor.restUntil?{action:'hover-rest',goal:p}:null;
 }
 if(actor.restGoal&&!safe(actor.restGoal,'ground'))actor.restGoal=null;
 if(!actor.restGoal){
  if(safe(p,'ground')&&shelteredAt(q,p,b))actor.restGoal=Object.freeze([...p]);
  else for(const [dx,dz] of dirs){
   for(let i=1;i<=8;i++){
    const at=[p[0]+dx*i*.25,p[1],p[2]+dz*i*.25];
    if(!safe(at,'ground'))break;
    if(shelteredAt(q,at,b)){actor.restGoal=Object.freeze(at);break;}
   }
   if(actor.restGoal)break;
  }
  if(!actor.restGoal){actor.restNext=tick+30;return null;}
 }
 if(dist(p,actor.restGoal)>.06)return route(p,actor.restGoal,'ground')?{action:'rest-approach',goal:actor.restGoal}:null;
 if(!shelteredAt(q,p,b)){actor.restGoal=null;actor.restNext=tick+30;return null;}
 if(actor.restUntil<=tick){actor.restUntil=tick+20;actor.restNext=tick+60;actor.restGoal=null;}
 return {action:'shelter-rest',goal:p};
}
