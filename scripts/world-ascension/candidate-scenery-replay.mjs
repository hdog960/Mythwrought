import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mergeWildsScenery } from './composition-scenery.mjs';

export async function findWildsSceneryTarget(load, world, source, worldId, V) {
  const [wilds, { wildsRegionAt }, released, geometry] = await Promise.all([
    load('enchanted-wilds', 'manual-biomes/enchanted-wilds-scenery.mjs'),
    load('enchanted-wilds', 'manual-biomes/enchanted-wilds-family-source.mjs'),
    load('release-main', 'nonblock/staged-habitats.mjs'), load('release-main', 'nonblock/candidate-scene.mjs')
  ]);
  for (let cz = -44; cz <= -24; cz++) for (let cx = -16; cx <= 16; cx++) {
    const additions = wilds.planWildsScenery(source, cx, cz, wildsRegionAt);
    if (!additions.length) continue;
    const original = released.planEnvironmentalScenery(world.base, cx, cz, { caveSection: null });
    const { layout, added } = mergeWildsScenery(world.seed, original, additions, geometry.describeCandidateObject);
    assert.deepEqual(layout.slice(0, original.length), original);
    const scene = geometry.createCandidateScene(world.seed, worldId, layout, {
      storage: { getItem: () => null }, blockAt: (x, y, z) => ![V.BLOCK.AIR, 76].includes(world.get(x, y, z)),
      voxelPick: (origin, direction, max) => V.raycast(world, origin, direction, max)
    });
    for (const object of scene.visible()) {
      if (!added.includes(object.instanceKey) || !['scene48:enchanted-flower', 'scene48:lantern-mushroom'].includes(object.sceneId)) continue;
      const [x, , z] = object.anchor, triangles = object.positions;
      for (const [dx, dz] of [[0, 2], [2, 0], [-2, 0], [0, -2], [2, 2], [-2, 2]]) {
        const a = x + dx, b = z + dz;
        if (Math.floor(a / 16) !== cx || Math.floor(b / 16) !== cz) continue;
        const feet = Math.max(...source._columnPlan(a, b).keys()) + 1;
        if (!Number.isFinite(feet) || feet < V.terrainHeight(a, b, world.seed) - 2 ||
            V.collides(world, a + .5, feet + .01, b + .5) || !V.collides(world, a + .5, feet - .02, b + .5)) continue;
        const eye = [a + .5, feet + 1.55, b + .5];
        for (let i = 0; i < triangles.length; i += 9) {
          const aim = eye.map((_, j) => (triangles[i + j] + triangles[i + 3 + j] + triangles[i + 6 + j]) / 3);
          if (scene.pick(eye, aim.map((value, j) => value - eye[j]))?.instanceKey === object.instanceKey) {
            return { camera: [a, feet, b], aim, owner: [cx, cz], anchor: object.anchor, sceneId: object.sceneId,
              instance: object.instanceKey, priorLayout: original.length, combinedLayout: layout.length,
              storageKey: 'mythwrought:nonblock-stage:v1:' + encodeURIComponent(worldId) + ':' + world.seed };
          }
        }
      }
    }
  }
  throw Error('No released sightline for a non-overlapping Wilds scenery addition');
}

export async function rehearseWildsSceneryRemoval(page, target, gameplayKey) {
  const snapshot = () => page.evaluate(async ({ storageKey, gameplayKey }) => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const sceneStorage = mountainV8Storage(localStorage);
    const canvas = document.querySelector('#scene'), d = canvas.dataset;
    return { instances: Number(d.nonblockInstances), vertices: Number(d.nonblockVertices), effects: Number(d.nonblockEffects),
      owners: Number(d.loadedChunks), error: canvas.getContext('webgl2').getError(), pose: window.__mythwroughtTest.m5ObservedPose(),
      bytes: sceneStorage.getItem(storageKey), backup: sceneStorage.getItem(storageKey + ':previous-good'),
      terrainEdits: localStorage.getItem(gameplayKey) };
  }, { storageKey: target.storageKey, gameplayKey });
  async function view(removed) {
    const frame = await page.evaluate(({ camera, aim }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAtStagedPoint(...aim);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, target);
    const ready = await page.waitForFunction(({ owner, instance, frame, removed }) => {
      const d = document.querySelector('#scene').dataset, center = owner.join(',');
      return d.chunkCenter?.startsWith(center) && Number(d.renderedFrames) > frame + 4 && d.pendingChunks === '0' &&
        d.loadedChunks === '25' && Number(d.nonblockInstances) > 0 && (d.nonblockTarget === instance) !== removed;
    }, { ...target, frame, removed }, { timeout: 30000 });
    await ready.dispose();
    return snapshot();
  }
  const before = await view(false);
  assert.equal(before.bytes, null);
  assert.ok(before.terrainEdits);
  await page.locator('#dig').click();
  const removed = await view(true);
  assert.deepEqual(JSON.parse(removed.bytes).tombstones, [target.instance]);
  assert.equal(removed.instances, before.instances - 1);
  assert.ok(removed.vertices < before.vertices && removed.effects < before.effects);
  assert.equal(removed.backup, removed.bytes);
  await page.reload();
  const ready = await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
  await ready.dispose();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
  const restored = await view(true);
  assert.equal(restored.bytes, removed.bytes);
  assert.equal(restored.backup, removed.backup);
  for (const field of ['instances', 'vertices', 'effects']) assert.equal(restored[field], removed[field]);
  for (const state of [before, removed, restored]) {
    assert.ok(state.pose.onGround);
    assert.equal(state.error, 0);
    assert.equal(state.terrainEdits, before.terrainEdits);
  }
  return { target, before: summarize(before), removed: summarize(removed), coldReopened: summarize(restored),
    tombstoneSha256: createHash('sha256').update(restored.bytes).digest('hex'), terrainEditsUnchanged: true };
}

const summarize = ({ instances, vertices, effects, owners, error }) => ({ instances, vertices, effects, owners, error });
