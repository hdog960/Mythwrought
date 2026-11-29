// FD3/4 physical waypoints for existing geometry, not a player controller,
// key grant, discovery mechanism or gate authority. Only admitted gates enter
// the route; the caller must still observe actual terrain and player movement.
// Search only the existing two-room/corridor footprint, with full-height
// standing clearance. No geometry changes, jumps, key grants or teleport.
function horizontalPoints(a,b,view){
 const y=a.y+1,key=(x,z)=>x+","+z,start=[a.x,a.z],end=[b.x,b.z],loX=Math.min(a.outer.x0,b.outer.x0),hiX=Math.max(a.outer.x1,b.outer.x1),loZ=Math.min(a.outer.z0,b.outer.z0),hiZ=Math.max(a.outer.z1,b.outer.z1);
 const valid=(x,z)=>x>=loX&&x<=hiX&&z>=loZ&&z<=hiZ&&view.cell(x,y-1,z)===1&&view.cell(x,y,z)===2&&view.cell(x,y+1,z)===2;
 const dx=Math.sign(b.x-a.x),dz=Math.sign(b.z-a.z);
 if(Array.from({length:31},(_,i)=>valid(a.x+dx*i,a.z+dz*i)).every(Boolean))return [[dx?"x":"z",(dx?b.x:b.z)+.5]];
 if(!valid(...start)||!valid(...end))return null;
 const queue=[start],prev=new Map([[key(...start),null]]),goal=key(...end);
 for(let i=0;i<queue.length&&!prev.has(goal);i++){
  const [x,z]=queue[i];for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){const q=[x+u,z+v],k=key(...q);if(prev.has(k)||!valid(...q))continue;prev.set(k,[x,z]);queue.push(q);if(queue.length>4096)throw Error("route search budget");}
 }
 if(!prev.has(goal))return null;
 const path=[];for(let q=end;q;){path.push(q);q=prev.get(key(...q));}path.reverse();
 const points=[];let prior=null;
 for(let i=1;i<path.length;i++){const [x,z]=path[i],axis=x!==path[i-1][0]?"x":"z",target=(axis==="x"?x:z)+.5;if(axis===prior)points[points.length-1]=[axis,target];else points.push([axis,target]);prior=axis;}
 return points;
}
export function physicalRoute(graph,base,furnished,from,to,openIds=[]){
 if(base.dungeonId!==graph.dungeonId||base.layoutDigest!==graph.digest||!Array.isArray(openIds)||new Set(openIds).size!==openIds.length||openIds.some(id=>!furnished.gates.some(g=>g.id===id)))throw Error("route identity");
 const view=furnished.view(openIds),rooms=new Map(base.rooms.map(q=>[q.id,q])),open=new Set(openIds),edges=new Map(base.corridors.concat(base.stairs).map(e=>[e.id,e])),adj=new Map([...rooms.keys()].map(id=>[id,[]]));
 if(!rooms.has(from)||!rooms.has(to))throw Error("route room");
 for(const e of graph.edges){if(!edges.has(e.id)||!adj.has(e.a)||!adj.has(e.b))throw Error("route edge");if((e.kind==="stair"||e.kind==="hidden")&&!open.has(e.id))continue;adj.get(e.a).push([e.b,e.id]);adj.get(e.b).push([e.a,e.id]);}
 const queue=[from],prev=new Map([[from,null]]);
 for(let i=0;i<queue.length&&!prev.has(to);i++)for(const [id,edge] of adj.get(queue[i]))if(!prev.has(id)){prev.set(id,{from:queue[i],edge});queue.push(id);}
 if(!prev.has(to))return null;
 const chain=[];for(let id=to;id!==from;){const p=prev.get(id);chain.push({from:p.from,to:id,id:p.edge});id=p.from;}chain.reverse();
 const legs=chain.map(l=>{const e=edges.get(l.id),q=rooms.get(l.to);let points;
  if(e.kind==="stair"){
   const ascend=l.from===e.lower;
   const low=[["x",e.x-7.5],["z",e.z+.5]],high=[["x",e.x+6.5],["z",e.z+.5]];
   points=[...(ascend?low:high),["x",ascend?e.x+6.5:e.x-7.5],["z",e.z-4.5],["x",e.x+.5]];
  }else points=horizontalPoints(rooms.get(l.from),q,view);
  if(!points)return null;
  return Object.freeze({...l,kind:e.kind,feet:q.y+1,points:Object.freeze(points.map(p=>Object.freeze(p)))});
 });
 if(legs.some(l=>l===null))return null;
 return Object.freeze({from,to,legs:Object.freeze(legs)});
}
