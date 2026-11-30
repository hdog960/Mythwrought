// Source-only conditional interior pair assembly; no world writes.
export const BODY=Object.freeze({radius:.28,height:1.78});
const key=(x,y,z)=>[x,y,z].join(',');
const intersects=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-5&&a[i]<b[i+3]-1e-5);
export function planInteriorPairs(bp,spec,api){
 const occupied=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),openings=new Set(bp.openings.filter(o=>o.type==='internal-doorway').map(o=>key(o.x,o.y,o.z))),pairs=[],unresolved=[];
 for(const [axis,n,a,b,gates] of spec.partitions){
  if(gates.length!==2||gates[1]!==gates[0]+1)throw Error('unsupported partition gate layout');
  const points=gates.map(v=>axis==='x'?[n,2,v]:[v,2,n]),id=points.map(p=>p.join(',')).join('|');
  if(!points.every(p=>openings.has(key(...p))))throw Error('missing authored opening');
  const center=[(points[0][0]+points[1][0]+1)/2,2,(points[0][2]+points[1][2]+1)/2],dx=axis==='x'?1:0,dz=1-dx,lateral=dx?2:0,r=BODY.radius,h=BODY.height;
  const sweep=[center[0]-dx*1.0-r,2,center[2]-dz*1.0-r,center[0]+dx*1.0+r,2+h,center[2]+dz*1.0+r];
  const nearby=[];for(let x=Math.floor(sweep[0]);x<=Math.floor(sweep[3]);x++)for(let y=2;y<=3;y++)for(let z=Math.floor(sweep[2]);z<=Math.floor(sweep[5]);z++)if(occupied.has(key(x,y,z)))nearby.push([x,y,z,x+1,y+1,z+1]);
  if(nearby.some(v=>intersects(v,sweep))){unresolved.push({id,reason:'source obstacle'});continue;}
  const yaw=dx?1:0,options=[];
  for(const turns of [[yaw,(yaw+2)%4],[(yaw+2)%4,yaw]]){
   const panels=points.flatMap((p,i)=>[0,1].map(dy=>({at:[p[0],p[1]+dy,p[2]],rotation:turns[i],symbol:'pack2:020'})));
   const boxes=open=>panels.flatMap(l=>api.resolvePack2BuilderAsset(l.symbol,l.rotation,{open}).shape.boxes.map(b=>b.map((v,i)=>v+l.at[i%3])));
   const closed=boxes(false),opened=boxes(true),intervals=closed.filter(b=>b[1]<2+h&&b[4]>2).map(b=>[b[lateral],b[lateral+3]]).sort((a,b)=>a[0]-b[0]);let end=points[0][lateral],gap=0;for(const [lo,hi] of intervals){gap=Math.max(gap,lo-end);end=Math.max(end,hi)}gap=Math.max(gap,points[1][lateral]+1-end);
   if(!opened.some(b=>intersects(b,sweep))&&closed.some(b=>intersects(b,sweep))&&gap<2*r)options.push({id,panels,closed,opened,center,sweep,gap});
  }
  if(options.length)pairs.push(options[0]);else unresolved.push({id,reason:'no static clear hinge pairing'});
 }
 return {id:bp.id,pairs,unresolved,quotaDelta:0,sourceOnly:true};
}
// Pure isolated atomic state transition. Reject invalid body AABBs or a destination-state overlap.
export function transitionPair(pair,state,nextOpen,bodies=[]){
 if(typeof state?.open!=='boolean'||typeof nextOpen!=='boolean'||!Array.isArray(bodies)||bodies.some(b=>!Array.isArray(b)||b.length!==6||!b.every(Number.isFinite)||[0,1,2].some(i=>b[i]>=b[i+3])))return {ok:false,state,reason:'invalid state/body'};
 const boxes=nextOpen?pair.opened:pair.closed;
 if(bodies.some(b=>boxes.some(v=>intersects(v,b))))return {ok:false,state,reason:'body overlaps destination'};
 return {ok:true,state:{open:nextOpen,panels:pair.panels.map(p=>({...p,open:nextOpen}))}};
}
