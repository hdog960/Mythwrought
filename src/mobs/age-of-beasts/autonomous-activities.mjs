// Autonomous selection of real nearby wildlife activity sites. All movement
// is performed by the existing regional executor and original MobEngine.
import {expansionSupport} from './environment-support.mjs';
import {planBodyVolume,bodiesOverlap} from './body-contract.mjs';
import {shelteredAt} from './wildlife-activities.mjs';
import {MOUNTAIN_V8_MATERIAL as M} from '../../manual-biomes/mountain-v8-materials.mjs';
const flowers=new Set([M['flower-petal'],M['heather-tip']]);
const visitors=new Set(['honeybee','faerie','prismwing']);
const shelterers=new Set(['badger','pika','sproutling','golden-scarab']);
const distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
const awake=e=>['active','idle'].includes(e.state);
function known(view,p,b,roster,actor){
 const plan=planBodyVolume(p,b),env=view.query.environment(p);
 return !!plan&&env?.hazard===false&&env.biome===actor.candidate.requirement.biome&&
 plan.cells.every(({x,y,z})=>view.materialAt(x,y,z)!==undefined)&&
 roster.every(e=>e.id===actor.id||!awake(e)||bodiesOverlap(p,b,e.position,e.species.body)===false);
}
function flowerSafe(actor,view,roster,cell){
 if(!cell||!flowers.has(view.materialAt(...cell)))return false;
 const q=view.query,b=actor.species.body,p=[cell[0]+.5,cell[1]+.72,cell[2]+.5];
 return distance(actor.position,p)<=actor.species.perception.sight&&known(view,p,b,roster,actor)&&
 expansionSupport(q,p,b,'air')&&q.lineOfSight(actor.position,p)===true;
}
export function autonomousFlower(actor,view,roster,tick){
 if(!visitors.has(actor.species.id)||!Number.isSafeInteger(tick))return null;
 const env=view.query.environment(actor.position),rev=view.revision();
 if(env?.hazard!==false||env.biome!==actor.candidate.requirement.biome||actor.species.id==='honeybee'&&env.dayPhase!=='day')return null;
 const current=actor.autoFlower;
 // Keep a selected blossom until contact has actually completed. A new
 // search occurs only at the bounded cadence or on a source revision change.
 const completed=current&&actor.flowerKey===current.join(',')&&actor.flowerTicks>=12;
 if(actor.autoFlowerRevision===rev&&tick<(actor.autoFlowerUntil??0))return flowerSafe(actor,view,roster,current)?current:null;
 actor.autoFlowerRevision=rev;actor.autoFlowerUntil=tick+30;
 if(!completed&&flowerSafe(actor,view,roster,current))return current;
 const [x,y,z]=actor.position.map(Math.floor),options=[];
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=-1;dy<=1;dy++){
  const cell=[x+dx,y+dy,z+dz];
  if(flowers.has(view.materialAt(...cell)))options.push(cell);
 }
 options.sort((a,b)=>distance(actor.position,[a[0]+.5,a[1]+.72,a[2]+.5])-distance(actor.position,[b[0]+.5,b[1]+.72,b[2]+.5])||a.join(',').localeCompare(b.join(',')));
 const alternative=completed?options.filter(c=>c.join(',')!==current.join(',')):options;
 const next=alternative.find(c=>flowerSafe(actor,view,roster,c))??(flowerSafe(actor,view,roster,current)?current:null);
 actor.autoFlower=next&&view.revision()===rev?Object.freeze([...next]):null;
 return actor.autoFlower;
}
export function autonomousShelter(actor,view,roster,threat,tick){
 if(!shelterers.has(actor.species.id)||!threat||!Number.isSafeInteger(tick))return null;
 const q=view.query,p=actor.position,b=actor.species.body,rev=view.revision();
 if(distance(p,threat.position)>=5||q.lineOfSight([p[0],p[1]+b.height*.6,p[2]],threat.position)!==true)return null;
 if(shelteredAt(q,p,b))return p;
 const valid=at=>distance(at,threat.position)>distance(p,threat.position)&&known(view,at,b,roster,actor)&&shelteredAt(q,at,b);
 if(actor.shelterRevision===rev&&tick<(actor.shelterUntil??0))return actor.shelterGoal&&valid(actor.shelterGoal)?actor.shelterGoal:null;
 actor.shelterRevision=rev;actor.shelterUntil=tick+15;actor.shelterGoal=null;
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]].sort((a,b)=>distance([p[0]+b[0],p[1],p[2]+b[1]],threat.position)-distance([p[0]+a[0],p[1],p[2]+a[1]],threat.position));
 for(const [dx,dz] of dirs){
  for(let i=1;i<=8;i++){
   const at=[p[0]+dx*i*.25,p[1],p[2]+dz*i*.25];
   if(!known(view,at,b,roster,actor)||!expansionSupport(q,at,b,'ground'))break;
   if(valid(at)&&view.revision()===rev){actor.shelterGoal=Object.freeze(at);return actor.shelterGoal;}
  }
 }
 return null;
}
