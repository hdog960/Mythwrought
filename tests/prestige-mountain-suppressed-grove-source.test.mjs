import test from 'node:test';import assert from 'node:assert/strict';
import {liveVoxelDistrict} from '../src/live-voxel-world.mjs';import {voxelLandmarksForChunk} from '../src/voxel-landmarks.mjs';import {terrainHeight,baseBlock,worldKey,BLOCK,WORLD_MAX_Y} from '../src/voxel.mjs';import {keepLegacyGroveTree} from '../src/manual-biomes/environment-v7.mjs';import {claimedColumns,theaterReservationIndex} from '../tools/civilization/plan-initial-prestige-frontage.mjs';
const generator='mythwrought-world-ascension-v120';
function pureDistrict(seed,dx,dz){const chunks=new Map();const legacy=(x,y,z)=>{const n=baseBlock(x,y,z,seed);if(n!==BLOCK.AIR||y<=0||y>WORLD_MAX_Y)return n;const cx=Math.floor(x/16),cz=Math.floor(z/16),k=cx+','+cz;if(!chunks.has(k))chunks.set(k,voxelLandmarksForChunk(cx,cz,seed,{heightAt:terrainHeight,baseAt:baseBlock,maxY:WORLD_MAX_Y,grass:BLOCK.GRASS,air:BLOCK.AIR,stone:BLOCK.STONE,wood:BLOCK.WOOD,crystal:BLOCK.CRYSTAL,ore:BLOCK.ORE}).blocks);return chunks.get(k).get(worldKey(x,y,z))??n;};return liveVoxelDistrict(seed,dx,dz,legacy);}
const make=(seed,district,overrides={})=>{const base={seed,generationProfile:{generator},enchantedTreesEnabled:true,liveDistrictAt:()=>district,...overrides};return {base,world:{base}};};
const seed=167826651,district=pureDistrict(seed,3,-3),tree=district.trees.find(t=>t.origin.join()==='396,5,-286'),target='395,-284',site={center:[384,17,-264],classification:'village',biome:'mountain'},placement={dimensions:[39,17,39],setbacks:1};
test('exact Mountain Village and Town suppression releases only one already-extinct ordinary source tree',()=>{assert.equal(tree.cells.length,65);assert.deepEqual(tree.cells.filter(([x,,z])=>x===395&&z===-284),[[395,9,-284,7],[395,10,-284,7]]);assert.equal(keepLegacyGroveTree(seed,tree),false);const {base,world}=make(seed,district);assert(claimedColumns(base,395,-284,395,-284).has(target));assert.equal(theaterReservationIndex(base,site,placement,16,world).reasonAt(395,-284),null);assert.equal(theaterReservationIndex(base,site,placement,16,undefined).reasonAt(395,-284),'district-tree');assert.equal(theaterReservationIndex(base,{...site,classification:'town'},placement,16,world).reasonAt(395,-284),null);assert.equal(theaterReservationIndex(base,{...site,classification:'city'},placement,16,world).reasonAt(395,-284),'district-tree');for(const overrides of [{generationProfile:{generator:'mythwrought-world-ascension-v55'}},{authoredTerrain:{}},{enchantedTreesEnabled:false}]){const q=make(seed,district,overrides);assert.equal(theaterReservationIndex(q.base,site,placement,16,q.world).reasonAt(395,-284),'district-tree');}});
test('real independent named owner or nonmatching source retains the same footprint column',()=>{const named={...district,court:{cells:[[395,12,-284,BLOCK.STONE]]}};const q=make(seed,named);assert.equal(theaterReservationIndex(q.base,site,placement,16,q.world).reasonAt(395,-284),'landmark');assert.equal(theaterReservationIndex(q.base,{...site,classification:'town'},placement,16,q.world).reasonAt(395,-284),'landmark');const mismatch={...district,trees:district.trees.map(t=>t===tree?{...t,seed:0}:t)};const bad=make(seed,mismatch);assert.equal(theaterReservationIndex(bad.base,site,placement,16,bad.world).reasonAt(395,-284),'district-tree');});
test('stock actual retained legacy grove remains claimed even with exact suppression mode enabled',()=>{const s=1518278573,d=pureDistrict(s,3,15),live=d.trees.find(t=>t.origin.join()==='396,5,1936');assert(live);assert.equal(keepLegacyGroveTree(s,live),true);const {base,world}=make(s,d);assert(claimedColumns(base,395,1934,395,1934,world,undefined,undefined,true).has('395,1934'));});

