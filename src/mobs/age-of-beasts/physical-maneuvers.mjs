// Bounded physical maneuvers using the original moveBody integrator.
// No combat effect, second clock, position commit or terrain mutation.
import {expansionSupport} from './environment-support.mjs';
import {planBodyVolume} from './body-contract.mjs';
import {moveBody} from '../movement.mjs';
const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const safe=(q,p,b,biome,kind)=>{const env=q.environment(p);return env?.biome===biome&&env.hazard===false&&expansionSupport(q,p,b,kind);};
export function swoopGoal(actor,q,target,revision,committed=null){
 const p=actor.position,b=actor.species.body;
 if(actor.species.id!=='blizzard-drake'||!point(target?.position)||!safe(q,p,b,'snow','air'))return null;
 const desired=[target.position[0],target.position[1]+.75,target.position[2]];
 const at=committed??desired,d=dist(p,at);
 if(committed&&(!point(committed)||dist(committed,desired)>.75))return null;
 if(p[1]-at[1]<(committed?-.001:.5)||d>8||d<(committed?.035:.3))return null;
 // Entire straight descent corridor must be physically clear, including body.
 const n=Math.ceil(d/.25);
 for(let i=1;i<=n;i++){
  const t=i/n,probe=p.map((v,j)=>v+(at[j]-v)*t);
  if(!safe(q,probe,b,'snow','air'))return null;
 }
 return q.revision()===revision?at:null;
}
export function leapGoal(actor,q,goal,revision){
 const p=actor.position,b=actor.species.body;
 if(actor.species.id!=='cliff-reaver'||!point(goal)||!safe(q,p,b,'alpine','ground')||!safe(q,goal,b,'alpine','ground'))return null;
 const dx=goal[0]-p[0],dz=goal[2]-p[2],d=Math.hypot(dx,dz);
 // Conservative same-height, short supported leap. No claim of wide gap
 // crossing. The existing jump/gravity owner controls the real arc.
 if(d<1.1||d>2.1||Math.abs(goal[1]-p[1])>.025)return null;
 for(let i=0;i<=Math.ceil(d/.25);i++){
  const t=i/Math.ceil(d/.25),at=[p[0]+dx*t,p[1]+(goal[1]-p[1])*t,p[2]+dz*t];
  if(!safe(q,at,b,'alpine','air')||!safe(q,[at[0],at[1]+.72,at[2]],b,'alpine','air'))return null;
 }
 return q.revision()===revision?Object.freeze([...goal]):null;
}

