import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { Manual14ChunkBudgetExceeded, manual14ChunkKey, meshManual14Chunk,
  validateManual14ChunkBudgets } from '../../src/builder-assets/manual14-mesh.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { BLOCK, VoxelWorld, collides } from '../../src/voxel.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { placeHouses } from '../../src/civilization/hearth-materializer.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { prepareOriginalMountainMarket, readMountainMarketFixtures } from '../../src/civilization/original-mountain-market.mjs';
import { measureNorthRoofBudget } from './north-roof-budget.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, output, mode] = process.argv.slice(2);
assert.ok(builder && output && (mode === undefined || ['--fixture-mounts', '--upper-fixture-mounts'].includes(mode)),
  'Pass the pinned Builder checkout and a fresh report path. Use --fixture-mounts or --upper-fixture-mounts for receiving fixtures.');
const prior = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-12/v710-original-mountain-market-budget.json', import.meta.url), 'utf8'));
const { builderHead, builderTree, inherited, sources, git } = await openPinnedBuilderSources(builder);
assert.deepEqual([builderHead, builderTree], [prior.builderHead, prior.builderTree]);
const digest = value => createHash('sha256').update(value).digest('hex');
const blueprints = new Map(), fixtureSources = [];
for (const { canonicalId, sourceVersion } of prior.marketCandidates) {
  const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
  const source = sources.get(canonicalId);
  const { sourceBlob, sourcePath, versionBasis } = source;
  assert.equal(git('rev-parse', builderHead + ':' + sourcePath), sourceBlob);
  assert.equal(source.version, sourceVersion);
  const payloadSha256 = authenticatePinnedBlueprint(blueprint, source);
  const originalPack5 = blueprint.voxels.filter(row => row.material.startsWith('pack5:')).map(
    ({ x, y, z, material, orientation, physicalVariant, role }) => ({
      at: [x, y, z], asset: material, orientation: orientation ?? null, variant: physicalVariant ?? null, role,
    }));
  fixtureSources.push({ canonicalId, sourceVersion, sourceBlob, payloadSha256, versionBasis, originalPack5 });
  blueprints.set(canonicalId, blueprint);
}
assert.equal(fixtureSources.length, 12);

if (mode === '--fixture-mounts' || mode === '--upper-fixture-mounts') {
  const records = fixtureSources.map(source => {
    const blueprint = blueprints.get(source.canonicalId);
    const original = JSON.stringify(blueprint);
    const fixtures = readMountainMarketFixtures(blueprint, source.sourceVersion);
    assert.equal(fixtures?.length, source.originalPack5.length, source.canonicalId);
    assert.equal(readMountainMarketFixtures(blueprint, '0'.repeat(64)), null);
    assert.equal(JSON.stringify(blueprint), original);
    return { ...source, title: blueprint.title, fixtures };
  });
  assert.equal(records.reduce((count, row) => count + row.fixtures.length, 0), 83);
  const mounted = [];
  const upper = [];
  for (const [canonicalId, origin] of [
    ['r2:market-square:mountain:small:02', [9, 17, 15]],
    ['r2:market-square:mountain:medium:01', [6, 17, 5]],
  ]) {
    const original = records.find(row => row.canonicalId === canonicalId);
    mounted.push(verifyMountedMarket(blueprints.get(canonicalId), original, origin));
    if (mode === '--upper-fixture-mounts') {
      for (const height of [19, 20, 22, 24]) {
        const raised = [origin[0], height, origin[2]];
        try {
          upper.push(verifyMountedMarket(blueprints.get(canonicalId), original, raised));
          break;
        } catch (error) { upper.push({ canonicalId, origin: raised, refusal: error.message }); }
      }
    }
  }
  const cairnwalk = records.find(row => row.canonicalId === 'r2:market-square:mountain:large:02');
  const levy = cairnwalk.fixtures.find(({ authoredUse }) => authoredUse === 'caravan-levy');
  assert.ok(levy);
  mounted.push(verifyMountedMarket(blueprints.get(cairnwalk.canonicalId), cairnwalk, [12, 17, 9], levy));
  if (mode === '--upper-fixture-mounts') {
    upper.push(verifyMountedMarket(blueprints.get(cairnwalk.canonicalId), cairnwalk, [12, 20, 9], levy));
    assert.ok(upper.at(-1).upperSections.length > 0);
  }
  await writeFile(output, JSON.stringify({ builderHead, builderTree, geometryOnly: true, records, mounted,
    ...(mode === '--upper-fixture-mounts' && { upper }) }, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ originals: records.length, fixtures: 83, coldMounts: mounted.length }));
  process.exit(0);
}

