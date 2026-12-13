import assert from 'node:assert/strict';
import test from 'node:test';
import { createCitizenWorkday, routePosition } from '../src/civilization/workplace-citizen.mjs';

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