const directions=[[1,0],[-1,0],[0,1],[0,-1]];
export function climbDirection(q,p,b){
 if(!expansionSupport(q,p,b,'climb-surface'))return null;
 return directions.find(([x,z])=>q.volume([p[0]+x*.18,p[1],p[2]+z*.18],b)==='solid')??null;
}
// Candidate-only bounded ground approach to a continuous real wall.
// Coarse corridor scan, then binary refinement to the actual contact band.
// No teleport or change to the original climb/gravity integrator.
export function autonomousClimbGoal(actor,view,roster,tick){
 const id=actor.species.id,p=actor.position,b=actor.species.body,q=view.query,rev=view.revision(),biome=actor.candidate.requirement.biome;
 const lurker=id==='ceiling-lurker';
 if(actor.wallFlight)return null;
 if(!Number.isSafeInteger(tick)||(!lurker&&id!=='cliff-reaver')||(lurker&&actor.dropState!=='recovering'))return null;
 const env=q.environment(p);
 if(env?.biome!==biome||env.hazard!==false)return null;
 const peers=roster.filter(e=>e.id!==actor.id&&['active','idle'].includes(e.state)).map(e=>planBodyVolume(e.position,e.species.body));
 const known=at=>{
  const plan=planBodyVolume(at,b),e=q.environment(at);
  return !!plan&&e?.biome===biome&&e.hazard===false&&plan.cells.every(c=>view.materialAt(c.x,c.y,c.z)!==undefined)&&
   peers.every(v=>v&&![0,1,2].every(i=>plan.bounds[i+3]>v.bounds[i]+1e-5&&v.bounds[i+3]>plan.bounds[i]+1e-5));
 };
 const ground=at=>known(at)&&expansionSupport(q,at,b,'ground');
 const wall=at=>known(at)&&climbDirection(q,at,b)!==null;
 if(lurker&&expansionSupport(q,p,b,'ceiling'))return null;
 const climb=climbDirection(q,p,b);
 if(climb){
  if(lurker)return {action:'climb',goal:[p[0],p[1]+.5,p[2]]};
  // Limit the independent climb to a short real attached ascent.
  if(p[1]>=actor.home[1]+1.0&&tick>=(actor.wallDepartureUntil??0)){
   actor.wallDepartureUntil=tick+30;
   const departure=wallDeparture(actor,view,roster);
   if(departure)return {action:'wall-release',goal:departure.landing,departure};
  }
  if(p[1]<actor.home[1]+1.2&&wall([p[0],p[1]+.15,p[2]]))return {action:'climb',goal:[p[0],p[1]+.5,p[2]]};
  return null;
 }
 if(!ground(p))return null;
 const corridor=at=>{
  const d=dist(p,at),n=Math.max(1,Math.ceil(d/.25));
  for(let i=1;i<=n;i++)if(!ground(p.map((v,j)=>v+(at[j]-v)*i/n)))return false;
  return true;
 };
 const viable=at=>{
  if(!wall(at)||!ground(at))return false;
  if(!lurker)return wall([at[0],at[1]+.25,at[2]]);
  // Only recover toward a wall which actually meets a supported ceiling.
  let low=0;
  for(let i=1;i<=40;i++){
   const h=i*.125,pos=[at[0],at[1]+h,at[2]];
   if(!known(pos))return false;
   if(expansionSupport(q,pos,b,'ceiling'))return true;
   const volume=q.volume(pos,b);
   if(volume==='solid'){
    let hi=h;
    for(let j=0;j<10;j++){
     const mid=(low+hi)/2,probe=[at[0],at[1]+mid,at[2]];
     if(q.volume(probe,b)==='clear')low=mid;else hi=mid;
    }
    const top=[at[0],at[1]+low,at[2]];
    return known(top)&&wall(top)&&expansionSupport(q,top,b,'ceiling');
   }
   if(volume!=='clear'||!wall(pos))return false;
   low=h;
  }
  return false;
 };
 if(actor.wallGoalRevision===rev&&actor.wallGoal&&dist(p,actor.wallGoal)<=4&&corridor(actor.wallGoal)&&wall(actor.wallGoal))return {action:'approach',goal:actor.wallGoal};
 actor.wallGoal=null;actor.wallGoalRevision=rev;
 if(tick<(actor.wallSearchUntil??0)&&actor.wallSearchRevision===rev)return null;
 actor.wallSearchRevision=rev;actor.wallSearchUntil=tick+15;
 for(const [dx,dz] of directions){
  const at=d=>[p[0]+dx*d,p[1],p[2]+dz*d];let low=0;
  for(let i=1;i<=16;i++){
   const d=i*.25,pos=at(d),status=q.volume(pos,b);
   if(status==='solid'){
    let hi=d;
    for(let j=0;j<10;j++){const m=(low+hi)/2;if(q.volume(at(m),b)==='clear')low=m;else hi=m;}
    const goal=at(Math.max(0,low-.008));
    if(dist(p,goal)>.025&&corridor(goal)&&viable(goal)&&view.revision()===rev){actor.wallGoal=Object.freeze(goal);return {action:'approach',goal:actor.wallGoal};}
    break;
   }
   if(status!=='clear'||!ground(pos))break;
   if(viable(pos)&&view.revision()===rev){actor.wallGoal=Object.freeze(pos);return {action:'approach',goal:actor.wallGoal};}
   low=d;
  }
 }
 // Reaver also independently chooses an existing short supported leap.
 // No wall launch or unsupported landing is inferred.
 if(!lurker&&tick>=(actor.autoLeapUntil??0)){
  actor.autoLeapUntil=tick+50;
  for(const [dx,dz] of directions){
   const goal=[p[0]+dx*1.8,p[1],p[2]+dz*1.8];
   if(dist(goal,actor.home)<=5&&known(goal)&&leapGoal(actor,q,goal,rev)){
    const n=9;
    if(Array.from({length:n},(_,i)=>p.map((v,j)=>v+(goal[j]-v)*(i+1)/n)).every(at=>known(at)&&known([at[0],at[1]+.72,at[2]])))return {action:'leap',goal:Object.freeze(goal)};
   }
  }
 }
 return null;
}

 // A wall departure uses the actual upward velocity from the original climb.
 // The original integrator predicts the landing on a copy; no synthetic
 // grounded state, impulse, changed gravity, or alternative position commit.
export function wallDeparture(actor,view,roster){
 const q=view.query,rev=view.revision(),p=actor.position,b=actor.species.body;
 if(actor.species.id!=='cliff-reaver'||actor.motionMode!=='climb'||actor.velocity[1]<=0||
  expansionSupport(q,p,b,'ground')||actor.position[1]<actor.home[1]+.9)return null;
 const normal=climbDirection(q,p,b);if(!normal)return null;
 const direction=Object.freeze(normal.map(v=>-v));
 const probe={...actor,position:[...p],velocity:[...actor.velocity]};
 const peers=roster.filter(e=>e.id!==actor.id&&['active','idle'].includes(e.state)).map(e=>planBodyVolume(e.position,e.species.body));
 const clear=at=>{
  const plan=planBodyVolume(at,b),env=q.environment(at);
  return !!plan&&env?.hazard===false&&env.biome==='alpine'&&plan.cells.every(c=>view.materialAt(c.x,c.y,c.z)!==undefined)&&
   peers.every(v=>v&&![0,1,2].every(i=>plan.bounds[i+3]>v.bounds[i]+1e-5&&v.bounds[i+3]>plan.bounds[i]+1e-5));
 };
 const guarded={...q,grounded:(at,body)=>expansionSupport(q,at,body,'ground'),volume:(at,body)=>clear(at)?q.volume(at,body):'unknown'};
 let peak=p[1];
 for(let i=0;i<30;i++){
  const before=[...probe.position];
  moveBody(guarded,probe,direction,1/30,{mode:'walk',pace:1.5});
  if(!clear(probe.position)||view.revision()!==rev||Math.hypot(probe.position[0]-before[0],probe.position[2]-before[2])<.02)return null;
  peak=Math.max(peak,probe.position[1]);
  if(probe.grounded){
   const d=Math.hypot(probe.position[0]-p[0],probe.position[2]-p[2]);
   if(d<1.1||d>3.8||p[1]-probe.position[1]>2||peak<=p[1]||dist(probe.position,actor.home)>5)return null;
   return Object.freeze({revision:rev,direction,landing:Object.freeze([...probe.position]),ticks:i+1});
  }
 }
 return null;
}
