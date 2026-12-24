/** A deeper paired front aperture retains its authored north entry and two-column throat. */
export function sourcePairedRecess(blueprint) {
  if(!['greenhouse','bathhouse','farm-barn'].includes(blueprint?.category)||!Array.isArray(blueprint.placements)||!Array.isArray(blueprint.walkable))return null;
  const doors=blueprint.portals?.filter(p=>p.from==='outside');
  if(doors?.length!==1)return null;
  const p=doors[0],[x,y,z]=p.at??[];
  if(!p.passable||p.opening!=='three-high paired aperture'||!Number.isSafeInteger(x)||x<1||x+1>=blueprint.footprint?.width||y!==1||![3,4].includes(z))return null;
  const room=blueprint.rooms?.find(r=>r.id===p.to);
  const claims=new Map(blueprint.placements.map(cell=>[cell.at.join(),cell]));
  const walk=new Set(blueprint.walkable.map(at=>at.join()));
  const reserved=blueprint.footprintReservations?.flatMap(r=>r.extraCells)??[];
  if(!room||!Array.isArray(room.min)||!Array.isArray(room.max))return null;
  for(const a of [x,x+1]) {
    if(![a,1,z+1].every((n,i)=>n>=room.min[i]&&n<room.max[i]))return null;
    if(blueprint.placements.some(({at})=>at[0]===a&&at[2]>=0&&at[2]<z)||
       blueprint.walkable.some(at=>at[0]===a&&at[2]>=0&&at[2]<z)||
       reserved.some(at=>at[0]===a&&at[2]>=0&&at[2]<=z+1))return null;
    for(const b of [z,z+1]) {
      const floor=claims.get([a,0,b].join());
      if(!walk.has([a,1,b].join())||!['floor','foundation'].includes(floor?.role)||floor.occupancy?.kind!=='full-cell'||
         [1,2,3].some(h=>claims.has([a,h,b].join())))return null;
    }
  }
  return {at:[x,y,z],secondaryX:x+1,outerTreads:z-1};
}

export function deepPairedRecess(blueprint){const proof=sourcePairedRecess(blueprint);return blueprint?.category==="greenhouse"&&proof?.at[2]===4?proof:null;}

/** Natural, simultaneous two-wide treads; no editable cells are returned. */
export function verifyDeepPairedTreads({anchor,readBearing,isClear,depth=4}) {
  if(![3,4].includes(depth))return null;
  const [x,feet,z]=anchor, checked=[];
  let previous=feet;
  for(let offset=1;offset<=depth;offset++){
    const b=z-offset, primary=readBearing(x,b), secondary=readBearing(x+1,b);
    if(!primary||!secondary||primary.water||secondary.water||
      !Number.isSafeInteger(primary.topY)||primary.topY!==secondary.topY)return null;
    const y=primary.topY+1;
    if((offset===1&&y!==feet)||Math.abs(y-previous)>1)return null;
    for(const a of [x,x+1]){
      const cells=[[a,y-1,b],[a,y,b],[a,y+1,b],[a,y+2,b]];
      if(cells.some((at,i)=>!isClear(at,i===0)))return null;
      checked.push(...cells);
    }
    previous=y;
  }
  return checked;
}

