import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import { gzipSync, gunzipSync } from 'node:zlib';
import { WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR } from '../src/environment-ground.mjs';
import { mountClosedV41Entrance } from '../src/forgotten-depths/closed-v41-entrance.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, openAdmittedFourRegionWorld } from '../src/manual-biomes/profile-world.mjs';
import { createCandidateScene } from '../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../src/nonblock/staged-habitats.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { newPlayer, stepPlayer } from '../src/physics.mjs';
import { BLOCK, collides, raycast, terrainHeight } from '../src/voxel.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-13/', import.meta.url);
const archive = {
  retry: ['v932-business-seed30248-stock-spawn-to-hub-ground-retry.json.gz',
    'bec3fa0de47022a7929ca2953b4b90a78ae266d98efacb503e2840a32eee3eda'],
  mounted: ['v932-business-seed30248-original-supported-stair-fixture.json.gz',
    '80432bbe6607cd8514fc8d3140295fd8237d4b252fabfdbb72e5c0a7522b6a1b'],
  spawn: ['v928-business-seed30248-original-stock-spawn-native.json.gz',
    '918905246a6d243cb451741b20767435f93cf1119c374afda42ba6644de21583'],
};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function readOriginal([filename, expected]) {
  const bytes = readFileSync(new URL(filename, evidence));
  assert.equal(sha(bytes), expected);
  return JSON.parse(gunzipSync(bytes));
}

const [retry, original, spawn] = Object.values(archive).map(readOriginal);
const { seed, generator: historical } = original;
const { point, actual } = JSON.parse(retry.failure.split(' did not reach ')[1]);
const index = original.route.findIndex(row => row.every((value, axis) => value === point[axis]));
const stance = [646.625, -136, 123];
const schedules = [[1/30], [1/60], [1/144], [1/60, 1/30, .041, 1/144], [.08, 1/60, .05, .08]];
const offsets = [-.03, 0, .03].flatMap(x => [-.03, 0, .03].map(z => [x, z]));
const poseOf = ([x, feet, z]) => ({ x: x + .5, feet, z: z + .5, yaw: 0, pitch: 0,
  vX: 0, vY: 0, vZ: 0, onGround: true, coyote: .09, jumpBuffer: 0 });
const located = ({ x, feet, z }) => ({ x, feet, z });
const points = rows => rows.map(([x, feet, z]) => ({ x, feet, z }));
const savedPose = { ...poseOf(point), ...actual };
const prior = original.route[index - 1];
const outgoing = original.route.slice(index, index + 5), incoming = original.route.slice(index - 6, index);
const route = [...original.route.slice(0, index), stance, ...original.route.slice(index)];

assert.equal(sha(JSON.stringify(original.route)), original.mountedRouteSha256);
assert.equal(sha(JSON.stringify(spawn.fixtureCells)), spawn.routeSha256);
assert.deepEqual([seed, historical, point, prior], [30248, 'mythwrought-world-ascension-v48', [646, -137, 122], [646.5, -136, 123]]);
assert.equal(index, 381);
assert.deepEqual(spawn.fixtureCells.at(-1), original.surface);

