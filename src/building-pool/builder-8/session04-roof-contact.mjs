// Physical positive-area contact graph; not engineering load certification.
export function inspectRaisedRoof(bp,p2,p3){
 const oak=p2.pack2Shape(59,0).boxes;if(oak.length!==1||oak[0].join(',')!=='0,0,0,1,1,1')throw Error('oak producer changed');
 const key=(x,y,z)=>[x,y,z].join(','), m=new Map(bp.placements.map(p=>[p.at.join(','),p])),full=new Map(bp.placements.filter(p=>p.asset==='pack2:013'||(p.role==='foundation'&&p.asset==='live:stone'&&p.occupancy.bounds.join(',')==='0,0,0,1,1,1')).map(p=>[p.at.join(','),p]));
 const dist=new Map(),queue=[];for(const [k,p] of full)if(p.role==='foundation'){dist.set(k,0);queue.push(p.at);}
 let contacts=0;for(let i=0;i<queue.length;i++){const a=queue[i],d=dist.get(a.join(','));for(let ax=0;ax<3;ax++)for(let s of [-1,1]){const n=[...a];n[ax]+=s;const k=n.join(',');if(!full.has(k))continue;contacts++;if(!dist.has(k)){dist.set(k,d+1);queue.push(n);}}}
 let roofCells=0,baseContacts=0,roofBoxes=0,maxPath=0,direct=0,unsupported=[],heightCounts={};
 for(const p of bp.placements.filter(p=>p.role==='roof')){roofCells++;const [x,y,z]=p.at,boxes=p3.pack3ShapeForId(86+Number(p.asset.split(':')[1])).boxes;roofBoxes+=boxes.length;heightCounts[y]=(heightCounts[y]||0)+1;const b=boxes.filter(b=>b[1]===0&&b[3]>b[0]&&b[5]>b[2]);const below=key(x,y-1,z);if(!full.has(below)||!dist.has(below)||!b.length){unsupported.push(p.at);continue;}baseContacts+=b.length;maxPath=Math.max(maxPath,dist.get(below)+1);if(Array.from({length:y},(_,j)=>key(x,j,z)).every(k=>full.has(k)))direct++;}
 return {id:bp.id,roofCells,baseContacts,roofBoxes,fullCells:full.size,groundConnected:dist.size,directedContactChecks:contacts,maxPath,direct,unsupported,heightCounts,scope:'full-cell positive-face connectivity and actual roof base contacts; no structural load claim'};
}

