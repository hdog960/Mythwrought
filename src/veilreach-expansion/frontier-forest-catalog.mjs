import {archipelagoLayouts} from './frontier-archipelago-catalog.mjs';

const prefix='mythwrought-world-ascension-v88-';
export const WINDFOLD_FOREST_RENEWAL_GENERATOR='mythwrought-world-ascension-v97-windfold-renewal';
const layoutsByGenerator=new Map(archipelagoLayouts.map(({id})=>[prefix+id,id]));
layoutsByGenerator.set(WINDFOLD_FOREST_RENEWAL_GENERATOR,'windfold-chain');
export const archipelagoForestGenerators=Object.freeze([...layoutsByGenerator.keys()]);

export function archipelagoForestForGenerator(generator){
  return layoutsByGenerator.get(generator)??null;
}

export function worldGeneratorForArchipelagoForest(layout){
  if(layout==='windfold-renewal')return WINDFOLD_FOREST_RENEWAL_GENERATOR;
  const generator=prefix+layout;
  return layoutsByGenerator.has(generator)?generator:null;
}
