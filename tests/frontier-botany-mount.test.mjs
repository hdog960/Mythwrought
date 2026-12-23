import assert from 'node:assert/strict';
import test from 'node:test';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { isWorldAscensionGenerator } from '../src/environment-ground.mjs';
import { veilreachPlant } from '../src/veilreach/flora.mjs';
import { BLOCK } from '../src/voxel.mjs';

test('the new Windfold edition mounts original botanical shapes without moving older profiles', () => {
  const seed=27206, generator='mythwrought-world-ascension-v92-windfold-chain';
  assert.ok(isWorldAscensionGenerator(generator));
  const world=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const previous='mythwrought-world-ascension-v85-windfold-chain';
  const old=new FourRegionWorld(seed,fourRegionProfile(seed,previous));
  assert.deepEqual(world.celestialFrontierArchipelago,old.celestialFrontierArchipelago);
  const rows=world.celestialFrontierBotany;
  assert.ok(rows.length>0);
  const rare=rows.find(entry=>entry.plant.rare);
  assert.ok(rare);
  const [x,y,z]=rare.cell;
  const original=world.get(x,y,z);
  assert.equal(veilreachPlant(original),rare.plant);
  assert.equal(old.get(x,y,z),BLOCK.AIR);
  assert.ok(world.set(x,y-1,z,BLOCK.AIR));
  assert.equal(world.get(x,y,z),BLOCK.AIR);
  assert.ok(world.set(x,y-1,z,old.get(x,y-1,z)));
  assert.equal(world.get(x,y,z),original);
});
