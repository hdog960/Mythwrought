import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ENVIRONMENT_GROUND, WORLD_ASCENSION_PEAKS_GENERATOR, WORLD_ASCENSION_SANDS_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { BLOCK, collides, meshChunk, worldKey } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length, 'Pass a clean detached Enchanted Wilds checkout');
const sourceHead = '276148350f66b86eae277d6d6faad86af83f4c25';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(source, 'src', path)).href);
const [{ planWildsLandmark, WILDS_LANDMARKS }, { WildsFamilyResearchWorld, wildsRegionAt },
  { inspectWildsLandmarkWalk }, originalGround, originalVoxel] = await Promise.all([
  load('manual-biomes/enchanted-wilds-landmarks.mjs'), load('manual-biomes/enchanted-wilds-family-source.mjs'),
  load('manual-biomes/enchanted-wilds-landmark-walk.mjs'), load('environment-ground.mjs'), load('voxel.mjs'),
]);
assert.deepEqual(ENVIRONMENT_GROUND, originalGround.ENVIRONMENT_GROUND);
assert.equal(BLOCK.CRYSTAL, originalVoxel.BLOCK.CRYSTAL);
const generators = [WORLD_ASCENSION_PEAKS_GENERATOR, WORLD_ASCENSION_SANDS_GENERATOR];
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function inheritedLandmarks(seed) {
  const world = new WildsFamilyResearchWorld(seed), found = new Map();
  scan: for (let cz = -51; cz <= -24; cz++) for (let cx = -18; cx <= 16; cx++) {
    if (wildsRegionAt(cx * 16 + 8, cz * 16 + 8, seed) === null) continue;
    const plan = world.wildsSource.landmark(cx, cz);
    if (!plan || plan.id >= 6 || found.has(plan.id)) continue;
    const walk = inspectWildsLandmarkWalk(world, plan, { centered: true });
    if (!walk) continue;
    found.set(plan.id, { chunk: [cx, cz], plan, walk, treeRows: new Map(world.wildsSource.entries(cx, cz)) });
    if (found.size === 6) break scan;
  }
  assert.deepEqual([...found.keys()].sort(), [0, 1, 2, 3, 4, 5]);
  assert.equal(world.edits.size, 0);
  return [...found.values()].sort((a, b) => a.plan.id - b.plan.id);
}

function inspectOnCurrentWorld(world, witness) {
  const { chunk, plan, treeRows } = witness;
  const ground = { seed: world.seed, _columnPlan: world._columnPlan.bind(world), get: world.get.bind(world),
    environmentCaves: { get: (x, y, z) => world.naturalUnderworldCutAt(x, y, z)
      ? BLOCK.AIR : world.environmentCaves.get(x, y, z) } };
  const proposed = planWildsLandmark(ground, ...chunk, treeRows, wildsRegionAt);
  const samePlan = sha(proposed) === sha(plan);
  if (!samePlan) {
    const floor = plan.origin[1];
    const support = [...plan.footprint, ...plan.approach.filter(([, y]) => y === floor + 1)
      .map(([x, , z]) => [x, z])];
    const changedSupport = support.find(([x, z]) => {
      const column = ground._columnPlan(x, z);
      return Math.max(...column.keys()) !== floor || ground.get(x, floor, z) !== column.get(floor) ||
        ground.get(x, floor - 1, z) === BLOCK.AIR || ground.environmentCaves.get(x, floor, z) !== undefined ||
        ground.environmentCaves.get(x, floor - 1, z) !== undefined;
    });
    const occupied = [...plan.cells, ...plan.approach].map(([x, y, z]) => [x, y, z, ground.get(x, y, z)])
      .find(([x, y, z, id]) => id !== BLOCK.AIR || ground.environmentCaves.get(x, y, z) !== undefined);
    const changedOriginalSupport = changedSupport ? {
      at: changedSupport, terrain: ground.get(changedSupport[0], floor, changedSupport[1]),
    } : null;
    return { match: false, currentOrigin: proposed?.origin ?? null, currentName: proposed?.name ?? null,
      changedOriginalSupport, occupiedOriginalCell: occupied ?? null };
  }
  const overrides = new Map(plan.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
  for (const [x, y, z] of [...plan.cells, ...plan.approach]) {
    assert.equal(ground.get(x, y, z), BLOCK.AIR);
    assert.equal(ground.environmentCaves.get(x, y, z), undefined);
  }
  const view = { seed: world.seed, generationProfile: world.generationProfile, wildsSource: {},
    get: (x, y, z) => overrides.get(worldKey(x, y, z)) ?? ground.get(x, y, z) };
  const walk = inspectWildsLandmarkWalk(view, plan, { collides, stepPlayer, centered: true });
  assert.ok(walk?.forward > 0 && walk.reverse > 0);
  const sections = [...new Set(plan.cells.map(([, y]) => runtimeSectionForY(y)))];
  const upper = sections.filter(section => section > 0).map(section => {
    const mesh = meshChunk(view, ...chunk, section);
    return { section, bytes: validateUpperSectionGeometry(mesh, new Float32Array()) };
  });
  return { match: true, walk, upper };
}

const cases = [-743, 10301].map(seed => {
  const inherited = inheritedLandmarks(seed);
  const worlds = generators.map(generator => new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const saved = worlds.map(world => world.save());
  const landmarks = inherited.map(witness => {
    const { chunk, plan, walk } = witness;
    assert.equal(plan.name, WILDS_LANDMARKS[plan.id]);
    const results = worlds.map(world => inspectOnCurrentWorld(world, witness));
    assert.deepEqual(results[0], results[1]);
    return { name: plan.name, chunk, origin: plan.origin, cells: plan.cells.length,
      layoutSha256: sha(plan), inheritedWalk: walk, receiving: results[0] };
  });
  assert.deepEqual(worlds.map(world => world.save()), saved);
  return { seed, landmarks };
});
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), generators,
  materialsPreserved: true, receivingSavesPreserved: true, cases }, null, 2));
