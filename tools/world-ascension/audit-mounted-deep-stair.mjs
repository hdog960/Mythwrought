import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR, WORLD_ASCENSION_DEEP_STAIR_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR,
  WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR,
  WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR,
  WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR as baseGenerator } from '../../src/environment-ground.mjs';
import { planGeneratedMiddleStairs } from '../../src/living-underworld/generated-middle-stair.mjs';
import { planGeneratedDeepStair, planGeneratedLowestStair } from '../../src/living-underworld/generated-deep-stair.mjs';
import { planGeneratedLowestGallery } from '../../src/living-underworld/generated-lowest-gallery.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { baseBlock, BLOCK } from '../../src/voxel.mjs';

const connectedGalleries = process.argv.includes('--connected-galleries');
const galleryFlag = process.argv.indexOf(connectedGalleries ? '--connected-galleries' : '--gallery');
const gallery = galleryFlag >= 0;
const lowest = gallery || process.argv.includes('--lowest');
const generator = connectedGalleries ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR : gallery ? WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR :
  lowest ? WORLD_ASCENSION_LOWEST_STAIR_GENERATOR : WORLD_ASCENSION_DEEP_STAIR_GENERATOR;
const priorGenerator = connectedGalleries ? WORLD_ASCENSION_LOWEST_GALLERY_GENERATOR : gallery ? WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR :
  lowest ? WORLD_ASCENSION_DEEP_STAIR_GENERATOR : WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR;
