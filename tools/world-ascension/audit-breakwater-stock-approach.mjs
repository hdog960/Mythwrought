import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { newPlayer, stepPlayer, waterImmersion } from '../../src/physics.mjs';
import { readFrontierLift } from '../../src/veilreach-expansion/windcut-lift.mjs';
import { BLOCK, chunkCoord, collides, terrainHeight } from '../../src/voxel.mjs';

const [input, ...extra] = process.argv.slice(2);
assert.ok(input && !extra.length, 'Pass the verified v97 Breakwater stock-spawn fixture');
const started = performance.now();
const bytes = await readFile(input);
const plan = JSON.parse(input.endsWith('.gz') ? gunzipSync(bytes) : bytes);
const { seed, generator, route, routeSha256, approach } = plan;
assert.deepEqual([seed, generator, plan.qualification, plan.layout],
  [27206, WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR, 'breakwater-wash', 'lattice-sound']);
assert.equal(createHash('sha256').update(JSON.stringify(route)).digest('hex'), routeSha256);
assert.ok(route.length > 1 && route.every(point => point.length === 3 && point.every(Number.isSafeInteger)));
assert.ok(route.slice(1).every(([x, feet, z], index) => {
  const [priorX, priorFeet, priorZ] = route[index];
  return Math.max(Math.abs(x - priorX), Math.abs(z - priorZ)) === 1 && Math.abs(feet - priorFeet) <= 1;
}), 'The verified approach needs continuous grounded waypoints');

const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const world = new Pack2LiveWorld(base);
const { islands } = base.celestialFrontierArchipelago;
assert.equal(base.upperSourceProfile.sourceVersion, plan.sourceVersion);
assert.equal(base.celestialFrontierSpillway.id, 'veilreach:watercourse:breakwater-wash');
assert.deepEqual(base.celestialFrontierArchipelago.approach, approach);
assert.deepEqual(newPlayer(world), plan.spawn);
assert.deepEqual(route[0], [Math.floor(plan.spawn.x), plan.spawn.feet, Math.floor(plan.spawn.z)]);
assert.deepEqual(route.at(-1), [Math.floor(approach.x), approach.lower, Math.floor(approach.z)]);
const terrain = world.save(), pack2 = world.pack2Snapshot();
const occupied = (...cell) => Boolean(world.getPack2State(...cell));
const refuseWrite = () => { throw Error('The native approach cannot write saves'); };
const ports = {
  storage: { getItem: () => null, setItem: refuseWrite, removeItem: refuseWrite },
  voxelPick: () => null,
  blockAt(...cell) {
    const value = world.get(...cell);
    return value !== BLOCK.AIR && value !== 76;
  },
  editedAt: (...cell) => world.edits.has(cell.join(',')) || occupied(...cell),
};
const scenes = new Map();
let scenery;
world.stagedNonblockCollision = body => scenery?.bodyIntersects(body) ?? false;
function prepareScene(x, feet, z) {
  const cx = chunkCoord(x), cz = chunkCoord(z);
  const roof = terrainHeight(Math.floor(x), Math.floor(z), seed) - 2;
  const caveSection = feet < roof ? Math.floor(feet / 8) : null;
  const key = [cx, cz, caveSection].join(',');
  if (!scenes.has(key)) scenes.set(key, createCandidateScene(seed, generator,
    planEnvironmentalScenery(base, cx, cz, { occupied, caveSection }), ports));
  scenery = scenes.get(key);
}
function dry(x, feet, z) {
  prepareScene(x, feet, z);
  return !collides(world, x, feet, z) && collides(world, x, feet - .002, z) &&
    waterImmersion(world, { x, feet, z }) === 0;
}
function step(pose, input, delta, lift) {
  prepareScene(pose.x, pose.feet, pose.z);
  stepPlayer(world, pose, input, delta, lift);
}
assert.ok(route.every(([x, feet, z]) => dry(x + .5, feet, z + .5)));
const controller = { collides, stepPlayer: (_world, ...args) => step(...args) };
function replay(points) {
  const [x, feet, z] = points[0];
  prepareScene(x + .5, feet, z + .5);
  const result = traverseRetainedDescent(world, points.map(([x, feet, z]) => ({ x, feet, z })), controller);
  assert.ok(result.ok, JSON.stringify(result));
  return result;
}
const forward = replay(route), reverse = replay(route.toReversed());
const [endX, endFeet, endZ] = route.at(-1);
const player = { ...plan.spawn, x: endX + .5, feet: endFeet, z: endZ + .5 };
const lift = pose => readFrontierLift(world, pose);
function walkTo(x, z, wind) {
  for (let frame = 0; frame < 600; frame++) {
    if (Math.hypot(x - player.x, z - player.z) < .12 && player.onGround) return frame;
    player.yaw = Math.atan2(x - player.x, z - player.z);
    step(player, { forward: 1 }, 1 / 60, wind);
  }
  assert.fail('Original grounded target not reached: ' + JSON.stringify({ x, z, player }));
}
const approachFrames = walkTo(approach.x, approach.z, lift);
assert.ok(dry(player.x, player.feet, player.z) && readFrontierLift(world, player));
const approachPose = { ...player };
step(player, { jump: true }, 1 / 60, lift);
let ascentFrames = 1;
while (ascentFrames < 1400 && Math.abs(player.feet - approach.upper) > .003) {
  step(player, {}, 1 / 60, lift);
  ascentFrames++;
}
assert.ok(Math.abs(player.feet - approach.upper) < .015);
const upper = { ...player };
const entrance = islands[0];
assert.equal(entrance.id, 'lattice-entrance');
const landingFrames = walkTo(entrance.x + .5, entrance.z + .5, lift);
assert.ok(dry(player.x, player.feet, player.z) && Math.abs(player.feet - entrance.floor - 1) < .045);
assert.deepEqual(world.save(), terrain);
assert.deepEqual(world.pack2Snapshot(), pack2);
console.log(JSON.stringify({ seed, generator, sourceVersion: plan.sourceVersion, routeSha256,
  forward, reverse, approachFrames, approachPose, ascentFrames, upper, landingFrames, landing: player,
  sceneryChunks: scenes.size, terrainAndPack2Exact: true, elapsedMs: Math.round(performance.now() - started) }));
