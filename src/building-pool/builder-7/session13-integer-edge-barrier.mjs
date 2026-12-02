// Builder 7 only. Deterministic alternate integer side-anchored barrier, not native safety/load approval.
export function integerEdgeBarrier(b,e,g,n,r,p,validate){
 const k=v=>v.join(","),cells=new Map(b.placements.map(c=>[k(c.at),c])),full=p.pack2Shape(59,0).boxes,eps=1e-8;
 if(JSON.stringify(full)!=="[[0,0,0,1,1,1]]")throw Error("full cell producer mismatch");
 const make=(at,session,role="support")=>({at,role,asset:"pack2:013",orientation:"none",occupancy:{kind:"unresolved",bounds:null,reason:"Exact isolated full-cell producer; native mount/load pending"},session});
 const put=(at,session)=>{if(cells.has(k(at)))throw Error("duplicate predecessor "+at);cells.set(k(at),make(at,session))};
 for(const at of [...e.guards,...e.piers.flatMap(x=>x.added)])put(at,"11");
 const removed=new Set([...e.removed,...n.piers.flatMap(x=>x.lost)].map(k)),walk=b.walkable.filter(v=>!removed.has(k(v))),walkSet=new Set(walk.map(k));
 const bounds=v=>[...v,...v.map(x=>x+1)],over=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>eps),body=walk.map(([x,y,z])=>[x+.2,y,z+.2,x+.8,y+1.78,z+.8]),sweeps=[],guard=g.admitted.flatMap(x=>x.boxes);
 for(const f of b.architecturalIdentity.routeWitnesses)for(let i=1;i<f.route.length;i++){const a=f.route[i-1],d=f.route[i],t=f.transitions[i-1];sweeps.push([a[0]+.2,a[1],a[2]+.2,a[0]+.8,t[1]+1.78,a[2]+.8],[Math.min(t[0],d[0])+.2,t[1],Math.min(t[2],d[2])+.2,Math.max(t[0],d[0])+.8,t[1]+1.78,Math.max(t[2],d[2])+.8])}
 const [ex,ey,ez]=b.portals[0].at;sweeps.push([ex+.70,ey,ez-.78,ex+1.30,ey+1.78,ez+1.78]);
 const counts={changedBody:0,changedSweep:0,changedGuard:0,candidateBody:0,candidateSweep:0,candidateGuard:0,anchor:0,newTop:0},changed=[],admitted=[],rejected=[];
 const check=(at,prefix)=>{const q=bounds(at);for(const a of body){counts[prefix+"Body"]++;if(over(q,a))return "body"}for(const a of sweeps){counts[prefix+"Sweep"]++;if(over(q,a))return "sweep"}for(const a of guard){counts[prefix+"Guard"]++;if(over(q,a))return "prior guard"}return null};
 for(const at of n.piers.flatMap(x=>x.added)){const reason=check(at,"changed");if(reason)throw Error("changed S12 physical regression "+at+" "+reason);put(at,"12");changed.push(at)}
 const solid=c=>c&&(c.asset.startsWith("live:")||c.asset==="pack2:013");
 for(const {edge} of r.rejected){
  const [x,y,z]=edge.from,[X,Y,Z]=edge.to,anchor=[x,y-1,z],foot=[X,y-1,Z],wall=[X,y,Z],cap=[X,y+1,Z],stack=[foot,wall,cap];let reason=null;
  counts.anchor++;
  if(Y!==y||Math.abs(X-x)+Math.abs(Z-z)!==1||!solid(cells.get(k(anchor)))||!walkSet.has(k(edge.from)))reason="missing exact lateral full-face anchor or retained standing witness";
  if(!reason&&stack.some(v=>v.some((a,i)=>!Number.isInteger(a)||a<0||a>=[b.footprint.width,b.footprint.height,b.footprint.depth][i])))reason="bounds";
  if(!reason&&stack.some(v=>cells.has(k(v))))reason="occupied source";
  if(!reason)for(const at of stack){reason=check(at,"candidate");if(reason)break;}
  // A newly accessible top can relocate a fall hazard rather than close it.
  if(!reason)for(const v of walk){counts.newTop++;if(Math.abs(v[1]-(y+2))<=1&&Math.abs(v[0]-X)+Math.abs(v[2]-Z)<=1){reason="potential accessible unqualified new top";break}}
  if(reason){rejected.push({edge,reason});continue}
  for(const at of stack)cells.set(k(at),make(at,"13",at===foot?"support":"wall"));
  admitted.push({edge,anchor,stack,sourceOnly:true,loadApproved:false});
 }
 const blueprint={...b,placements:[...cells.values()],walkable:walk,architecturalIdentity:{...b.architecturalIdentity,supportedSurfaceCount:walk.length-new Set(b.architecturalIdentity.routeWitnesses.flatMap(f=>f.transitions.map(k))).size,session13:{sourceOnly:true,structuralApproved:false}}};
 validate(blueprint);
 if(!b.placements.every(c=>cells.get(k(c.at))===c))throw Error("original changed");
 return {id:b.id,changed,admitted,rejected,counts,graph:walk.length,original:b.placements.length,schema:true,sourceOnly:true,nativeApproval:false};
}
