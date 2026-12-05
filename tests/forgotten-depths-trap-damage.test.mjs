import assert from 'node:assert/strict';
import test from 'node:test';
import { createForgottenDepthsTraps } from '../src/age-of-integration/forgotten-depths-traps.mjs';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator } from '../src/environment-ground.mjs';
import { mountClosedV41Entrance } from '../src/forgotten-depths/closed-v41-entrance.mjs';
import { trapCatalog } from '../src/forgotten-depths/traps.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';

test('signed dungeon traps accept one native health effect per original cycle', () => {
  const seed = 180;
  const base = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const mounted = mountClosedV41Entrance(base, { getItem: () => null });
  const { geometry, furnishing } = mounted.forgottenDepthsLayout;
  const expectedDamage = new Map([
    ['freezing-vent', 5], ['electric-arc', 6], ['magical-pulse', 8], ['flame-vent', 7], ['falling-rubble', 9],
  ]);
  const catalog = trapCatalog(geometry, furnishing);
  assert.deepEqual(new Set(catalog.map(site => site.family)), new Set(expectedDamage.keys()));

  for (const site of catalog) {
    const room = geometry.rooms.find(room => room.id === site.roomId);
    const player = { x: room.x + .5, feet: room.y + 1, z: room.z + .5, onGround: true };
    let isResident = true, active = true, cover = null;
    const emitted = [];
    const traps = createForgottenDepthsTraps({
      world: { forgottenDepthsLayout: mounted.forgottenDepthsLayout,
        get: (x, y, z) => cover?.[0] === x && cover[1] === y && cover[2] === z ? 8 : mounted.get(x, y, z) },
      readPlayer: () => player, isCurrent: () => active, resident: () => isResident,
      notify: () => {}, deliverAlarm: () => false,
    });
    const discovered = { discovered: [site.roomId], disarmedTraps: [] };
    const apply = amount => { emitted.push(amount); return true; };

    if (site.family === 'electric-arc') {
      cover = site.path[0];
      for (let frame = 0; frame <= site.timing.warning + site.timing.active; frame++) {
        traps.step(discovered);
        assert.equal(traps.consumeDamage(apply), false);
      }
      cover = null;
      for (let frame = 0; frame < site.timing.cooldown; frame++) traps.step(discovered);
    } else traps.step(discovered);

    assert.equal(traps.status()?.phase, 'warning');
    assert.equal(traps.consumeDamage(apply), false);
    for (let frame = 0; frame < site.timing.warning + site.timing.active && !traps.status().exposure.length; frame++)
      traps.step(discovered);
    assert.ok(traps.status().exposure.length, site.id);
    isResident = false;
    assert.equal(traps.consumeDamage(apply), false);
    isResident = true;
    active = false;
    assert.equal(traps.consumeDamage(apply), false);
    active = true;
    assert.equal(traps.consumeDamage(() => false), false);
    assert.equal(traps.consumeDamage(apply), true);
    for (let frame = 0; frame < site.timing.active; frame++) {
      traps.step(discovered);
      assert.equal(traps.consumeDamage(apply), false);
    }
    assert.deepEqual(emitted, [expectedDamage.get(site.family)], site.id);
  }
});
