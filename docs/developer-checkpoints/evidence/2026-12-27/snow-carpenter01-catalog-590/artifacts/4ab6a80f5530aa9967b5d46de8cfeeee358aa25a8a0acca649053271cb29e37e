import {BLOCK,BODY_HEIGHT,BODY_RADIUS,worldKey} from '../voxel.mjs';
import {observeExpeditionIsland} from '../veilreach-expansion/frontier-expedition-quests.mjs';
import {frontierProgressAchievements} from '../veilreach-expansion/frontier-progress-achievements.mjs';
import {openGameplayTransactions} from './gameplay-transactions.mjs';

export const frontierRouteGeneration='adventure:frontier-routes';
const actorId='player:veilreach';
const spanKind='frontier-route-segment-completed';
const islandKind='frontier-site-visited';
const lockwater='veilreach:achievement:lockwater-pair';
export const frontierRouteAwards=new Set(frontierProgressAchievements.filter(({id,requires})=>
  id===lockwater||requires.every(({kind})=>kind===spanKind)).map(({id})=>id));
const definitions=frontierProgressAchievements.filter(({id})=>frontierRouteAwards.has(id));
const samePose=(a,b)=>a.x===b.x&&a.feet===b.feet&&a.z===b.z;
const text=JSON.stringify;

function spanSource(archipelago,islands,source){
  const [from,to]=source.split(':');
  const span=archipelago.spans.find(row=>row.from===from&&row.to===to||row.from===to&&row.to===from);
  if(!span)return null;
  const direction=Math.sign(islands.get(to)[span.axis]-islands.get(from)[span.axis]);
  const point=along=>span.axis==='x'?[along,span.constant]:[span.constant,along];
  const start=direction===1?span.start:span.stop,end=direction===1?span.stop:span.start;
  return {source,kind:spanKind,from:point(start),to:point(end),span,start,end,direction};
}

function routeSources(archipelago,cavernId){
  const sources=new Map();
  if(!archipelago)return sources;
  const islands=new Map(archipelago.islands.map(row=>[row.id,row]));
  const whiteglass=cavernId==='whiteglass-needle'?frontierProgressAchievements.find(({id})=>
    id==='veilreach:achievement:beneath-the-east-eye'):null;
  const required=whiteglass?[...definitions,{...whiteglass,requires:whiteglass.requires.filter(({kind})=>kind===spanKind)}]:
    definitions;
  for(const definition of required){
    const rows=definition.requires.map(({source,kind})=>{
      if(kind===islandKind){
        const island=islands.get(source.replace('veilreach:island:',''));
        return island?{source,kind,point:[island.x,island.floor+1,island.z]}:null;
      }
      return spanSource(archipelago,islands,source);
    });
    if(rows.every(Boolean)){
      for(const [index,row] of rows.entries()){
        sources.set(row.source,{...row,prior:definition.id===lockwater?rows[index-1]?.source:null});
      }
    }
  }
  return sources;
}

function routeProof(row){
  const {source,kind,point,from,to}=row;
  return kind===islandKind?{source,kind,point}:{source,kind,from,to};
}

export function naturalFooting(world,base,player,resident,allowDescent=false){
  if(!player.onGround&&!allowDescent)return false;
  // A descent can pass above the next tread before landing. Verify the
  // unchanged terrain under the full collision footprint.
  const feet=player.onGround?Math.round(player.feet):player.feet;
  if(Math.abs(feet-player.feet)>.025)return false;
  const floor=Math.ceil(feet-(player.onGround ? .025 : 2.35))-1;
  const head=Math.floor(feet+BODY_HEIGHT-.00001);
  let supported=false;
  for(let x=Math.floor(player.x-BODY_RADIUS);x<=Math.floor(player.x+BODY_RADIUS-.00001);x++){
    for(let z=Math.floor(player.z-BODY_RADIUS);z<=Math.floor(player.z+BODY_RADIUS-.00001);z++){
      for(let height=floor;height<=head;height++){
        const cell=[x,height,z],original=base.naturalAndLandmarkBlock(...cell);
        if(!resident(...cell)||world.get(...cell)!==original||
           world.edits?.has(worldKey(...cell))||world.getPack2State?.(...cell)||
           world.pack3Runtime?.get?.(cell)||world.manual14Layer?.get?.(cell)||world.pack5Layer?.cell?.(cell))return false;
        if(original!==BLOCK.AIR){
          if(height+1>feet+.025)return false;
          supported=true;
        }
      }
    }
  }
  return supported;
}

function createRouteWitness(world,base,sources,resident,canClaim){
  const spans=[...sources.values()].filter(row=>row.kind===spanKind);
  let last=null,trip=null;
  const reset=()=>{last=null;trip=null;};
  const onLane=(row,pose)=>{
    const {span}=row;
    return Math.abs(pose[span.across]-span.constant-.5)<=1.05&&
      pose[span.axis]>=span.start&&pose[span.axis]<span.stop+1&&
      pose.feet>=Math.min(span.floor,span.endFloor)+.93&&
      pose.feet<=Math.max(span.floor,span.endFloor)+1.08;
  };
  return {
    reset,
    sample(before,after,result,dt){
      if((last&&!samePose(before,last))||result.jumped||result.windStart||!(dt>0&&dt<=.05)||
         Math.hypot(after.x-before.x,after.z-before.z)>5.5*dt+.03||
         Math.abs(after.feet-before.feet)>1.05){reset();return null;}
      last={x:after.x,feet:after.feet,z:after.z};
      if(trip){
        const {route}=trip;
        const along=Math.floor(after[route.span.axis]);
        if(!onLane(route,after)||route.direction*(along-trip.progress)>1||
           !naturalFooting(world,base,after,resident,true))trip=null;
        else{
          if(route.direction*(along-trip.progress)===1)trip.progress=along;
          if(along===route.end&&after.onGround){trip=null;return route;}
        }
        return null;
      }
      for(const route of spans){
        const {axis}=route.span;
        if(!canClaim(route)||Math.floor(before[axis])!==route.start||
           !onLane(route,before)||!onLane(route,after)||
           route.direction*(after[axis]-before[axis])<.001||
           !naturalFooting(world,base,before,resident))continue;
        trip={route,progress:route.start};
        break;
      }
      return null;
    },
  };
}

