import assert from 'node:assert/strict';
import test from 'node:test';
import {WORLD_ASCENSION_NEEDLEWALK_GENERATOR,WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR}
  from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {observeNeedlewatchRelay} from '../src/veilreach-expansion/needlewatch-source.mjs';
import {BLOCK} from '../src/voxel.mjs';

test('Needlewatch Relay uses the original supported aerie and a stock resident map witness',()=>{
  const seed=27206,profile=fourRegionProfile(seed,WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR);
  const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
  const {celestialFrontierNeedlewalk:aerie,celestialFrontierNeedlewatchRelay:relay}=base;
  const older=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_NEEDLEWALK_GENERATOR));
  assert.equal(base.upperSourceProfile.sourceVersion,'celestial-frontier-needlewatch-relay-v1');
  assert.equal(older.celestialFrontierNeedlewatchRelay,undefined);
  assert.deepEqual(older.celestialFrontierNeedlewalk,aerie);
  assert.deepEqual(older.generatedDungeonSite.socket,base.generatedDungeonSite.socket);
  assert.deepEqual(relay.entrance,[214,147,266]);
  assert.equal(relay.cells.length,38);
  for(const [x,y,z,id] of relay.cells){
    assert.equal(older.get(x,y,z),BLOCK.AIR);
    assert.equal(world.get(x,y,z),id);
  }

  const player={x:aerie.x+.5,z:aerie.z+.5,feet:aerie.floor+1,onGround:true,vX:0,vY:0,vZ:0};
  const walk=(axis,target,yaw)=>{
    const direction=Math.sign(target-player[axis]);
    Object.assign(player,{yaw,vX:0,vY:0,vZ:0});
    for(let frame=0;frame<300&&direction*(target-player[axis])>.025;frame++)
      stepPlayer(world,player,{forward:1},1/60);
    assert.ok(Math.abs(player[axis]-target)<.12,JSON.stringify({axis,target,player}));
  };
  assert.equal(observeNeedlewatchRelay(world,player,()=>true),null);
  walk('x',relay.entrance[0]+.5,-Math.PI/2);
  walk('z',relay.sightingLine[2]+.5,Math.PI);
  assert.deepEqual(observeNeedlewatchRelay(world,player,()=>true),{id:'needlewatch-relay',point:relay.sightingLine});
  const [x,y,z]=relay.sightingLine,station={...player};
  assert.equal(observeNeedlewatchRelay(world,player,(_x,_y,cz)=>cz!==z-1),null);
  walk('z',aerie.z+.5,0);
  walk('x',aerie.x+.5,Math.PI/2);
  assert.ok(player.onGround&&Math.abs(player.feet-aerie.floor-1)<.025);
  assert.ok(world.set(x,y,z-1,BLOCK.AIR));
  const saved=world.save(),reopened=restoreFourRegionWorld(saved,profile);
  assert.deepEqual(reopened.save(),saved);
  assert.equal(observeNeedlewatchRelay(reopened,station,()=>true),null);
});