function compareSource(base) {
  const generator = base.generationProfile.generator;
  const live = new Pack2LiveWorld(base);
  const terrain = JSON.stringify(live.save()), pack2 = JSON.stringify(live.pack2Snapshot());
  const refuse = () => { throw Error('Native stair qualification unexpectedly wrote world data'); };
  const storage = { getItem: () => null, setItem: refuse, removeItem: refuse };
  const world = mountClosedV41Entrance(live, storage);
  assert.deepEqual(newPlayer(world), spawn.spawn);
  assert.deepEqual(world.forgottenDepthsSource, original.dungeon);
  assert.deepEqual(base.generatedDungeonSite, original.site);
  const cuts = [...base.generatedUnderworldCutKeys()].sort();
  assert.equal(cuts.length, original.cutCount);
  assert.equal(sha(cuts.join(';')), original.cutDigest);

  const occupied = (x, y, z) => Boolean(world.getPack2State(x, y, z));
  const dependencies = { storage, voxelPick: (eye, direction, max) => raycast(world, eye, direction, max),
    blockAt(x, y, z) { const block = world.get(x, y, z); return block !== BLOCK.AIR && block !== 76; },
    editedAt: (x, y, z) => world.edits.has([x, y, z].join(',')) || occupied(x, y, z) };
  const scenes = new Map();
  let currentScene;
  const controller = { collides, stepPlayer(world, player, input, dt) {
    const cx = Math.floor(player.x / 16), cz = Math.floor(player.z / 16);
    const caveSection = player.feet < terrainHeight(Math.floor(player.x), Math.floor(player.z), seed) - 2
      ? Math.floor(player.feet / 8) : null;
    const key = [cx, cz, caveSection].join(',');
    if (!scenes.has(key)) scenes.set(key, createCandidateScene(seed, generator,
      planEnvironmentalScenery(base, cx, cz, { occupied, caveSection }), dependencies));
    currentScene = scenes.get(key);
    stepPlayer(world, player, input, dt);
  } };
  world.stagedNonblockCollision = body => currentScene?.bodyIntersects(body) ?? false;
  world.stagedNonblockClimb = player => currentScene?.climbableAt(player) ?? null;

  function move(player, course, dts) {
    const state = { ...player };
    for (const target of course) {
      const [x, feet, z] = target;
      const fractional = !Number.isInteger(x) || !Number.isInteger(z);
      const tolerance = fractional ? .045 : .12, steering = fractional ? .03 : .085;
      let elapsed = 0, frames = 0, reached = false;
      while (elapsed < 6) {
        const dx = x + .5 - state.x, dz = z + .5 - state.z;
        const distance = Math.hypot(dx, dz);
        if (state.onGround && Math.abs(state.feet - feet) < .05 && distance < tolerance) {
          reached = true;
          break;
        }
        if (distance > steering) state.yaw = Math.atan2(dx, dz);
        const dt = dts[frames++ % dts.length];
        controller.stepPlayer(world, state, { forward: distance > steering ? 1 : 0, strafe: 0, jump: false }, dt);
        elapsed += dt;
      }
      if (!reached) return { ok: false, target, at: located(state), frames };
    }
    return { ok: true, at: located(state) };
  }

  function supported(where, dx, dz) {
    const p = poseOf(where);
    p.x += dx;
    p.z += dz;
    p.feet += .035;
    p.onGround = false;
    for (let frame = 0; frame < 90 && !p.onGround; frame++)
      controller.stepPlayer(world, p, { forward: 0, strafe: 0, jump: false }, 1/90);
    return p.onGround && Math.abs(p.feet - where[1]) < .05 &&
      !collides(world, p.x, p.feet, p.z) && collides(world, p.x, p.feet - .002, p.z) ? p : null;
  }

  const terminal = schedules.map(dts => {
    const frozen = move(savedPose, [point], dts);
    assert.equal(frozen.ok, false);
    assert.deepEqual(frozen.at, located(savedPose));
    const normal = move(poseOf(prior), [point], dts);
    assert.equal(normal.ok, false);
    assert.ok(Math.hypot(normal.at.x - actual.x, normal.at.feet - actual.feet, normal.at.z - actual.z) < .0001);
    return normal.at;
  });
  assert.ok(collides(world, actual.x, actual.feet, actual.z - .01));

  let qualified = 0, unsupportedOffsets = 0;
  function local(initial, course, dts) {
    if (!initial) {
      unsupportedOffsets++;
      return;
    }
    const result = move(initial, course, dts);
    assert.ok(result.ok, JSON.stringify({ generator, initial, result, dts }));
    qualified++;
  }
  for (const dts of schedules) {
    local(savedPose, [stance, ...outgoing], dts);
    local(poseOf(incoming[0]), [...incoming.slice(1), stance, ...outgoing], dts);
    local(poseOf(outgoing.at(-1)), [...outgoing.slice(0, -1).reverse(), stance, ...incoming.toReversed()], dts);
    for (const [dx, dz] of offsets) {
      local(supported(prior, dx, dz), [stance, ...outgoing], dts);
      local(supported(point, dx, dz), [stance, ...incoming.toReversed()], dts);
      local(supported(stance, dx, dz), outgoing, dts);
    }
  }
  assert.equal(qualified, 135);
  assert.equal(unsupportedOffsets, 15);

  function replay(course) {
    const walk = travel => {
      const initial = poseOf(travel[0]);
      controller.stepPlayer(world, initial, { forward: 0, strafe: 0, jump: false }, 1/60);
      const result = traverseRetainedDescent(world, points(travel), controller);
      assert.ok(result.ok && result.reached === travel.length, JSON.stringify({ generator, result }));
      return result;
    };
    return { forward: walk(course), reverse: walk(course.toReversed()) };
  }
  const mountedScenery = { positions: route.length, ...replay(route) };
  const spawnApproach = replay(spawn.fixtureCells);
  const connectedStockCourse = generator === WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR
    ? replay([...spawn.fixtureCells, ...route.slice(1)]) : null;
  assert.equal(JSON.stringify(live.save()), terrain);
  assert.equal(JSON.stringify(live.pack2Snapshot()), pack2);
  return { generator, terminal, qualified, unsupportedOffsets, mountedScenery, spawnApproach, connectedStockCourse,
    saveUnchanged: true };
}

test('the original lower stair carries native Survival around the recorded stock refusal', () => {
  const legacy = compareSource(new FourRegionWorld(seed, fourRegionProfile(seed, historical)));
  const current = compareSource(openAdmittedFourRegionWorld(seed, WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,
    { allowRotatedStairFallback: true, allowSurveyedFrontierFallback: true }));
  assert.equal(current.generator, WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR);
  const output = process.env.ALPHA_WA_STAIR_ROUTE;
  if (!output) return;

  const data = { seed, generator: current.generator, route, routeSha256: sha(JSON.stringify(route)),
    site: original.site, dungeon: original.dungeon, surface: original.surface, firstDescentIndex: original.firstDescentIndex,
    passageCells: original.passageCells, landingIndex: original.landingIndex + 1, detour: original.detour,
    mountedScenery: current.mountedScenery, saveUnchanged: current.saveUnchanged, cutCount: original.cutCount,
    cutDigest: original.cutDigest, source: archive, previousRouteSha256: original.mountedRouteSha256,
    stair: { index, point, prior, stance, recordedTerminal: located(savedPose), frameSchedules: schedules, legacy, current } };
  writeFileSync(output, gzipSync(JSON.stringify(data, null, 2) + '\n', { level: 9 }), { flag: 'wx' });
  const stockOutput = process.env.ALPHA_WA_STAIR_SPAWN;
  if (stockOutput) writeFileSync(stockOutput, gzipSync(JSON.stringify({ ...spawn, generator: current.generator,
    source: archive.spawn, historicalGenerator: spawn.generator, mountedScenery: current.spawnApproach },
  null, 2) + '\n', { level: 9 }), { flag: 'wx' });
});
