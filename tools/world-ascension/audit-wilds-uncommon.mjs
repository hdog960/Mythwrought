import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR as previous,
  WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR as current } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { inspectWildsLandmarkWalk } from '../../src/world-ascension/wilds-landmark-walk.mjs';
import { BLOCK, meshChunk } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length, 'Pass a clean detached Enchanted Wilds checkout');
const sourceHead = '276148350f66b86eae277d6d6faad86af83f4c25';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { WildsFamilyResearchWorld } = await import(pathToFileURL(resolve(source,
  'src/manual-biomes/enchanted-wilds-family-source.mjs')));
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fixtures = [
  [2026, 7, -40, 6, '61e716f95b3f1fab149b39f3e2e76f3b9c34675f2dace85b758dd178fbd25e9e'],
  [2026, -2, -41, 7, '0e3e68cea36635eac475bec3620eead05072981907cf93927edbe90e4cca3908'],
  [179, -14, -44, 8, '87d893536948c2b666052d66179112664e36ee903a8cd6c918c9ac0b67f614c5'],
  [179, -18, -31, 9, '03c15237a49e146b8a4a3a06b2383289811c4944ba46f5a613afb3933a82d631'],
  [-88, -9, -48, 10, '24e0e8703d1a92a3febc332fa2b7b51daf0888e82c5ce54c5e741192181dbc16'],
  [2026, -16, -35, 11, 'bfcae997a904d84f0b9f65ee640e851a7331f5f3f5ce645c7cb5cb48a747abe0'],
];
const archives = new Map([...new Set(fixtures.map(([seed]) => seed))].map(seed => [seed, new WildsFamilyResearchWorld(seed)]));
const mounted = fixtures.map(([seed, cx, cz, id, layoutSha256]) => {
  const plan = archives.get(seed).wildsSource.landmark(cx, cz);
  assert.equal(plan.id, id);
  assert.equal(sha(plan), layoutSha256);
  const profile = fourRegionProfile(seed, current);
  const world = new FourRegionWorld(seed, profile);
  const old = new FourRegionWorld(seed, fourRegionProfile(seed, previous));
  const naturalSave = world.save(), baselineSave = old.save();
  for (const [x, y, z, material] of plan.cells) assert.equal(world.get(x, y, z), material, `${plan.name} at ${[x, y, z]}`);
  for (const cell of plan.approach) assert.equal(world.get(...cell), BLOCK.AIR);
  for (const [x, y, z] of [...plan.cells, ...plan.approach]) {
    assert.equal(old.get(x, y, z), BLOCK.AIR);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
  }
  const walk = inspectWildsLandmarkWalk({ wildsSource: world, get: world.get.bind(world) }, plan, { centered: true });
  assert.ok(walk?.forward > 0 && walk.reverse > 0);
  const sections = [...new Set(plan.cells.map(([, y]) => runtimeSectionForY(y)))];
  const geometry = sections.map(section => {
    const mesh = meshChunk(world, cx, cz, section);
    assert.notEqual(sha(mesh), sha(meshChunk(old, cx, cz, section)));
    if (section > 0) {
      assert.equal(world.upperNaturalOccupied(runtimeMeshKey(cx, cz, section)), true);
      validateUpperSectionGeometry(mesh, new Float32Array());
    }
    return { section, bytes: mesh.byteLength, sha256: sha(mesh) };
  });
  const [x, y, z, material] = plan.cells[0];
  assert.equal(world.set(x, y, z, BLOCK.AIR), true);
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.deepEqual(reopened.save().edits, [[x, y, z, BLOCK.AIR]]);
  assert.equal(reopened.get(x, y, z), BLOCK.AIR);
  assert.equal(reopened.set(x, y, z, material), true);
  assert.deepEqual(reopened.save(), naturalSave);
  assert.deepEqual(old.save(), baselineSave);
  return { id, name: plan.name, seed, chunk: [cx, cz], origin: plan.origin, turn: plan.turn,
    layoutSha256, cells: plan.cells.length, walk, sampleCell: plan.cells[0], geometry };
});

const conflictSeed = 179;
const conflicted = archives.get(conflictSeed).wildsSource.landmark(14, -42);
assert.equal(conflicted.name, 'Hollow Tree Sanctuary');
const old = new FourRegionWorld(conflictSeed, fourRegionProfile(conflictSeed, previous));
const world = new FourRegionWorld(conflictSeed, fourRegionProfile(conflictSeed, current));
const retainedCells = [];
for (const cell of [...conflicted.cells, ...conflicted.approach]) {
  const point = cell.slice(0, 3), prior = old.get(...point);
  assert.equal(world.get(...point), prior);
  if (prior !== BLOCK.AIR) retainedCells.push([...point, prior]);
}
assert.ok(retainedCells.length);
const priorCanopy = [-44, 42, -587], priorSeed = 19777;
for (const generator of [previous, current]) {
  const world = new FourRegionWorld(priorSeed, fourRegionProfile(priorSeed, generator));
  assert.equal(world.get(...priorCanopy), 410);
}
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), previous, current, mounted,
  retainedConflict: { seed: conflictSeed, origin: conflicted.origin, retainedCells },
  priorCanopy: { seed: priorSeed, cell: priorCanopy, id: 410 } }, null, 2));
