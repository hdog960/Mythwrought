import assert from 'node:assert/strict';
import test from 'node:test';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { createLiveMobSession } from '../src/mobs/live-game.mjs';
import { WINDFOLD_NEEDLEWALK_GENERATOR } from '../src/veilreach-expansion/frontier-botany-catalog.mjs';
import { openWindcutKite } from '../src/veilreach-expansion/mounted-windcut-kite.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';

test('the original Kite pair survives leaving and returning to its streamed habitat', () => {
  const seed = 27206;
  const world = new FourRegionWorld(seed, fourRegionProfile(seed, WINDFOLD_NEEDLEWALK_GENERATOR));
  const gate = world.celestialFrontierGate;
  const approach = [gate.x + .5, gate.floor + 1, gate.z - 8.5];
  let observer = approach, resident = true, upperResident = true, phase = 'night';
  const perchSection = runtimeSectionForY(approach[1]);
  const values = new Map();
  const session = createLiveMobSession({
    world, seed, nativeFauna: openWindcutKite(world), playerAt: () => observer,
    resident: (_x, _z, section) => resident && (upperResident || section <= perchSection),
    storage: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) },
    biomeAt: () => 'alpine', caveAt: () => null, skyAt: () => ({ light: .2, dayPhase: phase }),
  });
  const actors = () => session.nativeFaunaActors('frontier-windcut-kite');
  const identities = () => actors().map(({ id, origin }) => ({ id, origin })).sort((a, b) => a.id.localeCompare(b.id));
  function advance(seconds) {
    for (let frame = 0; frame < seconds * 30; frame++) session.advance(1 / 30);
  }

  try {
    advance(2);
    const original = identities();
    assert.equal(original.length, 2);
    assert.ok(actors().every(actor => actor.grounded));
    phase = 'day';
    for (let second = 0; second < 30 && !actors().every(actor => runtimeSectionForY(actor.position[1]) > perchSection); second++) advance(1);
    assert.ok(actors().every(actor => !actor.grounded && runtimeSectionForY(actor.position[1]) > perchSection));

    observer = [approach[0] + 256, approach[1], approach[2] + 256];
    resident = false;
    phase = 'night';
    advance(14);
    assert.deepEqual(identities(), original);
    assert.ok(actors().every(actor => actor.state === 'dormant'));
    assert.equal(session.drawEntities().filter(actor => actor.species?.id === 'frontier-windcut-kite').length, 0);

    observer = approach;
    resident = true;
    upperResident = false;
    advance(3);
    assert.deepEqual(identities(), original);
    assert.ok(actors().every(actor => actor.grounded && actor.state !== 'dormant'));
    const [x, y, z] = original[0].origin;
    observer = [x, y, z + .85];
    assert.deepEqual(session.nearbyFaunaMolt(), []);
  } finally {
    session.dispose();
  }
});
