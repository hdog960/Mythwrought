import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createPack3RuntimeStage, meshPack3PhysicalAsset, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT }
  from '../../src/builder-assets/pack3-runtime.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { createManual14Layer } from '../../src/builder-assets/manual14-layer.mjs';
import { createPack5ConstructionLayer } from '../../src/pack5-integration/construction-layer.mjs';
import { Pack2LiveWorld, validatePack2Snapshot } from '../../src/pack2-world.mjs';
import { BLOCK, CHUNK_SIZE, VoxelWorld, collides } from '../../src/voxel.mjs';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { biome130Block, isBiome130BlockId } from '../../src/biome130-registry.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR, restoreFourRegionWorld }
  from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { createPlacementContract, planBuildingPlacement } from '../../src/building-pool/unified/placement.mjs';
import { buildCragwickNativeRepair, buildFenwillowNativeRepair, buildRedwashNativeRepair }
  from '../../src/building-pool/unified/trade-native-material-repairs.mjs';
import { buildCragwickPlayhouse, buildFenwillowBookshop, buildRedwashProvisionHouse }
  from '../../src/building-pool/unified/trade-culture-originals.mjs';
import { stageHearthFoundation } from './native-hearth-fixture.mjs';
import { traceTradeNavigation } from './trace-trade-navigation.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const key = at => at.join(',');
function mount(host) {
  host.manual14Layer = createManual14Layer(host);
  host.pack5Layer = createPack5ConstructionLayer(host, { upperRebuild: () => {} });
  host.manual14Collision = box => host.manual14Layer.collision(box);
  host.pack5Collision = box => host.pack5Layer.collidesPack5(box);
}

