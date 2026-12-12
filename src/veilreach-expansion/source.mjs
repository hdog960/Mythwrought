import {createSkylands,VEILREACH_SOURCE_V2} from '../veilreach/generation.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {runtimeSectionForY} from '../world-height.mjs';
import {GLEAMSTEP_RUSH_ID} from '../veilreach/flora.mjs';
import {placeWindcutGate,windcutGateBlock,windcutHollowBlock,windcutNeedlewalkBlock,needlewalkBlock} from './windcut-gate.mjs';
import {placeGleamstepRavine,gleamstepBlock} from './gleamstep-ravine.mjs';

export function createCelestialFrontierSource(seed,{gleamstep=false,rushes=false,surveyedSites,windcutHollow=false,needlewalk=false}={}){
  const inherited=createSkylands(seed,VEILREACH_SOURCE_V2);
  const gate=surveyedSites?surveyedSites.gate:placeWindcutGate(inherited);
  const ravine=surveyedSites?surveyedSites.ravine:(gleamstep||rushes?placeGleamstepRavine(inherited,gate):null);
  const formations=[];
  const spur=surveyedSites?.needlewalk;
  const gateBlock=spur?windcutNeedlewalkBlock:surveyedSites&&(windcutHollow||needlewalk)?windcutHollowBlock:windcutGateBlock;
  if(gate)formations.push({site:gate,block:gateBlock,minY:gate.floor-22,maxY:gate.floor+27});
  if(spur)formations.push({site:spur,block:needlewalkBlock,minY:spur.floor-24,maxY:spur.floor+17});
  const rushSeed=rushes||surveyedSites?seed:undefined;
  const ravineBlock=(site,x,y,z)=>gleamstepBlock(site,x,y,z,rushSeed);
  if(ravine)formations.push({site:ravine,block:ravineBlock,minY:ravine.floor-20,maxY:ravine.floor+25});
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
    seed,gate,ravine,sectionMask,...(surveyedSites&&needlewalk?{needlewalk:spur??null}:{}),
    supportedCells(x,y,z){
      if(rushSeed!==undefined&&ravine&&Math.abs(x-ravine.x)<=ravine.radius&&Math.abs(z-ravine.z)<=ravine.radius&&
         y>=ravine.floor&&y<=ravine.floor+25&&ravineBlock(ravine,x,y+1,z)===GLEAMSTEP_RUSH_ID)
        return [[x,y+1,z]];
      return inherited.supportedCells(x,y,z);
    },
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

export function openCelestialFrontierSource(seed,{gleamstep=false,rushes=false,surveyedSites,windcutHollow=false,needlewalk=false}={}){
  const version=surveyedSites?(needlewalk?6:windcutHollow?5:4):rushes?3:gleamstep?2:1;
  const generator='mythwrought-upper-veilreach-frontier-v'+version;
  const sourceVersion=['celestial-frontier-windcut-v1','celestial-frontier-gleamstep-v1','celestial-frontier-gleamstep-ecology-v1','celestial-frontier-surveyed-approaches-v1','celestial-frontier-windcut-hollow-v1','celestial-frontier-needlewalk-v1'][version-1];
  const terrain=createCelestialFrontierSource(seed,{gleamstep,rushes,surveyedSites,windcutHollow,needlewalk}),registry=createUpperNaturalRegistry();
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
    ...(version===6?{needlewalk:terrain.needlewalk}:{}),
    supportedCells:terrain.supportedCells,sectionMask:terrain.sectionMask});
}
