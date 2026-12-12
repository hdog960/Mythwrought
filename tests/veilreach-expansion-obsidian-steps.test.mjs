import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR, WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { observeMountedFrontierCavern } from '../src/veilreach-expansion/frontier-caverns.mjs';
import { BLOCK } from '../src/voxel.mjs';

test('Obsidian Steps retains all four original spans and its two fault galleries', () => {
  const { samples }=JSON.parse(readFileSync(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-12/v551-obsidian-steps-native.json',import.meta.url)));
  const sample=samples.find(({seed})=>seed===27206);
  const { seed, cave, islandRoutes }=sample;
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR));
  const world=new Pack2LiveWorld(base);
  assert.equal(base.celestialFrontierArchipelago.id,'obsidian-steps');
  assert.equal(base.celestialFrontierArchipelago.spans.length,4);
  assert.deepEqual(base.celestialFrontierCavern.landmark,cave.landmark);
  assert.equal(base.celestialFrontierCavern.cuts.length,cave.cellCount);
  for(const route of [...islandRoutes,cave.caveRoute]){
    const positions=route.map(([x,feet,z])=>({x,feet,z}));
    for(const direction of [positions, positions.toReversed()]){
      const walked=traverseRetainedDescent(world,direction);
      assert.equal(walked.ok,true,JSON.stringify(walked));
      assert.equal(walked.reached,positions.length);
    }
  }
  const [x,feet,z]=cave.landmark.point;
  const pose={x:x+.5,feet,z:z+.5,onGround:true};
  const resident=()=>true;
  assert.deepEqual(observeMountedFrontierCavern(world,pose,resident),{id:'steps-fault',point:[x,feet,z]});
  assert.equal(observeMountedFrontierCavern(world,{...pose,onGround:false},resident),null);
  assert.equal(observeMountedFrontierCavern(world,pose,()=>false),null);
  assert.equal(world.set(x,cave.landmark.roof,z,BLOCK.AIR),true);
  assert.equal(observeMountedFrontierCavern(world,pose,resident),null);

  const earlier=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR));
  assert.equal(earlier.celestialFrontierArchipelago.id,'cloudwell-ring');
  assert.equal(earlier.celestialFrontierCavern.id,'cloudwell-tube');
  assert.ok(earlier.celestialFrontierSpillway);
});
