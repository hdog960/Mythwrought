import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { DIMENSION } from '../src/aetherwilds/provider.mjs';
import { gameplayTransition } from '../src/age-of-integration/gameplay-transactions.mjs';
import { WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR as generator } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { collides } from '../src/voxel.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsRegionalTrialOwner } from '../src/world-ascension/aetherwilds-regional-trial-owner.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-12/', import.meta.url);
const source = 'aetherwilds:regional-trial';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = value => hash(JSON.stringify(value));
function fixture(name, expected) {
  const bytes = readFileSync(new URL(name, evidence));
  assert.equal(hash(bytes), expected);
  return JSON.parse(name.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}

test('ordinary v121 restores the original Dreadmire Shadow trial and both successor rooms', async () => {
  const originalEvidenceSha256 = '21ec3ed7679fa09ebfa58b110ddbe5dc300b9d260a46919acb8bacc133624366';
  const originalRouteSha256 = '4a9bb445e19555a3ee8096eab3ccc947de55b4aacee44e56ed50f6c2b67f660e';
  const original = fixture('v580-dreadmire-shadow-native.json', originalEvidenceSha256);
  const archived = fixture('v580-dreadmire-full-approach.json.gz', originalRouteSha256);
  const { seed, site, caveApproach, entranceApproach, walkTrial, chamberRoutes, activations, rooms } = original;
  assert.deepEqual([archived.seed, archived.generator], [seed, original.generator]);
  const terrain = createAetherwildsArrival(seed, { generator });
  const trial = terrain.regionalTrials.trials.shadow;
  const historical = createAetherwildsArrival(seed, { generator: original.generator });
  const historicalTrial = historical.regionalTrials.trials.shadow;
  assert.deepEqual(terrain.arrival, historical.arrival);
  assert.deepEqual(trial.definition, historicalTrial.definition);
  assert.equal(trial.definition.site, site);
  assert.deepEqual(archived.route[0], { x: Math.floor(terrain.arrival.x), feet: terrain.arrival.feet,
    z: Math.floor(terrain.arrival.z) });
  assert.deepEqual(archived.route.at(-1), caveApproach.at(-1));

  const points = rows => rows.map(([x, feet, z]) => ({ x, feet, z }));
  function connected(route) {
    const forward = traverseRetainedDescent(terrain.world, route);
    const reverse = traverseRetainedDescent(terrain.world, route.toReversed());
    for (const result of [forward, reverse]) {
      assert.ok(result.ok, JSON.stringify(result));
      assert.equal(result.reached, route.length);
    }
    return { forward, reverse };
  }
  const arrivalCourse = connected(archived.route);
  assert.deepEqual(arrivalCourse, { forward: original.approach.outbound, reverse: original.approach.returning });
  const caveCourse = connected(caveApproach);
  const entryCourse = connected(points(entranceApproach));

  const actorId = 'ordinary-player';
  const crossing = 'native-shadow-modelled-arrival';
  const scope = { worldId: 'world:' + seed, profileId: 'private-aetherwilds', generation: generator };
  const initialState = JSON.stringify({ crossing: { player: { dimension: DIMENSION }, pending: false,
    lastCrossingId: crossing } });
  let raw, pose, eye, facing, tick = null;
  const mounted = terrain => createAetherwildsRegionalTrialOwner(actorId, {
    observe: () => terrain.observeTrial(pose, eye, facing, () => true, JSON.parse(JSON.parse(raw).state).regionalTrials),
    trials: terrain.regionalTrials.trials,
    readTick: () => tick,
  });
  let progression = mounted(terrain);
  const host = {
    scope, initialState, canInitialize: () => true,
    readContext: () => ({ ...scope, actorId, writable: true, active: true, mode: 'survival' }),
    validateState(value) {
      const state = JSON.parse(value);
      return state.regionalTrials === undefined || progression.validate(state.regionalTrials);
    },
    plan: (request, value) => progression.plan(request, JSON.parse(value)),
    commitGuard: (before, _after, request) => Boolean(progression.plan(request, JSON.parse(JSON.parse(before).state))),
  };
  function run(kind, request) {
    const step = gameplayTransition(raw, { kind, request }, host);
    if (Object.hasOwn(step, 'next')) raw = step.next;
    return step.result;
  }
  const owner = {
    read: async () => run('read'), commit: async request => run('commit', request),
    recover: async request => run('recover', request),
  };
  assert.ok(run('initialize').ok);

  function aimAt([x, feet, z], target) {
    pose = { x: x + .5, feet, z: z + .5, onGround: true };
    assert.ok(!collides(terrain.world, pose.x, feet, pose.z) && collides(terrain.world, pose.x, feet - .002, pose.z));
    eye = [pose.x, pose.feet + 1.55, pose.z];
    const ray = target ? target.map((value, axis) => value - eye[axis]) : [1, 0, 0];
    facing = ray.map(value => value / Math.hypot(...ray));
    const records = JSON.parse(JSON.parse(raw).state).regionalTrials;
    assert.equal(terrain.observeTrial(pose, eye, facing, () => false, records), null);
    assert.equal(terrain.observeTrial({ ...pose, onGround: false }, eye, facing, () => true, records), null);
  }
  async function action(kind) {
    const result = await progression.act(owner);
    assert.ok(result.ok, JSON.stringify(result));
    assert.equal(result.receipt.request.source, source);
    assert.equal(result.receipt.request.sourceRevision, crossing);
    const outcome = JSON.parse(result.receipt.outcome);
    assert.deepEqual([outcome.action, outcome.region, outcome.site], [kind, 'shadow', site]);
    return outcome;
  }

  aimAt(original.entryStation, original.entryAim);
  await action('regional-entry');
  const cells = trial.openTrial();
  assert.deepEqual(cells, historicalTrial.openTrial());
  assert.equal(trial.prepareGallery({ complete: false }, 1), false);
  const trialCourse = connected(points(walkTrial));
  for (const step of activations) {
    aimAt(step.station, step.aim);
    tick = step.state.lastTick;
    assert.deepEqual((await action('regional-device')).puzzle, step.state);
  }
  aimAt(original.galleryStation, original.galleryAim);
  const { puzzle } = await action('regional-gallery');
  const gallery = trial.openGallery(puzzle, 5);
  assert.deepEqual(gallery, historicalTrial.openGallery(puzzle, 5));
  const roomCourses = [connected(points(chamberRoutes[0].rows))];
  aimAt(rooms[0].center);
  await action('regional-sanctum');
  const sanctum = trial.openSanctum(6);
  assert.deepEqual(sanctum, historicalTrial.openSanctum(6));
  roomCourses.push(connected(points(chamberRoutes[1].rows)));
  assert.deepEqual([gallery.length, sanctum.length], original.changed);

  const final = run('snapshot');
  const reopened = createAetherwildsArrival(seed, { generator });
  progression = mounted(reopened);
  assert.deepEqual(run('snapshot'), final);
  const { regionalTrials } = JSON.parse(JSON.parse(final.raw).state);
  const restored = reopened.regionalTrials.trials.shadow;
  assert.deepEqual(restored.openTrial(), cells);
  assert.deepEqual(restored.openGallery(regionalTrials.shadow.puzzle, 5), gallery);
  assert.deepEqual(restored.openSanctum(6), sanctum);
  const changed = [...cells, ...gallery, ...sanctum].map(point => [point, terrain.world.get(...point)]);
  for (const [point, material] of changed) {
    assert.equal(historical.world.get(...point), material);
    assert.equal(reopened.world.get(...point), material);
  }
  const [x, feet, z] = rooms[1].center;
  assert.equal(reopened.nearbyLandmark({ x: x + .5, feet, z: z + .5, onGround: true }), rooms[1].name);
  const receipts = JSON.parse(final.raw).receipts;
  assert.deepEqual(receipts.map(row => JSON.parse(row.outcome).action),
    ['regional-entry', 'regional-device', 'regional-device', 'regional-device', 'regional-gallery', 'regional-sanctum']);
  assert.equal((await progression.act(owner)).ok, false);
  assert.equal(run('snapshot').raw, final.raw);

  if (process.env.AETHERWILDS_SHADOW_NATIVE_REPORT) {
    writeFileSync(process.env.AETHERWILDS_SHADOW_NATIVE_REPORT, JSON.stringify({
      seed, generator, site, originalEvidenceSha256, originalRouteSha256,
      arrival: terrain.arrival, positions: archived.route.length, arrivalCourse, caveCourse, entryCourse, trialCourse, roomCourses,
      rooms, changed: changed.length, changedDigest: digest(changed), receipts, exactColdReceiptAndTerrain: true,
    }, null, 2) + '\n', { flag: 'wx' });
  }
});
