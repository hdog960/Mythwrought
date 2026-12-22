// A doorway lane does not have to run straight. When the five cells ahead of a door are not walkable, these helpers look for
// a real dry way out on ground that nobody changes, using only the caller's own bearing reads. They choose cells to try.
// They never write, grade, clear or approve anything: the stock road, walk, receiver and hill planners still decide.
const sides=[[0,-1],[1,0],[-1,0],[0,1]];
const key=(x,z)=>x+','+z;

/** Whole cells between a column and the building's footprint. Zero or less is inside it. */
export const clearOf=({min,max},x,z)=>Math.max(min[0]-x,x-max[0]+1,min[1]-z,z-max[1]+1);

/** The natural walk that gets furthest from the building in a few cells. Each step is dry and at most one block.
 * Only the first `yard` cells may stay in the building's own setback: those are never paved. */
export function findNaturalLane({start:[u,v],footprint,setback,feetAt,open,fewest=5,most=7,away=3,yard=3}){
  const first=open(u,v)?feetAt(u,v):null;
  if(first===null)return null;
  const queue=[{at:[u,first,v],count:1,prior:null}],seen=new Set([key(u,v)]);
  let best=null,reach=away-1;
  for(let i=0;i<queue.length;i++){
    const here=queue[i],[x,feet,z]=here.at,distance=clearOf(footprint,x,z);
    if(here.count>=fewest&&distance>reach){best=here;reach=distance;}
    if(here.count===most)continue;
    for(const [dx,dz] of sides){
      const a=x+dx,b=z+dz,k=key(a,b),gap=clearOf(footprint,a,b);
      if(seen.has(k)||gap<1||here.count>=yard&&gap<=setback||!open(a,b))continue;
      const next=feetAt(a,b);
      if(next===null||Math.abs(next-feet)>1)continue;
      seen.add(k);
      queue.push({at:[a,next,b],count:here.count+1,prior:here});
    }
  }
  const lane=[];
  for(let cell=best;cell;cell=cell.prior)lane.unshift(cell.at);
  return best?lane:null;
}

// The stock receiver takes at most five approach cells and nine road points. Neither is stretched here.
export const maxApproachCells=5,maxPadSteps=11;

/** Ways off a raised pad onto level natural ground, nearest first. The walk follows the pad's one-cell edge from the door and
 * leaves at the first untouched cell within one step of the pad. `edge` counts the cells that stand on the pad. */
export function findHillWaysOut({start:[u,v],footprint,padFeet,feetAt,open,limit=3,out=[0,-1]}){
  if(!sides.some(([x,z])=>x===out[0]&&z===out[1])) return [];
  if(out[0]!==0||out[1]!==-1){
    // Rotate into the same north-door local basis, then return only world cells.
    const [a,b]=out,toLocal=(x,z)=>[-b*x+a*z,-a*x-b*z],toWorld=(x,z)=>[-b*x-a*z,a*x-b*z];
    const corners=[footprint.min[0],footprint.max[0]-1].flatMap(x=>
      [footprint.min[1],footprint.max[1]-1].map(z=>toLocal(x,z)));
    const bounds={min:[0,1].map(i=>Math.min(...corners.map(c=>c[i]))),
      max:[0,1].map(i=>Math.max(...corners.map(c=>c[i]))+1)};
    return findHillWaysOut({start:toLocal(u,v),footprint:bounds,padFeet,limit,
      feetAt:(x,z)=>feetAt(...toWorld(x,z)),open:(x,z)=>open(...toWorld(x,z))})
      .map(way=>({...way,path:way.path.map(([x,y,z])=>{const [a,b]=toWorld(x,z);return [a,y,b];})}));
  }
  const {min,max}=footprint,onPad=(x,z)=>{const feet=open(x,z)?feetAt(x,z):null;return feet!==null&&feet<=padFeet;},ways=[];
  for(const side of [1,-1]){
    const edge=[];
    for(let step=0,x=u,z=v;step<=maxPadSteps&&onPad(x,z);step++){
      edge.push([x,padFeet,z]);
      for(const [dx,dz] of sides){
        const a=x+dx,b=z+dz;
        if(clearOf(footprint,a,b)!==2||step===0&&side<0||!open(a,b))continue;
        const feet=feetAt(a,b);
        if(feet===null||Math.abs(feet-padFeet)>1)continue;
        const beyond=findNaturalLane({start:[a,b],footprint,setback:1,feetAt,open,fewest:4,most:6,away:4,yard:0});
        if(beyond)ways.push({edge:edge.length,path:[...edge.map(at=>[...at]),...beyond]});
      }
      const corner=side>0?max[0]:min[0]-1;
      if(x!==corner)x+=side;else z++;
      if(z>max[1])break;
    }
  }
  return ways.sort((a,b)=>a.edge-b.edge||b.path.length-a.path.length).slice(0,limit);
}

/** How many cells the stock receiver can cut from the floor up in each contact column. It cuts authored and walkable cells
 * only, and refuses a column when natural ground is left standing above them, so a deeper hill there can never pass. */
export function authoredCutDepth(blueprint,foundations){
  const levels=new Map(),add=([x,y,z])=>{const k=key(x,z);if(!levels.has(k))levels.set(k,new Set());levels.get(k).add(y);};
  blueprint.placements.forEach(cell=>add(cell.at));
  (blueprint.footprintReservations??[]).forEach(item=>item.extraCells.forEach(add));
  blueprint.walkable.forEach(([x,y,z])=>[y-1,y,y+1].forEach(level=>add([x,level,z])));
  return foundations.map(([x,z])=>{const own=levels.get(key(x,z));let depth=0;while(own?.has(depth))depth++;return depth;});
}

/** True when a pad would meet the very cell that already refused another one. The stock brush reads a platform cell the same
 * way for every pad, so only an identical refusal is skipped. A Snow protrusion may be loose cover, so it is always retried. */
export function meetsBrushRefusal({reason,at,padY},pad,biome){
  if(!at||pad.footprint.min[0]-1>at[0]||at[0]>pad.footprint.max[0]||pad.footprint.min[1]-1>at[2]||at[2]>pad.footprint.max[1])return false;
  if(reason==='protrusion')return biome!=='snow'&&at[1]>pad.padY&&at[1]<=pad.padY+pad.clearHeight;
  if(['protected-fill','unverified-fill'].includes(reason))return at[1]<=pad.padY;
  return reason==='no-solid-contact'&&pad.padY>=padY;
}
