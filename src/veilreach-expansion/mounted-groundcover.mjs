import {veilreachGroundcoverId} from '../veilreach/flora.mjs';
import {BLOCK,worldKey} from '../voxel.mjs';
import {runtimeSectionForY} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {planArchipelagoGroundcover} from './frontier-groundcover.mjs';

export function mountArchipelagoGroundcover(prior,readRoot){
  const plants=planArchipelagoGroundcover(prior);
  if(!plants.length)return null;
  const cells=new Map(),sections=new Map();
  for(const {plant,cell:[x,y,z]} of plants){
    const id=veilreachGroundcoverId(plant.id),root=prior.get(x,y-1,z);
    if(!id||root===BLOCK.AIR||prior.get(x,y,z)!==BLOCK.AIR)return null;
    cells.set(worldKey(x,y,z),{id,root});
    const chunk=Math.floor(x/16)+','+Math.floor(z/16);
    sections.set(chunk,(sections.get(chunk)??0)|1<<(runtimeSectionForY(y)-1));
  }

  const registry=createUpperNaturalRegistry();
  const generator='mythwrought-upper-veilreach-frontier-lattice-groundcover-v1';
  const sourceVersion='celestial-frontier-lattice-groundcover-v1';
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
  return Object.freeze({...prior,...source,sectionMask,groundcover:plants});
}
