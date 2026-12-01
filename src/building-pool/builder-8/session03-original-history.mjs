// Exact predicate bodies from M2P 654f9a7b8765f7a0392e9c2136517803c66ba643 and Wave2 732b72c118a89142ccf9c2812161cb563d41eaf5; original thresholds and size gate retained.
function d4(b,mirror,rotation){
 const out=new Set(),{width:w,depth:d}=b.footprint;
 for(const p of b.placements){
  let[x,y,z]=p.at;if(mirror)x=w-1-x;
  if(rotation===1)[x,z]=[z,w-1-x];
  if(rotation===2)[x,z]=[w-1-x,d-1-z];
  if(rotation===3)[x,z]=[d-1-z,x];
  out.add([x,y,z,p.role].join('/'));
 }
 return out;
}

const basePoints=b=>b.placements?
 b.placements.filter(p=>p.role==='foundation').map(p=>[p.at[0],p.at[2]]):
 b.voxels.filter(p=>p.kind==='floor').map(p=>[p.x,p.z]);
function normalized(points){
 const x=Math.min(...points.map(v=>v[0])),z=Math.min(...points.map(v=>v[1]));
 return new Set(points.map(([a,b])=>(a-x)+','+(b-z)));
}
function d4IoU(a,b){
 const B=normalized(b);let maximum=0;
 for(let mirror=0;mirror<2;mirror++)for(let turn=0;turn<4;turn++){
  const A=normalized(a.map(([xx,zz])=>{let x=mirror?-xx:xx,z=zz;
   for(let i=0;i<turn;i++){const tmp=x;x=-z;z=tmp;}return [x,z];}));
  let intersection=0;for(const point of A)if(B.has(point))intersection++;
  maximum=Math.max(maximum,intersection/(A.size+B.size-intersection));
 }
 return maximum;
}

export function compareOriginal1BPredicates(candidate,other){const floorScore=d4IoU(basePoints(candidate),basePoints(other));const left=d4(candidate,false,0),roleScores=[];let roleSkipped=0;if(candidate.category===other.category){for(const mirror of [false,true])for(let rot=0;rot<4;rot++){const t=d4(other,mirror,rot);if(Math.abs(left.size-t.size)>Math.max(left.size,t.size)*.25){roleSkipped++;continue;}let intersection=0;for(const p of left)if(t.has(p))intersection++;roleScores.push({mirror,rot,iou:intersection/(left.size+t.size-intersection)});}}return {candidate:candidate.id,other:other.id,floorScore,floorPass:floorScore<.85,roleScores,roleSkipped,rolePass:roleScores.length?roleScores.every(x=>x.iou<.89):null};}

