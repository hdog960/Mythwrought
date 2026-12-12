import assert from 'node:assert/strict';
import test from 'node:test';
import {stepPlayer,waterImmersion} from '../src/physics.mjs';
import {BLOCK,collides} from '../src/voxel.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_GLEAMSTEP_GENERATOR as generator} from '../src/environment-ground.mjs';
import {qualifyGleamstepCrossing} from '../src/veilreach-expansion/frontier-crossings.mjs';
import {gleamstepVent,observeFrontierUpdraft,readFrontierLift} from '../src/veilreach-expansion/windcut-lift.mjs';

test('Survival crosses the entire ravine between the two original snow surfaces',()=>{
  const seed=27206,world=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const site=world.celestialFrontierRavine;
  const wind=p=>readFrontierLift(world,p);
  for(const side of [-1,1]){
    const from=gleamstepVent(site,side),to=gleamstepVent(site,-side);
    const player={x:from.x,z:from.z,feet:9,yaw:side<0?0:Math.PI,onGround:true,vX:0,vY:0,vZ:0};
    const trace=[];
    const capture=()=>trace.push(Object.freeze({...player,tick:trace.length,mode:'survival'}));
    const step=input=>{
      const result=stepPlayer(world,player,input,1/60,wind);
      assert.equal(result.ceiling,false);
      assert.equal(collides(world,player.x,player.feet,player.z),false);
      capture();
    };
    assert.deepEqual(wind(player),{...from,lower:9});
    assert.equal(waterImmersion(world,player),0);
    const [x,z]=[Math.floor(from.x),Math.floor(from.z)];
    const id=side<0?'gleamstep-north-updraft':'gleamstep-south-updraft';
    assert.deepEqual(observeFrontierUpdraft(world,player,()=>true),{id,point:[x,9,z]});
    assert.equal(observeFrontierUpdraft(world,player,(_x,y)=>y!==8),null);
    const natural=world.get(x,8,z);
    assert.ok(world.set(x,8,z,BLOCK.STONE));
    assert.equal(observeFrontierUpdraft(world,player,()=>true),null);
    assert.ok(world.set(x,8,z,natural));
    capture();
    step({jump:true});
    for(let frame=0;frame<1300&&player.feet<from.upper-.001;frame++)step({});
    assert.ok(Math.abs(player.feet-from.upper)<.002);
    for(let frame=0;frame<850&&-side*(player.z-to.z)<-.18;frame++)step({forward:1});
    assert.ok(Math.abs(player.z-to.z)<.3);
    assert.ok(player.feet>site.floor+.75);
    assert.deepEqual(wind(player),{...to,lower:9});
    step({jump:true});
    for(let frame=0;frame<1300&&player.feet>9+.001;frame++)step({});
    assert.ok(Math.abs(player.feet-9)<.002&&player.onGround);
    const accepted=new Set(trace);
    const verified=sample=>accepted.has(sample);
    const result=qualifyGleamstepCrossing(world,trace,()=>true,verified);
    assert.equal(result?.sourceRef,side<0?'gleamstep-north-to-south':'gleamstep-south-to-north');
    assert.equal(qualifyGleamstepCrossing(world,trace,()=>true,()=>false),null);
    assert.equal(qualifyGleamstepCrossing(world,[trace[0],trace.at(-1)],()=>true,verified),null);
    assert.equal(qualifyGleamstepCrossing(world,trace.filter((_,index)=>index!==5),()=>true,verified),null);
    const altered=trace.slice();
    altered[10]={...altered[10],mode:'creative'};
    assert.equal(qualifyGleamstepCrossing(world,altered,()=>true,()=>true),null);
    assert.equal(waterImmersion(world,player),0);
  }
  assert.deepEqual(world.save().edits,[]);
});
