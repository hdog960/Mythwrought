import {createSkylands,VEILREACH_SOURCE_V2} from '../veilreach/generation.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {runtimeSectionForY} from '../world-height.mjs';
import {placeWindcutGate,windcutGateBlock} from './windcut-gate.mjs';

// An isolated candidate for a future fresh-world profile.
export function createCelestialFrontierSource(seed){
  const inherited=createSkylands(seed,VEILREACH_SOURCE_V2);
  const gate=placeWindcutGate(inherited);
  const masks=new Map();
  function sectionMask(cx,cz,cachedOnly=false){
    const inheritedMask=inherited.sectionMask(cx,cz,cachedOnly);
    if(inheritedMask===undefined)return undefined;
    const x0=cx*16,z0=cz*16;
    if(!gate||gate.x<x0-gate.radius||gate.x>x0+16+gate.radius||
       gate.z<z0-gate.radius||gate.z>z0+16+gate.radius)return inheritedMask;
    const key=x0+','+z0;
    if(!masks.has(key)){
      if(cachedOnly)return undefined;
      let mask=0;
      for(let x=x0;x<x0+16;x++)for(let z=z0;z<z0+16;z++)
        for(let y=gate.floor-22;y<=gate.floor+27;y++){
          const bit=1<<(runtimeSectionForY(y)-1);
          if(!(mask&bit)&&windcutGateBlock(gate,x,y,z))mask|=bit;
        }
      masks.set(key,mask);
    }
    return inheritedMask|masks.get(key);
  }
  return Object.freeze({
    seed,gate,sectionMask,supportedCells:inherited.supportedCells,
    get(x,y,z){
      if(gate&&Math.abs(x-gate.x)<=gate.radius&&Math.abs(z-gate.z)<=gate.radius&&
         y>=gate.floor-22&&y<=gate.floor+27){
        const rock=windcutGateBlock(gate,x,y,z);
        if(rock)return rock;
      }
      return inherited.get(x,y,z);
    }
  });
}

export function openCelestialFrontierSource(seed){
  const generator='mythwrought-upper-veilreach-frontier-v1';
  const sourceVersion='celestial-frontier-windcut-v1';
  const terrain=createCelestialFrontierSource(seed),registry=createUpperNaturalRegistry();
  registry.register(generator,sourceVersion,profile=>({
    ...profile,
    get:terrain.get,
    occupied(key){
      const [cx,cz,section]=key.slice(4).split(',').map(Number);
      return Boolean(terrain.sectionMask(cx,cz)&1<<section);
    },
    revision:()=>1
  }));
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,generator,sourceVersion,seed});
  return Object.freeze({...source,gate:terrain.gate,supportedCells:terrain.supportedCells,sectionMask:terrain.sectionMask});
}
