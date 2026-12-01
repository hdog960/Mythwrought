// HB6 S12 additive continuation; old source and same-ID predecessors remain immutable.
import {getHearthsSession11SupportCohort} from './session11-support.mjs';
import {getHearthsSession07Houses} from './session07-houses.mjs';
import {buildHearthsSupportSuccessor,hearthsDeckDistances,auditHearthsLintels} from './session09-support.mjs';
import {hearthsDoorCrossingSweep} from './session08-door-successors.mjs';
import {validateBlueprint} from '../roadmap-1a/legacy-schema.mjs';
import {resolvePack2BuilderAsset} from '../../builder-assets/pack2.mjs';
const key=p=>p.join(',');
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
const solid=p=>p&&((p.asset.startsWith('live:')&&p.occupancy.kind==='full-cell')||['pack1:006','pack2:013','pack5:080'].includes(p.asset));
const neighbors=([x,z])=>[[x-1,z],[x+1,z],[x,z-1],[x,z+1]];
const inside=(r,x,z)=>x>=r.min[0]&&x<r.max[0]&&z>=r.min[2]&&z<r.max[2];
function connected(walk){const set=new Set(walk.map(key)),seen=new Set(),queue=[walk[0]];for(let i=0;i<queue.length;i++){const p=queue[i],k=key(p);if(seen.has(k)||!set.has(k))continue;seen.add(k);for(const [x,z] of neighbors([p[0],p[2]]))queue.push([x,p[1],z]);}return seen.size===set.size;}
export function continueHearthsSupportSuccessor(s){
 const b=s.effective;
 if(!b||s.id!==b.id||s.original.id!==b.id||s.staticPlacements!==b.placements)throw Error('Invalid prior support source');
 const oak=resolvePack2BuilderAsset('pack2:013','north');
 if(!oak.shape.boxes.some(a=>key(a)==='0,0,0,1,1,1'))throw Error('Oak is not a full bearing cube');
 const v=new Map(b.placements.map(p=>[key(p.at),p])),portalSweeps=s.doors.map(d=>hearthsDoorCrossingSweep(d));
 const before=hearthsDeckDistances(b.placements),reserved=new Set((b.footprintReservations??[]).flatMap(r=>r.extraCells.map(key)));
 let walk=[...b.walkable],placements=[...b.placements],piers=[],current=before;
 // Deterministic bounded selection, only inside an authored room and clear of
 // protected doorway sweeps and furniture; retain connected floor and rooms.
 for(let step=0;step<8&&current.beyond5>0;step++){
  const candidates=walk.filter(([x,y,z])=>y===1&&b.rooms.some(r=>inside(r,x,z))&&solid(v.get(key([x,0,z])))&&solid(v.get(key([x,4,z])))&&[1,2,3].every(y=>!v.has(key([x,y,z]))&&!reserved.has(key([x,y,z])))&&!portalSweeps.some(a=>overlap(a,[x,1,z,x+1,4,z+1]))).map(p=>({p,d:current.dist.get(key([p[0],p[2]]))??0})).filter(q=>q.d>5).sort((a,c)=>c.d-a.d||a.p[0]-c.p[0]||a.p[2]-c.p[2]);
  let chosen=false;
  for(const {p:[x,y,z]} of candidates){
   const nextWalk=walk.filter(q=>key(q)!==key([x,y,z]));
   if(!connected(nextWalk)||!b.rooms.every(r=>nextWalk.some(q=>inside(r,q[0],q[2]))))continue;
   const cells=[1,2,3].map(y=>({at:[x,y,z],asset:'pack2:013',role:'support',orientation:'north',occupancy:{kind:'unresolved',bounds:null,reason:'Exact Pack2 oak candidate; shared runtime approval pending'},supportPier:'HB6-S12'}));
   const next=hearthsDeckDistances([...placements,...cells]);
   if(next.beyond5>=current.beyond5)continue;
   cells.forEach(p=>v.set(key(p.at),p));placements.push(...cells);piers.push([x,z]);walk=nextWalk;current=next;chosen=true;break;
  }
  if(!chosen)break;
 }
 const dependencies=piers.length===0||b.dependencies.some(d=>d.asset==='pack2:013')?b.dependencies:[...b.dependencies,{asset:'pack2:013',status:'unresolved',requires:['actual full oak geometry','shared runtime and structural span acceptance']}];
 const effective={...b,placements,walkable:walk,dependencies};validateBlueprint(effective);
 return {...s,staticPlacements:placements,effective,piers:[...s.piers,...piers],newPiers:piers,priorPiers:s.piers.length,before:{max:before.max,beyond5:before.beyond5,deck:before.deck},after:{max:current.max,beyond5:current.beyond5,deck:current.deck},quotaDelta:0};
}

export function getHearthsSession12ResidualCohort(){return getHearthsSession11SupportCohort().filter(s=>s.after.beyond5>0).map(continueHearthsSupportSuccessor);}
export function getHearthsSession12NextCohort(){return getHearthsSession07Houses().map(buildHearthsSupportSuccessor);}
export function getHearthsSession12EffectiveSupportSuccessors(){return [...getHearthsSession12ResidualCohort().filter(s=>s.newPiers.length),...getHearthsSession12NextCohort().filter(s=>s.piers.length)];}
