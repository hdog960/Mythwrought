import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { BLOCK, collides, terrainHeight } from '../../src/voxel.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';

const [fixturePath, output, qualifiedFixture] = process.argv.slice(2);
assert.ok(fixturePath && output && qualifiedFixture);
const original = JSON.parse(await readFile(fixturePath, 'utf8'));
const { seed, generator } = original;
assert.equal(seed, 30248);
const begin = [646.5, -136, 123];
const finish = [646, -137, 122];
const index = original.route.findIndex(point => point.join() === begin.join());
assert.ok(index > original.firstDescentIndex && index < original.landingIndex);
assert.deepEqual(original.route[index + 1], finish);

const terrain = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const live = new Pack2LiveWorld(terrain);
const initial = JSON.stringify(live.save());
const deny = () => { throw Error('Original stair qualification has no writer'); };
const storage = { getItem: () => null, setItem: deny, removeItem: deny };
const world = mountClosedV41Entrance(live, storage);
const scenes = new Map();
const occupied = (...cell) => Boolean(world.getPack2State(...cell));
const scenery = { storage, voxelPick: () => null, blockAt(...cell) {
  const block = world.get(...cell);
  return block !== BLOCK.AIR && block !== 76;
}, editedAt: (...cell) => world.edits.has(cell.join(',')) || occupied(...cell) };
let active;
function selectScenery(x, feet, z) {
  const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
  const caveSection = feet < terrainHeight(Math.floor(x), Math.floor(z), seed) - 2 ? Math.floor(feet / 8) : null;
  const key = [cx, cz, caveSection].join();
  if (!scenes.has(key)) scenes.set(key, createCandidateScene(seed, generator,
    planEnvironmentalScenery(terrain, cx, cz, { caveSection, occupied }), scenery));
  active = scenes.get(key);
}
world.stagedNonblockCollision = body => active?.bodyIntersects(body) ?? false;
world.stagedNonblockClimb = pose => active?.climbableAt(pose) ?? false;
const controller = { collides(world, x, feet, z) {
  selectScenery(x, feet, z);
  return collides(world, x, feet, z);
}, stepPlayer(world, pose, input, seconds) {
  selectScenery(pose.x, pose.feet, pose.z);
  stepPlayer(world, pose, input, seconds);
} };
const native = path => traverseRetainedDescent(world, path.map(([x, feet, z]) => ({ x, feet, z })), controller);
const direct = native([begin, finish]);


const nearbyTargets = [];
for (const x of [646.375, 646.5, 646.625, 646.75, 646.875, 647, 646.25, 646.125])
  for (const z of [123.125, 123, 122.875, 122.75, 122.625, 122.5, 122.375, 122.25, 122.125])
    for (const feet of [-136, -137, -135])
      nearbyTargets.push([x, feet, z]);
const timing = [[1 / 30], [1 / 60], [1 / 144], [1 / 60, 1 / 30, .041, 1 / 144], [.08, 1 / 60, .05, .08]];
function followBrowserStops(path, frameTimes, dx, dz, phase) {
  const [[x, feet, z], ...targets] = path;
  const pose = { x: x + .5 + dx, z: z + .5 + dz, feet, yaw: 0, pitch: 0, vX: 0, vY: 0, vZ: 0,
    onGround: true, coyote: .09, jumpBuffer: 0 };
  let frames = phase;
  for (const [x, feet, z] of targets) {
    const fractional = !Number.isInteger(x) || !Number.isInteger(z);
    let elapsed = 0;
    while (true) {
      const xRemaining = x + .5 - pose.x, zRemaining = z + .5 - pose.z;
      const distance = Math.hypot(xRemaining, zRemaining);
      if (pose.onGround && Math.abs(pose.feet - feet) < .05 && distance < (fractional ? .045 : .12)) break;
      if (elapsed > 8) return false;
      const move = distance > (fractional ? .03 : .085);
      if (move) pose.yaw = Math.atan2(xRemaining, zRemaining);
      const dt = frameTimes[frames++ % frameTimes.length];
      controller.stepPlayer(world, pose, { forward: Number(move), strafe: 0, jump: false }, dt);
      elapsed += dt;
    }
    if (phase) controller.stepPlayer(world, pose, { forward: 0, strafe: 0, jump: false }, frameTimes[frames++ % frameTimes.length]);
  }
  return true;
}

const attempts = [];
for (const point of nearbyTargets) {
  if (!controller.collides(world, point[0]+.5, point[1]-.002, point[2]+.5) ||
      controller.collides(world, point[0]+.5, point[1], point[2]+.5)) continue;
  const points = [point];
  const path = [begin, ...points, finish];
  const forward = native(path), reverse = native(path.toReversed());
  if (!forward.ok || !reverse.ok) continue;
  let passes = 0, trials = 0;
  for (const frameTimes of timing) for (const dx of [-.025, 0, .025]) for (const dz of [-.025, 0, .025])
    for (const phase of [0, 1]) {
      trials++;
      if (followBrowserStops(path, frameTimes, dx, dz, phase)) passes++;
    }
  attempts.push({ points, forward, reverse, trials, passes });
  if (trials === passes) break;
}
const selected = attempts.find(({ forward, reverse, trials, passes }) => forward.ok && reverse.ok && trials === passes);
assert.ok(selected, JSON.stringify(attempts));
const route = original.route.toSpliced(index + 1, 0, ...selected.points);
const fullForward = native(route), fullReverse = native(route.toReversed());
assert.ok(fullForward.ok && fullReverse.ok, JSON.stringify({ fullForward, fullReverse }));
assert.equal(JSON.stringify(live.save()), initial);
assert.deepEqual(world.pack2Snapshot().cells, []);
const changes = selected.points.length;
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
assert.equal(sha(original.route), original.mountedRouteSha256);
const report = { seed, generator, begin, finish, index, originalRouteSha256: sha(original.route), updatedRouteSha256: sha(route),
  direct, timing, attempts, selected, fullForward, fullReverse, terrainAndPack2Exact: true };
const { stockSpawn, ...originalDescent } = original;
report.previousCombinedRouteSha256 = stockSpawn?.routeSha256 ?? null;
const qualified = { ...originalDescent, route, mountedRouteSha256: report.updatedRouteSha256,
  landingIndex: original.landingIndex + changes,
  mountedScenery: { ...original.mountedScenery, positions: route.length, forward: fullForward, reverse: fullReverse },
  detour: { ...original.detour, verifiedEarlierLowerStair: { index, points: selected.points } } };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
await writeFile(qualifiedFixture, JSON.stringify(qualified, null, 2) + '\n', { flag: 'wx' });