import {inspectTerrainPreparationCell} from '../src/civilization/terrain-preparation-protection.mjs';
const downstream=[396,17,-267],neighbor=[395,17,-267],downTree=district.trees.find(t=>t.origin.join()==='396,8,-264');
const knownEmptyOwners=['manual14','pack3','pack5'];
function sourceAirControl({d=district,profile=generator,live=new Map(),saved=new Map(),pack2=new Map(),reservedAt=()=>false,winning=()=>false}={}){
  // The exact district and raw/cave readers are genuine deterministic stock
  // source. Current AIR for the center matches the captured native refusal;
  // neighboring AIR here is controlled test input, not an installed-world claim.
  const {base}=make(seed,d,{generationProfile:{generator:profile},edits:saved,legacyBlockAt:(x,y,z)=>baseBlock(x,y,z,seed),naturalAndLandmarkBlock:(x,y,z)=>live.get(worldKey(x,y,z))??BLOCK.AIR,naturalUnderworldCutAt:()=>false,environmentCaves:{get:()=>undefined},surfaceLandmarkReserved:()=>false,shatteredPeaksDiscoveryReserves:()=>false,isWinningNaturalMountainHillCell:winning});
  const world={base,seed,edits:saved,pack2Cells:pack2,getPack2State:()=>null,get:(...at)=>base.naturalAndLandmarkBlock(...at)};
  return {world,options:{knownEmptyOwners,reservedAt}};
}
test('exact Mountain per-cell ghost from captured native AIR is fillable under source-proven absent legacy owner, never an AIR cut',()=>{
 assert.equal(downTree.cells.length,226);assert.equal(keepLegacyGroveTree(seed,downTree),false);for(const a of [downstream,neighbor]){assert.equal(baseBlock(...a,seed),BLOCK.AIR);assert.equal(district.get(...a,BLOCK.AIR),BLOCK.LEAVES);assert.equal(district.caveMaterialAt(...a,BLOCK.AIR),BLOCK.AIR);assert.equal(downTree.cells.filter(c=>c.slice(0,3).join()===a.join()).length,1);}
 const {world,options}=sourceAirControl();assert.deepEqual(inspectTerrainPreparationCell(world,downstream,'fill',options),{ok:true,material:BLOCK.AIR});assert.equal(inspectTerrainPreparationCell(world,downstream,'cut',options).reason,'not-ordinary-solid');assert.equal(world.edits.size,0);
});
test('Mountain exact AIR rule rejects real current material, named/duplicate/foreign source, held edit and reservation',()=>{
 const checks=[
  [{live:new Map([[worldKey(...downstream),BLOCK.LEAVES]])},'district-feature'],
  [{live:new Map([[worldKey(...downstream),BLOCK.STONE]])},'district-feature'],
  [{d:{...district,court:{cells:[[...downstream,BLOCK.STONE]]}}},'district-feature'],
  [{d:{...district,trees:[...district.trees,downTree]}},'district-feature'],
  [{profile:'mythwrought-world-ascension-v55'},'district-feature'],
  [{saved:new Map([[worldKey(...neighbor),BLOCK.AIR]])},'saved-edit'],
  [{pack2:new Map([[worldKey(...neighbor),{}]])},'pack2-cell'],
  [{reservedAt:(...at)=>at.join()===neighbor.join()},'reserved']
 ];for(const [input,reason] of checks){const {world,options}=sourceAirControl(input);assert.equal(inspectTerrainPreparationCell(world,downstream,'fill',options).reason,reason);}
});
import {v6BiomeAt} from '../src/manual-biomes/v6-balanced-biomes.mjs';
import {planEnvironmentalColumn} from '../src/manual-biomes/environment-v7.mjs';
import {planMountainV8RegisteredTerrain} from '../src/manual-biomes/mountain-v8-runtime-terrain.mjs';
import {combinedEnvironmentCaves} from '../src/manual-caves/opt-in-runtime.mjs';
import {snowS17ColumnPlan} from '../src/manual-biomes/snowy-s17-fresh-source.mjs';
import {isCandidateGeologyMaterial} from '../src/living-underworld/protected-entrance-envelope.mjs';
const geologyCells=[[394,16,-267],[395,16,-267],[396,16,-267]];
test('exact three refused y16 cells derive stock Mountain gneiss, not AIR, old crown or fictitious terrain',()=>{
 const cave=combinedEnvironmentCaves(seed),raw=(x,y,z)=>district.get(x,y,z,baseBlock(x,y,z,seed));
 const environment=(x,y,z)=>{const c=cave.get(x,y,z);if(c!==undefined)return c;const b=raw(x,y,z);if(b!==BLOCK.WOOD&&b!==BLOCK.LEAVES)return b;return district.trees.some(t=>!keepLegacyGroveTree(seed,t)&&t.cells.some(a=>a.slice(0,3).join()===[x,y,z].join()))?BLOCK.AIR:b;};
 for(const [x,y,z] of geologyCells){const climate=v6BiomeAt(x,z,seed);assert.deepEqual([climate.name,climate.weight],['mountain',1]);assert.equal(raw(x,y,z),BLOCK.LEAVES);assert.equal(baseBlock(x,y,z,seed),BLOCK.AIR);assert.equal(cave.get(x,y,z),undefined);const fallback=()=>planEnvironmentalColumn(x,z,seed,environment,climate,{experimentalEnchantedTrees:true});const v8=planMountainV8RegisteredTerrain(x,z,seed,raw,(a,b,c)=>cave.get(a,b,c)!==undefined||raw(a,b,c)!==baseBlock(a,b,c,seed),fallback);assert.equal(v8,null,'exact historical legacy crown vetoes V8 at this source');const col=snowS17ColumnPlan(fallback(),x,z,seed,raw,(...a)=>cave.get(...a));assert.equal(col.get(y),402);assert.equal(col.get(y-1),402);assert.equal(col.get(y+1)??environment(x,y+1,z),BLOCK.AIR);assert(isCandidateGeologyMaterial(402));}
});
test('an AIR fill beside positively identified Mountain geology is allowed; matching number alone, overlay, actual vegetation and direct fill of solid stay refused',()=>{
 const below=[396,16,-267],live=new Map([[worldKey(...below),402]]),exact=(x,y,z,id)=>[x,y,z].join()===below.join()&&id===402;
 let q=sourceAirControl({live,winning:exact});assert.deepEqual(inspectTerrainPreparationCell(q.world,downstream,'fill',q.options),{ok:true,material:BLOCK.AIR});
 q=sourceAirControl({live});assert.equal(inspectTerrainPreparationCell(q.world,downstream,'fill',q.options).reason,'district-feature');
 q=sourceAirControl({live:new Map([[worldKey(...below),BLOCK.WOOD]]),winning:()=>true});assert.equal(inspectTerrainPreparationCell(q.world,downstream,'fill',q.options).reason,'district-feature');
 q=sourceAirControl({live,winning:exact,d:{...district,court:{cells:[[...below,402]]}}});assert.equal(inspectTerrainPreparationCell(q.world,downstream,'fill',q.options).reason,'district-feature');
 q=sourceAirControl({live,winning:exact});assert.equal(inspectTerrainPreparationCell(q.world,below,'fill',q.options).reason,'not-natural-air');
 q=sourceAirControl({live,winning:exact,reservedAt:(...at)=>at.join()===below.join()});assert.equal(inspectTerrainPreparationCell(q.world,downstream,'fill',q.options).reason,'reserved');
});