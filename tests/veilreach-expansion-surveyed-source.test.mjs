import assert from 'node:assert/strict';
import test from 'node:test';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as baselineGenerator} from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer,waterImmersion} from '../src/physics.mjs';
import {collides} from '../src/voxel.mjs';
import {openSurveyedCelestialFrontierSource} from '../src/veilreach-expansion/surveyed-source.mjs';
import {gleamstepVent,observeFrontierUpdraft,readFrontierLift,windcutVent} from '../src/veilreach-expansion/windcut-lift.mjs';

function traverse(world,point,heading,advance){
  const player={x:point.x,z:point.z,feet:point.lower,yaw:heading,onGround:true,vX:0,vY:0,vZ:0};
  const wind=p=>readFrontierLift(world,p);
  const step=input=>{
    const result=stepPlayer(world,player,input,1/60,wind);
    assert.equal(result.ceiling,false);
    assert.equal(collides(world,player.x,player.feet,player.z),false);
  };
  assert.equal(waterImmersion(world,player),0);
  assert.deepEqual(wind(player),point);
  assert.deepEqual(observeFrontierUpdraft(world,player,()=>true)?.point,
    [Math.floor(point.x),point.lower,Math.floor(point.z)]);
  step({jump:true});
  for(let frame=0;frame<1400&&player.feet<point.upper-.001;frame++)step({});
  assert.ok(Math.abs(player.feet-point.upper)<.002);
  const destination=advance(player,step);
  assert.deepEqual(wind(player),destination);
  step({jump:true});
  for(let frame=0;frame<1400&&player.feet>destination.lower+.001;frame++)step({});
  assert.ok(Math.abs(player.feet-destination.lower)<.002&&player.onGround);
  assert.equal(waterImmersion(world,player),0);
}

const cohort=[
  [27070,[647,-149,124],[771,-149,124]],
  [27193,[372,-158,127],[496,-158,127]]
];

for(const [seed,connection,socket] of cohort)test(`surveyed source admits three dry, bidirectional Survival approaches in seed ${seed}`,t=>{
  const baseline=new FourRegionWorld(seed,fourRegionProfile(seed,baselineGenerator));
  const native=new Pack2LiveWorld(baseline);
  const upper=openSurveyedCelestialFrontierSource(seed,native);
  const {gate,ravine}=upper;
  assert.ok(gate&&ravine);
  assert.equal(upper.profile.sourceVersion,'celestial-frontier-surveyed-approaches-v1');
  assert.deepEqual(baseline.generatedDungeonSite.connection,connection);
  assert.deepEqual(baseline.generatedDungeonSite.socket,socket);

  // This test composes the new upper provider with stock terrain and movement.
  // Registration and stock browser qualification belong to the receiving world.
  const naturalAndLandmarkBlock=(x,y,z)=>upper.get(x,y,z)||baseline.naturalAndLandmarkBlock(x,y,z);
  const world={
    base:{celestialFrontierGate:gate,celestialFrontierRavine:ravine,naturalAndLandmarkBlock},
    get:(x,y,z)=>upper.get(x,y,z)||native.get(x,y,z),
    getPack2State:(...cell)=>native.getPack2State(...cell)
  };
  const windcut={...windcutVent(gate),lower:gate.launch};
  const sides=[-1,1].map(side=>({...gleamstepVent(ravine,side),lower:ravine.launches[side<0?0:1]}));

  traverse(world,windcut,0,(player,step)=>{
    for(let frame=0;frame<220&&player.z<gate.z-14;frame++)step({forward:1});
    assert.ok(player.z>=gate.z-14&&player.onGround);
    assert.ok(Math.abs(player.feet-gate.floor-1)<.025);
    for(let frame=0;frame<220&&player.z-windcut.z>.12;frame++)step({forward:-1});
    return windcut;
  });

  for(const [index,from] of sides.entries()){
    const direction=index===0?1:-1;
    const to=sides[1-index];
    traverse(world,from,index===0?0:Math.PI,(player,step)=>{
      for(let frame=0;frame<850&&direction*(player.z-to.z)<-.18;frame++)step({forward:1});
      assert.ok(Math.abs(player.z-to.z)<.3);
      assert.ok(player.feet>ravine.floor+.75);
      return to;
    });
  }
  assert.deepEqual(baseline.save().edits,[]);
  assert.equal(native.pack2Cells.size,0);
  t.diagnostic(JSON.stringify({seed,gate,ravine,connection,socket}));
});
