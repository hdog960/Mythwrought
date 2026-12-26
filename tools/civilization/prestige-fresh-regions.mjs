// Nomination only. The native world and stock descriptor still decide the lot.
import assert from 'node:assert/strict';
import {civilizationBiomes,mayHaveSettlementBiome,settlementClassAtRegion}
  from '../../src/civilization/site-discovery.mjs';

export function freshRegions(request,classification,biome) {
  assert(['village','town','city'].includes(classification)&&civilizationBiomes.includes(biome),'Unknown class or biome');
  assert(request.length>=1&&request.length<=3&&new Set(request).size===request.length,
    'Supply one to three distinct fresh regions');
  const checks=request.map(raw=>{
    const [seed,x,z]=raw.split(':').map(Number);
    assert(seed===(seed|0)&&[x,z].every(v=>Number.isInteger(v)&&Math.abs(v)<=1e6)&&
      [seed,x,z].join(':')===raw,'Invalid fresh seed:regionX:regionZ');
    const actual=settlementClassAtRegion(seed,x,z);
    const primary=civilizationBiomes.find(b=>mayHaveSettlementBiome(seed,x,z,b,false));
    // Stock may nominate a non-primary Mountain district outside a Village.
    const possible=mayHaveSettlementBiome(seed,x,z,biome,true);
    const reason=actual!==classification?'wrong-class':!possible?'wrong-biome':null;
    return {seed,region:[x,z],actual,primary,reason};
  });
  return {classification,biome,checks,selected:checks.find(c=>!c.reason)??null};
}

export function confirmFreshSite({selected,classification,biome},site) {
  assert(selected&&site?.id==='civ:surface-v1:'+ [selected.seed,...selected.region].join(':')&&
    site.classification===classification&&site.biome===biome,'Native discovery did not confirm fresh site');
}