function verifyMountedMarket(blueprint, original, origin, isolatedFixture) {
  const { canonicalId, sourceVersion } = original;
  const fixtures = isolatedFixture ? [isolatedFixture] : original.fixtures;
  const seed = 179;
  // Isolate the native material and save owners on an in-memory bearing pad.
  const base = () => {
    const world = new VoxelWorld(seed);
    world.legacyBlockAt = (_x, y, _z) => y < origin[1] ? BLOCK.STONE : BLOCK.AIR;
    return world;
  };
  const bytes = new Map();
  const storage = { getItem: key => bytes.get(key) ?? null,
    setItem: (key, value) => bytes.set(key, String(value)), removeItem: key => bytes.delete(key) };
  const world = new Pack2LiveWorld(base());
  const options = { includePack3: true, allowCompactPack1: true };
  const layers = mountSettlementConstruction(world, storage, options);
  const entrances = blueprint.openings.filter(opening => opening.type === 'entrance').map(({ x, y, z }) =>
    ({ at: [origin[0] + x, origin[1] + y, origin[2] + z], facing: 'north', road: true }));
  const plan = { canonicalId, sourceVersion, origin, turns: 0, entrances, foundation: [], foundationCells: 0 };
  const market = prepareOriginalMountainMarket(blueprint, plan);
  let backing;
  if (isolatedFixture) {
    const [x, y, z] = isolatedFixture.at, [aisleX, aisleY, aisleZ] = isolatedFixture.aisle;
    const cells = new Set([[x, y, z], [x, y - 1, z], [aisleX, aisleY - 1, aisleZ]].map(at => at.join(',')));
    const staticPlacements = market.overlay.staticPlacements.filter(row => cells.has(row.at.join(',')));
    const support = staticPlacements.find(row => row.at.join(',') === [x, y - 1, z].join(','));
    assert.equal(support?.asset, 'pack1:005');
    backing = { asset: support.asset, at: market.at(support.at) };
    market.overlay = { staticPlacements, doors: [] };
  }
  placeHouses(world, layers, [{ ...market, plan }]);
  const upperSections = layers.validateUpperFurnishings().sort((a, b) => a.key.localeCompare(b.key));
  if (backing) {
    assert.deepEqual(world.manual14Layer.get(backing.at).shape.collisionBoxes, [[0, 0, 0, 1, 1, 1]]);
    assert.ok(world.pack5Layer.supportsLegacyCell(backing.at));
    assert.throws(() => world.manual14Layer.remove(backing.at), /backing block/);
    const prior = world.manual14Layer.snapshot();
    assert.throws(() => world.manual14Layer.restore({ ...prior, entries: [] }), /supports an existing furnishing/);
    assert.deepEqual(world.manual14Layer.snapshot(), prior);
  }
  for (const fixture of fixtures) {
    const placed = world.pack5Layer.cell(market.at(fixture.at));
    assert.equal(placed?.symbolicId, fixture.asset);
    assert.equal(placed?.rotation, fixture.orientation);
    assert.equal(placed?.variant, fixture.variant);
  }
  const aisles = fixtures.map(fixture => {
    const [x, y, z] = market.at(fixture.aisle);
    assert.ok(!collides(world, x + .5, y, z + .5) && collides(world, x + .5, y - .002, z + .5));
    return [x, y, z];
  });
  const coldBase = base();
  for (const [x, y, z, id] of world.save().edits) assert.ok(coldBase.set(x, y, z, id));
  const reopened = new Pack2LiveWorld(coldBase, world.pack2Snapshot().cells);
  const cold = mountSettlementConstruction(reopened, storage, options);
  assert.deepEqual(cold.validateUpperFurnishings().sort((a, b) => a.key.localeCompare(b.key)), upperSections);
  assert.deepEqual(reopened.pack5Layer.snapshot(), world.pack5Layer.snapshot());
  assert.deepEqual(reopened.manual14Layer.snapshot(), world.manual14Layer.snapshot());
  assert.equal(reopened.pack3Runtime.serialize(), world.pack3Runtime.serialize());
  return { canonicalId, sourceVersion, origin, fixtures: fixtures.length, aisles, coldExact: true,
    ...(upperSections.length && { upperSections }),
    ...(backing ? { scope: 'original levy counter and its authored Pack 1 backing', backing } : {}) };
}

