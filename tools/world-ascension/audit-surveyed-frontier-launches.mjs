import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { stepPlayer, waterImmersion } from '../../src/physics.mjs';
import { collides, BLOCK } from '../../src/voxel.mjs';
import { gleamstepVent, observeFrontierUpdraft, readFrontierLift, windcutVent } from '../../src/veilreach-expansion/windcut-lift.mjs';

const seedTexts = process.argv.slice(2);
const seeds = seedTexts.map(Number);
assert.ok(seeds.length && seeds.every((seed,index) => /^-?\d+$/.test(seedTexts[index]) && seed === (seed | 0)),
  'Pass one or more signed 32-bit world seeds');
for (const seed of seeds) {
  const profile = fourRegionProfile(seed, generator);
  const base = new FourRegionWorld(seed, profile);
  const world = new Pack2LiveWorld(base);
  const { celestialFrontierGate: gate, celestialFrontierRavine: ravine, generatedDungeonSite: dungeon } = base;
  const terrain = JSON.stringify(base.save());
  const vents = [
    ['windcut-updraft', windcutVent(gate), gate.launch],
    ['gleamstep-north-updraft', gleamstepVent(ravine,-1), ravine.launches[0]],
    ['gleamstep-south-updraft', gleamstepVent(ravine,1), ravine.launches[1]],
  ];
  const observations = [];
  for (const [id, vent, feet] of vents) {
    const player = { x:vent.x, z:vent.z, feet, yaw:0, onGround:true, vX:0, vY:0, vZ:0 };
    const expected = {id,point:[Math.floor(vent.x),feet,Math.floor(vent.z)]};
    assert.equal(waterImmersion(world,player),0);
    assert.equal(readFrontierLift(world,player)?.lower,feet);
    assert.deepEqual(observeFrontierUpdraft(world,player,()=>true),expected);
    assert.equal(observeFrontierUpdraft(world,player,()=>false),null);
    assert.equal(observeFrontierUpdraft(world,{...player,onGround:false},()=>true),null);
    const wind = pose => readFrontierLift(world,pose);
    function step(input) {
      const position = stepPlayer(world,player,input,1/60,wind);
      assert.equal(collides(world,player.x,player.feet,player.z),false);
      assert.equal(position.ceiling,false);
    }
    step({jump:true});
    let rise = 1;
    while (rise < 1300 && player.feet < vent.upper - .002) {
      step({});
      rise++;
    }
    assert.ok(Math.abs(player.feet-vent.upper)<.003,JSON.stringify({seed,id,player,vent,rise}));
    step({jump:true});
    let fall = 1;
    while (fall < 1300 && (Math.abs(player.feet-feet)>.002 || !player.onGround)) {
      step({});
      fall++;
    }
    assert.ok(Math.abs(player.feet-feet)<.002 && player.onGround,JSON.stringify({seed,id,player,vent,fall}));
    observations.push({ ...expected, upper:vent.upper, rise, fall });
  }
  assert.equal(JSON.stringify(base.save()),terrain);
  const cell=[gate.x,gate.floor,gate.z-14];
  const authored=base.get(...cell);
  assert.notEqual(authored,BLOCK.AIR);
  assert.ok(base.set(...cell,BLOCK.AIR));
  const edited=JSON.stringify(base.save());
  const reopened=restoreFourRegionWorld(JSON.parse(edited),profile);
  assert.equal(reopened.get(...cell),BLOCK.AIR);
  assert.equal(reopened.naturalAndLandmarkBlock(...cell),authored);
  assert.deepEqual(reopened.celestialFrontierGate,gate);
  assert.deepEqual(reopened.celestialFrontierRavine,ravine);
  assert.deepEqual(reopened.generatedDungeonSite,dungeon);
  assert.equal(JSON.stringify(reopened.save()),edited);
  assert.ok(base.set(...cell,authored));
  assert.equal(JSON.stringify(base.save()),terrain);
  console.log(JSON.stringify({seed,generator,sourceVersion:base.upperSourceProfile.sourceVersion,gate,ravine,dungeon,
    observations,terrainSha256:createHash('sha256').update(terrain).digest('hex'),nativeColdEditExact:true}));
}
