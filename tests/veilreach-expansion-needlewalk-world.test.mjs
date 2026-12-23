import assert from 'node:assert/strict';
import test from 'node:test';
import {WORLD_ASCENSION_NEEDLEWALK_GENERATOR,WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR}
  from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {observeNeedlewalk} from '../src/veilreach-expansion/windcut-gate.mjs';
import {BLOCK} from '../src/voxel.mjs';

test('the mounted Needlewalk carries both native walking directions and a provenance-checked map marker',()=>{
  const seed=27206,profile=fourRegionProfile(seed,WORLD_ASCENSION_NEEDLEWALK_GENERATOR);
  const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
  const gate=base.celestialFrontierGate,site=base.celestialFrontierNeedlewalk;
  const floor=[site.x,site.floor,site.z],point=[site.x,site.floor+1,site.z];
  const resident=()=>true;
  assert.equal(base.upperSourceProfile.sourceVersion,'celestial-frontier-needlewalk-v1');
  assert.deepEqual(base.generatedDungeonSite.socket,[556,-182,390]);
  const player={x:gate.x+.5,z:gate.z+.5,feet:gate.floor+1,onGround:true,vX:0,vY:0,vZ:0};
  const walk=(target,yaw)=>{
    const direction=Math.sign(target-player.x);
    player.yaw=yaw;
    for(let frame=0;frame<1150&&direction*(target-player.x)>.025;frame++){
      const step=stepPlayer(world,player,{forward:1},1/60);
      assert.equal(step.hitWall,false);
      assert.ok(player.onGround&&Math.abs(player.feet-gate.floor-1)<.035);
    }
    assert.ok(Math.abs(player.x-target)<.1);
  };

  assert.equal(observeNeedlewalk(world,player,resident),null);
  walk(site.x+.5,-Math.PI/2);
  assert.deepEqual(observeNeedlewalk(world,player,resident),{id:'needlewalk',point});
  assert.equal(observeNeedlewalk(world,player,(_x,y)=>y!==site.floor+2),null);
  assert.equal(observeNeedlewalk(world,{...player,onGround:false},resident),null);
  const atAerie={...player};
  walk(gate.x+.5,Math.PI/2);
  assert.notEqual(world.get(...floor),BLOCK.AIR);
  assert.ok(world.set(...floor,BLOCK.AIR));
  const saved=world.save(),reopened=restoreFourRegionWorld(saved,profile);
  assert.deepEqual(reopened.save(),saved);
  assert.equal(observeNeedlewalk(reopened,atAerie,resident),null);

  const older=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR));
  assert.equal(older.upperSourceProfile.sourceVersion,'celestial-frontier-windcut-hollow-v1');
  assert.equal(older.celestialFrontierNeedlewalk,undefined);
  assert.deepEqual(older.celestialFrontierGate,gate);
  assert.deepEqual(older.celestialFrontierRavine,base.celestialFrontierRavine);
  assert.equal(older.get(...floor),BLOCK.AIR);
  assert.deepEqual(older.generatedDungeonSite.socket,base.generatedDungeonSite.socket);
});
