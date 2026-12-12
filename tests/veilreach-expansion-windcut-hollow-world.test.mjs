import assert from 'node:assert/strict';
import test from 'node:test';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK} from '../src/voxel.mjs';
import * as windcut from '../src/veilreach-expansion/windcut-gate.mjs';

test('Windcut Hollow is a real chamber in new saves with a native map witness',()=>{
  const seed=27070;
  const profile=fourRegionProfile(seed,'mythwrought-world-ascension-v57');
  const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
  const gate=base.celestialFrontierGate;
  const floor=gate.floor;
  const center=[gate.x+15,floor+1,gate.z];
  const roof=[center[0],floor+8,center[2]];
  const player={x:center[0]+.5,feet:center[1],z:center[2]+.5,onGround:true};
  const resident=()=>true;
  assert.equal(base.upperSourceProfile.sourceVersion,'celestial-frontier-windcut-hollow-v1');
  assert.equal(world.get(...center),BLOCK.AIR);
  assert.notEqual(world.get(...roof),BLOCK.AIR);
  assert.deepEqual(windcut.observeWindcutHollow(world,player,resident),{id:'windcut-hollow',point:center});
  assert.equal(windcut.observeWindcutHollow(world,player,(_x,y)=>y!==floor+8),null);
  assert.equal(windcut.observeWindcutHollow(world,{...player,onGround:false},resident),null);
  assert.ok(world.set(...roof,BLOCK.AIR));
  const saved=world.save(),reopened=restoreFourRegionWorld(saved,profile);
  assert.equal(windcut.observeWindcutHollow(reopened,player,resident),null);
  assert.deepEqual(reopened.save(),saved);

  const baseline=new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v56'));
  const older=baseline.celestialFrontierGate;
  assert.notEqual(baseline.get(older.x+15,older.floor+1,older.z),BLOCK.AIR);
  assert.equal(baseline.upperSourceProfile.sourceVersion,'celestial-frontier-surveyed-approaches-v1');
  assert.equal(windcut.observeWindcutHollow(baseline,player,resident),null);
});
