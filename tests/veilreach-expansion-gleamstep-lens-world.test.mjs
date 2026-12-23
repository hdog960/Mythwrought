import assert from 'node:assert/strict';
import test from 'node:test';
import {WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR,WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR}
  from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {observeMountedGleamstepLens} from '../src/veilreach-expansion/needlewatch-source.mjs';
import {BLOCK,collides} from '../src/voxel.mjs';

test('mounted Gleamstep Lens preserves the original ravine, two physical mouths, and grounded discovery',()=>{
  const seed=27206,profile=fourRegionProfile(seed,WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR);
  const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
  const lens=base.celestialFrontierLens,ravine=base.celestialFrontierRavine;
  const older=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR));
  assert.equal(base.upperSourceProfile.sourceVersion,'celestial-frontier-gleamstep-lens-v1');
  assert.equal(older.celestialFrontierLens,undefined);
  assert.deepEqual(older.celestialFrontierRavine,ravine);
  assert.deepEqual(older.celestialFrontierNeedlewatchRelay,base.celestialFrontierNeedlewatchRelay);
  assert.deepEqual(older.generatedDungeonSite.socket,base.generatedDungeonSite.socket);
  assert.deepEqual(lens.mouths,[[286,165,502],[286,165,515]]);
  assert.equal(lens.cells.length,411);
  for(const cell of lens.cells){
    assert.notEqual(older.naturalAndLandmarkBlock(...cell),BLOCK.AIR);
    assert.equal(world.get(...cell),BLOCK.AIR);
  }

  const [cx,feet,cz]=lens.chamber;
  const player={x:ravine.x+.5,z:lens.mouths[0][2]+.5,feet,onGround:true,vX:0,vY:0,vZ:0};
  const walk=(axis,target)=>{
    const direction=Math.sign(target-player[axis]);
    const yaw=axis==='x'?direction*Math.PI/2:direction>0?0:Math.PI;
    Object.assign(player,{yaw,vX:0,vY:0,vZ:0});
    for(let frame=0;frame<650&&direction*(target-player[axis])>.02;frame++){
      const step=stepPlayer(world,player,{forward:1},1/60);
      assert.equal(step.hitWall,false);
      assert.equal(collides(world,player.x,player.feet,player.z),false);
      assert.ok(player.onGround&&Math.abs(player.feet-feet)<.025);
    }
    assert.ok(Math.abs(player[axis]-target)<.1);
  };
  for(const index of [0,1]){
    walk('x',cx+.5);
    walk('z',cz+.5);
    assert.deepEqual(observeMountedGleamstepLens(world,player,()=>true),{id:'gleamstep-lens',point:lens.chamber});
    assert.equal(observeMountedGleamstepLens(world,player,(_x,y)=>y!==feet+4),null);
    walk('z',lens.mouths[1-index][2]+.5);
    walk('x',ravine.x+.5);
  }
  const roof=[cx,feet+4,cz],station={x:cx+.5,z:cz+.5,feet,onGround:true};
  assert.notEqual(world.get(...roof),BLOCK.AIR);
  assert.ok(world.set(...roof,BLOCK.AIR));
  const saved=world.save(),reopened=restoreFourRegionWorld(saved,profile);
  assert.deepEqual(reopened.save(),saved);
  assert.equal(observeMountedGleamstepLens(reopened,station,()=>true),null);
});
