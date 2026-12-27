/** Derive one actual authored bare opening, including a side-facing recessed portal.
 * No side is guessed: the inward cell must be in its named room, the exterior
 * shaft must be entirely unoccupied/unreserved and its original floor intact. */
export function authoredBareRecessFacing(blueprint){
  if(!Array.isArray(blueprint?.placements)||!Array.isArray(blueprint.walkable))return null;
  const portals=blueprint.portals?.filter(p=>p.from==='outside');
  if(portals?.length!==1||!portals[0].passable||portals[0].opening!=='two-high-physical-opening')return null;
  const {at:[x,y,z],to}=portals[0],{width,depth}=blueprint.footprint??{};
  if(y!==1||![x,z,width,depth].every(Number.isSafeInteger)||x<0||z<0||x>=width||z>=depth)return null;
  const room=blueprint.rooms?.find(r=>r.id===to);if(!room)return null;
  const cells=new Map(blueprint.placements.map(p=>[p.at.join(),p])),walk=new Set(blueprint.walkable.map(p=>p.join()));
  const floor=p=>{const c=cells.get([p[0],0,p[2]].join());return c&&['floor','foundation'].includes(c.role)&&c.occupancy?.kind==='full-cell';},clear=p=>!cells.has(p.join())&&!cells.has([p[0],2,p[2]].join());
  if(!floor([x,y,z])||!clear([x,y,z]))return null;
  const dirs=[['north',0,-1,z],['east',1,0,width-1-x],['south',0,1,depth-1-z],['west',-1,0,x]];
  const proven=[];
  for(const [facing,dx,dz,inset]of dirs){
    if(inset<1||inset>4)continue;
    const inward=[x-dx,y,z-dz];if(!inward.every((n,i)=>n>=room.min[i]&&n<room.max[i])||!walk.has(inward.join())||!floor(inward)||!clear(inward))continue;
    const shaft=new Set(Array.from({length:inset},(_,i)=>[x+dx*(i+1),z+dz*(i+1)].join()));
    const inShaft=([a,,b])=>shaft.has([a,b].join());
    if(blueprint.placements.some(c=>inShaft(c.at))||blueprint.walkable.some(inShaft)||blueprint.footprintReservations?.some(r=>r.extraCells?.some(inShaft)))continue;
    proven.push({facing,inset});
  }
  return proven.length===1?proven[0]:null;
}


