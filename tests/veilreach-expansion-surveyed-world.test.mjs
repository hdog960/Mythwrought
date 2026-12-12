import assert from 'node:assert/strict';
import test from 'node:test';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR as generator}
  from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {waterImmersion} from '../src/physics.mjs';
import {BLOCK,raycast} from '../src/voxel.mjs';
import {GLEAMSTEP_RUSH_ID} from '../src/veilreach/flora.mjs';
import {canRenewGleamstepRush,observeGleamstepFiber} from '../src/veilreach-expansion/gleamstep-harvest.mjs';
import {createCelestialFrontierSource} from '../src/veilreach-expansion/source.mjs';
import {gleamstepVent,observeFrontierUpdraft,readFrontierLift,windcutVent} from '../src/veilreach-expansion/windcut-lift.mjs';

for(const [seed,connection,socket] of [
  [27070,[647,-149,124],[771,-149,124]],
  [27193,[372,-158,127],[496,-158,127]],
  [27206]
])test('fresh surveyed world retains all three native launches and dungeon on seed '+seed,t=>{
  const started=performance.now();
  const profile=fourRegionProfile(seed,generator);
  const base=new FourRegionWorld(seed,profile);
  t.diagnostic('Native generation: '+Math.round(performance.now()-started)+' ms');
  const world=new Pack2LiveWorld(base);
  const {celestialFrontierGate:gate,celestialFrontierRavine:ravine,generatedDungeonSite:dungeon}=base;
  assert.ok(gate&&ravine);
  const inherited=connection?{connection,socket}:new FourRegionWorld(seed,
    fourRegionProfile(seed,WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR)).generatedDungeonSite;
  assert.deepEqual(dungeon.connection,inherited.connection);
  assert.deepEqual(dungeon.socket,inherited.socket);
  const launches=[
    ['windcut-updraft',windcutVent(gate),gate.launch],
    ['gleamstep-north-updraft',gleamstepVent(ravine,-1),ravine.launches[0]],
    ['gleamstep-south-updraft',gleamstepVent(ravine,1),ravine.launches[1]]
  ];
  for(const [id,vent,feet] of launches){
    const player={...vent,feet,onGround:true};
    assert.equal(waterImmersion(world,player),0);
    assert.equal(readFrontierLift(world,player)?.lower,feet);
    assert.deepEqual(observeFrontierUpdraft(world,player,()=>true),
      {id,point:[Math.floor(vent.x),feet,Math.floor(vent.z)]});
  }
  assert.deepEqual(base.save().edits,[]);
  const cell=[gate.x,gate.floor,gate.z-14];
  const original=base.get(...cell);
  assert.notEqual(original,BLOCK.AIR);
  assert.ok(base.set(...cell,BLOCK.AIR));
  const saved=JSON.stringify(base.save());
  const reopened=restoreFourRegionWorld(JSON.parse(saved),profile);
  assert.equal(reopened.get(...cell),BLOCK.AIR);
  assert.equal(reopened.naturalAndLandmarkBlock(...cell),original);
  assert.deepEqual(reopened.celestialFrontierGate,gate);
  assert.deepEqual(reopened.celestialFrontierRavine,ravine);
  assert.equal(JSON.stringify(reopened.save()),saved);
});

test('a surveyed terrace supplies the original resident rush harvest and renewal observations',()=>{
  const seed=27070;
  const world=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const site=world.celestialFrontierRavine;
  let target;
  outer: for(let z=site.z-15;z<=site.z+15;z++){
    const player={x:site.x+.5,feet:site.floor+1,z:z+.5,onGround:true};
    const eye=[player.x,player.feet+1.55,player.z];
    for(let x=site.x-7;x<=site.x+7;x++){
      for(let y=site.floor+1;y<=site.floor+6;y++){
        if(world.get(x,y,z)!==GLEAMSTEP_RUSH_ID)continue;
        const offset=[x+.42-eye[0],y+.5-eye[1],z+.47-eye[2]];
        const length=Math.hypot(...offset),direction=offset.map(component=>component/length);
        const cell=[x,y,z];
        if(raycast(world,eye,direction,6)?.hit?.every((value,index)=>value===cell[index])){
          target={player,eye,direction,cell};
          break outer;
        }
      }
    }
  }
  assert.ok(target,'A native rush must be reachable from the surveyed fault floor');
  const observed={world,...target,creative:false,revision:0,residentAt:()=>true};
  assert.deepEqual(observeGleamstepFiber(observed)?.cell,target.cell);
  assert.equal(observeGleamstepFiber({...observed,creative:true}),null);
  assert.ok(world.set(...target.cell,BLOCK.AIR));
  assert.equal(canRenewGleamstepRush(world,target.cell),true);
});

test('legacy v53, v54 and v55 restore their exact fixed formation coordinates and edit bytes',()=>{
  const seed=27206;
  for(const version of [53,54,55]){
    const profile=fourRegionProfile(seed,'mythwrought-world-ascension-v'+version);
    const original=createCelestialFrontierSource(seed,{gleamstep:version===54,rushes:version===55});
    const saved={schema:1,seed,edits:[[42,240,-42,BLOCK.STONE]]};
    const reopened=restoreFourRegionWorld(saved,profile);
    assert.deepEqual(reopened.celestialFrontierGate,original.gate);
    assert.deepEqual(reopened.celestialFrontierRavine,original.ravine);
    assert.equal(JSON.stringify(reopened.save()),JSON.stringify(saved));
  }
});
