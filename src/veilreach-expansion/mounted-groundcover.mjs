import {HOLLOW_LANTERNCAP_ID,veilreachBotanicalId,veilreachGroundcoverId} from '../veilreach/flora.mjs';
import {BLOCK,raycast,worldKey} from '../voxel.mjs';
import {runtimeSectionForY} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {planArchipelagoGroundcover} from './frontier-groundcover.mjs';
import {planArchipelagoFlora} from './frontier-archipelago-flora.mjs';
import {sampleFrontierFlora} from './frontier-flora.mjs';

export const WINDCUT_LANTERNCAP_SOURCE='celestial-frontier-windcut-lanterncap-v1';

export function mountWindcutLanterncaps(prior,readRoot){
  const {x:gx,z:gz,floor}=prior.gate;
  const y=floor+1, entries=[];
  for(let x=gx+13;x<=gx+19;x++)for(let z=gz-8;z<=gz+7;z++){
    const plant=sampleFrontierFlora(prior,x,y,z);
    if(plant?.id==='veilreach:flora:hollow-lanterncap')entries.push(Object.freeze({plant,cell:Object.freeze([x,y,z]),
      root:prior.get(x,y-1,z)}));
  }
  const source=mountRootedPlants(prior,readRoot,entries,{blockId:()=>HOLLOW_LANTERNCAP_ID,
    generator:'mythwrought-upper-veilreach-frontier-lanterncap-v1',sourceVersion:WINDCUT_LANTERNCAP_SOURCE});
  return source?Object.freeze({...source,lanterncaps:Object.freeze(entries)}):null;
}

export function mountArchipelagoGroundcover(prior,readRoot){
  const plants=planArchipelagoGroundcover(prior);
  const source=mountRootedPlants(prior,readRoot,plants,{blockId:plant=>veilreachGroundcoverId(plant.id),
    generator:'mythwrought-upper-veilreach-frontier-lattice-groundcover-v1',sourceVersion:'celestial-frontier-lattice-groundcover-v1'});
  return source?Object.freeze({...source,groundcover:plants}):null;
}

function sampleLegacyPlants(prior){
  const rows=[];
  function scan({x,z,floor},minX,maxX,maxZ,minY,maxY){
    for(let dx=minX;dx<=maxX;dx++)for(let dz=-maxZ;dz<=maxZ;dz++)for(let dy=minY;dy<=maxY;dy++){
      const cell=[x+dx,floor+dy,z+dz],plant=sampleFrontierFlora(prior,...cell);
      if(plant)rows.push(Object.freeze({plant,cell:Object.freeze(cell)}));
    }
  }
  if(prior.gate)scan(prior.gate,-6,20,14,1,1);
  if(prior.ravine)scan(prior.ravine,-22,22,13,3,22);
  return rows;
}

export function mountArchipelagoBotany(prior,readRoot){
  const {id}=prior.archipelago;
  const groundcover=planArchipelagoGroundcover(prior);
  const legacyPlants=sampleLegacyPlants(prior);
  const botany=Object.freeze([...planArchipelagoFlora(prior),...legacyPlants]);
  const lanterncaps=Object.freeze(legacyPlants.filter(({plant})=>plant.id==='veilreach:flora:hollow-lanterncap')
    .map(({plant,cell})=>Object.freeze({plant,cell,root:prior.get(cell[0],cell[1]-1,cell[2])})));
  const source=mountRootedPlants(prior,readRoot,[...groundcover,...botany],{
    blockId:plant=>veilreachBotanicalId(plant.id),generator:'mythwrought-upper-veilreach-frontier-botany-'+id+'-v1',
    sourceVersion:'celestial-frontier-botany-'+id+'-v1',
  });
  return source?Object.freeze({...source,botany,groundcover,lanterncaps}):null;
}

export function observeMountedRarePlant(world,player,eye,direction,isResident){
  const base=world.base??world,botany=base.celestialFrontierBotany;
  if(!botany?.length||!player?.onGround)return null;
  const cell=raycast(world,eye,direction,4)?.hit;
  if(!cell)return null;
  const [x,y,z]=cell,root=[x,y-1,z];
  const observed=botany.find(row=>row.plant.rare&&row.cell.every((coordinate,axis)=>coordinate===cell[axis]));
  if(!observed||world.get(...cell)!==veilreachBotanicalId(observed.plant.id))return null;
  for(const point of [cell,root]){
    if(!isResident(...point)||world.edits?.has(worldKey(...point))||
       world.getPack2State?.(...point)||world.pack3Runtime?.get?.(point)||
       world.manual14Layer?.get?.(point)||world.pack5Layer?.cell?.(point)||
       world.get(...point)!==base.naturalAndLandmarkBlock(...point))return null;
  }
  return {id:observed.plant.id.replace('veilreach:flora:','plant-'),point:cell};
}

function mountRootedPlants(prior,readRoot,plants,{blockId,generator,sourceVersion}){
  if(!plants.length)return null;
  const cells=new Map(),sections=new Map();
  for(const {plant,cell:[x,y,z]} of plants){
    const id=blockId(plant),root=prior.get(x,y-1,z);
    if(!id||root===BLOCK.AIR||prior.get(x,y,z)!==BLOCK.AIR)return null;
    cells.set(worldKey(x,y,z),{id,root});
    const chunk=Math.floor(x/16)+','+Math.floor(z/16);
    sections.set(chunk,(sections.get(chunk)??0)|1<<(runtimeSectionForY(y)-1));
  }

  const registry=createUpperNaturalRegistry();
  function sectionMask(cx,cz,cachedOnly){
    const inherited=prior.sectionMask(cx,cz,cachedOnly);
    return inherited===undefined?inherited:inherited|(sections.get(cx+','+cz)??0);
  }
  registry.register(generator,sourceVersion,profile=>({
    ...profile,
    get(x,y,z){
      const plant=cells.get(worldKey(x,y,z));
      return plant&&readRoot(x,y-1,z)===plant.root?plant.id:prior.get(x,y,z);
    },
    occupied(key){
      const [cx,cz,section]=key.slice(4).split(',').map(Number);
      return Boolean(sectionMask(cx,cz)&1<<section);
    },
    revision:()=>1,
  }));
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,generator,sourceVersion,seed:prior.profile.seed});
  return Object.freeze({...prior,...source,sectionMask});
}
