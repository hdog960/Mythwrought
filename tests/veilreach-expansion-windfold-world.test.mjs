import assert from 'node:assert/strict';
import test from 'node:test';
import {WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR,WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR}
  from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer,waterImmersion} from '../src/physics.mjs';
import {observeFrontierUpdraft,readFrontierLift} from '../src/veilreach-expansion/windcut-lift.mjs';
import {BLOCK,collides} from '../src/voxel.mjs';

test('mounted Windfold keeps its original span grades, dry approach, and stable save identity',()=>{
  const seed=27206,profile=fourRegionProfile(seed,WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR);
  const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
  const prior=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR));
  const {islands,spans,approach}=base.celestialFrontierArchipelago;
  assert.equal(base.upperSourceProfile.sourceVersion,'celestial-frontier-windfold-chain-v1');
  assert.equal(prior.celestialFrontierArchipelago,undefined);
  assert.deepEqual(prior.celestialFrontierLens,base.celestialFrontierLens);
  assert.deepEqual(prior.generatedDungeonSite.socket,base.generatedDungeonSite.socket);
  assert.deepEqual([islands.length,spans.length],[3,2]);
  const player={x:approach.x,z:approach.z,feet:approach.lower,onGround:true,vX:0,vY:0,vZ:0,yaw:Math.PI/2};
  const lift=pose=>readFrontierLift(world,pose);
  const advance=(input={})=>{
    const step=stepPlayer(world,player,input,1/60,lift);
    assert.equal(step.ceiling,false);
    assert.equal(collides(world,player.x,player.feet,player.z),false);
  };
  assert.equal(waterImmersion(world,player),0);
  const point=[Math.floor(approach.x),approach.lower,Math.floor(approach.z)];
  assert.deepEqual(observeFrontierUpdraft(world,player,()=>true),{id:'frontier-archipelago-updraft',point});
  assert.equal(observeFrontierUpdraft(world,player,(_x,y)=>y!==approach.lower-1),null);
  advance({jump:true});
  for(let frame=0;frame<1400&&Math.abs(player.feet-approach.upper)>.002;frame++)advance();
  assert.ok(Math.abs(player.feet-approach.upper)<.003);
  const walk=target=>{
    const direction=Math.sign(target-player.x);
    player.yaw=direction*Math.PI/2;
    for(let frame=0;frame<1800&&direction*(target-player.x)>.04;frame++)advance({forward:1});
    assert.ok(Math.abs(player.x-target)<.15);
  };
  for(const island of [...islands,...islands.slice(0,-1).toReversed()]){
    walk(island.x+.5);
    assert.ok(player.onGround&&Math.abs(player.feet-island.floor-1)<.04);
  }
  assert.equal(lift({...player,x:approach.x+.09,feet:islands[0].floor+1}),null);
  walk(approach.x-.09);
  assert.ok(lift(player));
  advance({jump:true});
  for(let frame=0;frame<1400&&player.feet>approach.lower+.002;frame++)advance();
  assert.ok(player.onGround&&Math.abs(player.feet-approach.lower)<.003);
  const sample=[islands[1].x,islands[1].floor,islands[1].z];
  assert.equal(prior.get(...sample),BLOCK.AIR);
  assert.ok(world.set(...sample,BLOCK.AIR));
  const saved=world.save(),reopened=restoreFourRegionWorld(saved,profile);
  assert.equal(reopened.get(...sample),BLOCK.AIR);
  assert.deepEqual(reopened.save(),saved);
});
