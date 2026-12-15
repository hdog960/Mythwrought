import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer, WALK_SPEED} from '../src/physics.mjs';
import {gleamstepVent, observeFrontierUpdraft, readFrontierLift} from '../src/veilreach-expansion/windcut-lift.mjs';

test('the archived stock departure reaches the original north Gleamstep vent with corrected forward steering', async t => {
  const source = new URL('../docs/developer-checkpoints/evidence/2026-12-14/duplicative-rpg-v1272-stock-needlewatch-c1.json', import.meta.url);
  const {seed, generator, steps} = JSON.parse(await readFile(source, 'utf8'));
  const {point, reached} = steps.at(-2).stops.at(-1);
  assert.deepEqual([seed, generator, point], [27206, 'mythwrought-world-ascension-v93-windfold-needlewalk', [282.5, 165, 487.5]]);
  assert.equal(reached.x, 282.4435673527536);
  assert.ok(reached.onGround && !reached.creative);
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const original = world.save(), ravine = world.base.celestialFrontierRavine;
  const vent = {...gleamstepVent(ravine, -1), lower: ravine.launches[0]};
  const readWind = player => readFrontierLift(world, player);
  const range = player => Math.hypot(vent.x - player.x, vent.z - player.z);
  const heading = player => Math.atan2(vent.x - player.x, vent.z - player.z);
  const dt = .01;

  function approach(vX, steer) {
    // The browser pose gives facing and position. Exercise the original eastward
    // walk-speed bound and a stopped player without guessing its unseen velocity.
    const player = {...reached, vX, vY: 0, vZ: 0};
    player.yaw = heading(player);
    let closest = Infinity;
    for (let tick = 0; tick < 400; tick++) {
      const distance = range(player);
      closest = Math.min(closest, distance);
      if (distance < .16) return {player, tick, closest};
      if (player.feet < vent.upper - 1.25 && distance > .32) return {player, tick, closest, refused: true};
      if (steer) player.yaw = heading(player);
      stepPlayer(world, player, {forward: 1}, dt, readWind);
    }
    assert.fail('Short vent approach did not settle within its no-progress bound');
  }
  const former = approach(WALK_SPEED, false);
  assert.ok(former.refused && former.closest > .16 && former.tick < 120);
  assert.equal(readWind(former.player), null);
  const witnessed = [];
  for (const vX of [0, WALK_SPEED]) {
    const {player, tick, closest, refused} = approach(vX, true);
    assert.ok(!refused && tick < 120 && closest < .16);
    assert.deepEqual(readWind(player), vent);
    const before = [player.x, player.feet, player.z];
    assert.deepEqual(stepPlayer(world, player, {jump: true}, dt, readWind).windStart, {direction: -1});
    for (let frame = 0; frame < 2400 && !(player.onGround && Math.abs(player.feet - vent.lower) < .03); frame++)
      stepPlayer(world, player, {}, dt, readWind);
    assert.ok(player.onGround && range(player) < .32);
    assert.deepEqual(observeFrontierUpdraft(world, player, () => true), {id: 'gleamstep-north-updraft', point: [282, 9, 486]});
    witnessed.push({vX, tick, closest, before, landing: [player.x, player.feet, player.z]});
  }
  assert.deepEqual(world.save(), original);
  assert.deepEqual(world.pack2Snapshot().cells, []);
  t.diagnostic(JSON.stringify({source: reached, formerClosest: former.closest, formerRefusalTick: former.tick, witnessed}));
});
