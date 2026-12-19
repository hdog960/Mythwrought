import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIMENSION } from '../src/aetherwilds/provider.mjs';
import { WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { physicalRegionAt, runtimeSectionForY } from '../src/world-height.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsWindTrialOwner } from '../src/world-ascension/aetherwilds-wind-trial-owner.mjs';

const { seed, gate, devices, gallery } = JSON.parse(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-11/v481-generated-wind-reliquary-route.json', import.meta.url)));
const terrain = createAetherwildsArrival(seed, { generator: WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR });
const { trial, world } = terrain;
const poseAt = (x, z) => ({ x, y: gallery.y, z });
const pose = ({ x, y, z }) => ({ x: x + .5, feet: y, z: z + .5, onGround: true });
const crossing = 'native-wind-archive-qualification';
let state = { crossing: { player: { dimension: DIMENSION }, pending: false, lastCrossingId: crossing } };
let observed, revision = 0;
const owner = createAetherwildsWindTrialOwner('world:' + seed, { observe: () => observed, trial });

function target(at, hit) {
  const player = pose(at), eye = [player.x, player.feet + 1.55, player.z];
  const offset = [hit.x + .5, hit.y + .5, hit.z + .5].map((value, axis) => value - eye[axis]);
  return trial.observe(player, eye, offset.map(value => value / Math.hypot(...offset)), () => true, terrain);
}
function act(kind, at, hit = at) {
  observed = target(at, hit);
  assert.equal(observed?.kind, kind);
  const plan = owner.plan({ source: 'aetherwilds:wind-reliquary', sourceRevision: crossing,
    expectedRevision: revision, attemptId: String(revision + 1), evidence: JSON.stringify(observed) }, state);
  assert.ok(plan);
  state = JSON.parse(plan.state);
  assert.equal(owner.validate(state.windReliquary), true);
  return trial.restoreProgress(state.windReliquary, ++revision);
}
function walk(points) {
  const route = [{ ...points[0], feet: points[0].y }];
  for (const target of points.slice(1)) {
    const start = route.at(-1), dx = Math.sign(target.x - start.x), dz = Math.sign(target.z - start.z);
    assert.ok(dx === 0 || dz === 0);
    for (let step = 1; step <= Math.abs(target.x - start.x) + Math.abs(target.z - start.z); step++)
      route.push({ x: start.x + step * dx, feet: target.y, z: start.z + step * dz });
  }
  const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  assert.equal(forward.ok, true, JSON.stringify(forward));
  assert.equal(reverse.ok, true, JSON.stringify(reverse));
  return { positions: route.length, forward, reverse };
}

act('entry', poseAt(gate[0].x - 1, gate[0].z), gate[1]);
for (const ordinal of [2, 0, 1]) act('bell', devices[ordinal].approach, devices[ordinal].interaction);
const bridgeMark = poseAt(gallery.x, gallery.z + 10);
const bridgeGate = { ...bridgeMark, y: gallery.y + 1, z: bridgeMark.z + 1 };
const bridgeCorners = [gallery, poseAt(gallery.x + 1, gallery.z), poseAt(gallery.x + 1, gallery.z + 9),
  poseAt(gallery.x, gallery.z + 9), bridgeMark];
const galleryWalk = walk(bridgeCorners);
assert.equal(target(bridgeMark, bridgeGate), null);
act('gallery', gallery);
assert.notEqual(world.get(bridgeGate.x, bridgeGate.y, bridgeGate.z), BLOCK.AIR);
assert.equal(act('bridge', bridgeMark, bridgeGate).length, 3645);
for (const z of [bridgeGate.z, bridgeGate.z + 1]) assert.equal(world.get(bridgeGate.x, bridgeGate.y, z), BLOCK.AIR);

const bridge = poseAt(gallery.x, gallery.z + 42);
const archiveMark = poseAt(gallery.x, gallery.z + 54);
const archiveGate = { ...archiveMark, y: gallery.y + 1, z: archiveMark.z + 1 };
const archive = poseAt(gallery.x, gallery.z + 64);
assert.equal(terrain.nearbyLandmark(pose(bridge)), 'Whisper bridge chamber');
assert.notEqual(world.get(archiveGate.x, archiveGate.y, archiveGate.z), BLOCK.AIR);
assert.equal(trial.prepareReturn(revision), false);
assert.equal(act('archive', archiveMark, archiveGate).length, 3483);
assert.equal(world.get(archiveGate.x, archiveGate.y, archiveGate.z), BLOCK.AIR);
assert.equal(terrain.nearbyLandmark(pose(archive)), 'Wind archive');
const originalBranchWalk = walk([...bridgeCorners, archive]);
assert.equal(trial.prepareWorkshop(revision), false);

const reopened = createAetherwildsArrival(seed, { generator: WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR });
const restored = reopened.trial.restoreProgress(state.windReliquary, revision);
for (const position of restored) assert.equal(reopened.world.get(...position), world.get(...position));
assert.equal(reopened.nearbyLandmark(pose(archive)), 'Wind archive');
const meshOwners = new Map();
for (let z = gallery.z; z <= archive.z; z++) {
  const { key, cx, cz } = physicalRegionAt(archive.x, archive.y, z);
  if (!meshOwners.has(key)) meshOwners.set(key, terrain.meshChunk(cx, cz, runtimeSectionForY(archive.y)).byteLength);
}
console.log(JSON.stringify({ seed, revision, trial: state.windReliquary, bridgeCorners, bridgeGate, bridge, archiveMark,
  archiveGate, archive, galleryWalk, originalBranchWalk, restoredExactCells: restored.length,
  routeMeshBytes: Object.fromEntries(meshOwners) }, null, 2));