function replay(blueprint, turns, {
  base = new VoxelWorld(179), origin = [210, 26, 210], restore = VoxelWorld.restore,
  approaches = [],
} = {}) {
  const world = new Pack2LiveWorld(base);
  mount(world);
  const { x: width, z: depth } = blueprint.extents;
  const [ox, oy, oz] = origin;
  function orient([x, y, z], cell = 1) {
    switch (turns) {
      case 1: return [ox + depth - cell - z, oy + y, oz + x];
      case 2: return [ox + width - cell - x, oy + y, oz + depth - cell - z];
      case 3: return [ox + z, oy + y, oz + width - cell - x];
      default: return [ox + x, oy + y, oz + z];
    }
  }
  const nativeFloor = new Map(blueprint.nativeMaterialOverrides.map(({ at, asset }) => [key(at), asset]));
  const cached = new Map();
  const grouped = new Map();
  for (const { x, y, z, material, orientation = 0, physicalVariant: variant } of blueprint.voxels) {
    const local = [x, y, z];
    const at = orient(local);
    if (nativeFloor.has(key(local))) {
      assert.equal(nativeFloor.get(key(local)), 'live:wood');
      assert.ok(world.set(...at, BLOCK.WOOD));
      continue;
    }
    const yaw = material === 'pack2:013' ? 0 : (turns + orientation) % 4;
    const signature = key([material, yaw, variant]);
    if (!cached.has(signature)) cached.set(signature, resolveManualFivePackAsset(material, { orientation: yaw, variant }));
    const shape = cached.get(signature);
    if (!grouped.has(shape.sourcePack)) grouped.set(shape.sourcePack, []);
    grouped.get(shape.sourcePack).push({
      at, asset: material, numericId: shape.numericId, orientation: shape.orientation, variant: shape.variant,
    });
  }
  for (const row of grouped.get(2)) assert.ok(world.placePack2(...row.at, row.numericId, { rotation: row.orientation }));
  const furnishings = grouped.get(4);
  assert.equal(world.manual14Layer.placeMany(furnishings), furnishings.length);
  for (const row of grouped.get(5)) {
    const placed = world.pack5Layer.place(row.asset, row.at, row.orientation, row.variant);
    assert.equal(placed.ok, true, placed.reason);
  }

  const openings = blueprint.openings.filter(row => row.type === 'entrance');
  const panel = resolveManualFivePackAsset('pack2:020', { orientation: turns, state: { open: true } });
  const doorCells = openings.flatMap(({ x, y, z }) => [[x, y, z], [x, y + 1, z]].map(at => orient(at)));
  for (const at of doorCells) assert.ok(world.placePack2(...at, panel.numericId, { rotation: turns, open: true }));
  const baseline = world.save();
  const pack2 = world.pack2Snapshot();
  const manual = world.manual14Layer.snapshot();
  const pack5 = world.pack5Layer.snapshot();
  const next = validatePack2Snapshot(structuredClone(pack2), restore(structuredClone(baseline)));
  mount(next);
  next.manual14Layer.restore(structuredClone(manual));
  next.pack5Layer.restore(structuredClone(pack5));
  assert.deepEqual(next.save(), baseline);
  assert.deepEqual(next.pack2Snapshot(), pack2);
  assert.deepEqual(next.manual14Layer.snapshot(), manual);
  assert.deepEqual(next.pack5Layer.snapshot(), pack5);

  for (const approach of approaches) {
    for (const { at: [x, y, z] } of approach) {
      assert.equal(collides(next, x + .5, y, z + .5), false, `Obstructed terrain approach at ${x},${y},${z}`);
      assert.equal(collides(next, x + .5, y - .1, z + .5), true, `Unsupported terrain approach at ${x},${y},${z}`);
    }
  }
  const occupied = new Set(blueprint.voxels.map(({ x, y, z }) => key([x, y, z])));
  const entrance = new Set(openings.map(({ x, y, z }) => key([x, y, z])));
  let openPositionChecks = 0;
  for (const { x, y, z, kind } of blueprint.voxels) {
    if (kind !== 'floor' || occupied.has(key([x, y + 1, z])) || occupied.has(key([x, y + 2, z]))) continue;
    const lateral = entrance.has(key([x, y + 1, z])) ? .6 : .5;
    const test = orient([x + lateral, y + 1, z + .5], 0);
    assert.equal(collides(next, ...test), false, `Blocked native standing position at ${x},${y + 1},${z}`);
    openPositionChecks++;
  }
  const navigation = traceTradeNavigation(blueprint, point => !collides(next, ...orient(point, 0)));
  assert.equal(navigation.reachedPositions, openPositionChecks);
  for (const at of doorCells) assert.ok(next.updatePack2State(...at, { ...next.getPack2State(...at), open: false }));
  for (const { x, y, z } of openings) {
    assert.equal(collides(next, ...orient([x + .6, y, z + .5], 0)), true);
  }
  for (const at of doorCells) assert.ok(next.updatePack2State(...at, { ...next.getPack2State(...at), open: true }));
  assert.deepEqual(next.pack2Snapshot(), pack2);

  return { turns, nativeFootingCells: nativeFloor.size, pack2Cells: pack2.cells.length, manual14Cells: manual.entries.length,
    pack5Instances: pack5.entries.length, openPositionChecks, navigation, preservedDoorPairs: openings.length,
    snapshotDigest: digest({ baseline, pack2, manual, pack5 }) };
}

const approachVectors = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };

