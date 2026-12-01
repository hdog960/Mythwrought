// HB6 S09: isolated support proposals for the first two Hearths buildings.
import {getHearthsSession02Houses} from './session02-houses.mjs';
import {buildHearthsDoorSuccessor,hearthsDoorCrossingSweep} from './session08-door-successors.mjs';
import {validateBlueprint} from '../roadmap-1a/legacy-schema.mjs';
import {resolvePack2BuilderAsset} from '../../builder-assets/pack2.mjs';
const key=p=>p.join(',');
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
const solid=p=>p&&((p.asset.startsWith('live:')&&p.occupancy.kind==='full-cell')||['pack1:006','pack2:013','pack5:080'].includes(p.asset));
const neighbors=([x,z])=>[[x-1,z],[x+1,z],[x,z-1],[x,z+1]];
const inside=(r,x,z)=>x>=r.min[0]&&x<r.max[0]&&z>=r.min[2]&&z<r.max[2];
export function effectiveHearthsStatic(s){
 const unresolved=new Set(s.staticPlacements.filter(p=>p.occupancy.kind==='unresolved').map(p=>p.asset));
 const b={...s.original,placements:s.staticPlacements,dependencies:s.original.dependencies.filter(d=>unresolved.has(d.asset))};
 validateBlueprint(b);return b;
}
export function auditHearthsLintels(s){
 const v=new Map(s.staticPlacements.map(p=>[key(p.at),p])),get=(x,y,z)=>v.get(key([x,y,z]));
 const yaw={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]};
 const rows=[...s.original.placements.filter(p=>p.role==='window').map(p=>({at:p.at,axis:yaw[p.orientation],kind:'window'})),...s.doors.map(d=>({at:d.portalAt,axis:d.axis,kind:'door'}))];
 return rows.map(o=>{const [x,,z]=o.at,[dx,dz]=o.axis;
 const lintel=[get(x,3,z),get(x,4,z)].every(solid);
 const side=sign=>[0,1,2,3,4].every(y=>solid(get(x+sign*dz,y,z-sign*dx)));
 return {...o,lintel,left:side(-1),right:side(1)};});
}
// Horizontal adjacency of the full-cell deck to uninterrupted lower columns.
// Distance is a geometric heuristic only, NOT a material span rating.
export function hearthsDeckDistances(placements){
 const v=new Map(placements.map(p=>[key(p.at),p])),deck=new Set(placements.filter(p=>p.at[1]===4&&solid(p)).map(p=>key([p.at[0],p.at[2]]))),dist=new Map(),queue=[];
 for(const k of deck){const [x,z]=k.split(',').map(Number);if([0,1,2,3,4].every(y=>solid(v.get(key([x,y,z]))))){dist.set(k,0);queue.push([x,z]);}}
 for(let i=0;i<queue.length;i++){const p=queue[i],d=dist.get(key(p));for(const q of neighbors(p)){const k=key(q);if(deck.has(k)&&!dist.has(k)){dist.set(k,d+1);queue.push(q);}}}
 if(dist.size!==deck.size)throw Error('Disconnected deck component');
 return {dist,max:Math.max(...dist.values()),beyond5:[...dist.values()].filter(d=>d>5).length,deck:deck.size};
}
function connected(walk){const set=new Set(walk.map(key)),seen=new Set(),queue=[walk[0]];for(let i=0;i<queue.length;i++){const p=queue[i],k=key(p);if(seen.has(k)||!set.has(k))continue;seen.add(k);for(const [x,z] of neighbors([p[0],p[2]]))queue.push([x,p[1],z]);}return seen.size===set.size;}
export function buildHearthsSupportSuccessor(original){
 const s=buildHearthsDoorSuccessor(original),b=effectiveHearthsStatic(s);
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
   const cells=[1,2,3].map(y=>({at:[x,y,z],asset:'pack2:013',role:'support',orientation:'north',occupancy:{kind:'unresolved',bounds:null,reason:'Exact Pack2 oak candidate; shared runtime approval pending'},supportPier:'HB6-S09'}));
   const next=hearthsDeckDistances([...placements,...cells]);
   if(next.beyond5>=current.beyond5)continue;
   cells.forEach(p=>v.set(key(p.at),p));placements.push(...cells);piers.push([x,z]);walk=nextWalk;current=next;chosen=true;break;
  }
  if(!chosen)break;
 }
 const dependencies=piers.length===0||b.dependencies.some(d=>d.asset==='pack2:013')?b.dependencies:[...b.dependencies,{asset:'pack2:013',status:'unresolved',requires:['actual full oak geometry','shared runtime and structural span acceptance']}];
 const effective={...b,placements,walkable:walk,dependencies};validateBlueprint(effective);
 return {...s,staticPlacements:placements,effective,piers,before:{max:before.max,beyond5:before.beyond5,deck:before.deck},after:{max:current.max,beyond5:current.beyond5,deck:current.deck},quotaDelta:0};
}
export function getHearthsSupportSuccessors(){return getHearthsSession02Houses().map(buildHearthsSupportSuccessor);}
