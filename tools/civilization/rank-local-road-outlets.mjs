import {scanVillageConnection} from '../../src/civilization/village-connection.mjs';

const dir = {north:[0,-1], east:[1,0], south:[0,1], west:[-1,0]};
const point = p => Array.isArray(p) && [...p].every(Number.isSafeInteger);

/** A bounded set of distinct same-frontage outlets. This does not grade, pave or issue approval. */
export function rankLocalRoadOutlets({world, site, start, preferred, facing, column, reserved, blocked, isCurrent, route = scanVillageConnection, acceptRoute}) {
  if (!point(start) || start.length !== 3 || !point(preferred) || preferred.length !== 2 || !Object.hasOwn(dir,facing) ||
      ![column,reserved,blocked,isCurrent].every(x=>typeof x==='function')) throw new TypeError('Invalid local outlet inputs');
  const [dx,dz]=dir[facing], [ax,az]=preferred;
  const outcomes=[], eligible=[];
  for(const longitudinal of [0,-1,1,-2,2]) for(const lateral of [0,-1,1,-2,2]){
    if(!isCurrent())return {state:'interrupted',outcomes};
    const x=ax+dx*longitudinal-dz*lateral,z=az+dz*longitudinal+dx*lateral,at=[x,z];
    let reason;
    if((x-start[0])*dx+(z-start[2])*dz<=0)reason='not-outward';
    else if(reserved(x,z)!==false)reason='reserved-or-unknown';
    else {
      const bearing=column(x,z);
      if(bearing?.water)reason='water';
      else if(!Number.isSafeInteger(bearing?.topY))reason='missing-bearing';
      else if(blocked(x,bearing.topY,z)!==false)reason='protected-or-unknown';
      else eligible.push({at,end:[x,bearing.topY+1,z],rank:[Math.abs(longitudinal)+Math.abs(lateral),Math.abs(lateral),longitudinal,lateral]});
    }
    if(reason)outcomes.push({at,reason});
  }
  eligible.sort((a,b)=>{for(let i=0;i<a.rank.length;i++)if(a.rank[i]!==b.rank[i])return a.rank[i]-b.rank[i];return 0;});
  for(const {at,end} of eligible.slice(0,4)){
    if(!isCurrent())return {state:'interrupted',outcomes};
    const search=route(world,site,start,end,(x,z)=>reserved(x,z)!==false,{
      bearingColumnAt:column,isCurrent,detourMargin:12,canUseStep:(_from,[x,y,z])=>blocked(x,y-1,z)===false,
    });
    let step=search.next();
    while(!step.done&&isCurrent())step=search.next();
    if(!isCurrent())return {state:'interrupted',outcomes};
    const link=step.value;
    if(!link?.forward?.ok||!link?.reverse?.ok||!link.route?.length||
       link.route.at(-1)?.join()!==end.join()||
       link.route.some(([x,y,z],i)=>i>0&&(reserved(x,z)!==false||blocked(x,y-1,z)!==false))){
      outcomes.push({at,reason:'no-verified-two-way-road'});continue;
    }
    const accepted=acceptRoute?.(link);
    if(acceptRoute&&accepted!==true){outcomes.push({at,reason:typeof accepted==='string'?accepted:'stock-route-refused'});continue;}
    outcomes.push({at,reason:'verified-route'});
    return {state:'verified-route',end,link,outcomes};
  }
  return {state:eligible.length>4?'bounded-route-no-fit':'no-verified-outlet',outcomes};
}

// The already-mounted natural seed is index 0 only; every later node needs ordinary authority.
export const institutionRoadIntermediatesClear=(route,legal)=>route.every(([x,y,z],i)=>i===0||legal(x,y-1,z)===true);

// Native civic hills must produce a usable paved frontage, not merely one isolated paver in an otherwise walkable natural path.
export function hasAdjacentPavedFrontage(rows){
 if(!Array.isArray(rows)||rows.length<2)return false;
 const points=rows.map(r=>r?.at);if(points.some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isSafeInteger)))return false;
 const columns=new Map(points.map(([x,y,z])=>[x+','+z,y]));
 return points.some(([x,y,z])=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const n=columns.get((x+dx)+','+(z+dz));return Number.isSafeInteger(n)&&Math.abs(n-y)<=1;}));
}
