import {generatedTreeClearanceView} from '../src/civilization/prestige-generated-trees.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectActualTheaterPaving} from '../tools/civilization/theater-paving-owner.mjs';
import {pavingProtection} from '../src/civilization/prestige-road-detour.mjs';
import {baseBlock} from '../src/voxel.mjs';
import {createMobSourceRevision,markMobSourceMutation} from '../src/mobs/source-edit-epoch.mjs';
const at=[408,9,1945],cells=[{at,prior:3}],seed=1518278573;
function fixture(){
 const get=(_x,y,_z)=>y<=9?3:0,world={seed,generationProfile:{generator:'mythwrought-world-ascension-v120'},edits:new Map(),pack2Cells:new Map(),get,getPack2State:()=>null,
  naturalAndLandmarkBlock:get,naturalUnderworldCutAt:()=>false,environmentCaves:{get:()=>undefined},
  surfaceLandmarkReserved:()=>false,shatteredPeaksDiscoveryReserves:()=>false,
  legacyBlockAt:(x,y,z)=>baseBlock(x,y,z,seed),liveDistrictAt:()=>({get:(_x,_y,_z,legacy)=>legacy,trees:[]})};
 world.base=world;world.manual14Layer=Object.freeze({world,get:()=>null,supportsLegacyCell:()=>false});
 const projected=new Proxy(world,{get(target,name){return Reflect.get(target,name,target);}});
 return {world,projected};
}
test('real stock owner identity refuses preview proxy, accepts original exact owners and floor',()=>{
 const {world,projected}=fixture();
 assert.equal(pavingProtection(projected,at),'unknown-construction-owners');
 assert.equal(pavingProtection(world,at),null);
 assert.equal(inspectActualTheaterPaving(projected,world,cells),null);
 assert.equal(inspectActualTheaterPaving(world,world,cells),null);
});
test('foreign owner, changed actual floor or projected hypothetical bearing refuse',()=>{
 const {world,projected}=fixture(),foreign=fixture().world;
 assert.equal(inspectActualTheaterPaving(projected,foreign,cells).reason,'foreign-paving-owner');
 assert.equal(inspectActualTheaterPaving(projected,world,[{at,prior:2}]).reason,'unmounted-paving-floor');
 const falseFloor=new Proxy(world,{get(target,k){return k==='get'?()=>0:Reflect.get(target,k,target);}});
 assert.equal(inspectActualTheaterPaving(falseFloor,world,cells).reason,'unmounted-paving-floor');
});
test('real protected floor remains refused and original-only mutation is detected',()=>{
 const {world,projected}=fixture(),rev=createMobSourceRevision(world),initial=rev();
 world.surfaceLandmarkReserved=(x,y,z)=>[x,y,z].join()===at.join();
 assert.deepEqual(inspectActualTheaterPaving(projected,world,cells),{reason:'settlement-protection',at});
 markMobSourceMutation(world);assert.notEqual(rev(),initial);
});

test('authentic read-only canopy view can preview real unchanged paving floors; changed floor and foreign source fail',()=>{
 const {world}=fixture(),foreign=fixture().world;const view=generatedTreeClearanceView(world,[{at:[at[0],at[1]+1,at[2]],material:4}]);
 assert.equal(inspectActualTheaterPaving(view,world,cells),null);
 const removed=generatedTreeClearanceView(world,[{at,material:3}]);assert.equal(inspectActualTheaterPaving(removed,world,cells).reason,'unmounted-paving-floor');
 assert.equal(inspectActualTheaterPaving(view,foreign,cells).reason,'foreign-paving-owner');
 world.surfaceLandmarkReserved=(x,y,z)=>[x,y,z].join()===at.join();assert.equal(inspectActualTheaterPaving(view,world,cells).reason,'settlement-protection');
 world.manual14Layer=Object.freeze({world,get:()=>null,supportsLegacyCell:()=>false});assert.equal(inspectActualTheaterPaving(view,world,cells).reason,'foreign-paving-owner');
});