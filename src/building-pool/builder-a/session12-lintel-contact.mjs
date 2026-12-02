export function inspectLintelContacts(bp,api){
 const k=(x,y,z)=>[x,y,z].join(','),g=(x,z)=>x+','+z,cell=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v])),floors=new Set(bp.voxels.filter(v=>v.kind==='floor').map(v=>g(v.x,v.z)));
 const oak=api.resolvePack2BuilderAsset('pack2:013',0);if(!oak.shape.boxes.some(b=>b.join(',')==='0,0,0,1,1,1'))throw Error('actual full face absent');
 const solid=(x,y,z)=>cell.get(k(x,y,z))?.material==='pack2:013',opens=new Map(bp.openings.map(o=>[k(o.x,o.y,o.z),o])),seen=new Set(),rows=[];
 for(const o of bp.openings){const oid=k(o.x,o.y,o.z);if(seen.has(oid))continue;let possibilities=[];
  for(const [dx,dz] of [[1,0],[0,1]]){let x=o.x,z=o.z;
   const same=(x,z)=>opens.get(k(x,o.y,z))?.type===o.type;
   while(same(x-dx,z-dz)){x-=dx;z-=dz;}let run=[];while(same(x,z)){run.push([x,z]);x+=dx;z+=dz;}
   const first=run[0],last=run[run.length-1],lintelY=o.type==='window'?o.y+1:o.y+o.clearHeightCells;
   const ends=[[first[0]-dx,first[1]-dz],[last[0]+dx,last[1]+dz]];
   const jambs=ends.map(([x,z])=>Array.from({length:lintelY},(_,i)=>i+1).every(y=>solid(x,y,z)));
   const lintel=run.every(([x,z])=>solid(x,lintelY,z));
   const exteriorNormal=o.type==='internal-doorway'||run.every(([x,z])=>{const nx=dz,nz=dx;return (!floors.has(g(x+nx,z+nz))&&floors.has(g(x-nx,z-nz)))||(!floors.has(g(x-nx,z-nz))&&floors.has(g(x+nx,z+nz)));});
   possibilities.push({axis:[dx,dz],run,ends,jambs,lintel,lintelY,exteriorNormal,qualified:jambs.every(Boolean)&&lintel&&exteriorNormal});
  }
  const q=possibilities.find(p=>p.qualified);if(q){for(const [x,z] of q.run)seen.add(k(x,o.y,z));rows.push({type:o.type,at:[o.x,o.y,o.z],...q});}else{seen.add(oid);rows.push({type:o.type,at:[o.x,o.y,o.z],qualified:false,possibilities});}
 }
 return {id:bp.id,openingCells:bp.openings.length,qualifiedCells:rows.filter(r=>r.qualified).reduce((s,r)=>s+r.run.length,0),qualifiedRuns:rows.filter(r=>r.qualified).length,unresolved:rows.filter(r=>!r.qualified).length,rows};
}
