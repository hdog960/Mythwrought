import assert from 'node:assert/strict';
import test from 'node:test';
import {WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR,WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR} from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {mountFrontierCavern,observeMountedFrontierCavern} from '../src/veilreach-expansion/frontier-caverns.mjs';
import {BLOCK,collides,meshChunk} from '../src/voxel.mjs';
import {runtimeMeshKey,runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';

test('Lee-root Gallery keeps the Windfold route and saves a native cave edit through the original world owner',()=>{
  const seed=27206,profile=fourRegionProfile(seed,WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR);
  const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
  const previous=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR));
  const cave=base.celestialFrontierCavern;
  assert.equal(previous.celestialFrontierCavern,undefined);
  assert.equal(base.upperSourceProfile.sourceVersion,'celestial-frontier-cavern-lee-root-gallery-v1');
  assert.deepEqual(base.celestialFrontierArchipelago,previous.celestialFrontierArchipelago);
  assert.deepEqual(base.celestialFrontierLens,previous.celestialFrontierLens);
  assert.deepEqual(base.generatedDungeonSite,previous.generatedDungeonSite);
  assert.equal(cave.cuts.length,353);
  assert.ok(cave.cuts.every(cell=>previous.get(...cell)!==BLOCK.AIR&&world.get(...cell)===BLOCK.AIR));
  const refusal={archipelago:previous.celestialFrontierArchipelago,get:()=>BLOCK.AIR};
  assert.equal(mountFrontierCavern(refusal,cave.id),null);
  const headland=base.celestialFrontierArchipelago.islands.at(-1);
  const [mouthX,mouthY,mouthZ]=cave.approaches[0];
  const start=[headland.x,mouthY,headland.z];
  const outer=[[headland.x+12,mouthY,mouthZ],[headland.x+12,mouthY,mouthZ+2],[mouthX,mouthY,mouthZ+2]];
  const player={x:start[0]+.5,feet:start[1],z:start[2]+.5,yaw:0,onGround:true,vX:0,vY:0,vZ:0};
  let witness;
  for(const [x,feet,z] of [...outer,cave.approaches[0],...cave.walk,...outer.toReversed(),start]){
    for(let i=0;i<18;i++)stepPlayer(world,player,{},1/60);
    const dx=x+.5-player.x,dz=z+.5-player.z,length=Math.hypot(dx,dz);
    player.yaw=Math.atan2(dx,dz);
    for(let frame=0;frame<800&&((x+.5-player.x)*dx+(z+.5-player.z)*dz)/length>.025;frame++){
      stepPlayer(world,player,{forward:1},1/60);
      assert.equal(collides(world,player.x,player.feet,player.z),false);
    }
    for(let frame=0;frame<40&&!player.onGround;frame++)stepPlayer(world,player,{},1/60);
    assert.ok(player.onGround&&Math.abs(player.feet-feet)<.04&&Math.hypot(player.x-x-.5,player.z-z-.5)<.24);
    if(observeMountedFrontierCavern(world,player,()=>true))witness={...player};
  }
  const [x,feet,z]=cave.landmark.point;
  assert.ok(witness);
  assert.deepEqual(observeMountedFrontierCavern(world,witness,()=>true),{id:cave.id,point:[x,feet,z]});
  assert.equal(observeMountedFrontierCavern(world,witness,(_x,y)=>y!==cave.landmark.roof),null);
  const cx=Math.floor(x/16),cz=Math.floor(z/16),section=runtimeSectionForY(feet);
  assert.ok(base.upperNaturalOccupied(runtimeMeshKey(cx,cz,section)));
  validateUpperSectionGeometry(meshChunk(world,cx,cz,section),new Float32Array());
  assert.ok(world.set(x,cave.landmark.roof,z,BLOCK.AIR));
  assert.equal(observeMountedFrontierCavern(world,witness,()=>true),null);
  const save=world.save(),reopened=restoreFourRegionWorld(save,profile);
  assert.deepEqual(reopened.save(),save);
  assert.equal(reopened.get(x,cave.landmark.roof,z),BLOCK.AIR);
});
