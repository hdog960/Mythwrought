// HB6 S24 conservative local full-cell bearing frontier; not a load solver.
const key=p=>p.join(',');
const structural=p=>p?.occupancy?.kind==='full-cell'&&['foundation','wall','partition','support'].includes(p.role);
const neighbors=([x,y,z])=>[[x-1,y,z],[x+1,y,z],[x,y,z-1],[x,y,z+1]];
export function auditHearthsServiceBearing(b){
 const deck=b.placements.filter(p=>p.roofBacking),grounded=new Set(),dist=new Map(),queue=[];
 const ordered=b.placements.filter(structural).sort((a,c)=>a.at[1]-c.at[1]);
 for(const p of ordered){const [x,y,z]=p.at;if((y===0&&p.role==='foundation')||(y>0&&grounded.has(key([x,y-1,z]))))grounded.add(key(p.at));}
 const backing=new Set(deck.map(p=>key(p.at)));
 for(const p of deck)if(grounded.has(key(p.at))){dist.set(key(p.at),0);queue.push(p.at);}
 for(let i=0;i<queue.length;i++){const n=dist.get(key(queue[i]));for(const q of neighbors(queue[i])){const k=key(q);if(backing.has(k)&&!dist.has(k)){dist.set(k,n+1);queue.push(q);}}}
 return {id:b.id,deck:deck.length,groundedRoots:deck.filter(p=>grounded.has(key(p.at))).length,reachable:dist.size,unreachable:deck.filter(p=>!dist.has(key(p.at))).map(p=>p.at),beyond5:deck.filter(p=>dist.has(key(p.at))&&dist.get(key(p.at))>5).map(p=>p.at),max:Math.max(0,...dist.values()),groundedPosts:ordered.filter(p=>p.groundedPost&&grounded.has(key(p.at))).length,postCells:ordered.filter(p=>p.groundedPost).length};
}
function connected(walk){const set=new Set(walk.map(key)),seen=new Set(),queue=[walk[0]];for(let i=0;i<queue.length;i++){const p=queue[i],k=key(p);if(seen.has(k)||!set.has(k))continue;seen.add(k);queue.push(...neighbors(p));}return seen.size===set.size;}
const inside=(p,r)=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i]);
const score=a=>a.unreachable.length+a.beyond5.length;
export function reinforceHearthsServiceBearing(original,maxPiers=8){
 if(!Number.isInteger(maxPiers)||maxPiers<1||maxPiers>8)throw Error('Bounded bearing repair only');
 let b=original,before=auditHearthsServiceBearing(b),audit=before,piers=[];
 const protectedFloor=new Set(original.portals.flatMap(p=>[p.at,...neighbors(p.at)]).map(key));
 for(let step=0;step<maxPiers;step++){
  const map=new Map(b.placements.map(p=>[key(p.at),p])),walk=new Set(b.walkable.map(key)),deck=b.placements.filter(p=>p.roofBacking),backing=new Set(deck.map(p=>key(p.at))),bad=new Set([...audit.unreachable,...audit.beyond5].map(key)),candidates=[];
  for(const p of deck){const [x,y,z]=p.at,k=key([x,1,z]);if(!bad.has(key(p.at))||!walk.has(k)||protectedFloor.has(k)||!b.rooms.some(r=>inside([x,1,z],r))||map.get(key([x,0,z]))?.role!=='foundation')continue;
   const cells=[];let safe=true;for(let j=1;j<y;j++){const q=map.get(key([x,j,z]));if(q&&!structural(q)){safe=false;break;}if(!q)cells.push({at:[x,j,z],role:'support',asset:'live:wood',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},groundedPost:true,bearingSuccessor:'HB6-S24'});}
   if(!safe||!cells.length)continue;
   const seen=new Set([key(p.at)]),q=[{at:p.at,d:0}];let gain=0;for(let i=0;i<q.length;i++){const a=q[i];if(bad.has(key(a.at)))gain++;if(a.d===5)continue;for(const v of neighbors(a.at)){const k=key(v);if(backing.has(k)&&!seen.has(k)){seen.add(k);q.push({at:v,d:a.d+1});}}}
   candidates.push({at:p.at,cells,gain});
  }
  candidates.sort((a,c)=>c.gain-a.gain||a.cells.length-c.cells.length||a.at[0]-c.at[0]||a.at[2]-c.at[2]);
  let chosen=false;
  for(const c of candidates){const k=key([c.at[0],1,c.at[2]]),walkable=b.walkable.filter(p=>key(p)!==k);if(!connected(walkable)||!b.rooms.every(r=>walkable.some(p=>inside(p,r))))continue;
   const next={...b,placements:[...b.placements,...c.cells],walkable},result=auditHearthsServiceBearing(next);
   if(score(result)>=score(audit)||result.unreachable.length>audit.unreachable.length)continue;
   b=next;audit=result;piers.push({at:c.at,cells:c.cells.length});chosen=true;break;
  }
  if(!chosen)break;
 }
 return {id:original.id,original,effective:b,before,after:audit,piers,quotaDelta:0};
}
