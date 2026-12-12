import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {openNeedlewatchSource} from '../src/veilreach-expansion/needlewatch-source.mjs';
import {frontierMinerals,observeFrontierMineral,sampleFrontierMineral} from '../src/veilreach-expansion/frontier-minerals.mjs';

test('mineral seams have distinct native placements and exposed harvesting faces',t=>{
  const source=openNeedlewatchSource(27206,{get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null});
  const found=new Map(frontierMinerals.map(mineral=>[mineral.id,[]]));
  for(const site of [source.gate,source.ravine,source.needlewalk]){
    for(let dx=-22;dx<=22;dx++)for(let dz=-20;dz<=20;dz++)for(let dy=-4;dy<=12;dy++){
      const cell=[site.x+dx,site.floor+dy,site.z+dz];
      const sample=sampleFrontierMineral(source,...cell);
      if(!sample)continue;
      found.get(sample.id).push(cell);
      assert.ok(sample.hostMaterials.includes(source.get(...cell)));
      const [x0,y0,z0]=cell;
      assert.ok([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
        .some(([x,y,z])=>source.get(x0+x,y0+y,z0+z)===BLOCK.AIR));
      const mined={...source,get:(x,y,z)=>cell.every((v,i)=>v===[x,y,z][i])?BLOCK.AIR:source.get(x,y,z)};
      assert.equal(sampleFrontierMineral(mined,...cell),null);
      assert.equal(sampleFrontierMineral(source,...cell),sample);
    }
  }
  const banded=found.get(frontierMinerals[0].id);
  const gate=source.gate;
  let observed;
  for(const cell of banded){
    const player={x:gate.x+.5,feet:gate.floor+1,z:cell[2]+.5,onGround:true};
    const eye=[player.x,player.feet+1.55,player.z];
    const delta=cell.map((value,i)=>value+.5-eye[i]),distance=Math.hypot(...delta);
    const direction=delta.map(value=>value/distance);
    const attempt={source,world:source,player,eye,direction,isResident:()=>true,creative:false,
      tool:'artifice:tool:bound-wedge'};
    const hit=observeFrontierMineral(attempt);
    if(!hit)continue;
    assert.deepEqual(hit.cell,cell);
    assert.equal(observeFrontierMineral({...attempt,creative:true}),null);
    assert.equal(observeFrontierMineral({...attempt,tool:'bare-hand'}),null);
    assert.equal(observeFrontierMineral({...attempt,isResident:()=>false}),null);
    const edited={...source,edits:new Map([[cell.join(','),source.get(...cell)]])};
    assert.equal(observeFrontierMineral({...attempt,world:edited}),null);
    observed=hit;
    break;
  }
  assert.equal(observed?.id,frontierMinerals[0].id);
  for(const mineral of frontierMinerals){
    const cells=found.get(mineral.id);
    assert.ok(cells.length>=3,mineral.id);
    assert.ok(new Set(cells.map(cell=>cell.join(','))).size===cells.length,mineral.id);
    assert.ok(mineral.requiredTool&&mineral.processing.length>10);
    t.diagnostic(mineral.id+' native position candidates: '+cells.length);
  }
});
