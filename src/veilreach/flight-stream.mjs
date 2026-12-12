import {physicalBodyRegions,physicalRegionAt,runtimeMeshKey,runtimeSectionBounds,runtimeSectionForY,UPPER_MIN_Y,UPPER_SECTION_COUNT,upperOccupancy} from '../world-height.mjs';
import {UPPER_GPU_OWNERS,UPPER_RESIDENT_BYTES,upperGpuStats} from '../world-height-budget.mjs';
import {raycast} from '../voxel.mjs';

const maxOwners=25;
const maxLookaheadOwners=6;
const maxRetainedOwners=3;
const nearbyIslandRange=2;
const extendedIslandRange=nearbyIslandRange*2;
const downwardRays=[[0,0],[-.3,0],[.3,0],[0,-.28],[0,.28]];
export const extendedIslandView=feet=>Math.max(0,Math.min(1,(feet-48)/16));
const meshKey=({cx,cz,section})=>runtimeMeshKey(cx,cz,section);
const axisDistance=(v,min,max)=>Math.max(min-v,0,v-max);

function distanceToOwner(player,cx,cz,section){
  const {minY,maxY}=runtimeSectionBounds(section);
  return Math.hypot(axisDistance(player.x,cx*16,(cx+1)*16),
    axisDistance(player.feet+.89,minY,maxY+1),axisDistance(player.z,cz*16,(cz+1)*16));
}

// Consume the production Creative predictor's pending body samples, including
// its closer blocked pose. A point can span four columns and two Y sections.
export function veilreachFlightLookahead(requests,player){
  const candidates=new Map();
  for(const {point} of requests){
    for(const body of physicalBodyRegions({x:point.x,feet:point.y,z:point.z})??[]){
      if(body.kind!=='upper')continue;
      const section=body.section+1;
      candidates.set(body.key,{cx:body.cx,cz:body.cz,section,
        distance:distanceToOwner(player,body.cx,body.cz,section)});
    }
  }
  return new Map([...candidates].sort((a,b)=>a[1].distance-b[1].distance||
    a[0].localeCompare(b[0])).slice(0,maxLookaheadOwners));
}

// Reserve the real near surfaces in a downward view. Ground below an island
// must not win over an occupied island section simply because proximity picked
// owners above the view. Empty sky and genuine holes contribute no owner.
export function veilreachDownwardOwners(world,player,{eye,forward,right,up}){
  const owners=new Map();
  if(forward[1]>-.5||eye[1]<=UPPER_MIN_Y)return owners;
  const cx=Math.floor(player.x/16),cz=Math.floor(player.z/16),section=runtimeSectionForY(player.feet)??0;
  for(const [horizontal,vertical] of downwardRays){
    const direction=forward.map((v,i)=>v+horizontal*right[i]+vertical*up[i]);
    const toUpperFloor=(eye[1]-UPPER_MIN_Y)*Math.hypot(...direction)/-direction[1];
    const hit=raycast(world,eye,direction,Math.min(80,toUpperFloor));
    if(!hit)continue;
    const owner=physicalRegionAt(...hit.hit);
    if(owner?.kind!=='upper')continue;
    const ownerSection=owner.section+1;
    if(Math.max(Math.abs(cx-owner.cx),Math.abs(cz-owner.cz),Math.abs(section-ownerSection))>extendedIslandRange)continue;
    owners.set(owner.key,{cx:owner.cx,cz:owner.cz,section:ownerSection,occupied:true});
    if(owners.size>=3)break;
  }
  return owners;
}

