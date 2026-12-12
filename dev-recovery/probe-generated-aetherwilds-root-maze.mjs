import assert from 'node:assert/strict';
import { DIMENSION, createAetherwildsProvider } from '../src/aetherwilds/provider.mjs';
import { createComposedWorld } from '../src/aetherwilds/composed-world.mjs';
import { diagnoseUnderground25 } from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import { undergroundPuzzle27 } from '../src/aetherwilds/regional-underground-twentyseven.mjs';
import { puzzle22 } from '../src/aetherwilds/puzzles-twentytwo.mjs';
import { WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR, WORLD_ASCENSION_GENERATED_SPORE_GENERATOR } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { stepPlayer } from '../src/physics.mjs';
import { BLOCK, collides } from '../src/voxel.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { GENERATED_CANOPY_GATE } from '../src/world-ascension/aetherwilds-canopy-gallery.mjs';
import { dungeonCorridorColumns } from '../src/world-ascension/aetherwilds-dungeon-return.mjs';
import { GENERATED_HEARTWOOD_CENTER, GENERATED_HEARTWOOD_TURNS } from '../src/world-ascension/aetherwilds-heartwood-sanctum.mjs';
import { ROOT_MAZE_SITE } from '../src/world-ascension/aetherwilds-root-maze.mjs';
import { createAetherwildsRootMazeOwner } from '../src/world-ascension/aetherwilds-root-maze-owner.mjs';

const seed = 27193, generator = WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR;
const terrain = createAetherwildsArrival(seed, { generator }), { world, rootMaze } = terrain;
const prior = createAetherwildsArrival(seed, { generator: WORLD_ASCENSION_GENERATED_SPORE_GENERATOR });
assert.equal(prior.rootMaze, null);
assert.deepEqual(terrain.arrival, prior.arrival);
assert.equal(terrain.trial.site, prior.trial.site);
assert.equal(terrain.sporeTrial.site, prior.sporeTrial.site);
const overworld = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const priorOverworld = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_GENERATED_SPORE_GENERATOR));
assert.deepEqual(overworld.aetherwildsGatewaySite, priorOverworld.aetherwildsGatewaySite);
assert.deepEqual(overworld.generatedDungeonSite, priorOverworld.generatedDungeonSite);

const anchor = [-1538, -45, -739];
const composed = createComposedWorld(createAetherwildsProvider({ worldSeed: seed, isolatedCandidate: true }), { expandedMorphology: true });
const { plan } = diagnoseUnderground25(composed, ...anchor, { experimental: true, kind: 'entry-trial' });
assert.equal(rootMaze.site, plan.id);
const source = undergroundPuzzle27(composed, plan, { experimental: true, open: true });
const ramp = composed.entrance(-7, -3);
let unchangedRampCells = 0;
for (let x = ramp.end - 7; x <= ramp.end + 3; x++) for (let z = ramp.z - 2; z <= ramp.z + 2; z++)
  for (let y = -57; y <= -42; y++) {
    assert.equal(world.get(x, y, z), prior.world.get(x, y, z));
    unchangedRampCells++;
  }
const supports = [];
for (let x = -1564; x <= -1551; x++) for (let z = -739; z <= -736; z++) for (let y = -57; y < -44; y++) {
  const { L, R, F, B } = plan.bounds;
  if (x >= L && x <= R && z >= F && z <= B) continue;
  const previous = prior.world.get(x, y, z), next = world.get(x, y, z);
  if (previous === next) continue;
  assert.equal(previous, BLOCK.AIR);
  assert.equal(terrain.material(next).id, 'aw:rootstone');
  supports.push([x, y, z]);
}
assert.equal(supports.length, 72);

