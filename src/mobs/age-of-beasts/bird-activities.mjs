// Supported short autonomous bird flights within the original engine fixture.
// No separate population, clock, terrain edits, peck rewards or player state.
import {expansionSupport} from './environment-support.mjs';
import {planBodyVolume,plannedBodiesOverlap} from './body-contract.mjs';
import {matchesRequiredTime} from './roster-contract.mjs';
const ids=new Set(['meadowlark','ptarmigan','golden-eagle','griffin']);
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
const dist=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
export function birdActivity(actor,view,roster,tick,threat){
 const r=actor.species,p=actor.position,b=r.body,q=view.query,rev=view.revision(),env=q.environment(p);
 if(!ids.has(r.id)||!Number.isSafeInteger(tick)||env?.hazard!==false||env.biome!==actor.candidate.requirement.biome||
  !matchesRequiredTime(actor.candidate.requirement,env.dayPhase,env.light<=.3))return null;
 const peers=roster.filter(other=>other.id!==actor.id&&['active','idle'].includes(other.state)).map(other=>planBodyVolume(other.position,other.species.body));
 const safe=(at,kind='air')=>{
  const plan=planBodyVolume(at,b),e=q.environment(at);
  return !!plan&&e?.hazard===false&&e.biome===env.biome&&
    expansionSupport(q,at,b,kind)&&plan.cells.every(({x,y,z})=>view.materialAt(x,y,z)!==undefined)&&
    peers.every(other=>plannedBodiesOverlap(plan,other)===false);
 };
 const route=(from,to)=>{
  const d=dist(from,to);if(d>6)return false;
  const n=Math.max(1,Math.ceil(d/.25));
  for(let i=1;i<=n;i++)if(!safe(from.map((v,j)=>v+(to[j]-v)*i/n)))return false;
  return view.revision()===rev;
 };
 if(actor.birdRevision!==rev){actor.birdRevision=rev;actor.birdGoal=null;actor.birdHome=null;actor.birdPhase='rest';actor.birdUntil=tick;}
 let home=actor.birdHome;
 if(!home||!safe(home,'ground')){
  home=null;
  // Only use actual local full-footprint landing sites.
  for(const start of [actor.home,p]){
   for(let i=0;i<=12;i++){
    const at=[start[0],start[1]-i*.25,start[2]];
    if(!safe(at))break;
    if(safe(at,'ground')&&route(p,at)){home=Object.freeze(at);break;}
   }
   if(home)break;
  }
  actor.birdHome=home;
 }
 if(!home)return null;
 const threatNear=threat&&dist(p,threat.position)<5&&q.lineOfSight([p[0],p[1]+b.height*.6,p[2]],threat.position)===true;
 // Griffin keeps its legitimate close defensive attack. Landing/flight
 // activity cannot replace that original windup or damage decision.
 if(r.id==='griffin'&&threatNear&&dist(p,threat.position)<=r.combat.reach)return null;
 if(threatNear){
  const order=[...dirs].sort((a,c)=>dist([p[0]+c[0],p[1],p[2]+c[1]],threat.position)-dist([p[0]+a[0],p[1],p[2]+a[1]],threat.position));
  if(actor.birdPhase!=='escape'||!actor.birdGoal||dist(p,actor.birdGoal)<.1||!route(p,actor.birdGoal)){
   actor.birdGoal=null;
   for(const [dx,dz] of order){
    const at=[p[0]+dx*1.5,p[1]+.75,p[2]+dz*1.5];
    if(dist(home,at)<=5&&dist(at,threat.position)>dist(p,threat.position)&&route(p,at)){actor.birdGoal=Object.freeze(at);break;}
   }
  }
  actor.birdPhase='escape';
  return actor.birdGoal?{action:'bird-flight',goal:actor.birdGoal}:null;
 }
 if(actor.birdPhase==='escape'){actor.birdPhase='return';actor.birdGoal=null;}
 if(actor.birdPhase==='out'&&(tick>=actor.birdUntil||dist(p,actor.birdGoal??p)<.08))actor.birdPhase='return';
 if(actor.birdPhase==='out'&&actor.birdGoal){
  if(route(p,actor.birdGoal))return {action:'bird-flight',goal:actor.birdGoal};
  actor.birdPhase='return';
 }
 if(actor.birdPhase==='return'||!safe(p,'ground')||dist(p,home)>.08){
  if(dist(p,home)>.025||!safe(p,'ground')){
   actor.birdPhase='return';
   return route(p,home)?{action:'bird-flight',goal:home}:null;
  }
  actor.birdPhase='rest';actor.birdUntil=tick+20;actor.birdGoal=null;
 }
 if(tick<actor.birdUntil)return {action:'bird-rest',goal:home};
 const offset=String(actor.id).split('').reduce((n,c)=>n+c.charCodeAt(0),0)%4;
 for(let k=0;k<4;k++){
  const [dx,dz]=dirs[(k+offset)%4],at=[home[0]+dx*2,home[1]+1.25,home[2]+dz*2];
  if(route(p,at)){
   actor.birdGoal=Object.freeze(at);actor.birdPhase='out';actor.birdUntil=tick+40;
   return {action:'bird-flight',goal:actor.birdGoal};
  }
 }
 actor.birdUntil=tick+20;return {action:'bird-rest',goal:home};
}
