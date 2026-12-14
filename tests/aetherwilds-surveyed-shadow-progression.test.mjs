import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { DIMENSION } from '../src/aetherwilds/provider.mjs';
import { gameplayTransition } from '../src/age-of-integration/gameplay-transactions.mjs';
import { WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR as generator } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK, collides } from '../src/voxel.mjs';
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

async function verifyProgression({ region, originalSource, routeSource, originalEvidenceSha256, originalRouteSha256, output }) {
  const original = fixture(originalSource, originalEvidenceSha256);
  const archived = fixture(routeSource, originalRouteSha256);
  const { seed, site, caveApproach, entranceApproach, walkTrial, chamberRoutes, activations, rooms } = original;
  assert.deepEqual([archived.seed, archived.generator], [seed, original.generator]);
  const terrain = createAetherwildsArrival(seed, { generator });
  const trial = terrain.regionalTrials.trials[region];
  const historical = createAetherwildsArrival(seed, { generator: original.generator });
  const historicalTrial = historical.regionalTrials.trials[region];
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
  const crossing = 'native-' + region + '-modelled-arrival';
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
  async function action(kind, weight) {
    const result = await progression.act(owner);
    assert.ok(result.ok, JSON.stringify(result));
    assert.equal(result.receipt.request.source, source);
    assert.equal(result.receipt.request.sourceRevision, crossing);
    const outcome = JSON.parse(result.receipt.outcome);
    assert.deepEqual([outcome.action, outcome.region, outcome.site], [kind, region, site]);
    if (weight) assert.deepEqual(JSON.parse(result.receipt.request.evidence).target.weight, weight);
    return outcome;
  }

  aimAt(original.entryStation, original.entryAim);
  await action('regional-entry');
  const cells = trial.openTrial();
  assert.deepEqual(cells, historicalTrial.openTrial());
  assert.equal(trial.prepareGallery({ complete: false }, 1), false);
  const trialCourse = connected(points(walkTrial));
  let physicalWeightRefusals = 0;
  for (const step of activations) {
    aimAt(step.station, step.aim);
    if (step.weight) {
      const weightCell = step.weight.join(',');
      const records = JSON.parse(JSON.parse(raw).state).regionalTrials;
      assert.equal(terrain.observeTrial(pose, eye, facing, (...cell) => cell.join(',') !== weightCell, records), null);
      const withoutWeight = { ...terrain,
        getVisual: (...cell) => cell.join(',') === weightCell ? BLOCK.AIR : terrain.getVisual(...cell) };
      assert.equal(terrain.regionalTrials.observe(pose, eye, facing, () => true, withoutWeight, records), null);
      physicalWeightRefusals += 2;
    }
    tick = step.state.lastTick;
    assert.deepEqual((await action('regional-device', step.weight)).puzzle, step.state);
  }
  aimAt(original.galleryStation, original.galleryAim);
  const { puzzle } = await action('regional-gallery');
  const galleryRevision = activations.length + 2;
  const gallery = trial.openGallery(puzzle, galleryRevision);
  assert.deepEqual(gallery, historicalTrial.openGallery(puzzle, galleryRevision));
  const roomCourses = [connected(points(chamberRoutes[0].rows))];
  aimAt(rooms[0].center);
  await action('regional-sanctum');
  const sanctumRevision = galleryRevision + 1;
  const sanctum = trial.openSanctum(sanctumRevision);
  assert.deepEqual(sanctum, historicalTrial.openSanctum(sanctumRevision));
  roomCourses.push(connected(points(chamberRoutes[1].rows)));
  assert.deepEqual([gallery.length, sanctum.length], original.changed);

  const final = run('snapshot');
  const reopened = createAetherwildsArrival(seed, { generator });
  progression = mounted(reopened);
  assert.deepEqual(run('snapshot'), final);
  const { regionalTrials } = JSON.parse(JSON.parse(final.raw).state);
  const restored = reopened.regionalTrials.trials[region];
  assert.deepEqual(restored.openTrial(), cells);
  assert.deepEqual(restored.openGallery(regionalTrials[region].puzzle, galleryRevision), gallery);
  assert.deepEqual(restored.openSanctum(sanctumRevision), sanctum);
  const changed = [...cells, ...gallery, ...sanctum].map(point => [point, terrain.world.get(...point)]);
  for (const [point, material] of changed) {
    assert.equal(historical.world.get(...point), material);
    assert.equal(reopened.world.get(...point), material);
  }
  const [x, feet, z] = rooms[1].center;
  assert.equal(reopened.nearbyLandmark({ x: x + .5, feet, z: z + .5, onGround: true }), rooms[1].name);
  const receipts = JSON.parse(final.raw).receipts;
  assert.deepEqual(receipts.map(row => JSON.parse(row.outcome).action),
    ['regional-entry', ...activations.map(() => 'regional-device'), 'regional-gallery', 'regional-sanctum']);
  assert.equal((await progression.act(owner)).ok, false);
  assert.equal(run('snapshot').raw, final.raw);

  if (output) {
    writeFileSync(output, JSON.stringify({
      seed, generator, site, originalEvidenceSha256, originalRouteSha256,
      arrival: terrain.arrival, positions: archived.route.length, arrivalCourse, caveCourse, entryCourse, trialCourse, roomCourses,
      rooms, changed: changed.length, changedDigest: digest(changed), receipts, exactColdReceiptAndTerrain: true,
      ...(physicalWeightRefusals ? { physicalWeightRefusals } : {}),
    }, null, 2) + '\n', { flag: 'wx' });
  }
}

test('ordinary v121 restores the original Dreadmire Shadow trial and both successor rooms', () => verifyProgression({
  region: 'shadow', originalSource: 'v580-dreadmire-shadow-native.json', routeSource: 'v580-dreadmire-full-approach.json.gz',
  originalEvidenceSha256: '21ec3ed7679fa09ebfa58b110ddbe5dc300b9d260a46919acb8bacc133624366',
  originalRouteSha256: '4a9bb445e19555a3ee8096eab3ccc947de55b4aacee44e56ed50f6c2b67f660e',
  output: process.env.AETHERWILDS_SHADOW_NATIVE_REPORT,
}));

test('ordinary v121 restores the original Golden Savannah Counterweight trial and both successor rooms', () => verifyProgression({
  region: 'counterweight', originalSource: 'v575-golden-counterweight-native.json', routeSource: 'v575-golden-full-approach.json.gz',
  originalEvidenceSha256: '02f9571191ee17b01c5d99071cee0682b53d990ecae38f06414b57db76c9ebf9',
  originalRouteSha256: 'c830af74ebf2dda5c169b9038c8ec8cd945a1b3265563e8d0442b86008c5cc96',
  output: process.env.AETHERWILDS_COUNTERWEIGHT_NATIVE_REPORT,
}));
