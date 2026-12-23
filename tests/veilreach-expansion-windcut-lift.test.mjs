import assert from 'node:assert/strict';
import test from 'node:test';
import {stepPlayer} from '../src/physics.mjs';
import {BLOCK,collides} from '../src/voxel.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR as generator} from '../src/environment-ground.mjs';
import {observeFrontierUpdraft,readWindcutLift,windcutVent} from '../src/veilreach-expansion/windcut-lift.mjs';

test('the native Survival controller ascends from surface, walks onto Windcut Gate and returns',()=>{
  const seed=27206,world=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const gate=world.celestialFrontierGate,vent=windcutVent(gate);
  const player={x:vent.x,z:vent.z,feet:8,yaw:0,onGround:true,vX:0,vY:0,vZ:0};
  const wind=p=>readWindcutLift(world,p);
  assert.deepEqual(wind(player),{...vent,lower:8});
  assert.deepEqual(observeFrontierUpdraft(world,player,()=>true),
    {id:'windcut-updraft',point:[Math.floor(vent.x),8,Math.floor(vent.z)]});
  const step=input=>{
    const result=stepPlayer(world,player,input,1/60,wind);
    assert.equal(collides(world,player.x,player.feet,player.z),false);
    return result;
  };
  step({jump:true});
  for(let frame=0;frame<1100&&player.feet<vent.upper-.001;frame++)assert.equal(step({}).ceiling,false);
  assert.ok(Math.abs(player.feet-vent.upper)<.002);
  for(let frame=0;frame<220&&player.z<gate.z-14;frame++)step({forward:1});
  assert.ok(player.z>=gate.z-14&&player.onGround);
  assert.ok(Math.abs(player.feet-gate.floor-1)<.025);

  for(let frame=0;frame<220&&Math.abs(player.z-vent.z)>.12;frame++)step({forward:-1});
  assert.ok(wind(player)&&player.feet>gate.floor+.6);
  step({jump:true});
  for(let frame=0;frame<1100&&player.feet>8+.001;frame++)assert.equal(step({}).ceiling,false);
  assert.ok(Math.abs(player.feet-8)<.002&&player.onGround);
  assert.deepEqual(world.save().edits,[]);

  assert.ok(world.set(Math.floor(vent.x),30,Math.floor(vent.z),BLOCK.STONE));
  step({jump:true});
  for(let frame=0;frame<260&&player.feet<28;frame++)step({});
  assert.ok(player.feet>=28&&player.feet<30);
  for(let frame=0;frame<30;frame++)step({});
  assert.ok(player.feet<30,'An edited obstruction stops the upward ride');
  step({jump:true});
  for(let frame=0;frame<240&&player.feet>8+.001;frame++)step({});
  assert.ok(Math.abs(player.feet-8)<.002&&player.onGround);
});
