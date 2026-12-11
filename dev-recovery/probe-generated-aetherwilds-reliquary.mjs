import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { puzzleStart22 } from '../src/aetherwilds/puzzles-twentytwo.mjs';
import { WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR, WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { WIND_RELIQUARY_SITE } from '../src/world-ascension/aetherwilds-wind-reliquary.mjs';

const proof = JSON.parse(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-11/v481-generated-wind-reliquary-route.json', import.meta.url)));
const { seed, route, anchor, gate, devices, gallery } = proof;
const earlier = createAetherwildsArrival(seed, { generator: WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR });
const current = createAetherwildsArrival(seed, { generator: WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR });
const { trial, world } = current;
assert.equal(earlier.trial, null);
assert.deepEqual(current.arrival, earlier.arrival);
assert.equal(trial.site, proof.site);
assert.equal(trial.optionalBranches, false);
assert.equal(createAetherwildsArrival(19).trial.site, WIND_RELIQUARY_SITE);
const previousBase = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR));
const currentBase = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_GENERATED_RELIQUARY_GENERATOR));
assert.deepEqual(currentBase.aetherwildsGatewaySite, previousBase.aetherwildsGatewaySite);
assert.deepEqual(currentBase.generatedDungeonSite, previousBase.generatedDungeonSite);

function traverse(path) {
  const outward = traverseRetainedDescent(world, path), inward = traverseRetainedDescent(world, path.toReversed());
  assert.equal(outward.ok, true, JSON.stringify(outward));
  assert.equal(inward.ok, true, JSON.stringify(inward));
  return { outward, inward };
}

function observe(at, hit) {
  const pose = { x: at.x + .5, feet: at.y, z: at.z + .5, onGround: true };
  const eye = [pose.x, pose.feet + 1.55, pose.z];
  const offset = [hit.x + .5, hit.y + .5, hit.z + .5].map((value, axis) => value - eye[axis]);
  return trial.observe(pose, eye, offset.map(value => value / Math.hypot(...offset)), () => true, current);
}
const approach = traverse(route);
const closedGate = gate[0];
const gatePose = { x: closedGate.x - 1, y: closedGate.y, z: closedGate.z };
const chamber = Array.from({ length: closedGate.x - anchor.x },
  (_, index) => ({ x: anchor.x + index, feet: anchor.feet, z: anchor.z }));
const entry = traverse(chamber);
assert.equal(observe(gatePose, gate[1])?.kind, 'entry');
assert.notEqual(world.get(closedGate.x, closedGate.y, closedGate.z), BLOCK.AIR);
assert.equal(traverseRetainedDescent(world, [...chamber, { x: closedGate.x, feet: closedGate.y, z: closedGate.z }]).ok, false);
assert.equal(trial.prepareTrial(), true);
assert.deepEqual(trial.openTrial(), gate.map(({ x, y, z }) => [x, y, z]));
let bells = puzzleStart22(0, 0);
for (const ordinal of [2, 0, 1]) {
  const { approach, interaction } = devices[ordinal];
  const target = observe(approach, interaction);
  assert.equal(target?.ordinal, ordinal);
  bells = trial.ring(bells, target);
  assert.ok(bells);
}
assert.equal(bells.complete, true);
assert.equal(trial.admitGallery(bells, 4).length, proof.galleryCells);
const galleryRoute = Array.from({ length: gallery.x - anchor.x + 1 },
  (_, index) => ({ x: anchor.x + index, feet: anchor.feet, z: anchor.z }));
const room = traverse(galleryRoute);
assert.equal(current.nearbyLandmark({ x: gallery.x + .5, feet: gallery.y, z: gallery.z + .5, onGround: true }), 'Cloud gallery');
const door = [gallery.x, gallery.y, gallery.z - 12];
assert.notEqual(world.get(...door), BLOCK.AIR);
assert.deepEqual(observe(gallery, gallery), { kind: 'gallery', position: gallery });
assert.equal(trial.prepareSanctum(5), true);
assert.equal(trial.openSanctum(5).length, 6546);
assert.equal(world.get(...door), BLOCK.AIR);
assert.equal(trial.prepareBridge(6), false);
assert.equal(trial.prepareCistern(bells, 6), false);

const sanctum = { x: gallery.x + 13, feet: gallery.y, z: gallery.z - 34 };
const poseAt = (x, z) => ({ x, feet: gallery.y, z });
const sanctumCorners = [poseAt(gallery.x, gallery.z), poseAt(gallery.x + 1, gallery.z),
  poseAt(gallery.x + 1, gallery.z - 9), poseAt(gallery.x, gallery.z - 9), poseAt(gallery.x, gallery.z - 15),
  poseAt(sanctum.x, gallery.z - 15), sanctum];
const sanctumRoute = [sanctumCorners[0]];
for (const target of sanctumCorners.slice(1)) {
  const start = sanctumRoute.at(-1), dx = Math.sign(target.x - start.x), dz = Math.sign(target.z - start.z);
  assert.ok(dx === 0 || dz === 0);
  const distance = Math.abs(target.x - start.x) + Math.abs(target.z - start.z);
  for (let step = 1; step <= distance; step++) sanctumRoute.push(poseAt(start.x + dx * step, start.z + dz * step));
}
const sanctumWalk = traverse(sanctumRoute);
assert.equal(current.nearbyLandmark({ x: sanctum.x + .5, feet: sanctum.feet, z: sanctum.z + .5,
  onGround: true }), 'Gale sanctum');
assert.equal(earlier.trial, null);
console.log(JSON.stringify({ seed, site: proof.site, approach, entry, room, gate, bells, gallery,
  galleryCells: proof.galleryCells, sanctum, sanctumCorners, sanctumWalk, sanctumCells: 6546,
  oldProfileUnchanged: true, originalGatewayAndDungeonRetained: true }, null, 2));
