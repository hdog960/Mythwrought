// B4 S16 actual source-defined cube and shingle producer contact graph. Geometric connectivity is not engineering load/span approval.
export function auditTradeGeometry(b,{masonry,planks,shingles}){
 const fail=(ok,msg)=>{if(!ok)throw Error(b.id+': '+msg);};
 const full=boxes=>boxes.some(x=>x.every((v,i)=>v===[0,0,0,1,1,1][i]));
 fail(full(masonry)&&full(planks),'actual full-cube producer contract');
 const key=(x,y,z)=>[x,y,z].join(','),q=(x,z)=>[x,z].join(','),dirs=[[1,0],[-1,0],[0,1],[0,-1]],map=new Map(b.voxels.map(v=>[key(v.x,v.y,v.z),v]));
 const cube=(x,y,z)=>['pack1:002','pack2:013'].includes(map.get(key(x,y,z))?.material);
 fail(map.size===b.voxels.length,'duplicate cells');
 const decks=b.voxels.filter(v=>v.y===6&&v.material==='pack2:013'),covers=b.voxels.filter(v=>v.y===7&&v.material==='pack3:023');
 const deckSet=new Set(decks.map(v=>q(v.x,v.z))),grounded=[],gaps=[],dist=new Map();let verticalChecks=0,roofContacts=0,roofBoxes=0,contactArea=0,edgeChecks=0;
 for(const v of decks){let gap=0;for(let y=0;y<6;y++){verticalChecks++;if(!cube(v.x,y,v.z))gap++;}if(gap===0){grounded.push(q(v.x,v.z));dist.set(q(v.x,v.z),0);}else gaps.push({x:v.x,z:v.z,missing:gap});}
 for(const v of covers){fail(cube(v.x,v.y-1,v.z),'roof cover without deck');const base=shingles.filter(bb=>bb[1]===0&&bb[3]>bb[0]&&bb[5]>bb[2]);fail(base.length===1,'nonunique basal shingle contact');roofContacts++;roofBoxes+=shingles.length;contactArea+=(base[0][3]-base[0][0])*(base[0][5]-base[0][2]);}
 const queue=[...grounded];for(let i=0;i<queue.length;i++){const [x,z]=queue[i].split(',').map(Number);for(const [dx,dz] of dirs){edgeChecks++;const n=q(x+dx,z+dz);if(deckSet.has(n)&&!dist.has(n)){dist.set(n,dist.get(queue[i])+1);queue.push(n);}}}
 fail(dist.size===deckSet.size,'ungrounded deck component');
 const walk=new Set();for(const v of b.voxels.filter(v=>v.kind==='floor'))if([2,3,4].every(y=>!map.has(key(v.x,y,v.z))))walk.add(q(v.x,v.z));
 const entrances=b.openings.filter(o=>o.type==='entrance'),doors=b.openings.filter(o=>o.type==='entrance'||o.type==='internal-doorway');const first=q(entrances[0].x,entrances[0].z),reached=new Set([first]),route=[first];fail(walk.has(first),'blocked entry');let routeChecks=0;
 for(let i=0;i<route.length;i++){const [x,z]=route[i].split(',').map(Number);for(const [dx,dz] of dirs){routeChecks++;const n=q(x+dx,z+dz);if(walk.has(n)&&!reached.has(n)){reached.add(n);route.push(n);}}}
 for(const t of b.routeTargets)fail(reached.has(q(t.x,t.z)),'unreachable '+t.name);for(const o of doors)fail(reached.has(q(o.x,o.z)),'unreachable opening');
 return {id:b.id,cells:map.size,rooms:b.rooms.length,windows:b.openings.filter(o=>o.type==='window').length,entrances:entrances.length,internal:doors.length-entrances.length,walk:reached.size,routeChecks,deckCells:deckSet.size,groundedColumns:grounded.length,nonverticalColumns:gaps.length,missingVerticalCells:gaps.reduce((n,g)=>n+g.missing,0),verticalChecks,roofContacts,roofBoxes,contactArea,edgeChecks,maxLateralDeckDistance:Math.max(...dist.values()),disconnectedDeckCells:deckSet.size-dist.size,physicalSpanQualified:false};
}
