import {archipelagoLayouts} from './frontier-archipelago-catalog.mjs';

const prefix='mythwrought-world-ascension-v92-';
const layoutsByGenerator=new Map(archipelagoLayouts.map(({id})=>[prefix+id,id]));
export const archipelagoBotanyGenerators=Object.freeze([...layoutsByGenerator.keys()]);

export function archipelagoBotanyForGenerator(generator){
  return layoutsByGenerator.get(generator)??null;
}

export function worldGeneratorForArchipelagoBotany(layout){
  const generator=prefix+layout;
  return layoutsByGenerator.has(generator)?generator:null;
}
