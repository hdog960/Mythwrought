import assert from 'node:assert/strict';
import test from 'node:test';
import { citizenWalkPace, createCitizenWorkday, routePosition } from '../src/civilization/workplace-citizen.mjs';
import { saffroncupCommute } from '../src/civilization/saffroncup-city-commute.mjs';
import { desertCityWorkdayMovement } from '../src/civilization/desert-city-resident.mjs';

const home = [0, 10, 0];
const away = [[2, 10, 0], [4, 11, 0], [4, 11, 3]];
const shifts = [away, [...away].reverse().slice(1).concat([home])];
const intents = { travel: ['walk-to-work', 'walk-home'], rest: ['serve', 'sleep'] };
const length = path => path.reduce((total, point, i) => total + Math.hypot(...[0, 2].map(axis =>
  point[axis] - (i ? path[i - 1] : home)[axis])), 0);

test('the unloaded cursor walks the authored route, rests and keeps a valid saved position', () => {
  const workday = createCitizenWorkday(shifts, home, intents, null, 0);
  workday.enterUnloaded(home);
  const speed = 2;
  const travel = length(away) / speed;
  let elapsed = 0;
  while (workday.intent !== 'serve' && elapsed < 60) {
    workday.advanceUnloaded(.1, speed);
    elapsed += .1;
    assert.ok(routePosition(workday.snapshot(workday.position), home, shifts), 'cursor left its route segment');
  }
  assert.ok(Math.abs(elapsed - travel) < .21, 'arrival time follows route length and walking speed');
  assert.deepEqual(workday.position, away.at(-1));
  for (let tick = 0; tick < 49; tick++) workday.advanceUnloaded(.1, speed);
  assert.equal(workday.intent, 'serve');
  assert.deepEqual(workday.position, away.at(-1));
  workday.advanceUnloaded(.2, speed);
  assert.equal(workday.intent, 'walk-home');
  assert.equal(workday.completedCycles, 0);
});

test('a completed round trip counts one cycle and the cursor never moves without a positive step', () => {
  const workday = createCitizenWorkday(shifts, home, intents, null, 3);
  assert.equal(workday.advanceUnloaded(1, 2), null);
  workday.enterUnloaded(home);
  for (const [dt, speed] of [[0, 2], [-1, 2], [1, 0], [NaN, 2]]) assert.deepEqual(workday.advanceUnloaded(dt, speed), home);
  for (let tick = 0; tick < 400 && workday.completedCycles === 3; tick++) workday.advanceUnloaded(.1, 2);
  assert.equal(workday.completedCycles, 4);
  assert.equal(workday.intent, 'walk-to-work');
});

test('the Saffroncup publican reaches the counter from home in the time its authored route takes', () => {
  const movement = desertCityWorkdayMovement({ commute: saffroncupCommute });
  const route = saffroncupCommute.route;
  const workday = createCitizenWorkday(movement.shifts, route[0], movement.intents, null, 0);
  workday.enterUnloaded(route[0]);
  const speed = 2.3 * citizenWalkPace;
  let elapsed = 0;
  while (workday.intent !== 'serve-in-taproom' && elapsed < 600) {
    workday.advanceUnloaded(.1, speed);
    elapsed += .1;
  }
  assert.deepEqual(workday.position, saffroncupCommute.counter);
  const expected = route.slice(1).reduce((total, point, i) =>
    total + Math.hypot(point[0] - route[i][0], point[2] - route[i][2]), 0) / speed;
  assert.ok(Math.abs(elapsed - expected) < 1, `arrived after ${elapsed.toFixed(1)}s, route takes ${expected.toFixed(1)}s`);
  assert.ok(routePosition(workday.snapshot(workday.position), route[0], movement.shifts));
});

test('a commute point is blocked when the publican body is not clear or not standing', async () => {
  const { blockedCommuteRoute } = await import('../src/civilization/desert-city-resident.mjs');
  const route = [[0, 1, 0], [1, 1, 0], [2, 1, 0], [3, 1, 0]];
  const body = { radius: .29, height: 1.68 };
  const query = {
    volume: point => point[0] === 1 ? 'solid' : point[0] === 3 ? 'unknown' : 'clear',
    grounded: (point, shape) => shape === body && point[0] !== 2,
  };
  assert.deepEqual(blockedCommuteRoute(query, route, body), [1, 2, 3]);
});