const route = [];
for (let x = -1565; x <= -1554; x++) route.push([x, Math.max(-50, -47 - (-1554 - x)), -736]);
for (let z = -737; z >= -739; z--) route.push([-1554, -47, z]);
for (let x = -1553; x <= -1551; x++) route.push([x, -46 + (x + 1553), -739]);
for (let x = -1550; x <= -1538; x++) route.push([x, x <= -1546 ? -44 : -45, -739]);
function walkApproach(points) {
  const [x, feet, z] = points[0];
  const pose = { x: x + .5, z: z + .5, feet, yaw: 0, pitch: 0, vX: 0, vZ: 0, vY: 0,
    onGround: true, coyote: .09, jumpBuffer: 0 };
  let frames = 0, jumps = 0;
  for (const [tx, ty, tz] of points.slice(1)) {
    const rising = ty > pose.feet + .05;
    let reached = false;
    for (let frame = 0; frame < 140; frame++) {
      const dx = tx + .5 - pose.x, dz = tz + .5 - pose.z, distance = Math.hypot(dx, dz);
      if (distance > .08) pose.yaw = Math.atan2(dx, dz);
      const movement = stepPlayer(world, pose, { forward: distance > .08 ? 1 : 0, strafe: 0, jump: rising && frame === 0 }, 1 / 60);
      frames++;
      if (movement.jumped) jumps++;
      assert.equal(collides(world, pose.x, pose.feet, pose.z), false);
      if (Math.hypot(tx + .5 - pose.x, tz + .5 - pose.z) < .13 && Math.abs(pose.feet - ty) < .025 && pose.onGround) {
        reached = true;
        break;
      }
    }
    assert.ok(reached, JSON.stringify({ target: [tx, ty, tz], pose }));
  }
  return { frames, jumps, positions: points.length };
}
const approach = { forward: walkApproach(route), back: walkApproach(route.toReversed()) };
const gate = source.gate.map(({ x, y, z }) => [x, y, z]);
const crossing = 'native-root-maze-qualification';
let state = { crossing: { player: { dimension: DIMENSION }, pending: false, lastCrossingId: crossing } };
let observation, revision = 0;
const owner = createAetherwildsRootMazeOwner('world:' + seed, { observe: () => observation, trial: rootMaze });
function perform(at, hit, kind) {
  const pose = { x: at.x + .5, feet: at.y, z: at.z + .5, onGround: true };
  const eye = [pose.x, pose.feet + 1.55, pose.z];
  const vector = [hit.x + .5, hit.y + .5, hit.z + .5].map((value, axis) => value - eye[axis]);
  observation = terrain.observeTrial(pose, eye, vector.map(value => value / Math.hypot(...vector)), () => true);
  assert.equal(observation?.kind, kind);
  const result = owner.plan({ source: 'aetherwilds:root-maze', sourceRevision: crossing,
    expectedRevision: revision, attemptId: String(revision + 1), evidence: JSON.stringify(observation) }, state);
  assert.ok(result);
  assert.equal(result.claim, rootMaze.site + ':' + (revision + 1));
  state = JSON.parse(result.state);
  revision++;
  assert.ok(owner.validate(state.rootMaze));
}
assert.ok(gate.every(cell => world.get(...cell) !== BLOCK.AIR));
perform({ ...source.gate[0], z: source.gate[0].z - 1 }, source.gate[1], 'root-entry');
assert.deepEqual(rootMaze.openTrial(), gate);
const cue = source.plan.anchors[0];
perform(cue, source.gate[1], 'root-cue');
assert.equal(rootMaze.prepareGallery(state.rootMaze.memory, revision), false);
for (const ordinal of puzzle22(1).goal) {
  const { approach, interaction } = source.devices[ordinal];
  perform(approach, interaction, 'root-recall');
  assert.equal(observation.ordinal, ordinal);
}
assert.equal(state.rootMaze.memory.complete, true);
assert.equal(owner.validate({ ...state.rootMaze, site: ROOT_MAZE_SITE }), false);
const innerRoute = Array.from({ length: source.devices.at(-1).approach.z - anchor[2] + 1 }, (_, index) =>
  ({ x: anchor[0], feet: anchor[1], z: anchor[2] + index }));
