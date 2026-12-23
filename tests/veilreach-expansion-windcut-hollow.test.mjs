import assert from 'node:assert/strict';
import test from 'node:test';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as generator} from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer,waterImmersion} from '../src/physics.mjs';
import {observeWindcutHollow} from '../src/veilreach-expansion/windcut-gate.mjs';
import {readWindcutLift,windcutVent} from '../src/veilreach-expansion/windcut-lift.mjs';
import {BLOCK,collides} from '../src/voxel.mjs';
import {openSurveyedCelestialFrontierSource} from '../src/veilreach-expansion/surveyed-source.mjs';

test('Windcut Hollow opens a walkable circuit inside the native east buttress',()=>{
  const seed=27206;
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const ground=new Pack2LiveWorld(base);
  const original=openSurveyedCelestialFrontierSource(seed,ground);
  const candidate=openSurveyedCelestialFrontierSource(seed,ground,{windcutHollow:true});
  const {gate}=candidate;
  assert.ok(gate);
  assert.deepEqual(gate,original.gate);
  assert.equal(candidate.profile.generator,'mythwrought-upper-veilreach-frontier-v5');
  const {x,floor,z}=gate;
  const interior=[x+15,floor+2,z];
  assert.notEqual(original.get(...interior),BLOCK.AIR);
  assert.equal(candidate.get(...interior),BLOCK.AIR);
  assert.equal(candidate.get(x+15,floor,z),original.get(x+15,floor,z));
  assert.equal(candidate.get(x+15,floor+9,z),original.get(x+15,floor+9,z));
  assert.notEqual(candidate.get(x+20,floor+2,z-7),BLOCK.AIR);
  assert.notEqual(candidate.get(x-13,floor+2,z),BLOCK.AIR);
  assert.equal(candidate.get(x,floor+17,z),original.get(x,floor+17,z));

  const feet=floor+1;
  const vent=windcutVent(gate);
  const get=(x,y,z)=>candidate.get(x,y,z)||ground.get(x,y,z);
  const world={
    base:{celestialFrontierGate:gate,naturalAndLandmarkBlock:get,upperSourceProfile:candidate.profile},
    get,
    getPack2State:(...point)=>ground.getPack2State(...point)
  };
  const wind=player=>readWindcutLift(world,player);
  const player={x:vent.x,z:vent.z,feet:gate.launch,yaw:0,onGround:true,vX:0,vY:0,vZ:0};
  const step=input=>{
    const result=stepPlayer(world,player,input,1/60,wind);
    assert.equal(result.ceiling,false);
    assert.equal(collides(world,player.x,player.feet,player.z),false);
  };
  assert.equal(waterImmersion(world,player),0);
  step({jump:true});
  for(let frame=0;frame<1100&&player.feet<vent.upper-.001;frame++)step({});
  assert.ok(Math.abs(player.feet-vent.upper)<.002);
  for(let frame=0;frame<220&&player.z<z-10;frame++)step({forward:1});
  assert.ok(player.z>=z-10&&player.onGround);
  walk('z',z-6.5);
  function walk(axis,target){
    const direction=Math.sign(target-player[axis]);
    player.yaw=axis==='x'?direction*Math.PI/2:direction>0?0:Math.PI;
    for(let frame=0;frame<460&&direction*(player[axis]-target)<-.025;frame++){
      step({forward:1});
      assert.ok(player.onGround);
      assert.ok(Math.abs(player.feet-feet)<.025);
    }
    assert.ok(Math.abs(player[axis]-target)<.12,`reached ${axis}=${target}`);
  }
  walk('x',x+15.5);
  walk('z',z+.5);
  assert.deepEqual(observeWindcutHollow(world,player,()=>true),{id:'windcut-hollow',point:[x+15,feet,z]});
  assert.equal(observeWindcutHollow(world,player,(_x,y)=>y<floor+8),null);
  assert.equal(observeWindcutHollow(world,{...player,onGround:false},()=>true),null);
  const altered={...world,get:(px,py,pz)=>py===floor+8?BLOCK.AIR:get(px,py,pz)};
  assert.equal(observeWindcutHollow(altered,player,()=>true),null);
  walk('z',z+6.5);
  walk('x',x+.5);
  walk('z',z-6.5);
  assert.ok(Math.abs(player.x-x-.5)<.15);
  for(let frame=0;frame<260&&player.z-vent.z>.12;frame++)step({forward:1});
  assert.ok(wind(player));
  step({jump:true});
  for(let frame=0;frame<1100&&player.feet>gate.launch+.001;frame++)step({});
  assert.ok(Math.abs(player.feet-gate.launch)<.002&&player.onGround);
  assert.equal(waterImmersion(world,player),0);
  assert.deepEqual(base.save().edits,[]);
  assert.equal(candidate.sectionMask(Math.floor(x/16),Math.floor(z/16)),
    original.sectionMask(Math.floor(x/16),Math.floor(z/16)));
});
