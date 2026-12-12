import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const [checkout, stagePath, commutePath, ...extra] = process.argv.slice(2);
assert.ok(checkout && stagePath && commutePath && !extra.length, 'Pass exact v587, the paved Eastern town stage and the verified commute.');
const head = '198166132aa4863b6c178f83994f4f00481fe534';
const git = (...args) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), head);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(checkout, path)));
const readJson = async path => {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
};
const assets = 'assets/civilization/negative1247-v55-eastern-desert-town/';
const [
  { review }, { tavernWorkday }, { createLiveMobSession }, { createCitizenWorkday, citizenWalkPace, routePosition },
  { openVillagePlacementStage }, { sectionChunkRadius }, { ELDERWOOD_WORKERS },
  { inspectSavedVillageStage, storageForVillageImage }, bundle, commute,
] = await Promise.all([
  load(assets + 'review.mjs'), load(assets + 'saffroncup-workday.mjs'), load('src/mobs/live-game.mjs'),
  load('src/civilization/workplace-citizen.mjs'), load('src/civilization/placement-stage.mjs'), load('src/depth.mjs'),
  load('src/world-ascension/aetherwilds-workplace-actors.mjs'), load('tools/civilization/village-plot-replay.mjs'),
  readJson(stagePath), readJson(commutePath),
]);

const { scope } = review;
const { route, residentId, counter, stepHeight } = tavernWorkday;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
assert.deepEqual(commute.scope, scope);
assert.deepEqual(commute.route, route);
assert.deepEqual(commute.counter, counter);
assert.equal(commute.stepHeight, stepHeight);
assert.equal(sha(bundle.placement), review.placementSha256);
assert.equal(sha(bundle.paved), review.pavedStageSha256);
assert.ok(commute.outbound.ok && commute.returning.ok && route.length === 182);
const { stage } = openVillagePlacementStage(bundle.paved, scope);
const home = route[0];
const shifts = [route.slice(1), route.slice(0, -1).reverse()];
const intents = { travel: ['walk-to-tavern-ledger', 'return-to-bedside'], rest: ['staff-tavern-ledger', 'rest-at-bedside'] };
const original = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
const species = { ...original.species, id: residentId, movement: { ...original.species.movement, stepHeight } };
assert.deepEqual(species.body, commute.residentBody);

const proof = await inspectSavedVillageStage(bundle.paved, world => {
  const before = world.save();
  const storage = storageForVillageImage(scope.seed, stage.staged);
  const radius = sectionChunkRadius(0, 0);
  const sectionOf = coordinate => Math.floor(coordinate / 16);
  let observer = counter, wholeRouteResident = true, saved = null;
  const owner = {
    id: residentId, species, mesh: original.mesh, isCurrent: () => true,
    registrationRevision: 1, placementRevision: 1, continueUnloaded: true, startUnloaded: false,
    unloadedSpeed: species.movement.speed * citizenWalkPace, readCompletedCycles: () => saved?.completedCycles ?? 0,
    createWorkday: () => createCitizenWorkday(shifts, home, intents, saved, saved?.completedCycles ?? 0, false, 60),
    saveWorkday(movement) {
      if (!routePosition(movement, home, shifts)) return false;
      saved = structuredClone(movement);
      return true;
    },
  };
  const ports = {
    world, storage, seed: scope.seed, allowWrites: () => false, biomeAt: () => 'desert', skyAt: () => 1,
    caveAt: () => null, playerAt: () => observer, protectedCitizens: [owner],
    resident: (x, z, section) => section === 0 && (wholeRouteResident ||
      Math.max(Math.abs(x - sectionOf(observer[0])), Math.abs(z - sectionOf(observer[2]))) <= radius),
  };
  const distance = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]));
  let live = createLiveMobSession(ports);
  function advanceUntil(predicate, limit = 6000) {
    for (let frame = 0; frame < limit; frame++) {
      live.advance(.1);
      const status = live.citizenStatus(residentId);
      if (predicate(status)) return { status: structuredClone(status), seconds: (frame + 1) / 10 };
    }
    assert.fail(JSON.stringify(live.citizenStatus(residentId)));
  }
  try {
    const staffed = advanceUntil(row => row.intent === intents.rest[0] && row.actor?.grounded);
    assert.equal(staffed.status.completedCycles, 0);
    const departed = advanceUntil(row => row.intent === intents.travel[1], 700);
    assert.ok(departed.seconds >= 59 && departed.seconds <= 62, JSON.stringify(departed));
    wholeRouteResident = false;
    const streamedOut = advanceUntil(row => row.intent === intents.travel[1] && row.distant);
    assert.equal(streamedOut.status.actor, undefined);
    const elapsedOutside = advanceUntil(row => row.distant && distance(row.distant.position, streamedOut.status.distant.position) > 2);
    assert.ok(live.saveCitizen());
    const unloadedSave = structuredClone(saved);
    assert.deepEqual(unloadedSave.position, elapsedOutside.status.distant.position);
    assert.equal(unloadedSave.completedCycles, 0);
    live.dispose();

    live = createLiveMobSession(ports);
    const reopened = advanceUntil(row => row.restored && row.intent === intents.travel[1] && row.distant, 20);
    assert.ok(distance(reopened.status.distant.position, unloadedSave.position) < .5);
    const restedAtHome = advanceUntil(row => row.intent === intents.rest[1] && row.distant);
    assert.equal(restedAtHome.status.completedCycles, 0);
    assert.ok(distance(restedAtHome.status.distant.position, home) <= .12);
    const completed = advanceUntil(row => row.completedCycles === 1);
    // The same simulation step may credit the cycle and start the next shift.
    assert.ok(distance(saved.position, home) <= .12 + owner.unloadedSpeed * .1);
    assert.equal(saved.completedCycles, 1);
    const cycleSave = structuredClone(saved);

    observer = home;
    const grounded = advanceUntil(row => row.actor?.grounded && ['active', 'idle'].includes(row.actor.state) && row.completedCycles === 1, 200);
    assert.equal(grounded.status.id, residentId);
    assert.equal(grounded.status.restored, true);
    assert.ok(live.saveCitizen());
    assert.equal(saved.shift, 0);
    assert.ok(saved.waypoint < commute.sections.home, JSON.stringify(saved));
    assert.deepEqual(saved.position, grounded.status.actor.position);
    assert.equal(saved.completedCycles, 1);
    assert.deepEqual(world.save(), before);
    return { streamingRadius: radius, staffed, departed, streamedOut, unloadedSave, reopened, restedAtHome, completed, cycleSave, grounded,
      finalSave: saved, exactNativeTown: true };
  } finally { live.dispose(); }
});

console.log(JSON.stringify({ head, scope, placementSha256: review.placementSha256, pavedStageSha256: review.pavedStageSha256,
  residentId, waypoints: route.length, proof }, null, 2));
