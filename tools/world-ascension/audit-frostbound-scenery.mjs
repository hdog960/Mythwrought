import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ENVIRONMENT_GROUND as G, WORLD_ASCENSION_FROSTBOUND_GROVE_GENERATOR as previous,
  WORLD_ASCENSION_FROSTBOUND_SCENERY_GENERATOR as current } from '../../src/environment-ground.mjs';
import { FROST_BERRY_SCENE } from '../../src/frostbound/frost-berries.mjs';
import { FROST_BOUGH_SCENE } from '../../src/frostbound/snow-laden-bough.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { createCandidateScene, describeCandidateObject } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { BLOCK, chunkCoord, raycast } from '../../src/voxel.mjs';

const source = process.argv[2];
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
assert.ok(source, 'Pass the pinned Frostbound source checkout');
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(source, 'src', path)).href);
const [{ registerFrostBerryCandidate }, { registerFrostboundBough }, donor] = await Promise.all([
  load('frostbound/frost-berries.mjs'), load('frostbound/snow-laden-bough.mjs'), load('nonblock/candidate-scene.mjs'),
]);
registerFrostBerryCandidate();
registerFrostboundBough();

const cases = [];
for (const [seed, berry, bough] of [
  [-28480, [[1436, 8, 1702], [1434, 8, 1702], [1436.5, 8.1424999, 1702.5]],
    [[1395, 17, 1633], [1393, 14, 1633], [1395.5, 17.6199999, 1633.5]]],
  [5, [[-84, 8, 406], [-84, 8, 404], [-83.5, 8.1424999, 406.5]],
    [[-187, 13, 384], [-187, 10, 382], [-186.5, 13.6199999, 384.5]]],
]) {
  const profile = fourRegionProfile(seed, current);
  const world = new FourRegionWorld(seed, profile);
  const old = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
  const terrain = JSON.stringify(world.save());
  const records = new Map();
  const storage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value),
    removeItem: key => records.delete(key) };
  const accepted = [];
  for (const [sceneId, [anchor, stance, aim]] of [[FROST_BERRY_SCENE, berry], [FROST_BOUGH_SCENE, bough]]) {
    const cx = chunkCoord(stance[0]), cz = chunkCoord(stance[2]);
    const earlier = planEnvironmentalScenery(old, cx, cz);
    const layout = planEnvironmentalScenery(world, cx, cz);
    assert.deepEqual(layout.slice(0, earlier.length), earlier);
    assert.ok(layout.length <= 27);
    const placement = layout.find(row => row.sceneId === sceneId && row.anchor.join(',') === anchor.join(','));
    assert.ok(placement);
    const object = describeCandidateObject(seed, placement), archived = donor.describeCandidateObject(seed, placement);
    for (const field of ['positions', 'materials', 'palette', 'supports', 'instanceKey'])
      assert.deepEqual(object[field], archived[field]);
    assert.deepEqual(object.colliders, []);
    const [support] = object.supports;
    const supportBlock = world.get(...support);
    assert.equal(supportBlock, old.get(...support));
    const [x, , z] = anchor;
    if (sceneId === FROST_BOUGH_SCENE) {
      const floor = Math.max(...world._columnPlan(x, z).keys());
      assert.ok([G.coldNeedles, G.snowyNeedles].includes(supportBlock));
      assert.ok(object.min[1] - floor - 1 >= 2.2);
    } else {
      assert.ok([272, 276, 279].includes(supportBlock));
      assert.ok(Math.abs(object.min[1] - anchor[1]) < 1e-5);
    }
    const deps = {
      storage, blockAt: (...point) => world.get(...point) !== BLOCK.AIR,
      voxelPick: (origin, direction, distance) => raycast(world, origin, direction, distance),
    };
    const scene = createCandidateScene(seed, current, layout, deps);
    const eye = [stance[0] + .5, stance[1] + 1.55, stance[2] + .5];
    const direction = aim.map((coordinate, index) => coordinate - eye[index]);
    const hit = scene.pick(eye, direction, 6);
    assert.equal(hit?.instanceKey, object.instanceKey);
    assert.ok(scene.breakHit(hit, eye, direction));
    const reopened = restoreFourRegionWorld(world.save(), profile);
    const reopenedLayout = planEnvironmentalScenery(reopened, cx, cz);
    assert.deepEqual(reopenedLayout, layout);
    const reopenedScene = createCandidateScene(seed, current, reopenedLayout, deps);
    assert.ok(!reopenedScene.visible().some(row => row.instanceKey === object.instanceKey));
    assert.equal(JSON.stringify(reopened.save()), terrain);
    accepted.push({ sceneId, anchor, stance, aim, support, supportBlock, variant: placement.variant,
      instanceKey: object.instanceKey, layoutSize: layout.length, preservedExistingPlacements: earlier.length,
      meshSha256: createHash('sha256').update(new Uint8Array(object.positions.buffer)).update(object.materials).digest('hex') });
  }
  const [primary, backup] = records.values();
  assert.equal(primary, backup);
  const tombstones = accepted.map(value => value.instanceKey).sort();
  assert.deepEqual(JSON.parse(primary).tombstones, tombstones);
  cases.push({ seed, accepted, tombstones, terrainBytesPreserved: true });
}
console.log(JSON.stringify({ sourceHead, generator: current, previous, cases }, null, 2));
