import {archipelagoLayouts} from './frontier-archipelago-catalog.mjs';

const prefix='mythwrought-world-ascension-v88-';
const layoutsByGenerator=new Map(archipelagoLayouts.map(({id})=>[prefix+id,id]));
export const archipelagoForestGenerators=Object.freeze([...layoutsByGenerator.keys()]);

export function archipelagoForestForGenerator(generator){
  return layoutsByGenerator.get(generator)??null;
}

export function worldGeneratorForArchipelagoForest(layout){
  const generator=prefix+layout;
  return layoutsByGenerator.has(generator)?generator:null;
}
