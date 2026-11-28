// Bounded physical maneuvers using the original moveBody integrator.
// No combat effect, second clock, position commit or terrain mutation.
import {expansionSupport} from './environment-support.mjs';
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