const originalGalleryHead = '42856f74008f1004566b5cfedff42bbefa7f6a06';
let constructOriginalGallery;
if (gallery) {
  const root = process.argv[galleryFlag + 1];
  assert.ok(root, 'Pass the pinned Living Underworld checkout after the gallery option');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', 'HEAD'), originalGalleryHead);
  assert.equal(git('status', '--porcelain', '--untracked-files=no'), '');
  ({ constructRetainedRoofGalleryCohort: constructOriginalGallery } = await import(pathToFileURL(
    resolve(root, 'src/living-underworld/physical-gallery-construction.mjs'))));
}
const coordinates = key => key.split(',').map(Number);
const { cases } = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-04/underworld-mounted-middle-stair-native.json', import.meta.url), 'utf8'));
const results = [];
for (const { seed, region: [rx, rz], shape, stations } of cases) {
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, baseGenerator));
  const prior = new FourRegionWorld(seed, fourRegionProfile(seed, priorGenerator));
  const profile = fourRegionProfile(seed, generator);
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, profile));
  const composed = new Pack2LiveWorld(base);
  const source = {
    naturalAt: (x, y, z) => base.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => base.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => base.naturalUnderworldCutAt(x, y, z) ||
      base._snowSource.raw(x, y, z) !== baseBlock(x, y, z, seed) || base.shatteredPeaksDiscoveryReserves(x, y, z),
  };
  const middle = planGeneratedMiddleStairs(composed, rx, rz, {
    source, sourceId: baseGenerator, biomeAt: (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains',
    getPack2State: (x, y, z) => composed.getPack2State(x, y, z),
  }).candidates.find(row => row.shape === shape);
  assert.equal(middle.route.length, stations);
  for (const key of middle.supports) assert.equal(world.get(...coordinates(key)), prior.get(...coordinates(key)));
  for (const key of middle.cuts) assert.equal(world.get(...coordinates(key)), BLOCK.AIR);
  const deep = planGeneratedDeepStair(composed, rx, rz, middle, source, () => false);
  if (!deep) {
    assert.equal(seed, 10301);
    assert.equal(world.get(390, -121, 102), prior.get(390, -121, 102));
    assert.deepEqual(world.save(), prior.save());
    results.push({ seed, region: [rx, rz], deepMounted: false, middleRetained: true });
    continue;
  }
  assert.equal(deep.shape, 8);
  assert.equal(deep.joinIndex, 0);
  const stair = lowest ? planGeneratedLowestStair(composed, rx, rz, deep, source, () => false) : deep;
  assert.ok(stair, `No supported lowest stair on seed ${seed}`);
  if (gallery) {
    const dock = stair.route[0];
    const landing = [dock.x, dock.feet, dock.z];
    assert.deepEqual(world.base.lowestUnderworldLanding, landing);
    assert.deepEqual(prior.lowestUnderworldLanding, landing);
    for (const key of stair.supports) assert.equal(world.get(...coordinates(key)), prior.get(...coordinates(key)));
    for (const key of stair.cuts) assert.equal(world.get(...coordinates(key)), BLOCK.AIR);
    const first = planGeneratedLowestGallery(composed, rx, rz, stair, source, () => false);
    const admitted = first ?? (connectedGalleries ? planGeneratedLowestGallery(composed, rx, rz, stair, source, () => false, true) : null);
    if (!admitted) {
      assert.equal(connectedGalleries, false);
      assert.equal(seed, -743);
      const station = [-116, -175, 360];
      assert.notEqual(prior.get(...station), BLOCK.AIR);
      assert.equal(world.get(...station), prior.get(...station));
      assert.deepEqual(world.save(), prior.save());
      results.push({ seed, region: [rx, rz], galleryMounted: false, landing, existingLowestRetained: true });
      continue;
    }
    assert.equal(admitted.pair, seed === 180 ? 28 : 30);
    const preserved = connectedGalleries && seed === 180;
    let original;
    const authored = constructOriginalGallery(seed, [{ rx, rz, index: admitted.pair }], {
      clearance: 'swept-body', inspectCandidate: value => { original = value; },
    });
    assert.ok(authored.completeCohort);
    assert.deepEqual(admitted.galleryStations, original.routes[0].route);
    for (const key of original.cuts) assert.equal(world.get(...coordinates(key)), BLOCK.AIR);
    for (const key of original.support) assert.equal(world.get(...coordinates(key)), prior.get(...coordinates(key)));
    for (const key of admitted.galleryCuts) {
      const point = coordinates(key);
      if (preserved) assert.equal(prior.get(...point), BLOCK.AIR);
      else assert.notEqual(prior.get(...point), BLOCK.AIR);
      assert.equal(world.get(...point), BLOCK.AIR);
    }
    const up = traverseRetainedDescent(world, admitted.route), down = traverseRetainedDescent(world, admitted.route.toReversed());
    assert.equal(up.reached, admitted.route.length);
    assert.equal(down.reached, admitted.route.length);
    assert.deepEqual(world.save(), prior.save());
    const { x, feet: y, z } = admitted.galleryStations[0];
    assert.equal(y, seed === 180 ? -181 : -175);
    const wall = seed === 180 ? [x, y + 1, z - 1] : [x + 1, y + 1, z];
    const support = [x, y - 1, z];
    const material = world.get(...wall), floorMaterial = world.get(...support);
    assert.equal(material, BLOCK.DEEPSTONE);
    assert.equal(floorMaterial, BLOCK.DEEPSTONE);
    assert.equal(world.set(...wall, BLOCK.AIR), true);
    const saved = world.save(), reopened = restoreFourRegionWorld(saved, profile);
    assert.deepEqual(saved.edits, [[...wall, BLOCK.AIR]]);
    assert.deepEqual(reopened.save(), saved);
    assert.equal(reopened.get(...support), floorMaterial);
    assert.equal(prior.get(...wall), material);
    const { x: sx, feet: sy, z: sz } = stair.route[admitted.join];
    results.push({ seed, region: [rx, rz], galleryMounted: true, originalIndex: admitted.pair, landing,
      ...(connectedGalleries ? { stairJunction: [sx, sy, sz], previousGalleryRetained: preserved } : {}),
      bridge: admitted.bridge.toReversed().map(({ x, feet, z }) => [x, feet, z]).slice(1),
      threshold: [x, y, z], originalGalleryStations: admitted.galleryStations.length,
      originalCuts: original.cuts.size, newCuts: admitted.galleryCuts.size, jointCuts: admitted.cuts.size,
      stations: admitted.route.length, residentFaces: admitted.residentFaces, stagingFaces: admitted.stagingFaces,
      sourceReads: admitted.sourceReads, up, down, wall, material, support, floorMaterial, exactOfflineSavePayload: saved });
    continue;
  }
  const predecessor = lowest ? deep : middle;
  if (lowest) {
    for (const key of predecessor.supports) assert.equal(world.get(...coordinates(key)), prior.get(...coordinates(key)));
    for (const key of predecessor.cuts) assert.equal(world.get(...coordinates(key)), BLOCK.AIR);
    assert.equal(traverseRetainedDescent(world, deep.route).reached, deep.route.length);
    assert.equal(traverseRetainedDescent(world, deep.route.toReversed()).reached, deep.route.length);
  }
  const added = [...stair.cuts].filter(key => !predecessor.cuts.has(key));
  assert.ok(added.length > 0);
  for (const key of added) {
    const at = coordinates(key);
    assert.notEqual(prior.get(...at), BLOCK.AIR);
    assert.equal(world.get(...at), BLOCK.AIR);
  }
  const up = traverseRetainedDescent(world, stair.route), down = traverseRetainedDescent(world, stair.route.toReversed());
  assert.equal(up.reached, stair.route.length);
  assert.equal(down.reached, stair.route.length);
  assert.deepEqual(world.save(), prior.save());
  const stable = stair.route.slice(1, 8).findIndex((pose, index) => pose.feet === stair.route[index].feet);
  assert.ok(stable >= 0);
  const from = stair.route[stable], at = stair.route[stable + 1];
  let wall;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (const distance of [1, 2, 3]) {
      const target = [at.x + dx * distance, at.feet + 1, at.z + dz * distance];
      if (world.get(...target) !== BLOCK.AIR) {
        wall = target;
        break;
      }
    }
    if (wall) break;
  }
  assert.ok(wall);
  const material = world.get(...wall);
  const floor = [at.x, at.feet - 1, at.z];
  const floorMaterial = world.get(...floor);
  assert.equal(world.set(...wall, BLOCK.AIR), true);
  const saved = world.save(), reloaded = restoreFourRegionWorld(saved, profile);
  assert.deepEqual(saved.edits, [[...wall, BLOCK.AIR]]);
  assert.deepEqual(reloaded.save(), saved);
  assert.equal(reloaded.get(...floor), floorMaterial);
  assert.equal(prior.get(...wall), material);
  results.push({ seed, region: [rx, rz], deepMounted: true,
    ...(lowest ? { lowestMounted: true, priorDeepStations: deep.route.length } : {}), shape: stair.shape, joinIndex: stair.joinIndex,
    stations: stair.route.length, newCuts: added.length, residentFaces: stair.residentFaces, stagingFaces: stair.stagingFaces,
    up, down, priorMiddleStations: middle.route.length, mining: { walkFrom: [from.x, from.feet, from.z],
      approach: [at.x, at.feet, at.z], wall, material, floor, floorMaterial }, exactOfflineSavePayload: saved });
}
console.log(JSON.stringify({ generator, priorGenerator, ...(gallery ? { originalGalleryHead } : {}), results }, null, 2));
