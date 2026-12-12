import assert from 'node:assert/strict';
import test from 'node:test';
import {stepPlayer} from '../src/physics.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as lowerGenerator} from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK,VoxelWorld,collides,meshChunk,raycast,worldKey} from '../src/voxel.mjs';
import {runtimeMeshKey,runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {archipelagoStructures,observeArchipelagoStructure,openArchipelagoStructure,planArchipelagoStructure} from '../src/veilreach-expansion/frontier-archipelago-structures.mjs';

const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
const seed=27206;
const native=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,lowerGenerator)));

test('one hundred nineteen blueprints in nine disjoint structure classes fit native terrain and have returnable Survival routes',()=>{
  assert.equal(archipelagoStructures.length,119);
  const classTotals=Object.fromEntries(new Set(archipelagoStructures.map(spec=>spec.classification))
    .values().map(classification=>[classification,archipelagoStructures.filter(spec=>spec.classification===classification).length]));
  // The original Needlewatch Relay belongs to the tower and observatory category.
  const relayClass='tower-observatory';
  classTotals[relayClass]++;
  assert.deepEqual(classTotals,{
    'ancient-ruin':24,'temple-sanctuary':12,'tower-observatory':12,'defensive-military':12,'abandoned-habitation':12,
    'industrial-processing':12,'bridge-infrastructure':12,'monument-ceremonial':12,'specialized-exploration':12
  });
  assert.equal(new Set(archipelagoStructures.map(spec=>spec.family)).size,12);
  assert.equal(new Set(archipelagoStructures.map(spec=>spec.rows.join(String.fromCharCode(10)))).size,119);
  for(const spec of archipelagoStructures){
    const original=openFrontierArchipelago(seed,native,spec.layout);
    const source=openArchipelagoStructure(seed,native,spec.id);
    const plan=source.structure;
    assert.ok(plan,spec.id);
    assert.deepEqual(plan,planArchipelagoStructure(original,spec.id));
    assert.notEqual(source.profile.sourceVersion,original.profile.sourceVersion);
    assert.ok(plan.cells.length>=10,spec.id);
    assert.ok(plan.cells.every(([x,y,z,block])=>original.get(x,y,z)===BLOCK.AIR&&source.get(x,y,z)===block));

    const [x,feet,z]=plan.approach;
    const player={x:x+.5,z:z+.5,feet,yaw:0,onGround:true,vX:0,vY:0,vZ:0};
    let observed=false;
    for(const [tx,ty,tz] of plan.walk){
      const dx=tx+.5-player.x,dz=tz+.5-player.z;
      const horizontal=Math.abs(dx)>Math.abs(dz);
      const axis=horizontal?'x':'z',target=(horizontal?tx:tz)+.5;
      const direction=Math.sign(target-player[axis]);
      player.yaw=horizontal?direction*Math.PI/2:direction>0?0:Math.PI;
      for(let i=0;i<1000&&direction*(target-player[axis])>.027;i++){
        stepPlayer(source,player,{forward:1},1/60);
        assert.equal(collides(source,player.x,player.feet,player.z),false);
      }
      for(let i=0;i<40&&!player.onGround;i++)stepPlayer(source,player,{},1/60);
      assert.ok(player.onGround&&Math.abs(player.x-tx-.5)<.13&&Math.abs(player.z-tz-.5)<.13&&
        Math.abs(player.feet-ty)<.03,`${spec.id} ${tx},${ty},${tz} ${JSON.stringify(player)}`);
      const discovered=observeArchipelagoStructure(source,source,player,()=>true);
      if(discovered){
        observed=true;
        assert.equal(discovered.id,spec.id);
        assert.equal(observeArchipelagoStructure(source,source,player,()=>false),null);
        const edited={...source,edits:new Map([[worldKey(...plan.signature),source.get(...plan.signature)]])};
        assert.equal(observeArchipelagoStructure(source,edited,player,()=>true),null);
      }
    }
    assert.ok(observed,spec.id);
    assert.ok(Math.abs(player.x-x-.5)<.13&&Math.abs(player.z-z-.5)<.13&&Math.abs(player.feet-feet)<.03,spec.id);
  }
});

test('a missing site refuses the structure and mounted native masonry targets and replays through the original voxel layer',()=>{
  const id=archipelagoStructures[2].id;
  assert.equal(openArchipelagoStructure(seed,terrain,id,()=>false).structure,null);
  const spec=archipelagoStructures[2];
  const candidate=openFrontierArchipelago(seed,terrain,spec.layout);
  const site=candidate.archipelago.islands.find(spot=>spot.id===spec.island);
  const unstable={...candidate,get:(x,y,z)=>y===site.floor-1&&z===site.z&&
    x>=site.x+1&&x<=site.x+5?BLOCK.AIR:candidate.get(x,y,z)};
  assert.equal(planArchipelagoStructure(unstable,id),null);
  const source=openArchipelagoStructure(seed,terrain,id);
  const makeWorld=()=>new class extends VoxelWorld{
    naturalAndLandmarkBlock(x,y,z){return source.get(x,y,z);}
  }(seed);
  const world=makeWorld();
  const [x,y,z]=source.structure.signature;
  const cx=Math.floor(x/16),cz=Math.floor(z/16),section=runtimeSectionForY(y);
  assert.ok(source.occupied(runtimeMeshKey(cx,cz,section)));
  validateUpperSectionGeometry(meshChunk(world,cx,cz,section),new Float32Array());
  assert.deepEqual(raycast(world,[x+.5,y+2,z+.5],[0,-1,0]).hit,[x,y,z]);
  assert.ok(world.set(x,y,z,BLOCK.AIR));
  const opened=makeWorld();
  for(const edit of world.save().edits)assert.ok(opened.set(...edit));
  assert.equal(opened.get(x,y,z),BLOCK.AIR);
  assert.deepEqual(opened.save(),world.save());
});
