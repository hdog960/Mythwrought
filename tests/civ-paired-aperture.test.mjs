// A doorway that its source calls a three-high paired aperture counts only when both cells really are open, floored and outside.
// The real sources need the pinned Builder in BUILDER. Source geometry only. No world, site or catalog.
import '../src/manual-biomes/m2-runtime-bridge.mjs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources} from '../tools/civilization/pinned-builder-sources.mjs';
import {intrinsicHearthContract} from '../tools/civilization/qualify-residential-building-family.mjs';

function sample(change=()=>{}) {
  const cell=(x,y,z,role)=>({at:[x,y,z],role,occupancy:{kind:'full-cell'}}), placements=[], walkable=[];
  for(let z=4;z<=7;z++)for(let x=1;x<=6;x++){
    placements.push(cell(x,0,z,'foundation'));
    if(z===4&&x!==3&&x!==4)for(const y of [1,2,3])placements.push(cell(x,y,z,'wall'));else walkable.push([x,1,z]);
    if(z===4)placements.push(cell(x,4,z,'wall'));
  }
  const original={id:'sample',category:'greenhouse',biome:'temperate',footprint:{width:8,height:6,depth:9},placements,walkable,
    rooms:[{id:'room',min:[1,1,5],max:[7,5,8]}],portals:[{from:'outside',to:'room',at:[3,1,4],passable:true,opening:'three-high paired aperture'}]};
  change(original);
  return original;
}
const contractOf=original=>intrinsicHearthContract(original,'v',0,()=>assert.fail('a deeper doorway expected'),value=>value);

test('both cells of a paired aperture must be open, floored and clear to the outside',()=>{
  assert.deepEqual(contractOf(sample()).entrances,[{at:[3,1,4],facing:'north',road:true}]);
  for(const change of [
    o=>{o.placements.push({at:[4,1,4],role:'wall'});},o=>{o.placements.push({at:[4,3,4],role:'wall'});},          // second cell shut, or not three high
    o=>{o.placements=o.placements.filter(p=>p.at.join()!=='4,0,4');},                                             // no floor under the second cell
    o=>{o.placements.push({at:[4,1,1],role:'wall'});},                                                            // the second cell does not lead outside
    o=>{o.walkable=o.walkable.filter(at=>at.join()!=='4,1,5');},                                                  // nor inside
    o=>{o.portals[0].at=[4,1,4];},                                                                                // not the pair's own first cell
    o=>{o.portals[0].passable=false;},o=>{o.portals[0].opening='paired aperture';},
  ])assert.throws(()=>contractOf(sample(change)),/Cannot uniquely face|Expected a passable/);
});

test('the named pending originals keep their one authored doorway',{skip:!process.env.BUILDER&&'set BUILDER'},async()=>{
  const builder=process.env.BUILDER, load=name=>import(pathToFileURL(resolve(builder,name)));
  const {createHearthFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs'),{createPlacementContract}=await load('src/building-pool/unified/placement.mjs');
  const {sources,inherited}=await openPinnedBuilderSources(builder);
  for(const [id,at] of [['r1:greenhouse:enchanted-forest:small:002',[10,1,4]],['r1:greenhouse:mountain:medium:002',[15,1,3]],['r1:greenhouse:snow:medium:002',[30,1,4]]]){
    const {version}=sources.get(id), original=await inherited.inspectBlueprint(id,version);
    assert.deepEqual(intrinsicHearthContract(original,version,0,createHearthFixtureContract,createPlacementContract).entrances,[{at,facing:'north',road:true}],id);
  }
});