const roofOrientations = ['north', 'east', 'south', 'west'];
const results = [];
for (const { canonicalId, sourceVersion, manual14Cells, budget } of prior.marketCandidates.filter(row => row.budget?.roofPasses > 0)) {
  const { voxels } = blueprints.get(canonicalId);
  const manual14 = voxels.filter(({ material }) => /^pack[14]:/.test(material))
    .map(({ x, y, z, material, orientation = 0, physicalVariant }) => {
      const shape = resolveManualFivePackAsset(material, { orientation, variant: physicalVariant });
      return { at: [x, y, z], asset: material, numericId: shape.numericId, sourcePack: shape.sourcePack,
        orientation: shape.orientation, variant: shape.variant, shape };
    });
  assert.equal(manual14.length, manual14Cells);
  assert.ok(manual14Cells <= MANUAL14_MAX_CELLS);
  const roof = voxels.filter(({ material }) => material.startsWith('pack3:'))
    .map(({ x, y, z, material, orientation = 0 }) => ({ at: [x, y, z], asset: material, orientation: roofOrientations[orientation] }));
  const measured = measureNorthRoofBudget(roof);
  assert.deepEqual([measured.poseCount, measured.viable.length], [budget.roofPoses, budget.roofPasses]);
  const localHeights = [...new Set(manual14.map(({ at }) => at[1]))];
  const alignments = new Map(), passing = [];
  const canopy = manual14.filter(row => row.asset === 'pack4:062');
  const canopyVertices = new Map(canopy.map(row => [row.orientation,
    meshManual14Chunk({ entries: () => [{ ...row, at: [0, 0, 0] }] }, 0, 0).vertices]));
  let canopyLowerBound = Infinity;
  for (const { x, y, z, peak } of measured.viable) {
    const key = [x, z, ...localHeights.map(height => runtimeSectionForY(y + height))].join(',');
    if (!alignments.has(key)) {
      const positioned = manual14.map(row => ({ ...row, at: [row.at[0] + x, row.at[1] + y, row.at[2] + z] }));
      try {
        alignments.set(key, validateManual14ChunkBudgets(positioned, { allowCompactPack1: true }));
      } catch (error) {
        if (!(error instanceof Manual14ChunkBudgetExceeded)) throw error;
        alignments.set(key, null);
      }
    }
    const result = alignments.get(key);
    if (result) passing.push({ phase: [x, y, z], pack3Vertices: peak, ...result });
    if (canopy.length) {
      const buckets = new Map();
      for (const { at: [dx, dy, dz], orientation } of canopy) {
        const section = manual14ChunkKey([x + dx, y + dy, z + dz]);
        buckets.set(section, (buckets.get(section) ?? 0) + canopyVertices.get(orientation));
      }
      canopyLowerBound = Math.min(canopyLowerBound, Math.max(...buckets.values()));
    }
  }
  const best = passing.toSorted((a, b) =>
    Math.max(a.pack3Vertices, a.busiestVertices) - Math.max(b.pack3Vertices, b.busiestVertices))[0] ?? null;
  results.push({ canonicalId, sourceVersion, manual14Cells, totalNorthPhases: measured.poseCount,
    roofQualified: measured.viable.length, pastManual14Qualified: budget.manual14Passed,
    currentManual14Qualified: passing.length, distinctAlignments: alignments.size, best,
    canopyLowerBound: canopy.length ? canopyLowerBound : null });
}
assert.equal(results.length, 3);
await writeFile(output, JSON.stringify({ builderHead, builderTree, geometryOnly: true, fixtureSources, results }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(results.map(({ canonicalId, roofQualified, currentManual14Qualified, best, canopyLowerBound }) =>
  ({ canonicalId, roofQualified, currentManual14Qualified, best, canopyLowerBound }))));
