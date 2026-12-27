import {VEILREACH_GENERATOR,VEILREACH_V1_GENERATOR,isVeilreachGenerator} from '../environment-ground.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {createSkylands,VEILREACH_SOURCE_V1,VEILREACH_SOURCE_V2} from './generation.mjs';

export function createVeilreachSource(seed,generator=VEILREACH_GENERATOR){
  if(!isVeilreachGenerator(generator))throw TypeError('Unknown Veilreach generator');
  const sourceVersion=generator===VEILREACH_V1_GENERATOR?VEILREACH_SOURCE_V1:VEILREACH_SOURCE_V2;
  const terrain=createSkylands(seed,sourceVersion),registry=createUpperNaturalRegistry();
  registry.register(generator,sourceVersion,profile=>({
    ...profile,get:terrain.get,occupied(key){
      const [cx,cz,section]=key.slice(4).split(',').map(Number);
      return Boolean(terrain.sectionMask(cx,cz)&1<<section);
    },revision:()=>1
  }));
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,
    generator,seed,sourceVersion});
  return Object.freeze({...source,supportedCells:terrain.supportedCells,sectionMask:terrain.sectionMask});
}
