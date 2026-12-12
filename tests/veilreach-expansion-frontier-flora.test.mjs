import assert from 'node:assert/strict';
import test from 'node:test';
import {ENVIRONMENT_GROUND as material} from '../src/environment-ground.mjs';
import {BLOCK} from '../src/voxel.mjs';
import {openSurveyedCelestialFrontierSource} from '../src/veilreach-expansion/surveyed-source.mjs';
import {frontierFlora,sampleFrontierFlora} from '../src/veilreach-expansion/frontier-flora.mjs';

test('Frontier plants have distinct rooted shapes and deterministic native habitats',()=>{
  const ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const source=openSurveyedCelestialFrontierSource(27206,ground,{windcutHollow:true});
  const locations=new Map(frontierFlora.map(plant=>[plant.id,[]]));
  assert.equal(locations.size,4);
  for(const {site,range} of [{site:source.gate,range:22},{site:source.ravine,range:26}]){
    for(let x=site.x-range;x<=site.x+range;x++)for(let z=site.z-range;z<=site.z+range;z++)
      for(let y=site.floor+1;y<=site.floor+22;y++){
        const plant=sampleFrontierFlora(source,x,y,z);
        if(!plant)continue;
        locations.get(plant.id).push([x,y,z]);
        assert.equal(sampleFrontierFlora(source,x,y,z),plant);
        assert.equal(source.get(x,y,z),BLOCK.AIR);
        assert.ok([material.gneiss,material.slate,material.scree].includes(source.get(x,y-1,z)));
        const occupied={...source,get:(px,py,pz)=>px===x&&py===y&&pz===z?BLOCK.STONE:source.get(px,py,pz)};
        assert.equal(sampleFrontierFlora(occupied,x,y,z),null);
        const unrooted={...source,get:(px,py,pz)=>px===x&&py===y-1&&pz===z?BLOCK.AIR:source.get(px,py,pz)};
        assert.equal(sampleFrontierFlora(unrooted,x,y,z),null);
      }
  }
  const silhouettes=new Set();
  const materials=new Set();
  for(const plant of frontierFlora){
    assert.ok(locations.get(plant.id).length>=4,plant.id);
    assert.ok(plant.boxes.some(box=>box[1]===0));
    assert.ok(plant.boxes.every(box=>box.length===6&&box.every((value,index)=>
      Number.isFinite(value)&&value>=0&&value<=1&&(index<3||value>box[index-3]))));
    silhouettes.add(JSON.stringify(plant.boxes));
    materials.add(plant.harvest.resource);
    assert.ok(plant.harvest.renewAfter>0);
    assert.ok(plant.harvest.use.length>0);
  }
  assert.equal(silhouettes.size,4);
  assert.equal(materials.size,4);
  assert.equal(sampleFrontierFlora(source,source.gate.x,source.gate.floor+1,source.gate.z),null);
});
