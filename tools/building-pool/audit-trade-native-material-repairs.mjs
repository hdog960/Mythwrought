import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createPack3RuntimeStage, meshPack3PhysicalAsset, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT }
  from '../../src/builder-assets/pack3-runtime.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { createManual14Layer } from '../../src/builder-assets/manual14-layer.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { CHUNK_SIZE, VoxelWorld } from '../../src/voxel.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { buildCragwickNativeRepair, buildFenwillowNativeRepair, buildRedwashNativeRepair }
  from '../../src/building-pool/unified/trade-native-material-repairs.mjs';
import { buildCragwickPlayhouse, buildFenwillowBookshop, buildRedwashProvisionHouse }
  from '../../src/building-pool/unified/trade-culture-originals.mjs';
import { buildFrostbloomSanctuary, buildSunshaleFiveLamps } from '../../src/building-pool/unified/temple-sanctuary-originals.mjs';
import { replayTradeFixture, replayTradeOnNaturalTerrain } from './native-trade-fixture.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const key = at => at.join(',');
function originalPreflight(blueprint) {
  const host = new Pack2LiveWorld(new VoxelWorld(179));
  const roof = blueprint.voxels.filter(cell => cell.material === 'pack3:023');
  const stage = createPack3RuntimeStage(host, { worldId: 'original-trade-cover-check' });
  const records = roof.map(({ x, y, z, material }) => ({ at: [210 + x, 26 + y, 210 + z], asset: material, orientation: 0 }));
  const perSection = new Map();
  for (const row of records) {
    const [x, y, z] = row.at;
    const section = key([Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE), runtimeSectionForY(y)]);
    const vertices = meshPack3PhysicalAsset(row.asset, row.orientation).vertexCount;
    perSection.set(section, (perSection.get(section) ?? 0) + vertices);
  }
  assert.throws(() => stage.placeMany(records), /physical chunk GPU budget exceeded/);
  assert.throws(() => stage.placeMany(records.map(row => ({ ...row, orientation: 1 }))), /rotations.*not certified/);
  assert.equal(stage.size(), 0);
  const masonry = resolveManualFivePackAsset('pack1:002', { orientation: 0 });
  const foundations = blueprint.voxels.filter(cell => cell.kind === 'foundation')
    .map(({ x, y, z, material }) => ({
      at: [210 + x, 26 + y, 210 + z], asset: material, numericId: masonry.numericId, orientation: masonry.orientation,
      variant: masonry.variant,
    }));
  const baseStage = createManual14Layer(host);
  assert.throws(() => baseStage.placeMany(foundations), /pre-save GPU chunk vertex budget exceeded/);
  assert.equal(baseStage.snapshot().entries.length, 0);
  return { shingleCells: records.length, shingleVertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
    highestShingleVertexCount: Math.max(...perSection.values()),
    overBudgetRoofSections: [...perSection.values()].filter(count => count > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT).length,
    originalMasonryFootings: foundations.length, roofPlacementsAfterRefusal: stage.size(),
    basePlacementsAfterRefusal: baseStage.snapshot().entries.length };
}

function materialFixture(original, repaired, expectedWalk) {
  const coordinates = blueprint => blueprint.voxels.map(({ x, y, z, kind }) => [x, y, z, kind]);
  assert.deepEqual(coordinates(repaired), coordinates(original));
  const rotations = [0, 1, 2, 3].map(turns => replayTradeFixture(repaired, turns));
  assert.ok(rotations.every(result => result.openPositionChecks === expectedWalk));
  const version = digest(repaired);
  return {
    canonicalId: repaired.id, version, predecessorVersion: digest(original),
    replay: { version, rotations }, originalPreflight: originalPreflight(original),
  };
}

const fixtures = [
  [buildFenwillowBookshop, buildFenwillowNativeRepair, 697, { origin: [56, 10, -515], turns: 3, fill: 1231 }],
  [buildRedwashProvisionHouse, buildRedwashNativeRepair, 355, { origin: [349, 12, -35], turns: 1, fill: 973 }],
  [buildCragwickPlayhouse, buildCragwickNativeRepair, 673, { origin: [-545, 17, 112], turns: 0, fill: 1127 }],
];
async function saveReport(name, data) {
  const target = new URL(`../../docs/building-pool/unified/qualification/${name}.json`, import.meta.url);
  const contents = JSON.stringify(data, null, 2) + '\n';
  if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
  else await writeFile(target, contents);
}

if (process.argv.includes('--temples')) {
  const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
  const world = new FourRegionWorld(profile.seed, profile);
  const sanctuaries = [
    [buildSunshaleFiveLamps(), 542, { origin: [349, 12, -43], turns: 1, fill: 1611 }],
    [buildFrostbloomSanctuary(), 546, { origin: [-162, 11, 626], turns: 0, fill: 1514 }],
  ];
  const rows = sanctuaries.map(([blueprint, expectedWalk, site]) => {
    const rotations = [0, 1, 2, 3].map(turns => replayTradeFixture(blueprint, turns));
    assert.ok(rotations.every(row => row.navigation.reachedPositions === expectedWalk && row.preservedDoorPairs === 2));
    return { ...replayTradeOnNaturalTerrain(world, profile, blueprint, site, expectedWalk), rotations };
  });
  await saveReport('temple-sanctuary-native', {
    scope: 'Exact temple sources in four isolated native rotations and one generated site per biome. Tests cover restored panel states, room paths, fixture mounts and fill-only entrance approaches.',
    profile, rows,
  });
  for (const row of rows) console.log(`${row.canonicalId}: all four rotations and generated ${row.biome} save replay passed`);
} else if (process.argv.includes('--natural')) {
  const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
  const world = new FourRegionWorld(profile.seed, profile);
  const rows = fixtures.map(([, repaired, expectedWalk, site]) => replayTradeOnNaturalTerrain(world, profile, repaired(), site, expectedWalk));
  await saveReport('trade-native-natural-sites', {
    scope: 'Three isolated native replays on generated V6 terrain with foundation fill and paired entrance approaches. Original world immutable, no terrain cuts.',
    profile, rows,
  });
  for (const row of rows) console.log(`${row.canonicalId}: generated ${row.biome} site passed native save replay`);
} else {
  const rows = fixtures.map(([original, repaired, expectedWalk]) => materialFixture(original(), repaired(), expectedWalk));
  await saveReport('trade-native-material-repairs', {
    scope: 'Exact authored geometry in isolated native Pack2, Manual14 and Pack5 worlds at four rotations. Synthetic elevation, preserved physical assets and save sidecar replay.',
    rows,
  });
  for (const row of rows) console.log(`${row.canonicalId}: all four native rotations passed`);
}
