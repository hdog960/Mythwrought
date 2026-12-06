import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_FROSTBOUND_DEBRIS_GENERATOR as current,
  WORLD_ASCENSION_FROSTBOUND_SCENERY_GENERATOR as previous } from '../../src/environment-ground.mjs';
import { FROST_BRANCH_SCENE, FROST_LOG_SCENE, FROST_ROOT_SCENE } from '../../src/frostbound/forest-debris.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { createCandidateScene, describeCandidateObject } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, chunkCoord, collides, raycast, worldKey } from '../../src/voxel.mjs';

const source = process.argv[2];
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
assert.ok(source, 'Pass the pinned Frostbound source checkout');
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(source, 'src', path)).href);
const [{ registerFrostForestDebris }, donor] = await Promise.all([
  load('frostbound/forest-debris.mjs'), load('nonblock/candidate-scene.mjs'),
]);
registerFrostForestDebris();

const cases = [];
for (const [seed, branch, log, root] of [
  [-28480, [[1435, 6, 1722], [1435, 6, 1720], [1435.4920044, 6.1318533, 1722.5288086]],
    [[1493, 9, 1605], [1491, 8, 1605], [1493.5, 9.265, 1605.5]],
    [[1638, 7, 1580], [1636, 7, 1580], [1638.4522095, 7.1135316, 1580.5372314]]],
  [5, [[-101, 9, 362], [-103, 9, 362], [-100.4954567, 9.1256456, 362.5331116]],
    [[-171, 11, 309], [-173, 11, 309], [-170.5, 11.265, 309.5]],
    [[-106, 11, 332], [-106, 11, 330], [-105.4338188, 11.1062617, 332.4274749]]],
]) {
  const profile = fourRegionProfile(seed, current);
  const world = new FourRegionWorld(seed, profile);
  const history = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
  const records = new Map();
  const storage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value),
    removeItem: key => records.delete(key) };
  const initial = world.save(), accepted = [];
  const deps = owner => ({ storage, blockAt: (...cell) => owner.get(...cell) !== BLOCK.AIR,
    editedAt: (x, y, z) => owner.edits.has(worldKey(x, y, z)),
    voxelPick: (origin, direction, distance) => raycast(owner, origin, direction, distance) });
  for (const [sceneId, [anchor, stance, aim]] of [[FROST_BRANCH_SCENE, branch], [FROST_LOG_SCENE, log], [FROST_ROOT_SCENE, root]]) {
    const cx = chunkCoord(stance[0]), cz = chunkCoord(stance[2]);
    const prior = planEnvironmentalScenery(history, cx, cz);
    const layout = planEnvironmentalScenery(world, cx, cz);
    assert.deepEqual(layout.slice(0, prior.length), prior);
    assert.ok(layout.length <= 27);
    const placement = layout.find(row => row.sceneId === sceneId && row.anchor.join(',') === anchor.join(','));
    assert.ok(placement);
    const object = describeCandidateObject(seed, placement), archived = donor.describeCandidateObject(seed, placement);
    for (const field of ['positions', 'materials', 'palette', 'colliders', 'instanceKey'])
      assert.deepEqual(object[field], archived[field]);
    assert.equal(object.supports.length, sceneId === FROST_LOG_SCENE ? 3 : 1);
    for (const point of object.supports) {
      assert.equal(world.get(...point), history.get(...point));
      assert.ok([272, 276, 279].includes(world.get(...point)));
    }
    const scene = createCandidateScene(seed, current, layout, deps(world));
    let endSupportsReplayed = null;
    if (sceneId === FROST_LOG_SCENE) {
      const [x, y, z] = anchor;
      const live = new Pack2LiveWorld(world);
      assert.equal(collides(live, x + .5, y, z + .5), false);
      live.stagedNonblockCollision = body => scene.bodyIntersects(body);
      assert.equal(collides(live, x + .5, y, z + .5), true);
      for (const [a, floor, b] of object.supports) {
        assert.equal(world.frostboundLandmarkReserved(a, floor, b), false);
        assert.equal(world.frostboundLandmarkReserved(a, y, b), false);
      }
      endSupportsReplayed = [];
      for (const end of object.supports.slice(1)) {
        const edited = restoreFourRegionWorld(initial, profile);
        assert.ok(edited.set(...end, BLOCK.AIR));
        const reopened = restoreFourRegionWorld(edited.save(), profile);
        assert.equal(reopened.get(...end), BLOCK.AIR);
        const opened = createCandidateScene(seed, current, planEnvironmentalScenery(reopened, cx, cz), deps(reopened));
        assert.ok(!opened.visible().some(row => row.instanceKey === object.instanceKey));
        assert.equal(opened.bodyIntersects([x + .22, y, z + .22, x + .78, y + 1.78, z + .78]), false);
        endSupportsReplayed.push(end);
      }
    }
    const eye = [stance[0] + .5, stance[1] + 1.55, stance[2] + .5];
    const direction = aim.map((coordinate, i) => coordinate - eye[i]);
    const hit = scene.pick(eye, direction, 6);
    assert.equal(hit?.instanceKey, object.instanceKey);
    assert.ok(scene.breakHit(hit, eye, direction));
    const reopened = restoreFourRegionWorld(world.save(), profile);
    const reopenedScene = createCandidateScene(seed, current, planEnvironmentalScenery(reopened, cx, cz), deps(reopened));
    assert.ok(!reopenedScene.visible().some(row => row.instanceKey === object.instanceKey));
    accepted.push({ sceneId, anchor, stance, aim, supports: object.supports, endSupportsReplayed,
      variant: placement.variant, instanceKey: object.instanceKey, layoutSize: layout.length,
      priorPlacements: prior.length, colliders: object.colliders.length,
      meshSha256: createHash('sha256').update(new Uint8Array(object.positions.buffer)).update(object.materials).digest('hex') });
  }
  assert.deepEqual(world.save(), initial);
  const [primary, backup] = records.values();
  assert.equal(primary, backup);
  assert.deepEqual(JSON.parse(primary).tombstones, accepted.map(row => row.instanceKey).sort());
  cases.push({ seed, accepted, terrainBytesPreserved: true });
}
console.log(JSON.stringify({ sourceHead, generator: current, previous, cases }, null, 2));
