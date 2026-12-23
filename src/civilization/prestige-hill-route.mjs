import {BLOCK} from '../voxel.mjs';
import {PHYSICAL_MAX_Y,physicalCellY} from '../world-height.mjs';
import {settlementCellProtected,readSettlementPlotBearing} from './site-discovery.mjs';
import {findVillageConnection,verifyPavedVillageConnections} from './village-connection.mjs';
import {prepareVillageRoad,prepareTownRoad,prepareCityRoad,VILLAGE_ROAD_PAVING_ID} from './village-road.mjs';

const prepare={village:prepareVillageRoad,town:prepareTownRoad,city:prepareCityRoad};
const span=24;
const grid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger)&&physicalCellY(p[1]-3)&&physicalCellY(p[1]+2);
const xz=(x,z)=>x+','+z;
const samePoint=(a,b)=>a.every((n,i)=>n===b[i]);
const frozen=p=>Object.freeze([...p]);
const refuse=reason=>Object.freeze({ok:false,reason});

/** Developer proposal only. The caller owns immutable before/additions identity,
 * the endpoint proofs and reservation mask (including all functional areas).
 * Only original AIR occupied by this pad's inner support may receive new paving.
 * No exposed setter, installation, automatic support, or authority transfer. */
export function planPrestigeHillRoute({before,world,site,start,outlet,isCurrent,reserved,readOwnedSupport,verifyEndpoint,reuseWalkableApproach=false,retainedLanding}={}){
 try{
  if(!before||!world||before===world||!['get','getPack2State'].every(k=>typeof before[k]==='function'&&typeof world[k]==='function')||
    ![isCurrent,reserved,readOwnedSupport,verifyEndpoint].every(f=>typeof f==='function')||
    world.seed!==before.seed||(world.base??world)!==(before.base??before)||!site?.biome||!Object.hasOwn(prepare,site.classification)||
    typeof reuseWalkableApproach!=='boolean'||!grid(start)||!grid(outlet?.at)||!['retained-road','natural-outlet'].includes(outlet.kind))
    return refuse('unproved-hill-input');
  const end=outlet.at, [ax,ay,az]=start,[bx,by,bz]=end;
  const distance=Math.abs(ax-bx)+Math.abs(az-bz);
  if(distance<2||distance>span||Math.abs(ay-by)>span||!isCurrent())return refuse('outside-hill-route-bound');
  if(verifyEndpoint(start,'door')!==true||verifyEndpoint(end,outlet.kind)!==true)
    return refuse('unproved-hill-endpoint');
  const endId=before.get(bx,by-1,bz);
  if(world.get(bx,by-1,bz)!==endId||(outlet.kind==='retained-road'?
    endId!==VILLAGE_ROAD_PAVING_ID||!before.getPack2State(bx,by-1,bz)||
      JSON.stringify(world.getPack2State(bx,by-1,bz))!==JSON.stringify(before.getPack2State(bx,by-1,bz)):
    readSettlementPlotBearing(before,bx,bz,site.biome)?.topY!==by-1))
    return refuse('outlet-not-retained');

  // Separate bounded route-cell checks from the caller's full footprint halo.
  // All sampled water (not just source water) keeps its horizontal 1-cell halo.
  const wet=new Map();
  const water=(x,z,from)=>{
    const key=x+','+z+','+from;
    if(wet.has(key))return wet.get(key);
    let blocked=false;
    for(let y=from;y<=PHYSICAL_MAX_Y;y++){
      const id=before.get(x,y,z);
      if(!Number.isSafeInteger(id)||id===76){blocked=true;break;}
    }
    wet.set(key,blocked);return blocked;
  };
  // Optional one-cell natural landing is never an edit or permission. The
  // stock paver planner ends on it; the final readback includes the old road.
  let goal=end, landingBearing;
  if(retainedLanding!==undefined){
    if(outlet.kind!=='retained-road'||reuseWalkableApproach||!grid(retainedLanding))return refuse('unverified-natural-landing');
    const [x,y,z]=retainedLanding;
    if(Math.abs(x-bx)+Math.abs(z-bz)!==1||Math.abs(y-by)>1||samePoint(retainedLanding,start)||
       reserved(x,z)!==false||readOwnedSupport(x,z))return refuse('unverified-natural-landing');
    const check=()=>{
      const b=readSettlementPlotBearing(before,x,z,site.biome);
      if(!b||b.water||b.topY!==y-1||settlementCellProtected(before,x,y-1,z)||
         before.getPack2State(x,y-1,z)!==null||world.getPack2State(x,y-1,z)!==null||
         world.get(x,y-1,z)!==b.id||[y,y+1].some(j=>before.get(x,j,z)!==BLOCK.AIR||world.get(x,j,z)!==BLOCK.AIR||settlementCellProtected(before,x,j,z)))return null;
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(water(x+dx,z+dz,y-3))return null;
      return b;
    };
    landingBearing=check();
    if(!landingBearing)return refuse('unverified-natural-landing');
    goal=retainedLanding;
  }
  const pad=new Map();
  const addAt=(x,z)=>{
    const key=xz(x,z);
    if(pad.has(key))return pad.get(key);
    const r=readOwnedSupport(x,z);
    let row=null;
    if(r&&grid([x,r.at?.[1]+1,z])&&r.at[0]===x&&r.at[2]===z&&[0,1].includes(r.ring)&&
       Number.isSafeInteger(r.id)&&r.id!==BLOCK.AIR&&r.id!==76&&!reserved(x,z)){
      const y=r.at[1];
      if(before.get(x,y,z)===BLOCK.AIR&&world.get(x,y,z)===r.id){
        let clear=true;
        for(let j=y-2;j<=y+2;j++)if(settlementCellProtected(before,x,j,z)){clear=false;break;}
        for(let dz=-1;clear&&dz<=1;dz++)for(let dx=-1;dx<=1;dx++)
          if(water(x+dx,z+dz,y-2)){clear=false;break;}
        if(clear)row={at:frozen(r.at),id:r.id,ring:r.ring};
      }
    }
    pad.set(key,row);return row;
  };
  if(reuseWalkableApproach&&outlet.kind==='retained-road'&&reserved(ax,az)===false){
    // A reachable retained paver needs no replacement. Use only authentic
    // natural ground or additive hill support; reserve all other route cells.
    const connect=findVillageConnection(world,site,start,end,(x,z)=>reserved(x,z)!==false,{
      isCurrent,bearingColumnAt:(x,z)=>{
        if(x===bx&&z===bz)return {topY:by-1,id:endId};
        const added=addAt(x,z);
        const native=added?{topY:added.at[1],id:added.id}:readSettlementPlotBearing(before,x,z,site.biome);
        if(!native||native.water||!physicalCellY(native.topY-2)||world.get(x,native.topY,z)!==native.id)return null;
        for(let dy=1;dy<=2;dy++)if(world.get(x,native.topY+dy,z)!==BLOCK.AIR)return null;
        for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(water(x+dx,z+dz,native.topY-2))return null;
        return native;
      }
    });
    if(connect?.forward.ok&&connect.reverse.ok&&connect.route.length<=2*span&&
       connect.route.at(-1).every((v,i)=>v===end[i])&&verifyPavedVillageConnections(world,[connect.route]).ok&&isCurrent())
      return Object.freeze({ok:true,kind:'retained-approach',route:Object.freeze(connect.route.map(frozen)),
        paving:Object.freeze([]),supports:Object.freeze([])});
  }

  const [gx,gy,gz]=goal, atGoal=(x,z)=>x===gx&&z===gz;
  const search=findVillageConnection(world,site,start,goal,(x,z)=>!atGoal(x,z)&&!addAt(x,z),{
    isCurrent,bearingColumnAt:(x,z)=>atGoal(x,z)?landingBearing??{topY:by-1,id:endId}:
      addAt(x,z)&&readSettlementPlotBearing(world,x,z,site.biome)
  });
  if(!isCurrent())return refuse('stale-hill-route');
  if(!search?.forward.ok||!search?.reverse.ok||search.route.length>2*span||
    search.route.at(-1)?.some((v,i)=>v!==goal[i]))return refuse('no-stock-hill-connection');
  const road=prepare[site.classification](world,{site,routes:[search.route],reserved:(x,z)=>!addAt(x,z),
    retainNaturalApproaches:true});
  if(!road?.cells.length||!road.isCurrent()||!isCurrent())return refuse('no-additive-paving');
  if(road.cells.some(p=>{const r=addAt(p.at[0],p.at[2]);return !r||r.at[1]!==p.at[1]||r.id!==p.prior;}))
    return refuse('paving-would-replace-retained-world');

  const overlay=new Map(road.cells.map(p=>[p.at.join(','),p.state]));
  const paved=new Proxy({}, {get(_,k){
    if(k==='get')return (x,y,z)=>overlay.get([x,y,z].join(','))?.id??world.get(x,y,z);
    if(k==='getPack2State')return (x,y,z)=>overlay.get([x,y,z].join(','))??world.getPack2State(x,y,z);
    const value=Reflect.get(world,k,world);
    return typeof value==='function'?value.bind(world):value;
  }});
  const complete=retainedLanding?[...search.route,end]:search.route;
  if(!verifyPavedVillageConnections(paved,[complete]).ok)return refuse('paved-hill-navigation');
  if(!isCurrent())return refuse('stale-hill-route');
  const supports=search.route.slice(1,-1).map(([x,,z])=>Object.freeze(addAt(x,z)));
  return Object.freeze({ok:true,route:Object.freeze(complete.map(frozen)),
    paving:road.cells,supports:Object.freeze(supports),...(retainedLanding&&{retainedLanding:frozen(retainedLanding)})});
 }catch{return refuse('unproved-hill-input');}
}