export function planVeilreachFlightStream(world,player,desired,bodyKeys,lookahead,chunks,rangeProbes,downward){
  const selected=new Map();
  const compatibilityGround=c=>c.section===0&&player.feet<=52&&
    Math.max(Math.abs(c.cx-Math.floor(player.x/16)),Math.abs(c.cz-Math.floor(player.z/16)))<=1;
  let occupiedOwners=0;
  function insert(owner){
    const key=meshKey(owner);
    if(selected.has(key)||selected.size>=maxOwners)return false;
    const occupied=owner.section>0&&Boolean(owner.occupied??upperOccupancy(world,key));
    if(occupied&&occupiedOwners>=UPPER_GPU_OWNERS)return false;
    selected.set(key,owner);
    occupiedOwners+=Number(occupied);
    return true;
  }
  for(const owner of desired)if(bodyKeys.has(meshKey(owner))||compatibilityGround(owner))insert(owner);
  if(lookahead)for(const owner of lookahead.values())insert(owner);
  if(downward)for(const owner of downward.values())insert(owner);

  // Only keep nearby, committed upper geometry outside the new base window.
  // This prevents lateral and diagonal boundary oscillation from refilling
  // the queue on each pass. Explicit lookahead always outranks retention.
  const baseKeys=new Set(desired.map(meshKey));
  const retained=[];
  for(const [key,chunk] of chunks){
    if(chunk.section<=0||!chunk.count||baseKeys.has(key))continue;
    const distance=distanceToOwner(player,chunk.x,chunk.z,chunk.section);
    if(distance<=18)retained.push({cx:chunk.x,cz:chunk.z,section:chunk.section,occupied:true,distance});
  }
  retained.sort((a,b)=>a.distance-b.distance||meshKey(a).localeCompare(meshKey(b)));
  let kept=0;
  for(const owner of retained){
    if(insert(owner))kept++;
    if(kept>=maxRetainedOwners)break;
  }
  const base=world.base??world;
  if(rangeProbes&&extendedIslandView(player.feet)>0&&base.skyIslandSectionMask){
    for(const owner of desired)if(owner.section>0&&owner.occupied)insert(owner);
  }
  if(rangeProbes&&occupiedOwners<UPPER_GPU_OWNERS&&extendedIslandView(player.feet)>0&&base.skyIslandSectionMask){
    const cx=Math.floor(player.x/16),cz=Math.floor(player.z/16),active=runtimeSectionForY(player.feet)??0;
    const extended=[];
    const minSection=Math.max(1,active-extendedIslandRange),maxSection=Math.min(UPPER_SECTION_COUNT,active+extendedIslandRange);
    const windowMask=(1<<maxSection)-1&~((1<<(minSection-1))-1);
    for(let x=cx-extendedIslandRange;x<=cx+extendedIslandRange;x++){
      for(let z=cz-extendedIslandRange;z<=cz+extendedIslandRange;z++){
        const mask=base.skyIslandSectionMask(x,z,true);
        if(mask===undefined){
          rangeProbes.push({distance:axisDistance(player.x,x*16,(x+1)*16)**2+axisDistance(player.z,z*16,(z+1)*16)**2,
            check:()=>Boolean(base.skyIslandSectionMask(x,z)&windowMask)});
          continue;
        }
        if(!mask)continue;
        const horizontal=Math.max(Math.abs(x-cx),Math.abs(z-cz));
        for(let section=minSection;section<=maxSection;section++){
          if(Math.max(horizontal,Math.abs(section-active))<=nearbyIslandRange||!(mask&1<<(section-1)))continue;
          extended.push({cx:x,cz:z,section,occupied:true,distance:distanceToOwner(player,x,z,section)});
        }
      }
    }
    rangeProbes.sort((a,b)=>a.distance-b.distance);
    extended.sort((a,b)=>a.distance-b.distance||meshKey(a).localeCompare(meshKey(b)));
    for(const owner of extended){
      if(occupiedOwners>=UPPER_GPU_OWNERS||selected.size>=maxOwners)break;
      insert(owner);
    }
  }
  for(const owner of desired)insert(owner);
  return [...selected.values()];
}

// During atlas replacement, optional physical owners can wait for a safe
// exchange. Empty collision owners still occupy one residency slot.
export function veilreachCoveredExchange(chunks,wanted,hasVisual){
  const upper=upperGpuStats(chunks);
  let slot=chunks.size<maxOwners,upperSlot=upper.owners<UPPER_GPU_OWNERS;
  if(slot&&upperSlot)return {empty:true,occupied:true};
  for(const [key,owner] of chunks){
    if(wanted.has(key)||owner.count&&!hasVisual(key))continue;
    slot=true;
    if(owner.section>0&&owner.count+owner.waterCount>0)upperSlot=true;
    if(slot&&upperSlot)break;
  }
  return {empty:slot,occupied:slot&&upperSlot};
}

// Keep outgoing buffers resident until replacement geometry uploads. Select
// only the losses required to fit steady-state limits, preferring owners that
// already have a visual substitute. Admission still validates staging bytes.
export function planVeilreachRetirement(chunks,wanted,player,incoming,hasVisual=()=>false,protectedKeys=null){
  const upper=upperGpuStats(chunks);
  const incomingUpper=incoming.section>0?incoming.bytes:0;
  let total=chunks.size+1,owners=upper.owners+Number(incomingUpper>0),bytes=upper.bytes+incomingUpper;
  const fits=()=>total<=maxOwners&&owners<=UPPER_GPU_OWNERS&&bytes<=UPPER_RESIDENT_BYTES;
  if(fits())return [];
  const outgoing=[];
  for(const [key,owner] of chunks){
    if(protectedKeys?.has(key))continue;
    const optional=wanted.has(key);
    const safe=!owner.count||hasVisual(key);
    if(optional&&(!protectedKeys||!safe))continue;
    const upperBytes=owner.section>0?(owner.count+owner.waterCount)*36:0;
    outgoing.push({key,upperBytes,rank:safe?Number(optional):2,
      distance:distanceToOwner(player,owner.x,owner.z,owner.section)});
  }
  outgoing.sort((a,b)=>a.rank-b.rank||b.distance-a.distance||a.key.localeCompare(b.key));
  const retiring=[];
  for(const candidate of outgoing){
    if(!candidate.upperBytes&&(owners>UPPER_GPU_OWNERS||bytes>UPPER_RESIDENT_BYTES))continue;
    retiring.push(candidate.key);
    total--;
    owners-=Number(candidate.upperBytes>0);
    bytes-=candidate.upperBytes;
    if(fits())return retiring;
  }
  throw Error('Veilreach replacement cannot fit existing GPU residency budgets');
}