function planTradeTerrain(world, blueprint, { origin, turns }) {
  const biome = blueprint.biome === 'enchanted-forest' ? 'enchanted' : blueprint.biome;
  const contract = createPlacementContract({
    canonicalId: blueprint.id, sourceVersion: digest(blueprint),
    dimensions: [blueprint.extents.x, blueprint.extents.y, blueprint.extents.z],
    foundations: blueprint.voxels.filter(cell => cell.kind === 'foundation').map(({ x, z }) => [x, z]),
    entrances: blueprint.openings.filter(row => row.type === 'entrance')
      .map(({ x, y, z }) => ({ at: [x, y, z], facing: 'north', road: true })),
    orientations: [turns], surfaceKinds: [biome], setbacks: 1,
    maxFoundationDepth: 4, maxFoundationCells: 3_000, maxSurfaceRise: 4,
  });
  function surfaceAt(x, z) {
    const kind = v6BiomeAt(x, z, world.seed)?.name;
    for (let y = WORLD_MAX_Y; y >= 0; y--) {
      const id = world.get(x, y, z);
      if (id === BLOCK.AIR) continue;
      const bearing = isBiome130BlockId(id) ? biome130Block(id).solid === true :
        [BLOCK.GRASS, BLOCK.DIRT, BLOCK.STONE].includes(id);
      return { kind, topY: y, bearing };
    }
    return null;
  }
  function isClear({ min: [x0, y0, z0], max: [x1, y1, z1] }) {
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      for (let y = y0; y < y1; y++) if (world.get(x, y, z) !== BLOCK.AIR) return false;
    }
    return true;
  }
  function walkApproach({ at: [x, y, z], facing }, length) {
    const [dx, dz] = approachVectors[facing];
    const segments = [];
    let lastY = y;
    for (let offset = 1; offset <= length; offset++) {
      const px = x + offset * dx;
      const pz = z + offset * dz;
      const surface = surfaceAt(px, pz);
      if (!surface?.bearing || surface.kind !== biome) return [];
      const fromY = surface.topY + 1;
      const feetY = offset < 4 ? Math.max(fromY, y - offset) : fromY;
      if (Math.abs(feetY - lastY) > 1 || feetY - fromY > 4 ||
          !isClear({ min: [px, fromY, pz], max: [px + 1, feetY + 2, pz + 1] })) return [];
      segments.push({ at: [px, feetY, pz], fill: { x: px, z: pz, fromY, toYExclusive: feetY } });
      lastY = feetY;
    }
    return segments;
  }
  const adapter = {
    surfaceAt, isClear,
    canUseEntrance: anchor => walkApproach(anchor, 1).length === 1,
    canConnectRoad: anchor => walkApproach(anchor, 5).length === 5,
  };
  const plan = planBuildingPlacement(contract, { origin, turns }, adapter);
  assert.equal(plan.ok, true, `${blueprint.id} refused on generated terrain with ${plan.reason}`);
  assert.deepEqual(plan, planBuildingPlacement(contract, { origin, turns }, adapter));
  return {
    plan, approach: plan.entrances.map(anchor => walkApproach(anchor, 5)),
    contactColumns: contract.foundations.length,
  };
}

function naturalFixture(world, profile, blueprint, site, expectedWalk) {
  const baseline = world.save();
  assert.equal(baseline.edits.length, 0);
  const { plan, approach, contactColumns } = planTradeTerrain(world, blueprint, site);
  assert.equal(plan.foundationCells, site.fill);
  assert.ok(approach.every(lane => lane.length === 5));
  const staged = stageHearthFoundation(baseline, profile, plan);
  let approachFill = 0;
  for (const { fill: { x, z, fromY, toYExclusive } } of approach.flat()) {
    for (let y = fromY; y < toYExclusive; y++) {
      assert.equal(staged.get(x, y, z), BLOCK.AIR);
      assert.equal(staged.set(x, y, z, BLOCK.STONE), true);
      approachFill++;
    }
  }
  assert.equal(staged.save().edits.length, plan.foundationCells + approachFill);
  const result = replay(blueprint, site.turns, {
    base: staged, origin: site.origin, restore: snapshot => restoreFourRegionWorld(snapshot, profile),
    approaches: approach,
  });
  assert.equal(result.openPositionChecks, expectedWalk);
  assert.equal(result.preservedDoorPairs, plan.entrances.length);
  assert.deepEqual(world.save(), baseline);
  return {
    canonicalId: blueprint.id, version: plan.sourceVersion, origin: site.origin, biome: blueprint.biome,
    contactColumns, foundationCells: plan.foundationCells,
    maximumFoundationDepth: Math.max(...plan.foundation.map(column => column.toYExclusive - column.fromY)),
    approachFill, entrances: plan.entrances, approaches: approach.map(lane => lane.map(point => point.at)),
    replay: result,
  };
}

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
  const rotations = [0, 1, 2, 3].map(turns => replay(repaired, turns));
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

if (process.argv.includes('--natural')) {
  const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
  const world = new FourRegionWorld(profile.seed, profile);
  const rows = fixtures.map(([, repaired, expectedWalk, site]) => naturalFixture(world, profile, repaired(), site, expectedWalk));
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
