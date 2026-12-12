import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,VoxelWorld,meshChunk,collides} from '../src/voxel.mjs';
import {stepPlayer,waterImmersion} from '../src/physics.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as lowerGenerator} from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {runtimeMeshKey,runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {readArchipelagoLift,openFrontierLandform} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {sculptedTerrainForms} from '../src/veilreach-expansion/frontier-landform-catalog.mjs';
import {frontierGeologicalFormations,observeFrontierFormation} from '../src/veilreach-expansion/frontier-formations.mjs';

const soil={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};

function orientationKey(grid){
  const transforms=[];
  let rows=grid;
  for(let turn=0;turn<4;turn++){
    transforms.push(rows.join('/'),rows.map(row=>[...row].reverse().join('')).join('/'));
    rows=Array.from({length:rows[0].length},(_,x)=>rows.map(row=>row[x]).reverse().join(''));
  }
  return transforms.sort()[0];
}

test('one hundred two sculpted forms have physically distinct footprints and supported native round trips',()=>{
  assert.equal(sculptedTerrainForms.length,102);
  assert.equal(new Set(sculptedTerrainForms.map(form=>orientationKey(form.rows))).size,102);
  assert.equal(frontierGeologicalFormations.length,60);
  const columnMasks=new Set(),sizes=new Set(),formations=new Set();
  const seed=27206,lower=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,lowerGenerator)));
  for(const form of sculptedTerrainForms){
    const source=openFrontierLandform(seed,lower,form.id);
    assert.ok(source.archipelago,form.id);
    const {islands:[island],approach}=source.archipelago;
    sizes.add(island.size);
    assert.deepEqual(source.archipelago,openFrontierLandform(seed,lower,form.id).archipelago);
    const sample=[];
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      const x=island.x+Math.round(i*island.radius/4),z=island.z+Math.round(j*island.radiusZ/4);
      let high=island.floor+30,low=island.floor-35;
      while(high>island.floor-35&&source.get(x,high,z)===BLOCK.AIR)high--;
      while(low<high&&source.get(x,low,z)===BLOCK.AIR)low++;
      sample.push([high-island.floor,low-island.floor]);
    }
    assert.ok(sample.some(([high])=>high>=5),form.id);
    columnMasks.add(JSON.stringify(sample));
    const world={get:(x,y,z)=>source.get(x,y,z)||lower.get(x,y,z),getPack2State:(...cell)=>lower.getPack2State(...cell)};
    const player={x:approach.x,z:approach.z,feet:approach.lower,yaw:Math.PI/2,onGround:true,vX:0,vY:0,vZ:0};
    function advance(input={}){
      const step=stepPlayer(world,player,input,1/60,pose=>readArchipelagoLift(source,pose));
      assert.equal(step.ceiling,false);
      assert.equal(collides(world,player.x,player.feet,player.z),false);
    }
    advance({jump:true});
    for(let frame=0;frame<1400&&Math.abs(player.feet-approach.upper)>.002;frame++)advance();
    assert.ok(Math.abs(player.feet-approach.upper)<.003,form.id);
    for(let frame=0;frame<1200&&player.x<island.x+.47;frame++)advance({forward:1});
    assert.ok(player.onGround&&Math.abs(player.x-island.x-.5)<.15,form.id);
    const formation=frontierGeologicalFormations.find(row=>row.landform===form.id);
    if(formation){
      const result=observeFrontierFormation(source,world,player,formation.id,()=>true);
      assert.equal(result?.id,formation.id,form.id);
      assert.ok(result.rise>=5,form.id);
      assert.equal(observeFrontierFormation(source,world,player,formation.id,()=>false),null);
      const [x,y,z]=result.crest;
      const altered={...world,edits:new Map([[[x,y,z].join(','),world.get(x,y,z)]])};
      assert.equal(observeFrontierFormation(source,altered,player,formation.id,()=>true),null);
      formations.add(result.id);
    }
    player.yaw=-Math.PI/2;
    for(let frame=0;frame<1200&&player.x>approach.x-.025;frame++)advance({forward:1});
    assert.ok(readArchipelagoLift(source,player),form.id);
    advance({jump:true});
    for(let frame=0;frame<1400&&player.feet>approach.lower+.002;frame++)advance();
    assert.ok(player.onGround&&Math.abs(player.feet-approach.lower)<.003,form.id);
    assert.equal(waterImmersion(world,player),0);
    const fixture=new class extends VoxelWorld{
      naturalAndLandmarkBlock(x,y,z){return source.get(x,y,z);}
    }(27206);
    const cx=Math.floor(island.x/16),cz=Math.floor(island.z/16),section=runtimeSectionForY(island.floor);
    assert.ok(source.occupied(runtimeMeshKey(cx,cz,section)));
    validateUpperSectionGeometry(meshChunk(fixture,cx,cz,section),new Float32Array());
  }
  assert.equal(columnMasks.size,102);
  assert.equal(formations.size,60);
  assert.deepEqual([...sizes].sort(),['large','medium','monumental','small']);
  const blocked=openFrontierLandform(27206,soil,sculptedTerrainForms[0].id,()=>false);
  assert.equal(blocked.archipelago,null);
});
