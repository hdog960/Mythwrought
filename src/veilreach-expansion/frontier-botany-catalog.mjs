import {archipelagoLayouts} from './frontier-archipelago-catalog.mjs';

const prefix='mythwrought-world-ascension-v92-';
export const WINDFOLD_NEEDLEWALK_GENERATOR='mythwrought-world-ascension-v93-windfold-needlewalk';
const layoutsByGenerator=new Map(archipelagoLayouts.map(({id})=>[prefix+id,id]));
layoutsByGenerator.set(WINDFOLD_NEEDLEWALK_GENERATOR,'windfold-chain');
export const archipelagoBotanyGenerators=Object.freeze([...layoutsByGenerator.keys()]);

export function archipelagoBotanyForGenerator(generator){
  return layoutsByGenerator.get(generator)??null;
}

export function worldGeneratorForArchipelagoBotany(layout){
  if(layout==='windfold-needlewalk')return WINDFOLD_NEEDLEWALK_GENERATOR;
  const generator=prefix+layout;
  return layoutsByGenerator.has(generator)?generator:null;
}
