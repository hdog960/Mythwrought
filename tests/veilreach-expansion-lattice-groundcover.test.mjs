import assert from 'node:assert/strict';
import test from 'node:test';
import {isBiome130BlockId} from '../src/biome130-registry.mjs';
import {environmentGround,WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR,WORLD_ASCENSION_LATTICE_SOUND_GENERATOR}
  from '../src/environment-ground.mjs';
import {isMountainV8Material} from '../src/manual-biomes/mountain-v8-materials.mjs';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {isPack2LiveId} from '../src/pack2-integration.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {veilreachGroundcoverId} from '../src/veilreach/flora.mjs';
import {archipelagoGroundcover} from '../src/veilreach-expansion/frontier-groundcover-catalog.mjs';
import {BLOCK,meshChunk,raycast} from '../src/voxel.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';

test('Lattice groundcover renders original native shapes and preserves rooted edits',()=>{
  const seed=27206,profile=fourRegionProfile(seed,WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR);
  const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
  const prior=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_LATTICE_SOUND_GENERATOR));
  const ids=archipelagoGroundcover.map(({id})=>veilreachGroundcoverId(id));
  assert.equal(new Set(ids).size,31);
  assert.ok(ids.every(id=>!environmentGround(id)&&!isBiome130BlockId(id)&&!isMountainV8Material(id)&&!isPack2LiveId(id)));
  const plants=base.celestialFrontierGroundcover;
  assert.equal(plants.length,60);
  assert.equal(new Set(plants.map(({plant})=>plant.id)).size,15);
  assert.deepEqual(base.celestialFrontierArchipelago,prior.celestialFrontierArchipelago);
  assert.equal(prior.celestialFrontierGroundcover,undefined);
  for(const {plant,cell:[x,y,z]} of plants){
    assert.equal(prior.get(x,y,z),BLOCK.AIR);
    assert.notEqual(prior.get(x,y-1,z),BLOCK.AIR);
    assert.equal(world.get(x,y,z),veilreachGroundcoverId(plant.id));
  }

  const cell=[493,144,512],root=[493,143,512],rootMaterial=prior.get(...root);
  const eye=[494.5,145.55,516.5],aim=[493.52,144.24,512.53];
  const direction=aim.map((coordinate,axis)=>coordinate-eye[axis]),length=Math.hypot(...direction);
  assert.deepEqual(raycast(world,eye,direction.map(value=>value/length),4.5)?.hit,cell);
  assert.equal(world.get(...cell),veilreachGroundcoverId('veilreach:flora:seep-paddlewort'));
  const section=runtimeSectionForY(cell[1]);
  validateUpperSectionGeometry(meshChunk(world,Math.floor(cell[0]/16),Math.floor(cell[2]/16),section),new Float32Array());
  assert.ok(world.set(...root,BLOCK.AIR));
  assert.equal(world.get(...cell),BLOCK.AIR);
  assert.ok(world.set(...root,rootMaterial));
  assert.equal(world.get(...cell),veilreachGroundcoverId('veilreach:flora:seep-paddlewort'));
  assert.ok(world.set(...cell,BLOCK.AIR));
  const saved=world.save(),reopened=restoreFourRegionWorld(saved,profile);
  assert.equal(reopened.get(...cell),BLOCK.AIR);
  assert.deepEqual(reopened.save(),saved);
});
