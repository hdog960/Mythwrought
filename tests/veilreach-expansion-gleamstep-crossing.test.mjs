import assert from 'node:assert/strict';
import test from 'node:test';
import {stepPlayer} from '../src/physics.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR as generator} from '../src/environment-ground.mjs';
import {createGleamstepCrossingWitness} from '../src/veilreach-expansion/gleamstep-crossing.mjs';
import {gleamstepVent,readFrontierLift} from '../src/veilreach-expansion/windcut-lift.mjs';
import { createMotionDriver } from '../src/duplicative-rpg/driver.mjs';
import { DuplicativeSession } from '../src/duplicative-rpg/session.mjs';
import { mountStockColumnGate } from '../src/duplicative-rpg/stock-world.mjs';
import { adaptVoxelWorld } from '../src/duplicative-rpg/voxel-adapter.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';

test('both original Gleamstep directions require a continuous grounded, ascended and descended Survival route',()=>{
  const seed=27206;
  const world=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const ravine=world.celestialFrontierRavine;
  const vents=[-1,1].map((side,i)=>({...gleamstepVent(ravine,side),lower:ravine.launches[i]}));
  const tracker=createGleamstepCrossingWitness(world,()=>true);
  const player={x:vents[0].x,z:vents[0].z,feet:vents[0].lower,yaw:0,onGround:true,vX:0,vY:0,vZ:0};
  const found=[];
  const frame=(input={})=>{
    const before={...player};
    const result=stepPlayer(world,player,input,1/60,pose=>readFrontierLift(world,pose));
    const proof=tracker.sample(before,player,result);
    if(proof)found.push(proof);
  };
  function ascend(vent){
    frame({jump:true});
    for(let i=0;i<1300&&player.feet<vent.upper-.002;i++)frame();
    assert.ok(Math.abs(player.feet-vent.upper)<.03);
  }
  function descend(vent){
    frame({jump:true});
    for(let i=0;i<1300&&(!player.onGround||Math.abs(player.feet-vent.lower)>.025);i++)frame();
    assert.ok(player.onGround&&Math.abs(player.feet-vent.lower)<.025);
  }
  ascend(vents[0]);
  descend(vents[0]);
  assert.deepEqual(found,[]);
  ascend(vents[0]);
  Object.assign(player,{z:vents[1].z,feet:vents[1].upper,vX:0,vY:0,vZ:0});
  descend(vents[1]);
  assert.deepEqual(found,[]);

  Object.assign(player,{z:vents[0].z,feet:vents[0].lower,vX:0,vY:0,vZ:0,onGround:true});
  for(const [i,from] of vents.entries()){
    const to=vents[1-i], direction=i===0?1:-1;
    player.yaw=i===0?0:Math.PI;
    ascend(from);
    for(let j=0;j<900&&direction*(to.z-player.z)>.15;j++)frame({forward:1});
    assert.ok(Math.hypot(player.x-to.x,player.z-to.z)<.32);
    descend(to);
    assert.deepEqual(found,tracker.expected.slice(0,i+1));
  }
});

test('the temporal driver passes the original crossing owner real physics without exposing the banks', () => {
  const seed = 27206;
  const profile = fourRegionProfile(seed, generator);
  const base = new FourRegionWorld(seed, profile);
  const world = new Pack2LiveWorld(base);
  const ravine = base.celestialFrontierRavine;
  const vents = [-1, 1].map((side, index) => ({ ...gleamstepVent(ravine, side), lower: ravine.launches[index] }));
  const [north] = vents;
  const session = new DuplicativeSession({ seed, generator, dimension: 'overworld', startTime: 0, profile,
    spawn: { x: north.x, y: north.lower, z: north.z, yaw: 0, pitch: 0 } },
  { openSource: () => adaptVoxelWorld(world), openProjection: () => ({ apply: () => true }) });
  const view = session.view();
  mountStockColumnGate(world, view);
  const witness = createGleamstepCrossingWitness(world, (x, _y, z) => view.hasColumn(x, z),
    { materializedColumn: view.hasColumn });
  const driver = createMotionDriver(session), crossings = [];
  const frame = (input = {}) => driver.step(input, {
    readWind: pose => readFrontierLift(world, pose),
    sampleMovement(before, after, result) {
      const crossing = witness.sample(before, after, result);
      if (crossing) crossings.push(crossing);
    },
  });
  frame();
  for (const [index, from] of vents.entries()) {
    const to = vents[1 - index], direction = index === 0 ? 1 : -1;
    frame({ jump: true, yaw: index === 0 ? 0 : Math.PI });
    for (let i = 0; i < 2200 && session.player.pose.y < from.upper - .002; i++) frame();
    assert.ok(Math.abs(session.player.pose.y - from.upper) < .03);
    for (let i = 0; i < 1500 && direction * (to.z - session.player.pose.z) > .15; i++) frame({ forward: 1 });
    assert.ok(Math.hypot(session.player.pose.x - to.x, session.player.pose.z - to.z) < .32);
    frame({ jump: true });
    for (let i = 0; i < 2200 && (!driver.movementState().onGround || Math.abs(session.player.pose.y - to.lower) > .025); i++) frame();
    assert.ok(driver.movementState().onGround && Math.abs(session.player.pose.y - to.lower) < .025);
    assert.equal(view.hasColumn(ravine.x - 7, ravine.z), false);
    assert.equal(view.hasColumn(ravine.x + 7, ravine.z), false);
    assert.deepEqual(crossings, witness.expected.slice(0, index + 1));
  }
});