const trial = { forward: traverseRetainedDescent(world, innerRoute), back: traverseRetainedDescent(world, innerRoute.toReversed()) };
assert.ok(trial.forward.ok && trial.back.ok, JSON.stringify(trial));
let canopy;
const checkHeartwood = process.argv.includes('--heartwood-sanctum');
assert.equal(rootMaze.prepareSanctum(revision), false);
if (checkHeartwood || process.argv.includes('--canopy-gallery')) {
  const { x, z } = GENERATED_CANOPY_GATE, floor = -46, low = -57;
  const portal = [1, 2, 3].map(dy => [x, floor + dy, z]);
  assert.ok(portal.every(cell => world.get(...cell) !== BLOCK.AIR));
  perform({ x: x - 1, y: floor + 1, z }, { x, y: floor + 2, z }, 'root-gallery');
  const changed = rootMaze.openGallery(state.rootMaze.memory, revision);
  assert.ok(portal.every(cell => world.get(...cell) === BLOCK.AIR));
  const galleryRoute = [[x - 1, floor + 1, z], [x, floor + 1, z]];
  for (let px = x + 1; px <= -1485; px++)
    galleryRoute.push([px, floor + 1 - Math.min(floor - low, Math.max(0, px + 1517)) + Math.max(0, px + 1490), z]);
  for (let px = -1484; px <= -1472; px++) galleryRoute.push([px, -51, z]);
  const forward = walkApproach(galleryRoute), back = walkApproach(galleryRoute.toReversed());
  assert.equal(terrain.nearbyLandmark({ x: -1471.5, feet: -51, z: z + .5, onGround: true }), 'Canopy gallery');
  canopy = { portal, galleryRoute, forward, back, changed };
}
let heartwood;
if (checkHeartwood) {
  const { x, y, z } = GENERATED_HEARTWOOD_CENTER;
  const portal = [1, 2, 3].map(dy => [-1459, y + dy, z]);
  assert.ok(portal.every(cell => world.get(...cell) !== BLOCK.AIR));
  const galleryMaterials = canopy.changed.map(cell => world.get(...cell));
  perform({ x: -1472, y: y + 1, z }, { x: -1471, y: y + 2, z }, 'root-sanctum');
  const changed = rootMaze.openSanctum(revision);
  assert.ok(portal.every(cell => world.get(...cell) === BLOCK.AIR));
  assert.deepEqual(canopy.changed.map(cell => world.get(...cell)), galleryMaterials);
  const sanctumRoute = [[-1460, y + 1, z], ...dungeonCorridorColumns(
    GENERATED_HEARTWOOD_TURNS.map(([x, z]) => [x, z, y])).map(([x, z, floor]) => [x, floor + 1, z])];
  for (let pz = sanctumRoute.at(-1)[2] + 1; pz <= z; pz++) sanctumRoute.push([x, y + 1, pz]);
  const forward = walkApproach(sanctumRoute), back = walkApproach(sanctumRoute.toReversed());
  assert.equal(terrain.nearbyLandmark({ x: x + .5, feet: y + 1, z: z + .5, onGround: true }), 'Heartwood sanctum');
  heartwood = { portal, sanctumRoute, forward, back, changed };
}
const reopened = createAetherwildsArrival(seed, { generator });
assert.deepEqual(reopened.rootMaze.openTrial(), gate);
for (const cell of [...supports, ...gate]) assert.equal(reopened.world.get(...cell), world.get(...cell));
if (canopy) {
  const reopenedGallery = reopened.rootMaze.openGallery(state.rootMaze.memory, revision);
  assert.deepEqual(reopenedGallery, canopy.changed);
  for (const cell of reopenedGallery) assert.equal(reopened.world.get(...cell), world.get(...cell));
  canopy.changedCells = canopy.changed.length;
  delete canopy.changed;
}
if (heartwood) {
  const reopenedSanctum = reopened.rootMaze.openSanctum(revision);
  assert.deepEqual(reopenedSanctum, heartwood.changed);
  for (const cell of reopenedSanctum) assert.equal(reopened.world.get(...cell), world.get(...cell));
  heartwood.changedCells = heartwood.changed.length;
  delete heartwood.changed;
}
const signed = createAetherwildsArrival(19);
assert.equal(signed.rootMaze.site, ROOT_MAZE_SITE);
assert.deepEqual(signed.rootMaze.openTrial(), [[-1792, -56, -711], [-1792, -55, -711], [-1792, -54, -711]]);
console.log(JSON.stringify({ seed, generator, anchor, site: rootMaze.site, route, supports, unchangedRampCells,
  approach, trial, gate, ...(canopy ? { canopy } : {}), ...(heartwood ? { heartwood } : {}), revision, record: state.rootMaze,
  exactNativeReopen: true, priorProfilePreserved: true }, null, 2));
