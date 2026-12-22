import assert from 'node:assert/strict';
import test from 'node:test';
import {deepPairedRecess,verifyDeepPairedTreads} from '../src/civilization/deep-paired-recess.mjs';
import {isOpenRecess,openRecessPlacement} from '../tools/civilization/open-hearth-recess.mjs';
import {openPinnedBuilderSources,readPinnedBlueprint} from '../tools/civilization/pinned-builder-sources.mjs';
const exact='r1:greenhouse:enchanted-forest:small:002';
test('frozen paired aperture alone permits four deep, while an obstructed wing is refused',{skip:!process.env.BUILDER},async()=>{
 const f=await openPinnedBuilderSources(process.env.BUILDER);
 const {blueprint}=await readPinnedBlueprint(f.inherited,f.sources.get(exact));
 assert.deepEqual(deepPairedRecess(blueprint),{at:[10,1,4],secondaryX:11,outerTreads:3});
 assert(isOpenRecess(blueprint));
 const placement=openRecessPlacement(blueprint,f.sources.get(exact).version,x=>x);
 assert.deepEqual(placement.entrances,[{at:[10,1,4],facing:'north',road:true}]);
 for(const mutate of [
  b=>{b.portals[0].opening='two-high-physical-opening';},
  b=>{b.placements.push({at:[11,2,1],role:'wall'});},
  b=>{b.placements.push({at:[11,3,4],role:'wall'});},
  b=>{b.portals[0].at[2]=5;},
  b=>{b.walkable=b.walkable.filter(a=>a.join()!=='11,1,5');},
  b=>{b.footprintReservations=[{extraCells:[[11,1,2]]}];}
 ]){const bad=structuredClone(blueprint);mutate(bad);assert.equal(isOpenRecess(bad),false);}
});
test('four natural paired rows have complete ceiling and owner coverage; no synthetic fill',()=>{
 const heights=[8,7,6,6];
 const stock=(x,z)=>({topY:heights[3-z]});
 const args={anchor:[10,9,4],readBearing:stock,isClear:()=>true};
 assert.equal(verifyDeepPairedTreads(args).length,32);
 for(const readBearing of [
  (x,z)=>x===11&&z===2?null:stock(x,z),
  (x,z)=>x===11&&z===2?{...stock(x,z),water:true}:stock(x,z),
  (x,z)=>z===2?{topY:4}:stock(x,z),
  (x,z)=>x===11&&z===2?{topY:6}:stock(x,z),
 ])assert.equal(verifyDeepPairedTreads({...args,readBearing}),null);
 assert.equal(verifyDeepPairedTreads({...args,isClear:([x,y,z])=>![11,10,2].every((n,i)=>n===[x,y,z][i])}),null);
 assert.equal(verifyDeepPairedTreads({...args,isClear:([x,,z],support)=>!(x===11&&z===0&&support)}),null);
});
