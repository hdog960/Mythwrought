import {createSkylands,VEILREACH_SOURCE_V2} from '../veilreach/generation.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {runtimeSectionForY} from '../world-height.mjs';
import {placeWindcutGate,windcutGateBlock} from './windcut-gate.mjs';
import {placeGleamstepRavine,gleamstepBlock} from './gleamstep-ravine.mjs';

export function createCelestialFrontierSource(seed,{gleamstep=false}={}){
  const inherited=createSkylands(seed,VEILREACH_SOURCE_V2);
  const gate=placeWindcutGate(inherited);
  const ravine=gleamstep?placeGleamstepRavine(inherited,gate):null;
  const formations=[];
  if(gate)formations.push({site:gate,block:windcutGateBlock,minY:gate.floor-22,maxY:gate.floor+27});
  if(ravine)formations.push({site:ravine,block:gleamstepBlock,minY:ravine.floor-20,maxY:ravine.floor+25});
  const masks=new Map();
  function sectionMask(cx,cz,cachedOnly=false){
    const inheritedMask=inherited.sectionMask(cx,cz,cachedOnly);
    if(inheritedMask===undefined)return undefined;
    const x0=cx*16,z0=cz*16;
    const key=x0+','+z0;
    if(masks.has(key))return inheritedMask|masks.get(key);
    let mask=0,intersects=false;
    for(const {site,block,minY,maxY} of formations){
      if(site.x<x0-site.radius||site.x>x0+16+site.radius||
         site.z<z0-site.radius||site.z>z0+16+site.radius)continue;
      if(cachedOnly)return undefined;
      intersects=true;
      for(let x=x0;x<x0+16;x++)for(let z=z0;z<z0+16;z++)
        for(let y=minY;y<=maxY;y++){
          const bit=1<<(runtimeSectionForY(y)-1);
          if(!(mask&bit)&&block(site,x,y,z))mask|=bit;
        }
    }
    if(intersects)masks.set(key,mask);
    return inheritedMask|mask;
  }
  return Object.freeze({
    seed,gate,ravine,sectionMask,supportedCells:inherited.supportedCells,
    get(x,y,z){
      for(const {site,block,minY,maxY} of formations){
        if(y<minY||y>maxY||Math.abs(x-site.x)>site.radius||Math.abs(z-site.z)>site.radius)continue;
        const rock=block(site,x,y,z);
        if(rock)return rock;
      }
      return inherited.get(x,y,z);
    }
  });
}

export function openCelestialFrontierSource(seed,{gleamstep=false}={}){
  const generator=gleamstep?'mythwrought-upper-veilreach-frontier-v2':'mythwrought-upper-veilreach-frontier-v1';
  const sourceVersion=gleamstep?'celestial-frontier-gleamstep-v1':'celestial-frontier-windcut-v1';
  const terrain=createCelestialFrontierSource(seed,{gleamstep}),registry=createUpperNaturalRegistry();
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
  return Object.freeze({...source,gate:terrain.gate,ravine:terrain.ravine,
    supportedCells:terrain.supportedCells,sectionMask:terrain.sectionMask});
}
