// A nominated grove is not a requirement to cut. Only whole previously
// authenticated groups may be retained or removed. The stock exact candidate
// must be rechecked in its raw world if no nominated tree intersects it.
const key=(x,z)=>x+','+z;
export function retainDisjointTheaterGrove({grove,candidate,road,setbacks,gapFills=[]}){
 if(!grove?.ok||!Array.isArray(grove.record?.cells)||!grove.record.cells.length)return null;
 const {min,max}=candidate.plan.bounds;
 if(![min,max].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger))||
    !Number.isSafeInteger(setbacks)||setbacks<0)return null;
 const lanes=new Set([...candidate.approaches.flat(),...road.route,...gapFills.map(c=>c.at)].map(([x,,z])=>key(x,z)));
 const retained=new Set();
 for(const cell of grove.record.cells){
  if(!Array.isArray(cell)||cell.length!==4||!cell.every(Number.isSafeInteger))return null;
  const [x,,z]=cell;
  if(lanes.has(key(x,z))||x>=min[0]-setbacks&&x<max[0]+setbacks&&z>=min[2]-setbacks&&z<max[2]+setbacks)return null;
  retained.add(key(x,z));
 }
 return retained;
}