export function createFrontierSpanWitness(world,source,resident){
  const base=world.base??world,archipelago=base.celestialFrontierArchipelago;
  if(!archipelago)return null;
  const row=spanSource(archipelago,new Map(archipelago.islands.map(island=>[island.id,island])),source);
  if(!row)return null;
  const witness=createRouteWitness(world,base,new Map([[source,row]]),resident,()=>true);
  return Object.freeze({
    proof:Object.freeze(routeProof(row)),
    sample:(before,after,result,dt)=>witness.sample(before,after,result,dt)?.source===source,
    reset:witness.reset,
  });
}

export async function openFrontierRouteOwner({indexedDB,world,readPlayer,resident,isCurrent}){
  const base=world.base??world,archipelago=base.celestialFrontierArchipelago;
  const sourceVersion=base.upperSourceProfile?.sourceVersion,profileId=base.generationProfile?.generator;
  const sources=routeSources(archipelago,base.celestialFrontierCavern?.id);
  if(!sources.size||!sourceVersion||!profileId||!isCurrent())return null;
  const scope={worldId:'world:'+base.seed,profileId,generation:frontierRouteGeneration};
  const actorScope={...scope,actorId};
  const geography={archipelago,get:(...cell)=>base.naturalAndLandmarkBlock(...cell)};
  const queue=new Map();
  let recorded=new Map(),pending=false;
  const canClaim=route=>!recorded.has(route.source)&&!queue.has(route.source)&&(!route.prior||recorded.has(route.prior));
  const witness=createRouteWitness(world,base,sources,resident,canClaim);
  function decodeState(raw){
    const ids=JSON.parse(raw),seen=new Set();
    return Array.isArray(ids)&&ids.every(id=>{
      const row=sources.get(id);
      if(!row||seen.has(id)||(row.prior&&!seen.has(row.prior)))return false;
      seen.add(id);
      return true;
    })?ids:null;
  }
  function requestFor(row,revision){
    return {actorId,source:row.kind,sourceRevision:sourceVersion,attemptId:row.source,
      expectedRevision:revision,evidence:text(routeProof(row))};
  }
  const store=await openGameplayTransactions({indexedDB,scope,initialState:'[]',canInitialize:isCurrent,
    readContext:()=>({...actorScope,mode:'survival',active:isCurrent(),writable:isCurrent()}),
    validateState:raw=>Boolean(decodeState(raw)),
    plan(request,raw){
      const ids=decodeState(raw),row=queue.get(request.attemptId);
      if(!row||ids.includes(row.source)||(row.prior&&!ids.includes(row.prior))||
         !sameRequest(request,requestFor(row,ids.length)))return null;
      return {claim:row.source,state:text([...ids,row.source]),outcome:request.evidence};
    },
  });
  function sameRequest(request,expected){
    return Object.keys(expected).every(key=>request[key]===expected[key]);
  }
  async function refresh(){
    const snapshot=await store.snapshot();
    if(!snapshot.ok)return false;
    const {state,receipts}=JSON.parse(snapshot.raw),ids=decodeState(state);
    if(receipts.length!==ids.length)return false;
    const next=new Map();
    for(const [index,receipt] of receipts.entries()){
      const row=sources.get(ids[index]),request=requestFor(row,index);
      if(receipt.claim!==row.source||receipt.revision!==index+1||receipt.outcome!==request.evidence||
         !sameRequest(receipt.request,request))return false;
      next.set(row.source,Object.freeze({source:row.source,kind:row.kind,revision:receipt.revision}));
    }
    recorded=next;
    for(const source of recorded.keys())queue.delete(source);
    return true;
  }
  try{
    const loaded=await store.read();
    if(!loaded.ok&&loaded.reason==='missing-profile')await store.initialize();
    if(!await refresh())throw Error('Frontier routes could not be recovered');
  }catch(error){
    store.close();
    throw error;
  }
  return Object.freeze({
    sampleMovement(before,after,result,dt){
      if(!readPlayer()){witness.reset();return;}
      const found=witness.sample(before,after,result,dt);
      if(found)queue.set(found.source,found);
    },
    resetMovement:witness.reset,
    readEvidence(){
      return isCurrent()?{scope:actorScope,sourceVersion,receipts:[...recorded.values()]}:null;
    },
    advance(){
      if(pending||!isCurrent())return null;
      if(archipelago.id==='lockwater-courts'){
        const found=observeExpeditionIsland(geography,world,readPlayer(),resident);
        const route=sources.get(found?.id);
        if(route?.kind===islandKind&&canClaim(route))queue.set(route.source,route);
      }
      const row=queue.values().next().value;
      if(!row)return null;
      pending=true;
      const request=requestFor(row,recorded.size);
      return store.commit(request).catch(()=>store.recover(request)).then(async result=>
        await refresh()&&result.ok&&!result.replayed).finally(()=>{pending=false;});
    },
    dispose:store.close,
  });
}