test('the Saffroncup route check reads the world again only after a collision source change', async () => {
  const { readSaffroncupRouteBlocked } = await import('../src/civilization/desert-city-resident.mjs');
  const { markMobSourceMutation } = await import('../src/mobs/source-edit-epoch.mjs');
  const { BLOCK } = await import('../src/voxel.mjs');
  let reads = 0;
  let unavailable = false;
  const world = { get(_x, y) {
    reads++;
    if (unavailable) throw Error('collision source unavailable');
    return y < 0 ? BLOCK.STONE : BLOCK.AIR;
  } };
  const first = readSaffroncupRouteBlocked(world);
  assert.equal(first.length, saffroncupCommute.route.length, 'an unsupported route blocks every point');
  assert.ok(Object.isFrozen(first) && reads > 0);
  const before = reads;
  assert.equal(readSaffroncupRouteBlocked(world), first);
  assert.equal(reads, before, 'an unchanged source is not read again');
  markMobSourceMutation(world);
  unavailable = true;
  assert.throws(() => readSaffroncupRouteBlocked(world), /collision source unavailable/);
  unavailable = false;
  assert.notEqual(readSaffroncupRouteBlocked(world), first);
  assert.ok(reads > before);
});

test('the Saffroncup counter is staffed five seconds in each 208-second authored cycle', () => {
  // Availability review only: measures the authored schedule, changes no timing or balance.
  const movement = desertCityWorkdayMovement({ commute: saffroncupCommute });
  const route = saffroncupCommute.route;
  const workday = createCitizenWorkday(movement.shifts, route[0], movement.intents, null, 0);
  workday.enterUnloaded(route[0]);
  const speed = 2.3 * citizenWalkPace, dt = .05;
  let elapsed = 0, staffed = 0, cycleStart = null, period = null;
  while (workday.completedCycles < 3 && elapsed < 2000) {
    workday.advanceUnloaded(dt, speed);
    elapsed += dt;
    if (workday.intent === 'serve-in-taproom') staffed += dt;
    if (workday.completedCycles === 1 && cycleStart === null) cycleStart = elapsed;
    if (workday.completedCycles === 2 && period === null) period = elapsed - cycleStart;
  }
  const oneWay = route.slice(1).reduce((total, point, i) =>
    total + Math.hypot(point[0] - route[i][0], point[2] - route[i][2]), 0) / speed;
  // Each waypoint counts as reached within 0.12 blocks, as in physical walking, so a cycle runs slightly
  // shorter than the exact route length allows.
  assert.ok(period <= 2 * oneWay + 10 && period > 2 * oneWay + 10 - 5, `cycle ${period.toFixed(1)}s, route ${oneWay.toFixed(1)}s each way`);
  assert.ok(Math.abs(staffed / 3 - 5) < .2, `staffed ${(staffed / 3).toFixed(2)}s per cycle`);
  assert.ok(Math.abs(period - 207.8) < 1, `cycle ${period.toFixed(1)}s`);
});

test('a citizen at work keeps serving while a customer is present and resumes its shift afterwards', () => {
  const workday = createCitizenWorkday(shifts, home, intents, null, 0, true);
  const mob = { position: [...away.at(-1)] };
  const resident = () => true;
  for (let tick = 0; tick < 200; tick++) assert.equal(workday.command(mob, .1, resident, true), undefined);
  assert.equal(workday.intent, 'serve');
  let command;
  for (let tick = 0; tick < 60 && !command; tick++) command = workday.command(mob, .1, resident, false);
  assert.equal(workday.intent, 'walk-home');
  assert.ok(command?.direction, 'the shift ends once the customer leaves');
  const home2 = createCitizenWorkday(shifts, home, intents, null, 0);
  const atHome = { position: [...home] };
  assert.equal(home2.command(atHome, .1, resident, true)?.mode, 'walk', 'serving applies only at the workplace');
});
