import assert from 'node:assert/strict';
import test from 'node:test';
import { routePosition } from '../src/civilization/workplace-citizen.mjs';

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
