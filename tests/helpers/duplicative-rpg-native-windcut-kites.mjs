import assert from 'node:assert/strict';
import {createLiveMobSession} from '../../src/mobs/live-game.mjs';
import {sampleSkyAtmosphere} from '../../src/sky-atmosphere.mjs';
import {openWindcutKite, WINDCUT_KITE_MOLT_FLIGHT_HEIGHT} from '../../src/veilreach-expansion/mounted-windcut-kite.mjs';

export function mountNativeWindcutKites(slot, storage, readTime, host = {}) {
  const {world, readWorldTimeMs} = slot;
  const pose = () => slot.session.player.pose;
  const kite = openWindcutKite(world, {readTime});
  assert.ok(kite);
  return createLiveMobSession({world, seed: world.seed, storage, nativeFauna: [kite], physicalSections: true,
    playerAt() {
      const {x, y, z} = pose();
      return [x, y, z];
    },
    playerGrounded: () => slot.movementState().onGround,
    resident(cx, cz) {
      const {x, z} = pose();
      return Math.abs(cx - Math.floor(x / 16)) <= 1 && Math.abs(cz - Math.floor(z / 16)) <= 1;
    },
    biomeAt: () => 'alpine', caveAt: () => ({underground: false}), allowNativeFauna: () => true,
    skyAt() {
      const {daylight, sunDirection} = sampleSkyAtmosphere(readWorldTimeMs());
      return {light: Math.max(.42, Math.min(1, daylight)), dayPhase: daylight > .8 ? 'day' : daylight < .17 ? 'night' :
        sunDirection[0] > 0 ? 'dawn' : 'dusk'};
    }, ...host});
}

export function observeOriginalKiteReturns(fauna, step, {species, origins}, limit) {
  const actors = () => fauna.nativeFaunaActors(species);
  const flew = new Set(), returned = new Set();
  for (let tick = 0; tick < limit && returned.size < origins.length; tick++) {
    step();
    for (const actor of actors()) {
      if (actor.motionMode === 'fly' && !actor.grounded && actor.position[1] > actor.origin[1] + WINDCUT_KITE_MOLT_FLIGHT_HEIGHT)
        flew.add(actor.id);
      if (actor.grounded && flew.has(actor.id) &&
          Math.hypot(...actor.position.map((value, index) => value - actor.origin[index])) < .16) returned.add(actor.id);
    }
  }
  assert.equal(returned.size, origins.length, JSON.stringify({flew: [...flew], returned: [...returned], actors: actors()}));
  assert.deepEqual(actors().map(({origin}) => origin).sort((a, b) => b[2] - a[2]), origins);
}
