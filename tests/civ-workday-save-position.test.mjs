import assert from 'node:assert/strict';
import test from 'node:test';
import { createCitizenWorkday, routePosition } from '../src/civilization/workplace-citizen.mjs';
import { createLiveMobSession } from '../src/mobs/live-game.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../src/world-ascension/aetherwilds-workplace-actors.mjs';

test('workday saves retain the actual height along an authored step', () => {
  const home = [.5, 13, .5];
  const counter = [1.5, 12, .5];
  const shifts = [[counter], [home]];
  const outbound = { shift: 0, waypoint: 0, wait: 0 };
  assert.equal(routePosition({ ...outbound, position: [1.1, 12.5, .5] }, home, shifts), true);
  assert.equal(routePosition({ ...outbound, shift: 1, position: [1.1, 12.5, .5] }, home, shifts), true);
  assert.equal(routePosition({ ...outbound, position: [1.1, 11, .5] }, home, shifts), false);
  assert.equal(routePosition({ ...outbound, position: [1.1, 12.5, 2] }, home, shifts), false);
  assert.equal(routePosition({ ...outbound, wait: .5, position: [1.45, 12.5, .5] }, home, shifts), false);
  assert.equal(routePosition({ ...outbound, wait: .5, position: counter }, home, shifts), true);
});

test('a fresh workplace start uses a valid serving position and retains its return route', () => {
  const home = [.5, 13, .5], counter = [1.5, 13, .5];
  const shifts = [[counter], [home]];
  const intents = { travel: ['outbound', 'returning'], rest: ['serving', 'home'] };
  const onsite = createCitizenWorkday(shifts, home, intents, null, 0, true);
  assert.equal(onsite.restored, false);
  assert.deepEqual(onsite.start, counter);
  assert.equal(onsite.intent, 'serving');
  const saved = onsite.snapshot(counter);
  assert.equal(routePosition(saved, home, shifts), true);
  const reopened = createCitizenWorkday(shifts, home, intents, saved, 0);
  assert.equal(reopened.restored, true);
  assert.equal(reopened.intent, 'serving');
  for (let frame = 0; frame < 51; frame++) reopened.command({ position: counter }, .1, () => true);
  assert.equal(reopened.intent, 'returning');
  assert.deepEqual(createCitizenWorkday(shifts, home, intents, null, 0).start, home);
});

test('a worker at the public receiving station keeps its completed output while serving', () => {
  const receiving = [.5, 13, .5], threshing = [1.5, 13, .5];
  const shifts = [[threshing], [receiving]];
  const intents = { travel: ['to-pad', 'to-receiving'], rest: ['thresh', 'receive'] };
  const restored = { shift: 1, waypoint: 0, wait: 4.9, position: receiving, completedCycles: 1 };
  const workday = createCitizenWorkday(shifts, receiving, intents, restored, 1, false, 5, 1);

  workday.command({ position: receiving }, .5, () => true, true);
  assert.equal(workday.intent, 'receive');
  assert.equal(workday.completedCycles, 1);
  assert.equal(routePosition(workday.snapshot(receiving), receiving, shifts), true);

  workday.command({ position: receiving }, .5, () => true);
  assert.equal(workday.intent, 'to-pad');
  assert.equal(workday.completedCycles, 2);
});

test('city residents keep their workday across streaming with more registered citizens than physical slots', () => {
  const intents = { travel: ['outbound', 'returning'], rest: ['serving', 'home'] };
  const saved = new Map();
  let observer = [.5, 11, .5], interruptFirstSave = true;
  const protectedCitizens = Array.from({ length: 72 }, (_, index) => {
    const id = `resident-${index}`;
    const home = [512 * Math.floor(index / 12) + .5, 11, 2 * (index % 12) + .5];
    const work = [home[0] + 1, home[1], home[2]], shifts = [[work], [home]];
    return { id, home, species: { ...ELDERWOOD_WORKERS[0].species, id }, isCurrent: () => true,
      createWorkday: () => createCitizenWorkday(shifts, home, intents, saved.get(id), 0),
      saveWorkday(state) {
        if (index === 0 && interruptFirstSave) return false;
        assert.equal(routePosition(state, home, shifts), true);
        saved.set(id, structuredClone(state));
        return true;
      } };
  });
  const mobSession = createLiveMobSession({ seed: 179, world: { get: (_x, y) => y === 10 ? BLOCK.STONE : BLOCK.AIR },
    storage: { getItem: () => null, setItem() {} }, protectedCitizens, playerAt: () => observer,
    resident: (x, z, section) => section === 0 && Math.abs(x - Math.floor(observer[0] / 16)) <= 1 && z >= 0 && z <= 1,
    biomeAt: () => null, skyAt: () => null, caveAt: () => ({ underground: false }) });
  try {
    assert.ok(protectedCitizens.every(({ id }) => mobSession.citizenStatus(id)?.id === id));
    mobSession.advance(.1);
    const first = mobSession.citizenStatus('resident-0').actor;
    assert.ok(first.grounded);
    assert.equal(mobSession.citizenStatus('resident-12').actor, undefined);
    observer = protectedCitizens[12].home;
    mobSession.advance(.1);
    assert.equal(mobSession.citizenStatus('resident-0').actor.id, first.id);
    assert.ok(mobSession.citizenStatus('resident-12').actor.grounded);
    interruptFirstSave = false;
    for (let group = 2; group < 6; group++) {
      observer = protectedCitizens[group * 12].home;
      mobSession.advance(.1);
      assert.ok(mobSession.citizenStatus(`resident-${group * 12}`).actor.grounded);
      assert.ok(mobSession.status().counts.total <= 32 && mobSession.status().counts.awake <= 8);
    }
    assert.equal(mobSession.citizenStatus('resident-0').actor, undefined);
    assert.ok(saved.size >= 48);
    observer = protectedCitizens[0].home;
    const restored = saved.get('resident-0').position;
    mobSession.advance(.001);
    const reopened = mobSession.citizenStatus('resident-0');
    assert.ok(reopened.restored && reopened.actor.grounded);
    assert.deepEqual(reopened.actor.position, restored);
  } finally {
    mobSession.dispose();
  }
});
