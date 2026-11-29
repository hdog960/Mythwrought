// Candidate-only physical route decisions. No new world, physics or inventory.
import {expansionSupport} from './environment-support.mjs';
import {planBodyVolume} from './body-contract.mjs';
import {shallowWade} from './wildlife-activities.mjs';
const evasive=new Set(['badger','golden-antelope','camel','jerboa','golden-scarab','ermine','unicorn','glimmerstag','yak','pika','crystal-snail','lantern-beetle','geodeback','bison','dunewalker','woolly-mammoth']);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const EPS=1e-5;
// Compute peer plans once per route query, not per sampled body. Keep
// dormant/downed bodies as obstacles and invalid plans fail closed.
function clearance(actor,view,roster,kind){
 const q=view.query,b=actor.species.body,rev=view.revision();
 const peers=roster.filter(e=>e.id!==actor.id).map(e=>planBodyVolume(e.position,e.species.body));
 return at=>{
  const plan=planBodyVolume(at,b),env=q.environment(at);
  if(!plan||env?.hazard!==false||env.biome!==actor.candidate.requirement.biome||
    peers.some(p=>!p||[0,1,2].every(i=>plan.bounds[i+3]>p.bounds[i]+EPS&&p.bounds[i+3]>plan.bounds[i]+EPS))||
    plan.cells.some(({x,y,z})=>view.materialAt(x,y,z)===undefined))return false;
  return (kind==='wade'?shallowWade(q,at,b):expansionSupport(q,at,b,'ground'))&&view.revision()===rev;
 };
}
export function autonomousGroundEscape(actor,view,roster,threat){
 const p=actor.position,b=actor.species.body,q=view.query;
 if(!evasive.has(actor.species.id)||!threat||dist(p,threat.position)>=5||!expansionSupport(q,p,b,'ground'))return undefined;
 // Actual defenses keep their in-range windup, rather than retreating
 // from the creature they are already legitimately defending against.
 if(actor.species.perception.threat==='defend'&&dist(p,threat.position)<=actor.species.combat.reach)return undefined;
 const rev=view.revision(),safe=clearance(actor,view,roster,'ground');
 const dx=p[0]-threat.position[0],dz=p[2]-threat.position[2],angle=Math.atan2(dz,dx);
 for(const turn of [0,.65,-.65,1.2,-1.2,Math.PI/2,-Math.PI/2]){
  const a=angle+turn;let goal=null;
  for(let i=1;i<=5;i++){
   const at=[p[0]+Math.cos(a)*i*.25,p[1],p[2]+Math.sin(a)*i*.25];
   if(!safe(at)||dist(at,threat.position)<=dist(p,threat.position))break;
   goal=at;
  }
  if(goal&&dist(goal,p)>=.5&&view.revision()===rev)return Object.freeze({goal:Object.freeze(goal)});
 }
 return Object.freeze({goal:null});
}
export function autonomousWadeGoal(actor,view,roster,tick){
 if(actor.species.id!=='oasis-ibis'||!Number.isSafeInteger(tick)||!shallowWade(view.query,actor.position,actor.species.body))return null;
 const p=actor.position,rev=view.revision(),safe=clearance(actor,view,roster,'wade');
 const route=at=>{const d=dist(p,at);if(d<.15||d>1.5)return false;const n=Math.ceil(d/.25);for(let i=1;i<=n;i++)if(!safe(p.map((v,j)=>v+(at[j]-v)*i/n)))return false;return true;};
 if(actor.wadeRevision===rev&&tick<(actor.wadeUntil??0)&&actor.wadeGoal&&route(actor.wadeGoal))return actor.wadeGoal;
 actor.wadeRevision=rev;actor.wadeUntil=tick+20;actor.wadeGoal=null;
 const dirs=[[1,0],[0,1],[-1,0],[0,-1]],offset=Math.floor(tick/20)%4;
 for(let j=0;j<4;j++){
  const [dx,dz]=dirs[(j+offset)%4];let goal=null;
  for(let i=1;i<=5;i++){const at=[p[0]+dx*i*.25,p[1],p[2]+dz*i*.25];if(!safe(at))break;goal=at;}
  if(goal&&dist(p,goal)>=.5&&view.revision()===rev){actor.wadeGoal=Object.freeze(goal);return actor.wadeGoal;}
 }
 return null;
}
