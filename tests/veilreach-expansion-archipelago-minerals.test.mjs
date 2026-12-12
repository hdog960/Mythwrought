import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,collides} from '../src/voxel.mjs';
import {archipelagoLayouts,openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {frontierMinerals} from '../src/veilreach-expansion/frontier-minerals.mjs';
import {archipelagoMinerals,observeArchipelagoMineral,sampleArchipelagoMineral} from '../src/veilreach-expansion/frontier-archipelago-minerals.mjs';

const soil={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
const seed=27206;

test('nine new mineral seams provide distinct native exposures and grounded harvesting rays',()=>{
  assert.equal(frontierMinerals.length+archipelagoMinerals.length,12);
  const found=new Set();
  for(const {id} of archipelagoLayouts){
    if(found.size===archipelagoMinerals.length)break;
    const source=openFrontierArchipelago(seed,soil,id);
    for(const island of source.archipelago.islands){
      const mineral=archipelagoMinerals.find(row=>row.reliefs.includes(island.relief));
      if(!mineral||found.has(mineral.id))continue;
      search: for(let dx=-island.radius;dx<=island.radius;dx++)for(let dz=-island.radiusZ;dz<=island.radiusZ;dz++){
        const x=island.x+dx,z=island.z+dz;
        for(let y=island.floor-5;y<=island.floor+19;y++){
          if(sampleArchipelagoMineral(source,x,y,z)!==mineral)continue;
          const player={x:x+.5,feet:y+1,z:z+.5,onGround:true};
          if(collides(source,player.x,player.feet,player.z))continue;
          const request={source,world:source,player,eye:[player.x,player.feet+1.55,player.z],
            direction:[0,-1,0],isResident:()=>true,creative:false,tool:mineral.requiredTool};
          const hit=observeArchipelagoMineral(request);
          assert.equal(hit?.id,mineral.id);
          assert.deepEqual(hit.cell,[x,y,z]);
          assert.equal(observeArchipelagoMineral({...request,creative:true}),null);
          assert.equal(observeArchipelagoMineral({...request,isResident:()=>false}),null);
          assert.equal(observeArchipelagoMineral({...request,tool:'artifice:tool:hammer'}),null);
          const moved={...source,edits:new Map([[[x,y,z].join(','),source.get(x,y,z)]])};
          assert.equal(observeArchipelagoMineral({...request,world:moved}),null);
          found.add(hit.id);
          break search;
        }
      }
    }
  }
  assert.deepEqual([...found].sort(),archipelagoMinerals.map(row=>row.id).sort());
});
